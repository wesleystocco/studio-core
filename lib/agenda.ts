/* The rules of the agenda, with no database and no clock: the site, the server and the tests use the same functions.
   Hours are minutes since midnight; a span goes from start (included) to end (not included). */
export type Span = { start: number; end: number };
export type Shift = Span & { weekday: number };
/** no start and no end: the whole day */
export type Block = { day: string; kind: 'fechado' | 'extra'; start: number | null; end: number | null };
export type Day = { day: string; shifts: Shift[]; blocks: Block[]; busy: Span[]; gap: number; after?: number };
export const STEP = 15;

const weekday = (day: string) => new Date(day + 'T12:00:00Z').getUTCDay();
const crosses = (a: Span, b: Span) => a.start < b.end && b.start < a.end;

export function merge(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const s of [...spans].sort((a, b) => a.start - b.start)) { const last = out.at(-1); if (last && s.start <= last.end) last.end = Math.max(last.end, s.end); else out.push({ start: s.start, end: s.end }); }
  return out;
}
function minus(spans: Span[], cut: Span): Span[] {
  return spans.flatMap(s => (!crosses(s, cut) ? [s] : [{ start: s.start, end: cut.start }, { start: cut.end, end: s.end }].filter(x => x.end > x.start)));
}
/** when the professional works on that day: week + extra hours - closed hours. Closing always wins. */
export function working({ day, shifts, blocks }: Pick<Day, 'day' | 'shifts' | 'blocks'>): Span[] {
  const wd = weekday(day), today = blocks.filter(b => b.day === day), closed = today.filter(b => b.kind === 'fechado');
  if (closed.some(b => b.start === null)) return [];
  const all = merge([...shifts.filter(s => s.weekday === wd), ...today.filter(b => b.kind === 'extra').map(b => ({ start: b.start!, end: b.end! }))]);
  return closed.reduce((spans, b) => minus(spans, { start: b.start!, end: b.end! }), all);
}
/** the pause between clients counts before and after each of them */
const open = (d: Day) => d.busy.reduce((spans, b) => minus(spans, { start: b.start - d.gap, end: b.end + d.gap }), working(d));

export const isFree = (d: Day, start: number, minutes: number) => start >= (d.after ?? 0) && open(d).some(s => start >= s.start && start + minutes <= s.end);
/** every start, in steps of 15 minutes, where the whole service fits */
export function free(d: Day, minutes: number): number[] {
  const out: number[] = [], after = d.after ?? 0;
  for (const s of open(d)) for (let t = Math.ceil(Math.max(s.start, after) / STEP) * STEP; t + minutes <= s.end; t += STEP) out.push(t);
  return out;
}
/** joins the free hours of several professionals; when two are free, the one with fewer clients that day takes it */
export function openings(team: (Day & { who: string })[], minutes: number): { t: number; who: string }[] {
  const best = new Map<number, string>();
  for (const d of [...team].sort((a, b) => a.busy.length - b.busy.length)) for (const t of free(d, minutes)) if (!best.has(t)) best.set(t, d.who);
  return [...best].map(([t, who]) => ({ t, who })).sort((a, b) => a.t - b.t);
}
/** the shop is open while someone is working */
export function shopHours(team: Pick<Day, 'day' | 'shifts' | 'blocks'>[], at: number): { open: boolean; until: number | null; next: number | null } {
  const spans = merge(team.flatMap(working)), now = spans.find(s => at >= s.start && at < s.end);
  return now ? { open: true, until: now.end, next: null } : { open: false, until: null, next: spans.find(s => s.start > at)?.start ?? null };
}
