# STUDIO CORE

Site de barbearia feito para o link da bio do Instagram. Mostra os cortes, o conceito e o lugar, e termina em horário marcado, com a foto de referência já na mão de quem vai cortar.

![Abertura do site, com o salão iluminado e o nome da barbearia](docs/abertura.jpg)

Projeto de portfólio: a barbearia, a equipe, os clientes, os preços e o endereço são fictícios.

## O que tem

**Para o cliente**

- Abertura em que as lâmpadas do salão acendem e o nome viaja até a barra do topo
- Cortes que passam com o dedo: **Quero esse** leva a foto, o nome do corte e o profissional para o agendamento
- Navalha, tesoura, pente e pincel em 3D, que se movem com a rolagem
- Agendamento em cinco passos, sem criar conta: profissional, serviço, referência, horário e contato
- Até 4 fotos de referência, nome do corte e um detalhe para o profissional
- Link próprio para trocar a referência, remarcar ou cancelar

**Para o profissional**

- Horários da semana, folgas, horários extras e encaixes
- Agenda do dia com o corte e as fotos que cada cliente mandou
- Imagem pronta para o story com os horários livres
- Perfil e portfólio próprios

**Para o dono**

- Equipe, serviços, preços, textos e fotos do site, sem mexer em código
- Agenda de todos, dias fechados e relatório de atendimentos

![Cortes da casa em fila, com o do meio em destaque](docs/cortes.jpg)

![Navalha em 3D ao lado dos serviços que a usam](docs/ferramentas.jpg)

### No celular

![Quatro telas no celular: abertura, cortes, referência do corte e agenda da equipe](docs/celular.jpg)

## Cuidados

- Dois pedidos ao mesmo tempo para o mesmo horário: só um passa. O servidor confere tudo de novo ao confirmar.
- As fotos do cliente só abrem para o profissional daquele horário, para o dono e para quem tem o link do agendamento. São apagadas se ele cancelar pelo site, ou 30 dias depois do atendimento.
- As fotos são refeitas no aparelho antes do envio, o que remove o local onde foram tiradas.
- Quem prefere menos movimento, ou usa um aparelho sem 3D, vê imagens no lugar das animações.

## Feito com

Next.js, React, TypeScript, Tailwind CSS, Motion, Three.js e PostgreSQL.

## Rodar no computador

Precisa do [Node.js 24](https://nodejs.org).

```bash
npm install
npm run dev
```

- Site: http://localhost:3220
- Área da equipe: http://localhost:3220/entrar

Sem configurar nada, o banco funciona embutido na pasta `.data`, e os acessos de demonstração são criados em `.data/acessos.txt`. Para usar um servidor PostgreSQL, copie `.env.example` para `.env.local` e preencha.

| Comando | O que faz |
| --- | --- |
| `npm test` | Testes das regras da agenda e dos nomes de corte |
| `npm run typecheck` | Checagem de tipos |
| `npm run build` | Versão de produção |

No Windows, uma pasta com caminho muito comprido faz a checagem de tipos falhar. Use um caminho curto, como `C:\projetos\studio-core`.

## Trocar para outra barbearia

- Nome e cores das imagens geradas: `lib/brand.ts`
- Cores das telas: começo de `app/globals.css`
- Conceito, endereço, telefone, serviços, equipe e fotos: na Gestão
- Nomes de corte sugeridos: `lib/cuts.ts`. Textos das ferramentas: `lib/tools.ts`
- O nome na lâmina da navalha acompanha `lib/brand.ts`, mas as imagens paradas em `public/ferramentas` trazem o nome atual

## Publicar

Exige um servidor PostgreSQL. Sem ele, os agendamentos se perdem. As variáveis estão explicadas em `.env.example`. Troque as fotos de exemplo pelas da barbearia antes de divulgar.

## Fontes

Fotos de exemplo: Unsplash. Mapa: Google Maps. Letras: Archivo e Besley.
