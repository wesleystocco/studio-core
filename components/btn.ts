import { cx } from '@/lib/util';
/** shared by server and browser components */
export const btn = (kind: 'main' | 'bone' | 'line' | 'light' = 'main', more = '') => cx(
  'inline-flex min-h-13 items-center justify-center gap-2.5 whitespace-nowrap rounded-full px-6 font-semibold transition-[background-color,color,transform,box-shadow] duration-300 active:scale-[.96]',
  { main: 'brilho overflow-hidden bg-[#d6b071] text-[#1d140a] shadow-[inset_0_1px_0_rgb(255_244_220/.65),0_10px_30px_-12px_rgb(214_176_113/.55)] hover:bg-[#e2c088]', bone: 'bg-bone text-ground hover:bg-[#fffaf0]', line: 'shadow-[inset_0_0_0_1.5px_rgb(226_196_142/.45)] hover:bg-brass/14', light: 'bg-lift text-bone hover:bg-line' }[kind], more);
