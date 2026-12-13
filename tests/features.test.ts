import { describe, expect, it } from 'vitest';
import { createDemo } from '../shared/demo';
import { applyOperation, operationSchema, visibleSnapshot, type Action, type Operation } from '../shared/model';
import { testServer } from './support';

const op = (action: Action, actorId = 'demo-ada'): Operation => ({ id: crypto.randomUUID(), actorId, createdAt: new Date().toISOString(), action });

describe('Notion-inspired Bandesk features', () => {
  it('stores customer requests and validated GitHub links on a card', () => {
    const base = createDemo(), createdAt = new Date().toISOString();
    const next = applyOperation(base, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: {
      customerRequests: [{ id: 'request-1', text: 'Mobil görünümde dışa aktarım', sourceUrl: 'https://example.com/feedback/1', createdAt }],
      githubLinks: [{ id: 'gh-1', title: 'Fix export', url: 'https://github.com/acme/app/pull/12', kind: 'pull-request' }],
    } }));
    expect(next.boards[0].cards.find(card => card.id === 'card-0')).toMatchObject({ customerRequests: [{ text: 'Mobil görünümde dışa aktarım' }], githubLinks: [{ kind: 'pull-request' }] });
    expect(operationSchema.safeParse(op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { githubLinks: [{ id: 'bad', title: 'Fake', url: 'https://example.com/pull/12', kind: 'pull-request' }] } })).success).toBe(false);
  });
  it('stores dated project health updates through normal operations', () => {
    const base = createDemo(), update = { id: 'update-1', authorId: 'demo-ada', createdAt: new Date().toISOString(), health: 'at-risk' as const, text: 'Tedarikçi yanıtı gecikiyor.' };
    const next = applyOperation(base, op({ type: 'project.save', project: { id: 'project-1', workspaceId: 'studio', name: 'Launch', description: '', status: 'started', targetDate: null, boardIds: ['launch'], milestones: [], updates: [update] } }));
    expect(next.projects?.[0].updates).toEqual([update]);
  });
  it('keeps saved views on the board without altering cards', () => {
    const base = createDemo(), cards = structuredClone(base.boards[0].cards);
    const view = { id: 'my-week', name: 'Bu hafta', type: 'calendar' as const, labelId: null, memberId: null, due: 'week' as const, sort: 'due' as const };
    const next = applyOperation(base, op({ type: 'view.save', boardId: 'launch', view }));
    expect(next.boards[0].views).toEqual([view]);
    expect(next.boards[0].cards).toEqual(cards);
  });
  it('rejects circular parent and dependency links', () => {
    let s = createDemo();
    s = applyOperation(s, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-1', patch: { parentCardId: 'card-0', dependencyIds: ['card-0'] } }));
    expect(() => applyOperation(s, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { parentCardId: 'card-1' } }))).toThrow('döngü');
    expect(() => applyOperation(s, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { dependencyIds: ['card-1'] } }))).toThrow('döngü');
  });
  it('merges edits to different page blocks and limits visibility', () => {
    let s = createDemo();
    s = applyOperation(s, op({ type: 'page.create', workspaceId: 'studio', boardId: 'launch', pageId: 'p', parentId: null, title: 'Brief' }));
    s = applyOperation(s, op({ type: 'block.save', pageId: 'p', block: { id: 'one', type: 'heading', text: 'Draft' } }, 'demo-emre'));
    s = applyOperation(s, op({ type: 'block.save', pageId: 'p', block: { id: 'two', type: 'text', text: 'Notes' } }, 'demo-deniz'));
    s = applyOperation(s, op({ type: 'block.save', pageId: 'p', block: { id: 'one', type: 'heading', text: 'Final' } }));
    expect(s.pages?.[0].blocks.map(b => b.text)).toEqual(['Final', 'Notes']);
    expect(visibleSnapshot(s, 'stranger').pages).toEqual([]);
  });
  it('accepts form submissions as cards with custom properties', () => {
    let s = createDemo();
    s = applyOperation(s, op({ type: 'property.save', boardId: 'launch', property: { id: 'size', name: 'Boyut', type: 'number', options: [] } }));
    s = applyOperation(s, op({ type: 'form.save', boardId: 'launch', form: { id: 'intake', name: 'Talep', listId: 'list-0', propertyIds: ['size'] } }));
    s = applyOperation(s, op({ type: 'form.submit', boardId: 'launch', formId: 'intake', cardId: 'new', title: 'Request', description: 'Details', properties: { size: '3' } }));
    expect(s.boards[0].cards.find(c => c.id === 'new')).toMatchObject({ title: 'Request', properties: { size: '3' } });
  });
  it('creates each due recurring card once in the server transaction', async () => {
    const server = await testServer();
    try {
      await server.repo.createUser({ id: 'owner', name: 'Owner', email: 'owner@local', color: '#2563eb', passwordHash: 'unused' });
      const run = async (action: Action) => server.repo.sync('owner', [{ ...op(action, 'owner'), id: crypto.randomUUID() }]);
      await run({ type: 'workspace.create', workspaceId: 'w', name: 'Team' });
      await run({ type: 'board.create', workspaceId: 'w', boardId: 'b', title: 'Board', color: '#2563eb' });
      await run({ type: 'list.create', boardId: 'b', listId: 'l', title: 'Backlog' });
      await run({ type: 'template.save', boardId: 'b', template: { id: 'weekly', name: 'Review', listId: 'l', title: 'Review', description: '', labelIds: [], memberIds: [], checklists: [], repeat: 'weekly', nextRun: '2026-01-05', lastRun: null } });
      expect(await server.repo.runRecurring('2026-01-05')).toBe(1);
      expect(await server.repo.runRecurring('2026-01-05')).toBe(0);
      expect((await server.repo.snapshot()).boards[0].cards).toHaveLength(1);
    } finally { await server.close(); }
  });
});
