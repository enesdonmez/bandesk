import { z } from 'zod';

export interface Person { id: string; name: string; email: string; color: string }
export interface MemberAvailability { personId: string; weeklyHours: number; timeOff: { id: string; startDate: string; endDate: string; hoursPerDay: number }[] }
export interface Workspace { id: string; name: string; memberIds: string[]; adminId: string }
export interface Label { id: string; name: string; color: string }
export interface ChecklistItem { id: string; text: string; done: boolean }
export interface Checklist { id: string; title: string; items: ChecklistItem[] }
export type CommentBlockType = 'paragraph' | 'heading' | 'bullet' | 'quote' | 'code';
export interface CommentBlock { id: string; type: CommentBlockType; text: string }
export interface Comment { id: string; authorId: string; text: string; createdAt: string; blocks?: CommentBlock[] }
export interface Attachment { id: string; name: string; key: string; size: number; mime: string; uploadedBy: string }
export type IssuePriority = 'none' | 'low' | 'medium' | 'high' | 'urgent';
export type WorkflowStatus = 'backlog' | 'todo' | 'started' | 'done' | 'canceled';
export type IntakeState = 'pending' | 'accepted' | 'rejected';
export interface BoardCycle { id: string; name: string; startDate: string; endDate: string; archived: boolean }
export interface ProjectMilestone { id: string; name: string; targetDate: string | null }
export interface ProjectUpdate { id: string; authorId: string; createdAt: string; health: 'on-track' | 'at-risk' | 'off-track'; text: string }
export interface Project { id: string; workspaceId: string; name: string; description: string; status: 'planned' | 'started' | 'paused' | 'completed'; targetDate: string | null; boardIds: string[]; milestones: ProjectMilestone[]; updates?: ProjectUpdate[] }
export interface Initiative { id: string; workspaceId: string; name: string; description: string; status: 'planned' | 'started' | 'paused' | 'completed'; priority: IssuePriority; targetDate: string | null; projectIds: string[] }
export interface Card {
  id: string; listId: string; title: string; description: string; position: number;
  labelIds: string[]; memberIds: string[]; dueDate: string | null; completed: boolean;
  checklists: Checklist[]; comments: Comment[]; attachments: Attachment[];
  cover: string | null; sticker?: string | null; archived: boolean; createdAt: string;
  parentCardId?: string | null; dependencyIds?: string[]; relatedCardIds?: string[]; pageIds?: string[]; properties?: Record<string, string>;
  issueNumber?: number; priority?: IssuePriority; status?: WorkflowStatus; intakeState?: IntakeState; cycleId?: string | null; estimateHours?: number;
  projectId?: string | null; milestoneId?: string | null;
  customerRequests?: CustomerRequest[]; githubLinks?: GitHubLink[];
}
export type RequestStatus = 'pending' | 'reviewing' | 'accepted' | 'planned' | 'started' | 'delivered' | 'rejected';
export interface CustomerRequest { id: string; text: string; sourceUrl: string | null; createdAt: string; status?: RequestStatus; cardId?: string | null; deliverySummary?: string; deliveredAt?: string | null; statusHistory?: { status: RequestStatus; at: string }[]; deliveryResourceIds?: string[]; requesterEmail?: string }
export interface GitHubLink { id: string; title: string; url: string; kind: 'issue' | 'pull-request' | 'commit' }
export interface BoardList { id: string; title: string; position: number; archived: boolean }
export interface BoardView { id: string; name: string; type: 'board' | 'table' | 'calendar' | 'list'; labelId: string | null; memberId: string | null; due: 'all' | 'overdue' | 'week' | 'none' | 'complete'; sort: 'manual' | 'title' | 'due' }
export interface CardTemplate { id: string; name: string; listId: string; title: string; description: string; labelIds: string[]; memberIds: string[]; checklists: Checklist[]; repeat: 'none' | 'daily' | 'weekly' | 'monthly'; nextRun: string | null; lastRun: string | null }
export interface PropertyDefinition { id: string; name: string; type: 'text' | 'number' | 'select'; options: string[] }
export interface BoardForm { id: string; name: string; listId: string; propertyIds: string[] }
export interface AutomationRule { id: string; name: string; enabled: boolean; trigger: 'created' | 'moved' | 'completed'; listId: string | null; action: 'move' | 'label' | 'assign' | 'complete'; targetId: string | null }
export interface ActivityEntry { id: string; actorId: string; createdAt: string; text: string; cardId?: string }
export interface Board {
  id: string; workspaceId: string; title: string; description: string; color: string; issuePrefix?: string;
  adminIds: string[]; memberIds: string[]; labels: Label[]; lists: BoardList[]; cards: Card[]; archived: boolean;
  views?: BoardView[]; templates?: CardTemplate[]; propertyDefinitions?: PropertyDefinition[]; forms?: BoardForm[];
  background?: string | null; automations?: AutomationRule[]; activity?: ActivityEntry[]; cycles?: BoardCycle[];
}
export interface PageBlock { id: string; type: 'text' | 'heading' | 'list' | 'todo' | 'file'; text: string; done?: boolean; file?: Attachment }
export interface Page { id: string; workspaceId: string; boardId: string | null; parentId: string | null; title: string; blocks: PageBlock[]; archived: boolean; createdAt: string }
export interface InboxItem { id: string; recipientId: string; boardId: string; cardId: string; text: string; createdAt: string; read: boolean }
export interface WorkspaceResource { id: string; workspaceId: string; projectId: string | null; boardId: string | null; cardId: string | null; kind: 'file' | 'link' | 'note'; title: string; description: string; tags: string[]; url: string | null; attachment?: Attachment; createdAt: string; createdBy: string }
export interface Snapshot { people: Person[]; workspaces: Workspace[]; boards: Board[]; revision: number; pages?: Page[]; inbox?: InboxItem[]; projects?: Project[]; initiatives?: Initiative[]; availability?: MemberAvailability[]; resources?: WorkspaceResource[] }
export interface Session { user: Person; token: string; apiUrl: string }
export interface Rejection { id: string; message: string; operation: Operation }
export interface Persisted { base: Snapshot; pending: Operation[]; rejected: Rejection[]; session: Session | null; demo: boolean; selectedBoardId?: string }
const id = z.string().min(1).max(100), title = z.string().trim().min(1).max(200);
const checklist = z.object({ id, title, items: z.array(z.object({ id, text: z.string().min(1).max(2000), done: z.boolean() })).max(500) });
const attachment = z.object({ id, name: title, key: z.string().max(500), size: z.number().int().positive().max(20 * 1024 * 1024), mime: z.string().max(200), uploadedBy: id });
const view = z.object({ id, name: title, type: z.enum(['board', 'table', 'calendar', 'list']), labelId: id.nullable(), memberId: id.nullable(), due: z.enum(['all', 'overdue', 'week', 'none', 'complete']), sort: z.enum(['manual', 'title', 'due']) });
const template = z.object({ id, name: title, listId: id, title, description: z.string().max(30000), labelIds: z.array(id).max(100), memberIds: z.array(id).max(100), checklists: z.array(checklist).max(50), repeat: z.enum(['none', 'daily', 'weekly', 'monthly']), nextRun: z.string().date().nullable(), lastRun: z.string().date().nullable() });
const propertyDefinition = z.object({ id, name: title, type: z.enum(['text', 'number', 'select']), options: z.array(title).max(50) });
const cycle = z.object({ id, name: title, startDate: z.string().date(), endDate: z.string().date(), archived: z.boolean() }).refine(value => value.startDate <= value.endDate, 'Döngü bitiş tarihi başlangıçtan önce olamaz.');
const projectMilestone = z.object({ id, name: title, targetDate: z.string().date().nullable() });
const projectUpdate = z.object({ id, authorId: id, createdAt: z.string().datetime(), health: z.enum(['on-track','at-risk','off-track']), text: z.string().trim().min(1).max(10000) });
const safeUrl = z.url().max(2000).refine(value => /^https?:\/\//i.test(value), 'Yalnızca HTTP(S) bağlantıları kullanılabilir.');
const customerRequest = z.object({ id, text: z.string().trim().min(1).max(3000), sourceUrl: safeUrl.nullable(), createdAt: z.string().datetime() });
const requestStatus = z.enum(['pending','reviewing','accepted','planned','started','delivered','rejected']);
const requestRecord = customerRequest.extend({ status: requestStatus.optional(), cardId: id.nullable().optional(), deliverySummary: z.string().max(10000).optional(), deliveredAt: z.string().datetime().nullable().optional(), statusHistory: z.array(z.object({ status: requestStatus, at: z.string().datetime() })).max(100).optional(), deliveryResourceIds: z.array(id).max(100).optional(), requesterEmail: z.email().max(254).optional() });
const availability = z.object({ personId: id, weeklyHours: z.number().min(0).max(168), timeOff: z.array(z.object({ id, startDate: z.string().date(), endDate: z.string().date(), hoursPerDay: z.number().min(0).max(24) }).refine(value => value.startDate <= value.endDate, 'İzin bitiş tarihi başlangıçtan önce olamaz.')).max(100) });
const resource = z.object({ id, workspaceId: id, projectId: id.nullable(), boardId: id.nullable(), cardId: id.nullable(), kind: z.enum(['file','link','note']), title, description: z.string().max(10000), tags: z.array(title).max(30), url: safeUrl.nullable(), attachment: attachment.optional(), createdAt: z.string().datetime(), createdBy: id }).strict();
const githubLink = z.object({ id, title: z.string().trim().min(1).max(200), url: z.string().url().max(2000).refine(value => value.startsWith('https://github.com/'), 'GitHub bağlantısı https://github.com adresinde olmalı.'), kind: z.enum(['issue','pull-request','commit']) });
const project = z.object({ id, workspaceId: id, name: title, description: z.string().max(10000), status: z.enum(['planned','started','paused','completed']), targetDate: z.string().date().nullable(), boardIds: z.array(id).max(100), milestones: z.array(projectMilestone).max(100), updates: z.array(projectUpdate).max(200).optional() }).strict();
const initiative = z.object({ id, workspaceId: id, name: title, description: z.string().max(10000), status: z.enum(['planned','started','paused','completed']), priority: z.enum(['none','low','medium','high','urgent']), targetDate: z.string().date().nullable(), projectIds: z.array(id).max(100) }).strict();
const boardForm = z.object({ id, name: title, listId: id, propertyIds: z.array(id).max(50) });
const background = z.string().max(350000).refine(value => /^#[0-9a-fA-F]{6}$/.test(value) || /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value), 'Geçersiz pano arka planı');
export const stickers = ['⭐', '🔥', '💡', '🎯', '✅', '🚀', '❤️', '⚡'] as const;
const automationRule = z.object({ id, name: title, enabled: z.boolean(), trigger: z.enum(['created', 'moved', 'completed']), listId: id.nullable(), action: z.enum(['move', 'label', 'assign', 'complete']), targetId: id.nullable() });
const pageBlock = z.object({ id, type: z.enum(['text', 'heading', 'list', 'todo', 'file']), text: z.string().max(30000), done: z.boolean().optional(), file: attachment.optional() });
const commentBlock = z.object({ id, type: z.enum(['paragraph', 'heading', 'bullet', 'quote', 'code']), text: z.string().max(10000) });
export const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('workspace.create'), workspaceId: id, name: title }),
  z.object({ type: z.literal('project.save'), project }),
  z.object({ type: z.literal('project.remove'), workspaceId: id, projectId: id }),
  z.object({ type: z.literal('availability.save'), availability }),
  z.object({ type: z.literal('resource.save'), resource }),
  z.object({ type: z.literal('resource.remove'), resourceId: id }),
  z.object({ type: z.literal('request.transition'), boardId: id, cardId: id, requestId: id, status: requestStatus, deliverySummary: z.string().trim().min(1).max(10000).optional(), deliveryResourceIds: z.array(id).max(100).optional() }),
  z.object({ type: z.literal('initiative.save'), initiative }),
  z.object({ type: z.literal('initiative.remove'), workspaceId: id, initiativeId: id }),
  z.object({ type: z.literal('board.create'), workspaceId: id, boardId: id, title, color: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
  z.object({ type: z.literal('board.patch'), boardId: id, patch: z.object({ title: title.optional(), description: z.string().max(10000).optional(), background: background.nullable().optional(), archived: z.boolean().optional() }).strict() }),
  z.object({ type: z.literal('automation.save'), boardId: id, rule: automationRule }),
  z.object({ type: z.literal('automation.remove'), boardId: id, ruleId: id }),
  z.object({ type: z.literal('board.invite'), boardId: id, email: z.string().email().max(254) }),
  z.object({ type: z.literal('board.member.remove'), boardId: id, memberId: id }),
  z.object({ type: z.literal('view.save'), boardId: id, view }),
  z.object({ type: z.literal('view.remove'), boardId: id, viewId: id }),
  z.object({ type: z.literal('cycle.save'), boardId: id, cycle }),
  z.object({ type: z.literal('cycle.remove'), boardId: id, cycleId: id }),
  z.object({ type: z.literal('template.save'), boardId: id, template }),
  z.object({ type: z.literal('template.remove'), boardId: id, templateId: id }),
  z.object({ type: z.literal('template.instantiate'), boardId: id, templateId: id, cardId: id, runDate: z.string().date().optional() }),
  z.object({ type: z.literal('property.save'), boardId: id, property: propertyDefinition }),
  z.object({ type: z.literal('property.remove'), boardId: id, propertyId: id }),
  z.object({ type: z.literal('form.save'), boardId: id, form: boardForm }),
  z.object({ type: z.literal('form.remove'), boardId: id, formId: id }),
  z.object({ type: z.literal('form.submit'), boardId: id, formId: id, cardId: id, title, description: z.string().max(30000), properties: z.record(id, z.string().max(2000)), requesterEmail: z.email().max(254).optional() }),
  z.object({ type: z.literal('page.create'), workspaceId: id, pageId: id, boardId: id.nullable(), parentId: id.nullable(), title }),
  z.object({ type: z.literal('page.patch'), pageId: id, patch: z.object({ title: title.optional(), archived: z.boolean().optional() }).strict() }),
  z.object({ type: z.literal('block.save'), pageId: id, block: pageBlock }),
  z.object({ type: z.literal('block.remove'), pageId: id, blockId: id }),
  z.object({ type: z.literal('notification.read'), notificationId: id }),
  z.object({ type: z.literal('list.create'), boardId: id, listId: id, title }),
  z.object({ type: z.literal('list.patch'), boardId: id, listId: id, patch: z.object({ title: title.optional(), archived: z.boolean().optional() }).strict() }),
  z.object({ type: z.literal('list.move'), boardId: id, listId: id, beforeId: id.nullable() }),
  z.object({ type: z.literal('card.create'), boardId: id, cardId: id, listId: id, title }),
  z.object({ type: z.literal('card.patch'), boardId: id, cardId: id, patch: z.object({ title: title.optional(), description: z.string().max(30000).optional(), dueDate: z.string().date().nullable().optional(), completed: z.boolean().optional(), labelIds: z.array(id).max(100).optional(), memberIds: z.array(id).max(100).optional(), checklists: z.array(checklist).max(50).optional(), cover: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(), sticker: z.enum(stickers).nullable().optional(), archived: z.boolean().optional(), parentCardId: id.nullable().optional(), dependencyIds: z.array(id).max(100).optional(), relatedCardIds: z.array(id).max(100).optional(), pageIds: z.array(id).max(100).optional(), properties: z.record(id, z.string().max(2000)).optional(), priority: z.enum(['none','low','medium','high','urgent']).optional(), status: z.enum(['backlog','todo','started','done','canceled']).optional(), intakeState: z.enum(['pending','accepted','rejected']).optional(), cycleId: id.nullable().optional(), projectId: id.nullable().optional(), milestoneId: id.nullable().optional(), estimateHours: z.number().min(0).max(10000).optional(), customerRequests: z.array(requestRecord).max(200).optional(), githubLinks: z.array(githubLink).max(100).optional() }).strict() }),
  z.object({ type: z.literal('card.move'), boardId: id, cardId: id, listId: id, beforeId: id.nullable() }),
  z.object({ type: z.literal('comment.add'), boardId: id, cardId: id, commentId: id, text: z.string().trim().min(1).max(20000), blocks: z.array(commentBlock).min(1).max(40).optional() }),
  z.object({ type: z.literal('attachment.add'), boardId: id, cardId: id, attachment }),
]);
export type Action = z.infer<typeof actionSchema>;
export const operationSchema = z.object({ id, actorId: id, createdAt: z.string().datetime(), action: actionSchema });
export type Operation = z.infer<typeof operationSchema>;
export const emptySnapshot = (): Snapshot => ({ people: [], workspaces: [], boards: [], pages: [], inbox: [], projects: [], initiatives: [], revision: 0 });
export const uid = () => crypto.randomUUID();
export const ordered = <T extends { position: number; id: string }>(items: T[]) => [...items].sort((a, b) => a.position - b.position || a.id.localeCompare(b.id));
export const issueKey = (board: Board, card: Card) => {
  const suffix = board.issuePrefix ?? `BD${board.id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase().padStart(4, '0')}`;
  const number = card.issueNumber ?? [...board.cards].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id)).findIndex(item => item.id === card.id) + 1;
  return `${suffix}-${String(number).padStart(3, '0')}`;
};
const nextIssueNumber = (board: Board) => {
  let number = Math.max(0, ...board.cards.map(card => card.issueNumber ?? 0));
  for (const card of [...board.cards].filter(card => !card.issueNumber).sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))) card.issueNumber = ++number;
  return number + 1;
};
export const listWorkflowStatus = (name: string): WorkflowStatus => {
  const value = name.toLocaleLowerCase('tr');
  if (/\b(backlog|fikir|gelen|bekleyen)\b/.test(value)) return 'backlog';
  if (/\b(devam|progress|started|yapılıyor)\b/.test(value)) return 'started';
  if (/\b(tamam|done|bitti|kapalı|closed)\b/.test(value)) return 'done';
  if (/\b(iptal|cancel)\b/.test(value)) return 'canceled';
  return 'todo';
};
export const palette = ['#6482ee', '#e9a241', '#49a785', '#d66e86', '#9b78cc', '#5c9fbc'];
export const defaultLabels = (): Label[] => [
  { id: 'design', name: 'Tasarım', color: '#bb91df' }, { id: 'product', name: 'Ürün', color: '#7ca7ee' },
  { id: 'priority', name: 'Öncelikli', color: '#ec9d83' }, { id: 'research', name: 'Araştırma', color: '#71bca2' },
];
export function nextRepeatDate(date: string, cadence: CardTemplate['repeat']): string {
  const d = new Date(`${date}T12:00:00Z`);
  if (cadence === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  if (cadence === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  if (cadence === 'monthly') { const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); }
  return d.toISOString().slice(0, 10);
}

function applyOperationCore(source: Snapshot, op: Operation): Snapshot {
  const state = structuredClone(source), a = op.action;
  if (a.type === 'workspace.create') {
    if (state.workspaces.some(w => w.id === a.workspaceId)) throw new Error('Çalışma alanı zaten var.');
    state.workspaces.push({ id: a.workspaceId, name: a.name, memberIds: [op.actorId], adminId: op.actorId });
    return state;
  }
  if (a.type === 'availability.save') {
    if (!state.people.some(person => person.id === a.availability.personId && person.id === op.actorId)) throw new Error('Yalnızca kendi müsaitlik bilginizi düzenleyebilirsiniz.');
    const items = state.availability ??= [], index = items.findIndex(item => item.personId === op.actorId);
    if (index < 0) items.push(a.availability); else items[index] = a.availability;
    return state;
  }
  const canAccessResource = (item: WorkspaceResource) => {
    const workspace = state.workspaces.find(w => w.id === item.workspaceId);
    const boardAccess = !!item.boardId && state.boards.some(b => b.id === item.boardId && b.workspaceId === item.workspaceId && b.memberIds.includes(op.actorId) && !b.archived);
    const projectAccess = !!item.projectId && (state.projects ?? []).some(p => p.id === item.projectId && p.workspaceId === item.workspaceId && p.boardIds.some(id => state.boards.some(b => b.id === id && b.memberIds.includes(op.actorId) && !b.archived)));
    if (!workspace || !workspace.memberIds.includes(op.actorId) && !boardAccess && !projectAccess || item.boardId && !boardAccess) return false;
    if (item.projectId) {
      const project = (state.projects ?? []).find(p => p.id === item.projectId && p.workspaceId === item.workspaceId);
      if (!project || item.boardId && !project.boardIds.includes(item.boardId) || !project.boardIds.some(boardId => state.boards.some(b => b.id === boardId && b.memberIds.includes(op.actorId) && !b.archived))) return false;
    }
    return !item.cardId || !!item.boardId && state.boards.some(b => b.id === item.boardId && b.cards.some(c => c.id === item.cardId && !c.archived));
  };
  if (a.type === 'resource.save') {
    if (!canAccessResource(a.resource)) throw new Error('Kaynağın çalışma alanı, projesi veya panosuna erişiminiz yok.');
    if (a.resource.createdBy !== op.actorId || a.resource.attachment && a.resource.attachment.uploadedBy !== op.actorId) throw new Error('Kaynak sahibi işlem kullanıcısıyla eşleşmiyor.');
    if (a.resource.kind === 'file' && (!a.resource.attachment || !a.resource.boardId) || a.resource.kind !== 'file' && a.resource.attachment) throw new Error('Kaynak dosyası geçersiz.');
    const items = state.resources ??= [], index = items.findIndex(item => item.id === a.resource.id);
    if (index < 0) items.push(a.resource); else { if (items[index].createdBy !== op.actorId || items[index].workspaceId !== a.resource.workspaceId || !canAccessResource(items[index])) throw new Error('Bu kaynağı düzenleme yetkiniz yok.'); items[index] = a.resource; }
    return state;
  }
  if (a.type === 'resource.remove') {
    const items = state.resources ??= [], resource = items.find(item => item.id === a.resourceId);
    if (!resource || !canAccessResource(resource) || resource.createdBy !== op.actorId) throw new Error('Kaynağa erişiminiz yok.');
    state.resources = items.filter(item => item.id !== a.resourceId); return state;
  }
  if (a.type === 'request.transition') {
    const board = state.boards.find(b => b.id === a.boardId && b.memberIds.includes(op.actorId) && !b.archived);
    const card = board?.cards.find(c => c.id === a.cardId && !c.archived);
    const request = card?.customerRequests?.find(r => r.id === a.requestId);
    if (!request || !board) throw new Error('Talebe erişiminiz yok.');
    const allowed: Record<RequestStatus, RequestStatus[]> = { pending: ['reviewing', 'accepted', 'rejected'], reviewing: ['accepted', 'rejected'], accepted: ['planned', 'rejected'], planned: ['started', 'rejected'], started: ['delivered'], delivered: [], rejected: ['pending'] };
    if (!allowed[request.status ?? 'pending'].includes(a.status)) throw new Error('Talep durum geçişi geçersiz.');
    if (a.status === 'delivered') {
      if (!a.deliverySummary) throw new Error('Teslim özeti gerekli.');
      if (a.deliveryResourceIds?.some(id => !(state.resources ?? []).some(r => r.id === id && r.workspaceId === board.workspaceId && (!r.boardId || r.boardId === board.id) && canAccessResource(r)))) throw new Error('Teslim kaynağı bulunamadı.');
      request.deliverySummary = a.deliverySummary; request.deliveryResourceIds = a.deliveryResourceIds ?? []; request.deliveredAt = op.createdAt;
    }
    request.status = a.status; (request.statusHistory ??= [{ status: 'pending', at: request.createdAt }]).push({ status: a.status, at: op.createdAt });
    return state;
  }
  if (a.type === 'project.save') {
    const workspace = state.workspaces.find(item => item.id === a.project.workspaceId && item.memberIds.includes(op.actorId));
    if (!workspace) throw new Error('Çalışma alanına erişiminiz yok.');
    const existingProject = (state.projects ?? []).find(item => item.id === a.project.id);
    if (new Set(a.project.boardIds).size !== a.project.boardIds.length || a.project.boardIds.some(boardId => { const board = state.boards.find(item => item.id === boardId && item.workspaceId === workspace.id && !item.archived); return !board || !board.memberIds.includes(op.actorId) && !existingProject?.boardIds.includes(boardId); })) throw new Error('Projeye yalnızca erişebildiğiniz aynı çalışma alanı panolarını ekleyebilirsiniz.');
    if (new Set(a.project.milestones.map(milestone => milestone.id)).size !== a.project.milestones.length) throw new Error('Kilometre taşı kimliği yineleniyor.');
    const projects = state.projects ??= [];
    const existing = projects.find(item => item.id === a.project.id);
    if (existing && existing.workspaceId !== workspace.id) throw new Error('Proje başka bir çalışma alanına ait.');
    if (existing) Object.assign(existing, a.project); else projects.push(a.project);
    const validMilestones = new Set(a.project.milestones.map(milestone => milestone.id));
    for (const board of state.boards.filter(item => item.workspaceId === workspace.id)) for (const card of board.cards) if (card.projectId === a.project.id) {
      if (!a.project.boardIds.includes(board.id)) { card.projectId = null; card.milestoneId = null; }
      else if (card.milestoneId && !validMilestones.has(card.milestoneId)) card.milestoneId = null;
    }
    return state;
  }
  if (a.type === 'project.remove') {
    if (!state.workspaces.some(workspace => workspace.id === a.workspaceId && workspace.memberIds.includes(op.actorId))) throw new Error('Çalışma alanına erişiminiz yok.');
    const project = (state.projects ?? []).find(item => item.id === a.projectId && item.workspaceId === a.workspaceId);
    if (!project) throw new Error('Proje bulunamadı.');
    state.projects = state.projects!.filter(item => item.id !== a.projectId);
    state.initiatives = (state.initiatives ?? []).map(item => ({ ...item, projectIds: item.projectIds.filter(id => id !== a.projectId) }));
    for (const board of state.boards) for (const card of board.cards) if (card.projectId === a.projectId) { card.projectId = null; card.milestoneId = null; }
    return state;
  }
  if (a.type === 'initiative.save') {
    const workspace = state.workspaces.find(item => item.id === a.initiative.workspaceId && item.memberIds.includes(op.actorId));
    if (!workspace) throw new Error('Çalışma alanına erişiminiz yok.');
    if (new Set(a.initiative.projectIds).size !== a.initiative.projectIds.length || a.initiative.projectIds.some(projectId => !(state.projects ?? []).some(project => project.id === projectId && project.workspaceId === workspace.id))) throw new Error('Girişim yalnızca aynı çalışma alanındaki projeleri içerebilir.');
    const initiatives = state.initiatives ??= [];
    const existing = initiatives.find(item => item.id === a.initiative.id);
    if (existing && existing.workspaceId !== workspace.id) throw new Error('Girişim başka bir çalışma alanına ait.');
    if (existing) Object.assign(existing, a.initiative); else initiatives.push(a.initiative);
    return state;
  }
  if (a.type === 'initiative.remove') {
    if (!state.workspaces.some(workspace => workspace.id === a.workspaceId && workspace.memberIds.includes(op.actorId))) throw new Error('Çalışma alanına erişiminiz yok.');
    const initiative = (state.initiatives ?? []).find(item => item.id === a.initiativeId && item.workspaceId === a.workspaceId);
    if (!initiative) throw new Error('Girişim bulunamadı.');
    state.initiatives = state.initiatives!.filter(item => item.id !== a.initiativeId); return state;
  }
  if (a.type === 'page.create') {
    const workspace = state.workspaces.find(w => w.id === a.workspaceId);
    if (!workspace) throw new Error('Çalışma alanı bulunamadı.');
    if (!a.boardId && !workspace.memberIds.includes(op.actorId)) throw new Error('Çalışma alanına erişiminiz yok.');
    if (a.boardId && !state.boards.some(b => b.id === a.boardId && b.workspaceId === a.workspaceId && b.memberIds.includes(op.actorId))) throw new Error('Pano erişimi yok.');
    const parent = (state.pages ?? []).find(p => p.id === a.parentId);
    if (a.parentId && (!parent || parent.workspaceId !== a.workspaceId || parent.boardId !== a.boardId || parent.archived)) throw new Error('Üst sayfa bulunamadı.');
    if ((state.pages ?? []).some(p => p.id === a.pageId)) throw new Error('Sayfa zaten var.');
    (state.pages ??= []).push({ id: a.pageId, workspaceId: a.workspaceId, boardId: a.boardId, parentId: a.parentId, title: a.title, blocks: [], archived: false, createdAt: op.createdAt });
    return state;
  }
  if (a.type === 'page.patch' || a.type === 'block.save' || a.type === 'block.remove') {
    const page = (state.pages ?? []).find(p => p.id === a.pageId);
    if (!page || page.archived && a.type !== 'page.patch') throw new Error('Sayfa bulunamadı.');
    if (page.boardId ? !state.boards.some(b => b.id === page.boardId && b.memberIds.includes(op.actorId)) : !state.workspaces.some(w => w.id === page.workspaceId && w.memberIds.includes(op.actorId))) throw new Error('Sayfa erişimi yok.');
    if (a.type === 'page.patch') Object.assign(page, a.patch);
    if (a.type === 'block.save') { const i = page.blocks.findIndex(b => b.id === a.block.id); if (i < 0) page.blocks.push(a.block); else page.blocks[i] = a.block; }
    if (a.type === 'block.remove') page.blocks = page.blocks.filter(b => b.id !== a.blockId);
    return state;
  }
  if (a.type === 'notification.read') {
    const item = (state.inbox ?? []).find(n => n.id === a.notificationId && n.recipientId === op.actorId);
    if (!item) throw new Error('Bildirim bulunamadı.');
    item.read = true; return state;
  }
  if (a.type === 'board.create') {
    const w = state.workspaces.find(w => w.id === a.workspaceId);
    if (!w?.memberIds.includes(op.actorId)) throw new Error('Çalışma alanına erişiminiz yok.');
    if (state.boards.some(b => b.id === a.boardId)) throw new Error('Pano zaten var.');
    const titlePrefix = a.title.toLocaleUpperCase('tr').replace(/[^A-Z0-9]/g, '').slice(0, 3).padEnd(3, 'X');
    const idSuffix = a.boardId.replace(/[^a-z0-9]/gi, '').slice(-2).toUpperCase().padStart(2, '0');
    state.boards.push({ id: a.boardId, workspaceId: a.workspaceId, title: a.title, description: '', color: a.color, issuePrefix: `${titlePrefix}${idSuffix}`, adminIds: [op.actorId], memberIds: [op.actorId], labels: defaultLabels(), lists: [], cards: [], views: [], templates: [], propertyDefinitions: [], forms: [], automations: [], activity: [], cycles: [], archived: false });
    return state;
  }
  const board = state.boards.find(b => b.id === a.boardId);
  if (!board || !board.memberIds.includes(op.actorId)) throw new Error('Pano erişimi kaldırılmış veya pano bulunamadı.');
  if (a.type === 'view.save' || a.type === 'view.remove' || a.type === 'cycle.save' || a.type === 'cycle.remove' || a.type === 'template.save' || a.type === 'template.remove' || a.type === 'template.instantiate' || a.type === 'property.save' || a.type === 'property.remove' || a.type === 'form.save' || a.type === 'form.remove' || a.type === 'form.submit') {
    if (board.archived) throw new Error('Arşivlenmiş pano düzenlenemez.');
    if (a.type === 'view.save') { if (a.view.labelId && !board.labels.some(l => l.id === a.view.labelId) || a.view.memberId && !board.memberIds.includes(a.view.memberId)) throw new Error('Görünüm filtresi geçersiz.'); const i = (board.views ??= []).findIndex(v => v.id === a.view.id); if (i < 0) board.views.push(a.view); else board.views[i] = a.view; }
    if (a.type === 'view.remove') board.views = (board.views ?? []).filter(v => v.id !== a.viewId);
    if (a.type === 'cycle.save') { const i = (board.cycles ??= []).findIndex(c => c.id === a.cycle.id); if (i < 0) board.cycles.push(a.cycle); else board.cycles[i] = a.cycle; }
    if (a.type === 'cycle.remove') { board.cycles = (board.cycles ?? []).filter(c => c.id !== a.cycleId); board.cards.forEach(card => { if (card.cycleId === a.cycleId) card.cycleId = null; }); }
    if (a.type === 'template.save') {
      if (!board.lists.some(l => l.id === a.template.listId && !l.archived)) throw new Error('Şablon listesi bulunamadı.');
      if (a.template.memberIds.some(id => !board.memberIds.includes(id))) throw new Error('Şablondaki üye panoda yok.');
      if (a.template.labelIds.some(id => !board.labels.some(l => l.id === id))) throw new Error('Şablondaki etiket panoda yok.');
      const i = (board.templates ??= []).findIndex(t => t.id === a.template.id); if (i < 0) board.templates.push(a.template); else board.templates[i] = a.template;
    }
    if (a.type === 'template.remove') board.templates = (board.templates ?? []).filter(t => t.id !== a.templateId);
    if (a.type === 'template.instantiate') {
      const t = (board.templates ?? []).find(t => t.id === a.templateId);
      if (!t || !board.lists.some(l => l.id === t.listId && !l.archived)) throw new Error('Şablon bulunamadı.');
      if (board.cards.some(c => c.id === a.cardId)) throw new Error('Kart zaten var.');
      if (a.runDate) { if (t.nextRun !== a.runDate || a.runDate > new Date().toISOString().slice(0, 10)) throw new Error('Yinelenen kart tarihi geçersiz.'); t.lastRun = a.runDate; t.nextRun = t.repeat === 'none' ? null : nextRepeatDate(a.runDate, t.repeat); }
      board.cards.push({ id: a.cardId, listId: t.listId, title: t.title, position: Math.max(-1, ...board.cards.filter(c => c.listId === t.listId).map(c => c.position)) + 1, description: t.description, labelIds: [...t.labelIds], memberIds: [...t.memberIds], dueDate: null, completed: false, checklists: structuredClone(t.checklists), comments: [], attachments: [], cover: null, archived: false, createdAt: op.createdAt, issueNumber: nextIssueNumber(board), priority: 'none', status: listWorkflowStatus(board.lists.find(list => list.id === t.listId)?.title ?? ''), intakeState: 'accepted' });
    }
    if (a.type === 'property.save') { const i = (board.propertyDefinitions ??= []).findIndex(p => p.id === a.property.id); if (i < 0) board.propertyDefinitions.push(a.property); else board.propertyDefinitions[i] = a.property; }
    if (a.type === 'property.remove') { board.propertyDefinitions = (board.propertyDefinitions ?? []).filter(p => p.id !== a.propertyId); board.cards.forEach(c => { if (c.properties) delete c.properties[a.propertyId]; }); }
    if (a.type === 'form.save') { if (!board.lists.some(l => l.id === a.form.listId && !l.archived)) throw new Error('Form listesi bulunamadı.'); if (a.form.propertyIds.some(id => !(board.propertyDefinitions ?? []).some(p => p.id === id))) throw new Error('Form alanı bulunamadı.'); const i = (board.forms ??= []).findIndex(f => f.id === a.form.id); if (i < 0) board.forms.push(a.form); else board.forms[i] = a.form; }
    if (a.type === 'form.remove') board.forms = (board.forms ?? []).filter(f => f.id !== a.formId);
    if (a.type === 'form.submit') { const form = (board.forms ?? []).find(f => f.id === a.formId); if (!form || !board.lists.some(l => l.id === form.listId && !l.archived)) throw new Error('Form bulunamadı.'); if (board.cards.some(c => c.id === a.cardId)) throw new Error('Kart zaten var.'); if (Object.entries(a.properties).some(([id, value]) => { const def = (board.propertyDefinitions ?? []).find(p => p.id === id); return !form.propertyIds.includes(id) || !def || def.type === 'number' && value !== '' && !Number.isFinite(Number(value)) || def.type === 'select' && value !== '' && !def.options.includes(value); })) throw new Error('Form alanı geçersiz.'); board.cards.push({ id: a.cardId, listId: form.listId, title: a.title, description: a.description, position: Math.max(-1, ...board.cards.filter(c => c.listId === form.listId).map(c => c.position)) + 1, labelIds: [], memberIds: [], dueDate: null, completed: false, checklists: [], comments: [], attachments: [], cover: null, archived: false, createdAt: op.createdAt, properties: a.properties, issueNumber: nextIssueNumber(board), priority: 'none', status: listWorkflowStatus(board.lists.find(list => list.id === form.listId)?.title ?? ''), intakeState: 'pending', customerRequests: [{ id: a.cardId, text: a.description || a.title, sourceUrl: null, createdAt: op.createdAt, status: 'pending', cardId: a.cardId, requesterEmail: a.requesterEmail?.toLowerCase(), statusHistory: [{ status: 'pending', at: op.createdAt }] }] }); }
    return state;
  }
  if (a.type === 'board.patch' || a.type === 'board.invite' || a.type === 'board.member.remove' || a.type === 'automation.save' || a.type === 'automation.remove') {
    if (!board.adminIds.includes(op.actorId)) throw new Error('Bu işlem için pano yöneticisi olmalısınız.');
    if (a.type === 'board.patch') Object.assign(board, a.patch);
    else if (a.type === 'automation.save') {
      if (board.archived) throw new Error('Arşivlenmiş panoda otomasyon düzenlenemez.');
      const rule = a.rule;
      if (rule.trigger === 'completed' && rule.listId || rule.trigger !== 'completed' && rule.listId && !board.lists.some(list => list.id === rule.listId && !list.archived)) throw new Error('Otomasyon tetikleme listesi geçersiz.');
      if (rule.action === 'move' && (!rule.targetId || !board.lists.some(list => list.id === rule.targetId && !list.archived)) || rule.action === 'label' && (!rule.targetId || !board.labels.some(label => label.id === rule.targetId)) || rule.action === 'assign' && (!rule.targetId || !board.memberIds.includes(rule.targetId)) || rule.action === 'complete' && rule.targetId) throw new Error('Otomasyon hedefi geçersiz.');
      const rules = board.automations ??= []; const index = rules.findIndex(item => item.id === rule.id);
      if (index < 0) { if (rules.length >= 50) throw new Error('En fazla 50 otomasyon kuralı eklenebilir.'); rules.push(rule); } else rules[index] = rule;
    }
    else if (a.type === 'automation.remove') board.automations = (board.automations ?? []).filter(rule => rule.id !== a.ruleId);
    else if (a.type === 'board.member.remove') {
      if (a.memberId === op.actorId) throw new Error('Yönetici kendi üyeliğini kaldıramaz.');
      board.memberIds = board.memberIds.filter(id => id !== a.memberId);
      board.adminIds = board.adminIds.filter(id => id !== a.memberId);
      board.cards.forEach(card => { card.memberIds = card.memberIds.filter(id => id !== a.memberId); });
    } else {
      const person = state.people.find(p => p.email.toLowerCase() === a.email.toLowerCase());
      if (!person) throw new Error('Bu e-posta ile kayıtlı kullanıcı yok. Önce hesap oluşturmasını isteyin.');
      if (!board.memberIds.includes(person.id)) board.memberIds.push(person.id);
    }
    return state;
  }
  if (board.archived) throw new Error('Arşivlenmiş pano düzenlenemez.');
  if (a.type === 'list.create') {
    if (board.lists.some(l => l.id === a.listId)) throw new Error('Liste zaten var.');
    board.lists.push({ id: a.listId, title: a.title, position: board.lists.length, archived: false });
  } else if (a.type === 'list.patch' || a.type === 'list.move') {
    const list = board.lists.find(l => l.id === a.listId);
    if (!list) throw new Error('Liste bulunamadı.');
    if (a.type === 'list.patch') Object.assign(list, a.patch);
    else {
      const lists = ordered(board.lists.filter(l => l.id !== list.id));
      const index = a.beforeId ? lists.findIndex(l => l.id === a.beforeId) : lists.length;
      if (index < 0) throw new Error('Hedef liste bulunamadı.');
      lists.splice(index, 0, list); lists.forEach((l, i) => l.position = i);
    }
  } else if (a.type === 'card.create') {
    if (!board.lists.some(l => l.id === a.listId && !l.archived)) throw new Error('Liste artık kullanılamıyor.');
    if (board.cards.some(c => c.id === a.cardId)) throw new Error('Kart zaten var.');
    board.cards.push({ id: a.cardId, listId: a.listId, title: a.title, position: Math.max(-1, ...board.cards.filter(c => c.listId === a.listId).map(c => c.position)) + 1, description: '', labelIds: [], memberIds: [], dueDate: null, completed: false, checklists: [], comments: [], attachments: [], cover: null, archived: false, createdAt: op.createdAt, issueNumber: nextIssueNumber(board), priority: 'none', status: listWorkflowStatus(board.lists.find(list => list.id === a.listId)?.title ?? ''), intakeState: 'accepted' });
  } else {
    const card = board.cards.find(c => c.id === a.cardId);
    if (!card) throw new Error('Kart bulunamadı.');
    if (a.type === 'card.patch') {
      if (a.patch.memberIds?.some(id => !board.memberIds.includes(id))) throw new Error('Atanan kişi pano üyesi olmalı.');
      if (a.patch.labelIds?.some(id => !board.labels.some(l => l.id === id))) throw new Error('Etiket bulunamadı.');
      if (a.patch.parentCardId) {
        let parent = board.cards.find(c => c.id === a.patch.parentCardId);
        if (!parent || parent.id === card.id || parent.archived) throw new Error('Üst kart geçersiz.');
        const seen = new Set([card.id]); while (parent?.parentCardId) { if (seen.has(parent.id)) throw new Error('Alt kart döngüsü oluşturulamaz.'); seen.add(parent.id); parent = board.cards.find(c => c.id === parent?.parentCardId); }
        if (parent && seen.has(parent.id)) throw new Error('Alt kart döngüsü oluşturulamaz.');
      }
      if (a.patch.dependencyIds) {
        for (const depId of a.patch.dependencyIds) {
          if (depId === card.id || !board.cards.some(c => c.id === depId && !c.archived)) throw new Error('Bağımlı kart geçersiz.');
          const visited = new Set<string>(); const walk = (id: string): boolean => { if (id === card.id) return true; if (visited.has(id)) return false; visited.add(id); return (board.cards.find(c => c.id === id)?.dependencyIds ?? []).some(walk); };
          if (walk(depId)) throw new Error('Kart bağımlılığı döngüsü oluşturulamaz.');
        }
      }
      if (a.patch.relatedCardIds?.some(id => id === card.id || !board.cards.some(c => c.id === id && !c.archived))) throw new Error('İlgili kart geçersiz.');
      if (a.patch.pageIds?.some(id => !(state.pages ?? []).some(p => p.id === id && p.workspaceId === board.workspaceId && (!p.boardId || p.boardId === board.id)))) throw new Error('Bağlı sayfa bulunamadı.');
      if (a.patch.cycleId && !(board.cycles ?? []).some(c => c.id === a.patch.cycleId && !c.archived)) throw new Error('Döngü bulunamadı.');
      const projectId = a.patch.projectId !== undefined ? a.patch.projectId : card.projectId;
      const milestoneId = a.patch.milestoneId !== undefined ? a.patch.milestoneId : card.milestoneId;
      const project = projectId ? (state.projects ?? []).find(item => item.id === projectId && item.workspaceId === board.workspaceId && item.boardIds.includes(board.id)) : undefined;
      if (projectId && !project) throw new Error('Kart projesi bu panoyla ilişkilendirilmemiş.');
      if (milestoneId && (!project || !project.milestones.some(milestone => milestone.id === milestoneId))) throw new Error('Kilometre taşı seçili projeye ait değil.');
      if (a.patch.properties) for (const [key, value] of Object.entries(a.patch.properties)) { const def = (board.propertyDefinitions ?? []).find(p => p.id === key); if (!def || def.type === 'number' && value && !Number.isFinite(Number(value)) || def?.type === 'select' && value && !def.options.includes(value)) throw new Error('Özel alan değeri geçersiz.'); }
      if (a.patch.customerRequests) {
        for (const original of card.customerRequests ?? []) {
          const changed = a.patch.customerRequests.find(request => request.id === original.id);
          if (!changed && original.requesterEmail) throw new Error('Form talebi kaldırılamaz.');
          if (changed && ['status', 'statusHistory', 'requesterEmail', 'deliverySummary', 'deliveredAt', 'deliveryResourceIds'].some(key => JSON.stringify(changed[key as keyof CustomerRequest]) !== JSON.stringify(original[key as keyof CustomerRequest]))) throw new Error('Talep durumu yalnızca geçiş işlemiyle değiştirilebilir.');
        }
        if (a.patch.customerRequests.some(request => !(card.customerRequests ?? []).some(original => original.id === request.id) && (request.requesterEmail || request.statusHistory || request.deliverySummary || request.deliveredAt || request.deliveryResourceIds || request.status && request.status !== 'pending'))) throw new Error('Yeni talep meta verisi geçersiz.');
      }
      Object.assign(card, a.patch);
      if (a.patch.projectId === null) card.milestoneId = null;
      if (a.patch.status) card.completed = a.patch.status === 'done';
      else if (a.patch.completed !== undefined) card.status = a.patch.completed ? 'done' : 'todo';
      if (a.patch.memberIds) for (const memberId of a.patch.memberIds) if (!source.boards.find(b => b.id === board.id)?.cards.find(c => c.id === card.id)?.memberIds.includes(memberId) && memberId !== op.actorId) (state.inbox ??= []).push({ id: `${op.id}-${memberId}`, recipientId: memberId, boardId: board.id, cardId: card.id, text: `${card.title} kartına atandınız.`, createdAt: op.createdAt, read: false });
    } else if (a.type === 'card.move') {
      if (!board.lists.some(l => l.id === a.listId && !l.archived)) throw new Error('Hedef liste kullanılamıyor.');
      const cards = ordered(board.cards.filter(c => c.listId === a.listId && c.id !== card.id && !c.archived));
      const index = a.beforeId ? cards.findIndex(c => c.id === a.beforeId) : cards.length;
      if (index < 0) throw new Error('Hedef kart bulunamadı.');
      card.listId = a.listId; card.status = listWorkflowStatus(board.lists.find(list => list.id === a.listId)?.title ?? ''); card.completed = card.status === 'done'; cards.splice(index, 0, card); cards.forEach((c, i) => c.position = i);
    } else if (a.type === 'comment.add') {
      if (!card.comments.some(c => c.id === a.commentId)) {
        card.comments.push({ id: a.commentId, authorId: op.actorId, text: a.text, createdAt: op.createdAt, ...(a.blocks ? { blocks: structuredClone(a.blocks) } : {}) });
        for (const person of state.people.filter(p => board.memberIds.includes(p.id) && p.id !== op.actorId && a.text.toLocaleLowerCase('tr').includes(`@${p.name.toLocaleLowerCase('tr')}`))) (state.inbox ??= []).push({ id: `${op.id}-${person.id}`, recipientId: person.id, boardId: board.id, cardId: card.id, text: `${card.title} kartında sizden bahsedildi.`, createdAt: op.createdAt, read: false });
      }
    } else if (a.type === 'attachment.add') {
      if (!card.attachments.some(f => f.id === a.attachment.id)) card.attachments.push({ ...a.attachment, uploadedBy: op.actorId });
    }
  }
  return state;
}

function activityText(action: Action, board: Board): string {
  const fieldNames: Record<string, string> = { title: 'başlık', description: 'açıklama', dueDate: 'son tarih', completed: 'tamamlanma', labelIds: 'etiket', memberIds: 'üyeler', checklists: 'kontrol listesi', cover: 'kapak', sticker: 'çıkartma', archived: 'arşiv', parentCardId: 'üst kart', dependencyIds: 'bağımlılık', relatedCardIds: 'ilişkiler', pageIds: 'sayfalar', properties: 'özel alanlar', priority: 'öncelik', status: 'durum', intakeState: 'iş kabulü', cycleId: 'döngü', projectId: 'proje', milestoneId: 'kilometre taşı', customerRequests: 'müşteri talepleri', githubLinks: 'GitHub bağlantıları' };
  switch (action.type) {
    case 'board.create': return 'Pano oluşturuldu';
    case 'board.patch': return action.patch.background !== undefined ? 'Pano arka planı değiştirildi' : action.patch.archived !== undefined ? action.patch.archived ? 'Pano arşivlendi' : 'Pano geri yüklendi' : 'Pano bilgileri değiştirildi';
    case 'board.invite': return 'Pano üyesi eklendi';
    case 'board.member.remove': return 'Pano üyesi çıkarıldı';
    case 'list.create': return `Liste oluşturuldu: ${action.title}`;
    case 'list.patch': return `Liste düzenlendi: ${board.lists.find(list => list.id === action.listId)?.title ?? ''}`;
    case 'list.move': return `Liste taşındı: ${board.lists.find(list => list.id === action.listId)?.title ?? ''}`;
    case 'card.create': return `Kart oluşturuldu: ${board.cards.find(card => card.id === action.cardId)?.title ?? ''}`;
    case 'card.patch': return `Kart düzenlendi (${Object.keys(action.patch).map(key => fieldNames[key] ?? key).join(', ')}): ${board.cards.find(card => card.id === action.cardId)?.title ?? ''}`;
    case 'card.move': return `Kart taşındı: ${board.cards.find(card => card.id === action.cardId)?.title ?? ''} → ${board.lists.find(list => list.id === action.listId)?.title ?? ''}`;
    case 'comment.add': return `Yorum eklendi: ${action.text.slice(0, 140)}`;
    case 'attachment.add': return `Dosya eklendi: ${action.attachment.name}`;
    case 'automation.save': return `Otomasyon kaydedildi: ${action.rule.name}`;
    case 'automation.remove': return 'Otomasyon kaldırıldı';
    default: return 'Pano içeriği değiştirildi';
  }
}

export function applyOperation(source: Snapshot, op: Operation): Snapshot {
  const state = applyOperationCore(source, op), action = op.action;
  if (!('boardId' in action)) return state;
  const board = state.boards.find(item => item.id === action.boardId);
  if (!board) return state;
  const cardId = 'cardId' in action ? action.cardId : undefined;
  (board.activity ??= []).push({ id: op.id, actorId: op.actorId, createdAt: op.createdAt, text: activityText(action, board), ...(cardId ? { cardId } : {}) });
  const trigger = action.type === 'card.create' || action.type === 'template.instantiate' || action.type === 'form.submit' ? 'created'
    : action.type === 'card.move' ? 'moved'
    : action.type === 'card.patch' && action.patch.completed === true && !source.boards.find(item => item.id === board.id)?.cards.find(card => card.id === action.cardId)?.completed ? 'completed' : null;
  if (!trigger || !cardId) return state;
  const card = board.cards.find(item => item.id === cardId);
  if (!card || card.archived) return state;
  for (const rule of board.automations ?? []) {
    if (!rule.enabled || rule.trigger !== trigger || rule.listId && rule.listId !== card.listId) continue;
    let changed = false;
    if (rule.action === 'move' && rule.targetId && card.listId !== rule.targetId && board.lists.some(list => list.id === rule.targetId && !list.archived)) {
      card.listId = rule.targetId; card.position = Math.max(-1, ...board.cards.filter(item => item.listId === rule.targetId && item.id !== card.id).map(item => item.position)) + 1; changed = true;
    } else if (rule.action === 'label' && rule.targetId && board.labels.some(label => label.id === rule.targetId) && !card.labelIds.includes(rule.targetId)) { card.labelIds.push(rule.targetId); changed = true; }
    else if (rule.action === 'assign' && rule.targetId && board.memberIds.includes(rule.targetId) && !card.memberIds.includes(rule.targetId)) { card.memberIds.push(rule.targetId); changed = true; }
    else if (rule.action === 'complete' && !card.completed) { card.completed = true; changed = true; }
    if (changed) (board.activity ??= []).push({ id: `${op.id}:${rule.id}`, actorId: op.actorId, createdAt: op.createdAt, text: `Otomasyon çalıştı: ${rule.name}`, cardId });
  }
  return state;
}

export function visibleSnapshot(state: Snapshot, userId: string): Snapshot {
  const boards = state.boards.filter(b => b.memberIds.includes(userId)).map(board => structuredClone(board));
  const workspaceIds = new Set(boards.map(b => b.workspaceId));
  const workspaces = state.workspaces.filter(w => w.memberIds.includes(userId) || workspaceIds.has(w.id));
  const workspaceMemberIds = new Set(state.workspaces.filter(w => w.memberIds.includes(userId)).map(w => w.id));
  const visibleBoardIds = new Set(boards.map(board => board.id));
  const projects = (state.projects ?? []).filter(project => workspaceMemberIds.has(project.workspaceId) || project.boardIds.some(id => visibleBoardIds.has(id))).map(project => workspaceMemberIds.has(project.workspaceId) ? project : { ...project, boardIds: project.boardIds.filter(id => visibleBoardIds.has(id)) });
  const projectIds = new Set(projects.map(project => project.id));
  const initiatives = (state.initiatives ?? []).filter(initiative => workspaceMemberIds.has(initiative.workspaceId)).map(initiative => ({ ...initiative, projectIds: initiative.projectIds.filter(id => projectIds.has(id)) }));
  for (const board of boards) for (const card of board.cards) if (card.projectId && !projectIds.has(card.projectId)) { card.projectId = null; card.milestoneId = null; }
  const peopleIds = new Set([userId, ...boards.flatMap(b => b.memberIds), ...workspaces.flatMap(w => w.memberIds)]);
  const pages = (state.pages ?? []).filter(p => p.boardId ? boards.some(b => b.id === p.boardId) : workspaces.some(w => w.id === p.workspaceId && w.memberIds.includes(userId)));
  const resources = (state.resources ?? []).filter(item => {
    const linkedProjectVisible = !!item.projectId && (state.projects ?? []).some(p => p.id === item.projectId && p.workspaceId === item.workspaceId && p.boardIds.some(id => visibleBoardIds.has(id)));
    if (!workspaceMemberIds.has(item.workspaceId) && !(item.boardId && visibleBoardIds.has(item.boardId)) && !linkedProjectVisible) return false;
    if (item.boardId && !visibleBoardIds.has(item.boardId)) return false;
    if (item.projectId && !(state.projects ?? []).some(p => p.id === item.projectId && p.boardIds.some(id => visibleBoardIds.has(id)))) return false;
    return !item.cardId || !!item.boardId && boards.some(b => b.id === item.boardId && b.cards.some(c => c.id === item.cardId));
  });
  return { ...state, boards, workspaces, projects, initiatives, pages, resources, availability: (state.availability ?? []).filter(a => peopleIds.has(a.personId)), inbox: (state.inbox ?? []).filter(n => n.recipientId === userId && boards.some(b => b.id === n.boardId)), people: state.people.filter(p => peopleIds.has(p.id)) };
}
