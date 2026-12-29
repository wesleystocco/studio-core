'use client';
import { useState } from 'react';
import { Scene } from './scenes';
import { btn } from './btn';
import { Lugar } from './live';
/** Google only enters the page when someone asks for the map */
export function MapBox({ place, front }: { place: string; front: string }) {
  const [on, setOn] = useState(false);
  return <div className="relative aspect-[4/5] overflow-hidden rounded-[48px] bg-lift lg:rounded-[64px] sm:aspect-[4/3] lg:aspect-auto lg:min-h-[560px]">{on ? <iframe title={`Mapa de ${place}`} src={`https://www.google.com/maps?q=${encodeURIComponent(place)}&output=embed`} className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /> : <><Scene photo={front} /><div className="absolute inset-0 bg-[linear-gradient(transparent_55%,rgb(18_16_14/.8))]" /><button type="button" onClick={() => setOn(true)} className={btn('main', 'viva absolute bottom-6 left-1/2 -translate-x-1/2')}><Lugar />Ver no mapa</button></>}</div>;
}
