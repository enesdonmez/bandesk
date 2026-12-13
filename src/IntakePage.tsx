import { ArrowLeft, Inbox } from 'lucide-react';
import { useState } from 'react';
import type { Board, Person, RequestStatus } from '../shared/model';
import { issueKey } from '../shared/model';
import { usePano } from './store';
import './reports.css';
import './features.css';

const labels: Record<RequestStatus, string> = { pending: 'Beklemede', reviewing: 'İnceleniyor', accepted: 'Kabul edildi', planned: 'Planlandı', started: 'Devam ediyor', delivered: 'Teslim edildi', rejected: 'Reddedildi' };
const next: Record<RequestStatus, RequestStatus[]> = { pending: ['reviewing', 'accepted', 'rejected'], reviewing: ['accepted', 'rejected'], accepted: ['planned', 'rejected'], planned: ['started', 'rejected'], started: ['delivered'], delivered: [], rejected: ['pending'] };
export function IntakePage({ boards, people, onBack, onOpenCard }: { boards: Board[]; people: Person[]; onBack: () => void; onOpenCard: (boardId: string, cardId: string) => void; onAiSettings: () => void }) {
  const app = usePano();
  const [filter, setFilter] = useState<RequestStatus | 'all'>('all');
  const [summary, setSummary] = useState<Record<string, string>>({});
  const [deliveryResources, setDeliveryResources] = useState<Record<string, string[]>>({});
  const [error, setError] = useState('');
  const requests = boards.flatMap(board => board.cards.filter(card => !card.archived).flatMap(card => (card.customerRequests?.length ? card.customerRequests : card.intakeState ? [{ id: card.id, text: card.description || card.title, sourceUrl: null, createdAt: card.createdAt, status: card.intakeState === 'accepted' ? 'accepted' as const : card.intakeState === 'rejected' ? 'rejected' as const : 'pending' as const }] : []).map(request => ({ board, card, request })))).filter(item => filter === 'all' || (item.request.status ?? 'pending') === filter);
  async function transition(boardId: string, cardId: string, requestId: string, status: RequestStatus) {
    try {
      const board = boards.find(b => b.id === boardId)!, card = board.cards.find(c => c.id === cardId)!;
      if (!card.customerRequests?.some(r => r.id === requestId)) {
        const legacy = card.intakeState;
        await app.dispatch({ type: 'card.patch', boardId, cardId, patch: { customerRequests: [{ id: requestId, text: card.description || card.title, sourceUrl: null, createdAt: card.createdAt, status: 'pending', cardId }] } });
        if (legacy === 'accepted' || legacy === 'rejected') await app.dispatch({ type: 'request.transition', boardId, cardId, requestId, status: legacy });
      }
      await app.dispatch({ type: 'request.transition', boardId, cardId, requestId, status, ...(status === 'delivered' ? { deliverySummary: summary[requestId]?.trim(), deliveryResourceIds: deliveryResources[requestId] ?? [] } : {}) });
      if (status === 'accepted' || status === 'rejected') await app.dispatch({ type: 'card.patch', boardId, cardId, patch: { intakeState: status } });
      setError('');
    } catch (e) { setError((e as Error).message); }
  }
  return <div className="reports-page intake-page"><header className="reports-heading"><div><button className="reports-back" onClick={onBack}><ArrowLeft size={15}/> Panolara dön</button><h1><Inbox size={25}/> Talep ve teslim</h1><p>Form ve müşteri taleplerini tek kuyrukta yönetin.</p></div><select aria-label="Talep durum filtresi" value={filter} onChange={e => setFilter(e.target.value as RequestStatus | 'all')}><option value="all">Tüm durumlar</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></header>{error && <p role="alert" className="form-error">{error}</p>}<div className="reports-scroll intake-list">{requests.map(({ board, card, request }) => { const status = request.status ?? 'pending'; return <article className="intake-card" key={`${board.id}-${card.id}-${request.id}`}><button className="intake-title" onClick={() => onOpenCard(board.id, card.id)}><small>{issueKey(board, card)} · {board.title} · {labels[status]}</small><strong>{request.text}</strong></button><div className="intake-meta"><span>{people.filter(person => card.memberIds.includes(person.id)).map(person => person.name).join(', ') || 'Atanan yok'}</span><span>{card.estimateHours ?? 0} saat</span><span>{card.dueDate ?? 'Tarih yok'}</span><span>{request.createdAt.slice(0, 10)}</span></div>{status === 'started' && <><textarea aria-label="Teslim özeti" placeholder="Teslimde paylaşılacak değişiklik özeti" value={summary[request.id] ?? ''} onChange={e => setSummary({ ...summary, [request.id]: e.target.value })}/><div className="hub-filters">{(app.snapshot.resources ?? []).filter(r => r.workspaceId === board.workspaceId && r.boardId === board.id).map(resource => <label key={resource.id}><input type="checkbox" checked={(deliveryResources[request.id] ?? []).includes(resource.id)} onChange={e => setDeliveryResources({ ...deliveryResources, [request.id]: e.target.checked ? [...(deliveryResources[request.id] ?? []), resource.id] : (deliveryResources[request.id] ?? []).filter(id => id !== resource.id) })}/>{resource.title}</label>)}</div></>}<div className="intake-actions">{next[status].map(target => <button key={target} className="button" onClick={() => void transition(board.id, card.id, request.id, target)}>{labels[target]}</button>)}</div>{request.deliverySummary && <p>Teslim: {request.deliverySummary}</p>}</article>; })}{requests.length === 0 && <div className="intake-empty">Talep bulunamadı.</div>}</div></div>;
}
