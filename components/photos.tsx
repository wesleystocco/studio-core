'use client';
import { useRef, useState } from 'react';
import { Reorder } from 'motion/react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { shrink, src } from '@/lib/util';
import { snap } from './motion';
import { toast } from './ui';

/** choose, send, reorder and remove photos; each one is reduced in the browser before going to the server */
export function PhotoPicker({ value, onChange, max = 12, label, extra }: { value: string[]; onChange: (f: (o: string[]) => string[]) => void; max?: number; label: string; extra?: (photo: string) => React.ReactNode }) {
  const file = useRef<HTMLInputElement>(null), [left, setLeft] = useState(0), full = max > 1 && value.length >= max;
  const add = async (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, max === 1 ? 1 : max - value.length); if (!files.length || left) return; setLeft(files.length);
    for (const f of files) {
      try {
        const blob = await shrink(f).catch(() => null); if (!blob) toast(`Não consegui abrir ${f.name}. Use JPG, PNG ou WebP.`);
        else { const j = await (await fetch('/api/fotos', { method: 'POST', body: blob })).json(); if (!j.photo) { toast(j.error); break; } onChange(o => (max === 1 ? [j.photo] : [...o, j.photo].slice(0, max))); }
      } catch { toast('Sem conexão. Tente enviar a foto de novo.'); break; } setLeft(n => n - 1);
    }
    setLeft(0);
  };
  return (
    <div>
      <button type="button" disabled={left > 0 || full} onClick={() => file.current?.click()} className="flex min-h-16 w-full items-center justify-center gap-3 rounded-[18px] border-2 border-dashed border-soft/50 px-5 font-medium transition-colors duration-300 hover:bg-ground"><ImagePlus size={22} />{left ? `Enviando, ${left === 1 ? 'falta 1' : `faltam ${left}`}` : full ? `Limite de ${max} fotos` : label}</button>
      <input ref={file} type="file" accept="image/*" multiple={max > 1} hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
      {max > 1 && value.length > 0 && <Reorder.Group axis="y" values={value} onReorder={v => onChange(() => v)} className="mt-3 grid gap-2">{value.map((f, k) => <Reorder.Item key={f} value={f} transition={snap} whileDrag={{ scale: 1.02 }} className="flex cursor-grab touch-none select-none items-center gap-4 rounded-[18px] bg-ground p-2 active:cursor-grabbing"><img src={src(f, 240)} alt="" draggable={false} className="h-16 w-20 rounded-lg object-cover" />{extra ? <div className="flex-1">{extra(f)}</div> : <span className="flex-1">Foto {k + 1}</span>}<button type="button" aria-label={`Tirar foto ${k + 1}`} className="grid size-11 place-items-center text-alert" onClick={() => onChange(o => o.filter(x => x !== f))}><Trash2 size={18} /></button></Reorder.Item>)}</Reorder.Group>}
    </div>
  );
}
