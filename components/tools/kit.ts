import * as T from 'three';
import { BRAND } from '@/lib/brand';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (v: number, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** the same grain in every visit */
export function random(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, colour = true) {
  const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')!);
  const t = new T.CanvasTexture(el); t.anisotropy = 8; if (colour) t.colorSpace = T.SRGBColorSpace; return t;
}
const face = (px: number, family: string) => `600 ${px}px ${family}`;

/** a surface through many outlines, one after the other along x */
function loft(nx: number, ny: number, at: (u: number, v: number) => [number, number, number], flip = false) {
  const pos: number[] = [], uv: number[] = [], ix: number[] = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { pos.push(...at(i / nx, j / ny)); uv.push(i / nx, 1 - j / ny); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + ny + 1; ix.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const X0 = -0.3, X1 = 1;
/** top and bottom of the steel at each point, from the tail to the nose */
function outline(x: number): [number, number] {
  if (x < 0) { const t = -x / -X0, c = 0.055 * t * t, h = lerp(0.021, 0.004, t ** 3); return [c + h, c - h]; }
  const grow = ease(x, 0.13, 0.25), top = lerp(0.021, 0.04, ease(x, 0.1, 0.2)), low = lerp(-0.021, -0.102 - 0.005 * Math.sin(clamp((x - 0.25) / 0.7) * Math.PI), grow), n = clamp((x - 0.9) / 0.1), k = 1 - Math.sqrt(1 - n * n);
  return [top - k * 0.018, lerp(low, top - 0.03, k)];
}
/** Steel ground hollow on both sides: a thick spine that thins fast, in a curve, down to the edge. This curve is what makes the light run on a real razor. */
function half(x: number, t: number) {
  const thick = x < 0 ? lerp(0.017, 0.007, -x / -X0) : lerp(0.017, 0.0155, ease(x, 0, 0.3)), solid = thick * Math.max(0, 1 - Math.abs(2 * t - 1) ** 7) ** 0.5;
  const spine = 0.13, ground = t < spine ? thick * Math.sqrt(1 - (1 - t / spine) ** 2) : thick * (0.93 * (1 - (t - spine) / (1 - spine)) ** 2.5 + 0.07 * (1 - (t - spine) / (1 - spine)));
  return lerp(solid, ground, ease(x, 0.17, 0.27));
}
function steel(font: string) {
  const r = random(3), W = 2048, H = 256;
  const draw = (name: boolean) => paint(W, H, c => {
    c.fillStyle = '#c9cecf'; c.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '90,100,105'},${r() * 0.07})`; c.fillRect(r() * W, r() * H, 1, 6 + r() * 60); }
    if (name) { const u = (0.6 - X0) / (X1 - X0); c.save(); c.translate(u * W, H * 0.5); c.scale(1, 1.02); c.font = face(74, font); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#3c4346'; c.fillText(BRAND.name, 0, 0); c.restore(); }
  });
  return [draw(true), draw(false)].map(map => new T.MeshStandardMaterial({ color: '#f1f1ee', map, metalness: 1, roughness: 0.22 }));
}

const shine = () => new T.MeshStandardMaterial({ color: '#e9eae8', metalness: 1, roughness: 0.2 });
/** oiled walnut: long veins that follow the piece */
function walnut() {
  const r = random(11), map = paint(1024, 256, c => {
    c.fillStyle = '#4a2a17'; c.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 420; i++) { const y = r() * 256, k = r(); c.strokeStyle = `rgba(${k > 0.62 ? '124,76,43' : k > 0.3 ? '58,31,16' : '30,15,8'},${0.06 + r() * 0.22})`; c.lineWidth = 0.6 + r() * 3.4; const a = (r() - 0.5) * 26, x = -80 + r() * 700; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 160, y + a, x + 330, y - a, x + 380 + r() * 500, y + a * 0.5); c.stroke(); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(22,10,4,${r() * 0.28})`; c.fillRect(r() * 1024, r() * 256, 4 + r() * 16, 1); }
  });
  return new T.MeshPhysicalMaterial({ map, roughness: 0.46, clearcoat: 0.55, clearcoatRoughness: 0.26 });
}
const gold = () => new T.MeshStandardMaterial({ color: '#d9b273', metalness: 1, roughness: 0.22 });
export type Tool = { body: T.Group; /** 0 to 1: how open */ move: (v: number) => void };

