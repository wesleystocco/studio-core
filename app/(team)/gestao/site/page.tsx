import { Exceptions } from '@/components/hours';
import { SiteForm } from '@/components/owner';
import { Head } from '@/components/panel';
import { isDemo } from '@/lib/server/db';
import { enter } from '@/lib/server/page';
import { exceptions, settings } from '@/lib/server/read';
import { now } from '@/lib/util';
export default async function Page() { await enter('Dono'); const [s, list] = await Promise.all([settings(), exceptions(null)]); return <><Head title="Site" text="O que aparece na página inicial e as regras de agendamento." /><SiteForm s={s} demo={isDemo()} /><h2 className="mb-1 mt-12 text-2xl font-semibold tracking-tight">Feriados e dias fechados</h2><p className="mb-4 text-soft">Vale para a equipe inteira.</p><Exceptions shop list={list} today={now().day} /></>; }
