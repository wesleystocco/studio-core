import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Login, PasswordForm } from '@/components/panel';
import { Toaster } from '@/components/ui';
import { getUser } from '@/lib/server/auth';
import { isDemo } from '@/lib/server/db';
export const metadata: Metadata = { title: 'Área da equipe', robots: { index: false } };
export const dynamic = 'force-dynamic';
export default async function Page() { const u = await getUser(); if (u?.mustChange) return <><PasswordForm first /><Toaster /></>; if (u) redirect(u.role === 'Dono' ? '/gestao' : '/painel'); return <Login demo={isDemo() && !process.env.VERCEL} />; }
