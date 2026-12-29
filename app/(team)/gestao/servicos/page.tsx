import { Services } from '@/components/owner';
import { enter } from '@/lib/server/page';
import { services } from '@/lib/server/read';
export default async function Page() { await enter('Dono'); return <Services list={await services(true)} />; }
