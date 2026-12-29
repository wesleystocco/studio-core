'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import type { Service, Shot } from '@/lib/types';
import { TOOLS } from '@/lib/tools';
import { cx, length, money } from '@/lib/util';
import { btn } from './btn';
import { Agenda, ICON, Quadros } from './live';
import { Photo } from './motion';

/** What the house does. The mirror shows the result of the service under the finger, and each line carries the tools that were just shown above. */
export function ServiceList({ list, shots, who }: { list: Service[]; shots: Shot[]; who: Record<string, string> }) {
  const [open, setOpen] = useState(''), [over, setOver] = useState('');
  useEffect(() => { const f = (e: Event) => setOpen((e as CustomEvent<string>).detail); addEventListener('servico', f); if (location.hash.startsWith('#servico-')) setOpen(location.hash.slice(9)); return () => removeEventListener('servico', f); }, []);
  const of = (id: string) => shots.filter(x => x.service === id), focus = [over, open, ...list.map(s => s.id)].find(id => id && of(id).length), shot = focus ? of(focus)[0] : shots[0];
  return (
    <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[5fr_7fr] lg:gap-16">
      {shot && <div className="relative hidden lg:sticky lg:top-28 lg:block lg:self-start"><div className="espelho relative mx-auto h-[min(72svh,680px)] max-w-[460px] overflow-hidden bg-raise shadow-[inset_0_0_0_1px_rgb(226_196_142/.3),0_40px_90px_-40px_rgb(214_150_80/.5)]"><AnimatePresence initial={false}><motion.div key={shot.photo} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8, ease: [0.22, 0.8, 0.24, 1] }} className="absolute inset-0"><Photo photo={shot.photo} alt={shot.note} sizes="460px" className="size-full" /></motion.div></AnimatePresence><div aria-hidden className="lampada pointer-events-none absolute inset-x-0 top-0 h-2/5" /><p className="absolute inset-x-0 bottom-0 bg-[linear-gradient(transparent,rgb(18_16_14/.9))] px-7 pb-6 pt-20 text-center"><span className="sign block text-2xl">{shot.note || shot.kind}</span><span className="mt-1 block text-bone/75">por {shot.by}</span></p></div></div>}
      <ul className="grid content-start gap-2">{list.map(s => { const on = open === s.id, mine = of(s.id).slice(0, 3); return (
        <li key={s.id} id={`servico-${s.id}`} onPointerEnter={e => { if (e.pointerType === 'mouse') setOver(s.id); }} onPointerLeave={() => setOver('')} className={cx('scroll-mt-28 rounded-[32px] transition-[background-color,box-shadow] duration-500', on ? 'bg-raise shadow-[inset_0_0_0_1px_rgb(226_196_142/.22)]' : 'hover:bg-raise/70')}>
          <button type="button" aria-expanded={on} aria-controls={`s-${s.id}`} onClick={() => setOpen(on ? '' : s.id)} className="viva grid w-full grid-cols-[1fr_auto] items-center gap-x-4 rounded-[32px] px-5 py-5 text-left lg:px-7">
            <span><span className="sign block text-[27px] lg:text-[36px]">{s.name}</span><span className="mt-2 block text-soft">{s.about}</span></span>
            <span className="flex items-center gap-3 self-start pt-1"><span className="text-xl font-semibold tabular-nums text-[#e2c48e]">{money(s.price)}</span><Plus size={22} aria-hidden className={cx('text-soft transition-transform duration-500 ease-glide', on && 'rotate-[135deg]')} /></span>
            {s.tools.length > 0 && <span className="col-span-2 mt-3 flex gap-4 text-bone/80">{TOOLS.filter(t => s.tools.includes(t.id)).map(t => { const Icon = ICON[t.id]; return <span key={t.id} className="flex items-center gap-1.5 text-sm"><Icon size={22} />{t.name}</span>; })}</span>}
          </button>
          <AnimatePresence initial={false}>{on && <motion.div id={`s-${s.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.55, ease: [0.22, 0.8, 0.24, 1] }} className="overflow-hidden"><div className="px-5 pb-7 lg:px-7">
            {s.detail && <p className="max-w-[56ch] whitespace-pre-line text-lg leading-relaxed">{s.detail}</p>}<p className="mt-3 text-soft">Leva {length(s.minutes)}.{who[s.id] && ` Quem faz: ${who[s.id]}.`}</p>
            {mine.length > 0 && <div className="mt-5 grid grid-cols-3 gap-2 lg:hidden">{mine.map((x, i) => <motion.div key={x.photo} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.07, duration: 0.6 }}><Photo photo={x.photo} alt={x.note || s.name} sizes="32vw" className="aspect-[3/5] rounded-full" /></motion.div>)}</div>}
            <div className="mt-6 flex flex-wrap gap-2.5"><Link href={`/agendar?servico=${s.id}`} className={btn('main', 'viva')}><Agenda />Agendar</Link>{mine.length > 0 && <Link href={`/trabalhos?tipo=${s.id}`} className={btn('line', 'viva')}><Quadros />Ver trabalhos</Link>}</div>
          </div></motion.div>}</AnimatePresence>
        </li>); })}</ul>
    </div>
  );
}
