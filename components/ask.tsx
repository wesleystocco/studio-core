'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import type { Shot } from '@/lib/types';
import { cx, src } from '@/lib/util';
import { useCalm } from './calm';

const PLACE = [{ box: 'left-[1%] top-[3%] w-[46%]', turn: -7, from: [-260, 80] }, { box: 'right-[0%] top-[15%] w-[43%]', turn: 6, from: [260, 40] }, { box: 'left-[9%] top-[53%] w-[43%]', turn: -2, from: [-60, 320] }];
function Taped({ p, s, i, calm }: { p: MotionValue<number>; s: Shot; i: number; calm: boolean }) {
  const { box, turn, from } = PLACE[i], a = 0.16 + i * 0.11, b = a + 0.2, x = useTransform(p, [a, b], [calm ? 0 : from[0], 0]), y = useTransform(p, [a, b], [calm ? 0 : from[1], 0]), rotate = useTransform(p, [a, b], [calm ? turn : turn * 5, turn]), opacity = useTransform(p, [a, a + 0.07], [calm ? 1 : 0, 1]);
  return <motion.figure style={{ x, y, rotate, opacity }} className={cx('absolute bg-[#f4eee0] p-[2.2%] pb-0 text-[#1d140a] shadow-[0_18px_30px_-12px_rgb(0_0_0/.7)]', box)}><span aria-hidden className="absolute -top-3 left-1/2 h-6 w-[38%] -translate-x-1/2 -rotate-3 bg-[#e9d9b2]/85" /><img src={src(s.photo, 480)} alt="" loading="lazy" className="aspect-square w-full object-cover" /><figcaption className="grid min-h-11 place-items-center px-1 py-1.5 text-center text-[clamp(12px,3.3vw,17px)] font-semibold leading-tight">{s.note}</figcaption></motion.figure>;
}
/** Barbers tape the picture of the cut to the mirror. Here the client does it from home. */
export function Ask(p: { list: Shot[] }) { const calm = useCalm(); return <AskView key={String(calm)} {...p} calm={calm} />; }
function AskView({ list, calm }: { list: Shot[]; calm: boolean }) {
  const ref = useRef<HTMLElement>(null), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] }), side = useTransform(p, [0, 0.35], [calm ? 0 : 7, 0]), clip = useTransform(side, v => `inset(0% ${v}% 0% ${v}% round ${44 + v * 6}px)`);
  return (
    <motion.section id="referencia" ref={ref} style={{ clipPath: clip }} className="bg-[#d6b071] text-[#1d140a]">
      <div className="wrap mx-auto grid max-w-[1400px] items-center gap-12 py-16 lg:grid-cols-[7fr_5fr] lg:gap-16 lg:py-28">
        <div>
          <h2 className="sign max-w-[9ch] text-[clamp(44px,13vw,128px)]">Mostre antes de sentar.</h2>
          <p className="mt-6 max-w-[34ch] text-xl font-medium leading-snug lg:text-2xl">Salvou um corte no Instagram? Mande o print e o nome junto com o horário. Quem vai cortar vê antes e já sabe por onde começar.</p>
          <Link href="/agendar" className="mt-8 inline-flex min-h-14 items-center rounded-full bg-[#1d140a] px-7 text-lg font-semibold text-[#f4eee0] transition-transform duration-300 hover:scale-[1.03] active:scale-[.96]">Marcar com referência</Link>
        </div>
        <div aria-hidden className="espelho relative mx-auto aspect-[4/5] w-full max-w-[460px] bg-[linear-gradient(160deg,#3a322a,#1a1613_55%,#2c2620)] shadow-[inset_0_0_0_10px_#1d140a,inset_0_30px_60px_rgb(255_225_170/.16)]">{list.slice(0, 3).map((s, i) => <Taped key={s.photo} p={p} s={s} i={i} calm={calm} />)}</div>
      </div>
    </motion.section>
  );
}
