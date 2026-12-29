import * as T from 'three';
import { clamp, ease, lerp, makeBrush, makeComb, makeRazor, makeShears } from './kit';

/** where a tool is at a moment of the scroll: [moment, x, y, turn x, turn y, turn z, size, visible] */
type Key = [number, number, number, number, number, number, number, number];
function track(keys: Key[], p: number) {
  let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], k = ease(p, a[0], b[0]); return a.map((v, j) => lerp(v, b[j], k));
}
/* The hand picks each tool from the right and puts it away on the left; the comb comes while the scissors are still there, because they work together. */
const WIDE: Key[][] = [
  [[-0.35, 0.95, -0.35, 0.5, -0.9, -0.5, 0.95, 0], [0.1, 0.86, 0.14, 0.24, -0.42, 0.36, 0.98, 1], [0.85, 0.94, 0, 0.1, -0.2, 0.46, 0.98, 1], [1.2, -1.6, 0.9, 0.3, 0.7, 1.7, 1, 0], [3.9, -2.4, -0.1, 0.1, -0.16, 1.1, 0.6, 0], [4.35, -1.28, -0.12, 0.1, -0.16, 1.32, 0.56, 1]],
  [[0.86, 2.3, -0.9, 0.4, -0.8, 0.1, 1, 0], [1.2, 0.98, -0.02, 0.2, -0.34, 0.76, 1.02, 1], [1.9, 0.88, 0.08, 0.12, -0.2, 0.66, 1.02, 1], [2.75, 0.8, 0.2, 0.14, -0.2, 0.6, 1, 1], [3.15, -1.7, 1, 0.3, 0.6, 1.6, 0.9, 0], [3.95, -1.2, -0.9, 0.1, -0.1, 1.3, 0.6, 0], [4.4, -0.42, -0.06, 0.12, -0.14, 1.47, 0.6, 1]],
  [[1.95, 2.6, -1, 0.3, -0.5, 3.4, 1, 0], [2.3, 1.12, -0.34, 0.3, -0.2, 3.62, 1, 1], [2.8, 0.98, -0.2, 0.24, -0.14, 3.6, 1, 1], [3.15, -1.4, -1.2, 0.5, 0.5, 4.4, 0.9, 0], [3.16, 0.9, -0.9, 0.2, -0.2, 1.7, 0.7, 0], [3.95, 0.9, -0.9, 0.2, -0.2, 1.7, 0.7, 0], [4.45, 0.42, -0.12, 0.16, -0.22, 1.62, 0.74, 1]],
  [[2.9, 2.2, -0.7, 0.2, -0.6, -1, 1.2, 0], [3.25, 0.8, -0.04, 0.42, 0, -0.3, 1.42, 1], [3.85, 0.72, 0.02, 0.34, 1.6, -0.2, 1.42, 1], [4.4, 1.26, -0.1, 0.16, 2.4, -0.04, 0.9, 1]],
];
const TALL: Key[][] = [
  [[-0.35, 0.3, -0.2, 0.5, -0.9, 0.1, 0.76, 0], [0.1, -0.16, 0.44, 0.24, -0.42, 1.02, 0.56, 1], [0.85, 0.01, 0.42, 0.1, -0.2, 1.06, 0.62, 1], [1.2, -1.1, 1.1, 0.3, 0.7, 2.2, 0.8, 0], [3.9, -1, 0.6, 0.1, -0.16, 1.2, 0.36, 0], [4.35, -0.27, 0.84, 0.1, -0.16, 1.16, 0.24, 1]],
  [[0.86, 1.2, -0.5, 0.4, -0.8, 0.6, 0.8, 0], [1.2, 0.04, 0.47, 0.2, -0.34, 1.16, 0.6, 1], [1.9, 0.03, 0.47, 0.12, -0.2, 1.08, 0.6, 1], [2.75, -0.05, 0.52, 0.14, -0.2, 1, 0.56, 1], [3.15, -1.1, 1.1, 0.3, 0.6, 2, 0.7, 0], [3.95, 0.9, 0.9, 0.1, -0.1, 1.5, 0.36, 0], [4.4, 0.24, 0.85, 0.12, -0.14, 1.36, 0.25, 1]],
  [[1.95, 1.4, -0.4, 0.3, -0.5, 3.6, 0.7, 0], [2.3, 0.27, 0.36, 0.3, -0.2, 4.12, 0.5, 1], [2.8, 0.22, 0.42, 0.24, -0.14, 4.08, 0.5, 1], [3.15, -1.2, -0.4, 0.5, 0.5, 4.6, 0.6, 0], [3.16, -0.9, -0.5, 0.2, -0.2, 1.5, 0.42, 0], [3.95, -0.9, -0.5, 0.2, -0.2, 1.5, 0.42, 0], [4.45, -0.27, 0.2, 0.16, -0.22, 1.4, 0.3, 1]],
  [[2.9, 1.2, -0.3, 0.2, -0.6, -1, 0.9, 0], [3.25, 0.03, 0.43, 0.42, 0, -0.28, 0.92, 1], [3.85, 0, 0.45, 0.34, 1.6, -0.18, 0.92, 1], [4.4, 0.24, 0.2, 0.2, 2.4, -0.06, 0.38, 1]],
];
/** open and close as the page moves */
const snip = (p: number) => 0.5 - 0.5 * Math.cos(p * Math.PI * 2);

