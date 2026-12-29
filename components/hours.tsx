'use client';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { addException, removeException, saveWeek } from '@/lib/actions';
import type { Exception, Week } from '@/lib/types';
import { clock, cx, fromClock, hour, relative, upper, WEEK } from '@/lib/util';
import { btn } from './btn';
import { useSend } from './panel';
import { Field, Segmented, Switch, toast } from './ui';

type Left = { name: string; day: string; start: number }[];
/** clients that stayed outside the new hours: the professional decides, nothing is cancelled alone */
const Warn = ({ list, today }: { list: Left; today: string }) => list.length > 0 && <div role="alert" className="mt-4 rounded-[18px] bg-wine p-5 text-white"><p className="font-semibold">{list.length === 1 ? 'Um cliente já marcado ficou' : `${list.length} clientes já marcados ficaram`} fora deste horário.</p><p className="mt-1">Nada foi cancelado. Fale com eles pela agenda.</p><ul className="mt-3 grid gap-1">{list.map(b => <li key={b.day + b.start + b.name}>{b.name}, {relative(b.day, today)} às {hour(b.start)}</li>)}</ul></div>;

export function WeekEditor({ week, today }: { week: Week; today: string }) {
  const [list, set] = useState(week), [left, setLeft] = useState<Left>([]), { busy, send } = useSend(), dirty = JSON.stringify(list) !== JSON.stringify(week);
  const time = (i: number, k: 'start' | 'end', v: string) => v && set(l => l.map((s, j) => (j === i ? { ...s, [k]: fromClock(v) } : s)));
  const add = (weekday: number) => set(l => { const last = l.filter(s => s.weekday === weekday).sort((a, b) => a.end - b.end).at(-1), start = last ? Math.min(last.end + 60, 1380) : 540; return [...l, { weekday, start, end: Math.min(start + (last ? 240 : 540), 1439) }]; });
  const copy = (weekday: number) => set(l => { const from = l.filter(s => s.weekday === weekday); return [...l.filter(s => s.weekday === 0 || s.weekday === 6), ...[1, 2, 3, 4, 5].flatMap(d => from.map(s => ({ ...s, weekday: d })))]; });
  return (
    <section>
      <ul className="overflow-hidden rounded-[18px] bg-raise">{[1, 2, 3, 4, 5, 6, 0].map(d => { const day = list.map((s, i) => ({ ...s, i })).filter(s => s.weekday === d); return (
        <li key={d} className="border-b border-line p-4 last:border-0 sm:grid sm:grid-cols-[190px_1fr] sm:gap-6"><Switch label={WEEK[d]} hint={day.length ? undefined : 'Não atende'} on={day.length > 0} onChange={on => (on ? add(d) : set(l => l.filter(s => s.weekday !== d)))} />
          {day.length > 0 && <div className="mt-2 grid gap-2 sm:mt-0">{day.map(s => <div key={s.i} className="flex items-center gap-2"><input type="time" step={300} aria-label={`${WEEK[d]}, começo`} className="field !min-h-11 !px-2.5" value={clock(s.start)} onChange={e => time(s.i, 'start', e.target.value)} /><span>às</span><input type="time" step={300} aria-label={`${WEEK[d]}, fim`} className="field !min-h-11 !px-2.5" value={clock(s.end)} onChange={e => time(s.i, 'end', e.target.value)} /><button type="button" aria-label="Tirar este período" className="grid size-11 shrink-0 place-items-center text-alert" onClick={() => set(l => l.filter((_, j) => j !== s.i))}><Trash2 size={18} /></button></div>)}
            <div className="flex flex-wrap gap-x-5"><button type="button" className="flex min-h-11 items-center gap-1.5 font-medium" onClick={() => add(d)}><Plus size={17} />Outro período</button>{d === 1 && <button type="button" className="min-h-11 font-medium underline underline-offset-4" onClick={() => copy(d)}>Copiar para terça a sexta</button>}</div></div>}
        </li>); })}</ul>
      <Warn list={left} today={today} />
      <div className={cx('sticky bottom-4 mt-4 flex items-center justify-between gap-4 rounded-[18px] bg-lift p-3 pl-5 shadow-[0_12px_30px_rgba(0,0,0,.5)] transition-opacity duration-300', !dirty && 'pointer-events-none opacity-0')} aria-hidden={!dirty}><span>Mudanças ainda não salvas</span><button type="button" disabled={busy || !dirty} className={btn('main', '!min-h-12')} onClick={() => send(() => saveWeek(list), r => { setLeft(r.outside); toast('Horários salvos.'); })}>Salvar horários</button></div>
    </section>
  );
}
const KINDS = [['dia', 'Folga'], ['pedaco', 'Pausa'], ['extra', 'Hora extra']] as [string, string][];
export function Exceptions({ list, today, shop }: { list: Exception[]; today: string; shop?: boolean }) {
  const [kind, setKind] = useState('dia'), [v, set] = useState({ day: today, start: '12:00', end: '14:00', reason: '' }), [left, setLeft] = useState<Left>([]), [error, setError] = useState(''), { busy, send } = useSend(), whole = kind === 'dia';
  const add = () => { setError(''); send(() => addException({ shop, day: v.day, kind: kind === 'extra' ? 'extra' : 'fechado', start: whole ? null : fromClock(v.start), end: whole ? null : fromClock(v.end), reason: v.reason }), r => { setLeft(r.outside); set(o => ({ ...o, reason: '' })); toast('Agenda atualizada.'); }, setError); };
  const label = (e: Exception) => (e.kind === 'extra' ? `Hora extra, ${hour(e.start!)} às ${hour(e.end!)}` : e.start === null ? 'Dia todo fechado' : `Fechado das ${hour(e.start)} às ${hour(e.end!)}`);
  return (
    <section>
      <form className="grid gap-4 rounded-[18px] bg-raise p-5" onSubmit={e => { e.preventDefault(); add(); }}>
        <Segmented label="Tipo" value={kind} onChange={setKind} options={shop ? [['dia', 'Dia todo'], ['pedaco', 'Parte do dia']] : KINDS} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="max-sm:col-span-2"><Field label="Dia"><input type="date" className="field" min={today} required value={v.day} onChange={e => set({ ...v, day: e.target.value })} /></Field></div>{!whole && <><Field label="Das"><input type="time" step={300} className="field" required value={v.start} onChange={e => set({ ...v, start: e.target.value })} /></Field><Field label="Até"><input type="time" step={300} className="field" required value={v.end} onChange={e => set({ ...v, end: e.target.value })} /></Field></>}</div>
        <Field label="Motivo" hint="Só a equipe vê."><input className="field" maxLength={60} value={v.reason} placeholder={shop ? 'Feriado' : 'Pode deixar vazio'} onChange={e => set({ ...v, reason: e.target.value })} /></Field>
        {error && <p role="alert" className="text-alert">{error}</p>}<button disabled={busy} className={btn('bone', 'justify-self-start')}>{kind === 'extra' ? 'Abrir horário' : 'Fechar agenda'}</button>
      </form>
      <Warn list={left} today={today} />
      {list.length > 0 && <ul className="mt-4 overflow-hidden rounded-[18px] bg-raise">{list.map(e => <li key={e.id} className="flex items-center gap-4 border-b border-line p-4 last:border-0"><span className="flex-1"><span className="block font-semibold">{upper(relative(e.day, today))}</span><span className="text-soft">{label(e)}{e.reason && `. ${e.reason}`}{!shop && !e.who && ' (barbearia toda)'}</span></span>{(shop || e.who) && <button type="button" aria-label={`Desfazer ${label(e)}`} disabled={busy} className="grid size-11 place-items-center text-alert" onClick={() => send(() => removeException(e.id), 'Removido da agenda.')}><Trash2 size={18} /></button>}</li>)}</ul>}
    </section>
  );
}
