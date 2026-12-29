import 'server-only';
import { randomBytes, randomUUID } from 'node:crypto';
import { free, type Shift } from '../agenda';
import { addDays, now, weekdayOf } from '../util';
import type { Q } from './db';

/* Fictional people, prices and appointments. Photos: Unsplash. */
export const TEAM = [
  { id: 'caio', name: 'Caio Menezes', role: 'Dono', title: 'Fundador e barbeiro', photo: '1553521041-d168abd31de3', phone: '11900000001', bio: 'Abriu a casa para cortar sem pressa. Tesoura, navalha e conversa boa.', skills: ['Tesoura', 'Navalha', 'Corte clássico'], works: [
    { photo: '1562004760-aceed7bb0fe3', service: 'corte', note: 'Topete na tesoura' },
    { photo: '1480455624313-e29b44bbfde1', service: 'corte', note: 'Clássico penteado para trás' },
    { photo: '1599011176306-4a96f1516d4d', service: 'barba', note: 'Barba alinhada na tesoura' },
    { photo: '1582771498000-8ad44e6c84db', service: 'corte', note: 'Volume alto, lateral baixa' },
    { photo: '1599834562135-b6fc90e642ca', service: 'corte', note: 'Corte social com textura' },
  ] },
  { id: 'davi', name: 'Davi Rocha', role: 'Profissional', title: 'Barbeiro', photo: '1585581905588-9e91f63bdd47', phone: '11900000002', bio: 'Degradê limpo e contorno no detalhe. Cada passagem de máquina tem motivo.', skills: ['Degradê', 'Contorno', 'Freestyle'], works: [
    { photo: '1568339434343-2a640a1a9946', service: 'corte', note: 'Degradê com risca' },
    { photo: '1589985494639-69e60c82cab2', service: 'corte', note: 'Degradê alto' },
    { photo: '1599351431202-1e0f0137899a', service: 'acabamento', note: 'Contorno na navalha' },
    { photo: '1640301133543-41fe25ad6450', service: 'corte', note: 'Militar com degradê' },
    { photo: '1772442088712-df1780cbb709', service: 'corte', note: 'Máquina baixa' },
  ] },
  { id: 'nina', name: 'Nina Prado', role: 'Profissional', title: 'Barbeira e colorista', photo: '1602982903808-29f783644d21', phone: '11900000003', bio: 'Cor, textura e cachos. Estuda o fio antes de escolher a tesoura.', skills: ['Platinado', 'Cachos', 'Textura'], works: [
    { photo: '1571116977104-6830ee1aaa6b', service: 'platinado', note: 'Platinado com volume' },
    { photo: '1522075469751-3a6694fb2f61', service: 'corte', note: 'Cachos definidos' },
    { photo: '1636369410360-c0ddc1714c24', service: 'platinado', note: 'Platinado curto' },
    { photo: '1625333899639-2c78e039f51d', service: 'corte', note: 'Cachos na altura certa' },
    { photo: '1623082574085-157d955f1d35', service: 'platinado', note: 'Platinado natural' },
  ] },
  { id: 'icaro', name: 'Ícaro Lima', role: 'Profissional', title: 'Especialista em barba', photo: '1677543167033-af3c688aa4df', phone: '11900000004', bio: 'Toalha quente, espuma no pincel e barba desenhada na navalha.', skills: ['Barba', 'Toalha quente', 'Visagismo'], works: [
    { photo: '1630827020718-3433092696e7', service: 'barba', note: 'Barba cheia desenhada' },
    { photo: '1552058544-f2b08422138a', service: 'barba', note: 'Barba longa com bigode' },
    { photo: '1788328155052-e02abe9ba983', service: 'acabamento', note: 'Contorno da testa' },
    { photo: '1527082395-e939b847da0d', service: 'barba', note: 'Barba longa alinhada' },
    { photo: '1517832606299-7ae9b720a186', service: 'barba', note: 'Barba na tesoura' },
  ] },
];
const SERVICES = [
  { id: 'corte', name: 'Corte', tools: ['tesoura', 'pente'], about: 'Lavagem, corte na tesoura ou máquina e finalização.', detail: 'Começa com uma conversa e a lavagem. O corte é feito na tesoura, na máquina ou nas duas, conforme o cabelo. No fim, finalização e dica de como arrumar em casa.', minutes: 40, price: 60 },
  { id: 'barba', name: 'Barba', tools: ['pincel', 'navalha'], about: 'Toalha quente, espuma no pincel e navalha.', detail: 'Toalha quente para abrir os poros, espuma feita no pincel e navalha com lâmina nova a cada cliente. Termina com toalha fria e hidratação.', minutes: 30, price: 45 },
  { id: 'acabamento', name: 'Acabamento', tools: ['navalha', 'pente'], about: 'Contorno e nuca, para segurar o corte por mais tempo.', detail: 'Contorno, costeleta e nuca limpos na navalha. Para quem quer chegar inteiro até o próximo corte.', minutes: 15, price: 25 },
  { id: 'sobrancelha', name: 'Sobrancelha', tools: ['navalha'], about: 'Limpeza na navalha, sem mudar o desenho.', detail: 'Limpeza por cima e por baixo, respeitando o desenho natural.', minutes: 15, price: 20 },
  { id: 'infantil', name: 'Corte infantil', tools: ['tesoura', 'pente'], about: 'Até 10 anos, com calma e sem susto.', detail: 'Sem pressa e com pausa, se a criança precisar. Quem acompanha fica ao lado o tempo todo.', minutes: 40, price: 50 },
  { id: 'platinado', name: 'Platinado', tools: ['pente', 'pincel'], about: 'Descoloração, matização e tratamento.', detail: 'Teste de mecha antes, descoloração por etapas, matização e tratamento. O tempo muda conforme o fio, e a gente avisa antes de começar.', minutes: 150, price: 220 },
];
const DOES: Record<string, string[]> = { caio: ['corte', 'barba', 'acabamento', 'sobrancelha', 'infantil'], davi: ['corte', 'acabamento', 'sobrancelha', 'infantil'], nina: ['corte', 'acabamento', 'platinado'], icaro: ['corte', 'barba', 'acabamento', 'sobrancelha'] };
/* what some of the example clients told before coming */
const LOOKS: Record<string, { cut: string; note: string; photos: string[] }[]> = {
  corte: [{ cut: 'Degradê alto', note: 'Pode baixar bem do lado, mas não tira muito em cima.', photos: ['1589985494639-69e60c82cab2', '1568339434343-2a640a1a9946'] }, { cut: 'Cacheado com volume', note: 'Quero manter o comprimento e só acertar a forma.', photos: ['1522075469751-3a6694fb2f61'] }, { cut: 'Taper fade', note: '', photos: [] }, { cut: 'Social', note: 'Topete para o lado direito.', photos: ['1562004760-aceed7bb0fe3'] }],
  barba: [{ cut: 'Barba cheia alinhada', note: 'Manter o comprimento.', photos: ['1630827020718-3433092696e7'] }, { cut: 'Barba em degradê', note: '', photos: [] }],
  platinado: [{ cut: 'Platinado global', note: 'Primeira vez descolorindo. Meu cabelo é castanho escuro.', photos: ['1636369410360-c0ddc1714c24', '1571116977104-6830ee1aaa6b'] }],
  acabamento: [{ cut: 'Contorno natural', note: '', photos: [] }],
};
const NAMES = ['Bruno Sales', 'Léo Andrade', 'Marcos Vidal', 'Tiago Nunes', 'Rafa Couto', 'Igor Matos', 'Pedro Lins', 'André Paiva', 'Gui Torres', 'Samuel Reis', 'Vitor Leal', 'João Braga'];
/** the same example every time: a small fixed sequence instead of chance */
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export async function demoRecords(q: Q, insert: (q: Q, table: string, row: Record<string, unknown>) => Promise<void>) {
  const { day: today, min } = now(), roll = dice(83), pick = <T,>(l: T[]) => l[Math.floor(roll() * l.length)];
  for (const t of ['bookings', 'exceptions', 'shifts', 'user_services', 'services', 'settings']) await q(`delete from ${t}`);
  for (const s of SERVICES) await insert(q, 'services', s);
  const week = (days: number[], ...spans: [number, number][]): Shift[] => days.flatMap(weekday => spans.map(([start, end]) => ({ weekday, start, end })));
  const SHIFTS: Record<string, Shift[]> = {
    caio: [...week([2, 3, 4, 5], [600, 780], [840, 1200]), ...week([6], [540, 1020])], davi: [...week([1, 2, 3, 4, 5], [540, 720], [810, 1200]), ...week([6], [540, 1080])],
    nina: [...week([3, 4, 5], [660, 1260]), ...week([6], [540, 1080])], icaro: [...week([1, 2, 4, 5], [780, 1260]), ...week([6], [600, 1080])],
  };
  for (const [who, list] of Object.entries(SHIFTS)) { if (!(await q('select 1 from users where id = $1', [who])).length) continue; for (const s of list) await insert(q, 'shifts', { user_id: who, weekday: s.weekday, start_min: s.start, end_min: s.end }); for (const s of DOES[who]) await insert(q, 'user_services', { user_id: who, service_id: s }); }
  for (let d = -28; d <= 6; d++) for (const who of Object.keys(SHIFTS)) {
    if (!(await q('select 1 from users where id = $1', [who])).length) continue;
    const day = addDays(today, d), busy: { start: number; end: number }[] = [], want = d < 0 ? 5 + Math.floor(roll() * 4) : d < 3 ? 4 : 2; if (!SHIFTS[who].some(s => s.weekday === weekdayOf(day))) continue;
    for (let i = 0; i < want; i++) {
      const sid = pick(DOES[who]), s = SERVICES.find(x => x.id === sid)!, slots = free({ day, shifts: SHIFTS[who], blocks: [], busy, gap: 5 }, s.minutes); if (!slots.length) continue;
      const told = !LOOKS[sid] || roll() < 0.35 ? null : pick(LOOKS[sid]), start = pick(slots), past = d < 0 || (d === 0 && start + s.minutes < min); busy.push({ start, end: start + s.minutes });
      await insert(q, 'bookings', { id: randomUUID(), token: randomBytes(24).toString('base64url'), user_id: who, day, start_min: start, minutes: s.minutes, price: s.price, services: [s.name], service_ids: [s.id], name: pick(NAMES), phone: '119000001' + String(10 + Math.floor(roll() * 89)), status: past ? (roll() < 0.08 ? 'faltou' : 'atendido') : 'marcado', source: roll() < 0.2 ? 'encaixe' : 'site', cut: told?.cut ?? '', note: told?.note ?? '', refs: JSON.stringify((told?.photos ?? []).map(photo => ({ photo, kind: 'quero' }))), consent_at: new Date() });
    }
  }
}
