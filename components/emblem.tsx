'use client';
import { useEffect, useId, useRef } from 'react';
import { useScroll, useSpring, useTransform } from 'motion/react';
import { useCalm } from './calm';

/** The mark of the house: two blades joined by one screw, the core. They cut as the page moves. */
export function Emblem({ className }: { className?: string }) {
  const a = useRef<SVGGElement>(null), b = useRef<SVGGElement>(null), calm = useCalm(), id = useId(), { scrollY } = useScroll();
  const angle = useSpring(useTransform(scrollY, y => (calm ? 4 : 4 + 11 * Math.abs(Math.sin(y / 150)))), { stiffness: 260, damping: 24 });
  useEffect(() => angle.on('change', v => { a.current?.setAttribute('transform', `rotate(${v} 32 39)`); b.current?.setAttribute('transform', `rotate(${-v} 32 39)`); }), [angle]);
  const half = <><path d="M29.6 41.5 44 2.5c2.6 12.5-1.5 28.4-9.3 40.2z" fill={`url(#${id}m)`} /><path d="M31.2 40.5c-2 5.5-4.8 9.3-8 12.4" stroke={`url(#${id}m)`} strokeWidth="3.6" strokeLinecap="round" fill="none" /><ellipse cx="18.5" cy="59.5" rx="6.3" ry="7.6" transform="rotate(34 18.5 59.5)" stroke={`url(#${id}m)`} strokeWidth="3.2" fill="none" /></>;
  return (
    <svg viewBox="0 0 64 70" className={className} aria-hidden style={{ overflow: 'visible' }}>
      <defs><linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="14" y1="66" x2="46" y2="4"><stop offset="0" stopColor="#a87b41" /><stop offset=".45" stopColor="#d3ad70" /><stop offset=".72" stopColor="#f6e2b6" /><stop offset="1" stopColor="#c79c5c" /></linearGradient></defs>
      <g className="em-b"><g ref={b} transform="rotate(-4 32 39)"><g transform="matrix(-1 0 0 1 64 0)">{half}</g></g></g><g className="em-a"><g ref={a} transform="rotate(4 32 39)">{half}</g></g>
      <circle cx="32" cy="39" r="3.9" fill="#12100e" /><circle className="em-core" cx="32" cy="39" r="2.5" fill="#fff3d9" />
    </svg>
  );
}
