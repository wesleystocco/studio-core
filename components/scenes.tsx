'use client';
import { useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { Pointer } from 'lucide-react';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { useCalm } from './calm';
import { cx } from '@/lib/util';

const TALL = [480, 800, 1100], WIDE = [1200, 1800, 2400];
/** A photograph that fills its box. Phones and computers get different crops around the point that matters (x, y from 0 to 1). */
export function Scene({ photo, x = 0.5, y = 0.5, eager, className }: { photo: string; x?: number; y?: number; eager?: boolean; className?: string }) {
  const at = { objectPosition: `${x * 100}% ${y * 100}%` }, box = cx('absolute inset-0 size-full object-cover', className), load = eager ? { loading: 'eager', fetchPriority: 'high' } as const : { loading: 'lazy' } as const;
  if (photo.startsWith('/')) return <img src={photo} alt="" className={box} style={at} {...load} />;
  const cut = (w: number, h: number) => `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&q=70&w=${w}&h=${Math.round(h)} ${w}w`;
  return <picture><source media="(min-aspect-ratio: 95/100)" srcSet={WIDE.map(w => cut(w, w * 0.6)).join(', ')} sizes="100vw" /><img src={cut(800, 1700).split(' ')[0]} srcSet={TALL.map(w => cut(w, w * 2.1)).join(', ')} sizes="100vw" alt="" decoding="async" className={box} style={at} {...load} /></picture>;
}

/** A watermark over the chair that shows how to go on: a finger that pushes the page on touch screens, a wheel that turns on computers. It leaves at the first move. */
function Pull({ to, p }: { to: string; p: MotionValue<number> }) {
  const opacity = useTransform(p, [0, 0.07], [1, 0]);
  return (
    <motion.div style={{ opacity }} className="puxe-vao grid min-h-0 flex-1 place-items-center">
      <Link href={to} className="puxe nasce grid justify-items-center gap-2 rounded-3xl px-6 text-center" style={{ '--i': 9 } as React.CSSProperties}>
        <span aria-hidden className="puxe-gesto relative w-16">
          <span className="puxe-rastro absolute bottom-1 left-1/2 top-11 hidden w-1.5 -translate-x-1/2 rounded-full pointer-coarse:block" /><Pointer strokeWidth={1.3} className="puxe-dedo absolute bottom-0 left-1/2 hidden size-11 pointer-coarse:block" />
          <span className="absolute left-1/2 top-1/2 block h-13 w-8 -translate-1/2 rounded-full border-2 border-current pointer-coarse:hidden"><span className="puxe-roda absolute left-1/2 top-2 h-2.5 w-1 rounded-full bg-current" /></span>
        </span>
        <span className="sign whitespace-nowrap text-[22px] lg:text-[28px]"><span className="hidden pointer-coarse:inline">Arrasta pra cima</span><span className="pointer-coarse:hidden">Role para baixo</span></span><span className="sr-only">para continuar</span>
      </Link>
    </motion.div>
  );
}

/** Arrival: the shop fills the screen. Scrolling walks up to the chair, and there someone is already being looked after. */
export function Arrival(p: ArrivalProps) { const calm = useCalm(); return <ArrivalView key={String(calm)} {...p} calm={calm} />; }
type ArrivalProps = { cover: string; people: string; open: boolean; title: ReactNode; invite: ReactNode; to: string };
function ArrivalView({ cover, people, open, title, invite, to, calm }: ArrivalProps & { calm: boolean }) {
  const ref = useRef<HTMLElement>(null), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const near = useTransform(p, [0, 0.62], [1, calm ? 1 : 1.75]), first = useTransform(p, [0, 0.24], [1, 0]), lift = useTransform(p, [0, 0.24], [0, calm ? 0 : -40]);
  const second = useTransform(p, [0.4, 0.62], [0, 1]), settle = useTransform(p, [0.4, 1], [calm ? 1 : 1.14, 1]), words = useTransform(p, [0.62, 0.76], [0, 1]), rise = useTransform(p, [0.62, 0.78], [calm ? 0 : 28, 0]);
  const seen = useTransform(words, v => (v > 0.05 ? 'visible' : 'hidden')), gone = useTransform(first, v => (v > 0.05 ? 'visible' : 'hidden'));
  return (
    <section ref={ref} className="relative h-[280svh]">
      <div className="sticky top-0 h-svh overflow-hidden bg-ground">
        <motion.div aria-hidden style={{ scale: near, transformOrigin: '50% 74%' }} className="absolute inset-0"><div className="luzes absolute inset-0"><Scene photo={cover} eager className={open ? '' : 'brightness-[.45]'} /></div></motion.div>
        <motion.div aria-hidden style={{ opacity: first }} className="absolute inset-0 bg-[radial-gradient(70%_34%_at_50%_42%,rgb(18_16_14/.86),transparent),linear-gradient(to_bottom,rgb(18_16_14/.5),transparent_22%,transparent_50%,rgb(18_16_14/.95)_90%)] lg:bg-[radial-gradient(58%_42%_at_50%_44%,rgb(18_16_14/.88),transparent),linear-gradient(to_bottom,rgb(18_16_14/.6),transparent_24%,transparent_55%,rgb(18_16_14/.95)_94%)]" />
        <motion.div aria-hidden style={{ opacity: second }} className="absolute inset-0 overflow-hidden"><motion.div style={{ scale: settle }} className="absolute inset-0"><Scene photo={people} /></motion.div><div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(18_16_14/.3),transparent_30%,rgb(18_16_14/.92)_86%)]" /></motion.div>
        <motion.div style={{ opacity: first, visibility: gone }} className="absolute inset-0 flex flex-col"><Pull to={to} p={p} /><motion.div style={{ y: lift }} className="wrap pb-[142px] lg:pb-14">{title}</motion.div></motion.div>
        <motion.div style={{ opacity: words, y: rise, visibility: seen }} className="wrap absolute inset-x-0 bottom-0 pb-32 lg:pb-14">{invite}</motion.div>
      </div>
    </section>
  );
}

