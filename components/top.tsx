'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useMotionValue, useScroll, type MotionValue } from 'motion/react';
import { BRAND } from '@/lib/brand';
import { cx } from '@/lib/util';
import { btn } from './btn';
import { Emblem } from './emblem';
import { Agenda, Espelho, Lugar, Poste, Quadros, Tesoura } from './live';
import { snap } from './motion';

export const NAV = [
  { id: 'conceito', href: '/#conceito', name: 'Conceito', Icon: Poste }, { id: 'trabalhos', href: '/#trabalhos', name: 'Cortes', Icon: Quadros }, { id: 'servicos', href: '/#servicos', name: 'Serviços', Icon: Tesoura },
  { id: 'equipe', href: '/#equipe', name: 'Equipe', Icon: Espelho }, { id: 'onde', href: '/#onde', name: 'Onde fica', Icon: Lugar },
];
/** which part of the site is on screen */
export function useHere() {
  const path = usePathname(), [here, set] = useState('');
  useEffect(() => {
    if (path !== '/') { set(path.startsWith('/trabalhos') ? 'trabalhos' : path.startsWith('/barbeiro') ? 'equipe' : ''); return; }
    let t = 0; const look = () => { t = 0; let on = ''; for (const id of ['trabalhos', 'conceito', 'ferramentas', 'servicos', 'equipe', 'onde']) { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * 0.45) on = id; } set(on === 'ferramentas' ? 'servicos' : on); }, f = () => { t ||= requestAnimationFrame(look); };
    look(); addEventListener('scroll', f, { passive: true }); return () => { cancelAnimationFrame(t); removeEventListener('scroll', f); };
  }, [path]);
  return here;
}
const mark = 'h-[30px] w-auto', word = 'marca whitespace-nowrap text-[21px] text-[#e2c48e]';
type Box = { x: number; y: number; w: number };
const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The name opens the page big, under the lamp, and goes up to its place in the bar as the page moves. It is one element all the way. */
function Travel({ slot }: { slot: React.RefObject<HTMLSpanElement | null> }) {
  const e = useRef<HTMLSpanElement>(null), n = useRef<HTMLHeadingElement>(null), { scrollY } = useScroll(), one = useMotionValue(1);
  const mv = { ex: useMotionValue(0), ey: useMotionValue(0), es: one, nx: useMotionValue(0), ny: useMotionValue(0), ns: useMotionValue(1) };
  useIso(() => {
    let a: Box[] | null = null, vh = 1;
    const flat = (el: HTMLElement): Box => { const p = el.offsetParent as HTMLElement; return { x: p.offsetLeft + el.offsetLeft + el.offsetWidth / 2, y: p.offsetTop + el.offsetTop + el.offsetHeight / 2, w: el.offsetWidth }; };
    const at = (el: Element): Box => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; };
    const place = () => { if (!a) return; const t = Math.min(1, Math.max(0, scrollY.get() / (vh * 0.62))), k = t * t * (3 - 2 * t), [be, bn, se, sn] = a, go = (b: Box, s: Box, x: MotionValue<number>, y: MotionValue<number>, z: MotionValue<number>) => { x.set((s.x - b.x) * k); y.set((s.y - b.y) * k); z.set(1 + (s.w / b.w - 1) * k); }; go(be, se, mv.ex, mv.ey, mv.es); go(bn, sn, mv.nx, mv.ny, mv.ns); };
    const measure = () => { const s = slot.current; if (!e.current || !n.current || !s) return; vh = innerHeight; a = [flat(e.current), flat(n.current), at(s.children[0]), at(s.children[1])]; place(); };
    measure(); document.fonts.ready.then(measure); const o = new ResizeObserver(measure); o.observe(document.documentElement); if (n.current) o.observe(n.current); const off = scrollY.on('change', place); return () => { o.disconnect(); off(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[41] h-svh">
      <div className="absolute inset-x-0 top-(--nome-alto) flex flex-col items-center">
        <motion.span ref={e} style={{ x: mv.ex, y: mv.ey, scale: mv.es }} className="block w-[clamp(92px,13svh,132px)]"><Emblem className="nasce-emblema block w-full" /></motion.span>
        <motion.h1 ref={n} aria-label={BRAND.name} style={{ x: mv.nx, y: mv.ny, scale: mv.ns }} className="marca mt-4 whitespace-nowrap text-[clamp(34px,11vw,126px)] text-[#e2c48e]"><span aria-hidden>{[...BRAND.name].map((c, i) => <span key={i} className="letra" style={{ '--i': i } as React.CSSProperties}>{c === ' ' ? '\u00a0' : c}</span>)}</span></motion.h1>
      </div>
    </div>
  );
}

export function Top({ over }: { over?: boolean }) {
  const here = useHere(), slot = useRef<HTMLSpanElement>(null), [past, setPast] = useState(!over);
  useEffect(() => { if (!over) return; const f = () => setPast(scrollY > innerHeight * 0.5); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, [over]);
  const item = ({ id, href, name, Icon }: (typeof NAV)[number]) => <Link key={id} href={href} data-on={here === id} className="viva group relative flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 font-medium xl:gap-2 xl:px-4">{here === id && <motion.span layoutId="aqui" transition={snap} className="absolute inset-0 rounded-full bg-[radial-gradient(120%_130%_at_50%_0,rgb(226_196_142/.34),rgb(226_196_142/.1)_70%)] shadow-[inset_0_1px_0_rgb(255_240_210/.35)]" />}<Icon size={20} className="relative" /><span className="relative">{name}</span></Link>;
  return (
    <>
      <header className={cx('pointer-events-none inset-x-0 top-0 z-40 px-3 pt-3', over ? 'fixed' : 'sticky')}>
        <div className={cx('pointer-events-auto relative mx-auto grid min-h-15 max-w-[1180px] grid-cols-[1fr_auto_1fr] items-center rounded-full px-2.5 transition-[background-color,box-shadow,backdrop-filter] duration-700', past ? 'bg-[#1b1713]/78 shadow-[inset_0_0_0_1px_rgb(226_196_142/.16),0_18px_50px_-18px_#000] backdrop-blur-xl max-lg:mx-auto max-lg:w-fit max-lg:px-6' : 'max-lg:w-fit')}>
          <nav aria-label="Principal" className="hidden items-center lg:flex">{NAV.slice(0, 3).map(item)}</nav>
          <Link href="/" aria-label={`${BRAND.name}, início`} tabIndex={past ? undefined : -1} className="viva col-start-2 px-2 py-2"><span ref={slot} className={cx('flex items-center gap-2.5', over && 'opacity-0')}><Emblem className={mark} /><span className={word}>{BRAND.name}</span></span></Link>
          <nav aria-label="Mais" className="hidden items-center justify-end lg:flex">{NAV.slice(3).map(item)}<Link href="/agendar" className={btn('main', 'viva ml-2 !min-h-11 !px-5')}><Agenda size={20} />Agendar</Link></nav>
        </div>
      </header>
      {over && <Travel slot={slot} />}
    </>
  );
}
