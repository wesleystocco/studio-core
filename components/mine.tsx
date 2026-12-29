'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CalendarPlus } from 'lucide-react';
import { cancelMine, moveMine, saveLook } from '@/lib/actions';
import { BRAND } from '@/lib/brand';
import type { Mine as Data } from '@/lib/server/read';
import type { Settings, Shot } from '@/lib/types';
import { cx, first, hour, length, longDate, money, plural, relative, src, upper, whats } from '@/lib/util';
import { btn } from './btn';
import { WhatsApp } from './icons';
import { emptyLook, house, LookForm, Refs, sendPhotos, type Look } from './look';
import { Scene } from './scenes';
import { Times, type Slot } from './times';
import { Sheet, toast } from './ui';

export function Mine({ b, s, today, fresh, lost, shots }: { b: Data; s: Settings; today: string; fresh: boolean; lost: number; shots: Shot[] }) {
  const [open, setOpen] = useState<'' | 'move' | 'cancel' | 'look'>(''), [slot, setSlot] = useState<Slot | null>(null), [busy, go] = useTransition(), [error, setError] = useState(''), [missing, setMissing] = useState(lost), router = useRouter();
  const view = (p: string, own: boolean) => (own ? `/horario/${b.token}${p}` : src(p, 1200)), told = !!(b.cut || b.note || b.refs.length), saved = (): Look => ({ cut: b.cut, note: b.note, items: b.refs.map(r => ({ photo: r.photo, view: view(r.photo, !!r.own), kind: r.kind, own: !!r.own })) }), [look, setLook] = useState(saved);
  const keep = () => go(async () => {
    setError(''); const gone = b.refs.filter(r => r.own && !look.items.some(i => i.photo === r.photo)), r = await saveLook(b.token, { cut: look.cut, note: look.note, house: house(look) }).catch(() => ({ error: 'Sem conexão. Tente de novo.' })); if ('error' in r) return setError(r.error);
    await Promise.all(gone.map(r => fetch(`/horario/${b.token}${r.photo}`, { method: 'DELETE' }).catch(() => null))); const n = await sendPhotos(b.token, look.items); setMissing(n); router.refresh(); setOpen(''); if (!n) toast(`${first(b.pro)} já consegue ver.`);
  });
  const live = b.status === 'marcado' && b.day >= today, off = b.status === 'cancelado', when = `${relative(b.day, today)} às ${hour(b.start)}`;
  const run = (f: () => Promise<object>, done: string) => go(async () => { setError(''); const r = await f().catch(() => ({ error: 'Sem conexão. Tente de novo.' })); if ('error' in r) return setError(String(r.error)); setOpen(''); toast(done); });
  const text = `Oi! Marquei ${b.services.join(' e ').toLowerCase()} com ${first(b.pro)}, ${relative(b.day, today)} às ${hour(b.start)}. Meu nome é ${b.name}.${b.cut ? ` Quero ${b.cut.toLowerCase()}.` : ''}`;
  const show = (o: 'move' | 'cancel' | 'look') => { setError(''); setSlot(null); setLook(saved()); setOpen(o); };
  return (
    <>
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[calc(100svh-260px)] min-h-90 overflow-hidden"><Scene photo={s.chair} x={0.42} eager className={cx('transition-[filter] duration-1000', off && 'brightness-[.35] grayscale')} /><div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(18_16_14/.6),transparent_30%)]" /></div><div className="h-[calc(100svh-72px-300px)] min-h-72" />
      <section className="relative rounded-t-2xl bg-ground pb-12 pt-8">
        <div className="wrap mx-auto max-w-2xl">
          <h1 className="sign text-[clamp(30px,8.2vw,48px)]">{off ? 'Horário cancelado' : live ? `Esta cadeira é sua às ${hour(b.start)}.` : 'Valeu pela visita!'}</h1>
          <p className="mt-4 text-xl font-medium">{upper(longDate(b.day))}, com {b.pro}</p><p className="mt-1 text-lg text-soft">{b.services.join(', ')}. {length(b.minutes)}, {money(b.price)}, pagos na barbearia.</p>
          {live && <p className="mt-1 text-lg text-soft">{s.address}, {s.city}</p>}
          {live && missing > 0 && <p role="alert" className="mt-5 rounded-[18px] bg-wine px-4 py-3 text-white">Seu horário está marcado, mas {missing === 1 ? 'uma foto não chegou' : `${plural(missing, 'foto', 'fotos')} não chegaram`}. Envie de novo aqui embaixo.</p>}
          {live && <section className="mt-6 rounded-[28px] bg-raise p-5"><h2 className="text-xl font-semibold">{told ? `O que ${first(b.pro)} já sabe` : `Conte para ${first(b.pro)} como você quer`}</h2>{told ? <>{b.cut && <p className="sign mt-3 text-[clamp(26px,7vw,36px)]">{b.cut}</p>}{b.note && <p className="mt-2 text-lg text-soft">{b.note}</p>}<Refs list={b.refs} path={view} className="mt-4 sm:grid-cols-3" /></> : <p className="mt-2 text-soft">Mande a foto e o nome do corte. Dá para mudar até a hora de sentar.</p>}<button type="button" className={btn(told ? 'line' : 'main', 'mt-5')} onClick={() => show('look')}>{told ? 'Mudar referência' : 'Mandar referência'}</button></section>}
          {live ? <>
            {fresh && <p className="mt-5 rounded-[18px] bg-raise px-4 py-3">{first(b.name)}, guarde esta página: é por ela que você muda ou cancela o horário.</p>}
            <div className="mt-6 grid gap-2.5 sm:grid-cols-2"><a href={`/horario/${b.token}/agenda.ics`} className={btn('bone')}><CalendarPlus size={20} />Pôr no calendário</a><a href={whats(s.phone, text)} target="_blank" rel="noreferrer" className={btn('line')}><WhatsApp size={20} />Avisar no WhatsApp</a></div>
            {b.late ? <p className="mt-6 text-soft">Falta pouco para o seu horário. Para mudar ou cancelar, fale com a gente pelo WhatsApp.</p> : <div className="mt-4 flex gap-6"><button type="button" className="min-h-12 font-medium underline underline-offset-4" onClick={() => show('move')}>Mudar dia ou hora</button><button type="button" className="min-h-12 font-medium text-alert underline underline-offset-4" onClick={() => show('cancel')}>Cancelar horário</button></div>}
          </> : <Link href={`/agendar?servico=${b.ids.join(',')}&com=${b.who}`} className={btn('main', 'mt-7')}>Marcar outro horário</Link>}
        </div>
      </section>
      <Sheet open={open === 'look'} onClose={() => setOpen('')} title="Como você quer?"><LookForm value={look} onChange={setLook} services={b.services} shots={shots} />{error && <p role="alert" className="mt-4 text-alert">{error}</p>}<button type="button" disabled={busy || (emptyLook(look) && !told)} className={btn('main', 'mt-6 w-full')} onClick={keep}>{busy ? 'Enviando' : 'Salvar referência'}</button></Sheet>
      <Sheet open={open === 'move'} onClose={() => setOpen('')} title="Mudar dia ou hora"><p className="mb-5 text-soft">Agora está marcado para {when}, com {first(b.pro)}.</p><Times who={b.who} services={b.ids} token={b.token} today={today} value={slot} onChange={setSlot} />{error && <p role="alert" className="mt-4 text-alert">{error}</p>}<button type="button" disabled={!slot || busy} className={btn('main', 'mt-6 w-full')} onClick={() => run(() => moveMine(b.token, { day: slot!.day, start: slot!.t }), 'Horário mudado.')}>{slot ? `Mudar para ${relative(slot.day, today)} às ${hour(slot.t)}` : 'Escolha o novo horário'}</button></Sheet>
      <Sheet open={open === 'cancel'} onClose={() => setOpen('')} title="Cancelar o horário?"><p className="text-lg">O horário de {when} fica livre para outra pessoa.</p>{error && <p role="alert" className="mt-4 text-alert">{error}</p>}<div className={cx('mt-6 grid gap-2.5 sm:grid-cols-2')}><button type="button" className={btn('line')} onClick={() => setOpen('')}>Manter horário</button><button type="button" disabled={busy} className={btn('main')} onClick={() => run(() => cancelMine(b.token), 'Horário cancelado.')}>Cancelar horário</button></div></Sheet>
    </>
  );
}
