import 'server-only';
import { openings, shopHours, type Day } from '../agenda';
import { DEFAULTS, type Booking, type Exception, type Member, type Opening, type Pro, type Service, type Settings, type Shot, type Week } from '../types';
import { addDays, now } from '../util';
import type { User } from './auth';
import { isDemo, q as run, type Q } from './db';

const PRO = `u.id, u.name, u.title, u.bio, u.skills, u.photo, u.works, u.instagram, coalesce((select array_agg(s.service_id) from user_services s join services v on v.id = s.service_id and v.active where s.user_id = u.id), '{}') as services`;
const DAY = (c: string) => `to_char(${c}, 'YYYY-MM-DD')`;

export async function settings(q: Q = run): Promise<Settings> {
  const saved = Object.fromEntries((await q<{ key: string; value: string }>('select key, value from settings')).map(r => [r.key, JSON.parse(r.value)]));
  return { ...DEFAULTS, ...saved };
}
export const services = (all = false) => run<Service>(`select id, name, about, detail, tools, minutes, price, active from services ${all ? '' : 'where active'} order by position`);
/** who appears on the site: active, seeing clients and with at least one service */
export const pros = async () => (await run<Pro>(`select ${PRO} from users u where u.active and u.attends order by u.created_at, u.name`)).filter(p => p.services.length);
export const team = () => run<Member>(`select ${PRO}, u.email, u.phone, u.role, u.active, u.attends from users u order by u.created_at, u.name`);

/** the portfolio: one photo of each professional at a time, so nobody takes over the page */
export function portfolio(people: Pro[], list: Service[]): Shot[] {
  const name = new Map(list.map(s => [s.id, s.name])), most = Math.max(0, ...people.map(p => p.works.length)), shots: Shot[] = [];
  for (let i = 0; i < most; i++) for (const p of people) { const w = p.works[i]; if (w) shots.push({ ...w, who: p.id, by: p.name, kind: name.get(w.service) ?? '', bookable: name.has(w.service) && p.services.includes(w.service) }); }
  return shots;
}
/** everything that decides the free hours of these people between two days */
export async function calendar(who: string[], from: string, to: string, q: Q = run, except = '') {
  const [shifts, blocks, busy, { gap }] = await Promise.all([
    q<{ who: string; weekday: number; start: number; end: number }>('select user_id as who, weekday, start_min as start, end_min as "end" from shifts where user_id = any($1)', [who]),
    q<{ who: string | null; day: string; kind: 'fechado' | 'extra'; start: number | null; end: number | null }>(`select user_id as who, ${DAY('day')} as day, kind, start_min as start, end_min as "end" from exceptions where day between $2 and $3 and (user_id is null or user_id = any($1))`, [who, from, to]),
    q<{ who: string; day: string; start: number; end: number }>(`select user_id as who, ${DAY('day')} as day, start_min as start, start_min + minutes as "end" from bookings where day between $2 and $3 and user_id = any($1) and status <> 'cancelado' and id <> $4`, [who, from, to, except]),
    settings(q),
  ]);
  const t = now();
  return (id: string, day: string): Day & { who: string } => ({
    who: id, day, gap, shifts: shifts.filter(s => s.who === id), blocks: blocks.filter(b => !b.who || b.who === id), busy: busy.filter(b => b.who === id && b.day === day),
    /* nobody arrives in less than 20 minutes */
    after: day < t.day ? 1440 : day === t.day ? t.min + 20 : 0,
  });
}
export const HORIZON = 30;
/** who can do everything the client chose */
export async function able(ids: string[], who?: string) {
  const list = await services(), chosen = list.filter(s => ids.includes(s.id)), people = (await pros()).filter(p => (!who || p.id === who) && ids.every(i => p.services.includes(i)));
  return { chosen, people, minutes: chosen.reduce((n, s) => n + s.minutes, 0), price: chosen.reduce((n, s) => n + s.price, 0) };
}
export async function openDays(ids: string[], who?: string, days = HORIZON, moving?: Pick<Booking, 'id' | 'who' | 'minutes'>): Promise<Opening[]> {
  const from = now().day, except = moving?.id ?? ''; let people: { id: string }[], minutes: number;
  /* who moves a booking keeps the length agreed on, even if the service changed since then */
  if (moving) { people = (await pros()).filter(p => p.id === moving.who); minutes = moving.minutes; } else { const a = await able(ids, who); if (a.chosen.length !== ids.length) return []; people = a.people; minutes = a.minutes; }
  if (!people.length) return [];
  const at = await calendar(people.map(p => p.id), from, addDays(from, days), run, except);
  return Array.from({ length: days }, (_, i) => addDays(from, i)).map(day => ({ day, times: openings(people.map(p => at(p.id, day)), minutes) }));
}

