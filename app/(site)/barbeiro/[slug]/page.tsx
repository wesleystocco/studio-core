import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Footer } from '@/components/chrome';
import { Dock } from '@/components/dock';
import { Instagram } from '@/components/icons';
import { Photo, Travel } from '@/components/motion';
import { Top } from '@/components/top';
import { Shelf } from '@/components/works';
import { isDemo } from '@/lib/server/db';
import { openDays, portfolio, pros, services, settings } from '@/lib/server/read';
import { first, hour, length, money, relative, src } from '@/lib/util';
import { now } from '@/lib/util';

type P = { params: Promise<{ slug: string }> };
const find = async (p: P['params']) => { const { slug } = await p; return (await pros()).find(x => x.id === slug); };
export async function generateMetadata({ params }: P): Promise<Metadata> { const p = await find(params); return p ? { title: `${p.name}, ${p.title.toLowerCase()}`, description: p.bio, openGraph: p.photo ? { images: [src(p.photo, 1080)] } : undefined } : {}; }

export default async function Page({ params }: P) {
  const p = await find(params); if (!p) notFound();
  const [all, s] = await Promise.all([services(), settings()]), does = all.filter(x => p.services.includes(x.id)), quick = [...does].sort((a, b) => a.minutes - b.minutes)[0], today = now().day;
  /* the times shown fit the first service of the list, the one most people come for */
  const main = does[0] ?? quick, days = !main ? [] : (await openDays([main.id], p.id)).filter(d => d.times.length).slice(0, 3);
  return (
    <div className="bg-ground">
      <Top />
      <article className="wrap mx-auto grid max-w-[1600px] gap-8 pb-14 pt-6 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">{p.photo ? <Travel id={p.id}><Photo photo={p.photo} alt={`Foto de ${p.name}`} eager sizes="(min-width: 1024px) 40vw, 100vw" className="espelho mx-auto aspect-[3/4] max-h-[74svh] w-full max-w-[520px]" /></Travel> : <span className="sign grid aspect-[4/5] max-h-[60svh] w-full place-items-center rounded-[30px] bg-lift text-bone">{p.name[0]}</span>}</div>
        <div>
          <h1 className="sign text-[clamp(38px,10.4vw,72px)]">{p.name}</h1><p className="mt-3 text-xl font-medium">{p.title}</p>{p.bio && <p className="mt-4 max-w-[46ch] text-lg leading-relaxed">{p.bio}</p>}
          {p.instagram && <a href={`https://www.instagram.com/${p.instagram}/`} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"><Instagram size={20} />{p.instagram}</a>}
          {p.skills.length > 0 && <p className="mt-3 text-lg"><span className="font-semibold">Faz melhor: </span>{p.skills.join(', ').toLowerCase()}</p>}

          {p.works.length > 0 && <><h2 className="mb-4 mt-10 text-2xl font-semibold tracking-tight">Trabalhos</h2><Shelf list={portfolio([p], all)} /></>}

          <h2 className="mt-12 text-2xl font-semibold tracking-tight">Próximos horários{main && ` para ${main.name.toLowerCase()}`}</h2>
          {days.length ? <div className="mt-4 grid gap-4">{days.map(d => <div key={d.day}><p className="font-medium first-letter:uppercase">{relative(d.day, today)}</p><div className="mt-2 flex flex-wrap gap-2">{d.times.filter((_, i) => i % Math.ceil(d.times.length / 6) === 0).slice(0, 6).map(({ t }) => <Link key={t} href={`/agendar?com=${p.id}&servico=${main.id}&dia=${d.day}&hora=${t}`} className="grid min-h-12 min-w-20 place-items-center rounded-[18px] bg-raise px-4 font-semibold tabular-nums transition-colors duration-300 hover:bg-bone hover:text-ground">{hour(t)}</Link>)}</div></div>)}</div> : <p className="mt-3 text-lg">Agenda cheia nos próximos 30 dias.</p>}

          <h2 className="mt-12 text-2xl font-semibold tracking-tight">O que {first(p.name)} faz</h2>
          <ul className="mt-3">{does.map(x => <li key={x.id} className="border-b border-line"><Link href={`/agendar?com=${p.id}&servico=${x.id}`} className="flex min-h-14 items-center justify-between gap-4 text-lg transition-colors duration-300 hover:text-brass"><span className="font-medium">{x.name} <span className="font-normal opacity-75">{length(x.minutes)}</span></span><span className="font-semibold tabular-nums">{money(x.price)}</span></Link></li>)}</ul>
        </div>
      </article>
      <Footer s={s} demo={isDemo()} /><Dock href={`/agendar?com=${p.id}`} hint={days[0] ? `Livre ${relative(days[0].day, today)} às ${hour(days[0].times[0].t)}` : undefined} />
    </div>
  );
}
