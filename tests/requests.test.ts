import { describe, expect, it } from 'vitest';
import { createDemo } from '../shared/demo';
import { applyOperation } from '../shared/model';

const op = (action: Parameters<typeof applyOperation>[1]['action']) => ({ id: crypto.randomUUID(), actorId: 'demo-ada', createdAt: new Date().toISOString(), action });
describe('request lifecycle', () => {
  it('enforces transitions and requires a delivery summary', () => {
    let state = createDemo();
    state = applyOperation(state, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { customerRequests: [{ id: 'request', text: 'Please deliver', sourceUrl: null, createdAt: new Date().toISOString(), status: 'pending' }] } }));
    expect(() => applyOperation(state, op({ type: 'request.transition', boardId: 'launch', cardId: 'card-0', requestId: 'request', status: 'delivered' }))).toThrow();
    for (const status of ['accepted', 'planned', 'started'] as const) state = applyOperation(state, op({ type: 'request.transition', boardId: 'launch', cardId: 'card-0', requestId: 'request', status }));
    expect(() => applyOperation(state, op({ type: 'request.transition', boardId: 'launch', cardId: 'card-0', requestId: 'request', status: 'delivered' }))).toThrow('özet');
    state = applyOperation(state, op({ type: 'request.transition', boardId: 'launch', cardId: 'card-0', requestId: 'request', status: 'delivered', deliverySummary: 'Done' }));
    expect(state.boards[0].cards.find(c => c.id === 'card-0')?.customerRequests?.[0]).toMatchObject({ status: 'delivered', deliverySummary: 'Done', statusHistory: expect.arrayContaining([{ status: 'delivered', at: expect.any(String) }]) });
    expect(() => applyOperation(state, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { customerRequests: [{ ...state.boards[0].cards.find(c => c.id === 'card-0')!.customerRequests![0], status: 'pending' }] } }))).toThrow('geçiş');
  });
});