/** The picture starts as a framed photo and opens until it takes the whole screen. */
export function Reveal(p: RevealProps) { const calm = useCalm(); return <RevealView key={String(calm)} {...p} calm={calm} />; }
type RevealProps = { photo: string; x?: number; y?: number; children: ReactNode };
function RevealView({ photo, x, y, children , calm }: RevealProps & { calm: boolean }) {
  const ref = useRef<HTMLElement>(null), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end end'] });
  const clip = useTransform(p, [0.3, 0.72], calm ? ['inset(0% 0% 0% 0% round 0px)', 'inset(0% 0% 0% 0% round 0px)'] : ['inset(14% 22% 14% 22% round 600px)', 'inset(0% 0% 0% 0% round 0px)']), scale = useTransform(p, [0.2, 1], [calm ? 1 : 1.22, 1]), words = useTransform(p, [0.7, 0.86], [0, 1]);
  return (
    <section ref={ref} className="relative h-[200svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <motion.div style={{ clipPath: clip }} className="absolute inset-0 overflow-hidden"><motion.div aria-hidden style={{ scale }} className="absolute inset-0"><Scene photo={photo} x={x} y={y} /></motion.div><div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_45%,rgb(18_16_14)_98%)]" /></motion.div>
        <motion.div style={{ opacity: words }} className="wrap absolute inset-x-0 bottom-0 pb-32 lg:pb-14">{children}</motion.div>
      </div>
    </section>
  );
}

function Word({ p, from, to, children }: { p: MotionValue<number>; from: number; to: number; children: string }) { const opacity = useTransform(p, [from, to], [0.18, 1]); return <motion.span style={{ opacity }}>{children} </motion.span>; }
/** the text of the brand lights up at the pace of who reads */
export function Spoken({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 0.88', 'end 0.5'] }), words = text.split(/\s+/).filter(Boolean), n = words.length;
  return <p ref={ref} className={className}><span className="sr-only">{text}</span><span aria-hidden>{words.map((w, i) => <Word key={i} p={p} from={i / (n + 6)} to={(i + 6) / (n + 6)}>{w}</Word>)}</span></p>;
}
/** pictures of the place that pass by as the page goes down */
export function Drift({ photos }: { photos: string[] }) {
  const ref = useRef<HTMLDivElement>(null), calm = useCalm(), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start end', 'end start'] }), x = useTransform(p, [0.12, 0.88], ['0%', '-100%']), back = useTransform(p, [0.12, 0.88], ['0vw', '100vw']);
  const row = photos.map((f, i) => <div key={f} className={cx('relative h-full shrink-0 overflow-hidden', ['aspect-[3/4] espelho', 'aspect-square rounded-full', 'aspect-[16/10] rounded-[60px]', 'aspect-[3/4] espelho', 'aspect-[2/1] rounded-full'][i % 5])}><Scene photo={f} /></div>);
  if (calm) return <div ref={ref} className="no-bar flex h-[46svh] gap-3 overflow-x-auto px-[clamp(20px,5vw,72px)]">{row}</div>;
  return <div ref={ref} className="overflow-hidden"><motion.div style={{ x: back }}><motion.div style={{ x }} className="flex h-[46svh] w-max gap-4 lg:gap-7 px-[clamp(20px,5vw,72px)] lg:h-[62svh]">{row}</motion.div></motion.div></div>;
}
