import { PGlite } from '@electric-sql/pglite';
import { type Pool } from 'pg';
import { createServer } from 'node:http';
import { PostgresRepository } from '../server/repository';
import { createApp } from '../server/app';
import { realtime } from '../server/realtime';
export const secret = 'test-only-secret-with-more-than-thirty-two-characters';
export async function testServer(port = 0, sendPortalEmail?: (email: string, link: string) => Promise<boolean>) {
  const db = new PGlite();
  let chain = Promise.resolve();
  const query = async (sql: string, params?: unknown[]) => {
    if (sql.split(';').filter(s => s.trim()).length > 1) { await db.exec(sql); return { rows: [], rowCount: 0 }; }
    const result = await db.query(sql, params); return { rows: result.rows, rowCount: result.affectedRows || result.rows.length };
  };
  const pool = { query, connect: async () => {
    let release!: () => void; const next = new Promise<void>(resolve => release = resolve); const previous = chain; chain = next; await previous;
    return { query, release };
  } } as unknown as Pool;
  const repo = new PostgresRepository(pool); await repo.initialize();
  const files = new Map<string, Uint8Array>();
  let live: ReturnType<typeof realtime>, baseUrl: string;
  const app = createApp(repo, secret, {
    upload: async key => `${baseUrl}/test-files/${encodeURIComponent(key)}`,
    verify: async (key, size) => { if (files.get(key)?.length !== size) throw new Error('Dosya eşleşmiyor.'); },
    download: async key => `${baseUrl}/test-files/${encodeURIComponent(key)}`,
  }, () => live?.notify(), undefined, sendPortalEmail);
  // Test-only object storage stands in for presigned S3 PUT/GET.
  const express = (await import('express')).default;
  app.put('/test-files/:key', express.raw({ type: '*/*', limit: '20mb' }), (req, res) => { files.set(req.params.key, new Uint8Array(req.body)); res.status(200).end(); });
  app.get('/test-files/:key', (req, res) => { const bytes = files.get(req.params.key); if (!bytes) res.status(404).end(); else res.type('application/octet-stream').send(Buffer.from(bytes)); });
  const server = createServer(app); live = realtime(server, secret);
  await new Promise<void>(resolve => server.listen(port, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  return { url: baseUrl, repo, db, close: async () => { live.close(); await new Promise<void>(resolve => server.close(() => resolve())); await db.close(); } };
}
