'use client';
import { useEffect, useRef, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { BRAND } from '@/lib/brand';
import type { Service } from '@/lib/types';
import { cx, first, hour, longDate, relative, slug, src } from '@/lib/util';
import { btn } from './btn';
import { toast } from './ui';

const W = 1080, H = 1920, C = BRAND.colors;
const image = (url: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
/** a 1080 x 1920 picture with the free hours, drawn here in the browser and ready for the stories */
export function Story({ pro, services, times, day, today }: { pro: { id: string; name: string; photo: string | null }; services: Service[]; times: Record<string, number[]>; day: string; today: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [what, setWhat] = useState(services[0].id), [off, setOff] = useState<number[]>([]), all = times[what] ?? [], service = services.find(s => s.id === what)!;
  /* spaced out, so the list never becomes a wall of numbers */
  const pick = all.filter((_, i) => i % Math.ceil(all.length / 9) === 0).slice(0, 9), shown = pick.filter(t => !off.includes(t));
  useEffect(() => {
    let old = false; (async () => {
      const css = getComputedStyle(document.documentElement), sign = css.getPropertyValue('--font-besley'), text = css.getPropertyValue('--font-archivo'); await Promise.all([document.fonts.load(`600 100px ${sign}`), document.fonts.load(`600 50px ${text}`), document.fonts.load(`780 100px ${text}`)]).catch(() => {});
      const photo = pro.photo ? await image(src(pro.photo, 1080)) : null, c = ref.current?.getContext('2d'); if (old || !c) return;
      c.fillStyle = C.ground; c.fillRect(0, 0, W, H); 
      /* the same mirror and the same pole stripe as on the site */
      const glow = c.createRadialGradient(W / 2, 420, 60, W / 2, 420, 900); glow.addColorStop(0, 'rgb(190 132 66 / .42)'); glow.addColorStop(1, 'rgb(190 132 66 / 0)'); c.fillStyle = glow; c.fillRect(0, 0, W, 1300);
      const arch = (g: number) => { c.beginPath(); c.roundRect(150 - g, 96 - g, 780 + g * 2, 850 + g * 2, [390 + g, 390 + g, 10, 10]); }; c.strokeStyle = C.gold; c.lineWidth = 3; arch(20); c.stroke();
      c.save(); arch(0); c.clip(); if (photo) { const k = Math.max(780 / photo.width, 850 / photo.height), w = photo.width * k, h = photo.height * k; c.drawImage(photo, 540 - w / 2, 96 + Math.min(0, (850 - h) * 0.25), w, h); } else { c.fillStyle = C.stone; c.fillRect(0, 0, W, 1000); c.fillStyle = C.gold; c.font = `600 320px ${sign}`; c.textAlign = 'center'; c.fillText(pro.name[0], 540, 640); } c.restore();
      c.save(); c.beginPath(); c.rect(0, 0, W, 24); c.clip(); ['#8a1f2c', C.bone, '#2d4a5f', C.bone].forEach((col, n) => { c.fillStyle = col; for (let x = n * 36 - 60; x < W + 60; x += 144) { c.beginPath(); c.moveTo(x + 14, 0); c.lineTo(x + 51, 0); c.lineTo(x + 37, 24); c.lineTo(x, 24); c.fill(); } }); c.restore();
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = C.bone; const when = relative(day, today), title = day === today ? 'Livre hoje' : `Livre ${when}`; let size = 128; c.fontStretch = 'expanded'; c.letterSpacing = '-5px'; do { c.font = `780 ${size}px ${text}`; size -= 4; } while (c.measureText(title).width > W - 144); c.fillText(title, 72, 1130); c.fontStretch = 'normal'; c.letterSpacing = '0px';
      c.font = `500 46px ${text}`; c.fillText(`${service.name} com ${first(pro.name)}`, 72, 1206);
      shown.forEach((t, i) => { const x = 72 + (i % 3) * 318, y = 1262 + Math.floor(i / 3) * 142; c.fillStyle = C.button; c.beginPath(); c.roundRect(x, y, 300, 122, 61); c.fill(); c.fillStyle = C.ink; c.font = `700 58px ${text}`; c.textAlign = 'center'; c.fillText(hour(t), x + 150, y + 81); c.textAlign = 'left'; });
      if (!shown.length) { c.font = `600 60px ${text}`; c.fillText('Agenda cheia. Volte amanhã.', 72, 1340); }
      c.fillStyle = C.gold; c.font = `600 58px ${sign}`; c.fillText(BRAND.name, 72, 1812); c.font = `500 40px ${text}`; c.fillStyle = C.bone; c.textAlign = 'right'; c.fillText('Agende no link da bio', W - 72, 1808);
    })(); return () => { old = true; };
  }, [pro, service, day, today, shown.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const file = () => new Promise<File>((ok, no) => ref.current!.toBlob(b => (b ? ok(new File([b], `${slug(BRAND.name)}-${day}.png`, { type: 'image/png' })) : no(Error('imagem'))), 'image/png'));
  const save = async () => { const f = await file(), a = document.createElement('a'), url = URL.createObjectURL(f); a.href = url; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
  const share = async () => { try { const f = await file(); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { await save(); toast('Imagem salva. Abra o Instagram e escolha ela no story.'); } } catch (e) { if ((e as Error).name !== 'AbortError') toast('Não consegui preparar a imagem. Tente de novo.'); } };
  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,340px)_1fr]">
      <canvas ref={ref} width={W} height={H} role="img" aria-label={`Horários livres, ${longDate(day)}: ${shown.map(hour).join(', ')}`} className="mx-auto w-full max-w-[340px] rounded-[30px]" />
      <div className="grid content-start gap-6"><label className="block"><span className="mb-1.5 block font-medium">Horários para</span><select className="field" value={what} onChange={e => { setWhat(e.target.value); setOff([]); }}>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <fieldset><legend className="mb-2 font-medium">Aparecem na imagem</legend>{pick.length ? <div className="flex flex-wrap gap-2">{pick.map(t => { const on = !off.includes(t); return <button key={t} type="button" aria-pressed={on} onClick={() => setOff(l => (on ? [...l, t] : l.filter(x => x !== t)))} className={cx('min-h-11 min-w-18 rounded-[18px] px-3 font-semibold tabular-nums transition-colors duration-300', on ? 'bg-bone text-ground' : 'bg-raise text-soft line-through')}>{hour(t)}</button>; })}</div> : <p className="text-soft">Nenhum horário livre neste dia para este serviço.</p>}</fieldset>
        <div className="flex flex-wrap gap-3"><button type="button" className={btn('main')} onClick={share}><Share2 size={19} />Compartilhar</button><button type="button" className={btn('line')} onClick={save}><Download size={19} />Salvar imagem</button></div>
        <p className="text-sm text-soft">No story, use a figurinha de link com o endereço do site. Você encontra o seu em Meus dados.</p></div>
    </div>
  );
}
