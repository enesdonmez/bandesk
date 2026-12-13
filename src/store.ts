import { useSyncExternalStore } from 'react';
import { applyOperation, actionSchema, emptySnapshot, uid, type Action, type Attachment, type Persisted, type Session, type Snapshot, type WorkspaceResource } from '../shared/model';
import { createDemo, demoUser } from '../shared/demo';
import { storage } from './storage';
import { normalizeApiUrl } from './apiUrl';
class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }

export class PanoStore {
  data: Persisted = { base: emptySnapshot(), pending: [], rejected: [], session: null, demo: true };
  snapshot = this.data.base;
  status: 'loading' | 'local' | 'syncing' | 'online' | 'offline' | 'expired' = 'loading';
  error = '';
  private version = 0;
  private listeners = new Set<() => void>();
  private saveChain = Promise.resolve();
  private syncing = false;
  private generation = 0;
  private again = false;
  private socket: WebSocket | null = null;
  private retry: ReturnType<typeof setTimeout> | undefined;
  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => { this.listeners.delete(fn); }; };
  getVersion = () => this.version;
  get user() { return this.data.session?.user ?? demoUser; }
  private emit() {
    this.snapshot = this.data.pending.reduce((state, op) => { try { return applyOperation(state, op); } catch { return state; } }, this.data.base);
    this.version++; this.listeners.forEach(fn => fn());
  }
  private persist() {
    const value = structuredClone(this.data);
    const write = this.saveChain.catch(() => {}).then(() => storage.save(value));
    this.saveChain = write;
    write.catch(error => { this.error = `Yerel kayıt başarısız: ${error.message}. Uygulamayı kapatmadan tekrar deneyin.`; this.emit(); });
    return write;
  }
  async init() {
    try {
      const cached = await storage.load();
      this.data = cached ?? { base: createDemo(), pending: [], rejected: [], session: null, demo: true, selectedBoardId: 'launch' };
      this.status = this.data.demo ? 'local' : this.data.session ? 'offline' : 'expired';
      this.emit(); await this.persist(); this.connect(); void this.sync();
      window.addEventListener('online', () => { this.connect(); void this.sync(); });
      window.addEventListener('offline', () => { if (!this.data.demo) { this.status = 'offline'; this.emit(); } });
      setInterval(() => { if (this.data.session && navigator.onLine) void this.sync(); }, 15_000);
    } catch (error) { this.error = (error as Error).message; this.status = 'local'; this.emit(); }
  }
  selectBoard(id: string) { this.data.selectedBoardId = id; this.emit(); void this.persist(); }
  async dispatch(action: Action) {
    action = actionSchema.parse(action);
    const op = { id: uid(), actorId: this.user.id, createdAt: new Date().toISOString(), action };
    if (!this.data.demo && !this.data.session) throw new Error('Önce giriş yapın.');
    if (this.data.demo) this.data.base = applyOperation(this.data.base, op);
    else {
      if (action.type !== 'board.invite') applyOperation(this.snapshot, op);
      this.data.pending.push(op);
    }
    this.emit(); await this.persist(); void this.sync();
  }
  async request(path: string, options: RequestInit = {}) {
    const session = this.data.session;
    if (!session) throw new Error('Giriş gerekli.');
    const apiUrl = normalizeApiUrl(session.apiUrl);
    const response = await fetch(`${apiUrl}${path}`, { ...options, signal: AbortSignal.timeout(15_000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.token}`, ...options.headers } });
    const data = await response.json();
    if (!response.ok) { if (response.status === 401 && this.data.session === session) this.status = 'expired'; throw new ApiError(data.error || 'Sunucuya ulaşılamadı.', response.status); }
    return data;
  }
  async authenticate(mode: 'login' | 'register', apiUrl: string, email: string, password: string, name: string) {
    apiUrl = normalizeApiUrl(apiUrl);
    const response = await fetch(`${apiUrl}/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, name: name || undefined }), signal: AbortSignal.timeout(15_000) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error ?? 'Giriş yapılamadı.');
    if (this.data.pending.length && this.data.session?.user.id !== result.user.id) throw new Error('Bekleyen işlemleriniz var. Önce aynı hesapla giriş yapın.');
    this.generation++; this.socket?.close(); this.socket = null;
    const same = this.data.session?.user.id === result.user.id;
    const session: Session = { ...result, apiUrl };
    this.data = { base: same ? this.data.base : emptySnapshot(), pending: same ? this.data.pending : [], rejected: same ? this.data.rejected : [], session, demo: false };
    this.status = 'syncing'; this.error = ''; this.emit(); await this.persist(); this.connect(); await this.sync();
  }
  async logout() {
    if (this.data.pending.length) throw new Error('Bekleyen değişiklikler var. Önce eşzamanlayın veya eşzamanlama panelinden vazgeçin.');
    this.generation++; this.socket?.close(); this.socket = null; clearTimeout(this.retry);
    this.data = { base: emptySnapshot(), pending: [], rejected: [], session: null, demo: false };
    this.status = 'expired'; this.emit(); await this.persist();
  }
  async startDemo() {
    if (this.data.pending.length) throw new Error('Bekleyen değişiklikleri önce eşzamanlayın.');
    this.generation++; this.socket?.close(); this.socket = null; clearTimeout(this.retry);
    this.data = { base: createDemo(), pending: [], rejected: [], session: null, demo: true, selectedBoardId: 'launch' };
    this.status = 'local'; this.error = ''; this.emit(); await this.persist();
  }
  async discardPending() { if (this.syncing) throw new Error('Eşzamanlama tamamlanana kadar bekleyin.'); this.data.pending = []; this.emit(); await this.persist(); }
  async dismissRejection(id: string) { this.data.rejected = this.data.rejected.filter(r => r.id !== id); this.emit(); await this.persist(); }
  async retryRejection(id: string) {
    const r = this.data.rejected.find(r => r.id === id); if (!r) return;
    await this.dispatch(r.operation.action); await this.dismissRejection(id);
  }
  private connect() {
    clearTimeout(this.retry);
    if (!this.data.session || !navigator.onLine) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) return;
    const session = this.data.session;
    const ws = new WebSocket(session.apiUrl.replace(/^http/, 'ws') + '/ws'); this.socket = ws;
    ws.onopen = () => ws.send(JSON.stringify({ token: session.token }));
    ws.onmessage = () => { void this.sync(); };
    ws.onerror = () => {};
    ws.onclose = () => { if (this.socket === ws) { this.socket = null; if (this.data.session && this.status !== 'expired') this.retry = setTimeout(() => this.connect(), 5000); } };
  }
  async sync() {
    if (!this.data.session || this.data.demo || this.status === 'expired') return;
    if (this.syncing) { this.again = true; return; }
    if (!navigator.onLine) { this.status = 'offline'; this.emit(); return; }
    this.syncing = true; this.status = 'syncing'; this.emit();
    const generation = this.generation;
    try {
      await this.saveChain;
      do {
        this.again = false;
        let op = this.data.pending[0];
        if (op?.action.type === 'attachment.add' && op.action.attachment.key.startsWith('local:')) {
          try {
          const file = op.action.attachment;
          const bytes = await storage.getFile(file.id); if (!bytes) throw new Error('Yerel dosya bulunamadı. Eşzamanlama panelinden işlemi kaldırın.');
          const upload = await this.request('/api/attachments/upload', { method: 'POST', body: JSON.stringify({ boardId: op.action.boardId, cardId: op.action.cardId, name: file.name, size: file.size, mime: file.mime }) });
          const response = await fetch(upload.url, { method: 'PUT', headers: { 'Content-Type': file.mime || 'application/octet-stream' }, body: new Uint8Array(bytes).buffer, signal: AbortSignal.timeout(60_000) });
          if (!response.ok) throw new Error('Dosya yüklenemedi. Bağlantı gelince tekrar denenecek.');
          if (generation !== this.generation) return;
          op = { ...op, action: { ...op.action, attachment: { ...file, key: upload.key } } };
          this.data.pending[0] = op; await this.persist();
          } catch (error) {
            if (error instanceof ApiError && [400, 403, 404].includes(error.status)) {
              this.data.rejected.push({ id: op.id, message: error.message, operation: op });
              this.data.pending = this.data.pending.filter(p => p.id !== op.id); this.emit(); await this.persist(); continue;
            }
            throw error;
          }
        }
        if (op?.action.type === 'block.save' && op.action.block.file?.key.startsWith('local:')) {
          try {
            const file = op.action.block.file;
            const bytes = await storage.getFile(file.id); if (!bytes) throw new Error('Yerel sayfa dosyası bulunamadı.');
            const upload = await this.request('/api/pages/attachments/upload', { method: 'POST', body: JSON.stringify({ pageId: op.action.pageId, name: file.name, size: file.size, mime: file.mime }) });
            const response = await fetch(upload.url, { method: 'PUT', headers: { 'Content-Type': file.mime }, body: new Uint8Array(bytes).buffer, signal: AbortSignal.timeout(60_000) });
            if (!response.ok) throw new Error('Sayfa dosyası yüklenemedi.');
            if (generation !== this.generation) return;
            op = { ...op, action: { ...op.action, block: { ...op.action.block, file: { ...file, key: upload.key } } } };
            this.data.pending[0] = op; await this.persist();
          } catch (error) {
            if (error instanceof ApiError && [400, 403, 404].includes(error.status)) {
              this.data.rejected.push({ id: op.id, message: error.message, operation: op });
              this.data.pending = this.data.pending.filter(p => p.id !== op.id); this.emit(); await this.persist(); continue;
            }
            throw error;
          }
        }
        if (op?.action.type === 'resource.save' && op.action.resource.attachment?.key.startsWith('local:')) {
          try {
            const resource = op.action.resource, file = resource.attachment!;
            const bytes = await storage.getFile(file.id); if (!bytes) throw new Error('Yerel kaynak dosyası bulunamadı.');
            const upload = await this.request('/api/resources/attachments/upload', { method: 'POST', body: JSON.stringify({ resourceId: resource.id, workspaceId: resource.workspaceId, boardId: resource.boardId, name: file.name, size: file.size, mime: file.mime }) });
            const response = await fetch(upload.url, { method: 'PUT', headers: { 'Content-Type': file.mime }, body: new Uint8Array(bytes).buffer, signal: AbortSignal.timeout(60_000) });
            if (!response.ok) throw new Error('Kaynak dosyası yüklenemedi.');
            if (generation !== this.generation) return;
            op = { ...op, action: { ...op.action, resource: { ...resource, attachment: { ...file, key: upload.key } } } };
            this.data.pending[0] = op; await this.persist();
          } catch (error) {
            if (error instanceof ApiError && [400, 403, 404].includes(error.status)) {
              this.data.rejected.push({ id: op.id, message: error.message, operation: op });
              this.data.pending = this.data.pending.filter(p => p.id !== op.id); this.emit(); await this.persist(); continue;
            }
            throw error;
          }
        }
        const result: { snapshot: Snapshot; accepted: string[]; rejected: { id: string; message: string }[] } = await this.request('/api/sync', { method: 'POST', body: JSON.stringify({ operations: op ? [op] : [] }) });
        if (generation !== this.generation) return;
        if (result.snapshot.revision >= this.data.base.revision) this.data.base = result.snapshot;
        const completed = new Set([...result.accepted, ...result.rejected.map(r => r.id)]);
        for (const r of result.rejected) {
          const operation = this.data.pending.find(p => p.id === r.id);
          if (operation) this.data.rejected.push({ ...r, operation });
        }
        this.data.pending = this.data.pending.filter(p => !completed.has(p.id));
        this.error = ''; this.emit(); await this.persist();
      } while (this.data.pending.length || this.again);
      this.status = 'online';
    } catch (error) { if (generation === this.generation) { if (this.status !== ('expired' as string)) this.status = 'offline'; this.error = (error as Error).message; } }
    finally { this.syncing = false; this.emit(); if (generation !== this.generation && this.data.session) void this.sync(); }
  }
  async addAttachment(boardId: string, cardId: string, file: File) {
    if (file.size === 0 || file.size > 20 * 1024 * 1024) throw new Error('Dosya boyutu 1 bayt ile 20 MB arasında olmalı.');
    const id = uid(); await storage.putFile(id, new Uint8Array(await file.arrayBuffer()));
    await this.dispatch({ type: 'attachment.add', boardId, cardId, attachment: { id, name: file.name.slice(0, 200), key: `local:${id}`, size: file.size, mime: file.type || 'application/octet-stream', uploadedBy: this.user.id } });
  }
  async addPageAttachment(pageId: string, blockId: string, file: File) {
    if (file.size === 0 || file.size > 20 * 1024 * 1024) throw new Error('Dosya boyutu 1 bayt ile 20 MB arasında olmalı.');
    const id = uid(); await storage.putFile(id, new Uint8Array(await file.arrayBuffer()));
    await this.dispatch({ type: 'block.save', pageId, block: { id: blockId, type: 'file', text: file.name, file: { id, name: file.name.slice(0, 200), key: `local:${id}`, size: file.size, mime: file.type || 'application/octet-stream', uploadedBy: this.user.id } } });
  }
  async addResourceFile(resource: Omit<WorkspaceResource, 'kind' | 'attachment'>, file: File) {
    if (file.size === 0 || file.size > 20 * 1024 * 1024) throw new Error('Dosya boyutu 1 bayt ile 20 MB arasında olmalı.');
    const id = uid(); await storage.putFile(id, new Uint8Array(await file.arrayBuffer()));
    await this.dispatch({ type: 'resource.save', resource: { ...resource, kind: 'file', attachment: { id, name: file.name.slice(0, 200), key: `local:${id}`, size: file.size, mime: file.type || 'application/octet-stream', uploadedBy: this.user.id } } });
  }
  async downloadResource(resourceId: string, file: Attachment) {
    const bytes = await storage.getFile(file.id);
    if (bytes) { const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: file.mime })); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); }
    else { const result = await this.request(`/api/resources/${encodeURIComponent(resourceId)}/attachments/${encodeURIComponent(file.id)}`); await storage.openExternal(result.url); }
  }
  async downloadPageFile(pageId: string, file: Attachment) {
    const bytes = await storage.getFile(file.id);
    if (bytes) { const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: file.mime })); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); }
    else { const result = await this.request(`/api/pages/${encodeURIComponent(pageId)}/attachments/${encodeURIComponent(file.id)}`); await storage.openExternal(result.url); }
  }
  async download(boardId: string, file: Attachment) {
    const bytes = await storage.getFile(file.id);
    if (bytes) {
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: file.mime }));
      const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } else {
      const result = await this.request(`/api/attachments/${encodeURIComponent(boardId)}/${encodeURIComponent(file.id)}`);
      await storage.openExternal(result.url);
    }
  }
}
export const store = new PanoStore();
export function usePano() { useSyncExternalStore(store.subscribe, store.getVersion); return store; }
