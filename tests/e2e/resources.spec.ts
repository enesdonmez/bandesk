import { test, expect } from '@playwright/test';
import { uid, type Action } from '../../shared/model';

test('resource files persist offline and upload after reconnection', async ({ browser, request }) => {
  const email = `resources-${uid()}@test.dev`;
  const owner = await (await request.post('http://127.0.0.1:3002/api/auth/register', { data: { email, name: 'Resource Owner', password: 'test-password-123' } })).json();
  const workspaceId = uid(), boardId = uid(), listId = uid();
  const actions: Action[] = [{ type: 'workspace.create', workspaceId, name: 'Resources' }, { type: 'board.create', workspaceId, boardId, title: 'Resource board', color: '#8877cc' }, { type: 'list.create', boardId, listId, title: 'Tasks' }];
  for (const action of actions) await request.post('http://127.0.0.1:3002/api/sync', { headers: { Authorization: `Bearer ${owner.token}` }, data: { operations: [{ id: uid(), actorId: owner.user.id, action, createdAt: new Date().toISOString() }] } });
  const context = await browser.newContext(), page = await context.newPage();
  try {
    await page.goto('/'); await page.locator('button[title="Hesap"]').click();
    await page.getByLabel('E-posta', { exact: true }).fill(email); await page.getByLabel('Parola', { exact: true }).fill('test-password-123');
    await page.getByText('Sunucu bağlantısı', { exact: true }).click(); await page.getByLabel('API adresi').fill('http://127.0.0.1:3002');
    await page.getByRole('dialog').locator('form').getByRole('button', { name: 'Giriş yap', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Resource board' })).toBeVisible();
    await context.route('http://127.0.0.1:3002/**', route => route.abort('internetdisconnected'));
    await page.getByRole('button', { name: 'Kaynak ve kapasite' }).click();
    await page.getByLabel('Kaynak adı').fill('Offline brief');
    await page.getByLabel('Dosya').setInputFiles({ name: 'offline.txt', mimeType: 'text/plain', buffer: Buffer.from('offline resource') });
    await page.getByRole('button', { name: 'Kaydet' }).click();
    await expect(page.getByText('Offline brief')).toBeVisible();
    await page.reload(); await page.getByRole('button', { name: 'Kaynak ve kapasite' }).click();
    await expect(page.getByText('Offline brief')).toBeVisible();
    await context.unroute('http://127.0.0.1:3002/**');
    await expect.poll(async () => { const response = await request.get('http://127.0.0.1:3002/api/snapshot', { headers: { Authorization: `Bearer ${owner.token}` } }); const state = await response.json(); return state.resources?.find((resource: { title: string }) => resource.title === 'Offline brief')?.attachment?.key.startsWith('resources/'); }, { timeout: 30_000 }).toBe(true);
  } finally { await context.close(); }
});
