'use client';
import { useSyncExternalStore } from 'react';
const Q = '(prefers-reduced-motion: reduce)', listen = (f: () => void) => { const m = matchMedia(Q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); };
/** who asked for less motion. The server cannot know it, so the first render is the same for everyone and the page is not built twice. */
export const useCalm = () => useSyncExternalStore(listen, () => matchMedia(Q).matches, () => false);
