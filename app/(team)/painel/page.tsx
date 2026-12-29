import { Agenda } from '@/components/agenda';
import { enter } from '@/lib/server/page';
import { bookings, services, team } from '@/lib/server/read';
import { sweep } from '@/lib/server/refs';
import { addDays, now, validDay } from '@/lib/util';
export default async function Page({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const u = await enter(), t = now(), { dia } = await searchParams, day = dia && validDay(dia) ? dia : t.day, [list, all, people] = await Promise.all([bookings(u, addDays(day, -7), addDays(day, 7)), services(), team(), sweep()]);
  return <Agenda key={u.id} list={list} day={day} today={t.day} now={t.min} services={all} people={people.filter(p => p.id === u.id && p.attends).map(({ id, name, services }) => ({ id, name, services }))} me={u.id} base="/painel" who="" />;
}
