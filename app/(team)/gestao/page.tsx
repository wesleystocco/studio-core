import { Agenda } from '@/components/agenda';
import { enter } from '@/lib/server/page';
import { bookings, services, team } from '@/lib/server/read';
import { sweep } from '@/lib/server/refs';
import { addDays, now, validDay } from '@/lib/util';
export default async function Page({ searchParams }: { searchParams: Promise<{ dia?: string; quem?: string }> }) {
  const u = await enter('Dono'), t = now(), { dia, quem } = await searchParams, day = dia && validDay(dia) ? dia : t.day, [list, all, people] = await Promise.all([bookings(u, addDays(day, -7), addDays(day, 7), true), services(), team(), sweep()]);
  return <Agenda list={list} day={day} today={t.day} now={t.min} services={all} people={people.filter(p => p.attends && p.active).map(({ id, name, services }) => ({ id, name, services }))} me={u.id} base="/gestao" who={people.some(p => p.id === quem) ? quem! : ''} />;
}
