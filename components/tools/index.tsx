'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import type { Service } from '@/lib/types';
import { TOOLS } from '@/lib/tools';
import { cx } from '@/lib/util';
import { btn } from '../btn';
import { useCalm } from '../calm';
import { Agenda, ICON } from '../live';
import { snap } from '../motion';

/** the scroll goes from 0 to END; each tool has its own stretch, and the last one shows the whole kit */
const END = 4.8, SPAN = [[-0.2, 0.06, 0.88, 1.04], [1.1, 1.26, 1.86, 2], [2.1, 2.28, 2.84, 3], [3.1, 3.26, 3.86, 4.02], [4.3, 4.5, 9, 10]];
/** opens the service in the list right below */
export const openService = (id: string) => dispatchEvent(new CustomEvent('servico', { detail: id }));
const Uses = ({ list, className }: { list: Service[]; className?: string }) => <div className={cx('flex flex-wrap gap-2', className)}>{list.map(s => <a key={s.id} href={`#servico-${s.id}`} onClick={() => openService(s.id)} className="inline-flex min-h-11 items-center rounded-full bg-brass/14 px-4 font-medium shadow-[inset_0_0_0_1px_rgb(226_196_142/.3)] transition-colors duration-300 hover:bg-[#d6b071] hover:text-[#1d140a]">{s.name}</a>)}</div>;

