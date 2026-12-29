import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { q } from './db';

export type User = { id: string; name: string; email: string; role: 'Profissional' | 'Dono'; mustChange: boolean };
/** a problem the person can understand and fix */
export class Stop extends Error {}
const COOKIE = 'studio_sessao', DAYS = 7, sha = (s: string) => createHash('sha256').update(s).digest('hex');

/** the browser holds a random token; the database holds only its hash */
export async function openSession(user: string) {
  const token = randomBytes(32).toString('base64url');
  await q('delete from sessions where expires_at < now()');
  await q(`insert into sessions (token, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`, [sha(token), user, DAYS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: DAYS * 86400, secure: process.env.SITE_URL ? process.env.SITE_URL.startsWith('https:') : !!(process.env.DATABASE_URL || process.env.VERCEL) });
}
export async function closeSession() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await q('delete from sessions where token = $1', [sha(t)]); c.delete(COOKIE); }
export const closeOthers = async (user: string) => { const t = (await cookies()).get(COOKIE)?.value ?? ''; await q('delete from sessions where user_id = $1 and token <> $2', [user, sha(t)]); };

export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value; if (!t || t.length > 100) return null;
  return (await q<User>(`select u.id, u.name, u.email, u.role, u.must_change as "mustChange" from sessions s join users u on u.id = s.user_id where s.token = $1 and s.expires_at > now() and u.active`, [sha(t)]))[0] ?? null;
});
export async function need(role?: 'Dono') {
  const u = await getUser(); if (!u) throw new Stop('Sua sessão terminou. Entre de novo.');
  if (u.mustChange) throw new Stop('Troque a senha provisória antes de continuar.');
  if (role && u.role !== role) throw new Stop('Só o dono pode fazer isso.'); return u;
}

export const ip = async () => (await headers()).get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local';
/** counts attempts per key; keys are hashed, so no address or e-mail is stored */
export async function limit(key: string, max: number, seconds: number, message = 'Muitas tentativas seguidas. Espere um pouco e tente de novo.') {
  const [r] = await q<{ n: number }>(`insert into limits values ($1, 1, now() + make_interval(secs => $2)) on conflict (key) do update set n = case when limits.reset_at < now() then 1 else limits.n + 1 end, reset_at = case when limits.reset_at < now() then excluded.reset_at else limits.reset_at end returning n`, [sha(key), seconds]);
  if (r.n === 1) await q(`delete from limits where reset_at < now() - interval '1 day'`);
  if (r.n > max) throw new Stop(message);
}
export const forget = (key: string) => q('delete from limits where key = $1', [sha(key)]);
export const audit = (user: string, action: string, target = '', detail = '') => q('insert into audit (user_id, action, target, detail) values ($1, $2, $3, $4)', [user, action, target, detail.slice(0, 300)]);
