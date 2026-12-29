'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import { btn } from './btn';
import { Agenda, Tesoura } from './live';
import { snap } from './motion';
import { NAV, useHere } from './top';

type Last = { who: string; name: string; services: string[]; label: string; cut?: string };
export const remember = (v: Last) => { try { localStorage.setItem('ultimo-corte', JSON.stringify(v)); } catch { /* private window */ } };
/** what this phone booked last time; nothing leaves the browser */
export function useLast() { const [last, set] = useState<Last | null>(null); useEffect(() => { try { const v = JSON.parse(localStorage.getItem('ultimo-corte') ?? 'null'); if (v?.who && Array.isArray(v.services)) set(v); } catch { /* nothing saved */ } }, []); return last; }

/** The bar of the phone: the parts of the site and the booking, always at thumb reach. */
export function Dock({ hint, href = '/agendar' }: { hint?: string; href?: string }) {
  const last = useLast(), here = useHere();
  return (
    <div className="nasce-barra pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-2 px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
      {last && href === '/agendar' && here === '' && <Link href={`/agendar?com=${last.who}&servico=${last.services.join(',')}${last.cut ? `&corte=${encodeURIComponent(last.cut)}` : ''}`} className="viva pointer-events-auto flex min-h-11 max-w-full items-center gap-2 rounded-full bg-[#1b1713]/85 px-4 text-sm font-medium shadow-[inset_0_0_0_1px_rgb(226_196_142/.16)] backdrop-blur-xl"><Tesoura size={18} /><span className="truncate">Repetir {last.label.toLowerCase().replace(/ com (.)/, (_, c) => ` com ${c.toUpperCase()}`)}</span></Link>}
      <div className="pointer-events-auto flex w-full max-w-[430px] items-center gap-1 rounded-full bg-[#1b1713]/85 p-1.5 shadow-[inset_0_0_0_1px_rgb(226_196_142/.18),0_18px_44px_-12px_#000] backdrop-blur-xl">
        <nav aria-label="Partes do site" className="flex flex-1 justify-between">{NAV.slice(1).map(({ id, href, name, Icon }) => <Link key={id} href={href} aria-label={name} data-on={here === id} className="viva relative grid h-13 flex-1 place-items-center rounded-full">{here === id && <motion.span layoutId="aqui-baixo" transition={snap} className="absolute inset-x-0.5 inset-y-0.5 rounded-full bg-[radial-gradient(120%_130%_at_50%_0,rgb(226_196_142/.38),rgb(226_196_142/.1)_70%)] shadow-[inset_0_1px_0_rgb(255_240_210/.35)]" />}<Icon size={24} className="relative" /></Link>)}</nav>
        <Link href={href} className={btn('main', 'viva !min-h-13 !gap-2 !px-4 leading-tight')}><Agenda size={22} /><span className="text-left">Agendar{hint && <span className="block text-xs font-medium opacity-80">{hint}</span>}</span></Link>
      </div>
    </div>
  );
}
