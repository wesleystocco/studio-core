'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Shot } from '@/lib/types';
import { cx, first, src } from '@/lib/util';
import { btn } from './btn';
import { wantThis } from './cuts';
import { Photo } from './motion';

const label = (s: Shot) => [s.note || s.kind, `por ${first(s.by)}`].filter(Boolean).join(', ');
/** one picture at a time, with who did it and the way to ask for the same */
function Viewer({ list, at, go }: { list: Shot[]; at: number; go: (i: number | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null), s = list[at], step = (n: number) => go((at + n + list.length) % list.length);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); const html = document.documentElement; html.style.overflow = 'hidden'; return () => { html.style.overflow = ''; }; }, []);
  return (
    <motion.dialog ref={ref} data-lenis-prevent aria-label="Trabalho" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onCancel={e => { e.preventDefault(); go(null); }} onKeyDown={e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}
      className="fixed inset-0 z-50 m-0 grid size-full max-h-none max-w-none grid-rows-[1fr_auto] bg-ground text-bone lg:grid-cols-[1fr_380px] lg:grid-rows-1">
      <div className="relative min-h-0 overflow-hidden bg-black">
        <AnimatePresence initial={false} mode="popLayout"><motion.img key={s.photo} src={src(s.photo, 1600)} alt={label(s)} drag={list.length > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5} onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 70) step(i.offset.x < 0 ? 1 : -1); }} initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.22, 0.8, 0.24, 1] }} className="absolute inset-0 size-full touch-pan-y object-contain" /></AnimatePresence>
        <button type="button" autoFocus aria-label="Fechar" onClick={() => go(null)} className="absolute right-3 top-3 grid size-12 place-items-center rounded-full bg-ground/80"><X size={24} /></button>
      </div>
      <div className="flex flex-col p-6 pb-[max(24px,env(safe-area-inset-bottom))] lg:justify-end lg:p-9">
        <p className="sign text-[28px]">{s.note || s.kind || 'Trabalho da casa'}</p><p className="mt-2 text-lg text-soft">{s.kind && s.note ? `${s.kind}. ` : ''}Feito por <Link href={`/barbeiro/${s.who}`} className="text-bone underline underline-offset-4">{s.by}</Link></p>
        <div className="mt-5 flex items-center gap-2"><Link href={wantThis(s)} className={btn('main', 'flex-1')}>Quero um assim</Link>{list.length > 1 && <><button type="button" aria-label="Anterior" onClick={() => step(-1)} className="grid size-13 place-items-center rounded-[18px] bg-lift"><ChevronLeft /></button><button type="button" aria-label="Próximo" onClick={() => step(1)} className="grid size-13 place-items-center rounded-[18px] bg-lift"><ChevronRight /></button></>}</div>
      </div>
    </motion.dialog>
  );
}
function Tile({ s, onClick, className, sizes, center }: { s: Shot; onClick: () => void; className?: string; sizes: string; center?: boolean }) {
  return <button type="button" onClick={onClick} aria-label={`Ver ${label(s)}`} className={cx('group relative block w-full overflow-hidden text-left after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(255_240_210/.14)]', className)}>
    <Photo photo={s.photo} sizes={sizes} className="size-full transition-transform duration-[1.2s] ease-glide group-hover:scale-[1.04]" />
    <span className={cx('absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(0_0_0/.72))] px-4 pt-14 leading-snug max-lg:text-sm', center ? 'pb-[12%] text-center' : 'pb-5')}><span className={cx('block font-semibold', center && 'mx-auto max-w-[14ch]')}>{s.note || s.kind}</span><span className="block text-bone/75">{first(s.by)}</span></span>
  </button>;
}
/** the work of one person, right under their name */
export function Shelf({ list }: { list: Shot[] }) {
  const [at, go] = useState<number | null>(null), [all, setAll] = useState(false), shown = all ? list : list.slice(0, 6);
  return <><div className="grid grid-cols-3 gap-2 lg:gap-3">{shown.map((s, i) => <button key={s.photo} type="button" onClick={() => go(i)} aria-label={`Ver ${label(s)}`} className="group block overflow-hidden rounded-[24px]"><Photo photo={s.photo} sizes="(min-width: 1024px) 20vw, 32vw" className="aspect-[4/5] w-full transition-transform duration-[1.2s] ease-glide group-hover:scale-[1.04]" /></button>)}</div>
    {!all && list.length > 6 && <button type="button" onClick={() => setAll(true)} className={btn('line', 'mt-4 w-full')}>Ver os {list.length} trabalhos</button>}<AnimatePresence>{at !== null && <Viewer list={list} at={at} go={go} />}</AnimatePresence></>;
}
/** everything, by type of work */
export function Gallery({ list, start = '' }: { list: Shot[]; start?: string }) {
  const kinds = [...new Map(list.filter(s => s.kind).map(s => [s.service, s.kind])).entries()], [kind, setKind] = useState(kinds.some(k => k[0] === start) ? start : ''), [at, go] = useState<number | null>(null), shown = kind ? list.filter(s => s.service === kind) : list;
  const pick = (k: string) => { setKind(k); history.replaceState(null, '', k ? `?tipo=${k}` : location.pathname); };
  return (
    <>
      {kinds.length > 1 && <div role="group" aria-label="Tipo de trabalho" className="no-bar -mx-[clamp(20px,5vw,72px)] flex gap-2 overflow-x-auto px-[clamp(20px,5vw,72px)]">{[['', 'Tudo'] as const, ...kinds].map(([k, name]) => <button key={k} type="button" aria-pressed={k === kind} onClick={() => pick(k)} className={cx('min-h-11 shrink-0 rounded-full px-5 font-medium transition-colors duration-300', k === kind ? 'bg-bone text-ground' : 'bg-lift hover:bg-line')}>{name}</button>)}</div>}
      <motion.div key={kind} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="mt-7 columns-2 gap-3 lg:columns-3 lg:gap-5">{shown.map((s, i) => <Tile key={s.who + s.photo} s={s} onClick={() => go(i)} center={i % 7 === 2} className={cx('mb-3 break-inside-avoid lg:mb-5', ['aspect-[3/4] rounded-[40px]', 'aspect-[3/4.6] espelho', 'aspect-square rounded-full', 'aspect-[4/5] rounded-[40px]', 'aspect-[2/3] rounded-[40px]', 'aspect-square rounded-[40px]', 'aspect-[3/4.6] espelho'][i % 7])} sizes="(min-width: 1024px) 33vw, 50vw" />)}</motion.div>
      <AnimatePresence>{at !== null && <Viewer list={shown} at={at} go={go} />}</AnimatePresence>
    </>
  );
}
