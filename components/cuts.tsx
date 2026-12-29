'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Shot } from '@/lib/types';
import { cx, first } from '@/lib/util';
import { btn } from './btn';
import { useCalm } from './calm';
import { Quadros, Tesoura } from './live';
import { glide, Photo } from './motion';

export const wantThis = (s: Shot) => `/agendar?com=${s.who}${s.bookable ? `&servico=${s.service}` : ''}&ref=${encodeURIComponent(s.photo)}`;
/** The cuts of the house pass from hand to hand. The one in the middle says its name, and the name goes with it to the booking. */
export function Cuts({ list, start = 0 }: { list: Shot[]; start?: number }) {
  const track = useRef<HTMLUListElement>(null), [at, set] = useState(start), calm = useCalm(), placed = useRef(false), s = list[at], name = s.note || s.kind;
  useEffect(() => {
    const t = track.current; if (!t) return; let f = 0;
    const look = () => { f = 0; const mid = t.scrollLeft + t.clientWidth / 2; let best = 0, near = Infinity; [...t.children].forEach((c, i) => { const e = c as HTMLElement, d = (e.offsetLeft + e.offsetWidth / 2 - mid) / e.offsetWidth, k = Math.max(-1.6, Math.min(1.6, d)); if (Math.abs(d) < near) { near = Math.abs(d); best = i; } if (!calm) (e.firstElementChild as HTMLElement).style.transform = `rotate(${k * 4}deg) translateY(${Math.abs(k) * 26}px) scale(${1 - Math.abs(k) * 0.09})`; }); set(best); };
    const go = () => { f ||= requestAnimationFrame(look); }; if (!placed.current) { placed.current = true; const e = t.children[start] as HTMLElement; t.scrollTo({ left: e.offsetLeft + e.offsetWidth / 2 - t.clientWidth / 2, behavior: 'instant' }); } look(); t.addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); return () => { cancelAnimationFrame(f); t.removeEventListener('scroll', go); removeEventListener('resize', go); };
  }, [calm, start]);
  const to = (i: number) => { const t = track.current, e = t?.children[(i + list.length) % list.length] as HTMLElement | undefined; if (t && e) t.scrollTo({ left: e.offsetLeft + e.offsetWidth / 2 - t.clientWidth / 2, behavior: calm ? 'instant' : 'smooth' }); };
  return (
    <div role="group" aria-roledescription="carrossel" aria-label="Cortes feitos aqui">
      <ul ref={track} tabIndex={0} aria-label="Deslize para ver os cortes" onKeyDown={e => { if (e.key === 'ArrowRight') { e.preventDefault(); to(at + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); to(at - 1); } }}
        className="no-bar relative flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-[calc(50%-min(34vw,170px))] pb-12 pt-3 lg:gap-7">
        {list.map((c, i) => <li key={c.who + c.photo} className="w-[min(68vw,340px)] shrink-0 snap-center"><div className="origin-bottom will-change-transform"><button type="button" tabIndex={-1} aria-label={`${c.note || c.kind}, por ${first(c.by)}`} onClick={() => to(i)} className="block w-full"><Photo photo={c.photo} sizes="(min-width: 500px) 340px, 68vw" className={cx('aspect-[4/5] max-h-[54svh] lg:max-h-[48svh] w-full rounded-[36px] transition-[filter] duration-500', i !== at && 'brightness-[.45]')} /></button></div></li>)}
      </ul>
      <div className="wrap mx-auto -mt-4 grid max-w-[1400px] gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div className="min-h-[2.9em] text-[clamp(40px,12vw,76px)] lg:min-h-[1.7em]"><AnimatePresence mode="popLayout" initial={false}>
          <motion.p key={name + at} aria-live="polite" initial={{ opacity: 0, y: calm ? 0 : '0.35em' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: calm ? 0 : '-0.35em' }} transition={{ ...glide, opacity: { duration: 0.25 } }} className="sign text-balance">{name}<span className="mt-3 block text-lg font-medium tracking-normal text-soft [font-stretch:100%] lg:text-xl">{s.note ? `${s.kind}, por ` : 'Por '}{first(s.by)}</span></motion.p></AnimatePresence></div>
        <div className="flex flex-wrap items-center gap-2.5"><Link href={wantThis(s)} className={btn('main', 'viva max-lg:flex-1')}><Tesoura />Quero esse</Link><span className="hidden gap-2 lg:flex"><button type="button" aria-label="Corte anterior" onClick={() => to(at - 1)} className={btn('line', '!px-4')}><ChevronLeft /></button><button type="button" aria-label="Próximo corte" onClick={() => to(at + 1)} className={btn('line', '!px-4')}><ChevronRight /></button></span><Link href="/trabalhos" className={btn('line', 'viva')}><Quadros />Ver todos</Link></div>
      </div>
    </div>
  );
}
