import { Crew } from '@/components/owner';
import { enter } from '@/lib/server/page';
import { services, team } from '@/lib/server/read';
export default async function Page() { const u = await enter('Dono'), [people, list] = await Promise.all([team(), services()]); return <Crew people={people} services={list} me={u.id} />; }
