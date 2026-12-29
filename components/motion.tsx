'use client';
import { ViewTransition, useEffect, useRef, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import { cx, src, srcSet } from '@/lib/util';

export const glide = { type: 'spring', stiffness: 90, damping: 20, mass: 0.9 } as const;
export const snap = { type: 'spring', stiffness: 260, damping: 30 } as const;

/** Smooth wheel scrolling on computers; phones keep their native scroll, which is already the smoothest. */
export function SmoothScroll() {
  const path = usePathname(), ref = useRef<Lenis | null>(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(pointer: fine)').matches) return;
    const lenis = (ref.current = new Lenis({ lerp: 0.11, autoRaf: true, anchors: true })); return () => { lenis.destroy(); ref.current = null; };
  }, []);
  useEffect(() => { ref.current?.resize(); }, [path]);
  return null;
}

/** best version of each photo already downloaded, so a photo never flashes blank when it changes place */
const seen = new Map<string, string>();
const tiny = (photo: string) => (photo.startsWith('/') ? undefined : src(photo, 40) + '&blur=30');
export function Photo({ photo, alt = '', sizes = '100vw', className, eager }: { photo: string; alt?: string; sizes?: string; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null), [ready, setReady] = useState(false), known = seen.get(photo) ?? tiny(photo);
  const done = () => { const i = ref.current; if (!i?.naturalWidth) return; i.decode().catch(() => {}).then(() => { seen.set(photo, i.currentSrc || i.src); setReady(true); }); };
  useEffect(() => { setReady(false); if (ref.current?.complete) done(); }, [photo]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className={cx('block overflow-hidden bg-lift bg-cover bg-center', className)} style={known ? { backgroundImage: `url("${known}")` } : undefined}>
      <img ref={ref} alt={alt} src={src(photo, 1080)} srcSet={srcSet(photo)} sizes={sizes} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" draggable={false} onLoad={done} className={cx('size-full object-cover transition-opacity duration-700 ease-glide', ready ? 'opacity-100' : 'opacity-0')} />
    </span>
  );
}
/** names a photo so it travels between the mirror and the professional's page */
export const Travel = ({ id, children }: { id: string; children: ReactNode }) => <ViewTransition name={`photo-${id}`} share="photo" default="none">{children}</ViewTransition>;
