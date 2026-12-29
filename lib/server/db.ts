import 'server-only';
import { createHmac, randomInt } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { slug } from '../util';
import { BRAND } from '../brand';
import { demoRecords, TEAM } from './demo';
import { hash } from './password';

/* PostgreSQL in both cases: DATABASE_URL points to a server; without it, an embedded PostgreSQL keeps its files in .data */
export type Q = <T = Record<string, unknown>>(sql: string, args?: unknown[]) => Promise<T[]>;
type Db = { q: Q; tx: <T>(fn: (q: Q) => Promise<T>) => Promise<T> };

const SCHEMA = `
create table if not exists users (id text primary key, name text not null, email text not null, password text not null, must_change boolean not null default false, role text not null check (role in ('Profissional','Dono')),
  active boolean not null default true, attends boolean not null default true, photo text, phone text not null default '', title text not null default '', bio text not null default '', skills text[] not null default '{}', works jsonb not null default '[]', instagram text not null default '', created_at timestamptz not null default now());
create unique index if not exists users_email on users (lower(email));
create table if not exists sessions (token text primary key, user_id text not null references users on delete cascade, expires_at timestamptz not null, created_at timestamptz not null default now());
create table if not exists services (id text primary key, name text not null, about text not null default '', detail text not null default '', tools text[] not null default '{}', minutes integer not null check (minutes between 5 and 480), price integer not null check (price >= 0), active boolean not null default true, position serial);
create table if not exists user_services (user_id text not null references users on delete cascade, service_id text not null references services on delete cascade, primary key (user_id, service_id));
create table if not exists shifts (user_id text not null references users on delete cascade, weekday integer not null check (weekday between 0 and 6), start_min integer not null, end_min integer not null check (end_min > start_min and end_min <= 1440 and start_min >= 0), primary key (user_id, weekday, start_min));
create table if not exists exceptions (id text primary key, user_id text references users on delete cascade, day date not null, kind text not null check (kind in ('fechado','extra')), start_min integer, end_min integer, reason text not null default '', check ((start_min is null) = (end_min is null)), check (end_min is null or end_min > start_min), check (kind = 'fechado' or start_min is not null));
create index if not exists exceptions_day on exceptions (day);
create table if not exists bookings (id text primary key, token text not null unique, user_id text not null references users, day date not null, start_min integer not null check (start_min between 0 and 1439), minutes integer not null check (minutes > 0), price integer not null, services text[] not null, service_ids text[] not null default '{}', name text not null, phone text not null default '',
  status text not null default 'marcado' check (status in ('marcado','atendimento','atendido','faltou','cancelado')), source text not null default 'site' check (source in ('site','encaixe')), consent_at timestamptz, created_at timestamptz not null default now());
create index if not exists bookings_day on bookings (day, user_id);
create index if not exists bookings_phone on bookings (phone, day);
create unique index if not exists bookings_start on bookings (user_id, day, start_min) where status <> 'cancelado';
create table if not exists photos (id text primary key, mime text not null, bytes bytea not null, owner text references users, approved boolean not null default true, created_at timestamptz not null default now());
alter table bookings add column if not exists cut text not null default '';
alter table bookings add column if not exists note text not null default '';
alter table bookings add column if not exists refs jsonb not null default '[]';
alter table photos add column if not exists booking text references bookings on delete cascade;
create index if not exists photos_booking on photos (booking);
create table if not exists settings (key text primary key, value text not null);
create table if not exists limits (key text primary key, n integer not null, reset_at timestamptz not null);
create table if not exists audit (id bigserial primary key, at timestamptz not null default now(), user_id text, action text not null, target text not null default '', detail text not null default '');
`;

