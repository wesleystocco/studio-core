'use server';
import { randomBytes, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isFree, merge } from './agenda';
import { REFS, STATUS, type Settings, type Status, type Work } from './types';
import { TOOL_IDS, type ToolId } from './tools';
import { addDays, digits, now, slug } from './util';
import { audit, closeOthers, closeSession, forget, getUser, ip, limit, need, openSession, Stop } from './server/auth';
import { insert, isDemo, q, tempPassword, tx, type Q } from './server/db';
import { demoRecords } from './server/demo';
import { day, email, id, minute, read, safe, text, who, type Fail } from './server/guard';
import { hash, matches } from './server/password';
import { able, calendar, HORIZON, mine, openDays, settings } from './server/read';
import { before, dropPhotos, fromHouse, setLook, sweep } from './server/refs';

/* Every function here can be called by anyone on the internet: each one checks who is asking and everything that was sent. */
const site = () => revalidatePath('/', 'layout');

/* ---------- entering and leaving ---------- */
let dummy: Promise<string> | undefined;
export async function login(_: Fail | null, form: FormData): Promise<Fail | null> {
  let to = ''; const r = await safe(async () => {
    const mail = String(form.get('email') ?? '').trim().toLowerCase().slice(0, 200), pass = String(form.get('password') ?? '').slice(0, 200), wait = 'Muitas tentativas. Espere 15 minutos e tente de novo.';
    if (!mail || !pass) throw new Stop('Preencha o e-mail e a senha.');
    await limit('login:ip:' + (await ip()), 40, 900, wait); await limit('login:' + mail, 8, 900, wait);
    const [u] = await q<{ id: string; password: string; role: string }>('select id, password, role from users where lower(email) = $1 and active', [mail]);
    /* an unknown e-mail costs the same time as a wrong password */
    if (!(await matches(pass, u?.password ?? (await (dummy ??= hash('nobody'))))) || !u) throw new Stop('E-mail ou senha não conferem.');
    await forget('login:' + mail); await openSession(u.id); await audit(u.id, 'entrou'); to = u.role === 'Dono' ? '/gestao' : '/painel'; return {};
  });
  if (to) redirect(to); return r as Fail;
}
export async function logout() { const u = await getUser(); await closeSession(); if (u) await audit(u.id, 'saiu'); redirect('/entrar'); }
export async function changePassword(old: string, next: string) {
  return safe(async () => {
    const u = await getUser(); if (!u) throw new Stop('Sua sessão terminou. Entre de novo.'); await limit('senha:' + u.id, 10, 900);
    const pass = read(z.string().min(10, 'Use pelo menos 10 caracteres.').max(200, 'Use até 200 caracteres.'), next), [r] = await q<{ password: string }>('select password from users where id = $1', [u.id]);
    if (!(await matches(String(old).slice(0, 200), r.password))) throw new Stop('A senha atual não confere.'); if (old === pass) throw new Stop('Escolha uma senha diferente da atual.');
    await q('update users set password = $2, must_change = false where id = $1', [u.id, await hash(pass)]); await closeOthers(u.id); await audit(u.id, 'trocou a senha'); site(); return { ok: true };
  });
}

/* ---------- what clients do ---------- */
const chosen = z.array(id).min(1, 'Escolha pelo menos um serviço.').max(6, 'Escolha até 6 serviços.').refine(l => new Set(l).size === l.length, 'Serviço repetido.');
const TAKEN = 'Alguém acabou de marcar esse horário. Escolha outro.';
export async function availability(v: { who?: string; services: string[]; token?: string }) {
  return safe(async () => {
    const d = read(z.object({ who: id.optional(), services: chosen, token: z.string().max(40).optional() }), v), old = d.token ? await mine(d.token) : null;
    return { days: await openDays(d.services, d.who, HORIZON, old ?? undefined) };
  });
}
/** Holds one professional's agenda until the end of the transaction. Whoever asks for the same person at the same moment waits here, and then reads the agenda already changed. */
async function claim(q: Q, pro: string, on: string, start: number, minutes: number, except = '') {
  await q('select 1 from users where id = $1 for update', [pro]);
  const at = await calendar([pro], on, on, q, except); if (!isFree(at(pro, on), start, minutes)) throw new Stop(TAKEN);
}
const inReach = (on: string) => { const t = now().day; if (on < t || on >= addDays(t, HORIZON)) throw new Stop('Escolha um dia dentro dos próximos 30 dias.'); };

