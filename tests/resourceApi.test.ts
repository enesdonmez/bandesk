import { describe, expect, it } from 'vitest';
import { testServer } from './support';
import { uid, type Action } from '../shared/model';
const post = async (url: string, body: unknown, token?: string) => { const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }); return { status: res.status, data: await res.json() }; };
describe('resource API boundaries', () => {
  it('checks board access at upload, sync, download and snapshot', async () => {
    const server = await testServer();
    try {
      const owner = (await post(server.url + '/api/auth/register', { email: 'owner@demo.test', password: 'test-password-123', name: 'Owner' })).data;
      const outsider = (await post(server.url + '/api/auth/register', { email: 'outsider@demo.test', password: 'test-password-123', name: 'Outsider' })).data;
      const member = (await post(server.url + '/api/auth/register', { email: 'member@demo.test', password: 'test-password-123', name: 'Member' })).data;
      const sync = async (action: Action, token = owner.token, actorId = owner.user.id) => post(server.url + '/api/sync', { operations: [{ id: uid(), actorId, createdAt: new Date().toISOString(), action }] }, token);
      await sync({ type: 'workspace.create', workspaceId: 'w', name: 'W' });
      await sync({ type: 'board.create', workspaceId: 'w', boardId: 'b', title: 'B', color: '#8877cc' });
      await sync({ type: 'board.invite', boardId: 'b', email: 'member@demo.test' });
      const uploadBody = { resourceId: 'r', workspaceId: 'w', boardId: 'b', name: 'brief.txt', size: 5, mime: 'text/plain' };
      expect((await post(server.url + '/api/resources/attachments/upload', uploadBody, outsider.token)).status).toBe(403);
      const upload = await post(server.url + '/api/resources/attachments/upload', uploadBody, owner.token);
      expect(upload.status).toBe(200);
      await fetch(upload.data.url, { method: 'PUT', headers: { 'Content-Type': 'text/plain' }, body: 'hello' });
      const resource = { id: 'r', workspaceId: 'w', boardId: 'b', projectId: null, cardId: null, kind: 'file' as const, title: 'Brief', description: '', tags: ['spec'], url: null, attachment: { id: 'file', name: 'brief.txt', key: upload.data.key, size: 5, mime: 'text/plain', uploadedBy: owner.user.id }, createdAt: new Date().toISOString(), createdBy: owner.user.id };
      expect((await sync({ type: 'resource.save', resource })).data.accepted).toHaveLength(1);
      expect((await fetch(server.url + '/api/resources/r/attachments/file', { headers: { Authorization: `Bearer ${owner.token}` } })).status).toBe(200);
      expect((await fetch(server.url + '/api/resources/r/attachments/file', { headers: { Authorization: `Bearer ${member.token}` } })).status).toBe(200);
      expect((await post(server.url + '/api/resources/attachments/upload', { ...uploadBody, resourceId: 'member-resource' }, member.token)).status).toBe(200);
      expect((await fetch(server.url + '/api/resources/r/attachments/file', { headers: { Authorization: `Bearer ${outsider.token}` } })).status).toBe(403);
      const visible = await fetch(server.url + '/api/snapshot', { headers: { Authorization: `Bearer ${outsider.token}` } }).then(r => r.json());
      expect(visible.resources).toHaveLength(0);
      expect((await sync({ type: 'resource.remove', resourceId: 'r' }, outsider.token, outsider.user.id)).data.rejected).toHaveLength(1);
    } finally { await server.close(); }
  }, 60_000);
});
