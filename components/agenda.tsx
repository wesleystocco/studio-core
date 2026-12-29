'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { setStatus, walkIn } from '@/lib/actions';
import { BRAND } from '@/lib/brand';
import { STATUS, type Booking, type Service, type Status } from '@/lib/types';
import { addDays, clock, cx, dayNumber, first, fromClock, length, longDate, money, plural, relative, src, upper, weekShort, whats } from '@/lib/util';
import { btn } from './btn';
import { WhatsApp } from './icons';
import { Refs } from './look';
import { Head, useSend } from './panel';
import { Field, PhoneInput, Sheet } from './ui';

type Person = { id: string; name: string; services: string[] };
const tone: Record<Status, string> = { marcado: 'bg-raise', atendimento: 'bg-lift shadow-[inset_0_0_0_1.5px_var(--color-brass)]', atendido: 'bg-raise/50', faltou: 'bg-wine/30', cancelado: 'bg-transparent opacity-60' };
/** one day at a time; the week on top shows how many clients each day has */
export function Agenda({ list, day, today, now, services, people, me, base, who }: { list: Booking[]; day: string; today: string; now: number; services: Service[]; people: Person[]; me: string; base: '/painel' | '/gestao'; who: string }) {
  const [open, setOpen] = useState<Booking | null>(null), [adding, setAdding] = useState(false), { busy, send } = useSend(), all = base === '/gestao', router = useRouter();
  const at = (d: string, w = who) => `${base}?dia=${d}${w ? `&quem=${w}` : ''}`, days = Array.from({ length: 7 }, (_, i) => addDays(day, i - ((new Date(day + 'T12:00:00Z').getUTCDay() + 6) % 7)));
  const shown = list.filter(b => !who || b.who === who), now_ = shown.filter(b => b.day === day).sort((a, b) => a.start - b.start), active = now_.filter(b => b.status !== 'cancelado'), name = (id: string) => first(people.find(p => p.id === id)?.name ?? '');
  const change = (b: Booking, s: Status) => send(() => setStatus(b.id, s), () => setOpen(null));
  return (
    <>
      <Head title="Agenda" text={`${upper(longDate(day))}. ${active.length ? `${plural(active.length, 'cliente', 'clientes')}, ${money(active.filter(b => b.status !== 'faltou').reduce((n, b) => n + b.price, 0))} no dia.` : 'Ninguém marcado.'}`}><button type="button" className={btn('main')} onClick={() => setAdding(true)}><Plus size={20} />Encaixar cliente</button></Head>
      <div className="flex items-center gap-1"><Link aria-label="Semana anterior" href={at(addDays(day, -7))} scroll={false} className="grid size-11 shrink-0 place-items-center"><ChevronLeft /></Link>
        <div className="grid flex-1 grid-cols-7 gap-1">{days.map(d => { const n = shown.filter(b => b.day === d && b.status !== 'cancelado').length, on = d === day; return <Link key={d} href={at(d)} scroll={false} aria-current={on ? 'date' : undefined} aria-label={`${longDate(d)}, ${plural(n, 'cliente', 'clientes')}`} className={cx('grid min-h-19 content-center justify-items-center rounded-[18px] transition-colors duration-300', on ? 'bg-bone text-ground' : 'hover:bg-raise', d === today && !on && 'shadow-[inset_0_0_0_1.5px_var(--color-brass)]')}><span className="text-sm">{weekShort(d)}</span><span className="text-xl font-semibold tabular-nums">{dayNumber(d)}</span><span className={cx('text-xs tabular-nums', on ? 'text-ground/75' : 'text-soft')}>{n || '\u00a0'}</span></Link>; })}</div>
        <Link aria-label="Próxima semana" href={at(addDays(day, 7))} scroll={false} className="grid size-11 shrink-0 place-items-center"><ChevronRight /></Link></div>
      <div className="mt-4 flex flex-wrap items-center gap-3">{day !== today && <Link href={at(today)} className={btn('line', '!min-h-11 !px-4')}>Voltar para hoje</Link>}{all && <label className="flex items-center gap-2"><span className="text-soft">Mostrar</span><select className="field !min-h-11 !w-auto !py-2" value={who} onChange={e => router.push(at(day, e.target.value), { scroll: false })}><option value="">Toda a equipe</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}</div>
      {now_.length ? <ol className="mt-5 grid gap-2">{now_.map((b, i) => { const next = day === today && now >= b.start && now < b.start + b.minutes, line = day === today && b.start > now && (i === 0 || now_[i - 1].start <= now); return <li key={b.id}>{line && <p className="mb-2 flex items-center gap-3 text-sm font-medium text-alert"><span className="tabular-nums">{clock(now)}</span><span className="h-0.5 flex-1 bg-wine" /></p>}
        <button type="button" onClick={() => setOpen(b)} className={cx('grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 rounded-[18px] p-4 text-left transition-[background-color,transform] duration-300 active:scale-[.99]', tone[b.status], next && 'ring-2 ring-brass')}><span className="w-14 text-xl font-semibold tabular-nums">{clock(b.start)}</span><span className="min-w-0"><span className={cx('block truncate text-lg font-semibold', b.status === 'cancelado' && 'line-through')}>{b.name}</span><span className="block text-soft">{b.services.join(', ')}, {length(b.minutes)}{all && !who ? `, com ${name(b.who)}` : ''}</span>{b.cut && <span className="mt-1 block font-semibold text-brass">{b.cut}</span>}</span><span className="grid justify-items-end gap-1.5 text-right text-sm font-medium">{b.refs.length > 0 && <span className="flex shrink-0 -space-x-4"><span className="sr-only">Tem foto de referência</span>{b.refs.slice(0, 2).map(r => <img key={r.photo} src={src(r.photo, 160)} alt="" loading="lazy" className="h-16 w-13 max-w-none shrink-0 rounded-2xl object-cover shadow-[0_0_0_2px_var(--color-raise)]" />)}</span>}{b.status === 'marcado' ? (b.source === 'encaixe' ? 'Encaixe' : '') : STATUS[b.status]}</span></button></li>; })}</ol>
        : <p className="mt-6 rounded-[18px] bg-raise p-6 text-lg">Nada marcado para {relative(day, today)}. {base === '/painel' && <Link href="/painel/story" className="font-medium underline underline-offset-4">Divulgue seus horários livres no story</Link>}</p>}

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ''}>{open && <>
        <p className="text-lg">{upper(relative(open.day, today))}, das {clock(open.start)} às {clock(open.start + open.minutes)}{all ? `, com ${name(open.who)}` : ''}</p><p className="mt-1 text-soft">{open.services.join(', ')}, {money(open.price)}</p>
        {(open.cut || open.note || open.refs.length > 0) && <section className="mt-5 rounded-[28px] bg-ground p-4"><h3 className="text-soft">O que {first(open.name)} quer</h3>{open.cut && <p className="sign mt-2 text-[28px]">{open.cut}</p>}{open.note && <p className="mt-2 text-lg">{open.note}</p>}<Refs list={open.refs} className="mt-4" /></section>}
        {open.phone && <a className={btn('line', 'mt-5 w-full')} target="_blank" rel="noreferrer" href={whats(open.phone, `Oi, ${first(open.name)}! Aqui é da ${BRAND.name}, sobre o seu horário ${relative(open.day, today)} às ${clock(open.start)}.`)}><WhatsApp size={20} />Falar no WhatsApp</a>}
        <fieldset className="mt-6" disabled={busy}><legend className="mb-2 font-medium">Como está</legend><div className="grid grid-cols-2 gap-2">{(Object.keys(STATUS) as Status[]).map(s => <button key={s} type="button" aria-pressed={open.status === s} onClick={() => change(open, s)} className={cx('min-h-12 rounded-[18px] px-4 font-medium transition-colors duration-300', open.status === s ? 'bg-bone text-ground' : 'bg-raise shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-lift')}>{STATUS[s]}</button>)}</div></fieldset>
      </>}</Sheet>
      <Sheet open={adding} onClose={() => setAdding(false)} title="Encaixar cliente"><WalkIn key={String(adding)} day={day < today ? today : day} now={now} today={today} services={services} people={all ? people : people.filter(p => p.id === me)} me={me} done={() => setAdding(false)} /></Sheet>
    </>
  );
}
function WalkIn({ day, today, now, services, people, me, done }: { day: string; today: string; now: number; services: Service[]; people: Person[]; me: string; done: () => void }) {
  const [v, set] = useState({ who: people.find(p => p.id === me)?.id ?? people[0]?.id ?? '', services: [] as string[], day, time: clock(day === today ? Math.min(1435, Math.ceil(now / 5) * 5) : 600), name: '', phone: '', cut: '' }), [error, setError] = useState(''), { busy, send } = useSend(), put = (p: Partial<typeof v>) => set(o => ({ ...o, ...p }));
  if (!people.length) return <p>Você não aparece como profissional que atende. O dono pode ligar isso em Equipe.</p>;
  const does = people.find(p => p.id === v.who)?.services ?? [];
  return <form className="grid gap-5" onSubmit={e => { e.preventDefault(); setError(''); send(() => walkIn({ who: v.who, services: v.services, day: v.day, start: fromClock(v.time), name: v.name, phone: v.phone, cut: v.cut }), () => { done(); }, setError); }}>
    {people.length > 1 && <Field label="Profissional"><select className="field" value={v.who} onChange={e => put({ who: e.target.value, services: [] })}>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>}
    <fieldset><legend className="mb-2 font-medium">Serviços</legend><div className="flex flex-wrap gap-2">{services.filter(s => does.includes(s.id)).map(s => { const on = v.services.includes(s.id); return <button key={s.id} type="button" aria-pressed={on} onClick={() => put({ services: on ? v.services.filter(x => x !== s.id) : [...v.services, s.id] })} className={cx('min-h-11 rounded-[18px] px-4 font-medium transition-colors duration-300', on ? 'bg-bone text-ground' : 'bg-raise shadow-[inset_0_0_0_1px_var(--color-line)]')}>{s.name}</button>; })}</div></fieldset>
    <div className="grid grid-cols-2 gap-3"><Field label="Dia"><input type="date" className="field" required value={v.day} onChange={e => put({ day: e.target.value })} /></Field><Field label="Hora"><input type="time" className="field" required value={v.time} onChange={e => put({ time: e.target.value })} /></Field></div>
    <Field label="Nome do cliente"><input className="field" value={v.name} maxLength={80} placeholder="Pode deixar vazio" onChange={e => put({ name: e.target.value })} /></Field><Field label="WhatsApp"><PhoneInput value={v.phone} onChange={phone => put({ phone })} /></Field>
    <Field label="Nome do corte"><input className="field" value={v.cut} maxLength={60} placeholder="Se já combinou" onChange={e => put({ cut: e.target.value })} /></Field>
    {error && <p role="alert" className="text-alert">{error}</p>}<button disabled={busy || !v.services.length} className={btn('main')}>Encaixar</button>
  </form>;
}