const photo = z.string().regex(/^(\/fotos\/[0-9a-f-]{36}|\d{10,13}-[0-9a-f]{12})$/, 'Foto inválida.');
const cutName = z.string().trim().max(60, 'Use até 60 letras no nome do corte.');
/** what the client tells before sitting down; the photos from their phone go apart, after the booking exists */
const wanted = { cut: cutName, note: z.string().trim().max(240, 'Use até 240 letras nos detalhes.'), house: z.array(photo).max(REFS, `Escolha até ${REFS} fotos.`) };
export async function book(v: { who: string; services: string[]; day: string; start: number; name: string; phone: string; cut: string; note: string; house: string[] }) {
  return safe(async () => {
    const d = read(z.object({ ...who, ...wanted, who: id, services: chosen, day, start: minute }), v); inReach(d.day);
    await limit('marcar:' + (await ip()), 20, 3600, 'Você já fez vários pedidos. Tente de novo em uma hora.');
    const { people, chosen: list, minutes, price } = await able(d.services, d.who); if (!people.length || list.length !== d.services.length) throw new Stop('Este profissional não faz esse serviço. Escolha outro.');
    const token = randomBytes(24).toString('base64url'), phone = digits(d.phone), refs = await fromHouse(d.house); await sweep();
    await tx(async q => {
      /* the same phone sending two requests at once also waits in line */
      await q('select pg_advisory_xact_lock(hashtext($1))', ['tel:' + phone]); const t = now();
      const [{ n }] = await q<{ n: number }>(`select count(*)::int as n from bookings where phone = $1 and status = 'marcado' and source = 'site' and (day > $2 or (day = $2 and start_min > $3))`, [phone, t.day, t.min]);
      if (n >= 2) throw new Stop('Este celular já tem 2 horários marcados. Cancele um deles ou fale com a gente.');
      await claim(q, d.who, d.day, d.start, minutes);
      await insert(q, 'bookings', { id: randomUUID(), token, user_id: d.who, day: d.day, start_min: d.start, minutes, price, services: list.map(s => s.name), service_ids: list.map(s => s.id), name: d.name, phone, cut: d.cut, note: d.note, refs: JSON.stringify(refs), consent_at: new Date() });
    });
    site(); return { token };
  });
}
async function own(token: string) {
  const b = await mine(String(token)); if (!b) throw new Stop('Não encontrei este horário.'); if (b.status !== 'marcado') throw new Stop('Este horário não pode mais ser mudado.');
  if (b.late) throw new Stop('Falta pouco tempo para o seu horário. Fale com a gente pelo WhatsApp.'); return b;
}
export async function cancelMine(token: string) { return safe(async () => { await limit('mudar:' + (await ip()), 30, 3600); const b = await own(token); await q(`update bookings set status = 'cancelado' where id = $1 and status = 'marcado'`, [b.id]); await dropPhotos(b.id); site(); return { ok: true }; }); }
export async function saveLook(token: string, v: { cut: string; note: string; house: string[] }) {
  return safe(async () => { await limit('mudar:' + (await ip()), 30, 3600); const d = read(z.object(wanted), v), b = await before(token); await setLook(b.id, { ...d, house: await fromHouse(d.house) }); site(); return { ok: true }; });
}
export async function moveMine(token: string, v: { day: string; start: number }) {
  return safe(async () => {
    await limit('mudar:' + (await ip()), 30, 3600); const d = read(z.object({ day, start: minute }), v), b = await own(token); inReach(d.day);
    await tx(async q => { await claim(q, b.who, d.day, d.start, b.minutes, b.id); if (!(await q(`update bookings set day = $2, start_min = $3 where id = $1 and status = 'marcado' returning id`, [b.id, d.day, d.start])).length) throw new Stop('Este horário não pode mais ser mudado.'); });
    site(); return { ok: true };
  });
}

