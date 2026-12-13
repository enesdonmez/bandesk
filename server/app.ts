import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { operationSchema, palette, visibleSnapshot, type Attachment } from '../shared/model';
import type { Repository } from './repository';

export interface ObjectStorage {
  upload(key: string, mime: string, size: number): Promise<string>;
  verify(key: string, size: number): Promise<void>;
  download(key: string, name: string): Promise<string>;
}
export function createApp(repo: Repository, secret: string, objectStorage: ObjectStorage, notify: () => void = () => {}, origins = ['http://127.0.0.1:5173', 'http://localhost:5173'], sendPortalEmail: (email: string, link: string) => Promise<boolean> = async () => false) {
  const app = express(); app.disable('x-powered-by');
  app.use(cors({ origin: (origin, cb) => cb(null, !origin || origin === 'null' || origins.includes(origin)) }));
  app.use(express.json({ limit: '2mb' }));
  const attempts = new Map<string, { count: number; until: number }>();
  const publicLimit = new Map<string, { count: number; until: number }>();
  const cleanup = setInterval(() => { for (const bucket of [attempts, publicLimit]) for (const [key, value] of bucket) if (value.until < Date.now()) bucket.delete(key); }, 60_000); cleanup.unref();
  app.get('/health', (_req, res) => res.json({ ok: true }));
  const credentials = z.object({ email: z.string().trim().email().max(254).transform(s => s.toLowerCase()), password: z.string().min(10).max(128).refine(s => !bcrypt.truncates(s), 'Parola UTF-8 olarak en fazla 72 bayt olmalı.'), name: z.string().trim().min(1).max(100).optional() });
  app.post('/api/auth/:mode', async (req, res) => {
    const mode = z.enum(['login', 'register']).parse(req.params.mode);
    const ip = req.ip ?? 'unknown'; const now = Date.now();
    const rate = attempts.get(ip); if (rate && rate.until > now && rate.count >= 30) { res.status(429).json({ error: 'Çok fazla deneme. Birkaç dakika sonra tekrar deneyin.' }); return; }
    attempts.set(ip, { count: rate && rate.until > now ? rate.count + 1 : 1, until: rate && rate.until > now ? rate.until : now + 15 * 60_000 });
    const input = credentials.parse(req.body);
    let user = await repo.findUser(input.email);
    if (mode === 'register') {
      if (!input.name) { res.status(400).json({ error: 'Adınızı girin.' }); return; }
      if (user) { res.status(409).json({ error: 'Bu e-posta zaten kayıtlı.' }); return; }
      user = { id: randomUUID(), email: input.email, name: input.name, color: palette[Math.floor(Math.random() * palette.length)], passwordHash: await bcrypt.hash(input.password, 12) };
      await repo.createUser(user);
    } else if (!user || !await bcrypt.compare(input.password, user.passwordHash)) { res.status(401).json({ error: 'E-posta veya parola hatalı.' }); return; }
    const { passwordHash: _, ...person } = user!;
    res.json({ user: person, token: jwt.sign({ sub: person.id }, secret, { expiresIn: '30d', algorithm: 'HS256' }) });
  });
  const limitPublic = (ip: string) => { const now = Date.now(), previous = publicLimit.get(ip); const next = { count: previous && previous.until > now ? previous.count + 1 : 1, until: previous && previous.until > now ? previous.until : now + 15 * 60_000 }; publicLimit.set(ip, next); return next.count <= 20; };
  app.get('/public/forms/:boardId/:formId', async (req, res) => {
    const board = (await repo.snapshot()).boards.find(b => b.id === req.params.boardId && !b.archived);
    const form = board?.forms?.find(f => f.id === req.params.formId);
    if (!form || !board?.lists.some(l => l.id === form.listId && !l.archived)) { res.status(404).json({ error: 'Form bulunamadı.' }); return; }
    res.json({ name: form.name, fields: (board.propertyDefinitions ?? []).filter(p => form.propertyIds.includes(p.id)).map(p => ({ id: p.id, name: p.name, type: p.type, options: p.options })) });
  });
  app.post('/public/forms/:boardId/:formId', async (req, res) => {
    if (!limitPublic(req.ip ?? 'unknown')) { res.status(429).json({ error: 'Çok fazla talep gönderildi.' }); return; }
    const input = z.object({ email: z.email().max(254).transform(v => v.toLowerCase()), title: z.string().trim().min(1).max(200), description: z.string().max(30000), properties: z.record(z.string(), z.string().max(2000)).default({}) }).parse(req.body);
    const board = (await repo.snapshot()).boards.find(b => b.id === req.params.boardId && !b.archived);
    if (!board?.forms?.some(f => f.id === req.params.formId)) { res.status(404).json({ error: 'Form bulunamadı.' }); return; }
    const cardId = randomUUID();
    const operation = { id: randomUUID(), actorId: board.adminIds[0], createdAt: new Date().toISOString(), action: { type: 'form.submit' as const, boardId: board.id, formId: req.params.formId, cardId, title: input.title, description: input.description, properties: input.properties, requesterEmail: input.email } };
    const result = await repo.sync(board.adminIds[0], [operation]);
    if (!result.accepted.includes(operation.id)) { res.status(400).json({ error: result.rejected[0]?.message ?? 'Talep kaydedilemedi.' }); return; }
    notify();
    const token = randomBytes(32).toString('base64url');
    await repo.createPortalToken(createHash('sha256').update(token).digest('hex'), input.email, new Date(Date.now() + 30 * 60_000));
    const base = (process.env.PUBLIC_APP_URL ?? origins[0]).replace(/\/$/, '');
    let emailSent = false;
    try { emailSent = await sendPortalEmail(input.email, `${base}/portal?token=${encodeURIComponent(token)}`); } catch (error) { console.error('Portal e-postası gönderilemedi:', error); }
    res.status(201).json({ submitted: true, emailSent, message: emailSent ? 'Talep kaydedildi. Portal bağlantısı e-posta adresinize gönderildi.' : 'Talep kaydedildi. Portal bağlantısı henüz gönderilemedi.' });
  });
  app.post('/public/portal/verify', async (req, res) => {
    if (!limitPublic(req.ip ?? 'unknown')) { res.status(429).json({ error: 'Çok fazla deneme.' }); return; }
    const { token } = z.object({ token: z.string().min(30).max(200) }).parse(req.body);
    const email = await repo.consumePortalToken(createHash('sha256').update(token).digest('hex'));
    if (!email) { res.status(401).json({ error: 'Bağlantı geçersiz, kullanılmış veya süresi dolmuş.' }); return; }
    res.json({ session: jwt.sign({ email, scope: 'requester' }, secret, { expiresIn: '1h', algorithm: 'HS256' }) });
  });
  app.get('/public/portal/requests', async (req, res) => {
    let email: string;
    try { const payload = jwt.verify(req.headers.authorization?.replace(/^Bearer /, '') ?? '', secret, { algorithms: ['HS256'] }); if (typeof payload === 'string' || payload.scope !== 'requester' || typeof payload.email !== 'string') throw new Error(); email = payload.email; }
    catch { res.status(401).json({ error: 'Portal oturumu geçersiz.' }); return; }
    const state = await repo.snapshot();
    const requests = await Promise.all(state.boards.flatMap(board => board.cards.flatMap(card => (card.customerRequests ?? []).filter(r => r.requesterEmail?.toLowerCase() === email).map(async request => ({
      id: request.id, text: request.text, createdAt: request.createdAt, status: request.status ?? 'pending', statusHistory: request.statusHistory ?? [], deliveredAt: request.deliveredAt ?? null, deliverySummary: request.deliverySummary ?? null,
      resources: request.status === 'delivered' ? await Promise.all((request.deliveryResourceIds ?? []).flatMap(id => { const resource = (state.resources ?? []).find(r => r.id === id && r.workspaceId === board.workspaceId && (!r.boardId || r.boardId === board.id)); return resource ? [resource] : []; }).map(async r => ({ title: r.title, description: r.description, kind: r.kind, url: r.attachment ? await objectStorage.download(r.attachment.key, r.attachment.name) : r.url }))) : [],
    })))));
    res.json({ requests });
  });
  app.use('/api', (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace(/^Bearer /, '');
      const payload = jwt.verify(token ?? '', secret, { algorithms: ['HS256'] });
      if (typeof payload === 'string' || !payload.sub) throw new Error();
      res.locals.userId = payload.sub; next();
    } catch { res.status(401).json({ error: 'Oturumunuz sona erdi. Tekrar giriş yapın.' }); }
  });
  app.get('/api/snapshot', async (_req, res) => res.json(visibleSnapshot(await repo.snapshot(), res.locals.userId)));
  app.post('/api/sync', async (req, res) => {
    const { operations } = z.object({ operations: z.array(operationSchema).max(100) }).parse(req.body);
    const state = await repo.snapshot();
    const valid = [], invalid: { id: string; message: string }[] = [];
    for (const op of operations) {
      try {
        if (op.actorId !== res.locals.userId) throw new Error('İşlemin kullanıcısı oturumla eşleşmiyor.');
        if (op.action.type === 'attachment.add') {
          const a = op.action, b = state.boards.find(b => b.id === a.boardId);
          if (!b?.memberIds.includes(res.locals.userId) || !a.attachment.key.startsWith(`${a.boardId}/${a.cardId}/${res.locals.userId}/`)) throw new Error('Dosyaya erişiminiz yok.');
          await objectStorage.verify(a.attachment.key, a.attachment.size);
        }
        if (op.action.type === 'resource.save' && op.action.resource.attachment) {
          const resource = op.action.resource, file = resource.attachment!;
          if (!resource.boardId || !state.boards.some(b => b.id === resource.boardId && b.workspaceId === resource.workspaceId && b.memberIds.includes(res.locals.userId)) || !file.key.startsWith(`resources/${resource.id}/${res.locals.userId}/`) || file.uploadedBy !== res.locals.userId) throw new Error('Kaynak dosyasına erişiminiz yok.');
          await objectStorage.verify(file.key, file.size);
        }
        if (op.action.type === 'block.save' && op.action.block.file) {
          const a = op.action, page = (state.pages ?? []).find(p => p.id === a.pageId);
          const file = a.block.file!;
          const allowed = page && (page.boardId ? state.boards.some(b => b.id === page.boardId && b.memberIds.includes(res.locals.userId)) : state.workspaces.some(w => w.id === page.workspaceId && w.memberIds.includes(res.locals.userId)));
          if (!allowed || !file.key.startsWith(`pages/${a.pageId}/${res.locals.userId}/`)) throw new Error('Sayfa dosyasına erişiminiz yok.');
          await objectStorage.verify(file.key, file.size);
        }
        valid.push(op);
      } catch (error) { invalid.push({ id: op.id, message: (error as Error).message }); }
    }
    const result = await repo.sync(res.locals.userId, valid);
    res.json({ ...result, rejected: [...result.rejected, ...invalid], snapshot: visibleSnapshot(result.snapshot, res.locals.userId) });
    if (result.accepted.length) notify();
  });
  app.post('/api/attachments/upload', async (req, res) => {
    const a = z.object({ boardId: z.string(), cardId: z.string(), name: z.string().min(1).max(200), size: z.number().int().positive().max(20 * 1024 * 1024), mime: z.string().max(200) }).parse(req.body);
    const board = (await repo.snapshot()).boards.find(b => b.id === a.boardId);
    if (!board?.memberIds.includes(res.locals.userId) || board.archived || !board.cards.some(c => c.id === a.cardId)) { res.status(403).json({ error: 'Karta erişiminiz yok.' }); return; }
    const key = `${a.boardId}/${a.cardId}/${res.locals.userId}/${randomUUID()}`;
    res.json({ key, url: await objectStorage.upload(key, a.mime, a.size) });
  });
  app.post('/api/pages/attachments/upload', async (req, res) => {
    const a = z.object({ pageId: z.string(), name: z.string().min(1).max(200), size: z.number().int().positive().max(20 * 1024 * 1024), mime: z.string().max(200) }).parse(req.body);
    const state = await repo.snapshot(), page = (state.pages ?? []).find(p => p.id === a.pageId && !p.archived);
    const allowed = page && (page.boardId ? state.boards.some(b => b.id === page.boardId && b.memberIds.includes(res.locals.userId) && !b.archived) : state.workspaces.some(w => w.id === page.workspaceId && w.memberIds.includes(res.locals.userId)));
    if (!allowed) { res.status(403).json({ error: 'Sayfaya erişiminiz yok.' }); return; }
    const key = `pages/${a.pageId}/${res.locals.userId}/${randomUUID()}`;
    res.json({ key, url: await objectStorage.upload(key, a.mime, a.size) });
  });
  app.post('/api/resources/attachments/upload', async (req, res) => {
    const a = z.object({ resourceId: z.string().min(1).max(100), workspaceId: z.string(), boardId: z.string(), name: z.string().min(1).max(200), size: z.number().int().positive().max(20 * 1024 * 1024), mime: z.string().max(200) }).parse(req.body);
    const state = await repo.snapshot();
    if (!state.boards.some(b => b.id === a.boardId && b.workspaceId === a.workspaceId && b.memberIds.includes(res.locals.userId) && !b.archived)) { res.status(403).json({ error: 'Kaynağa erişiminiz yok.' }); return; }
    const key = `resources/${a.resourceId}/${res.locals.userId}/${randomUUID()}`;
    res.json({ key, url: await objectStorage.upload(key, a.mime, a.size) });
  });
  app.get('/api/resources/:resourceId/attachments/:attachmentId', async (req, res) => {
    const state = await repo.snapshot(), resource = (state.resources ?? []).find(r => r.id === req.params.resourceId);
    const board = resource?.boardId && state.boards.find(b => b.id === resource.boardId && b.memberIds.includes(res.locals.userId) && !b.archived);
    if (!resource || !board || resource.projectId && !(state.projects ?? []).some(p => p.id === resource.projectId && p.boardIds.includes(board.id))) { res.status(403).json({ error: 'Kaynağa erişiminiz yok.' }); return; }
    if (resource.attachment?.id !== req.params.attachmentId) { res.status(404).json({ error: 'Dosya bulunamadı.' }); return; }
    res.json({ url: await objectStorage.download(resource.attachment.key, resource.attachment.name) });
  });
  app.get('/api/pages/:pageId/attachments/:attachmentId', async (req, res) => {
    const state = await repo.snapshot(), page = (state.pages ?? []).find(p => p.id === req.params.pageId && !p.archived);
    const allowed = page && (page.boardId ? state.boards.some(b => b.id === page.boardId && b.memberIds.includes(res.locals.userId)) : state.workspaces.some(w => w.id === page.workspaceId && w.memberIds.includes(res.locals.userId)));
    if (!allowed) { res.status(403).json({ error: 'Sayfaya erişiminiz yok.' }); return; }
    const file = page.blocks.find(b => b.file?.id === req.params.attachmentId)?.file;
    if (!file) { res.status(404).json({ error: 'Dosya bulunamadı.' }); return; }
    res.json({ url: await objectStorage.download(file.key, file.name) });
  });
  app.get('/api/attachments/:boardId/:attachmentId', async (req, res) => {
    const board = (await repo.snapshot()).boards.find(b => b.id === req.params.boardId);
    if (!board?.memberIds.includes(res.locals.userId)) { res.status(403).json({ error: 'Erişim reddedildi.' }); return; }
    const file: Attachment | undefined = board.cards.flatMap(c => c.attachments).find(f => f.id === req.params.attachmentId);
    if (!file) { res.status(404).json({ error: 'Dosya bulunamadı.' }); return; }
    res.json({ url: await objectStorage.download(file.key, file.name) });
  });
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof z.ZodError) res.status(400).json({ error: error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ') });
    else if (error.code === '23505') res.status(409).json({ error: 'Bu kayıt zaten var.' });
    else { console.error(error); res.status(500).json({ error: 'Sunucu işlemi tamamlayamadı. Tekrar deneyin.' }); }
  };
  app.use(errors); return app;
}