function Act({ p, i, className, children, words = true }: { p: MotionValue<number>; i: number; className?: string; children: React.ReactNode; words?: boolean }) {
  const opacity = useTransform(p, SPAN[i], [0, 1, 1, 0]), y = useTransform(p, SPAN[i], [46, 0, 0, -46]), visibility = useTransform(opacity, v => (v > 0.03 ? 'visible' : 'hidden') as 'visible' | 'hidden');
  return <motion.div data-act={words ? i : undefined} style={{ opacity, y, visibility }} className={cx('absolute', className)}>{children}</motion.div>;
}
export function Tools({ services }: { services: Service[] }) {
  const ref = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), names = useRef<(HTMLAnchorElement | null)[]>([]), calm = useCalm(), [flat, setFlat] = useState(false), [ready, setReady] = useState(false), [act, setAct] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] }), p = useTransform(scrollYProgress, [0, 1], [0, END]), glow = useTransform(p, [0, 1, 2, 3, 4, END], ['72%', '66%', '72%', '66%', '58%', '50%']), light = useTransform(glow, x => `radial-gradient(46% 52% at ${x} 46%, rgb(190 132 66 / .3), rgb(120 74 36 / .12) 55%, transparent 80%)`), hint = useTransform(p, [0, 0.16], [1, 0]);
  const uses = (id: string) => services.filter(s => s.tools.includes(id as never)), plain = calm || flat;
  useEffect(() => {
    const box = ref.current, el = canvas.current; if (plain || !box || !el) return;
    try { if (!document.createElement('canvas').getContext('webgl2')) { setFlat(true); return; } } catch { setFlat(true); return; }
    let stage: Awaited<ReturnType<typeof load>> | undefined, frame = 0, gone = false, on = false, shown = p.get(), tx = 0, ty = 0, gx = 0, gy = 0;
    async function load() { const { mount } = await import('./stage'), font = getComputedStyle(document.documentElement).getPropertyValue('--font-besley'); await document.fonts.load(`600 74px ${font}`, 'STUDIO CORE').catch(() => {}); return mount(el!, font); }
    const fit = () => stage?.size(el.clientWidth, el.clientHeight, Math.min(devicePixelRatio, 2), [...box.querySelectorAll<HTMLElement>('[data-act]')].map(a => a.offsetTop));
    const loop = (ms: number) => { frame = requestAnimationFrame(loop); if (!stage) return; shown += (p.get() - shown) * 0.16; tx += (gx - tx) * 0.06; ty += (gy - ty) * 0.06; const spots = stage.draw(shown, ms / 1000, tx, ty); names.current.forEach((n, i) => { if (n && spots) n.style.transform = `translate(${spots[i][0]}px, ${spots[i][1]}px) translateX(-50%)`; }); setAct(Math.min(4, Math.max(0, Math.round(p.get() - 0.5)))); };
    const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); load().then(s => { if (gone) return s.dispose(); stage = s; fit(); setReady(true); }).catch(() => setFlat(true)); }, { rootMargin: '150% 0px' }); near.observe(box);
    const seen = new IntersectionObserver(([e]) => { if (e.isIntersecting === on) return; on = e.isIntersecting; cancelAnimationFrame(frame); if (on) frame = requestAnimationFrame(loop); }); seen.observe(box);
    const size = new ResizeObserver(fit); size.observe(el); const move = (e: PointerEvent) => { gx = (e.clientX / innerWidth) * 2 - 1; gy = (e.clientY / innerHeight) * 2 - 1; }; addEventListener('pointermove', move, { passive: true });
    const lost = (e: Event) => { e.preventDefault(); setFlat(true); }; el.addEventListener('webglcontextlost', lost);
    return () => { gone = true; cancelAnimationFrame(frame); near.disconnect(); seen.disconnect(); size.disconnect(); removeEventListener('pointermove', move); el.removeEventListener('webglcontextlost', lost); stage?.dispose(); };
  }, [plain, p]);
  const go = (i: number) => { const b = ref.current!; scrollTo({ top: b.getBoundingClientRect().top + scrollY + (b.offsetHeight - innerHeight) * ([0.7, 1.55, 2.6, 3.6][i] / END), behavior: 'smooth' }); };
  if (plain) return <section id="ferramentas" className="wrap mx-auto max-w-[1400px] py-[14svh]"><h2 className="sign text-center text-[clamp(38px,10vw,84px)]">Na mão de quem sabe</h2><ul className="mt-12 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">{TOOLS.map(t => <li key={t.id}><img src={`/ferramentas/${t.id}.webp`} alt="" loading="lazy" className="mx-auto h-72 object-contain" /><h3 className="sign mt-5 text-3xl">{t.name}</h3><p className="mt-2 text-lg text-soft">{t.line}</p><Uses list={uses(t.id)} className="mt-4" /></li>)}</ul></section>;
  return (
    <section id="ferramentas" ref={ref} className="relative -mt-[16svh] h-[620svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div aria-hidden style={{ backgroundImage: light }} className="absolute inset-0 [mask-image:linear-gradient(transparent,#000_16%,#000_84%,transparent)]" />
        <canvas ref={canvas} aria-hidden className={cx('absolute inset-0 size-full transition-opacity duration-1000', ready ? 'opacity-100' : 'opacity-0')} />
        <h2 className="sr-only">Na mão de quem sabe: as ferramentas da casa</h2>
        {TOOLS.map((t, i) => <Act key={t.id} p={p} i={i} className="wrap inset-x-0 bottom-[152px] max-lg:text-center lg:inset-y-0 lg:right-auto lg:flex lg:w-[48%] lg:flex-col lg:justify-center">
          <h3 className="sign text-[clamp(38px,12.5vw,132px)] [@media(max-height:700px)_and_(max-width:1023px)]:text-[36px]">{t.name}</h3><p className="mx-auto mt-3 max-w-[36ch] leading-relaxed [@media(max-height:700px)_and_(max-width:1023px)]:mt-2 [@media(max-height:700px)_and_(max-width:1023px)]:text-[15px]/[1.45] text-bone/85 lg:mt-4 lg:mx-0 lg:text-[22px]">{t.line}</p><Uses list={uses(t.id)} className="mt-4 max-lg:justify-center max-lg:gap-1.5 max-lg:[&_a]:px-3 max-lg:[&_a]:text-sm lg:mt-6" />
        </Act>)}
        <Act p={p} i={4} className="wrap inset-x-0 bottom-[150px] text-center lg:bottom-[4svh] lg:top-[15svh] lg:flex lg:flex-col lg:items-center lg:justify-between"><p className="sign mx-auto text-[clamp(24px,7.2vw,76px)] whitespace-nowrap">Na mão de quem sabe.</p><Link href="/agendar" className={btn('main', 'viva mt-5')}><Agenda />Escolher meu horário</Link></Act>
        <Act p={p} i={4} words={false} className="inset-0 pointer-events-none">{TOOLS.map((t, i) => { const first = uses(t.id)[0]; return <a key={t.id} ref={e => { names.current[i] = e; }} href={first ? `#servico-${first.id}` : '#servicos'} onClick={() => first && openService(first.id)} className="pointer-events-auto absolute left-0 top-0 rounded-full px-4 py-2 text-lg font-medium transition-colors duration-300 hover:text-brass">{t.name}</a>; })}</Act>
        <motion.p aria-hidden style={{ opacity: hint }} className="absolute inset-x-0 top-24 text-center text-soft lg:bottom-10 lg:top-auto">Desça devagar: a navalha abre com você</motion.p>
        <div role="group" aria-label="Ferramentas" className="absolute bottom-[88px] left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-[#1b1713]/75 p-1 lg:bottom-auto lg:left-auto lg:top-1/2 lg:-translate-y-1/2 lg:translate-x-0 lg:flex-col shadow-[inset_0_0_0_1px_rgb(226_196_142/.16)] backdrop-blur-md lg:right-8 lg:p-1.5">{TOOLS.map((t, i) => { const Icon = ICON[t.id], now = act === i; return <button key={t.id} type="button" aria-label={t.name} aria-pressed={now} data-on={now} onClick={() => go(i)} className="viva relative grid size-11 place-items-center rounded-full text-soft lg:size-13">{now && <motion.span layoutId="ferramenta" transition={snap} className="absolute inset-0 rounded-full bg-brass/25" />}<Icon className="relative" /></button>; })}</div>
      </div>
    </section>
  );
}
