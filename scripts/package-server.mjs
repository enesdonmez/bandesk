import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const workspace = process.cwd();
const pkg = JSON.parse(await readFile(path.join(workspace, 'package.json'), 'utf8'));
const target = path.join(workspace, 'release', `server-v${pkg.version}`);
await mkdir(target);
await build({ entryPoints: [path.join(workspace, 'server', 'index.ts')], outfile: path.join(target, 'server.mjs'), bundle: true, packages: 'external', platform: 'node', format: 'esm', target: 'node22', logLevel: 'warning' });
await cp(path.join(workspace, 'dist'), path.join(target, 'dist'), { recursive: true });
await cp(path.join(workspace, 'docker-compose.yml'), path.join(target, 'docker-compose.yml'));
await cp(path.join(workspace, '.env.example'), path.join(target, '.env.example'));
await mkdir(path.join(target, 'scripts'));
await cp(path.join(workspace, 'scripts', 'setup-env.mjs'), path.join(target, 'scripts', 'setup-env.mjs'));
await cp(path.join(workspace, 'package-lock.json'), path.join(target, 'package-lock.json'));
const serverPackage = { ...pkg, scripts: { start: 'node server.mjs' } };
await writeFile(path.join(target, 'package.json'), JSON.stringify(serverPackage, null, 2) + '\n');
await writeFile(path.join(target, 'KURULUM.md'), `# Bandesk sunucu ${pkg.version}\n\nNode.js 22.12+ ve Docker Desktop gerekir. Bu klasörde PowerShell ile:\n\n\`\`\`powershell\nnpm ci --omit=dev\nnode scripts/setup-env.mjs\n# .env içinde PUBLIC_APP_URL ve gerekiyorsa SMTP ayarlarını düzenleyin.\ndocker compose up -d\nnpm start\n\`\`\`\n\nKurulum komutu rastgele JWT_SECRET üretir. PUBLIC_APP_URL dış kullanıcıların açacağı HTTPS adresi olmalıdır. SMTP yapılandırılmamışsa talepler kaydedilir, portal e-postası gönderilemez. Veritabanı ve nesne depolama için Compose varsayılanları yalnızca yerel kullanım içindir. Üretimde güçlü kimlik bilgileri ve HTTPS kullanın.\n`);
console.log(`Sunucu paketi hazır: ${target}`);
