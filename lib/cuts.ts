/** Names people use for cuts, each one explained in plain words: many know the look and not the name. */
export type Idea = { name: string; hint: string };
const HAIR: Idea[] = [
  { name: 'Degradê baixo', hint: 'Some só perto da orelha. O mais discreto.' }, { name: 'Degradê médio', hint: 'Começa a sumir na altura da têmpora.' }, { name: 'Degradê alto', hint: 'Sobe quase até o topo. Contraste forte.' },
  { name: 'Taper fade', hint: 'Só a costeleta e a nuca somem. O resto fica.' }, { name: 'Degradê navalhado', hint: 'Termina na pele, feito na navalha.' }, { name: 'Mullet', hint: 'Curto dos lados, comprido atrás.' },
  { name: 'French crop', hint: 'Franja curta e reta, com textura em cima.' }, { name: 'Franja texturizada', hint: 'Franja solta e bagunçada, lateral baixa.' }, { name: 'Buzz cut', hint: 'Máquina baixa na cabeça toda.' },
  { name: 'Moicano', hint: 'Faixa alta no meio, lateral baixa.' }, { name: 'Cacheado com volume', hint: 'Mantém o cacho e só acerta a forma.' }, { name: 'Social', hint: 'Tesoura em cima, lateral curta sem sumir.' }, { name: 'Aparar as pontas', hint: 'Mesmo corte, só mais curto.' },
];
const BEARD: Idea[] = [{ name: 'Barba desenhada', hint: 'Contorno marcado na navalha.' }, { name: 'Barba em degradê', hint: 'Some da bochecha para a costeleta.' }, { name: 'Barba cheia alinhada', hint: 'Mantém o comprimento, acerta a forma.' }, { name: 'Cavanhaque', hint: 'Só queixo e bigode.' }, { name: 'Bigode', hint: 'Só o bigode, o resto na pele.' }, { name: 'Tirar tudo', hint: 'Rosto liso, na navalha.' }];
const COLOR: Idea[] = [{ name: 'Platinado global', hint: 'A cabeça toda, bem claro.' }, { name: 'Luzes', hint: 'Só algumas mechas mais claras.' }, { name: 'Nevou', hint: 'Só as pontas brancas, raiz escura.' }, { name: 'Raiz esfumada', hint: 'Clareia do meio para as pontas.' }, { name: 'Retocar a raiz', hint: 'Só o que cresceu desde a última vez.' }];
const EDGE: Idea[] = [{ name: 'Contorno reto', hint: 'Testa e costeleta bem marcadas.' }, { name: 'Contorno natural', hint: 'Segue a linha do seu cabelo.' }, { name: 'Risca na navalha', hint: 'Uma linha fina, onde você quiser.' }, { name: 'Só a nuca', hint: 'Limpa atrás e mantém o resto.' }];
/** suggestions for what was chosen; the owner may give any name to a service, so the words in it decide */
export function ideas(services: string[]): Idea[] {
  const t = services.join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), has = (r: RegExp) => r.test(t);
  return [...(has(/cort|cabel|infantil/) ? HAIR : []), ...(has(/barba|bigode/) ? BEARD : []), ...(has(/platin|\bcor(es)?\b|color|luzes|descolor|mecha|tintura/) ? COLOR : []), ...(has(/acabamento|contorno|pezinho|nuca/) ? EDGE : [])];
}
