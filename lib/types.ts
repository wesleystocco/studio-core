import type { Block, Shift } from './agenda';
import type { ToolId } from './tools';

export type Role = 'Profissional' | 'Dono';
export type Service = { id: string; name: string; about: string; detail: string; tools: ToolId[]; minutes: number; price: number; active: boolean };
/** a photo of finished work: what it was and a short name for it */
export type Work = { photo: string; service: string; note: string };
export type Shot = Work & { who: string; by: string; kind: string; bookable: boolean };
export type Pro = { id: string; name: string; title: string; bio: string; skills: string[]; photo: string | null; works: Work[]; instagram: string; services: string[] };
export type Member = Pro & { email: string; phone: string; role: Role; active: boolean; attends: boolean };
export const STATUS = { marcado: 'Marcado', atendimento: 'Em atendimento', atendido: 'Atendido', faltou: 'Faltou', cancelado: 'Cancelado' } as const;
export type Status = keyof typeof STATUS;
export type Booking = { id: string; who: string; day: string; start: number; minutes: number; price: number; services: string[]; name: string; phone: string; status: Status; source: 'site' | 'encaixe'; cut: string; note: string; refs: Ref[] };
/** a photo that shows the professional what is wanted, or how the hair is today; "own" came from the client's phone */
export type Ref = { photo: string; kind: 'quero' | 'hoje'; own?: boolean };
export const REFS = 4;
export type Exception = Block & { id: string; who: string | null; reason: string };
export type Week = Shift[];
export type Place = { address: string; city: string; map: string; phone: string; instagram: string };
export type Settings = Place & { phrase: string; concept: string; about: string; tips: string; front: string; notice: string; photos: string[]; cover: string; people: string; craft: string; chair: string; gap: number; cancelHours: number };
/** one free start, and who can take it */
export type Opening = { day: string; times: { t: number; who: string }[] };
export const DEFAULTS: Settings = {
  phrase: 'Pode sentar.', concept: 'Um corte bom começa antes da tesoura.',
  about: 'A gente conversa primeiro. Olha o formato do rosto, o jeito que o cabelo cresce e o que combina com a sua rotina. Só então corta. Cada horário é de uma pessoa só, com toalha quente, som baixo e o tempo que o trabalho pede.',
  tips: 'Chegue 5 minutos antes para escolher o corte com calma.\nPagamento na casa: dinheiro, cartão ou Pix.\nAtraso de até 10 minutos, a gente segura a cadeira.', front: '1757283213606-8dcd8878dbb3', notice: '', address: 'Rua do Exemplo, 100, Centro', city: 'Sua cidade', map: 'https://www.google.com/maps', phone: '11900000000', instagram: '',
  photos: ['1703792686658-24e62d626ed2', '1621645582931-d1d3e6564943', '1629881543350-9c14f791df99', '1577467014381-aa7c13dbf331', '1773904215697-e6c21fc27ac2'], cover: '1585747860715-2ba37e788b70', people: '1693755807658-17ce5331aacb', craft: '1739302493888-6f96cbc37105', chair: '1621645582931-d1d3e6564943', gap: 5, cancelHours: 2,
};
