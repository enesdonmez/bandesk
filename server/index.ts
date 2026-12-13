import 'dotenv/config';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import express from 'express';
import { Pool } from 'pg';
import { realtime } from './realtime';
import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, CreateBucketCommand, HeadBucketCommand, PutBucketCorsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { PostgresRepository } from './repository';
import { createApp } from './app';
import { sendPortalEmail } from './mailer';
const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) throw new Error('JWT_SECRET en az 32 karakter olmalı. .env.example dosyasına bakın.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const repository = new PostgresRepository(pool); await repository.initialize();
const s3 = new S3Client({ endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION ?? 'us-east-1', forcePathStyle: true, credentials: { accessKeyId: process.env.S3_ACCESS_KEY ?? '', secretAccessKey: process.env.S3_SECRET_KEY ?? '' } });
const Bucket = process.env.S3_BUCKET ?? 'pano-attachments';
try { await s3.send(new HeadBucketCommand({ Bucket })); }
catch { await s3.send(new CreateBucketCommand({ Bucket })); }
await s3.send(new PutBucketCorsCommand({ Bucket, CORSConfiguration: { CORSRules: [{ AllowedOrigins: (process.env.ALLOWED_ORIGINS ?? 'http://127.0.0.1:5173,http://localhost:5173').split(',').concat('null'), AllowedMethods: ['GET', 'PUT', 'HEAD'], AllowedHeaders: ['*'], MaxAgeSeconds: 3600 }] } }));
let live: ReturnType<typeof realtime>;
const app = createApp(repository, secret, {
  upload: (Key, ContentType, ContentLength) => getSignedUrl(s3, new PutObjectCommand({ Bucket, Key, ContentType: ContentType || 'application/octet-stream', ContentLength }), { expiresIn: 300 }),
  verify: async (Key, size) => { const head = await s3.send(new HeadObjectCommand({ Bucket, Key })); if (head.ContentLength !== size) throw new Error('Yüklenen dosyanın boyutu eşleşmiyor.'); },
  download: (Key, name) => getSignedUrl(s3, new GetObjectCommand({ Bucket, Key, ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(name)}` }), { expiresIn: 300 }),
}, () => live?.notify(), process.env.ALLOWED_ORIGINS?.split(','), sendPortalEmail);
const frontend = resolve(process.cwd(), 'dist');
app.use(express.static(frontend));
app.get(['/portal', '/request/:boardId/:formId'], (_req, res) => res.sendFile(resolve(frontend, 'index.html')));
const server = createServer(app); live = realtime(server, secret);
server.listen(Number(process.env.PORT ?? 3001), '0.0.0.0', () => console.log(`Bandesk API: http://localhost:${process.env.PORT ?? 3001}`));
const recurringTimer = setInterval(() => { void repository.runRecurring().then(count => { if (count) live.notify(); }).catch(error => console.error('Yinelenen kartlar oluşturulamadı:', error)); }, 60_000);
void repository.runRecurring().then(count => { if (count) live.notify(); }).catch(error => console.error('Yinelenen kartlar oluşturulamadı:', error));
async function shutdown() { clearInterval(recurringTimer); live.close(); server.close(); await pool.end(); }
process.once('SIGINT', shutdown); process.once('SIGTERM', shutdown);