/* ---------- the professional's panel ---------- */
export async function setStatus(bid: string, status: Status) {
  return safe(async () => {
    const u = await need(), s = read(z.enum(Object.keys(STATUS) as [Status, ...Status[]]), status), b = read(id, bid);
    await tx(async q => {
      const [row] = await q<{ user_id: string; status: Status; day: string; start_min: number; minutes: number }>(`select user_id, status, to_char(day, 'YYYY-MM-DD') as day, start_min, minutes from bookings where id = $1 ${u.role === 'Dono' ? '' : 'and user_id = $2'}`, u.role === 'Dono' ? [b] : [b, u.id]);
      if (!row) throw new Stop('Este horário não está na sua agenda.');
      if (row.status === 'cancelado' && s !== 'cancelado') { await q('select 1 from users where id = $1 for update', [row.user_id]); await clash(q, row.user_id, row.day, row.start_min, row.minutes, b); }
      await q('update bookings set status = $2 where id = $1', [b, s]);
    });
    await audit(u.id, 'mudou horário', b, s); site(); return { ok: true };
  });
}
/** the professional may go beyond the week or skip the pause, but never two clients at once */
async function clash(q: Q, pro: string, on: string, start: number, minutes: number, except = '') {
  const [b] = await q<{ name: string }>(`select name from bookings where user_id = $1 and day = $2 and status <> 'cancelado' and id <> $5 and start_min < $3::int + $4::int and start_min + minutes > $3::int`, [pro, on, start, minutes, except]);
  if (b) throw new Stop(`Esse horário bate com o de ${b.name}.`);
}
export async function walkIn(v: { who?: string; services: string[]; day: string; start: number; name: string; phone: string; cut: string }) {
  return safe(async () => {
    const u = await need(), d = read(z.object({ who: id.optional(), services: chosen, day, start: minute, name: z.string().trim().max(80), phone: z.string().max(25), cut: cutName }), v), pro = u.role === 'Dono' && d.who ? d.who : u.id;
    const list = await q<{ id: string; name: string; minutes: number; price: number }>('select id, name, minutes, price from services where id = any($1) and active order by position', [d.services]); if (list.length !== d.services.length) throw new Stop('Escolha o serviço de novo.');
    if (!(await q('select 1 from users where id = $1 and active and attends', [pro])).length) throw new Stop('Este profissional não está atendendo.');
    const minutes = list.reduce((n, s) => n + s.minutes, 0); if (d.start + minutes > 1440) throw new Stop('O atendimento passaria da meia-noite.');
    await tx(async q => { await q('select 1 from users where id = $1 for update', [pro]); await clash(q, pro, d.day, d.start, minutes); await insert(q, 'bookings', { id: randomUUID(), token: randomBytes(24).toString('base64url'), user_id: pro, day: d.day, start_min: d.start, minutes, price: list.reduce((n, s) => n + s.price, 0), services: list.map(s => s.name), service_ids: list.map(s => s.id), name: d.name || 'Cliente sem nome', phone: digits(d.phone), cut: d.cut, source: 'encaixe' }); });
    site(); return { ok: true };
  });
}
const spanCheck = z.object({ start: minute, end: minute }).refine(s => s.end > s.start, 'O fim precisa ser depois do começo.');
/** clients already booked who would be left outside the new hours: nothing is cancelled, the panel only warns */
async function outside(pro: string) {
  const t = now().day, end = addDays(t, HORIZON), list = await q<{ id: string; day: string; start: number; minutes: number; name: string; source: string }>(`select id, to_char(day, 'YYYY-MM-DD') as day, start_min as start, minutes, name, source from bookings where user_id = $1 and day between $2 and $3 and status = 'marcado' order by day, start_min`, [pro, t, end]);
  const { working } = await import('./agenda'), at = await calendar([pro], t, end); return list.filter(b => !working(at(pro, b.day)).some(s => b.start >= s.start && b.start + b.minutes <= s.end));
}
const brief = (l: { name: string; day: string; start: number }[]) => l.map(({ name, day, start }) => ({ name, day, start }));
export async function saveWeek(v: { weekday: number; start: number; end: number }[]) {
  return safe(async () => {
    const u = await need(), list = read(z.array(spanCheck.and(z.object({ weekday: z.int().min(0).max(6) }))).max(28), v);
    const clean = [0, 1, 2, 3, 4, 5, 6].flatMap(weekday => merge(list.filter(s => s.weekday === weekday)).map(s => ({ ...s, weekday })));
    await tx(async q => { await q('select 1 from users where id = $1 for update', [u.id]); await q('delete from shifts where user_id = $1', [u.id]); for (const s of clean) await insert(q, 'shifts', { user_id: u.id, weekday: s.weekday, start_min: s.start, end_min: s.end }); });
    site(); /* who was squeezed in outside the hours is there on purpose */
    return { ok: true, outside: brief((await outside(u.id)).filter(b => b.source === 'site')) };
  });
}
export async function addException(v: { shop?: boolean; day: string; kind: 'fechado' | 'extra'; start: number | null; end: number | null; reason: string }) {
  return safe(async () => {
    const d = read(z.object({ shop: z.boolean().optional(), day, kind: z.enum(['fechado', 'extra']), start: minute.nullable(), end: minute.nullable(), reason: z.string().trim().max(60, 'Use até 60 letras.') }), v), u = await need(d.shop ? 'Dono' : undefined);
    if (d.day < now().day) throw new Stop('Escolha um dia a partir de hoje.'); if ((d.start === null) !== (d.end === null) || (d.kind === 'extra' && d.start === null)) throw new Stop('Preencha o começo e o fim.'); if (d.start !== null) read(spanCheck, d);
    await insert(q, 'exceptions', { id: randomUUID(), user_id: d.shop ? null : u.id, day: d.day, kind: d.kind, start_min: d.start, end_min: d.end, reason: d.reason }); await audit(u.id, 'mudou a agenda', d.day, d.kind);
    const people = d.shop ? (await q<{ id: string }>('select id from users where active and attends')).map(x => x.id) : [u.id]; site();
    return { ok: true, outside: d.kind === 'extra' ? [] : brief((await Promise.all(people.map(outside))).flat().filter(b => b.day === d.day && b.start < (d.end ?? 1440) && b.start + b.minutes > (d.start ?? 0))) };
  });
}
export async function removeException(eid: string) { return safe(async () => { const u = await need(); await q(`delete from exceptions where id = $1 and (user_id = $2 ${u.role === 'Dono' ? 'or user_id is null' : ''})`, [read(id, eid), u.id]); site(); return { ok: true }; }); }
export async function saveProfile(v: { name: string; title: string; bio: string; phone: string; instagram: string; skills: string[]; photo: string | null; works: Work[] }) {
  return safe(async () => {
    const u = await need(), d = read(z.object({ ...who, title: z.string().trim().max(40, 'Use até 40 letras na função.'), bio: z.string().trim().max(240, 'Use até 240 letras na apresentação.'), instagram: z.string().trim().max(31).transform(s => s.replace(/^@/, '')).refine(s => /^[\w.]*$/.test(s), 'Confira o usuário do Instagram.'), skills: z.array(z.string().trim().min(1).max(24)).max(6, 'Escolha até 6 especialidades.'), photo: photo.nullable(), works: z.array(z.object({ photo, service: z.union([id, z.literal('')]), note: z.string().trim().max(50, 'Use até 50 letras no nome do trabalho.') })).max(24, 'Use até 24 fotos.') }), v);
    await q('update users set name = $2, title = $3, bio = $4, phone = $5, instagram = $6, skills = $7, photo = $8, works = $9 where id = $1', [u.id, d.name, d.title, d.bio, digits(d.phone), d.instagram, d.skills, d.photo, JSON.stringify(d.works)]); site(); return { ok: true };
  });
}

