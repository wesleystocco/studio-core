'use client';
import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Camera, Check, ImagePlus, X } from 'lucide-react';
import { ideas } from '@/lib/cuts';
import { REFS, type Ref, type Shot } from '@/lib/types';
import { cx, first, plural, shrink, src } from '@/lib/util';
import { glide } from './motion';
import { Field, toast } from './ui';

/** one photo of the reference: from the house, already sent, or still only in this phone (blob) */
export type Item = { photo: string; view: string; kind: Ref['kind']; own: boolean; blob?: Blob };
export type Look = { cut: string; note: string; items: Item[] };
export const KIND = { quero: 'Quero assim', hoje: 'Meu cabelo hoje' } as const;
export const fromShot = (photo: string): Item => ({ photo, view: src(photo, 480), kind: 'quero', own: false });
export const emptyLook = (l: Look) => !l.cut.trim() && !l.note.trim() && !l.items.length;
export const house = (l: Look) => l.items.filter(i => !i.own).map(i => i.photo);

/** sends what is still only in the phone; answers how many did not arrive */
export async function sendPhotos(token: string, items: Item[]) {
  const sent = await Promise.all(items.filter(i => i.blob).map(i => fetch(`/horario/${token}/fotos?tipo=${i.kind}`, { method: 'POST', body: i.blob }).then(r => r.ok, () => false)));
  return sent.filter(ok => !ok).length;
}

