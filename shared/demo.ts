import { applyOperation, emptySnapshot, type Action, type Snapshot } from './model';
export const demoUser = { id: 'demo-ada', name: 'Ada Yılmaz', email: 'ada@pano.local', color: '#9678cf' };
export function createDemo(): Snapshot {
  let s = emptySnapshot();
  s.people = [demoUser, { id: 'demo-emre', name: 'Emre Kaya', email: 'emre@pano.local', color: '#5b9d8a' }, { id: 'demo-deniz', name: 'Deniz Akın', email: 'deniz@pano.local', color: '#d1996a' }];
  const apply = (action: Action) => { s = applyOperation(s, { id: crypto.randomUUID(), actorId: demoUser.id, createdAt: new Date().toISOString(), action }); };
  apply({ type: 'workspace.create', workspaceId: 'studio', name: 'Studio' });
  apply({ type: 'board.create', workspaceId: 'studio', boardId: 'launch', title: 'Marka & Web Lansmanı', color: '#6482ee' });
  apply({ type: 'board.invite', boardId: 'launch', email: 'emre@pano.local' });
  apply({ type: 'board.invite', boardId: 'launch', email: 'deniz@pano.local' });
  ['Fikirler', 'Yapılacaklar', 'Devam ediyor', 'Tamamlandı'].forEach((title, i) => apply({ type: 'list.create', boardId: 'launch', listId: `list-${i}`, title }));
  const cards = [
    ['Küçük fikirler, büyük başlangıçlar', 0, ['research'], '#e8dfef', 'Bir sonraki harika fikrimiz burada başlıyor. İlhamları, bağlantıları ve küçük notları bu kartta toplayalım.'],
    ['Rakip analizi ve ilham panosu', 0, ['research'], null, 'Benzer ürünlerin iletişim dilini ve kullanıcı deneyimini inceleyelim.'],
    ['Yeni bir şey denesek?', 0, [], null, 'Haftalık fikir buluşmamız için aklına gelenleri ekle.'],
    ['Marka kimliği rehberini hazırla', 1, ['design', 'priority'], null, 'Renkler, tipografi ve görsel dil için herkesin kullanabileceği bir rehber hazırlıyoruz.'],
    ['Web sitesi içerik planı', 1, ['product'], null, 'Ana sayfa, hakkımızda ve ürün sayfaları için içerik başlıklarını belirle.'],
    ['Sosyal medya şablonları', 1, ['design'], '#e7eddb', 'Lansman duyuruları için esnek bir şablon ailesi tasarla.'],
    ['Ana sayfa tasarımı', 2, ['design', 'product'], '#dfe8f5', 'İlk izlenim önemli. Markanın hikâyesini sade, sıcak ve anlaşılır bir ana sayfa ile anlatalım.'],
    ['Kullanıcı görüşmeleri', 2, ['research'], null, 'Beş kullanıcıyla ürün beklentileri ve ilk izlenimler üzerine görüşme yap.'],
    ['Proje başlangıç toplantısı', 3, ['product'], null, 'Hedeflerimizi, takvimimizi ve sorumluluklarımızı birlikte netleştirdik.'],
    ['İlk fikirler ve keşif', 3, ['research'], null, 'Araştırmalar ve ilk atölye notları hazır.'],
  ] as const;
  cards.forEach(([title, list, labels, cover, description], i) => {
    const cardId = `card-${i}`;
    apply({ type: 'card.create', boardId: 'launch', cardId, listId: `list-${list}`, title });
    const due = new Date(); due.setDate(due.getDate() + (i % 5) + 1);
    apply({ type: 'card.patch', boardId: 'launch', cardId, patch: { labelIds: [...labels], cover, description, memberIds: [s.people[i % 3].id], completed: list === 3, dueDate: i > 2 ? due.toISOString().slice(0, 10) : null, checklists: i === 6 ? [{ id: 'cl-home', title: 'Tasarım adımları', items: [{ id: 'cl-1', text: 'Wireframe hazırla', done: true }, { id: 'cl-2', text: 'Görsel dili uygula', done: true }, { id: 'cl-3', text: 'Mobil görünümü tamamla', done: false }, { id: 'cl-4', text: 'Ekiple paylaş', done: false }] }] : [] } });
  });
  apply({ type: 'comment.add', boardId: 'launch', cardId: 'card-6', commentId: 'comment-welcome', text: 'İlk taslak hazır! Görüşlerinizi bu kartta paylaşabilirsiniz. ✨' });
  apply({ type: 'board.create', workspaceId: 'studio', boardId: 'content', title: 'İçerik Takvimi', color: '#49a785' });
  return s;
}
