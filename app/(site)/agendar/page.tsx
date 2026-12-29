import type { Metadata } from 'next';
import { Bar } from '@/components/chrome';
import { Booking } from '@/components/booking';
import { portfolio, pros, services } from '@/lib/server/read';
import { now, validDay } from '@/lib/util';

export const metadata: Metadata = { title: 'Agendar' };
type S = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export default async function Page({ searchParams }: S) {
  const [q, list, people] = await Promise.all([searchParams, services(), pros()]), one = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : ''), com = one('com');
  const who = com === 'qualquer' ? '' : people.find(p => p.id === com)?.id, picked = one('servico').split(',').filter(x => list.some(s => s.id === x) && (!who || people.find(p => p.id === who)!.services.includes(x)));
  /* "I want one like this" brings the photo and its name along */
  const shots = portfolio(people, list).filter(s => s.kind), like = shots.find(s => s.photo === one('ref'));
  return <div className="flex min-h-svh flex-col bg-ground"><Bar /><Booking services={list} pros={people.map(({ id, name, title, photo, services }) => ({ id, name, title, photo, services }))} shots={shots} today={now().day} start={{ who, services: picked, day: validDay(one('dia')) ? one('dia') : '', time: /^\d{1,4}$/.test(one('hora')) ? +one('hora') : null, cut: (one('corte') || like?.note || '').slice(0, 60), photo: like?.photo ?? '' }} /></div>;
}
