import { BRAND } from '@/lib/brand';
import { mine, settings } from '@/lib/server/read';
import { clock } from '@/lib/util';

const safe = (s: string) => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params, b = await mine(token); if (!b || b.status === 'cancelado') return new Response('Horário não encontrado.', { status: 404 });
  const s = await settings(), at = (m: number) => new Date(`${b.day}T00:00:00-03:00`).getTime() + m * 6e4, utc = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${BRAND.name}//Agenda//PT`, 'BEGIN:VEVENT', `UID:${b.id}`, `DTSTAMP:${utc(Date.now())}`, `DTSTART:${utc(at(b.start))}`, `DTEND:${utc(at(b.start + b.minutes))}`, `SUMMARY:${safe(`${b.services.join(' e ')} na ${BRAND.name}`)}`, `DESCRIPTION:${safe(`Com ${b.pro}, às ${clock(b.start)}.`)}`, `LOCATION:${safe(`${s.address}, ${s.city}`)}`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', `DESCRIPTION:${safe(BRAND.name)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return new Response(lines.join('\r\n') + '\r\n', { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="horario.ics"', 'Cache-Control': 'private, no-store' } });
}
