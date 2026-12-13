const { app, BrowserWindow, ipcMain, safeStorage, shell, dialog, nativeTheme } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const initSqlJs = require('sql.js');
const { PROVIDERS, TASKS, parseDraft, providerText, createPrompt } = require('./ai.cjs');
const { validateServer, createMcpManager, startLocalMcpServer } = require('./mcp.cjs');
const { allowedExternalUrl } = require('./security.cjs');
const dev = process.argv.includes('--dev');
const smoke = process.argv.includes('--smoke-test');
const mcpMode = process.argv.includes('--mcp-stdio');
app.setName('Bandesk');
// Stable storage path preserves existing installations, sessions and theme preferences.
const userData = smoke && process.env.PANO_TEST_USER_DATA ? process.env.PANO_TEST_USER_DATA : path.join(app.getPath('appData'), 'Pano');
fs.mkdirSync(userData, { recursive: true });
app.setPath('userData', userData);
let db, window, dbPath;
const mcpManager = createMcpManager();
const aiRequests = new Map();
const approvedCommands = new Set();
function flush() {
  const tmp = dbPath + '.tmp';
  fs.writeFileSync(tmp, Buffer.from(db.export()));
  fs.renameSync(tmp, dbPath);
}
async function start() {
  const SQL = await initSqlJs({ locateFile: () => app.isPackaged ? path.join(process.resourcesPath, 'sql-wasm.wasm') : path.join(__dirname, '../node_modules/sql.js/dist/sql-wasm.wasm') });
  dbPath = path.join(app.getPath('userData'), 'pano.sqlite');
  db = fs.existsSync(dbPath) ? new SQL.Database(fs.readFileSync(dbPath)) : new SQL.Database();
  db.run('CREATE TABLE IF NOT EXISTS cache (id TEXT PRIMARY KEY, value TEXT NOT NULL); CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, data BLOB NOT NULL); CREATE TABLE IF NOT EXISTS secrets (id TEXT PRIMARY KEY, value TEXT NOT NULL)');
  const validSender = (event) => { if (event.sender !== window?.webContents) throw new Error('Geçersiz istemci'); };
  const cacheGet = id => { const stmt = db.prepare('SELECT value FROM cache WHERE id=?'); stmt.bind([id]); const value = stmt.step() ? stmt.get()[0] : null; stmt.free(); return value ? JSON.parse(value) : null; };
  const cacheSet = (id, value) => { db.run('INSERT OR REPLACE INTO cache(id,value) VALUES (?,?)', [id, JSON.stringify(value)]); flush(); };
  const secretSet = (id, value) => { if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows güvenli kimlik deposu kullanılamıyor.'); db.run('INSERT OR REPLACE INTO secrets(id,value) VALUES (?,?)', [id, safeStorage.encryptString(value).toString('base64')]); flush(); };
  const secretGet = id => { const stmt = db.prepare('SELECT value FROM secrets WHERE id=?'); stmt.bind([id]); const value = stmt.step() ? stmt.get()[0] : null; stmt.free(); return value ? safeStorage.decryptString(Buffer.from(value, 'base64')) : null; };
  const secretRemove = id => { db.run('DELETE FROM secrets WHERE id=?', [id]); flush(); };
  const mcpConfigs = () => { const encrypted = secretGet('mcp:configs'); return encrypted ? JSON.parse(encrypted) : []; };
  const saveMcpConfigs = configs => secretSet('mcp:configs', JSON.stringify(configs));
  const findMcp = id => { const config = mcpConfigs().find(item => item.id === id && item.enabled); if (!config) throw new Error('MCP sunucusu etkin değil.'); return config; };
  async function connectMcp(config) {
    if (config.type === 'stdio' && !approvedCommands.has(config.id)) {
      const response = await dialog.showMessageBox(window, { type: 'warning', buttons: ['Bağlan', 'Vazgeç'], defaultId: 1, cancelId: 1, message: 'Yerel MCP komutunu çalıştır', detail: `${config.command}\n${config.args.join(' ')}` });
      if (response.response !== 0) throw new Error('MCP bağlantısı iptal edildi.');
    }
    const client = await mcpManager.connect(config, secretGet(`mcp:${config.id}`));
    if (config.type === 'stdio') approvedCommands.add(config.id);
    return client;
  }
  async function mcpTools(config) { await connectMcp(config); return mcpManager.tools(config, secretGet(`mcp:${config.id}`)); }
  async function approvedTool(config, name, args) {
    const detail = `Sunucu: ${config.name}\nAraç: ${name}\nArgümanlar: ${JSON.stringify(args).slice(0, 3000)}`;
    const response = await dialog.showMessageBox(window, { type: 'question', buttons: ['Aracı çalıştır', 'Reddet'], defaultId: 1, cancelId: 1, message: 'MCP araç çağrısını onaylıyor musunuz?', detail });
    if (response.response !== 0) throw new Error('MCP araç çağrısı reddedildi.');
    return mcpManager.call(config, secretGet(`mcp:${config.id}`), name, args);
  }
  ipcMain.handle('ai:settings', event => { validSender(event); const config = cacheGet('ai-config') ?? { provider: 'openai', model: '' }; return { ...config, hasKey: !!secretGet(`ai:${config.provider}`) }; });
  ipcMain.handle('ai:save', (event, provider, model, key) => { validSender(event); if (!PROVIDERS.includes(provider) || typeof model !== 'string' || model.length > 120 || typeof key !== 'string' || key.length > 500) throw new Error('AI ayarları geçersiz.'); if (key) secretSet(`ai:${provider}`, key); cacheSet('ai-config', { provider, model: model.trim() }); return { provider, model: model.trim(), hasKey: !!secretGet(`ai:${provider}`) }; });
  ipcMain.handle('ai:remove-key', (event, provider) => { validSender(event); if (!PROVIDERS.includes(provider)) throw new Error('Sağlayıcı geçersiz.'); secretRemove(`ai:${provider}`); });
  ipcMain.handle('ai:test', async event => { validSender(event); const config = cacheGet('ai-config'); if (!config?.model) throw new Error('Önce model kimliği girin.'); const key = secretGet(`ai:${config.provider}`); if (!key) throw new Error('Önce API anahtarı girin.'); await providerText({ ...config, key, prompt: 'Türkçe tek kelimeyle merhaba de.', signal: AbortSignal.timeout(30000) }); return true; });
  ipcMain.handle('ai:cancel', (event, id) => { validSender(event); aiRequests.get(id)?.abort(); });
  ipcMain.handle('ai:generate', async (event, id, task, scope, context) => {
    validSender(event); if (typeof id !== 'string' || !/^[\w-]{1,100}$/.test(id) || !TASKS.includes(task)) throw new Error('AI isteği geçersiz.');
    const config = cacheGet('ai-config'); const key = config && secretGet(`ai:${config.provider}`);
    if (!config?.model || !key) throw new Error('AI sağlayıcısını ve anahtarını ayarlayın.');
    const controller = new AbortController(); aiRequests.set(id, controller);
    try {
      const available = [];
      for (const server of mcpConfigs().filter(server => server.enabled)) {
        try { for (const tool of await mcpTools(server)) available.push({ ...tool, serverId: server.id }); } catch { /* Offline MCP servers do not block drafting. */ }
      }
      let toolResult;
      for (let round = 0; round < 3; round++) {
        if (controller.signal.aborted) throw new Error('AI isteği iptal edildi.');
        const prompt = createPrompt({ task, scope, context, tools: available, toolResult });
        const text = await providerText({ ...config, key, prompt, signal: controller.signal });
        const draft = parseDraft(text);
        if (!draft.toolRequest) return draft;
        const request = draft.toolRequest;
        if (!available.some(tool => tool.serverId === request.serverId && tool.name === request.name)) throw new Error('Model izin verilmeyen bir araç istedi.');
        toolResult = await approvedTool(findMcp(request.serverId), request.name, request.arguments);
      }
      throw new Error('AI araç çağrısı sınırına ulaştı.');
    } finally { aiRequests.delete(id); }
  });
  ipcMain.handle('mcp:list', event => { validSender(event); return mcpConfigs().map(config => ({ ...config, hasToken: !!secretGet(`mcp:${config.id}`) })); });
  ipcMain.handle('mcp:save', async (event, input) => {
    validSender(event); const id = typeof input?.id === 'string' && /^[\w-]{1,100}$/.test(input.id) ? input.id : require('node:crypto').randomUUID();
    const config = { id, name: input?.name?.trim(), type: input?.type, command: input?.command ?? '', args: input?.args ?? [], url: input?.url ?? '', enabled: input?.enabled !== false };
    validateServer(config); await mcpManager.disconnect(id); approvedCommands.delete(id);
    if (typeof input.token === 'string' && input.token) secretSet(`mcp:${id}`, input.token);
    const next = mcpConfigs().filter(item => item.id !== id); next.push(config); saveMcpConfigs(next);
    return { ...config, hasToken: !!secretGet(`mcp:${id}`) };
  });
  ipcMain.handle('mcp:remove', async (event, id) => { validSender(event); await mcpManager.disconnect(id); approvedCommands.delete(id); secretRemove(`mcp:${id}`); saveMcpConfigs(mcpConfigs().filter(item => item.id !== id)); });
  ipcMain.handle('mcp:tools', async (event, id) => { validSender(event); return mcpTools(findMcp(id)); });
  ipcMain.handle('mcp:call', async (event, id, name, args) => { validSender(event); if (typeof name !== 'string' || !args || typeof args !== 'object' || Array.isArray(args)) throw new Error('MCP argümanları geçersiz.'); const config = findMcp(id); await connectMcp(config); return approvedTool(config, name, args); });
  const savedTheme = db.exec("SELECT value FROM cache WHERE id='theme'")[0]?.values[0][0];
  if (['light', 'dark', 'system'].includes(savedTheme)) nativeTheme.themeSource = savedTheme;
  ipcMain.handle('theme:set', (event, theme) => {
    validSender(event);
    if (!['light', 'dark', 'system'].includes(theme)) throw new Error('Geçersiz tema');
    nativeTheme.themeSource = theme;
    db.run('INSERT OR REPLACE INTO cache(id,value) VALUES (?,?)', ['theme', theme]); flush();
    window?.setBackgroundColor(nativeTheme.shouldUseDarkColors ? '#101722' : '#f5f7fb');
  });
  ipcMain.handle('cache:load', event => {
    validSender(event);
    const result = db.exec("SELECT value FROM cache WHERE id='state'");
    if (!result.length) return null;
    const value = JSON.parse(result[0].values[0][0]);
    if (value.session?.encryptedToken) {
      try { value.session.token = safeStorage.decryptString(Buffer.from(value.session.encryptedToken, 'base64')); } catch { value.session = null; }
      if (value.session) delete value.session.encryptedToken;
    }
    return value;
  });
  ipcMain.handle('cache:save', (event, state) => {
    validSender(event);
    const value = structuredClone(state);
    if (value.session?.token) {
      if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows güvenli kimlik deposu kullanılamıyor.');
      value.session.encryptedToken = safeStorage.encryptString(value.session.token).toString('base64');
      delete value.session.token;
    }
    db.run('INSERT OR REPLACE INTO cache(id,value) VALUES (?,?)', ['state', JSON.stringify(value)]); flush();
  });
  ipcMain.handle('file:put', (event, id, bytes) => { validSender(event); if (!/^[\w-]+$/.test(id) || bytes.length > 20 * 1024 * 1024) throw new Error('Geçersiz dosya'); db.run('INSERT OR REPLACE INTO files VALUES (?,?)', [id, new Uint8Array(bytes)]); flush(); });
  ipcMain.handle('file:get', (event, id) => { validSender(event); const stmt = db.prepare('SELECT data FROM files WHERE id=?'); stmt.bind([id]); const bytes = stmt.step() ? stmt.get()[0] : null; stmt.free(); return bytes; });
  ipcMain.handle('file:remove', (event, id) => { validSender(event); db.run('DELETE FROM files WHERE id=?', [id]); flush(); });
  ipcMain.handle('external:open', (event, value) => { validSender(event); const url = allowedExternalUrl(value); if (url) return shell.openExternal(url); throw new Error('Yalnızca geçerli HTTP veya HTTPS bağlantıları açılabilir.'); });
  ipcMain.handle('report:save', async (event, format, filename, content) => {
    validSender(event);
    if (!['csv', 'pdf'].includes(format) || typeof filename !== 'string' || !/^Bandesk-Rapor-[\w-]+\.(csv|pdf)$/.test(filename) || !filename.endsWith(`.${format}`) || typeof content !== 'string' || Buffer.byteLength(content) > 8 * 1024 * 1024) throw new Error('Geçersiz rapor');
    const result = await dialog.showSaveDialog(window, { title: 'Raporu kaydet', defaultPath: path.join(app.getPath('documents'), filename), filters: [{ name: format === 'csv' ? 'CSV dosyası' : 'PDF dosyası', extensions: [format] }] });
    if (result.canceled || !result.filePath) return false;
    if (format === 'csv') { fs.writeFileSync(result.filePath, content, 'utf8'); return true; }
    let printWindow;
    try {
      printWindow = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, javascript: false } });
      printWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(content)}`);
      const pdf = await printWindow.webContents.printToPDF({ printBackground: true, pageSize: 'A4' });
      fs.writeFileSync(result.filePath, pdf);
      return true;
    } finally { if (printWindow && !printWindow.isDestroyed()) printWindow.destroy(); }
  });
  window = new BrowserWindow({ width: 1440, height: 940, minWidth: 960, minHeight: 650, show: !smoke, icon: app.isPackaged ? path.join(process.resourcesPath, 'bandesk-icon.png') : path.join(__dirname, '../build/icon.png'), backgroundColor: nativeTheme.shouldUseDarkColors ? '#101722' : '#f5f7fb', title: 'Bandesk', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } });
  window.webContents.setWindowOpenHandler(({ url }) => { const safeUrl = allowedExternalUrl(url); if (safeUrl) void shell.openExternal(safeUrl); return { action: 'deny' }; });
  window.webContents.on('will-navigate', (event, url) => { if (url !== window.webContents.getURL()) event.preventDefault(); });
  window.webContents.session.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  if (dev) await window.loadURL('http://127.0.0.1:5173'); else await window.loadFile(path.join(__dirname, '../dist/index.html'));
  const updateUrl = process.env.PANO_UPDATE_URL || require('./update-config.json').url;
  if (app.isPackaged && updateUrl?.startsWith('https://')) {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.setFeedURL({ provider: 'generic', url: updateUrl });
    autoUpdater.autoDownload = true;
    autoUpdater.on('error', err => console.error('Güncelleme:', err.message));
    autoUpdater.on('update-downloaded', async () => { const result = await dialog.showMessageBox(window, { type: 'info', buttons: ['Yeniden başlat', 'Daha sonra'], message: 'Bandesk güncellemesi hazır.' }); if (result.response === 0) autoUpdater.quitAndInstall(); });
    autoUpdater.checkForUpdates().catch(console.error);
  }
}
if (mcpMode) {
  app.whenReady().then(() => startLocalMcpServer(userData, app.isPackaged ? path.join(process.resourcesPath, 'sql-wasm.wasm') : path.join(__dirname, '../node_modules/sql.js/dist/sql-wasm.wasm'))).catch(error => { process.stderr.write(`${error.message}\n`); app.quit(); });
} else {
const lock = app.requestSingleInstanceLock();
if (!lock) app.quit();
else {
  app.on('second-instance', () => { if (window) { if (window.isMinimized()) window.restore(); window.focus(); } });
  app.whenReady().then(start).catch(error => { dialog.showErrorBox('Bandesk başlatılamadı', error.message); app.quit(); });
  app.on('window-all-closed', () => app.quit());
}
}
