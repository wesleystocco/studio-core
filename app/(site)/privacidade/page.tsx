import type { Metadata } from 'next';
import { Bar } from '@/components/chrome';
import { BRAND } from '@/lib/brand';
import { settings } from '@/lib/server/read';
import { KEEP } from '@/lib/server/refs';
import { whats } from '@/lib/util';
export const metadata: Metadata = { title: 'Privacidade' };
export default async function Page() {
  const s = await settings();
  return <div className="min-h-svh bg-ground"><Bar /><article className="wrap mx-auto max-w-3xl pb-24 pt-8 text-lg leading-relaxed [&_h2]:mt-9 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_p]:mt-3">
    <h1 className="sign text-4xl">Privacidade</h1>
    <h2>O que guardamos</h2><p>Seu nome, seu celular, os horários que você marcou e, se quiser enviar, o nome do corte, um detalhe e fotos de referência. Não pedimos senha, documento nem dados de pagamento.</p>
    <h2>Para que usamos</h2><p>Para atender você no horário marcado e falar sobre ele. Só a equipe da {BRAND.name} vê esses dados.</p>
    <h2>Fotos que você envia</h2><p>Servem só para quem vai cortar se preparar. Não entram no site nem no Instagram. Abrem para o profissional do seu horário, para o dono e para quem tem o link do seu horário.</p><p>Você pode tirar uma foto a qualquer momento na página do seu horário. Se você cancelar, elas são apagadas na hora. Se não, {KEEP} dias depois do atendimento. O local onde a foto foi tirada é removido antes do envio.</p><p>Tem menos de 18 anos? Mostre para quem cuida de você antes de mandar uma foto sua. Uma foto só do cabelo, sem o rosto, já ajuda.</p>
    <h2>No seu aparelho</h2><p>O seu último corte fica salvo neste navegador para você repetir com um toque. Ele não sai do aparelho e some quando você limpa os dados do navegador.</p>
    <h2>Fotos de fora</h2><p>As fotos de exemplo deste site vêm do Unsplash, que recebe o endereço de internet do seu aparelho ao carregá-las.</p>
    <h2>Seus direitos</h2><p>Você pode pedir para ver, corrigir ou apagar seus dados. <a className="underline underline-offset-4" href={whats(s.phone, 'Oi! Quero falar sobre os meus dados no site.')} target="_blank" rel="noreferrer">Fale com a gente pelo WhatsApp</a>.</p>
  </article></div>;
}