export type Home = { settings: Settings; services: Service[]; pros: (Pro & { next: { day: string; t: number } | null })[]; status: { open: boolean; until: number | null; next: number | null }; next: { day: string; t: number } | null; week: { weekday: number; spans: { start: number; end: number }[] }[]; today: string; demo: boolean };
/** all the front page needs, in one reading */
export async function home(): Promise<Home> {
  const [conf, list, people] = await Promise.all([settings(), services(), pros()]), t = now(), ids = people.map(p => p.id), at = await calendar(ids, t.day, addDays(t.day, 14));
  const next = (id: string) => { const p = people.find(x => x.id === id)!, shortest = Math.min(...list.filter(s => p.services.includes(s.id)).map(s => s.minutes)); for (let i = 0; i < 14; i++) { const day = addDays(t.day, i), [o] = openings([at(id, day)], shortest); if (o) return { day, t: o.t }; } return null; };
  const withNext = people.map(p => ({ ...p, next: next(p.id) })), soon = withNext.map(p => p.next).filter(n => n !== null).sort((a, b) => a.day.localeCompare(b.day) || a.t - b.t)[0] ?? null;
  const { merge } = await import('../agenda'), shifts = ids.flatMap(id => at(id, t.day).shifts);
  return { settings: conf, services: list, pros: withNext, status: shopHours(ids.map(id => at(id, t.day)), t.min), next: soon, today: t.day, demo: isDemo(), week: [1, 2, 3, 4, 5, 6, 0].map(weekday => ({ weekday, spans: merge(shifts.filter(s => s.weekday === weekday)) })) };
}

const BOOK = `b.id, b.user_id as who, ${DAY('b.day')} as day, b.start_min as start, b.minutes, b.price, b.services, b.name, b.phone, b.status, b.source, b.cut, b.note, b.refs`;
/** a professional receives only what is theirs; the owner receives everything */
export const bookings = (u: User, from: string, to: string, all = false) => run<Booking>(`select ${BOOK} from bookings b where b.day between $1 and $2 ${all && u.role === 'Dono' ? '' : 'and b.user_id = $3'} order by b.day, b.start_min`, all && u.role === 'Dono' ? [from, to] : [from, to, u.id]);
export const weekOf = (id: string) => run<Week[number]>('select weekday, start_min as start, end_min as "end" from shifts where user_id = $1 order by weekday, start_min', [id]);
export const exceptions = (id: string | null) => run<Exception>(`select id, user_id as who, ${DAY('day')} as day, kind, start_min as start, end_min as "end", reason from exceptions where day >= $1 and (user_id is null ${id ? 'or user_id = $2' : ''}) order by day, start_min nulls first`, id ? [now().day, id] : [now().day]);

export type Mine = Booking & { pro: string; photo: string | null; token: string; ids: string[]; late: boolean };
/** the client's own page: found only by the secret link */
export async function mine(token: string): Promise<Mine | null> {
  if (!/^[\w-]{32}$/.test(token)) return null;
  const [b] = await run<Omit<Mine, 'late'>>(`select ${BOOK}, b.token, b.service_ids as ids, u.name as pro, u.photo from bookings b join users u on u.id = b.user_id where b.token = $1`, [token]); if (!b) return null;
  const { cancelHours } = await settings(), t = now(), left = (Date.parse(b.day) - Date.parse(t.day)) / 6e4 + b.start - t.min;
  return { ...b, late: left < cancelHours * 60 };
}

/** today's free starts for the picture that goes to the stories */
export async function freeOn(id: string, day: string) {
  const p = (await pros()).find(x => x.id === id), list = (await services()).filter(s => p?.services.includes(s.id)); if (!p || !list.length) return { pro: null, services: [], times: {} as Record<string, number[]> };
  const at = await calendar([id], day, day); return { pro: p, services: list, times: Object.fromEntries(list.map(s => [s.id, openings([at(id, day)], s.minutes).map(o => o.t)])) };
}

export type Report = { people: { id: string; name: string; done: number; missed: number; cancelled: number; money: number }[]; hours: { start: number; n: number }[]; services: { name: string; n: number }[] };
export async function report(from: string, to: string): Promise<Report> {
  const [people, hours, sold] = await Promise.all([
    run<Report['people'][number]>(`select u.id, u.name, count(b.id) filter (where b.status = 'atendido')::int as done, count(b.id) filter (where b.status = 'faltou')::int as missed, count(b.id) filter (where b.status = 'cancelado')::int as cancelled, coalesce(sum(b.price) filter (where b.status = 'atendido'), 0)::int as money from users u left join bookings b on b.user_id = u.id and b.day between $1 and $2 where u.attends or b.id is not null group by u.id, u.name, u.created_at order by u.created_at`, [from, to]),
    run<{ start: number; n: number }>(`select (start_min / 60) * 60 as start, count(*)::int as n from bookings where day between $1 and $2 and status <> 'cancelado' group by 1 order by n desc, 1 limit 5`, [from, to]),
    run<{ name: string; n: number }>(`select s as name, count(*)::int as n from bookings, unnest(services) s where day between $1 and $2 and status = 'atendido' group by 1 order by n desc, 1 limit 5`, [from, to]),
  ]);
  return { people, hours, services: sold };
}
