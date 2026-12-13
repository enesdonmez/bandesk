import { describe, expect, it } from 'vitest';
import { createDemo } from '../shared/demo';
import { createRequestReport } from '../src/requestReport';

describe('request reporting', () => {
  it('filters delivered work and calculates status durations', () => {
    const state = createDemo(), board = state.boards[0], card = board.cards[0];
    card.customerRequests = [{ id: 'r', text: 'Delivery', sourceUrl: null, createdAt: '2026-10-20T00:00:00.000Z', status: 'delivered', deliverySummary: 'Done', statusHistory: [{ status: 'pending', at: '2026-10-20T00:00:00.000Z' }, { status: 'delivered', at: '2026-10-21T00:00:00.000Z' }] }];
    const result = createRequestReport([board], { boardId: board.id, status: 'delivered', from: '2026-10-20', to: '2026-10-20' }, '2026-10-22T00:00:00.000Z');
    expect(result.delivered).toBe(1);
    expect(result.rows[0].durations).toEqual([{ status: 'pending', hours: 24 }, { status: 'delivered', hours: 24 }]);
    expect(createRequestReport([board], { boardId: board.id, status: 'rejected', from: '', to: '' }, '2026-10-22T00:00:00.000Z').rows).toHaveLength(0);
  });
});
