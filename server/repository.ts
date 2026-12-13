import { Pool } from 'pg';
import { createHash } from 'node:crypto';
import { applyOperation, emptySnapshot, type Operation, type Person, type Snapshot } from '../shared/model';
export interface UserRecord extends Person { passwordHash: string }
export interface SyncResult { accepted: string[]; rejected: { id: string; message: string }[]; snapshot: Snapshot }
export interface Repository {
  initialize(): Promise<void>; findUser(email: string): Promise<UserRecord | null>; createUser(user: UserRecord): Promise<void>;
  snapshot(): Promise<Snapshot>; sync(userId: string, operations: Operation[]): Promise<SyncResult>;
  createPortalToken(hash: string, email: string, expiresAt: Date): Promise<void>;
  consumePortalToken(hash: string): Promise<string | null>;
}
export class PostgresRepository implements Repository {
  constructor(readonly pool: Pool) {}
  async initialize() {
    await this.pool.query(`CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, color TEXT NOT NULL, password_hash TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK(id=1), snapshot JSONB NOT NULL);
      CREATE TABLE IF NOT EXISTS operations (id TEXT PRIMARY KEY, actor_id TEXT NOT NULL REFERENCES users(id), revision BIGINT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS portal_tokens (hash TEXT PRIMARY KEY, email TEXT NOT NULL, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ);`);
    await this.pool.query('INSERT INTO app_state(id,snapshot) VALUES(1,$1) ON CONFLICT DO NOTHING', [JSON.stringify(emptySnapshot())]);
  }
  async findUser(email: string) {
    const { rows } = await this.pool.query('SELECT id,email,name,color,password_hash AS "passwordHash" FROM users WHERE email=$1', [email]);
    return rows[0] ?? null;
  }
  async createUser(u: UserRecord) { await this.pool.query('INSERT INTO users(id,email,name,color,password_hash) VALUES($1,$2,$3,$4,$5)', [u.id, u.email, u.name, u.color, u.passwordHash]); }
  async createPortalToken(hash: string, email: string, expiresAt: Date) {
    await this.pool.query("DELETE FROM portal_tokens WHERE expires_at < now() - interval '1 day' OR used_at < now() - interval '1 day'");
    await this.pool.query('INSERT INTO portal_tokens(hash,email,expires_at) VALUES($1,$2,$3)', [hash, email, expiresAt]);
  }
  async consumePortalToken(hash: string): Promise<string | null> {
    const { rows } = await this.pool.query('UPDATE portal_tokens SET used_at=now() WHERE hash=$1 AND used_at IS NULL AND expires_at>now() RETURNING email', [hash]);
    return rows[0]?.email ?? null;
  }
  async snapshot() {
    const { rows } = await this.pool.query('SELECT snapshot FROM app_state WHERE id=1');
    const people = await this.pool.query('SELECT id,name,email,color FROM users');
    return { ...rows[0].snapshot, people: people.rows } as Snapshot;
  }
  async sync(userId: string, operations: Operation[]): Promise<SyncResult> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT snapshot FROM app_state WHERE id=1 FOR UPDATE');
      const people = await client.query('SELECT id,name,email,color FROM users');
      let snapshot: Snapshot = { ...rows[0].snapshot, people: people.rows };
      const accepted: string[] = [], rejected: { id: string; message: string }[] = [];
      for (const operation of operations) {
        const existing = await client.query('SELECT actor_id FROM operations WHERE id=$1', [operation.id]);
        if (existing.rowCount) {
          if (existing.rows[0].actor_id === userId) accepted.push(operation.id);
          else rejected.push({ id: operation.id, message: 'İşlem kimliği başka bir kullanıcıya ait.' });
          continue;
        }
        try {
          snapshot = applyOperation(snapshot, { ...operation, actorId: userId }); snapshot.revision++;
          await client.query('INSERT INTO operations(id,actor_id,revision) VALUES($1,$2,$3)', [operation.id, userId, snapshot.revision]);
          accepted.push(operation.id);
        } catch (error) { rejected.push({ id: operation.id, message: error instanceof Error ? error.message : 'İşlem reddedildi.' }); }
      }
      await client.query('UPDATE app_state SET snapshot=$1 WHERE id=1', [JSON.stringify({ ...snapshot, people: [] })]);
      await client.query('COMMIT');
      return { accepted, rejected, snapshot };
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
  async runRecurring(date = new Date().toISOString().slice(0, 10)): Promise<number> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT snapshot FROM app_state WHERE id=1 FOR UPDATE');
      let snapshot: Snapshot = rows[0].snapshot;
      let count = 0;
      for (const board of snapshot.boards) {
        if (board.archived) continue;
        for (const template of board.templates ?? []) {
          if (!board.lists.some(l => l.id === template.listId && !l.archived)) continue;
          let current = template;
          while (current.repeat !== 'none' && current.nextRun && current.nextRun <= date && count < 100) {
            const runDate = current.nextRun;
            const digest = createHash('sha256').update(`${board.id}/${template.id}/${runDate}`).digest('hex').slice(0, 32);
            const actorId = board.adminIds[0];
            const op: Operation = { id: `schedule-${digest}`, actorId, createdAt: new Date().toISOString(), action: { type: 'template.instantiate', boardId: board.id, templateId: template.id, cardId: `card-${digest}`, runDate } };
            snapshot = applyOperation(snapshot, op);
            snapshot.revision++;
            await client.query('INSERT INTO operations(id,actor_id,revision) VALUES($1,$2,$3)', [op.id, actorId, snapshot.revision]);
            count++;
            current = snapshot.boards.find(b => b.id === board.id)!.templates!.find(t => t.id === template.id)!;
          }
        }
      }
      if (count) await client.query('UPDATE app_state SET snapshot=$1 WHERE id=1', [JSON.stringify({ ...snapshot, people: [] })]);
      await client.query('COMMIT');
      return count;
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  }
}
