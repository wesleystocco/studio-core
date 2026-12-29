import Link from 'next/link';
import { Head } from '@/components/panel';
import { enter } from '@/lib/server/page';
import { report } from '@/lib/server/read';
import { addDays, cx, hour, money, now, shortDate } from '@/lib/util';

const RANGES: [string, string, number][] = [['7', '7 dias', 7], ['30', '30 dias', 30], ['90', '90 dias', 90]];
const Bars = ({ title, rows, empty }: { title: string; rows: [string, number][]; empty: string }) => { const max = Math.max(1, ...rows.map(r => r[1])); return <section className="rounded-[18px] bg-raise p-5"><h2 className="text-xl font-semibold tracking-tight">{title}</h2>{rows.length ? <ul className="mt-4 grid gap-3">{rows.map(([name, n]) => <li key={name}><span className="flex justify-between gap-4"><span>{name}</span><span className="font-semibold tabular-nums">{n}</span></span><span className="mt-1 block h-2.5 rounded-r-full bg-brass" style={{ width: `${(n / max) * 100}%` }} /></li>)}</ul> : <p className="mt-3 text-soft">{empty}</p>}</section>; };
export default async function Page({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  await enter('Dono'); const { dias } = await searchParams, [key, , n] = RANGES.find(r => r[0] === dias) ?? RANGES[1], to = now().day, from = addDays(to, 1 - n), r = await report(from, to);
  const sum = (k: 'done' | 'missed' | 'cancelled' | 'money') => r.people.reduce((t, p) => t + p[k], 0), done = sum('done'), missed = sum('missed'), rate = done + missed ? Math.round((missed / (done + missed)) * 100) : 0;
  return <>
    <Head title="Relatório" text={`De ${shortDate(from)} a ${shortDate(to)}. Conta só o que foi marcado como atendido.`}><nav aria-label="Período" className="flex rounded-xl bg-lift p-1">{RANGES.map(([k, name]) => <Link key={k} href={`/gestao/relatorio?dias=${k}`} aria-current={k === key ? 'page' : undefined} className={cx('grid min-h-11 place-items-center rounded-lg px-4 font-medium', k === key && 'bg-bone text-ground')}>{name}</Link>)}</nav></Head>
    <p className="max-w-2xl text-2xl font-medium leading-snug tracking-tight">{done ? <>{done} atendimentos e {money(sum('money'))} em serviços. {missed ? `De cada 100 clientes, ${rate} faltaram.` : 'Ninguém faltou.'}</> : 'Nenhum atendimento concluído neste período.'}</p>
    <div className="no-bar mt-7 overflow-x-auto rounded-[18px] bg-raise"><table className="w-full min-w-[520px] text-left"><thead><tr className="border-b border-line text-soft [&>th]:p-4 [&>th]:font-medium"><th>Profissional</th><th className="text-right">Atendidos</th><th className="text-right">Faltas</th><th className="text-right">Cancelados</th><th className="text-right">Valor</th></tr></thead><tbody>{r.people.map(p => <tr key={p.id} className="border-b border-line last:border-0 [&>td]:p-4"><td className="font-semibold">{p.name}</td><td className="text-right tabular-nums">{p.done}</td><td className="text-right tabular-nums">{p.missed}</td><td className="text-right tabular-nums">{p.cancelled}</td><td className="text-right font-semibold tabular-nums">{money(p.money)}</td></tr>)}</tbody></table></div>
    <div className="mt-4 grid gap-4 md:grid-cols-2"><Bars title="Horas mais cheias" rows={r.hours.map(h => [`Das ${hour(h.start)} às ${hour(h.start + 60)}`, h.n])} empty="Ainda sem horários marcados." /><Bars title="Serviços mais feitos" rows={r.services.map(s => [s.name, s.n])} empty="Ainda sem atendimentos." /></div>
  </>;
}
