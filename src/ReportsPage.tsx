import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowLeft, BarChart3 } from 'lucide-react';
import type { Board, Person, Workspace } from '../shared/model';
import { createReport, reportCsv, reportHtml, type ReportFilters } from './reports';
import { createRequestReport, type RequestReportFilters } from './requestReport';
import './reports.css';

export function ReportsPage({ workspace, boards, people, onBack, onOpenCard }: { workspace?: Workspace; boards: Board[]; people: Person[]; onBack: () => void; onOpenCard: (boardId: string, cardId: string) => void }) {
  const [filters, setFilters] = useState<ReportFilters>({ boardId: '', memberId: '', dueFrom: '', dueTo: '' });
  const [error, setError] = useState('');
  const [requestFilters, setRequestFilters] = useState<RequestReportFilters>({ boardId: '', status: '', from: '', to: '' });
  const [busy, setBusy] = useState(false);
  const today = new Date().toLocaleDateString('en-CA');
  const report = useMemo(() => createReport(boards, people, filters, today), [boards, people, filters, today]);
  const requestReport = createRequestReport(boards, requestFilters, new Date().toISOString());
  const members = people.filter(person => boards.some(board => board.memberIds.includes(person.id)));
  const setFilter = (key: keyof ReportFilters, value: string) => { setFilters(current => ({ ...current, [key]: value })); setError(''); };
  async function exportReport(format: 'csv' | 'pdf') {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const content = format === 'csv' ? reportCsv(report) : reportHtml(report, workspace?.name ?? 'Çalışma alanı yok', filters, new Date().toLocaleString('tr-TR'));
      const filename = `Bandesk-Rapor-${today}.${format}`;
      if (window.pano?.saveReport) await window.pano.saveReport(format, filename, content);
      else if (format === 'csv') { const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' })); const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000); }
      else throw new Error('PDF dışa aktarma masaüstü uygulamasında kullanılabilir.');
    } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); }
  }
  const bars = (items: { name: string; count: number }[], listOnly = false) => items.length ? items.map(item => <div className="report-bar" key={item.name}><span title={item.name}>{listOnly ? item.name.split(' / ').at(-1) : item.name}</span><div><i style={{ width: `${item.count / Math.max(1, report.totals.total) * 100}%` }}/></div><b>{item.count}</b></div>) : <p className="muted">Bu filtre için veri yok.</p>;
  return <div className="reports-page" data-testid="reports-page">
    <div className="reports-heading"><div><button className="reports-back" onClick={onBack}><ArrowLeft size={16}/>Panoya dön</button><h1><BarChart3 size={25}/>Raporlar</h1><p>{workspace ? `${workspace.name} çalışma alanındaki işlerin güncel durumu` : 'Raporları görmek için bir çalışma alanı oluşturun.'}</p></div><div className="reports-export"><button className="button" disabled={busy} onClick={() => void exportReport('csv')}><ArrowDownToLine size={15}/>CSV indir</button><button className="button primary" disabled={busy} onClick={() => void exportReport('pdf')}><ArrowDownToLine size={15}/>PDF indir</button></div></div>
    <div className="reports-filters"><label>Pano<select aria-label="Rapor pano filtresi" value={filters.boardId} onChange={e => setFilter('boardId', e.target.value)}><option value="">Tüm panolar</option>{boards.map(board => <option key={board.id} value={board.id}>{board.title}</option>)}</select></label><label>Sorumlu<select aria-label="Rapor üye filtresi" value={filters.memberId} onChange={e => setFilter('memberId', e.target.value)}><option value="">Tüm üyeler</option>{members.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label><label>Son tarih başlangıcı<input aria-label="Son tarih başlangıcı" type="date" value={filters.dueFrom} max={filters.dueTo || undefined} onChange={e => setFilter('dueFrom', e.target.value)}/></label><label>Son tarih bitişi<input aria-label="Son tarih bitişi" type="date" value={filters.dueTo} min={filters.dueFrom || undefined} onChange={e => setFilter('dueTo', e.target.value)}/></label><button className="button" onClick={() => setFilters({ boardId: '', memberId: '', dueFrom: '', dueTo: '' })}>Temizle</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="reports-scroll"><div className="reports-stats">{Object.entries({ 'Toplam kart': report.totals.total, 'Tamamlanan': report.totals.completed, 'Açık': report.totals.open, 'Geciken': report.totals.overdue, '7 gün içinde': report.totals.upcoming }).map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
      <div className="reports-distributions"><section><h2>Panolara göre</h2>{bars(report.byBoard)}</section><section><h2>Listelere göre</h2>{bars(report.byList, true)}</section><section><h2>Üyelere göre</h2>{bars(report.byMember)}</section></div>
      <section className="reports-table-section"><div className="reports-table-title"><h2>Talep ve teslim</h2><span>{requestReport.rows.length} sonuç</span></div><div className="reports-filters"><label>Pano<select aria-label="Talep raporu pano filtresi" value={requestFilters.boardId} onChange={e => setRequestFilters({ ...requestFilters, boardId: e.target.value })}><option value="">Tüm panolar</option>{boards.map(board => <option key={board.id} value={board.id}>{board.title}</option>)}</select></label><label>Durum<select aria-label="Talep raporu durum filtresi" value={requestFilters.status} onChange={e => setRequestFilters({ ...requestFilters, status: e.target.value as RequestReportFilters['status'] })}><option value="">Tüm durumlar</option>{['pending','reviewing','accepted','planned','started','delivered','rejected'].map(value => <option key={value} value={value}>{value}</option>)}</select></label><label>Başlangıç<input type="date" value={requestFilters.from} onChange={e => setRequestFilters({ ...requestFilters, from: e.target.value })}/></label><label>Bitiş<input type="date" value={requestFilters.to} onChange={e => setRequestFilters({ ...requestFilters, to: e.target.value })}/></label></div><p>Kabul edilen: {requestReport.accepted} · Reddedilen: {requestReport.rejected} · Teslim edilen: {requestReport.delivered}</p><div className="hub-content">{requestReport.rows.map(({ board, card, request, durations }) => <article className="hub-row" key={request.id}><div><button onClick={() => onOpenCard(board.id, card.id)}>{request.text}</button><small>{board.title} · {request.status ?? 'pending'} · {durations.map(d => `${d.status}: ${d.hours.toFixed(1)} sa`).join(' · ')}</small>{request.deliverySummary && <p>{request.deliverySummary}</p>}</div></article>)}</div></section>
      <section className="reports-table-section"><div className="reports-table-title"><h2>Kartlar</h2><span>{report.rows.length} sonuç</span></div><div className="reports-table-wrap"><table><thead><tr><th>Başlık</th><th>Pano</th><th>Liste</th><th>Durum</th><th>Son tarih</th><th>Sorumlular</th><th>Etiketler</th></tr></thead><tbody>{report.rows.map(({ board, card, listName, members, labels }) => <tr key={`${board.id}-${card.id}`}><td><button onClick={() => onOpenCard(board.id, card.id)}>{card.title}</button></td><td>{board.title}</td><td>{listName}</td><td><span className={card.completed ? 'report-done' : 'report-open'}>{card.completed ? 'Tamamlandı' : 'Açık'}</span></td><td>{card.dueDate ?? '—'}</td><td>{members || '—'}</td><td>{labels || '—'}</td></tr>)}</tbody></table>{!report.rows.length && <p className="reports-empty">Bu filtrelerle eşleşen kart yok.</p>}</div></section>
    </div>
  </div>;
}
