/* ============================================================
   Outils communs aux scènes 3D
   Tout est modélisé par code : aucune texture ni modèle à télécharger.
   ============================================================ */
import {
  BufferGeometry, Float32BufferAttribute, ExtrudeGeometry, Shape, PlaneGeometry, CanvasTexture, SRGBColorSpace,
  LinearMipmapLinearFilter, Scene, Mesh, MeshBasicMaterial, PMREMGenerator, Color, DoubleSide, WebGLRenderer,
  NeutralToneMapping
} from './three.min.js';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/* Amortissement indépendant de la fréquence d'images */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function roundedShape(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}

/* Plaque arrondie posée à plat (dans le plan XZ), base en y = 0, arêtes biseautées */
export function slab(w, d, r, height, bevel = 0.03, curve = 8) {
  const b = Math.min(bevel, height / 2.01, w / 4, d / 4);
  const g = new ExtrudeGeometry(roundedShape(w - 2 * b, d - 2 * b, Math.max(r - b, 0.001)), {
    depth: height - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: curve
  });
  g.translate(0, 0, b);
  g.rotateX(-Math.PI / 2);
  return g;
}

/* Fusionne des géométries en une seule : un seul appel de dessin par couleur */
export function merge(list) {
  const src = list.map(g => (g.index ? g.toNonIndexed() : g));
  const total = src.reduce((n, g) => n + g.attributes.position.count, 0);
  const out = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const arr = new Float32Array(total * size);
    let o = 0;
    for (const g of src) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new Float32BufferAttribute(arr, size));
  }
  list.forEach(g => g.dispose());
  return out;
}

/* Atlas de texte : tous les libellés d'une scène dans une seule texture */
export class TextAtlas {
  constructor(size = 2048, density = 150) {
    this.size = size; this.density = density;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.fillStyle = '#000'; this.ctx.fillRect(0, 0, size, size);
    this.x = 4; this.y = 4; this.row = 0;
    this.texture = new CanvasTexture(this.canvas);
    this.texture.minFilter = LinearMipmapLinearFilter;
  }
  /* Renvoie un plan (dans XY, centré) aux dimensions du texte, en unités de scène */
  plane(str, size, { mono = false, weight = 500 } = {}) {
    const { ctx, density } = this, px = Math.round(size * density), pad = 5;
    ctx.font = `${weight} ${px}px ${mono ? "'Space Mono', monospace" : "'Space Grotesk', sans-serif"}`;
    const w = Math.ceil(ctx.measureText(str).width) + pad * 2, h = Math.ceil(px * 1.35) + pad * 2;
    if (this.x + w > this.size) { this.x = 4; this.y += this.row + 4; this.row = 0; }
    if (this.y + h > this.size) console.warn('Atlas de texte plein :', str);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    ctx.fillText(str, this.x + pad, this.y + h / 2);
    const g = new PlaneGeometry(w / density, h / density), uv = g.attributes.uv, S = this.size;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (this.x + uv.getX(i) * w) / S, 1 - (this.y + (1 - uv.getY(i)) * h) / S);
    }
    this.x += w + 4; this.row = Math.max(this.row, h);
    g.userData.w = w / density;
    return g;
  }
}

/* Studio photo minimal : quelques panneaux lumineux, convertis en carte d'environnement */
export function studio(renderer, panels, ambient = 0x0b0c14) {
  const s = new Scene(); s.background = new Color(ambient);
  const geo = new PlaneGeometry(1, 1), mats = [];
  for (const { pos, size, color, power } of panels) {
    const m = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide });
    const p = new Mesh(geo, m);
    p.position.set(...pos); p.scale.set(size[0], size[1], 1); p.lookAt(0, 0, 0);
    s.add(p); mats.push(m);
  }
  const gen = new PMREMGenerator(renderer), env = gen.fromScene(s, 0.03).texture;
  gen.dispose(); geo.dispose(); mats.forEach(m => m.dispose());
  return env;
}

export function createRenderer(canvas) {
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = SRGBColorSpace;
  r.toneMapping = NeutralToneMapping; // conserve la teinte des couleurs de marque
  r.setClearColor(0x000000, 0);
  return r;
}

/* Boucle de rendu : tourne seulement quand la scène est visible,
   et baisse la définition si la machine ne suit pas. */
export function createLoop(target, renderer, frame) {
  let visible = false, raf = 0, last = 0, slow = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const ms = Math.max(0, now - last); last = now; // la première image peut être datée juste avant le départ
    slow = ms > 26 && ms < 400 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); renderer.setPixelRatio(dpr); slow = 0; }
    frame(Math.min(ms / 1000, 0.05), now / 1000);
  }
  function update() {
    const run = visible && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; update(); }).observe(target);
  document.addEventListener('visibilitychange', update);
}

/* Les polices doivent être prêtes avant d'écrire dans l'atlas */
export const fontsReady = () => Promise.all([
  document.fonts.load("500 40px 'Space Grotesk'"), document.fonts.load("600 40px 'Space Grotesk'"),
  document.fonts.load("400 40px 'Space Mono'"), document.fonts.load("700 40px 'Space Mono'")
]).catch(() => {});
