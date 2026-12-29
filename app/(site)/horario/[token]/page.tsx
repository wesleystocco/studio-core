import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Bar } from '@/components/chrome';
import { Mine } from '@/components/mine';
import { mine, portfolio, pros, services, settings } from '@/lib/server/read';
import { now } from '@/lib/util';

/* whoever has the link can change the booking: it must not reach search engines or other sites */
export const metadata: Metadata = { title: 'Meu horário', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export default async function Page({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ novo?: string; faltou?: string }> }) {
  const [{ token }, { novo, faltou }] = await Promise.all([params, searchParams]), [b, s, people, list] = await Promise.all([mine(token), settings(), pros(), services()]); if (!b) notFound();
  return <><div className={b.status === 'cancelado' ? 'text-bone' : undefined}><Bar /></div><Mine b={b} s={s} today={now().day} fresh={novo === '1'} lost={/^[1-4]$/.test(faltou ?? '') ? +faltou! : 0} shots={portfolio(people, list).filter(x => b.ids.includes(x.service)).sort((x, y) => +(y.who === b.who) - +(x.who === b.who))} /></>;
}
