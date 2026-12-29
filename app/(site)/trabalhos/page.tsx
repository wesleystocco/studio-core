import type { Metadata } from 'next';
import { Footer } from '@/components/chrome';
import { Dock } from '@/components/dock';
import { Top } from '@/components/top';
import { Gallery } from '@/components/works';
import { isDemo } from '@/lib/server/db';
import { portfolio, pros, services, settings } from '@/lib/server/read';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = { title: 'Trabalhos', description: `Cortes, barbas e cores feitos na ${BRAND.name}.` };
export default async function Page({ searchParams }: { searchParams: Promise<{ tipo?: string | string[] }> }) {
  const [{ tipo }, people, list, s] = await Promise.all([searchParams, pros(), services(), settings()]), shots = portfolio(people, list);
  return <><Top /><section className="wrap mx-auto min-h-svh max-w-[1600px] pb-28 pt-8 lg:pt-14"><h1 className="sign text-[clamp(44px,12vw,104px)]">Trabalhos</h1><p className="mb-8 mt-4 max-w-[44ch] text-lg text-soft">Tudo o que está aqui saiu das nossas cadeiras. Gostou de um? Marque com quem fez.</p>{shots.length ? <Gallery list={shots} start={typeof tipo === 'string' ? tipo : ''} /> : <p className="text-lg">As primeiras fotos chegam em breve.</p>}</section><Footer s={s} demo={isDemo()} /><Dock /></>;
}
