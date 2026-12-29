import 'server-only';
import { Stop } from './auth';

export class Refuse extends Stop { constructor(message: string, readonly status: number) { super(message); } }
/** the real type comes from the first bytes, never from what the browser says */
const kind = (b: Buffer) => (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null);
/** only pages of this site may send or remove photos */
export function sameSite(req: Request) { let host = ''; try { host = new URL(req.headers.get('origin') ?? '').host; } catch { /* no origin */ } if (!host || host !== req.headers.get('host')) throw new Refuse('Pedido recusado.', 403); }
export async function readPhoto(req: Request, max = 3 * 1024 * 1024) {
  const big = () => new Refuse('Foto grande demais.', 413); if (+(req.headers.get('content-length') ?? max + 1) > max || !req.body) throw big();
  const parts: Uint8Array[] = []; let size = 0; for await (const c of req.body as unknown as AsyncIterable<Uint8Array>) { size += c.length; if (size > max) throw big(); parts.push(c); }
  const bytes = Buffer.concat(parts), mime = kind(bytes); if (!mime) throw new Refuse('Use uma foto JPG, PNG ou WebP.', 415); return { bytes, mime };
}
export function refused(e: unknown) {
  const no = (error: string, status: number) => Response.json({ error }, { status });
  if (e instanceof Refuse) return no(e.message, e.status); if (e instanceof Stop) return no(e.message, 429); console.error(e); return no('Não consegui guardar a foto. Tente de novo.', 500);
}
export const picture = (p: { mime: string; bytes: Uint8Array }, open: boolean) => new Response(new Uint8Array(p.bytes), { headers: { 'content-type': p.mime, 'cache-control': open ? 'public, max-age=31536000, immutable' : 'private, no-store', 'content-security-policy': "default-src 'none'" } });
