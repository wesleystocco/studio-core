import 'server-only';
import { z } from 'zod';
import { validDay } from '../util';
import { Stop } from './auth';

export type Fail = { error: string };
export async function safe<T extends object>(fn: () => Promise<T>): Promise<T | Fail> {
  try { return await fn(); } catch (e) { if (e instanceof Stop) return { error: e.message }; console.error(e); return { error: 'Algo deu errado aqui. Tente de novo em instantes.' }; }
}
export function read<S extends z.ZodType>(schema: S, value: unknown): z.output<S> { const r = schema.safeParse(value); if (!r.success) throw new Stop(r.error.issues[0].message); return r.data; }
export const text = (min: number, max: number, msg: string) => z.string(msg).trim().min(min, msg).max(max, msg);
export const id = z.string().regex(/^[a-z0-9-]{1,80}$/, 'Registro inválido.');
export const who = { name: text(2, 80, 'Escreva seu nome.'), phone: z.string('Escreva o celular com DDD.').refine(v => { const n = v.replace(/\D/g, '').length; return v.length <= 25 && n >= 10 && n <= 13; }, 'Escreva o celular com DDD.') };
export const day = z.string('Escolha uma data.').refine(validDay, 'Escolha uma data válida.');
export const minute = z.int('Escolha um horário.').min(0, 'Escolha um horário.').max(1440, 'Escolha um horário.');
export const email = z.email('Confira o e-mail.').max(200).transform(e => e.toLowerCase());