/** Straight razor. The pin is at the origin, the steel points to +x with the edge down, and the handle turns around the pin. */
export function makeRazor(font: string): Tool {
  const chrome = gold();
  const razor = new T.Group(), handle = new T.Group(), [front, plain] = steel(font), skin = walnut();
  for (const s of [1, -1]) razor.add(new T.Mesh(loft(190, 44, (u, t) => { const x = lerp(X0, X1, u), [a, b] = outline(x); return [x, lerp(a, b, t), s * half(x, t)]; }, s > 0), s > 0 ? front : plain));
  for (const s of [1, -1]) {
    const edge = (x: number): [number, number] => { const e = clamp((x + 0.075) / 0.075) * clamp((1.09 - x) / 0.075), h = lerp(0.052, 0.06, Math.sin(clamp(x / 1.05) * Math.PI)) * Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, e)) ** 2)); return [-0.036 - 0.022 * Math.sin(clamp(x) * Math.PI), h]; };
    const slab = (z: (t: number) => number, flip: boolean) => new T.Mesh(loft(90, 18, (u, t) => { const x = lerp(-0.075, 1.09, u), [c, h] = edge(x); return [x, c + h * (1 - 2 * t), z(t)]; }, flip), skin);
    handle.add(slab(t => s * (0.026 + 0.019 * Math.max(0, 1 - Math.abs(2 * t - 1) ** 3.2) ** 0.5), s > 0), slab(() => s * 0.026, s < 0));
    for (const [x, y] of [[0, 0], [1.02, -0.037]]) { const ring = new T.Mesh(new T.CylinderGeometry(0.019, 0.021, 0.006, 32), chrome), pin = new T.Mesh(new T.SphereGeometry(0.0085, 18, 12), chrome); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, s * 0.0445); pin.position.set(x, y, s * 0.048); handle.add(ring, pin); }
  }
  const wedge = new T.Mesh(new T.BoxGeometry(0.05, 0.07, 0.052), chrome); wedge.position.set(1.02, -0.037, 0); handle.add(wedge); razor.add(handle);
  return { body: razor, move: o => { handle.rotation.z = -o * 3.36; } };
}

