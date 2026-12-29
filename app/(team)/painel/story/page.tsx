import Link from 'next/link';
import { Head } from '@/components/panel';
import { Story } from '@/components/story';
import { enter } from '@/lib/server/page';
import { freeOn } from '@/lib/server/read';
import { addDays, cx, now, relative } from '@/lib/util';
export default async function Page({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  const u = await enter(), today = now().day, days = [0, 1, 2].map(n => addDays(today, n)), { dia } = await searchParams, day = days.includes(dia ?? '') ? dia! : today, { pro, services, times } = await freeOn(u.id, day);
  return <><Head title="Story do dia" text="Seus horários livres em uma imagem pronta para o Instagram." />{pro ? <><nav aria-label="Dia" className="mb-6 flex gap-2">{days.map(d => <Link key={d} href={`/painel/story?dia=${d}`} scroll={false} aria-current={d === day ? 'page' : undefined} className={cx('grid min-h-11 place-items-center rounded-[18px] px-4 font-medium first-letter:uppercase', d === day ? 'bg-bone text-ground' : 'bg-raise')}>{relative(d, today)}</Link>)}</nav><Story key={day} pro={{ id: pro.id, name: pro.name, photo: pro.photo }} services={services} times={times} day={day} today={today} /></> : <p className="rounded-[18px] bg-raise p-6 text-lg">Você ainda não aparece no site. O dono precisa marcar você como profissional que atende, com pelo menos um serviço.</p>}</>;
}
