'use client';
import { useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarDays, ChartNoAxesColumn, Clock, ImageDown, LogOut, PenLine, Scissors, UserRound, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { changePassword, login, logout } from '@/lib/actions';
import { BRAND } from '@/lib/brand';
import { DEFAULTS } from '@/lib/types';
import { cx } from '@/lib/util';
import { btn } from './btn';
import { Emblem } from './emblem';
import { snap } from './motion';
import { Scene } from './scenes';
import { Field, toast } from './ui';

type Item = [string, string, typeof Clock];
const MINE: Item[] = [['/painel/horarios', 'Meus horários', Clock], ['/painel/story', 'Story do dia', ImageDown], ['/painel/perfil', 'Meus dados', UserRound]];
const OWNER: Item[] = [['/gestao/equipe', 'Equipe', Users], ['/gestao/servicos', 'Serviços', Scissors], ['/gestao/site', 'Site', PenLine], ['/gestao/relatorio', 'Relatório', ChartNoAxesColumn]];
export function PanelShell({ owner, children }: { owner: boolean; children: ReactNode }) {
  const path = usePathname(), items: Item[] = [[owner ? '/gestao' : '/painel', 'Agenda', CalendarDays], ...(owner ? OWNER : []), ...MINE], bar = useRef<HTMLElement>(null);
  /* on phones the tabs scroll sideways: the current one is always in view */
  useEffect(() => { const n = bar.current, on = n?.querySelector<HTMLElement>('[aria-current]'); if (n && on) n.scrollTo({ left: on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' }); }, [path]);
  return (
    <div className="min-h-svh bg-ground lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="bg-raise text-bone lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col">
        <div className="flex min-h-16 items-center justify-between px-5 lg:min-h-24"><Link href="/" className="viva flex items-center gap-2.5"><Emblem className="h-[30px] w-auto" /><span className="marca whitespace-nowrap text-lg text-[#e2c48e]">{BRAND.name}</span></Link><form action={logout} className="lg:hidden"><button className="grid size-11 place-items-center" aria-label="Sair"><LogOut size={20} /></button></form></div>
        <nav ref={bar} aria-label="Painel" className="no-bar relative flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible">
          {items.map(([href, name, Icon]) => { const on = path === href; return <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={cx('relative flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg px-3.5 font-medium transition-colors duration-300', on ? 'text-bone' : 'text-soft hover:text-bone')}>{on && <motion.span layoutId="aba" transition={snap} className="absolute inset-0 rounded-lg bg-lift" />}<Icon size={18} className="relative" aria-hidden /><span className="relative">{name}</span></Link>; })}
        </nav>
        <form action={logout} className="hidden p-5 lg:block"><button className="flex min-h-11 items-center gap-2.5 px-2 text-soft hover:text-bone"><LogOut size={18} />Sair</button></form>
      </aside>
      <main className="mx-auto w-full max-w-5xl px-5 pb-28 pt-7 lg:px-10 lg:pt-10">{children}</main>
    </div>
  );
}
export const Head = ({ title, text, children }: { title: string; text?: string; children?: ReactNode }) => <header className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><h1 className="sign text-[clamp(28px,6.6vw,40px)]">{title}</h1>{text && <p className="mt-2 max-w-xl text-soft">{text}</p>}</div>{children}</header>;
/** runs an action, shows what happened and never leaves the button stuck */
export function useSend() {
  const [busy, go] = useTransition();
  const send = <T extends object>(f: () => Promise<T | { error: string }>, done?: string | ((r: T) => void), fail?: (e: string) => void) => go(async () => { const r = await f().catch(() => ({ error: 'Sem conexão. Tente de novo.' })); if ('error' in r) { fail ? fail(String(r.error)) : toast(String(r.error)); return; } if (typeof done === 'string') toast(done); else done?.(r as T); });
  return { busy, send };
}
const Gate = ({ title, children }: { title: string; children: ReactNode }) => <main className="grid min-h-svh bg-ground lg:grid-cols-2"><div className="relative hidden overflow-hidden lg:block"><Scene photo={DEFAULTS.chair} eager /></div><div className="wrap flex flex-col justify-center py-12"><div className="mx-auto w-full max-w-md"><Link href="/" className="viva flex items-center gap-2.5"><Emblem className="h-[30px] w-auto" /><span className="marca whitespace-nowrap text-lg text-[#e2c48e]">{BRAND.name}</span></Link><h1 className="sign mt-10 text-4xl">{title}</h1>{children}</div></div></main>;
export function Login({ demo }: { demo: boolean }) {
  const [state, action, busy] = useActionState(login, null);
  return <Gate title="Área da equipe"><form action={action} className="mt-7 grid gap-5"><Field label="E-mail"><input className="field" type="email" name="email" autoComplete="username" required /></Field><Field label="Senha"><input className="field" type="password" name="password" autoComplete="current-password" required /></Field>{state?.error && <p role="alert" className="rounded-[18px] bg-wine px-4 py-3 text-white">{state.error}</p>}<button disabled={busy} className={btn('bone')}>{busy ? 'Entrando' : 'Entrar'}</button></form>{demo && <p className="mt-6">Demonstração: os e-mails e senhas estão no arquivo <strong>.data/acessos.txt</strong>, dentro da pasta do projeto.</p>}</Gate>;
}
export function PasswordForm({ first }: { first?: boolean }) {
  const [old, setOld] = useState(''), [next, setNext] = useState(''), { busy, send } = useSend(), [error, setError] = useState(''), router = useRouter();
  const form = <form className="mt-5 grid gap-5" onSubmit={e => { e.preventDefault(); setError(''); send(() => changePassword(old, next), () => { setOld(''); setNext(''); toast('Senha trocada. Os outros aparelhos saíram da conta.'); if (first) router.refresh(); }, setError); }}><Field label={first ? 'Senha que você recebeu' : 'Senha atual'}><input className="field" type="password" autoComplete="current-password" required value={old} onChange={e => setOld(e.target.value)} /></Field><Field label="Nova senha" hint="Use pelo menos 10 caracteres."><input className="field" type="password" autoComplete="new-password" minLength={10} required value={next} onChange={e => setNext(e.target.value)} /></Field>{error && <p role="alert" className="text-alert">{error}</p>}<button disabled={busy} className={btn('bone', 'justify-self-start')}>Trocar senha</button></form>;
  return first ? <Gate title="Crie a sua senha">{form}<form action={logout} className="mt-4"><button className="min-h-11 underline underline-offset-4">Sair</button></form></Gate> : form;
}
