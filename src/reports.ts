import type { Board, Card, Person } from '../shared/model';

export interface ReportFilters { boardId: string; memberId: string; dueFrom: string; dueTo: string }
export interface ReportRow { board: Board; card: Card; listName: string; members: string; labels: string }
export interface ReportData {
  rows: ReportRow[];
  totals: { total: number; completed: number; open: number; overdue: number; upcoming: number };
  byBoard: { name: string; count: number }[];
  byList: { name: string; count: number }[];
  byMember: { name: string; count: number }[];
}

export function createReport(boards: Board[], people: Person[], filters: ReportFilters, today: string): ReportData {
  const eligible = boards.filter(board => !board.archived && (!filters.boardId || board.id === filters.boardId));
  const peopleById = new Map(people.map(person => [person.id, person.name]));
  const boardCounts = new Map<string, { name: string; count: number }>();
  const listCounts = new Map<string, { name: string; count: number }>();
  const memberCounts = new Map<string, { name: string; count: number }>();
  const rows: ReportRow[] = [];
  let completed = 0, overdue = 0, upcoming = 0;
  const nextWeek = new Date(`${today}T12:00:00Z`); nextWeek.setUTCDate(nextWeek.getUTCDate() + 7);
  const end = nextWeek.toISOString().slice(0, 10);
  const addCount = (map: Map<string, { name: string; count: number }>, key: string, name: string) => { const current = map.get(key); if (current) current.count++; else map.set(key, { name, count: 1 }); };
  for (const board of eligible) {
    const lists = new Map(board.lists.filter(list => !list.archived).map(list => [list.id, list.title]));
    const labels = new Map(board.labels.map(label => [label.id, label.name]));
    for (const card of board.cards) {
      const listName = lists.get(card.listId);
      if (card.archived || !listName || (filters.memberId && !card.memberIds.includes(filters.memberId))
        || (filters.dueFrom && (!card.dueDate || card.dueDate < filters.dueFrom))
        || (filters.dueTo && (!card.dueDate || card.dueDate > filters.dueTo))) continue;
      const members = card.memberIds.map(id => peopleById.get(id)).filter((name): name is string => Boolean(name));
      const labelNames = card.labelIds.map(id => labels.get(id)).filter((name): name is string => Boolean(name));
      rows.push({ board, card, listName, members: members.join(', '), labels: labelNames.join(', ') });
      addCount(boardCounts, board.id, board.title);
      addCount(listCounts, `${board.id}/${card.listId}`, `${board.title} / ${listName}`);
      for (const memberId of card.memberIds) addCount(memberCounts, memberId, peopleById.get(memberId) ?? 'Bilinmeyen üye');
      if (card.completed) completed++;
      else if (card.dueDate && card.dueDate < today) overdue++;
      else if (card.dueDate && card.dueDate <= end) upcoming++;
    }
  }
  rows.sort((a, b) => a.board.title.localeCompare(b.board.title, 'tr') || a.listName.localeCompare(b.listName, 'tr') || a.card.position - b.card.position);
  const sortCounts = (map: Map<string, { name: string; count: number }>) => [...map.values()].sort((a,b) => b.count - a.count || a.name.localeCompare(b.name, 'tr'));
  return {
    rows,
    totals: { total: rows.length, completed, open: rows.length - completed, overdue, upcoming },
    byBoard: sortCounts(boardCounts),
    byList: sortCounts(listCounts),
    byMember: sortCounts(memberCounts),
  };
}
const columns = ['Pano', 'Liste', 'Başlık', 'Durum', 'Son tarih', 'Sorumlular', 'Etiketler', 'Oluşturulma tarihi'];
const fields = (row: ReportRow) => [row.board.title, row.listName, row.card.title, row.card.completed ? 'Tamamlandı' : 'Açık', row.card.dueDate ?? '', row.members, row.labels, row.card.createdAt.slice(0, 10)];
const csvCell = (value: string) => `"${value.replaceAll('"', '""')}"`;
export function reportCsv(report: ReportData) { return '\uFEFF' + [columns, ...report.rows.map(fields)].map(row => row.map(csvCell).join(';')).join('\r\n') + '\r\n'; }

const htmlEscape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
export function reportHtml(report: ReportData, workspaceName: string, filters: ReportFilters, generatedAt: string) {
  const list = (items: { name: string; count: number }[]) => items.length ? `<table><tbody>${items.map(item => `<tr><td>${htmlEscape(item.name)}</td><td>${item.count}</td></tr>`).join('')}</tbody></table>` : '<p>Veri yok.</p>';
  const filterText = [filters.boardId ? `Pano: ${report.rows[0]?.board.title ?? 'Seçili pano'}` : 'Tüm panolar', filters.dueFrom ? `Başlangıç: ${filters.dueFrom}` : '', filters.dueTo ? `Bitiş: ${filters.dueTo}` : '', filters.memberId ? 'Üye filtresi uygulandı' : ''].filter(Boolean).join(' · ');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>@page{size:A4;margin:16mm}body{font:11px Arial,sans-serif;color:#17253b}h1{font-size:22px;color:#2563eb}h2{font-size:15px;margin-top:22px}.muted{color:#65758c}.stats{display:flex;gap:10px;flex-wrap:wrap}.stats div{border:1px solid #d9e2ef;border-radius:6px;padding:10px;min-width:92px}.stats strong{display:block;font-size:18px;color:#2563eb}table{width:100%;border-collapse:collapse;font-size:9px}td,th{border-bottom:1px solid #e4e9f1;padding:5px;text-align:left;overflow-wrap:anywhere}tr{break-inside:avoid}th{background:#eef4fc}</style></head><body><h1>Bandesk · Raporlar</h1><p>${htmlEscape(workspaceName)} · ${htmlEscape(generatedAt)}</p><p class="muted">${htmlEscape(filterText)}</p><div class="stats">${Object.entries({ 'Toplam': report.totals.total, 'Tamamlanan': report.totals.completed, 'Açık': report.totals.open, 'Geciken': report.totals.overdue, '7 gün içinde': report.totals.upcoming }).map(([name, value]) => `<div><strong>${value}</strong>${name}</div>`).join('')}</div><h2>Pano dağılımı</h2>${list(report.byBoard)}<h2>Liste dağılımı</h2>${list(report.byList)}<h2>Üye dağılımı</h2>${list(report.byMember)}<h2>Kartlar</h2><table><thead><tr>${columns.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${report.rows.map(row => `<tr>${fields(row).map(value => `<td>${htmlEscape(value)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
}