/* ---------- the owner ---------- */
const reais = z.int('Confira o preço.').min(0, 'Confira o preço.').max(100000, 'Confira o preço.');
export async function saveService(v: { id?: string; name: string; about: string; detail: string; tools: ToolId[]; minutes: number; price: number; active: boolean }) {
  return safe(async () => {
    const u = await need('Dono'), d = read(z.object({ id: id.optional(), name: text(2, 40, 'Dê um nome de 2 a 40 letras.'), about: z.string().trim().max(120, 'Use até 120 letras na descrição.'), detail: z.string().trim().max(500, 'Use até 500 letras na explicação.'), tools: z.array(z.enum(TOOL_IDS)).max(4), minutes: z.int('Confira a duração.').min(5, 'A duração mínima é de 5 minutos.').max(480, 'A duração máxima é de 8 horas.'), price: reais, active: z.boolean() }), v);
    if (d.id) await q('update services set name = $2, about = $3, minutes = $4, price = $5, active = $6, detail = $7, tools = $8 where id = $1', [d.id, d.name, d.about, d.minutes, d.price, d.active, d.detail, d.tools]);
    else await tx(async q => { const sid = `${slug(d.name) || 'servico'}-${randomBytes(3).toString('hex')}`; await insert(q, 'services', { id: sid, name: d.name, about: d.about, detail: d.detail, tools: d.tools, minutes: d.minutes, price: d.price }); /* a new service starts with everyone; the owner unticks who does not do it */ await q('insert into user_services select id, $1 from users where attends and active', [sid]); });
    await audit(u.id, 'salvou serviço', d.name); site(); return { ok: true };
  });
}
export async function setDoes(member: string, service: string, on: boolean) {
  return safe(async () => { await need('Dono'); const a = [read(id, member), read(id, service)]; await q(on === true ? 'insert into user_services values ($1, $2) on conflict do nothing' : 'delete from user_services where user_id = $1 and service_id = $2', a); site(); return { ok: true }; });
}
export async function addMember(v: { name: string; email: string; phone: string; title: string }) {
  return safe(async () => {
    const u = await need('Dono'), d = read(z.object({ ...who, email, title: z.string().trim().max(40) }), v); if ((await q('select 1 from users where lower(email) = $1', [d.email])).length) throw new Stop('Já existe alguém com esse e-mail.');
    const base = slug(d.name).slice(0, 40) || 'profissional', used = new Set((await q<{ id: string }>('select id from users where id like $1', [base + '%'])).map(x => x.id)); let uid = base; for (let i = 2; used.has(uid); i++) uid = `${base}-${i}`;
    const password = tempPassword(); await insert(q, 'users', { id: uid, name: d.name, email: d.email, phone: digits(d.phone), title: d.title || 'Barbeiro', password: await hash(password), must_change: true, role: 'Profissional' });
    await q('insert into user_services select $1, id from services where active', [uid]); await audit(u.id, 'cadastrou profissional', uid); site(); return { password };
  });
}
export async function setMember(member: string, field: 'active' | 'attends', on: boolean) {
  return safe(async () => {
    const u = await need('Dono'), m = read(id, member), f = read(z.enum(['active', 'attends']), field); if (f === 'active' && m === u.id) throw new Stop('Você não pode desativar o próprio acesso.');
    await q(`update users set ${f} = $2 where id = $1`, [m, on === true]); if (f === 'active' && !on) await q('delete from sessions where user_id = $1', [m]); await audit(u.id, `${on ? 'ligou' : 'desligou'} ${f}`, m); site(); return { ok: true };
  });
}
export async function resetPassword(member: string) {
  return safe(async () => { const u = await need('Dono'), m = read(id, member); if (m === u.id) throw new Stop('Troque a sua senha em Meus dados.'); const password = tempPassword(); if (!(await q('update users set password = $2, must_change = true where id = $1 returning id', [m, await hash(password)])).length) throw new Stop('Não encontrei esta pessoa.'); await q('delete from sessions where user_id = $1', [m]); await audit(u.id, 'gerou nova senha', m); return { password }; });
}
export async function saveSite(v: Settings) {
  return safe(async () => {
    const u = await need('Dono'), d = read(z.object({
      phrase: text(3, 40, 'Escreva uma frase de 3 a 40 letras.'), concept: text(3, 70, 'Escreva um título de 3 a 70 letras para o conceito.'), about: text(20, 700, 'Escreva de 20 a 700 letras sobre a barbearia.'), tips: z.string().trim().max(400, 'Use até 400 letras em Antes de vir.'), front: photo, notice: z.string().trim().max(90, 'Use até 90 letras no aviso.'), address: text(3, 120, 'Escreva o endereço.'), city: text(2, 60, 'Escreva a cidade.'),
      map: z.url('Cole o link do mapa.').max(500).refine(s => s.startsWith('https://'), 'O link do mapa precisa começar com https://'), phone: who.phone.transform(digits), instagram: z.string().trim().max(31).transform(s => s.replace(/^@/, '')).refine(s => /^[\w.]*$/.test(s), 'Confira o usuário do Instagram.'),
      photos: z.array(photo).max(8, 'Use até 8 fotos do espaço.'), cover: photo, people: photo, craft: photo, chair: photo, gap: z.int().min(0).max(60, 'O intervalo vai até 60 minutos.'), cancelHours: z.int().min(0).max(72, 'O prazo vai até 72 horas.'),
    }), v);
    await tx(async q => { for (const [k, x] of Object.entries(d)) await q('insert into settings values ($1, $2) on conflict (key) do update set value = excluded.value', [k, JSON.stringify(x)]); }); await audit(u.id, 'mudou o site'); site(); return { ok: true };
  });
}
export async function resetDemo() { return safe(async () => { const u = await need('Dono'); if (!isDemo()) throw new Stop('Disponível só na demonstração.'); await tx(q => demoRecords(q, insert)); await audit(u.id, 'recomeçou a demonstração'); site(); return { ok: true }; }); }
