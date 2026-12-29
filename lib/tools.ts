/** the four tools of the house; each service says which ones it uses */
export const TOOLS = [
  { id: 'navalha', name: 'Navalha', line: 'Desenha o contorno que a máquina não alcança, com lâmina nova para cada cliente.' },
  { id: 'tesoura', name: 'Tesoura', line: 'Tira o peso e deixa a textura. É ela que faz o corte crescer bem.' },
  { id: 'pente', name: 'Pente', line: 'Levanta o fio na altura certa para a tesoura passar por cima. Um não trabalha sem o outro.' },
  { id: 'pincel', name: 'Pincel', line: 'Leva a espuma morna em círculos, até a barba amaciar para a navalha.' },
] as const;
export type ToolId = (typeof TOOLS)[number]['id'];
export const TOOL_IDS = TOOLS.map(t => t.id) as unknown as [ToolId, ...ToolId[]];
