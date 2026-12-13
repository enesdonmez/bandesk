import { useState, type ChangeEvent } from 'react';
import { FeatureDialog } from './Features';
import { usePano } from './store';
import { palette, uid, type AutomationRule, type Board, type Person } from '../shared/model';
import './board-extras.css';

async function imageBackground(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) throw new Error('En fazla 10 MB PNG, JPEG veya WebP seçin.');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1200 / bitmap.width, 800 / bitmap.height);
    const canvas = document.createElement('canvas'); canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d'); if (!context) throw new Error('Görsel işlenemedi.');
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let result = canvas.toDataURL('image/jpeg', 0.72);
    if (result.length > 350000) result = canvas.toDataURL('image/jpeg', 0.42);
    if (result.length > 350000) throw new Error('Görsel çok büyük. Daha küçük bir görsel seçin.');
    return result;
  } finally { bitmap.close(); }
}

export function BackgroundDialog({ board, onClose }: { board: Board; onClose: () => void }) {
  const app = usePano(), [color, setColor] = useState(board.background?.startsWith('#') ? board.background : board.color), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const admin = board.adminIds.includes(app.user.id);
  async function save(background: string | null) { setBusy(true); setError(''); try { await app.dispatch({ type: 'board.patch', boardId: board.id, patch: { background } }); onClose(); } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); } }
  async function upload(event: ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (!file) return; setBusy(true); setError(''); try { await save(await imageBackground(file)); } catch (cause) { setError((cause as Error).message); } finally { setBusy(false); event.target.value = ''; } }
  return <FeatureDialog title="Pano arka planı" onClose={onClose}><h2>Pano arka planı</h2><p className="muted">Panonuz için renk seçin veya kendi görselinizi yükleyin. Görsel küçültülerek ekiple eşzamanlanır.</p><div className="background-choices">{palette.map(value => <button key={value} type="button" title={value} aria-label={`Arka plan ${value}`} disabled={!admin || busy} onClick={() => void save(value)} style={{ background: value }} />)}</div><label className="form-stack">Özel renk<input type="color" aria-label="Özel arka plan rengi" value={color} disabled={!admin || busy} onChange={event => setColor(event.target.value)}/></label><div className="extras-actions"><button className="button primary" disabled={!admin || busy} onClick={() => void save(color)}>Rengi uygula</button><label className="button extras-upload">Görsel yükle<input type="file" accept="image/png,image/jpeg,image/webp" disabled={!admin || busy} onChange={event => void upload(event)}/></label><button className="button" disabled={!admin || busy} onClick={() => void save(null)}>Varsayılana dön</button></div>{!admin && <p className="muted">Arka planı pano yöneticisi değiştirebilir.</p>}{error && <p role="alert" className="form-error">{error}</p>}</FeatureDialog>;
}

export function ActivityDialog({ board, people, onClose }: { board: Board; people: Person[]; onClose: () => void }) {
  const [limit, setLimit] = useState(100); const entries = [...(board.activity ?? [])].reverse();
  return <FeatureDialog title="Etkinlik günlüğü" onClose={onClose} wide><div className="feature-modal-padding"><h2>Etkinlik günlüğü</h2><p className="muted">Panodaki kabul edilen değişiklikler saklanır; kayıt sayısı sınırlandırılmaz.</p><div className="activity-list">{entries.slice(0, limit).map(entry => <div key={entry.id}><time>{new Date(entry.createdAt).toLocaleString('tr-TR')}</time><strong>{people.find(person => person.id === entry.actorId)?.name ?? 'Ekip üyesi'}</strong><span>{entry.text}</span></div>)}{entries.length === 0 && <p className="muted">Henüz etkinlik kaydı yok. Önceki sürümde yapılan değişiklikler geriye dönük oluşturulmaz.</p>}</div>{entries.length > limit && <button className="button" onClick={() => setLimit(limit + 100)}>Daha fazla göster ({entries.length - limit})</button>}</div></FeatureDialog>;
}

const triggerNames = { created: 'Kart oluşturulunca', moved: 'Kart taşınınca', completed: 'Kart tamamlanınca' };
const actionNames = { move: 'Listeye taşı', label: 'Etiket ekle', assign: 'Üye ata', complete: 'Tamamla' };