const spot = 'flex min-h-28 flex-col items-start justify-between gap-3 rounded-[24px] p-4 text-left font-semibold leading-tight transition-[background-color,transform] duration-300 active:scale-[.98]';
/** name of the cut, photos and a detail: everything optional, so nobody gets stuck here */
export function LookForm({ value: v, onChange, services, shots }: { value: Look; onChange: (f: (o: Look) => Look) => void; services: string[]; shots: Shot[] }) {
  const file = useRef<HTMLInputElement>(null), kind = useRef<Ref['kind']>('quero'), [busy, setBusy] = useState(false), names = ideas(services), hint = names.find(n => n.name === v.cut)?.hint, full = v.items.length >= REFS;
  const ask = (k: Ref['kind']) => { kind.current = k; file.current?.click(); };
  const add = async (list: FileList | null) => {
    const files = [...(list ?? [])], room = REFS - v.items.length; if (!files.length) return; if (files.length > room) toast(`Cabem até ${REFS} fotos.`); setBusy(true);
    for (const f of files.slice(0, room)) { const blob = await shrink(f, 1280).catch(() => null); if (!blob) { toast('Não consegui abrir essa foto. Tente um print dela.'); continue; } const view = URL.createObjectURL(blob), item: Item = { photo: view, view, kind: kind.current, own: true, blob }; onChange(o => ({ ...o, items: [...o.items, item].slice(0, REFS) })); }
    setBusy(false);
  };
  const drop = (i: Item) => { if (i.blob) URL.revokeObjectURL(i.view); onChange(o => ({ ...o, items: o.items.filter(x => x.photo !== i.photo) })); };
  const point = (s: Shot) => { const on = v.items.some(i => i.photo === s.photo); if (!on && full) return toast(`Cabem até ${REFS} fotos.`); onChange(o => ({ ...o, cut: on ? (o.cut === s.note ? '' : o.cut) : o.cut || s.note, items: on ? o.items.filter(i => i.photo !== s.photo) : [...o.items, fromShot(s.photo)] })); };
  return (
    <div className="grid gap-9">
      <section>
        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" disabled={full || busy} onClick={() => ask('quero')} className={cx(spot, 'bg-[#d6b071] text-[#1d140a] hover:bg-[#e2c088]')}><ImagePlus size={28} aria-hidden />{busy ? 'Abrindo a foto' : 'Foto do corte que você quer'}</button>
          <button type="button" disabled={full || busy} onClick={() => ask('hoje')} className={cx(spot, 'bg-lift hover:bg-line')}><Camera size={28} aria-hidden />Foto do seu cabelo hoje</button>
        </div>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
        <ul className="mt-2.5 grid grid-cols-4 gap-2 empty:hidden"><AnimatePresence mode="popLayout">{v.items.map((i, n) => <motion.li layout key={i.photo} initial={{ opacity: 0, scale: 0.8, rotate: n % 2 ? 5 : -5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.8 }} transition={glide} className="relative"><img src={i.view} alt={KIND[i.kind]} className="aspect-[3/4] w-full rounded-[18px] object-cover" /><span className="mt-1.5 block text-xs leading-tight text-soft">{KIND[i.kind]}</span><button type="button" aria-label={`Tirar foto ${n + 1}`} onClick={() => drop(i)} className="absolute -right-1.5 -top-1.5 grid size-11 place-items-center"><span className="grid size-7 place-items-center rounded-full bg-bone text-ground"><X size={16} strokeWidth={2.6} /></span></button></motion.li>)}</AnimatePresence></ul>
        <p className="mt-3 text-sm text-soft">{full ? `Você já escolheu ${REFS} fotos, o máximo.` : `Até ${plural(REFS, 'foto', 'fotos')}. Print do Instagram serve.`} Só quem vai cortar e o dono veem.</p>
      </section>

      <section>
        <Field label="Nome do corte"><input className="field" value={v.cut} maxLength={60} placeholder={names[0] ? `Ex.: ${names[0].name.toLowerCase()}` : 'Se souber, escreva aqui'} onChange={e => onChange(o => ({ ...o, cut: e.target.value }))} /></Field>
        {names.length > 0 && <div role="group" aria-label="Nomes mais pedidos" className="no-bar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">{names.map(n => { const on = n.name === v.cut; return <button key={n.name} type="button" aria-pressed={on} onClick={() => onChange(o => ({ ...o, cut: on ? '' : n.name }))} className={cx('min-h-11 shrink-0 rounded-full px-4 font-medium transition-colors duration-300', on ? 'bg-bone text-ground' : 'bg-raise shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-lift')}>{n.name}</button>; })}</div>}
        <p aria-live="polite" className="mt-3 text-soft">{hint ?? (names.length ? 'Não sabe o nome? Toque em um para ver o que é.' : '')}</p>
      </section>

      {shots.length > 0 && <section><p className="font-medium">Ou aponte um feito aqui</p>
        <ul className="no-bar -mx-5 mt-3 flex snap-x scroll-px-5 gap-2.5 overflow-x-auto px-5">{shots.map(s => { const on = v.items.some(i => i.photo === s.photo); return <li key={s.photo} className="w-32 shrink-0 snap-start"><button type="button" aria-pressed={on} onClick={() => point(s)} className="block w-full text-left"><span className="relative block"><img src={src(s.photo, 320)} alt="" loading="lazy" className={cx('aspect-[3/4] w-full rounded-[20px] object-cover transition-[box-shadow,opacity] duration-300', on && 'shadow-[0_0_0_3px_#d6b071]')} />{on && <span className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-[#d6b071] text-[#1d140a]"><Check size={17} strokeWidth={3} /></span>}</span><span className="mt-2 block text-sm font-medium leading-tight">{s.note || s.kind}</span><span className="block text-sm text-soft">{first(s.by)}</span></button></li>; })}</ul>
      </section>}

      <Field label="Algum detalhe?"><textarea className="field min-h-24" value={v.note} maxLength={240} placeholder="Ex.: não tirar muito em cima, máquina 2 do lado" onChange={e => onChange(o => ({ ...o, note: e.target.value }))} /></Field>
    </div>
  );
}

/** the references as who will cut sees them; a touch opens the photo whole */
export function Refs({ list, path = p => src(p, 1200), className }: { list: Ref[]; path?: (photo: string, own: boolean) => string; className?: string }) {
  const [at, open] = useState<Ref | null>(null); if (!list.length) return null;
  return <>
    <ul className={cx('grid grid-cols-2 gap-2', className)}>{list.map((r, i) => <li key={r.photo} className={cx(list.length % 2 === 1 && i === 0 && 'col-span-2')}><button type="button" onClick={() => open(r)} aria-label={`Ampliar: ${KIND[r.kind]}`} className="relative block w-full overflow-hidden rounded-[24px]"><img src={path(r.photo, !!r.own)} alt={KIND[r.kind]} className={cx('w-full object-cover', list.length % 2 === 1 && i === 0 ? 'aspect-[4/3.6]' : 'aspect-[3/4]')} /><span className="absolute bottom-2 left-2 rounded-full bg-ground/85 px-3 py-1 text-sm font-medium">{KIND[r.kind]}</span></button></li>)}</ul>
    <AnimatePresence>{at && <motion.dialog ref={d => { if (d && !d.open) d.showModal(); }} aria-label={KIND[at.kind]} onCancel={e => { e.preventDefault(); e.stopPropagation(); open(null); }} onClick={e => { e.stopPropagation(); open(null); }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 m-0 size-full max-h-none max-w-none bg-black/95 text-bone"><motion.img initial={{ scale: 0.94 }} animate={{ scale: 1 }} transition={glide} src={path(at.photo, !!at.own)} alt={KIND[at.kind]} className="size-full object-contain" /><button type="button" autoFocus aria-label="Fechar" className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-ground/85"><X size={24} /></button></motion.dialog>}</AnimatePresence>
  </>;
}
