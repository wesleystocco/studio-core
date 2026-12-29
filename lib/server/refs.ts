import 'server-only';
import { randomUUID } from 'node:crypto';
import { REFS, type Ref } from '../types';
import { addDays, now } from '../util';
import { insert, q as run, tx, type Q } from './db';
import { mine, pros } from './read';
import { Refuse } from './upload';

/* Photos a client sends about their own hair. Only who has the booking link, the professional who will attend and the owner can open them. */
export const KEEP = 30;
const oldest = () => addDays(now().day, -KEEP), UUID = /^[0-9a-f-]{36}$/;
/** what the client wants can change until the appointment starts */
export async function before(token: string) {
  const b = await mine(String(token)), t = now(); if (!b) throw new Refuse('Não encontrei este horário.', 404);
  if (b.status !== 'marcado' || b.day < t.day || (b.day === t.day && b.start <= t.min)) throw new Refuse('Este horário não pode mais ser mudado.', 409); return b;
}
/** the photos of the house that can be pointed at: only what is in the portfolio */
export async function fromHouse(photos: string[]): Promise<Ref[]> { if (!photos.length) return []; const all = new Set((await pros()).flatMap(p => p.works.map(w => w.photo))); return photos.filter(p => all.has(p)).map(photo => ({ photo, kind: 'quero' })); }

const refsOf = async (q: Q, id: string) => (await q<{ refs: Ref[] }>('select refs from bookings where id = $1 for update', [id]))[0]?.refs ?? [];
const save = (q: Q, id: string, refs: Ref[]) => q('update bookings set refs = $2 where id = $1', [id, JSON.stringify(refs)]);
export async function addPhoto(booking: string, kind: Ref['kind'], p: { bytes: Buffer; mime: string }): Promise<Ref> {
  return tx(async q => {
    const refs = await refsOf(q, booking); if (refs.length >= REFS) throw new Refuse(`Cabem até ${REFS} fotos.`, 409);
    const id = randomUUID(), ref: Ref = { photo: '/fotos/' + id, kind, own: true }; await insert(q, 'photos', { id, mime: p.mime, bytes: p.bytes, approved: false, booking }); await save(q, booking, [...refs, ref]); return ref;
  });
}
export const removePhoto = (booking: string, id: string) => tx(async q => { const refs = await refsOf(q, booking); await q('delete from photos where id = $1 and booking = $2', [id, booking]); await save(q, booking, refs.filter(r => !(r.own && r.photo === '/fotos/' + id))); });
/** swaps the photos of the house and keeps the ones the client sent */
export const setLook = (booking: string, v: { cut: string; note: string; house: Ref[] }) => tx(async q => { const own = (await refsOf(q, booking)).filter(r => r.own); await q('update bookings set cut = $2, note = $3, refs = $4 where id = $1', [booking, v.cut, v.note, JSON.stringify([...own, ...v.house].slice(0, REFS))]); });
const DROP = `update bookings b set refs = coalesce((select jsonb_agg(r) from jsonb_array_elements(b.refs) r where r->>'own' is distinct from 'true'), '[]') where`;
export const dropPhotos = (booking: string) => tx(async q => { await q('delete from photos where booking = $1', [booking]); await q(`${DROP} b.id = $1`, [booking]); });
export async function photoFor(booking: string, id: string) { return UUID.test(id) ? (await run<{ mime: string; bytes: Uint8Array }>('select p.mime, p.bytes from photos p join bookings b on b.id = p.booking where p.id = $1 and b.id = $2 and b.day >= $3', [id, booking, oldest()]))[0] : undefined; }

let last = 0;
/** nobody needs these photos after a while: they leave the database when the panel or the booking is used */
export async function sweep() {
  if (Date.now() - last < 36e5) return; last = Date.now();
  await tx(async q => { await q(`${DROP} b.day < $1 and exists (select 1 from photos p where p.booking = b.id)`, [oldest()]); await q('delete from photos p using bookings b where p.booking = b.id and b.day < $1', [oldest()]); }).catch(e => { last = 0; console.error(e); });
}
