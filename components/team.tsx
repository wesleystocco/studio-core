'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { cx, first } from '@/lib/util';
import { btn } from './btn';
import { Agenda } from './live';
import { Photo, Travel } from './motion';

/** The team, each one in front of a mirror. The lamps come on one after the other when the row arrives. */
export function Team({ list }: { list: { id: string; name: string; title: string; photo: string | null; next: string | null }[] }) {
  return (
    <ul className="mx-auto mt-12 flex max-w-[1500px] flex-wrap justify-center gap-x-4 gap-y-14 lg:mt-16 lg:gap-x-7">{list.map((p, i) => (
      <motion.li key={p.id} initial="off" whileInView="on" viewport={{ once: true, amount: 0.35 }} className={cx('w-[calc(50%-8px)] text-center lg:w-[calc(25%-21px)]', i % 2 === 1 && 'mt-10 lg:mt-16')}>
        <Link href={`/barbeiro/${p.id}`} className="group block">
          <span className="espelho relative block aspect-[3/4.6] overflow-hidden bg-raise shadow-[0_0_0_1.5px_rgb(226_196_142/.5),0_0_0_9px_#12100e,0_0_0_10px_rgb(226_196_142/.18)] transition-shadow duration-700 group-hover:shadow-[0_0_0_1.5px_#e2c48e,0_0_0_9px_#12100e,0_0_0_10px_rgb(226_196_142/.4),0_34px_80px_-24px_rgb(214_150_80/.6)]">
            {p.photo ? <Travel id={p.id}><Photo photo={p.photo} alt={`Foto de ${p.name}`} sizes="(min-width: 1024px) 25vw, 50vw" className="size-full grayscale transition-[filter,transform] duration-[1.1s] ease-glide group-hover:scale-105 group-hover:grayscale-0" /></Travel> : <span className="sign grid size-full place-items-center text-5xl">{p.name[0]}</span>}
            <motion.span aria-hidden variants={{ off: { opacity: 0 }, on: { opacity: [0, 0.9, 0.35, 0.85] } }} transition={{ delay: 0.15 + (i % 4) * 0.22, duration: 0.9, times: [0, 0.2, 0.35, 1] }} className="lampada absolute inset-x-0 top-0 h-3/5" />
            <motion.span aria-hidden variants={{ off: { opacity: 0.72 }, on: { opacity: 0 } }} transition={{ delay: 0.15 + (i % 4) * 0.22, duration: 0.8 }} className="absolute inset-0 bg-ground" />
          </span>
          <span className="sign mt-7 block text-[28px] transition-colors duration-300 group-hover:text-brass lg:text-[36px]">{first(p.name)}</span><span className="mt-1.5 block text-soft">{p.title}</span>
        </Link>
        <Link href={`/agendar?com=${p.id}`} aria-label={`Agendar com ${first(p.name)}`} className={btn('line', 'viva mt-4 !min-h-11 !gap-2 !px-4 text-sm lg:text-base')}><Agenda size={19} />{p.next ?? 'Ver agenda'}</Link>
      </motion.li>))}</ul>
  );
}
