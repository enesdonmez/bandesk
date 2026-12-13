import { describe, expect, it } from 'vitest';
import { applyOperation, operationSchema, visibleSnapshot, type Snapshot, type WorkspaceResource } from '../shared/model';

const people = [{ id: 'owner', name: 'Owner', email: 'o@example.com', color: '#000000' }, { id: 'member', name: 'Member', email: 'm@example.com', color: '#000000' }];
const state = (): Snapshot => ({ people, workspaces: [{ id: 'w', name: 'W', memberIds: ['owner', 'member'], adminId: 'owner' }], boards: [{ id: 'b', workspaceId: 'w', title: 'Board', description: '', color: '#000000', adminIds: ['owner'], memberIds: ['owner'], labels: [], lists: [], cards: [], archived: false }], revision: 0 });
const resource = (overrides: Partial<WorkspaceResource> = {}): WorkspaceResource => ({ id: 'r', workspaceId: 'w', projectId: null, boardId: 'b', cardId: null, kind: 'note', title: 'Brief', description: '', tags: [], url: null, createdAt: new Date().toISOString(), createdBy: 'owner', ...overrides });
const op = (actorId: string, action: Parameters<typeof applyOperation>[1]['action']) => ({ id: crypto.randomUUID(), actorId, createdAt: new Date().toISOString(), action });

describe('resource boundaries', () => {
  it('hides board resources from workspace members without board access', () => {
    const saved = applyOperation(state(), op('owner', { type: 'resource.save', resource: resource() }));
    expect(visibleSnapshot(saved, 'owner').resources).toHaveLength(1);
    expect(visibleSnapshot(saved, 'member').resources).toHaveLength(0);
    expect(() => applyOperation(saved, op('member', { type: 'resource.remove', resourceId: 'r' }))).toThrow('erişiminiz yok');
  });
  it('allows a board invitee to see and add board resources', () => {
    const base = state();
    base.workspaces[0].memberIds = ['owner'];
    base.boards[0].memberIds = ['owner', 'member'];
    const saved = applyOperation(base, op('owner', { type: 'resource.save', resource: resource() }));
    expect(visibleSnapshot(saved, 'member').resources).toHaveLength(1);
    expect(() => applyOperation(saved, op('member', { type: 'resource.save', resource: resource({ id: 'second', createdBy: 'member' }) }))).not.toThrow();
  });
  it('follows project board access for a project-only resource', () => {
    const base = state();
    base.workspaces[0].memberIds = ['owner'];
    base.boards[0].memberIds = ['owner', 'member'];
    base.projects = [{ id: 'project', workspaceId: 'w', name: 'Project', description: '', status: 'planned', targetDate: null, boardIds: ['b'], milestones: [] }];
    const item = resource({ id: 'project-resource', boardId: null, projectId: 'project', kind: 'link', url: 'https://example.com' });
    const saved = applyOperation(base, op('owner', { type: 'resource.save', resource: item }));
    expect(visibleSnapshot(saved, 'member').resources?.map(r => r.id)).toContain('project-resource');
  });
  it('rejects a cross-workspace rewrite and an invalid leave interval', () => {
    const saved = applyOperation(state(), op('owner', { type: 'resource.save', resource: resource() }));
    expect(() => applyOperation(saved, op('owner', { type: 'resource.save', resource: resource({ workspaceId: 'other' }) }))).toThrow();
    expect(operationSchema.safeParse(op('owner', { type: 'availability.save', availability: { personId: 'owner', weeklyHours: 40, timeOff: [{ id: 'leave', startDate: '2026-10-23', endDate: '2026-10-22', hoursPerDay: 8 }] } })).success).toBe(false);
  });
});
