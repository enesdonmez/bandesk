import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
const example = await readFile('.env.example', 'utf8');
try {
  await writeFile('.env', example.replace('replace-with-a-random-secret-of-at-least-32-characters', randomBytes(48).toString('hex')), { flag: 'wx' });
  console.log('.env hazır. Yerel PostgreSQL ve MinIO için docker compose up -d çalıştırın.');
} catch (error) { if (error.code === 'EEXIST') console.log('.env zaten var; korundu.'); else throw error; }
