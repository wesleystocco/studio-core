import type { Metadata, Viewport } from 'next';
import { Archivo, Besley } from 'next/font/google';
import { BRAND } from '@/lib/brand';
import './globals.css';

/* Archivo speaks for the house: very wide and heavy in titles, normal for reading. Besley, the letter of old shop signs, writes only the name. */
const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo' });
const besley = Besley({ subsets: ['latin'], variable: '--font-besley' });
export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: `${BRAND.name}, barbearia`, template: `%s, ${BRAND.name}` }, description: 'Conheça a casa, os trabalhos e a equipe. Escolha quem corta e marque o seu horário.',
};
export const viewport: Viewport = { themeColor: BRAND.colors.ground, viewportFit: 'cover' };

export default function Root({ children }: { children: React.ReactNode }) { return <html lang="pt-BR" className={`${archivo.variable} ${besley.variable}`}><body>{children}</body></html>; }
