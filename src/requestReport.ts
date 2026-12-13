import type { Board, RequestStatus } from '../shared/model';
export interface RequestReportFilters { boardId: string; status: RequestStatus | ''; from: string; to: string }
export function createRequestReport(boards: Board[], filters: RequestReportFilters, now: string) {
  const rows = boards.filter(b => !filters.boardId || b.id === filters.boardId).flatMap(board => board.cards.flatMap(card => (card.customerRequests?.length ? card.customerRequests : card.intakeState ? [{ id: card.id, text: card.description || card.title, sourceUrl: null, createdAt: card.createdAt, status: card.intakeState === 'accepted' ? 'accepted' as const : card.intakeState === 'rejected' ? 'rejected' as const : 'pending' as const }] : []).filter(request => (!filters.status || (request.status ?? 'pending') === filters.status) && (!filters.from || request.createdAt.slice(0, 10) >= filters.from) && (!filters.to || request.createdAt.slice(0, 10) <= filters.to)).map(request => {
    const history = request.statusHistory?.length ? request.statusHistory : [{ status: 'pending' as const, at: request.createdAt }];
    const durations = history.map((entry, index) => ({ status: entry.status, hours: Math.max(0, (Date.parse(history[index + 1]?.at ?? now) - Date.parse(entry.at)) / 3600000) }));
    return { board, card, request, durations };
  })));
  return { rows, accepted: rows.filter(row => row.request.status === 'accepted' || row.request.status === 'planned' || row.request.status === 'started' || row.request.status === 'delivered').length, rejected: rows.filter(row => row.request.status === 'rejected').length, delivered: rows.filter(row => row.request.status === 'delivered').length };
}