/** Barber shears. Both halves are the same piece: the second is the first turned over, as in the real thing. */
export function makeShears(): Tool {
  const body = new T.Group(), m = shine(), brass = gold();
  const half = () => {
    const g = new T.Group(), top = (x: number) => 0.05 * (1 - clamp(x) ** 2.4) ** 0.8 + 0.0015, low = (x: number) => lerp(-0.046, -0.004, ease(x, 0.02, 0.2));
    /* outside: a thick back, a long slope and a narrow bevel at the edge */
    const out = (x: number, t: number) => { const h = lerp(0.021, 0.007, clamp(x)), round = Math.sqrt(1 - (1 - clamp(t / 0.16)) ** 2); return h * (t < 0.16 ? 0.4 + 0.6 * round : t < 0.7 ? lerp(1, 0.62, (t - 0.16) / 0.54) : lerp(0.62, 0.06, (t - 0.7) / 0.3)); };
    g.add(new T.Mesh(loft(120, 40, (u, t) => { const x = u; return [x, lerp(top(x), low(x), t), out(x, t)]; }, true), m), new T.Mesh(loft(120, 2, (u, t) => [u, lerp(top(u), low(u), t), 0.0005], false), m));
    /* the arm leaves the pivot and joins the ring in one curve */
    const arm = new T.CatmullRomCurve3([[0.05, 0.0], [-0.12, -0.004], [-0.34, -0.02], [-0.55, -0.045], [-0.7, -0.078], [-0.79, -0.075]].map(([x, y]) => new T.Vector3(x, y, 0.011))), N = 90, M = 22;
    g.add(new T.Mesh(loft(N, M, (u, t) => { const p = arm.getPoint(u), d = arm.getTangent(u), a = t * Math.PI * 2, w = lerp(0.046, 0.0185, ease(u, 0, 0.62)), h = lerp(0.0125, 0.0165, u), c = Math.cos(a), s = Math.sin(a), q = 0.72, sx = Math.sign(c) * Math.abs(c) ** q * w, sz = Math.sign(s) * Math.abs(s) ** q * h; return [p.x - d.y * sx, p.y + d.x * sx, p.z + sz]; }, false), m));
    class Ring extends T.Curve<T.Vector3> { getPoint(t: number, o = new T.Vector3()) { const a = t * Math.PI * 2, x = 0.142 * Math.cos(a), y = 0.106 * Math.sin(a), k = 0.2; return o.set(-0.9 + x * Math.cos(k) - y * Math.sin(k), -0.135 + x * Math.sin(k) + y * Math.cos(k), 0.011); } }
    g.add(new T.Mesh(new T.TubeGeometry(new Ring(), 120, 0.0195, 20, true), m));
    const boss = new T.Mesh(new T.CylinderGeometry(0.05, 0.052, 0.02, 48), m); boss.rotation.x = Math.PI / 2; boss.position.z = 0.0108; g.add(boss); return g;
  };
  const a = half(), b = new T.Group(), turned = half(); turned.rotation.x = Math.PI; b.add(turned);
  const rest = new T.CatmullRomCurve3([[-1.03, -0.16], [-1.09, -0.185], [-1.15, -0.183], [-1.19, -0.15]].map(([x, y]) => new T.Vector3(x, y, 0.011))); a.add(new T.Mesh(loft(40, 16, (u, t) => { const p = rest.getPoint(u), d = rest.getTangent(u), k = t * Math.PI * 2, w = lerp(0.017, 0.0105, u) * Math.sqrt(1 - Math.max(0, (u - 0.9) / 0.1) ** 2 * 0.98); return [p.x - d.y * Math.cos(k) * w, p.y + d.x * Math.cos(k) * w, p.z + Math.sin(k) * w]; }, false), m));
  const screw = new T.Mesh(new T.CylinderGeometry(0.029, 0.031, 0.014, 40), brass), slot = new T.Mesh(new T.BoxGeometry(0.046, 0.006, 0.004), new T.MeshStandardMaterial({ color: '#2a1c0c', roughness: 0.6 })); screw.rotation.x = Math.PI / 2; screw.position.z = 0.027; slot.position.z = 0.0335; slot.rotation.z = 0.6; a.add(screw, slot);
  body.add(b, a); return { body, move: o => { a.rotation.z = o * 0.36; b.rotation.z = -o * 0.36; } };
}

