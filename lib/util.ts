export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const money = (n: number) => 'R$\u00a0' + Math.round(n).toLocaleString('pt-BR');
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const slug = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const digits = (s: string) => s.replace(/\D/g, '');
export const first = (s: string) => s.split(' ')[0];

/** photos are Unsplash ids in the demo, or /fotos/<id> when someone uploads them */
const local = (photo: string) => photo.startsWith('/');
export const src = (photo: string, w: number) => (local(photo) ? photo : `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&q=75&w=${w}`);
export const srcSet = (photo: string) => (local(photo) ? undefined : [420, 720, 1080, 1600].map(w => `${src(photo, w)} ${w}w`).join(', '));

/* Days travel as "2026-12-29" and hours as minutes since midnight, always in the barbershop's time zone. */
export const ZONE = 'America/Sao_Paulo';
export function now() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute };
}
const utc = (day: string) => new Date(day + 'T12:00:00Z');
export const addDays = (day: string, n: number) => new Date(utc(day).getTime() + n * 864e5).toISOString().slice(0, 10);
export const weekdayOf = (day: string) => utc(day).getUTCDay();
export const validDay = (day: string) => /^\d{4}-\d{2}-\d{2}$/.test(day) && !isNaN(+utc(day)) && utc(day).toISOString().slice(0, 10) === day;
/** 570 → "9h30" for reading; 570 → "09:30" for time fields */
export const hour = (m: number) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const fromClock = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const length = (m: number) => (m < 60 ? `${m} min` : hour(m));
const fmt = (o: Intl.DateTimeFormatOptions) => { const f = new Intl.DateTimeFormat('pt-BR', { ...o, timeZone: 'UTC' }); return (day: string) => f.format(utc(day)).replace(/\./g, ''); };
export const longDate = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
export const shortDate = fmt({ day: 'numeric', month: 'short' });
export const weekShort = fmt({ weekday: 'short' });
export const dayNumber = (day: string) => +day.slice(8);
export const relative = (day: string, today: string) => (day === today ? 'hoje' : day === addDays(today, 1) ? 'amanhã' : `${weekShort(day)}, ${shortDate(day)}`);
export const WEEK = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const upper = (s: string) => s.replace(/^./, c => c.toUpperCase());

/** Brazilian numbers without the country code also open the right conversation */
export const whats = (phone: string, text = '') => { const n = digits(phone); return `https://wa.me/${n.length <= 11 ? '55' + n : n}${text ? '?text=' + encodeURIComponent(text) : ''}`; };

/** reduces a photo in the browser before sending; drawing it again also drops the location that phones write in the file */
export async function shrink(file: File, max = 1600): Promise<Blob> {
  const bmp = await createImageBitmap(file), k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = bmp.width * k; c.height = bmp.height * k; c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(Error('foto'))), 'image/jpeg', 0.82));
}
