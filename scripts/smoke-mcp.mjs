import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const initSqlJs = require('sql.js');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
await mkdir('test-results', { recursive: true });
const profile = await mkdtemp(path.resolve('test-results/mcp-profile-'));
const SQL = await initSqlJs();
const db = new SQL.Database();
db.run('CREATE TABLE cache (id TEXT PRIMARY KEY, value TEXT NOT NULL)');
const base = {
  people: [], workspaces: [{ id: 'w1', name: 'Görünür alan' }],
  boards: [{ id: 'b1', workspaceId: 'w1', title: 'Görünür pano', archived: false, lists: [{ id: 'l1', title: 'Açık', archived: false }, { id: 'l2', title: 'Arşiv', archived: true }], cards: [{ id: 'c1', listId: 'l1', title: 'Görünür kart', description: 'Metin', archived: false, checklists: [], comments: [], attachments: [{ name: 'gizli-ek' }] }, { id: 'c2', listId: 'l2', title: 'Arşiv kart', description: '', archived: false, checklists: [], comments: [] }] }],
  pages: [{ id: 'p1', workspaceId: 'w1', title: 'Görünür sayfa', archived: false, blocks: [{ type: 'text', text: 'Sayfa metni' }, { type: 'file', text: 'gizli-dosya' }] }],
};
db.run('INSERT INTO cache VALUES (?, ?)', ['state', JSON.stringify({ base, session: { token: 'gizli-oturum' } })]);
await writeFile(path.join(profile, 'pano.sqlite'), Buffer.from(db.export()));
db.close();
const command = process.env.PANO_TEST_EXE || path.resolve('node_modules/electron/dist/electron.exe');
const args = process.env.PANO_TEST_EXE ? ['--mcp-stdio', '--smoke-test'] : ['.', '--mcp-stdio', '--smoke-test'];
const transport = new StdioClientTransport({ command, args, cwd: process.cwd(), env: { ...process.env, PANO_TEST_USER_DATA: profile }, stderr: 'pipe' });
transport.stderr?.on('data', chunk => process.stderr.write(chunk));
const client = new Client({ name: 'bandesk-test', version: '1.0.0' });
try {
  await client.connect(transport, { timeout: 8000 });
  const tools = await client.listTools();
  assert.deepEqual(tools.tools.map(tool => tool.name), ['list_workspaces', 'list_boards', 'search_cards_pages', 'get_card', 'get_page']);
  const call = async (name, args = {}) => JSON.parse((await client.callTool({ name, arguments: args })).content[0].text);
  assert.equal((await call('list_boards'))[0].title, 'Görünür pano');
  assert.deepEqual((await call('search_cards_pages', { query: 'Arşiv kart' })).cards, []);
  const card = await call('get_card', { boardId: 'b1', cardId: 'c1' });
  const page = await call('get_page', { pageId: 'p1' });
  assert.equal(card.title, 'Görünür kart');
  assert.equal(page.blocks.length, 1);
  assert.doesNotMatch(JSON.stringify({ card, page }), /gizli-ek|gizli-dosya|gizli-oturum/);
  console.log('PASS: MCP stdio read-only tools, archive scope and secret filtering.');
} finally { await client.close().catch(() => {}); }
