import { describe, expect, it } from 'vitest';
import { testServer } from './support';
import { uid, type Action } from '../shared/model';
import { createHash } from 'node:crypto';

async function post(url: string, body: unknown, token?: string) { const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) }); return { status: response.status, data: await response.json() }; }
describe('requester portal', () => {
  it('keeps requests by email and consumes verification links once', async () => {
    const sent: { email: string; link: string }[] = [];
    const server = await testServer(0, async (email, link) => { sent.push({ email, link }); return true; });
    try {
      const owner = (await post(server.url + '/api/auth/register', { email: 'owner@demo.test', password: 'test-password-123', name: 'Owner' })).data;
      const actions: Action[] = [{ type: 'workspace.create', workspaceId: 'w', name: 'W' }, { type: 'board.create', workspaceId: 'w', boardId: 'b', title: 'Board', color: '#8877cc' }, { type: 'list.create', boardId: 'b', listId: 'l', title: 'Inbox' }, { type: 'form.save', boardId: 'b', form: { id: 'f', name: 'Request', listId: 'l', propertyIds: [] } }];
      for (const action of actions) { const result = await post(server.url + '/api/sync', { operations: [{ id: uid(), actorId: owner.user.id, createdAt: new Date().toISOString(), action }] }, owner.token); expect(result.data.accepted).toHaveLength(1); }
      const first = await post(server.url + '/public/forms/b/f', { email: 'first@demo.test', title: 'First', description: 'Private first' });
      const second = await post(server.url + '/public/forms/b/f', { email: 'second@demo.test', title: 'Second', description: 'Private second' });
      expect(first.status).toBe(201); expect(second.status).toBe(201);
      expect(sent).toHaveLength(2);
      const token = new URL(sent[0].link).searchParams.get('token');
      const expired = 'expired-token-with-enough-length-123456789';
      await server.repo.createPortalToken(createHash('sha256').update(expired).digest('hex'), 'first@demo.test', new Date(Date.now() - 1000));
      expect((await post(server.url + '/public/portal/verify', { token: expired })).status).toBe(401);
      const verification = await post(server.url + '/public/portal/verify', { token });
      expect(verification.status).toBe(200);
      expect((await post(server.url + '/public/portal/verify', { token })).status).toBe(401);
      const response = await fetch(server.url + '/public/portal/requests', { headers: { Authorization: `Bearer ${verification.data.session}` } });
      const portal = await response.json();
      expect(portal.requests).toHaveLength(1);
      expect(portal.requests[0].text).toBe('Private first');
      expect(JSON.stringify(portal)).not.toContain('Private second');
      const teamSnapshot = await fetch(server.url + '/api/snapshot', { headers: { Authorization: `Bearer ${verification.data.session}` } });
      expect(teamSnapshot.status).toBe(401);
    } finally { await server.close(); }
  }, 60_000);
  it('keeps a request when email delivery is unavailable', async () => {
    const server = await testServer();
    try {
      const owner = (await post(server.url + '/api/auth/register', { email: 'owner@demo.test', password: 'test-password-123', name: 'Owner' })).data;
      for (const action of [{ type: 'workspace.create', workspaceId: 'w', name: 'W' }, { type: 'board.create', workspaceId: 'w', boardId: 'b', title: 'Board', color: '#8877cc' }, { type: 'list.create', boardId: 'b', listId: 'l', title: 'Inbox' }, { type: 'form.save', boardId: 'b', form: { id: 'f', name: 'Request', listId: 'l', propertyIds: [] } }] as Action[]) await post(server.url + '/api/sync', { operations: [{ id: uid(), actorId: owner.user.id, createdAt: new Date().toISOString(), action }] }, owner.token);
      const response = await post(server.url + '/public/forms/b/f', { email: 'first@demo.test', title: 'Request', description: 'Retained' });
      expect(response.status).toBe(201); expect(response.data.emailSent).toBe(false);
      const snapshot = await fetch(server.url + '/api/snapshot', { headers: { Authorization: `Bearer ${owner.token}` } }).then(r => r.json());
      expect(snapshot.boards[0].cards[0].customerRequests[0].requesterEmail).toBe('first@demo.test');
    } finally { await server.close(); }
  }, 60_000);
});
