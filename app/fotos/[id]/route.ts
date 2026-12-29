import { getUser } from '@/lib/server/auth';
import { q } from '@/lib/server/db';
import { photoFor } from '@/lib/server/refs';
import { picture } from '@/lib/server/upload';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, no = () => new Response('Foto não encontrada', { status: 404 }); if (!/^[0-9a-f-]{36}$/.test(id)) return no();
  const [p] = await q<{ mime: string; bytes: Uint8Array }>('select mime, bytes from photos where id = $1 and approved', [id]); if (p) return picture(p, true);
  /* the rest came from clients: only the professional who will attend and the owner open them */
  const u = await getUser(); if (!u || u.mustChange) return no();
  const [b] = await q<{ id: string }>(`select b.id from photos p join bookings b on b.id = p.booking where p.id = $1 ${u.role === 'Dono' ? '' : 'and b.user_id = $2'}`, u.role === 'Dono' ? [id] : [id, u.id]), own = b && (await photoFor(b.id, id)); return own ? picture(own, false) : no();
}
