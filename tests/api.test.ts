import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { testServer } from './support';
import { uid, type Action, type Operation } from '../shared/model';
import { WebSocket } from 'ws';
let server: Awaited<ReturnType<typeof testServer>>;
let owner: { token: string; user: { id: string } }, member: typeof owner, outsider: typeof owner;
const password = 'test-password-123';
async function api(path: string, token?: string, body?: unknown) {
  const response = await fetch(server.url + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, data: await response.json() };
}
function op(action: Action, actorId = owner.user.id): Operation { return { id: uid(), actorId, action, createdAt: new Date().toISOString() }; }
async function sync(operations: Operation[], token = owner.token) { return (await api('/api/sync', token, { operations })).data; }
beforeAll(async () => {
  server = await testServer();
  owner = (await api('/api/auth/register', undefined, { email: 'owner@test.dev', password, name: 'Owner' })).data;
  member = (await api('/api/auth/register', undefined, { email: 'member@test.dev', password, name: 'Member' })).data;
  outsider = (await api('/api/auth/register', undefined, { email: 'other@test.dev', password, name: 'Other' })).data;
}, 60_000);
afterAll(async () => server?.close());
describe.sequential('PostgreSQL-backed authenticated API', () => {
  it('protects endpoints and validates credentials', async () => {
    expect((await api('/api/snapshot')).status).toBe(401);
    expect((await api('/api/auth/login', undefined, { email: 'owner@test.dev', password: 'wrong-password' })).status).toBe(401);
    expect((await api('/api/auth/login', undefined, { email: 'owner@test.dev', password })).data.user.id).toBe(owner.user.id);
  });
  it('creates ordered lists and makes replay idempotent after a lost response', async () => {
    const actions: Action[] = [{ type: 'workspace.create', workspaceId: 'w', name: 'Team' }, { type: 'board.create', workspaceId: 'w', boardId: 'b', title: 'Launch', color: '#8877cc' }, ...['l1', 'l2'].map(listId => ({ type: 'list.create' as const, boardId: 'b', listId, title: listId }))];
    const operations = actions.map(a => op(a));
    const first = await sync(operations), replay = await sync(operations);
    expect(first.accepted).toHaveLength(4); expect(replay.snapshot.revision).toBe(first.snapshot.revision);
    expect(replay.snapshot.boards[0].lists).toHaveLength(2);
  });
  it('keeps board membership separate and rejects non-admin settings', async () => {
    expect((await api('/api/snapshot', outsider.token)).data.boards).toHaveLength(0);
    const denied = await sync([op({ type: 'list.create', boardId: 'b', listId: 'hack', title: 'No' }, outsider.user.id)], outsider.token);
    expect(denied.rejected).toHaveLength(1);
    await sync([op({ type: 'board.invite', boardId: 'b', email: 'member@test.dev' })]);
    const state = (await api('/api/snapshot', member.token)).data;
    expect(state.boards).toHaveLength(1); expect(state.workspaces[0].memberIds).not.toContain(member.user.id);
    const result = await sync([op({ type: 'board.patch', boardId: 'b', patch: { title: 'Forbidden' } }, member.user.id)], member.token);
    expect(result.rejected[0].message).toContain('yöneticisi');
    expect((await sync([op({ type: 'board.create', workspaceId: 'w', boardId: 'forbidden', title: 'No', color: '#8877cc' }, member.user.id)], member.token)).rejected).toHaveLength(1);
  });
  it('moves cards deterministically and uses server acceptance order for scalar edits', async () => {
    await sync([op({ type: 'card.create', boardId: 'b', cardId: 'c1', listId: 'l1', title: 'First' }), op({ type: 'card.create', boardId: 'b', cardId: 'c2', listId: 'l2', title: 'Second' })]);
    const result = await sync([op({ type: 'card.move', boardId: 'b', cardId: 'c1', listId: 'l2', beforeId: 'c2' }), op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { title: 'A' } })]);
    expect(result.snapshot.boards[0].cards.find((c: { id: string }) => c.id === 'c1').position).toBe(0);
    const final = await sync([op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { title: 'B' } }, member.user.id)], member.token);
    expect(final.snapshot.boards[0].cards.find((c: { id: string }) => c.id === 'c1').title).toBe('B');
    expect((await sync([op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { memberIds: [outsider.user.id] } })])).rejected).toHaveLength(1);
  });
  it('appends comments without duplicates and rejects actor spoofing', async () => {
    const comment = op({ type: 'comment.add', boardId: 'b', cardId: 'c1', commentId: 'comment', text: 'Hello' });
    await sync([comment]); const result = await sync([comment]);
    expect(result.snapshot.boards[0].cards.find((c: { id: string }) => c.id === 'c1').comments).toHaveLength(1);
    const spoofed = await sync([op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { title: 'Spoofed' } })], outsider.token);
    expect(spoofed.rejected).toHaveLength(1);
  });
  it('checks attachment ownership, size and board access', async () => {
    const upload = await api('/api/attachments/upload', owner.token, { boardId: 'b', cardId: 'c1', name: 'note.txt', size: 5, mime: 'text/plain' });
    await fetch(upload.data.url, { method: 'PUT', body: 'hello', headers: { 'Content-Type': 'text/plain' } });
    const attachment = { id: 'f', name: 'note.txt', key: upload.data.key, size: 5, mime: 'text/plain', uploadedBy: owner.user.id };
    expect((await sync([op({ type: 'attachment.add', boardId: 'b', cardId: 'c1', attachment })])).accepted).toHaveLength(1);
    expect((await api('/api/attachments/b/f', member.token)).status).toBe(200);
    expect((await api('/api/attachments/b/f', outsider.token)).status).toBe(403);
    expect((await sync([op({ type: 'attachment.add', boardId: 'b', cardId: 'c1', attachment: { ...attachment, id: 'bad', size: 6 } })])).rejected).toHaveLength(1);
  });
  it('notifies authenticated websocket clients', async () => {
    const ws = new WebSocket(server.url.replace('http', 'ws') + '/ws');
    const messages: string[] = [];
    ws.on('message', raw => messages.push(JSON.parse(raw.toString()).type));
    await new Promise<void>(resolve => ws.on('open', resolve)); ws.send(JSON.stringify({ token: member.token }));
    await new Promise(resolve => setTimeout(resolve, 50));
    await sync([op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { description: 'Changed' } })]);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(messages).toContain('ready'); expect(messages).toContain('changed'); ws.close();
  });
  it('keeps page blocks separate, uploads page files and limits file access', async () => {
    await sync([op({ type: 'page.create', workspaceId: 'w', boardId: 'b', pageId: 'notes', parentId: null, title: 'Notes' })]);
    await sync([op({ type: 'block.save', pageId: 'notes', block: { id: 'heading', type: 'heading', text: 'Project' } })]);
    await sync([op({ type: 'block.save', pageId: 'notes', block: { id: 'body', type: 'text', text: 'Draft' } }, member.user.id)], member.token);
    const upload = await api('/api/pages/attachments/upload', owner.token, { pageId: 'notes', name: 'brief.txt', size: 5, mime: 'text/plain' });
    expect(upload.status).toBe(200);
    await fetch(upload.data.url, { method: 'PUT', body: 'hello', headers: { 'Content-Type': 'text/plain' } });
    const file = { id: 'page-file', name: 'brief.txt', key: upload.data.key, size: 5, mime: 'text/plain', uploadedBy: owner.user.id };
    await sync([op({ type: 'block.save', pageId: 'notes', block: { id: 'file', type: 'file', text: 'brief.txt', file } })]);
    const state = (await api('/api/snapshot', member.token)).data;
    expect(state.pages[0].blocks.map((b: { id: string }) => b.id)).toEqual(['heading', 'body', 'file']);
    expect((await api('/api/pages/notes/attachments/page-file', member.token)).status).toBe(200);
    expect((await api('/api/pages/notes/attachments/page-file', outsider.token)).status).toBe(403);
  });
  it('delivers @mention notifications only to the mentioned member', async () => {
    await sync([op({ type: 'comment.add', boardId: 'b', cardId: 'c1', commentId: 'mention', text: 'Please review @Member' })]);
    const recipient = (await api('/api/snapshot', member.token)).data;
    const other = (await api('/api/snapshot', outsider.token)).data;
    expect(recipient.inbox.some((n: { text: string }) => n.text.includes('bahsedildi'))).toBe(true);
    expect(other.inbox).toHaveLength(0);
  });
  it('rejects queued changes after membership revocation', async () => {
    const queued = op({ type: 'card.patch', boardId: 'b', cardId: 'c1', patch: { title: 'Offline edit after revocation' } }, member.user.id);
    await sync([op({ type: 'board.member.remove', boardId: 'b', memberId: member.user.id })]);
    const result = await sync([queued], member.token);
    expect(result.rejected).toHaveLength(1); expect(result.snapshot.boards).toHaveLength(0);
    expect((await sync([op({ type: 'board.member.remove', boardId: 'b', memberId: owner.user.id })])).rejected).toHaveLength(1);
  });
});
