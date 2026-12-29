import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { cx, hour, relative, whats } from '@/lib/util';
import type { Home } from '@/lib/server/read';
import type { Settings } from '@/lib/types';
import { Emblem } from './emblem';
import { Insta, Rota, Zap } from './live';

const dot = 'grid size-11 place-items-center rounded-full transition-colors duration-300 hover:bg-bone hover:text-ground';
export const Links = ({ s, className, route = true }: { s: Settings; className?: string; route?: boolean }) => (
  <div className={cx('flex', className)}>
    {s.instagram && <a className={`viva ${dot}`} aria-label="Instagram" href={`https://www.instagram.com/${s.instagram}/`} target="_blank" rel="noreferrer"><Insta /></a>}
    <a className={`viva ${dot}`} aria-label="WhatsApp" href={whats(s.phone, `Oi! Vim pelo site da ${BRAND.name}.`)} target="_blank" rel="noreferrer"><Zap /></a>
    {route && <a className={`viva ${dot}`} aria-label="Como chegar" href={s.map} target="_blank" rel="noreferrer"><Rota /></a>}
  </div>
);
export const Bar = ({ children }: { children?: React.ReactNode }) => <header className="wrap flex min-h-18 items-center justify-between gap-4"><Link href="/" className="viva flex items-center gap-2.5"><Emblem className="h-[30px] w-auto" /><span className="marca whitespace-nowrap text-[21px] text-[#e2c48e]">{BRAND.name}</span></Link>{children}</header>;
export const openText = ({ status: s, next, today }: Pick<Home, 'status' | 'next' | 'today'>) => (s.open ? `Aberto até ${hour(s.until!)}` : s.next !== null ? `Abre hoje às ${hour(s.next)}` : next ? `Fechado. Volta ${relative(next.day, today)}` : 'Fechado');
/** the four ways out that people look for in a link of the bio */
export function Shortcuts({ s }: { s: Settings }) {
  const all = [{ href: whats(s.phone, `Oi! Vim pelo site da ${BRAND.name}.`), name: 'WhatsApp', Icon: Zap }, ...(s.instagram ? [{ href: `https://www.instagram.com/${s.instagram}/`, name: 'Instagram', Icon: Insta }] : []), { href: s.map, name: 'Como chegar', Icon: Rota }];
  return <ul className="flex justify-center gap-2.5">{all.map(({ href, name, Icon }, i) => <li key={name} className="nasce" style={{ '--i': i + 1 } as React.CSSProperties}><a href={href} target="_blank" rel="noreferrer" className="viva flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full bg-[#1b1713]/60 px-3.5 sm:px-4 font-medium shadow-[inset_0_0_0_1px_rgb(226_196_142/.24)] backdrop-blur-md transition-colors duration-300 hover:bg-brass/25"><Icon size={21} /><span className={all.length > 2 && i === 2 ? 'max-sm:sr-only' : undefined}>{name}</span></a></li>)}</ul>;
}
export function Footer({ s, demo }: { s: Settings; demo?: boolean }) {
  return (
    <footer className="relative overflow-hidden rounded-t-[48px] bg-raise pb-32 lg:rounded-t-[80px] lg:pb-14">
      <div aria-hidden className="poste h-2.5 w-full opacity-80" />
      <div className="wrap mx-auto grid max-w-[1400px] justify-items-center gap-7 pt-16 text-center">
        <Emblem className="h-28 w-auto" /><p className="marca text-[clamp(44px,13vw,150px)] text-[#e2c48e]">{BRAND.name}</p><p className="text-lg text-soft">{s.address}, {s.city}</p><Links s={s} />
        <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-6 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a]:underline [&_a]:underline-offset-4"><Link href="/privacidade">Privacidade</Link><Link href="/entrar">Área da equipe</Link></nav>
        {demo && <p className="max-w-md text-sm text-soft">Demonstração com pessoas, preços e horários fictícios. Fotos de exemplo: Unsplash.</p>}
      </div>
    </footer>
  );
}
