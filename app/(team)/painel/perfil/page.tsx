import { Head, PasswordForm } from '@/components/panel';
import { Profile } from '@/components/profile';
import { enter } from '@/lib/server/page';
import { services, team } from '@/lib/server/read';
export default async function Page() { const u = await enter(), [people, list] = await Promise.all([team(), services()]), m = people.find(x => x.id === u.id)!; return <><Head title="Meus dados" text="É assim que os clientes conhecem você." /><Profile m={m} services={list} /><section className="mt-10 rounded-[18px] bg-raise p-5 sm:p-7"><h2 className="text-2xl font-semibold tracking-tight">Trocar senha</h2><PasswordForm /></section></>; }
