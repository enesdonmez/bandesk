import type { Board, Card, MemberAvailability } from './model';
function weekdays(from: string, to: string): number {
  if (to < from) return 0;
  let count = 0;
  for (let day = Date.parse(`${from}T12:00:00Z`), end = Date.parse(`${to}T12:00:00Z`); day <= end; day += 86400000) if (![0, 6].includes(new Date(day).getUTCDay())) count++;
  return count;
}
export function estimateInRange(card: Card, board: Board, from: string, to: string): number {
  if (to < from || card.archived) return 0;
  const estimate = card.estimateHours ?? 0;
  const cycle = card.cycleId && board.cycles?.find(item => item.id === card.cycleId && !item.archived);
  if (cycle) {
    const total = weekdays(cycle.startDate, cycle.endDate);
    return total ? estimate * weekdays(from > cycle.startDate ? from : cycle.startDate, to < cycle.endDate ? to : cycle.endDate) / total : 0;
  }
  return card.dueDate && card.dueDate >= from && card.dueDate <= to ? estimate : 0;
}
export function capacityHours(availability: MemberAvailability | undefined, from: string, to: string): number {
  if (to < from) return 0;
  const start = Date.parse(`${from}T12:00:00Z`), end = Date.parse(`${to}T12:00:00Z`);
  let workdays = 0, leave = 0;
  for (let day = start; day <= end; day += 86400000) {
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    workdays++;
    const date = new Date(day).toISOString().slice(0, 10);
    leave += Math.min((availability?.weeklyHours ?? 40) / 5, (availability?.timeOff ?? []).filter(item => item.startDate <= date && date <= item.endDate).reduce((sum, item) => sum + item.hoursPerDay, 0));
  }
  return Math.max(0, workdays * (availability?.weeklyHours ?? 40) / 5 - leave);
}
