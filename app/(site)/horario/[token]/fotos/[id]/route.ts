import { ip, limit } from '@/lib/server/auth';
import { mine } from '@/lib/server/read';
import { before, photoFor, removePhoto } from '@/lib/server/refs';
import { picture, refused, sameSite } from '@/lib/server/upload';

type P = { params: Promise<{ token: string; id: string }> };
export async function GET(_: Request, { params }: P) { const { token, id } = await params, b = await mine(token), p = b && (await photoFor(b.id, id)); return p ? picture(p, false) : new Response('Foto não encontrada', { status: 404 }); }
export async function DELETE(req: Request, { params }: P) {
  try { sameSite(req); await limit('mudar:' + (await ip()), 30, 3600); const { token, id } = await params; await removePhoto((await before(token)).id, id); return Response.json({ ok: true }); } catch (e) { return refused(e); }
}
