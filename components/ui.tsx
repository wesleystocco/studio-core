'use client';
import { useEffect, useId, useRef, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { cx, digits } from '@/lib/util';
import { glide, snap } from './motion';
import { btn } from './btn';

export { btn };
export const Round = ({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" {...p} className={cx('grid size-12 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-300 hover:bg-bone hover:text-ground active:scale-90', className)} />;

/** options with a highlight that slides to the chosen one */
export function Segmented<T extends string>({ value, onChange, options, className, label }: { value: T; onChange: (v: T) => void; options: [T, string][]; className?: string; label: string }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className={cx('no-bar flex max-w-full overflow-x-auto rounded-xl bg-lift p-1', className)}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={cx('relative min-h-11 flex-1 whitespace-nowrap rounded-lg px-4 font-medium transition-colors duration-300', v === value ? 'text-ground' : 'text-bone')}>
          {v === value && <motion.span layoutId={id} transition={snap} className="absolute inset-0 rounded-lg bg-bone" />}<span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}
export function Switch({ on, onChange, label, hint, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => onChange(!on)} className="flex min-h-12 w-full items-center justify-between gap-4 text-left">
      <span><span className="block font-medium">{label}</span>{hint && <span className="block text-sm text-soft">{hint}</span>}</span>
      <span className={cx('flex h-8 w-13 shrink-0 items-center rounded-full p-1 transition-colors duration-300', on ? 'justify-end bg-brass' : 'justify-start bg-line')}><motion.span layout transition={snap} className="size-6 rounded-full bg-bone" /></span>
    </button>
  );
}
export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="block"><span className="mb-1.5 block font-medium">{label}</span>{children}{hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}</label>;

const mask = (v: string) => { const n = digits(v).slice(0, 11); return n.length < 3 ? n : n.length < 7 ? `(${n.slice(0, 2)}) ${n.slice(2)}` : `(${n.slice(0, 2)}) ${n.slice(2, -4)}-${n.slice(-4)}`; };
export const PhoneInput = ({ value, onChange, ...p }: { value: string; onChange: (v: string) => void; required?: boolean; autoFocus?: boolean }) => <input {...p} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(11) 90000-0000" className="field tabular-nums" value={mask(value)} onChange={e => onChange(digits(e.target.value).slice(0, 11))} />;

/** panel that rises from the bottom on phones and opens centred on computers */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && d && !d.open) d.showModal(); }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.dialog ref={ref} data-lenis-prevent aria-label={title} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => e.target === ref.current && onClose()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 m-0 grid size-full max-h-none max-w-none place-items-end overflow-hidden bg-black/70 text-bone backdrop:bg-transparent sm:place-items-center sm:p-6">
          <motion.div initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 60 }} transition={glide} className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-raise p-6 pb-[max(24px,env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl sm:p-8">
            <div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-2xl font-semibold tracking-tight">{title}</h2><Round aria-label="Fechar" className="-mr-2 size-11" onClick={onClose}><X size={20} /></Round></div>{children}
          </motion.div>
        </motion.dialog>
      )}
    </AnimatePresence>
  );
}

let note = { text: '', n: 0 }, timer: ReturnType<typeof setTimeout>; const quiet = note, hear = new Set<() => void>(), say = (text: string) => { note = { text, n: note.n + 1 }; hear.forEach(f => f()); };
export function toast(text: string) { say(text); clearTimeout(timer); timer = setTimeout(() => say(''), 4200); }
export function Toaster() {
  const { text, n } = useSyncExternalStore(f => { hear.add(f); return () => hear.delete(f); }, () => note, () => quiet);
  return <div role="status" className="pointer-events-none fixed inset-x-4 bottom-28 z-[60] flex justify-center"><AnimatePresence mode="popLayout">{text && <motion.div key={n} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={glide} className="max-w-md rounded-xl bg-bone px-5 py-3.5 text-ground">{text}</motion.div>}</AnimatePresence></div>;
}
