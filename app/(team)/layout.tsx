import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PanelShell } from '@/components/panel';
import { Toaster } from '@/components/ui';
import { getUser } from '@/lib/server/auth';
export const metadata: Metadata = { title: 'Painel', robots: { index: false } };
export const dynamic = 'force-dynamic';
export default async function TeamLayout({ children }: { children: React.ReactNode }) { const u = await getUser(); if (!u || u.mustChange) redirect('/entrar'); return <><PanelShell owner={u.role === 'Dono'}>{children}</PanelShell><Toaster /></>; }
