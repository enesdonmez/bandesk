import { describe, expect, it } from 'vitest';
import { createDemo } from '../shared/demo';
import { createReport, reportCsv, reportHtml, type ReportFilters } from '../src/reports';

const all: ReportFilters = { boardId: '', memberId: '', dueFrom: '', dueTo: '' };
const today = '2026-10-21';

describe('workspace reports', () => {
  it('combines boards and excludes archived boards, lists and cards', () => {
    const snapshot = createDemo();
    const first = snapshot.boards[0];
    const second = snapshot.boards[1];
    second.lists.push({ id: 'other-list', title: 'Yeni', position: 0, archived: false });
    second.cards.push({ ...structuredClone(first.cards[0]), id: 'other-card', listId: 'other-list', title: 'Başka kart', dueDate: today });
    first.cards[0].archived = true;
    first.lists[1].archived = true;
    let report = createReport(snapshot.boards, snapshot.people, all, today);
    expect(report.totals.total).toBe(7);
    expect(report.byBoard).toEqual([{ name: first.title, count: 6 }, { name: second.title, count: 1 }]);
    second.archived = true;
    report = createReport(snapshot.boards, snapshot.people, all, today);
    expect(report.totals.total).toBe(6);
  });

  it('applies member and inclusive due-date bounds, excluding undated cards', () => {
    const snapshot = createDemo(); const board = snapshot.boards[0];
    board.cards.forEach(card => { card.dueDate = null; });
    board.cards[0].dueDate = today;
    board.cards[1].dueDate = '2026-10-22';
    board.cards[2].dueDate = null;
    const report = createReport(snapshot.boards, snapshot.people, { ...all, boardId: board.id, dueFrom: today, dueTo: '2026-10-22' }, today);
    expect(report.rows.map(row => row.card.id)).toEqual(['card-0', 'card-1']);
    expect(createReport(snapshot.boards, snapshot.people, { ...all, memberId: snapshot.people[0].id }, today).rows.every(row => row.card.memberIds.includes(snapshot.people[0].id))).toBe(true);
    expect(createReport(snapshot.boards, snapshot.people, { ...all, boardId: 'none' }, today).totals.total).toBe(0);
  });

  it('separates completed, overdue and upcoming cards at date boundaries', () => {
    const snapshot = createDemo(); const board = snapshot.boards[0];
    board.cards.forEach(card => { card.dueDate = null; card.completed = false; });
    board.cards[0].dueDate = '2026-10-20';
    board.cards[1].dueDate = today;
    board.cards[2].dueDate = '2026-10-28';
    board.cards[3].dueDate = '2026-10-29';
    board.cards[4].dueDate = '2026-10-20'; board.cards[4].completed = true;
    expect(createReport(snapshot.boards, snapshot.people, all, today).totals).toEqual({ total: 10, completed: 1, open: 9, overdue: 1, upcoming: 2 });
  });

  it('exports UTF-8 CSV and escaped HTML without injecting card titles', () => {
    const snapshot = createDemo();
    snapshot.boards[0].cards[0].title = '<script>"Merhaba; Dünya"</script>';
    const report = createReport(snapshot.boards, snapshot.people, all, today);
    const csv = reportCsv(report);
    expect(csv.startsWith('\uFEFF"Pano";"Liste";"Başlık"')).toBe(true);
    expect(csv).toContain('"<script>""Merhaba; Dünya""</script>"');
    const html = reportHtml(report, 'Studio', all, today);
    expect(html).toContain('&lt;script&gt;&quot;Merhaba; Dünya&quot;&lt;/script&gt;');
    expect(html).toContain('<h2>Kartlar</h2>');
    expect(html).toContain('Tamamlanan');
    expect(html).not.toContain('<script>');
  });
});
