'use client';
import { useState } from 'react';
import Link from 'next/link';
import { saveProfile } from '@/lib/actions';
import type { Member, Service, Work } from '@/lib/types';
import { btn } from './btn';
import { useSend } from './panel';
import { PhotoPicker } from './photos';
import { Photo } from './motion';
import { Field, PhoneInput, toast } from './ui';

export function Profile({ m, services }: { m: Member; services: Service[] }) {
  const [v, set] = useState({ name: m.name, title: m.title, bio: m.bio, phone: m.phone, instagram: m.instagram, skills: m.skills.join(', '), photo: m.photo, works: m.works }), { busy, send } = useSend(), put = (p: Partial<typeof v>) => set(o => ({ ...o, ...p }));
  const work = (photo: string, p: Partial<Work>) => set(o => ({ ...o, works: o.works.map(w => (w.photo === photo ? { ...w, ...p } : w)) }));
  const link = () => { const url = `${location.origin}/barbeiro/${m.id}`; navigator.clipboard.writeText(url).then(() => toast('Link copiado.'), () => toast(url)); };
  return (
    <form className="grid gap-6 rounded-[18px] bg-raise p-5 sm:p-7" onSubmit={e => { e.preventDefault(); send(() => saveProfile({ ...v, skills: v.skills.split(',').map(s => s.trim()).filter(Boolean) }), 'Dados salvos.'); }}>
      {m.attends && <div className="flex flex-wrap gap-3"><button type="button" className={btn('bone')} onClick={link}>Copiar meu link</button><Link href={`/barbeiro/${m.id}`} className={btn('line')}>Ver minha página</Link></div>}
      <div className="grid items-center gap-5 sm:grid-cols-[140px_1fr]">{v.photo ? <Photo photo={v.photo} alt="Sua foto" sizes="140px" className="aspect-[4/5] w-35 rounded-[18px]" /> : <span className="grid aspect-[4/5] w-35 place-items-center rounded-[18px] bg-ground text-soft">Sem foto</span>}<PhotoPicker max={1} value={v.photo ? [v.photo] : []} onChange={f => set(o => ({ ...o, photo: f(o.photo ? [o.photo] : [])[0] ?? null }))} label={v.photo ? 'Trocar foto' : 'Escolher foto'} /></div>
      <div className="grid gap-5 sm:grid-cols-2"><Field label="Nome"><input className="field" required maxLength={80} value={v.name} onChange={e => put({ name: e.target.value })} /></Field><Field label="Função"><input className="field" maxLength={40} value={v.title} placeholder="Barbeiro" onChange={e => put({ title: e.target.value })} /></Field><Field label="WhatsApp" hint="Só a equipe vê."><PhoneInput required value={v.phone} onChange={phone => put({ phone })} /></Field><Field label="Instagram" hint="Só o usuário, sem o link."><input className="field" maxLength={31} autoCapitalize="none" value={v.instagram} onChange={e => put({ instagram: e.target.value })} /></Field></div>
      <Field label="Especialidades" hint="Até 6, separadas por vírgula."><input className="field" value={v.skills} placeholder="Degradê, barba, navalha" onChange={e => put({ skills: e.target.value })} /></Field>
      <Field label="Apresentação" hint={`${v.bio.length} de 240 letras`}><textarea className="field min-h-28" maxLength={240} value={v.bio} onChange={e => put({ bio: e.target.value })} /></Field>
      <div><p className="font-medium">Seu portfólio</p><p className="mb-3 text-sm text-soft">As primeiras fotos aparecem na página inicial. Arraste para mudar a ordem.</p><PhotoPicker max={24} value={v.works.map(w => w.photo)} onChange={f => set(o => ({ ...o, works: f(o.works.map(w => w.photo)).map(photo => o.works.find(w => w.photo === photo) ?? { photo, service: services[0]?.id ?? '', note: '' }) }))} label="Escolher fotos" extra={photo => { const w = v.works.find(x => x.photo === photo)!; return <div className="grid gap-2 sm:grid-cols-[1fr_180px]"><input className="field !min-h-11 !px-3 !py-2" aria-label="Nome do trabalho" placeholder="Ex.: degradê com risca" maxLength={50} value={w.note} onChange={e => work(photo, { note: e.target.value })} /><select className="field !min-h-11 !py-2" aria-label="Serviço" value={w.service} onChange={e => work(photo, { service: e.target.value })}><option value="">Sem serviço</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>; }} /></div>
      <button disabled={busy} className={btn('main', 'justify-self-start')}>Salvar dados</button>
    </form>
  );
}