/** cutting comb in tortoiseshell: wide teeth on one half, fine on the other */
export function makeComb(): Tool {
  const L = 1.62, s = new T.Shape(), y0 = 0.09, r = 0.045, end = -0.135; s.moveTo(-L / 2, end + 0.02); s.lineTo(-L / 2, y0 - r); s.quadraticCurveTo(-L / 2, y0, -L / 2 + r, y0); s.lineTo(L / 2 - r, y0); s.quadraticCurveTo(L / 2, y0, L / 2, y0 - r); s.lineTo(L / 2, end + 0.02); s.quadraticCurveTo(L / 2, end, L / 2 - 0.012, end); s.lineTo(L / 2 - 0.03, end); 
  let x = L / 2 - 0.036; const root = 0.012; s.lineTo(x + 0.002, root);
  while (x > -L / 2 + 0.055) { const fine = x > 0, gap = fine ? 0.0075 : 0.0125, tooth = fine ? 0.0085 : 0.0135; x -= gap; s.lineTo(x, root); s.lineTo(x - tooth * 0.22, end + 0.006); s.lineTo(x - tooth * 0.5, end); s.lineTo(x - tooth * 0.78, end + 0.006); x -= tooth; s.lineTo(x, root); }
  s.lineTo(-L / 2 + 0.036, root); s.lineTo(-L / 2 + 0.03, end); s.lineTo(-L / 2 + 0.012, end); s.quadraticCurveTo(-L / 2, end, -L / 2, end + 0.02);
  const rnd = random(29), map = paint(1024, 256, c => { c.fillStyle = '#7a3f14'; c.fillRect(0, 0, 1024, 256); for (let i = 0; i < 150; i++) { const px = rnd() * 1024, py = rnd() * 256, z = 14 + rnd() * 74, k = rnd(), g = c.createRadialGradient(px, py, 0, px, py, z), col = k > 0.6 ? '214,138,52' : k > 0.42 ? '150,80,26' : '84,38,13'; g.addColorStop(0, `rgba(${col},.78)`); g.addColorStop(0.6, `rgba(${col},.4)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(px - z, py - z, z * 2, z * 2); } }); map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(0.62, 2.4);
  const g = new T.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.0028, bevelThickness: 0.006, bevelSegments: 3, curveSegments: 10 }); g.translate(0, 0, -0.008);
  const body = new T.Group(); body.add(new T.Mesh(g, new T.MeshPhysicalMaterial({ map, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }))); return { body, move: () => {} };
}

/** shaving brush: turned walnut, a brass collar and badger hair */
export function makeBrush(): Tool {
  const body = new T.Group(), v = (l: number[][]) => l.map(([x, y]) => new T.Vector2(x, y)), smooth = (l: number[][]) => new T.SplineCurve(v(l)).getPoints(90);
  const wood = walnut(); wood.map!.wrapS = wood.map!.wrapT = T.RepeatWrapping; wood.map!.rotation = Math.PI / 2; wood.map!.repeat.set(1, 1.4);
  body.add(new T.Mesh(new T.LatheGeometry(smooth([[0, -0.66], [0.13, -0.66], [0.168, -0.645], [0.176, -0.61], [0.15, -0.55], [0.098, -0.45], [0.084, -0.36], [0.104, -0.27], [0.142, -0.19], [0.15, -0.13], [0.132, -0.085], [0.12, -0.07]]), 80), wood));
  body.add(new T.Mesh(new T.LatheGeometry(smooth([[0.118, -0.082], [0.134, -0.076], [0.137, -0.05], [0.13, -0.036], [0.134, -0.02], [0.128, -0.004], [0.112, 0]]), 80), gold()));
  const n = 5200, r = random(5), hair = new T.CylinderGeometry(0.00085, 0.0021, 1, 4, 7, true); hair.translate(0, 0.5, 0);
  const shade = new Float32Array(hair.attributes.position.count * 3), at = hair.attributes.position, tone = [[0, '#c9ab7c'], [0.3, '#b08a5a'], [0.52, '#2e2018'], [0.7, '#3a2a1e'], [0.86, '#e8d9bd'], [1, '#fbf2df']] as const; for (let i = 0; i < at.count; i++) { const y = at.getY(i); let k = 0; while (k < tone.length - 2 && y > tone[k + 1][0]) k++; const c = new T.Color(tone[k][1]).lerp(new T.Color(tone[k + 1][1]), clamp((y - tone[k][0]) / (tone[k + 1][0] - tone[k][0]))); shade.set([c.r, c.g, c.b], i * 3); } hair.setAttribute('color', new T.BufferAttribute(shade, 3));
  const knot = new T.InstancedMesh(hair, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), n), o = new T.Object3D(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), tint = new T.Color();
  for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, lean = q * 0.36 + (r() - 0.5) * 0.05, len = (0.56 - 0.13 * q ** 2.4) * (0.965 + r() * 0.05); dir.set(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)); o.position.set(Math.cos(a) * q * 0.108, -0.012, Math.sin(a) * q * 0.108); o.quaternion.setFromUnitVectors(up, dir); o.scale.set(1, len, 1); o.updateMatrix(); knot.setMatrixAt(i, o.matrix); knot.setColorAt(i, tint.setScalar(0.78 + r() * 0.4)); }
  body.add(knot); return { body, move: () => {} };
}
