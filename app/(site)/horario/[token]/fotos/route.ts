import { ip, limit } from '@/lib/server/auth';
import { addPhoto, before } from '@/lib/server/refs';
import { readPhoto, refused, sameSite } from '@/lib/server/upload';

/** a client sends a reference for a booking that already exists; the secret link is the key */
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    sameSite(req); await limit('ref:' + (await ip()), 30, 3600, 'Muitas fotos seguidas. Tente de novo em uma hora.');
    const b = await before((await params).token), photo = await readPhoto(req, 2 * 1024 * 1024); return Response.json(await addPhoto(b.id, new URL(req.url).searchParams.get('tipo') === 'hoje' ? 'hoje' : 'quero', photo));
  } catch (e) { return refused(e); }
}
