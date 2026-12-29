import Link from 'next/link';
import { btn } from '@/components/btn';
import { Footer, Links, openText, Shortcuts } from '@/components/chrome';
import { Dock } from '@/components/dock';
import { Rota } from '@/components/live';
import { MapBox } from '@/components/map';
import { ServiceList } from '@/components/menu';
import { Arrival, Drift, Reveal, Spoken } from '@/components/scenes';
import { Team } from '@/components/team';
import { Tools } from '@/components/tools';
import { Top } from '@/components/top';
import { Ask } from '@/components/ask';
import { Cuts } from '@/components/cuts';
import { home, portfolio } from '@/lib/server/read';
import { cx, first, hour, relative, WEEK } from '@/lib/util';

const title = 'sign text-[clamp(44px,13vw,128px)]', and = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
export default async function Page() {
  const h = await home(), s = h.settings, lit = h.status.open, soon = h.next && `${relative(h.next.day, h.today)} às ${hour(h.next.t)}`, day = new Date(h.today + 'T12:00:00Z').getUTCDay(), shots = portfolio(h.pros, h.services), place = `${s.address}, ${s.city}`, best = shots.slice(0, 12), /* the row opens with neighbours on both sides */ deck = best.length > 4 ? [...best.slice(-1), ...best.slice(0, -1)] : best, /* one named cut of each person, for the mirror */ named = [...shots.filter(x => x.service === 'corte' && x.note), ...shots.filter(x => x.service !== 'corte' && x.note)], pinned = [...named.filter((x, i) => named.findIndex(y => y.who === x.who) === i).slice(1), ...named].filter((x, i, l) => l.indexOf(x) === i).slice(0, 3), tips = s.tips.split('\n').map(t => t.trim()).filter(Boolean);
  const who = Object.fromEntries(h.services.map(x => [x.id, and(h.pros.filter(p => p.services.includes(x.id)).map(p => first(p.name)))]));
  return (
    <>
      <Top over />
      <Arrival cover={s.cover} people={s.people} open={lit} to={shots.length ? '/#trabalhos' : '/#conceito'}
        title={<div className="grid justify-items-center gap-5 text-center">{s.notice && <p className="nasce rounded-full bg-ground/85 px-4 py-2">{s.notice}</p>}<p className="nasce flex items-center gap-2.5 text-lg font-medium"><span className="relative grid size-2.5"><span className={cx('rounded-full', lit ? 'bg-[#8fce8a]' : 'bg-soft/60')} />{lit && <span className="absolute inset-0 animate-ping rounded-full bg-[#8fce8a]/70" />}</span>{openText(h)}</p><Shortcuts s={s} /></div>}
        invite={<p className="sign text-center text-[clamp(50px,14vw,132px)]">{s.phrase}</p>} />

      {shots.length > 0 && <section id="trabalhos" className="scroll-mt-20 pb-[14svh] pt-[12svh]"><h2 className={cx(title, 'wrap mx-auto mb-8 max-w-[1400px] lg:mb-12')}>Qual vai ser?</h2><Cuts list={deck} start={Math.min(2, deck.length - 1)} /></section>}
      {pinned.length > 2 && <Ask list={pinned} />}

      <section id="conceito" className="scroll-mt-6 pt-[16svh]">
        <div className="wrap mx-auto grid max-w-[1400px] gap-9 lg:grid-cols-2 lg:gap-16"><h2 className={cx(title, 'lg:text-[clamp(56px,6.4vw,104px)]')}>{s.concept}</h2><Spoken text={s.about} className="max-w-[36ch] text-[clamp(21px,5.6vw,30px)] font-medium leading-[1.4] lg:self-end" /></div>
        {s.photos.length > 0 && <div className="mt-[12svh]"><Drift photos={s.photos} /></div>}
      </section>

      <div className="pt-[4svh]"><Reveal photo={s.craft} x={0.72} y={0.6}><p className="sign mx-auto max-w-[12ch] text-center text-[clamp(38px,10.5vw,96px)]">Sem pressa, no fio da navalha.</p></Reveal></div>
      <Tools services={h.services} />

      <section id="servicos" className="wrap mx-auto max-w-[1400px] scroll-mt-10 pt-[12svh]">
        <h2 className={title}>Serviços</h2><p className="mt-5 max-w-[36ch] text-lg text-soft">Toque em um para ver como é feito, quem faz e o resultado.</p>
        <ServiceList list={h.services} shots={shots} who={who} />
      </section>

      <section id="equipe" className="wrap mx-auto max-w-[1540px] scroll-mt-10 pt-[20svh]"><h2 className={title}>Quem corta</h2><Team list={h.pros.map(p => ({ id: p.id, name: p.name, title: p.title, photo: p.photo, next: p.next ? `${relative(p.next.day, h.today)}, ${hour(p.next.t)}` : null }))} /></section>

      <section id="onde" className="wrap mx-auto max-w-[1400px] scroll-mt-10 py-[20svh]">
        <h2 className={title}>Onde fica</h2>
        <div className="mt-10 grid gap-10 lg:mt-16 lg:grid-cols-2 lg:gap-16">
          <MapBox place={place} front={s.front} />
          <div className="lg:self-center">
            <p className="text-2xl font-medium leading-snug max-lg:text-center">{s.address}<br />{s.city}</p><div className="mt-6 flex flex-wrap items-center gap-3 max-lg:justify-center"><a href={s.map} target="_blank" rel="noreferrer" className={btn('main', 'viva')}><Rota />Como chegar</a><Links s={s} route={false} /></div>
            <dl className="mt-9">{h.week.map(d => <div key={d.weekday} className={cx('flex justify-between gap-6 rounded-full px-5 py-2.5', d.weekday === day ? 'bg-brass/16 font-semibold shadow-[inset_0_0_0_1px_rgb(226_196_142/.3)]' : 'text-soft')}><dt>{WEEK[d.weekday]}</dt><dd className="text-right tabular-nums">{d.spans.length ? d.spans.map(x => `${hour(x.start)} às ${hour(x.end)}`).join(' e ') : 'Fechado'}</dd></div>)}</dl>
            {tips.length > 0 && <div className="mt-8 rounded-[36px] bg-raise p-6"><h3 className="text-xl font-semibold">Antes de vir</h3><ul className="mt-3 grid gap-2 text-lg text-soft">{tips.map(t => <li key={t}>{t}</li>)}</ul></div>}
          </div>
        </div>
      </section>
      <Footer s={s} demo={h.demo} />
      <Dock hint={soon ?? undefined} />
    </>
  );
}
