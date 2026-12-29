'use client';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { availability } from '@/lib/actions';
import type { Opening } from '@/lib/types';
import { cx, dayNumber, hour, longDate, upper, weekShort } from '@/lib/util';
import { snap } from './motion';
import { btn } from './btn';

export type Slot = { day: string; t: number; who: string };
const PARTS: [string, number, number][] = [['Manhã', 0, 720], ['Tarde', 720, 1080], ['Noite', 1080, 1440]];
/** day and time: used to book and to change a booking */
export function Times({ who, services, token, today, value, onChange, prefer, reload = 0 }: { who?: string; services: string[]; token?: string; today: string; value: Slot | null; onChange: (s: Slot | null) => void; prefer?: { day: string; time: number | null }; reload?: number }) {
  const [days, setDays] = useState<Opening[] | null>(null), [error, setError] = useState(''), [day, setDay] = useState(''), [again, setAgain] = useState(0), key = services.join(',');
  useEffect(() => {
    let old = false; setDays(null); setError('');
    availability({ who, services, token }).then(r => {
      if (old) return; if ('error' in r) return setError(r.error); setDays(r.days);
      const want = r.days.find(d => d.day === (value?.day ?? prefer?.day) && d.times.length) ?? r.days.find(d => d.times.length); setDay(want?.day ?? '');
      const same = value ? r.days.find(d => d.day === value.day)?.times.find(x => x.t === value.t) : prefer?.time != null ? r.days.find(d => d.day === prefer.day)?.times.find(x => x.t === prefer.time) : undefined; onChange(same ? { day: value?.day ?? prefer!.day, t: same.t, who: same.who } : null);
    }).catch(() => !old && setError('Sem conexão. Confira a internet e tente de novo.'));
    return () => { old = true; };
  }, [who, key, token, reload, again]); // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <div role="alert"><p className="text-lg">{error}</p><button type="button" className={btn('line', 'mt-4')} onClick={() => setAgain(n => n + 1)}>Tentar de novo</button></div>;
  if (!days) return <div role="status" aria-label="Procurando horários livres"><div className="flex gap-2 overflow-hidden">{Array.from({ length: 7 }, (_, i) => <span key={i} className="h-20 w-15 shrink-0 animate-pulse rounded-[18px] bg-lift" />)}</div><div className="mt-8 grid grid-cols-4 gap-2">{Array.from({ length: 8 }, (_, i) => <span key={i} className="h-13 animate-pulse rounded-[18px] bg-lift" />)}</div></div>;
  if (!days.some(d => d.times.length)) return <p className="text-lg">Não há horário livre nos próximos 30 dias para esta escolha. Tente outro profissional ou menos serviços.</p>;
  const now = days.find(d => d.day === day);
  return (
    <div>
      <div role="group" aria-label="Dia" className="no-bar -mx-5 flex gap-2 overflow-x-auto px-5 py-1" data-lenis-prevent-horizontal>
        {days.map(d => { const on = d.day === day; return <button key={d.day} type="button" disabled={!d.times.length} aria-pressed={on} aria-label={longDate(d.day)} onClick={() => { setDay(d.day); onChange(null); }} className={cx('relative grid h-20 w-15 shrink-0 content-center justify-items-center rounded-[18px] transition-colors duration-300', on ? 'text-ground' : 'bg-raise shadow-[inset_0_0_0_1px_var(--color-line)]')}>{on && <motion.span layoutId="dia" transition={snap} className="absolute inset-0 rounded-[18px] bg-bone" />}<span className="relative text-sm">{d.day === today ? 'hoje' : weekShort(d.day)}</span><span className="relative text-2xl font-semibold tabular-nums">{dayNumber(d.day)}</span></button>; })}
      </div>
      {now && <><p className="mt-6 font-medium">{upper(longDate(now.day))}</p>{PARTS.map(([name, a, b]) => { const list = now.times.filter(x => x.t >= a && x.t < b); return list.length > 0 && <fieldset key={name} className="mt-5"><legend className="mb-2 text-soft">{name}</legend><div className="grid grid-cols-4 gap-2 sm:grid-cols-6">{list.map(x => { const on = value?.t === x.t && value.day === now.day; return <button key={x.t} type="button" aria-pressed={on} onClick={() => onChange({ day: now.day, t: x.t, who: x.who })} className={cx('min-h-13 rounded-full font-semibold tabular-nums transition-[background-color,color,transform] duration-200 active:scale-95', on ? 'bg-[#d6b071] text-[#1d140a]' : 'bg-raise shadow-[inset_0_0_0_1px_var(--color-line)] hover:bg-bone hover:text-ground')}>{hour(x.t)}</button>; })}</div></fieldset>; })}</>}
    </div>
  );
}
