'use client';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, Clock } from 'lucide-react';
import { book } from '@/lib/actions';
import type { Pro, Service, Shot } from '@/lib/types';
import { cx, first, hour, length, money, relative } from '@/lib/util';
import { btn } from './btn';
import { remember } from './dock';
import { emptyLook, fromShot, house, LookForm, sendPhotos, type Look } from './look';
import { Photo } from './motion';
import { Times, type Slot } from './times';
import { Field, PhoneInput, Round, toast } from './ui';

type Person = Pick<Pro, 'id' | 'name' | 'title' | 'photo' | 'services'>;
type Start = { who?: string; services: string[]; day: string; time: number | null; cut: string; photo: string };
const TITLES = ['Com quem você quer cortar?', 'O que vamos fazer?', 'Como você quer?', 'Que dia e hora?', 'Para quem é o horário?'];

export function Booking({ services, pros, shots, today, start }: { services: Service[]; pros: Person[]; shots: Shot[]; today: string; start: Start }) {
  /* who: undefined not chosen, '' whoever is free first */
  const [who, setWho] = useState(start.who), [picked, setPicked] = useState(start.services), [slot, setSlot] = useState<Slot | null>(null), [name, setName] = useState(''), [phone, setPhone] = useState(''), [look, setLook] = useState<Look>({ cut: start.cut, note: '', items: start.photo ? [fromShot(start.photo)] : [] }), [reload, setReload] = useState(0), [busy, go] = useTransition(), [error, setError] = useState('');
  const opening = start.who === undefined ? 0 : start.services.length ? 2 : 1, [step, setStep] = useState(opening), title = useRef<HTMLHeadingElement>(null), moved = useRef(false), router = useRouter();
  /* the phone's back button returns one step instead of leaving */
  useEffect(() => { history.replaceState({ ...history.state, passo: opening }, ''); const back = (e: PopStateEvent) => { if (typeof e.state?.passo === 'number') { moved.current = true; setStep(e.state.passo); } }; addEventListener('popstate', back); return () => removeEventListener('popstate', back); }, [opening]);
  const to = (n: number) => { moved.current = true; history.pushState({ ...history.state, passo: n }, ''); setStep(n); };
  useEffect(() => { if (moved.current) { scrollTo(0, 0); title.current?.focus({ preventScroll: true }); } }, [step]);

  const person = pros.find(p => p.id === who), offered = person ? services.filter(s => person.services.includes(s.id)) : services;
  const together = (ids: string[]) => pros.some(p => (!who || p.id === who) && ids.every(i => p.services.includes(i)));
  const list = useMemo(() => services.filter(s => picked.includes(s.id)), [services, picked]), minutes = list.reduce((n, s) => n + s.minutes, 0), price = list.reduce((n, s) => n + s.price, 0), doer = pros.find(p => p.id === slot?.who) ?? person;
  /* first what the chosen person did, then the rest of the house */
  const near = useMemo(() => shots.filter(s => picked.includes(s.service)).sort((a, b) => +(b.who === who) - +(a.who === who)), [shots, picked, who]);
  const choose = (id: string) => { setWho(id); setSlot(null); const p = pros.find(x => x.id === id), keep = picked.filter(s => !p || p.services.includes(s)); setPicked(keep); to(1); };
  const send = () => go(async () => {
    setError(''); if (!slot) return to(3);
    const r = await book({ who: slot.who, services: picked, day: slot.day, start: slot.t, name, phone, cut: look.cut, note: look.note, house: house(look) }).catch(() => ({ error: 'Sem conexão. Seu horário não foi marcado. Tente de novo.' }));
    if ('error' in r) { if (r.error.startsWith('Alguém')) { toast(r.error); setSlot(null); setReload(n => n + 1); to(3); } else setError(r.error); return; }
    remember({ who: slot.who, name: doer!.name, services: picked, cut: look.cut.trim(), label: `${list[0].name} com ${first(doer!.name)}` });
    /* the booking already stands: a photo that fails can be sent again from its page */
    const lost = await sendPhotos(r.token, look.items); router.replace(`/horario/${r.token}?novo=1${lost ? `&faltou=${lost}` : ''}`);
  });
  const ready = [true, picked.length > 0, true, !!slot, name.trim().length > 1 && phone.length >= 10][step];
  const row = 'flex w-full items-center gap-4 border-b border-line py-3.5 text-left transition-colors duration-300 hover:text-brass';
  return (
    <div className="wrap mx-auto flex w-full max-w-2xl flex-1 flex-col">
      <div className="flex min-h-12 items-center gap-3"><Round aria-label="Voltar" className="-ml-3" onClick={() => (step === opening ? router.push('/') : history.back())}><ArrowLeft size={22} /></Round><ol aria-label={`Passo ${step + 1} de 5`} className="flex flex-1 gap-1.5">{TITLES.map((t, i) => <li key={t} aria-hidden className={cx('h-1.5 flex-1 rounded-full transition-colors duration-500', i <= step ? 'bg-brass' : 'bg-line')} />)}</ol></div>
      <h1 ref={title} tabIndex={-1} className="sign mt-6 text-[clamp(30px,8.2vw,48px)] outline-none">{TITLES[step]}</h1>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="mt-7 flex-1 pb-40">
          {step === 0 && <div>
            <button type="button" className={row} onClick={() => choose('')}><span className="grid size-16 shrink-0 place-items-center rounded-full bg-[#d6b071] text-[#1d140a]"><Clock size={26} /></span><span><span className="block text-xl font-semibold">Primeiro disponível</span><span className="text-soft">Quem ficar livre antes</span></span></button>
            {pros.map(p => <button key={p.id} type="button" aria-pressed={who === p.id} className={row} onClick={() => choose(p.id)}>{p.photo ? <Photo photo={p.photo} sizes="64px" eager className="size-16 shrink-0 rounded-full" /> : <span className="sign grid size-16 shrink-0 place-items-center rounded-full bg-lift text-bone">{p.name[0]}</span>}<span><span className="block text-xl font-semibold">{p.name}</span><span className="text-soft">{p.title}</span></span></button>)}
          </div>}
          {step === 1 && <fieldset><legend className="mb-1 text-soft">Pode escolher mais de um.</legend>
            {offered.map(s => { const on = picked.includes(s.id), fits = on || together([...picked, s.id]); return <label key={s.id} className={cx(row, !fits && 'cursor-not-allowed opacity-45')}><input type="checkbox" className="peer sr-only" checked={on} disabled={!fits} onChange={() => { setPicked(l => (on ? l.filter(x => x !== s.id) : [...l, s.id])); setSlot(null); }} /><span aria-hidden className={cx('grid size-8 shrink-0 place-items-center rounded-lg transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brass', on ? 'bg-[#d6b071] text-[#1d140a]' : 'bg-raise shadow-[inset_0_0_0_1.5px_var(--color-soft)]')}>{on && <Check size={20} strokeWidth={3} />}</span><span className="flex-1"><span className="block text-xl font-semibold">{s.name}</span><span className="text-soft">{length(s.minutes)}</span></span><span className="text-xl font-semibold tabular-nums">{money(s.price)}</span></label>; })}
          </fieldset>}
          {step === 2 && <><p className="-mt-3 mb-7 text-lg text-soft">{person ? first(person.name) : 'Quem for cortar'} vê isto antes de você chegar e já separa o que precisa.</p><LookForm value={look} onChange={setLook} services={list.map(s => s.name)} shots={near} /></>}
          {step === 3 && <Times who={who || undefined} services={picked} today={today} value={slot} onChange={setSlot} prefer={{ day: start.day, time: start.time }} reload={reload} />}
          {step === 4 && slot && <form id="dados" className="grid gap-5" onSubmit={e => { e.preventDefault(); send(); }}>
            <div className="rounded-[18px] bg-raise p-5 text-lg"><p className="font-semibold first-letter:uppercase">{relative(slot.day, today)} às {hour(slot.t)} com {doer!.name}</p><p className="text-soft">{list.map(s => s.name).join(', ')}. {length(minutes)}, {money(price)}, pagos na barbearia.</p>{!emptyLook(look) && <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">{look.items.length > 0 && <span className="flex -space-x-4">{look.items.map(i => <img key={i.photo} src={i.view} alt="" className="size-14 rounded-2xl object-cover shadow-[0_0_0_3px_var(--color-raise)]" />)}</span>}<span className="min-w-0"><span className="block truncate font-semibold">{look.cut.trim() || 'Sua referência'}</span><span className="block truncate text-base text-soft">{look.note.trim() || `${first(doer!.name)} vai ver antes`}</span></span></div>}</div>
            <Field label="Seu nome"><input className="field" autoComplete="name" value={name} maxLength={80} required onChange={e => setName(e.target.value)} /></Field>
            <Field label="Seu WhatsApp" hint="Só para a barbearia falar com você sobre este horário."><PhoneInput value={phone} onChange={setPhone} required /></Field>
            {error && <p role="alert" className="rounded-[18px] bg-wine px-4 py-3 text-white">{error}</p>}
            <p className="text-sm text-soft">Ao confirmar, você concorda com o uso do seu nome, celular e fotos enviadas para este atendimento. <Link href="/privacidade" className="underline underline-offset-4">Como cuidamos dos dados</Link></p>
          </form>}
        </motion.div>
      </AnimatePresence>
      {step > 0 && <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ground pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5"><div className="wrap mx-auto flex max-w-2xl items-center justify-between gap-4">
        <p className="min-w-0 leading-tight">{list.length ? <><span className="block text-xl font-semibold tabular-nums">{money(price)}</span><span className="block truncate text-soft">{slot && step === 3 ? `${relative(slot.day, today)} às ${hour(slot.t)}, ${first(doer!.name)}` : length(minutes)}</span></> : <span className="text-soft">Escolha um serviço</span>}</p>
        {step < 4 ? <button type="button" disabled={!ready} className={btn('main')} onClick={() => to(step + 1)}>{step === 2 && emptyLook(look) ? 'Decidir na hora' : 'Continuar'}</button> : <button type="submit" form="dados" disabled={!ready || busy} className={btn('main')}>{busy ? (look.items.some(i => i.blob) ? 'Enviando' : 'Marcando') : 'Marcar horário'}</button>}
      </div></div>}
    </div>
  );
}
