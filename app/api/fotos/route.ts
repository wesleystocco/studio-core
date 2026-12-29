import { randomUUID } from 'node:crypto';
import { getUser, limit } from '@/lib/server/auth';
import { insert, q } from '@/lib/server/db';
import { readPhoto, Refuse, refused, sameSite } from '@/lib/server/upload';

/** photos of the team and of the house */
export async function POST(req: Request) {
  try {
    sameSite(req); const u = await getUser(); if (!u || u.mustChange) throw new Refuse('Sua sessão terminou. Entre de novo.', 401); await limit('foto:' + u.id, 200, 3600);
    const { bytes, mime } = await readPhoto(req), id = randomUUID(); await insert(q, 'photos', { id, mime, bytes, owner: u.id }); return Response.json({ photo: '/fotos/' + id });
  } catch (e) { return refused(e); }
}
