import 'dotenv/config';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
await mkdir('dist-electron', { recursive: true });
await Promise.all(['main.cjs', 'preload.cjs', 'ai.cjs', 'mcp.cjs', 'security.cjs'].map(file => copyFile(`electron/${file}`, `dist-electron/${file}`)));
const updateUrl = process.env.PANO_UPDATE_URL;
if (updateUrl && !updateUrl.startsWith('https://')) throw new Error('PANO_UPDATE_URL HTTPS olmalı.');
await writeFile('dist-electron/update-config.json', JSON.stringify({ url: updateUrl ?? null }));
console.log('Electron main ve preload hazır.');
