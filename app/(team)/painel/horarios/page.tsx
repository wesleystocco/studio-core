import { Exceptions, WeekEditor } from '@/components/hours';
import { Head } from '@/components/panel';
import { enter } from '@/lib/server/page';
import { exceptions, weekOf } from '@/lib/server/read';
import { now } from '@/lib/util';
export default async function Page() {
  const u = await enter(), [week, list] = await Promise.all([weekOf(u.id), exceptions(u.id)]), today = now().day;
  return <><Head title="Meus horários" text="O site só oferece horários dentro do que você marcar aqui." /><h2 className="mb-3 text-2xl font-semibold tracking-tight">Semana</h2><WeekEditor key={JSON.stringify(week)} week={week} today={today} /><h2 className="mb-3 mt-12 text-2xl font-semibold tracking-tight">Folgas, pausas e horas extras</h2><Exceptions list={list} today={today} /></>;
}
