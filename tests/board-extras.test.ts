import { describe, expect, it } from 'vitest';
import { createDemo } from '../shared/demo';
import { applyOperation, operationSchema, visibleSnapshot, type Action, type Operation } from '../shared/model';

let sequence = 0;
const op = (action: Action, actorId = 'demo-ada'): Operation => ({ id: `extras-${++sequence}`, actorId, createdAt: '2026-10-21T12:00:00.000Z', action });

describe('pano görselliği, etkinlik ve otomasyon', () => {
  it('arka plan ve çıkartmayı doğrular ve kaydeder', () => {
    let state = createDemo();
    const before = state.boards[0].activity?.length ?? 0;
    state = applyOperation(state, op({ type: 'board.patch', boardId: 'launch', patch: { background: '#123456' } }));
    state = applyOperation(state, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { sticker: '🚀' } }));
    expect(state.boards[0].background).toBe('#123456');
    expect(state.boards[0].cards.find(card => card.id === 'card-0')?.sticker).toBe('🚀');
    expect(operationSchema.safeParse(op({ type: 'board.patch', boardId: 'launch', patch: { background: 'https://example.com/a.jpg' } })).success).toBe(false);
    expect(state.boards[0].activity).toHaveLength(before + 2);
  });

  it('kart oluşturma kuralını bir kez uygular ve zincirleme tetiklemez', () => {
    let state = createDemo();
    state = applyOperation(state, op({ type: 'automation.save', boardId: 'launch', rule: { id: 'r1', name: 'Yeni kartı taşı', enabled: true, trigger: 'created', listId: 'list-0', action: 'move', targetId: 'list-1' } }));
    state = applyOperation(state, op({ type: 'automation.save', boardId: 'launch', rule: { id: 'r2', name: 'Taşınanı bitir', enabled: true, trigger: 'moved', listId: 'list-1', action: 'complete', targetId: null } }));
    const create = op({ type: 'card.create', boardId: 'launch', cardId: 'new-card', listId: 'list-0', title: 'Yeni iş' });
    const result = applyOperation(state, create);
    expect(result.boards[0].cards.find(card => card.id === 'new-card')).toMatchObject({ listId: 'list-1', completed: false });
    expect(result.boards[0].activity?.filter(entry => entry.id.startsWith(create.id))).toHaveLength(2);
    expect(applyOperation(state, create)).toEqual(result);
  });

  it('tamamlanma kuralı yalnızca durum değişince çalışır ve günlüğü korur', () => {
    let state = createDemo();
    state = applyOperation(state, op({ type: 'automation.save', boardId: 'launch', rule: { id: 'r3', name: 'Tamamlanana etiket', enabled: true, trigger: 'completed', listId: null, action: 'label', targetId: 'priority' } }));
    state = applyOperation(state, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { completed: true } }));
    expect(state.boards[0].cards.find(card => card.id === 'card-0')?.labelIds).toContain('priority');
    const count = state.boards[0].activity!.length;
    state = applyOperation(state, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { title: 'Yeni başlık' } }));
    expect(state.boards[0].activity).toHaveLength(count + 1);
    expect(visibleSnapshot(state, 'yabancı').boards).toHaveLength(0);
  });

  it('otomasyonları pano yöneticisiyle sınırlar', () => {
    const state = createDemo();
    expect(() => applyOperation(state, op({ type: 'automation.save', boardId: 'launch', rule: { id: 'r4', name: 'Kural', enabled: true, trigger: 'created', listId: null, action: 'complete', targetId: null } }, 'başkası'))).toThrow();
  });
});
