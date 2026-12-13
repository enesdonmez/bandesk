const fs = require('node:fs');
const path = require('node:path');
const initSqlJs = require('sql.js');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { ListToolsRequestSchema, CallToolRequestSchema } = require('@modelcontextprotocol/sdk/types.js');

function validateServer(config) {
  if (!config || typeof config.name !== 'string' || !config.name.trim() || config.name.length > 100 || !['stdio', 'http'].includes(config.type)) throw new Error('MCP sunucusu geçersiz.');
  if (config.type === 'stdio') {
    if (typeof config.command !== 'string' || !path.isAbsolute(config.command) || !Array.isArray(config.args) || config.args.length > 20 || config.args.some(arg => typeof arg !== 'string' || arg.length > 1000)) throw new Error('Yerel MCP komutu için mutlak yol ve geçerli argümanlar gerekli.');
  } else {
    let url; try { url = new URL(config.url); } catch { throw new Error('Geçerli HTTPS MCP adresi girin.'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw new Error('Uzak MCP için HTTPS adresi gerekli.');
  }
}

function createMcpManager() {
  const connections = new Map();
  async function disconnect(id) { const connection = connections.get(id); connections.delete(id); if (connection) await connection.client.close().catch(() => {}); }
  async function connect(config, token) {
    validateServer(config);
    if (connections.has(config.id)) return connections.get(config.id).client;
    let transport;
    if (config.type === 'stdio') transport = new StdioClientTransport({ command: config.command, args: config.args, stderr: 'pipe' });
    else transport = new StreamableHTTPClientTransport(new URL(config.url), { requestInit: { headers: token ? { Authorization: `Bearer ${token}` } : {}, redirect: 'error' } });
    const client = new Client({ name: 'bandesk', version: '0.3.0' });
    try { await client.connect(transport); connections.set(config.id, { client, transport }); return client; }
    catch (error) { await client.close().catch(() => {}); if (/unauthorized|401/i.test(String(error))) throw new Error('MCP kimlik doğrulaması gerekli. OAuth bu sürümde desteklenmiyor.'); throw error; }
  }
  async function tools(config, token) { const client = await connect(config, token); const result = await client.listTools(undefined, { timeout: 15000 }); return result.tools.map(tool => ({ name: tool.name, description: tool.description ?? '', inputSchema: tool.inputSchema })); }
  async function call(config, token, name, args) {
    const available = await tools(config, token);
    if (!available.some(tool => tool.name === name)) throw new Error('MCP aracı bulunamadı.');
    const result = await connections.get(config.id).client.callTool({ name, arguments: args }, undefined, { timeout: 15000 });
    if (result.isError) throw new Error('MCP aracı hata döndürdü.');
    return JSON.stringify(result.structuredContent ?? result.content).slice(0, 12000);
  }
  return { connect, tools, call, disconnect, close: async () => { for (const id of connections.keys()) await disconnect(id); } };
}

async function startLocalMcpServer(userData, wasmPath) {
  const SQL = await initSqlJs({ locateFile: () => wasmPath });
  const snapshot = () => {
    const dbPath = path.join(userData, 'pano.sqlite');
    if (!fs.existsSync(dbPath)) return { people: [], workspaces: [], boards: [], pages: [] };
    const db = new SQL.Database(fs.readFileSync(dbPath));
    try { const rows = db.exec("SELECT value FROM cache WHERE id='state'"); const state = rows[0]?.values[0]?.[0] ? JSON.parse(rows[0].values[0][0]) : null; return state?.base ?? { people: [], workspaces: [], boards: [], pages: [] }; }
    finally { db.close(); }
  };
  const server = new Server({ name: 'bandesk-local', version: '0.3.0' }, { capabilities: { tools: {} } });
  const toolDefs = [
    { name: 'list_workspaces', description: 'Erişilebilir çalışma alanlarını listele', inputSchema: { type: 'object', properties: {} } },
    { name: 'list_boards', description: 'Erişilebilir panoları listele', inputSchema: { type: 'object', properties: { workspaceId: { type: 'string' } } } },
    { name: 'search_cards_pages', description: 'Kart ve sayfa başlık/metinlerinde ara', inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
    { name: 'get_card', description: 'Bir kartın metin ayrıntılarını oku', inputSchema: { type: 'object', properties: { boardId: { type: 'string' }, cardId: { type: 'string' } }, required: ['boardId', 'cardId'] } },
    { name: 'get_page', description: 'Bir sayfanın metin bloklarını oku', inputSchema: { type: 'object', properties: { pageId: { type: 'string' } }, required: ['pageId'] } },
  ];
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDefs }));
  server.setRequestHandler(CallToolRequestSchema, async request => {
    const { name, arguments: args = {} } = request.params;
    const state = snapshot(); const boards = (state.boards ?? []).filter(board => !board.archived && (state.workspaces ?? []).some(workspace => workspace.id === board.workspaceId)); const pages = (state.pages ?? []).filter(page => !page.archived && (state.workspaces ?? []).some(workspace => workspace.id === page.workspaceId));
    let value;
    if (name === 'list_workspaces') value = state.workspaces.map(workspace => ({ id: workspace.id, name: workspace.name }));
    else if (name === 'list_boards') value = boards.filter(board => !args.workspaceId || board.workspaceId === args.workspaceId).map(board => ({ id: board.id, workspaceId: board.workspaceId, title: board.title }));
    else if (name === 'search_cards_pages') {
      const query = String(args.query ?? '').trim().toLocaleLowerCase('tr').slice(0, 200); if (!query) throw new Error('Arama metni gerekli.');
      value = { cards: boards.flatMap(board => board.cards.filter(card => !card.archived && board.lists.some(list => list.id === card.listId && !list.archived) && `${card.title} ${card.description}`.toLocaleLowerCase('tr').includes(query)).map(card => ({ id: card.id, boardId: board.id, title: card.title }))).slice(0, 50), pages: pages.filter(page => `${page.title} ${page.blocks.map(block => block.text).join(' ')}`.toLocaleLowerCase('tr').includes(query)).slice(0, 50).map(page => ({ id: page.id, title: page.title })) };
    } else if (name === 'get_card') {
      const board = boards.find(board => board.id === args.boardId); const card = board?.cards.find(card => card.id === args.cardId && !card.archived && board.lists.some(list => list.id === card.listId && !list.archived));
      if (!card) throw new Error('Kart bulunamadı.');
      value = { id: card.id, boardId: board.id, title: card.title, description: card.description, dueDate: card.dueDate, completed: card.completed, list: board.lists.find(list => list.id === card.listId)?.title, checklists: card.checklists, comments: card.comments.map(comment => ({ text: comment.text, createdAt: comment.createdAt })) };
    } else if (name === 'get_page') {
      const page = pages.find(page => page.id === args.pageId); if (!page) throw new Error('Sayfa bulunamadı.');
      value = { id: page.id, title: page.title, blocks: page.blocks.filter(block => block.type !== 'file').map(block => ({ type: block.type, text: block.text, done: block.done })) };
    } else throw new Error('Araç bulunamadı.');
    return { content: [{ type: 'text', text: JSON.stringify(value) }] };
  });
  const input = fs.createReadStream('', { fd: 0, autoClose: false });
  const output = fs.createWriteStream('', { fd: 1, autoClose: false });
  await server.connect(new StdioServerTransport(input, output));
}

module.exports = { validateServer, createMcpManager, startLocalMcpServer };