export function mount(canvas: HTMLCanvasElement, font: string) {
  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12;
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(24, 1, 0.1, 30); eye.position.z = 6;
  /* a dark studio with a few long lights: they draw the lines that run along the steel */
  const room = new T.Scene(); room.background = new T.Color('#0b0907');
  for (const [x, y, z, w, h, k, col] of [[-2.6, 2.2, 4, 0.7, 9, 12, '#ffe2bd'], [3.4, 1, 3.2, 0.3, 9, 13, '#fff4e4'], [0.4, 5, 0.6, 7, 1, 8, '#ffd9a6'], [-5, -1, -1.5, 0.8, 8, 6, '#cfdcea'], [4.6, -2, -2.6, 0.8, 8, 7, '#ffc98f'], [0, -5, 2, 6, 0.6, 2.2, '#ffcf98'], [0, 1, 7, 9, 5, 0.32, '#ffe9d0']] as const) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }
  const pm = new T.PMREMGenerator(gl), env = pm.fromScene(room, 0.008); pm.dispose(); scene.environment = env.texture;
  const key = new T.DirectionalLight('#ffe0b8', 2.3), rim = new T.DirectionalLight('#ffb870', 1.5); key.position.set(-2.5, 3.5, 4.5); rim.position.set(3.5, 1.2, -2); scene.add(key, rim);
  const tools = [makeRazor(font), makeShears(), makeComb(), makeBrush()], mats = tools.map(t => { const s = new Set<T.Material>(); t.body.traverse(o => { if (o instanceof T.Mesh) s.add(o.material); }); return [...s] as T.MeshStandardMaterial[]; }); const root = new T.Group(); scene.add(root); tools.forEach(t => root.add(t.body)); /* the light belongs to each material: only then can it turn with the tool */
  mats.flat().forEach(m => { m.envMap = env.texture; }); mats[2].concat(mats[3]).forEach(m => { m.envMapIntensity = 0.8; });
  /* on a phone the tools live between the header and the words of each act: that space decides their size */
  const TOP = 68, LOW = -0.19, HIGH = 1.1; let tall = true, w = 1, h = 1, ends: number[] = []; const at = new T.Vector3();
  const size = (W: number, H: number, dpr: number, tops: number[] = []) => { w = W; h = H; ends = tops; /* the same width at which the words leave the bottom and go to the side */ tall = !matchMedia('(min-width: 1024px)').matches; gl.setPixelRatio(dpr); gl.setSize(W, H, false); eye.aspect = W / H; /* wide screens that are not very wide keep the same framing */ eye.fov = tall ? 24 * Math.max(1, 0.46 / eye.aspect) : 24 * Math.max(1, 1.62 / eye.aspect); eye.updateProjectionMatrix(); };
  /** p from 0 to 5, sec for the slow breathing, tilt from the mouse or finger */
  const draw = (p: number, sec: number, tx = 0, ty = 0) => {
    const keys = tall ? TALL : WIDE, view = 2 * eye.position.z * Math.tan((eye.fov * Math.PI) / 360) / h;
    if (tall && ends.length) { const a = clamp((p - 0.5) / 4) * 4, i = Math.min(3, Math.floor(a)), end = lerp(ends[i], ends[i + 1], ease(a - i, 0.3, 0.7)) - 10, k = Math.max(0.2, Math.min(1.12, ((end - TOP) * view) / (HIGH - LOW))); root.scale.setScalar(k); root.position.y = (h / 2 - (TOP + end) / 2) * view - (k * (HIGH + LOW)) / 2; } else { /* leave the right edge free for the row of icons */ root.scale.setScalar(Math.min(1, (1 - 264 / w) / 0.82)); root.position.y = 0; }
    tools.forEach((t, i) => {
      const [, x, y, rx, ry, rz, s, on] = track(keys[i], p), b = t.body; b.visible = on > 0.02 && p > keys[i][0][0]; if (!b.visible) return; 
      b.position.set(x, y + Math.sin(sec * 0.9 + i * 1.7) * 0.012, 0); b.rotation.set(rx + ty * 0.16, ry + tx * 0.24 + Math.sin(sec * 0.6 + i) * 0.03, rz); b.scale.setScalar(s);
      const turn = lerp(-0.1, 0.42, clamp((p - i + 0.1) / 1.1)) + tx * 0.2; for (const m of mats[i]) if (m.metalness === 1) { m.envMapRotation.set(0.5 + turn * 0.5, turn - 0.6, -0.62); } 
    });
    tools[0].move(p < 2 ? ease(p, 0.02, 0.72) : 0.86); tools[1].move(p < 3.4 ? 0.1 + 0.9 * snip((p - 1.05) * 1.9) : 0.55);
    gl.render(scene, eye);
    /* where the name of each tool goes when the whole kit is on screen */
    return p < 4.05 ? null : tools.map((t, i) => { at.set(t.body.position.x, tall ? (i < 2 ? 0.58 : -0.06) : -0.79, 0); root.localToWorld(at).project(eye); return [(at.x * 0.5 + 0.5) * w, (0.5 - at.y * 0.5) * h] as const; });
  };
  return { size, draw, dispose: () => { scene.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat() as T.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); } } }); env.dispose(); gl.dispose(); } };
}