export function AutomationDialog({ board, people, onClose }: { board: Board; people: Person[]; onClose: () => void }) {
  const app = usePano(), [name, setName] = useState(''), [trigger, setTrigger] = useState<AutomationRule['trigger']>('created'), [listId, setListId] = useState(''), [action, setAction] = useState<AutomationRule['action']>('move'), [targetId, setTargetId] = useState(''), [error, setError] = useState('');
  const admin = board.adminIds.includes(app.user.id), lists = board.lists.filter(list => !list.archived), members = people.filter(person => board.memberIds.includes(person.id));
  const targets = action === 'move' ? lists.map(list => [list.id, list.title]) : action === 'label' ? board.labels.map(label => [label.id, label.name]) : action === 'assign' ? members.map(person => [person.id, person.name]) : [];
  async function save() {
    setError(''); try { await app.dispatch({ type: 'automation.save', boardId: board.id, rule: { id: uid(), name: name.trim(), enabled: true, trigger, listId: trigger === 'completed' ? null : listId || null, action, targetId: action === 'complete' ? null : targetId } }); setName(''); setTargetId(''); } catch (cause) { setError((cause as Error).message); }
  }
  return <FeatureDialog title="Otomasyonlar" onClose={onClose} wide><div className="feature-modal-padding"><h2>Otomasyonlar</h2><p className="muted">Kart oluşturma, taşıma veya tamamlama bir kuralı tetikler. Kurallar tek kez çalışır; birbirini yeniden tetiklemez.</p><div className="automation-rules">{(board.automations ?? []).map(rule => <div key={rule.id} className="automation-rule"><div><strong>{rule.name}</strong><small>{triggerNames[rule.trigger]}{rule.listId ? ` · ${lists.find(list => list.id === rule.listId)?.title ?? 'Silinen liste'}` : ''} → {actionNames[rule.action]}{rule.targetId ? `: ${lists.find(list => list.id === rule.targetId)?.title ?? board.labels.find(label => label.id === rule.targetId)?.name ?? members.find(person => person.id === rule.targetId)?.name ?? 'Silinen hedef'}` : ''}</small></div><button className="button" disabled={!admin} onClick={() => void app.dispatch({ type: 'automation.save', boardId: board.id, rule: { ...rule, enabled: !rule.enabled } }).catch(cause => setError((cause as Error).message))}>{rule.enabled ? 'Etkin' : 'Kapalı'}</button><button className="button danger" disabled={!admin} onClick={() => void app.dispatch({ type: 'automation.remove', boardId: board.id, ruleId: rule.id }).catch(cause => setError((cause as Error).message))}>Sil</button></div>)}{!(board.automations ?? []).length && <p className="muted">Henüz kural yok.</p>}</div>{admin && <div className="automation-form"><h3>Yeni kural</h3><label>Kural adı<input aria-label="Kural adı" value={name} maxLength={200} onChange={event => setName(event.target.value)}/></label><label>Ne zaman?<select aria-label="Otomasyon tetikleyici" value={trigger} onChange={event => setTrigger(event.target.value as AutomationRule['trigger'])}>{Object.entries(triggerNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{trigger !== 'completed' && <label>Liste koşulu<select aria-label="Otomasyon liste koşulu" value={listId} onChange={event => setListId(event.target.value)}><option value="">Tüm listeler</option>{lists.map(list => <option key={list.id} value={list.id}>{list.title}</option>)}</select></label>}<label>Ne yapılsın?<select aria-label="Otomasyon eylemi" value={action} onChange={event => { setAction(event.target.value as AutomationRule['action']); setTargetId(''); }}>{Object.entries(actionNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>{action !== 'complete' && <label>Hedef<select aria-label="Otomasyon hedefi" value={targetId} onChange={event => setTargetId(event.target.value)}><option value="">Seçin</option>{targets.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>}<button className="button primary" disabled={!name.trim() || action !== 'complete' && !targetId} onClick={() => void save()}>Kural ekle</button></div>}{!admin && <p className="muted">Kuralları pano yöneticisi düzenleyebilir.</p>}{error && <p role="alert" className="form-error">{error}</p>}</div></FeatureDialog>;
}
