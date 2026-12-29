import 'server-only';
import { redirect } from 'next/navigation';
import { getUser, type User } from './auth';
/** pages check by themselves who is asking: a layout does not run again on every navigation */
export async function enter(role?: 'Dono'): Promise<User> { const u = await getUser(); if (!u || u.mustChange) redirect('/entrar'); if (role && u.role !== role) redirect('/painel'); return u; }