/** column names come only from this code, values always go as parameters */
export async function insert(q: Q, table: string, row: Record<string, unknown>) {
  const e = Object.entries(row).filter(([, v]) => v !== undefined);
  await q(`insert into ${table} (${e.map(([k]) => k).join(',')}) values (${e.map((_, i) => '$' + (i + 1)).join(',')})`, e.map(([, v]) => v));
}
export const tempPassword = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789', part = () => Array.from({ length: 4 }, () => a[randomInt(a.length)]).join(''); return `${part()}-${part()}-${part()}`; };
/** online there is no file to read the accesses from, so they come from a secret that only the server and its owner know */
const fromSecret = (secret: string, id: string) => createHmac('sha256', secret).update(id).digest('hex').slice(0, 20).match(/.{5}/g)!.join('-');
export const isDemo = () => (process.env.DEMO ? process.env.DEMO === '1' : !process.env.DATABASE_URL);

async function firstRun(q: Q, folder: string) {
  await q('select pg_advisory_xact_lock(83510)');
  if ((await q('select 1 from users limit 1')).length) return;
  if (!isDemo()) {
    const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env; if (!email || !password || password.length < 12) throw Error('Banco vazio: defina ADMIN_EMAIL e ADMIN_PASSWORD (12 caracteres ou mais) para criar o acesso do dono.');
    return insert(q, 'users', { id: 'dono', name: 'Dono', email: email.toLowerCase(), password: await hash(password), must_change: true, role: 'Dono', attends: false });
  }
  const secret = process.env.DEMO_SECRET; if (process.env.VERCEL && (secret ?? '').length < 32) throw Error('Defina DEMO_SECRET, com 32 caracteres ou mais, para criar os acessos da demonstração.');
  const lines = ['Acessos da demonstração, criados neste computador. Não publique este arquivo.', ''];
  for (const u of TEAM) { const pass = secret ? fromSecret(secret, u.id) : tempPassword(), email = `${u.id}@${slug(BRAND.name)}.test`; await insert(q, 'users', { ...u, works: JSON.stringify(u.works), email, password: await hash(pass) }); lines.push(`${u.role.padEnd(13)} ${u.name.padEnd(15)} ${email.padEnd(32)} ${pass}`); }
  await demoRecords(q, insert); if (secret) return; mkdirSync(folder, { recursive: true }); writeFileSync(join(folder, 'acessos.txt'), lines.join('\r\n') + '\r\n');
}

async function open(): Promise<Db> {
  /* without DATABASE_URL, a hosted copy only has a temporary folder: what visitors send is lost when it sleeps */
  const folder = process.env.VERCEL ? join(tmpdir(), 'studio-core') : process.env.DATA_DIR ?? join(process.cwd(), '.data'); let db: Db;
  if (process.env.DATABASE_URL) {
    const { Pool } = (await import('pg')).default, pool = new Pool({ connectionString: process.env.DATABASE_URL, max: process.env.VERCEL ? 3 : 10, idleTimeoutMillis: 10_000 });
    db = { q: async (s, a) => (await pool.query(s, a)).rows, tx: async fn => { const c = await pool.connect(); try { await c.query('begin'); const r = await fn(async (s, a) => (await c.query(s, a)).rows); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } } };
    /* two copies of the site may start at the same moment */
    await db.tx(async q => { await q('select pg_advisory_xact_lock(83511)'); await q(SCHEMA); });
  } else {
    mkdirSync(folder, { recursive: true }); const { PGlite } = await import('@electric-sql/pglite'), pg = await PGlite.create(join(folder, 'db'));
    db = { q: async <T,>(s: string, a?: unknown[]) => (await pg.query<T>(s, a)).rows, tx: fn => pg.transaction(t => fn(async <T,>(s: string, a?: unknown[]) => (await t.query<T>(s, a)).rows)) as never };
    await pg.exec(SCHEMA);
  }
  await db.tx(q => firstRun(q, folder)); return db;
}
const g = globalThis as { studioDb?: Promise<Db> };
const db = () => (g.studioDb ??= open().catch(e => { g.studioDb = undefined; throw e; }));
export const q: Q = async (sql, args) => (await db()).q(sql, args);
export const tx: Db['tx'] = async fn => (await db()).tx(fn);
