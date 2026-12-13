import { describe, expect, it } from 'vitest';
import { capacityHours, estimateInRange } from '../shared/capacity';
import { createDemo } from '../shared/demo';

describe('capacity calculation', () => {
  it('uses weekdays and subtracts overlapping leave without going negative', () => {
    const member = { personId: 'p', weeklyHours: 40, timeOff: [{ id: 'a', startDate: '2026-10-23', endDate: '2026-10-26', hoursPerDay: 8 }] };
    expect(capacityHours(undefined, '2026-10-19', '2026-10-25')).toBe(40);
    expect(capacityHours(member, '2026-10-19', '2026-10-25')).toBe(32);
    expect(capacityHours(member, '2026-10-26', '2026-10-26')).toBe(0);
    expect(capacityHours(member, '2026-10-27', '2026-10-26')).toBe(0);
  });
  it('prorates a cycle estimate at date boundaries', () => {
    const board = createDemo().boards[0], card = board.cards[0];
    board.cycles = [{ id: 'cycle', name: 'Week', startDate: '2026-10-19', endDate: '2026-10-23', archived: false }];
    card.cycleId = 'cycle'; card.estimateHours = 10;
    expect(estimateInRange(card, board, '2026-10-19', '2026-10-20')).toBe(4);
    expect(estimateInRange(card, board, '2026-10-24', '2026-10-25')).toBe(0);
  });
});
