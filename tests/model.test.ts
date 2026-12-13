import { describe, it, expect } from 'vitest';
import { createDemo } from '../shared/demo';
import { applyOperation, operationSchema, ordered, type Action } from '../shared/model';
const op = (action: Action) => ({ id: crypto.randomUUID(), actorId: 'demo-ada', createdAt: new Date().toISOString(), action });
describe('Kanban invariants', () => {
  it('moves cards within and across lists without losing cards', () => {
    const base = createDemo();
    const result = applyOperation(base, op({ type: 'card.move', boardId: 'launch', cardId: 'card-6', listId: 'list-0', beforeId: 'card-1' }));
    expect(result.boards[0].cards.length).toBe(base.boards[0].cards.length);
    expect(ordered(result.boards[0].cards.filter(c => c.listId === 'list-0')).map(c => c.id)).toEqual(['card-0', 'card-6', 'card-1', 'card-2']);
    expect(base.boards[0].cards.find(c => c.id === 'card-6')?.listId).toBe('list-2');
  });
  it('reorders lists and prevents moving into an archived list', () => {
    let base = createDemo();
    base = applyOperation(base, op({ type: 'list.move', boardId: 'launch', listId: 'list-3', beforeId: 'list-0' }));
    expect(ordered(base.boards[0].lists)[0].id).toBe('list-3');
    base = applyOperation(base, op({ type: 'list.patch', boardId: 'launch', listId: 'list-0', patch: { archived: true } }));
    expect(() => applyOperation(base, op({ type: 'card.move', boardId: 'launch', cardId: 'card-6', listId: 'list-0', beforeId: null }))).toThrow('kullanılamıyor');
  });
  it('validates mutation input and preserves distinct field edits', () => {
    const base = createDemo();
    const next = applyOperation(applyOperation(base, op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { title: 'Changed' } })), op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { description: 'Other edit' } }));
    expect(next.boards[0].cards[0]).toMatchObject({ title: 'Changed', description: 'Other edit' });
    expect(operationSchema.safeParse(op({ type: 'card.patch', boardId: 'launch', cardId: 'card-0', patch: { dueDate: 'wrong' } })).success).toBe(false);
  });
  it('stores formatted comment blocks and keeps legacy plain-text comments valid', () => {
    const blocks = [
      { id: 'intro', type: 'paragraph' as const, text: 'Kontrol sonucu:' },
      { id: 'snippet', type: 'code' as const, text: 'const ok = true;' },
    ];
    const action = { type: 'comment.add' as const, boardId: 'launch', cardId: 'card-0', commentId: 'formatted', text: 'Kontrol sonucu:\nconst ok = true;', blocks };
    expect(operationSchema.safeParse(op(action)).success).toBe(true);
    const result = applyOperation(createDemo(), op(action));
    expect(result.boards[0].cards.find(card => card.id === 'card-0')?.comments.at(-1)).toMatchObject({ text: action.text, blocks });
    expect(operationSchema.safeParse(op({ ...action, blocks: [{ id: 'bad', type: 'html' as never, text: 'unsafe' }] })).success).toBe(false);
    expect(operationSchema.safeParse(op({ ...action, blocks: Array.from({ length: 41 }, (_, i) => ({ id: `b${i}`, type: 'paragraph' as const, text: 'x' })) })).success).toBe(false);
  });
});
