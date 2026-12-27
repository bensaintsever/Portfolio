/* ============================================================
   L'atelier (étude Hustle Up, Concevoir avec l'IA)
   Un bras robot (l'IA) assemble des écrans, un curseur (le designer)
   refuse, raffine et valide. Sans design system, le bras improvise ;
   avec, chaque pièce est une instance d'un composant du pupitre.

   Couleurs relevées dans les variables Figma du design system Hustle Up
   (Athlete Dark, Coach Light, Owner Dark). Les écrans sont des
   compositions inspirées du produit.
   ============================================================ */
import {
  Group, Mesh, InstancedMesh, MeshStandardMaterial, MeshBasicMaterial, BufferGeometry, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, ExtrudeGeometry,
  Shape, SpotLight, AdditiveBlending, Vector3, Quaternion, Color, Object3D
} from './three.min.js';
import { clamp, lerp, smooth, damp, merge, slab, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';
import { face } from './papier.js';

const T = FR ? {
  ai: 'IA', me: 'Benjamin', ds: 'DESIGN SYSTEM',
  void: 'Sans design system, l\'IA improvise.', no: 'Plausible, mais rien ne vient du produit. Je refuse.', plug: 'Je lui donne le design system : les vrais composants.',
  build: ['Écran athlète : l\'IA assemble les bonnes pièces.', 'Écran coach : mêmes composants, autre thème.', 'Écran gérant : toujours le même système.'],
  refine: ['Je raffine : l\'action passe en bas, sous le pouce.', 'Je raffine : la blessure passe en premier.', 'Je raffine : la journée d\'abord, les revenus ensuite.'],
  ok: 'Je valide.', end: 'L\'IA exécute, je décide, les développeurs implémentent.',
  bad: ['Bienvenue', 'Lorem ipsum dolor', 'Option', 'En savoir plus'],
  ath: ['Set 1', 'Repos : 1:30', '160 bpm', 'Moyenne', '184 bpm', 'Max', 'Terminer', ['Planning', 'Social', 'Tarifs']],
  coach: ['Liam Johnson', 'Dernières séances', ['Mardi 5 mai', 'Vendredi 1 mai', 'Mercredi 29 avril', 'Lundi 27 avril'], 'Blessure', 'Épaule droite', 'Douleur en levant le bras', 'Back squat', '80 kg', 'Programmer'],
  owner: ['Dashboard', 'Planning du jour', 'Essais et drop-in', ['L', 'M', 'M', 'J', 'V', 'S', 'D'], 'Revenus', ['Ce mois', 'Mois dernier'], 'Nouveau cours']
} : {
  ai: 'AI', me: 'Benjamin', ds: 'DESIGN SYSTEM',
  void: 'Without a design system, the AI improvises.', no: 'Plausible, but nothing comes from the product. I say no.', plug: 'I hand it the design system: the real components.',
  build: ['Athlete screen: the AI assembles the right parts.', 'Coach screen: same components, another theme.', 'Owner screen: still the same system.'],
  refine: ['I refine: the action moves down, under the thumb.', 'I refine: the injury comes first.', 'I refine: the day first, revenue after.'],
  ok: 'I approve.', end: 'The AI executes, I decide, developers implement.',
  bad: ['Welcome', 'Lorem ipsum dolor', 'Option', 'Learn more'],
  ath: ['Set 1', 'Rest: 1:30', '160 bpm', 'Average', '184 bpm', 'Max', 'Finish', ['Planning', 'Social', 'Pricing']],
  coach: ['Liam Johnson', 'Latest sessions', ['Tuesday, May 5', 'Friday, May 1', 'Wednesday, April 29', 'Monday, April 27'], 'Injury', 'Right shoulder', 'Pain when raising the arm', 'Back squat', '80 kg', 'Program'],
  owner: ['Dashboard', 'Daily schedule', 'Trial & drop-in', ['M', 'T', 'W', 'T', 'F', 'S', 'S'], 'Revenue', ['This month', 'Last month'], 'New class']
};

/* --- Thèmes : interactive/background/primary (from, to), surface, texte --- */
const DARK = { surface: '#111111', panel: '#1f1f21', raised: '#2d2d30', text: '#f2f2f0', muted: '#96969c' }, LIGHT = { surface: '#e9e9ec', panel: '#ffffff', raised: '#ececf0', text: '#111111', muted: '#77777d' };
const THEMES = [
  { ...DARK, from: '#e2f266', to: '#e6f580', on: '#111111', ramp: ['#4f5c18', '#87a230', '#b8d648', '#e2f266', '#e6f580'] },
  { ...LIGHT, from: '#6052eb', to: '#8174f1', on: '#ffffff', ramp: ['#cdcaf9', '#a49ff5', '#8174f1', '#6151ed', '#493ead'] },
  { ...DARK, from: '#493ead', to: '#6151ed', on: '#ffffff', ramp: ['#2b2555', '#3b3280', '#493ead', '#6151ed', '#8174f1'] }
];
const VIOLET = '#7b61ff', ORANGE = '#ff7a3d', OK = '#35a853';

/* --- Modelage --- */
const std = (color, roughness = 0.6, metalness = 0, more = {}) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.55, ...more });
const plate = (w, h, r, d, bevel = 0.02, x = 0, y = 0, z = 0) => { const g = slab(w, h, r, d, bevel, 7); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; }; // plaque face à +z, de z à z + d
const disc = (r, d, x = 0, y = 0, z = 0, n = 36) => { const g = new CylinderGeometry(r, r, d, n); g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const cast = (m, receive = true) => { m.castShadow = true; m.receiveShadow = receive; return m; };
const V = (x, y, z) => new Vector3(x, y, z), UP = V(0, 1, 0);
/* trait en volume passant par des points [x, y] */
function wire(points, r, z) {
  const parts = [];
  points.forEach(([x, y], i) => {
    const s = new SphereGeometry(r, 10, 8); s.translate(x, y, z); parts.push(s); if (!i) return;
    const [a, b] = points[i - 1], g = new CylinderGeometry(r, r, Math.hypot(x - a, y - b), 10); g.rotateZ(Math.atan2(y - b, x - a) - Math.PI / 2); g.translate((x + a) / 2, (y + b) / 2, z); parts.push(g);
  });
  return merge(parts);
}
/* bielle du bras : deux cercles reliés par leurs tangentes, épaisseur centrée sur z */
function link(len, r1, r2, depth, z = 0) {
  const a = Math.acos((r1 - r2) / len), s = new Shape(); s.absarc(0, 0, r1, a, Math.PI * 2 - a, false); s.absarc(len, 0, r2, -a, a, false); s.closePath();
  const g = new ExtrudeGeometry(s, { depth: depth - 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 22 }); g.translate(0, 0, z - depth / 2 + 0.04); return g;
}
const icon = (g, k, x, y, s, c) => {
  g.strokeStyle = c; g.lineWidth = s * 0.14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const m = (a, b) => g.moveTo(x + a * s, y + b * s), l = (a, b) => g.lineTo(x + a * s, y + b * s);
  if (k === 0) { m(-0.4, -0.02); l(0, -0.42); l(0.4, -0.02); l(0.4, 0.42); l(-0.4, 0.42); g.closePath(); } else if (k === 1) { g.roundRect(x - 0.42 * s, y - 0.36 * s, 0.84 * s, 0.78 * s, 0.14 * s); m(-0.4, -0.08); l(0.4, -0.08); }
  else if (k === 2) { m(-0.42, 0); l(0.42, 0); m(-0.26, -0.3); l(-0.26, 0.3); m(0.26, -0.3); l(0.26, 0.3); } else if (k === 3) { g.roundRect(x - 0.44 * s, y - 0.36 * s, 0.88 * s, 0.6 * s, 0.2 * s); m(-0.16, 0.24); l(-0.2, 0.44); l(0.08, 0.24); } else { g.arc(x, y - 0.2 * s, 0.2 * s, 0, 7); m(-0.36, 0.42); g.arc(x, y + 0.42 * s, 0.36 * s, Math.PI, 0); }
  g.stroke();
};

/* Une pièce : corps arrondi, impression nette, reliefs. Origine au centre du dos. */
function part(w, h, { body, r = 0.12, d = 0.1, draw, relief = [] }) {
  const g = new Group(), b = cast(new Mesh(plate(w, h, r, d), std(body, 0.55))); g.add(b);
  if (draw) { const p = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: face(w, h, draw, 190), transparent: true, roughness: 0.6, envMapIntensity: 0.35 })); p.position.z = d + 0.004; p.receiveShadow = true; g.add(p); }
  relief.forEach(([geo, color, glow = 0]) => g.add(cast(new Mesh(geo, std(color, 0.45, 0, glow ? { emissive: color, emissiveIntensity: glow } : {})))));
  Object.assign(g.userData, { w, h, d }); return g;
}
/* onglet actif : pastille en relief, icône posée dessus dans la couleur « on-primary » du thème */
function tab(nav, t, k, s, r, x, y) {
  const p = new Mesh(new PlaneGeometry(s, s), new MeshStandardMaterial({ map: face(s, s, ({ g }) => icon(g, k, s / 2, s / 2, 0.2, t.on), 320), transparent: true, roughness: 0.6, envMapIntensity: 0.35 }));
  p.position.set(x, y, 0.156); nav.add(cast(new Mesh(plate(s, s, r, 0.05, 0.015, x, y, 0.1), std(t.from, 0.45))), p); return nav;
}
const pill = (t, w, h, label) => part(w, h, { body: t.from, r: h / 2, d: 0.17, draw: ({ g, R, W }) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, t.from); l.addColorStop(1, t.to); R(0.02, 0.02, w - 0.04, h - 0.04, h / 2, l); W(label, w / 2, h * 0.53, Math.min(h * 0.42, (w - h * 0.8) / label.length / 0.56), t.on, 600, 'center'); } });

/* --- Les six familles de composants, déclinées par écran : nav, header, rows, card, chart, button --- */
function kitOf(i) {
  const t = THEMES[i], RED = '#d8433b';
  if (i === 0) {
    const [set, rest, avg, avgL, max, maxL, go, chips] = T.ath, w = 2.14, pts = [[-0.86, -0.56], [-0.52, 0.16], [-0.3, -0.14], [0, 0.34], [0.24, 0.26], [0.5, 0.31], [0.68, 0.34], [0.86, 0.06]];
    return {
      nav: tab(part(w, 0.5, { body: t.panel, r: 0.2, draw: ({ g }) => { for (let k = 0; k < 5; k++) if (k !== 2) icon(g, k, 0.27 + k * 0.4, 0.25, 0.2, t.muted); } }), t, 2, 0.34, 0.1, 0, 0),
      header: part(w, 0.46, { body: t.panel, r: 0.16, draw: ({ W }) => { W('AMRAP', w / 2, 0.24, 0.2, t.text, 600, 'center'); } }),
      rows: part(2.3, 0.56, { body: t.panel, r: 0.16, draw: ({ R, W }) => chips.forEach((c, k) => { R(0.1 + k * 0.72, 0.12, 0.66, 0.32, 0.16, t.raised); W(c, 0.43 + k * 0.72, 0.285, 0.125, t.text, 500, 'center'); }) }),
      card: part(w, 0.82, { body: t.panel, r: 0.16, draw: ({ R, W }) => { W(set, 0.18, 0.27, 0.21, t.text, 600); W(rest, 0.18, 0.55, 0.15, t.muted, 400); R(w - 0.86, 0.17, 0.7, 0.3, 0.15, t.raised); W('12:00', w - 0.51, 0.325, 0.165, t.text, 500, 'center'); } }),
      chart: part(w, 1.62, { body: t.panel, r: 0.16, draw: ({ g, W }) => { W(avg, 0.18, 0.25, 0.19, t.text, 600); W(avgL, 0.18, 0.46, 0.125, t.muted, 400); W(max, w - 0.18, 0.25, 0.19, t.text, 600, 'right'); W(maxL, w - 0.18, 0.46, 0.125, t.muted, 400, 'right'); g.strokeStyle = '#4f5c18'; g.lineWidth = 0.012; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0.18, 0.78 + k * 0.3); g.lineTo(w - 0.18, 0.78 + k * 0.3); g.stroke(); } }, relief: [[(() => { const x = wire(pts.map(([a, b]) => [a, b - 0.24]), 0.024, 0.13); return x; })(), t.from, 0.35]] }),
      button: pill(t, w, 0.5, go)
    };
  }
  const here = i === 1 ? 2 : 0, rail = tab(part(0.6, 3.52, { body: t.panel, r: 0.18, draw: ({ g }) => { [0, 1, 2, 3, 4].forEach(k => { if (k !== here) icon(g, k, 0.3, 0.9 + k * 0.48, 0.2, t.muted); }); g.fillStyle = t.text; [[0.2, 0.3], [0.26, 0.42]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x + 0.05, y - 0.07); g.lineTo(x + 0.2, y - 0.07); g.lineTo(x + 0.14, y + 0.03); g.lineTo(x - 0.01, y + 0.03); g.fill(); }); } }), t, here, 0.42, 0.12, 0, i === 1 ? -0.1 : 0.86);
  if (i === 1) {
    const [who, last, days, inj, where, why, lift, kg, go] = T.coach;
    return {
      nav: rail,
      header: part(3.2, 0.5, { body: t.panel, r: 0.2, draw: ({ W }) => { W(who, 0.56, 0.265, 0.23, t.text, 600); }, relief: [[disc(0.15, 0.06, -1.3, 0, 0.12), '#c98d62']] }),
      rows: part(2.3, 2.92, { body: t.panel, r: 0.18, draw: ({ R, W }) => { W(last, 0.18, 0.28, 0.18, t.text, 600); days.forEach((d, k) => { const y = 0.52 + k * 0.58; R(0.14, y, 2.02, 0.5, 0.12, t.raised); W(d, 0.28, y + 0.17, 0.145, t.text, 600); W('9:00 - 10:15', 0.28, y + 0.36, 0.115, t.muted, 400); }); }, relief: days.map((d, k) => [disc(0.085, 0.05, 0.84, 0.69 - k * 0.58, 0.11), ['#e8843a', '#3fb98a', '#3fb98a', RED][k]]) }),
      card: part(2.35, 1.05, { body: '#ffe6e2', r: 0.18, draw: ({ W }) => { W(inj, 0.32, 0.26, 0.14, RED, 500); W(where, 0.32, 0.51, 0.21, '#a5271f', 600); W(why, 0.32, 0.77, 0.13, RED, 400); }, relief: [[plate(0.08, 0.7, 0.04, 0.05, 0.015, -1.02, 0, 0.1), RED]] }),
      chart: part(2.35, 1.72, { body: t.panel, r: 0.18, draw: ({ g, W }) => { W(lift, 0.18, 0.28, 0.18, t.text, 600); W(kg, 2.17, 1.44, 0.3, t.text, 700, 'right'); const l = g.createLinearGradient(0, 0.5, 0, 1.5); l.addColorStop(0, 'rgba(97,81,237,.42)'); l.addColorStop(1, 'rgba(97,81,237,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(0.18, 1.3); g.bezierCurveTo(0.9, 1.25, 0.9, 0.7, 2.16, 0.58); g.lineTo(2.16, 1.5); g.lineTo(0.18, 1.5); g.fill(); }, relief: [[wire(Array.from({ length: 13 }, (_, k) => { const u = k / 12, a = 1 - u, bx = 0.18 * a ** 3 + 2.7 * a * a * u + 2.7 * a * u * u + 2.16 * u ** 3, by = 1.3 * a ** 3 + 3.75 * a * a * u + 2.1 * a * u * u + 0.58 * u ** 3; return [bx - 1.175, 0.86 - by]; }), 0.026, 0.13), t.from]] }),
      button: pill(t, 1.45, 0.46, go)
    };
  }
  const [name, plan, trial, wk, money, months, go] = T.owner, on = [[0, 1], [1, 1], [1, 0], [2, 1], [2, 0], [4, 1], [4, 0], [5, 1]];
  return {
    nav: rail,
    header: part(3.2, 0.5, { body: t.panel, r: 0.2, draw: ({ W }) => { W(name, 0.22, 0.265, 0.25, t.text, 600); } }),
    rows: part(2.3, 1.72, { body: t.panel, r: 0.18, draw: ({ R, W }) => { W(plan, 0.16, 0.24, 0.165, t.text, 600); [['12:15', '#331c1b', '#e87d35'], ['13:00', '#331c1b', '#e87d35'], ['17:30', '#1e1a32', '#8174f1'], ['18:30', '#0f1f27', '#6cc4ee']].forEach(([h, bg, c], k) => { const y = 0.43 + k * 0.305; R(0.14, y, 2.02, 0.265, 0.05, bg); W(h, 0.28, y + 0.14, 0.13, c, 600); W('WOD', 0.78, y + 0.14, 0.13, t.text, 600); }); }, relief: ['#e87d35', '#e87d35', '#8174f1', '#6cc4ee'].map((c, k) => [plate(0.06, 0.265, 0.02, 0.05, 0.012, -0.98, 0.2975 - k * 0.305, 0.1), c]) }),
    card: part(4.77, 1.05, { body: t.panel, r: 0.18, draw: ({ R, W }) => { W(money, 0.2, 0.24, 0.18, t.text, 600); months.forEach((m, k) => { const y = 0.5 + k * 0.32; W(m, 0.2, y + 0.02, 0.135, t.muted, 400); R(1.4, y - 0.09, 3.16, 0.2, 0.1, t.raised); }); }, relief: [[plate(2.1, 0.2, 0.1, 0.09, 0.02, 0.065, 0.035, 0.08), t.to], [plate(2.9, 0.2, 0.1, 0.09, 0.02, 0.465, -0.285, 0.08), '#8174f1']] }),
    chart: part(2.35, 1.72, { body: t.panel, r: 0.18, draw: ({ g, W }) => { W(trial, 0.18, 0.24, 0.165, t.text, 600); wk.forEach((d, k) => W(d, 0.27 + k * 0.3, 0.62, 0.13, k === 2 ? '#a49ff5' : t.muted, 500, 'center')); g.fillStyle = '#4a4a50'; for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(0.27 + k * 0.3, 0.95 + j * 0.38, 0.025, 0, 7); g.fill(); } }, relief: [[merge(on.map(([k, j]) => disc(0.115, 0.08, -0.905 + k * 0.3, -0.09 - (1 - j) * 0.38, 0.13, 26))), t.to]] }),
    button: pill(t, 1.45, 0.46, go)
  };
}

/* Place de chaque pièce sur l'écran : [x, y] proposé par l'IA, puis [x, y] après la main du designer.
   L'ordre est celui de la pose ; « hold » est la pièce que le designer attrape. */
const X = 0.335, LAYOUT = [
  { size: [2.5, 4.9, 0.36], hold: 'button', at: { header: [0, 1.98], card: [0, 1.22], button: [0, 0.44, 0, -1.32], chart: [0, -0.75, 0, -0.11], nav: [0, -1.94] } },
  { size: [5.8, 3.9, 0.24], hold: 'card', at: { nav: [-2.5, 0], header: [-0.45, 1.5], button: [1.995, 1.5], rows: [-0.9, -0.31], chart: [1.545, 0.29, 1.545, -0.91], card: [1.545, -1.245, 1.545, 0.625] } },
  { size: [5.8, 3.9, 0.24], hold: 'card', at: { nav: [-2.5, 0], header: [-0.45, 1.5], button: [1.995, 1.5], card: [X, 0.625, X, -1.245], rows: [-0.9, -0.91, -0.9, 0.29], chart: [1.545, -0.91, 1.545, 0.29] } }
];
const FAMILIES = ['nav', 'header', 'button', 'rows', 'card', 'chart'], FACE = 0.16;

/* Les pièces « à vide » : plausibles, génériques, un peu de travers */
function badKit() {
  const [hi, lorem, opt, more] = T.bad, serif = (g, t, x, y, s, c, a = 'center') => { g.font = `700 ${s}px Georgia, 'Times New Roman', serif`; g.fillStyle = c; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  return [
    [part(2.3, 1.15, { body: '#c65bd6', r: 0.05, draw: ({ g }) => { const l = g.createLinearGradient(0, 0, 2.3, 1.15); l.addColorStop(0, '#6d5dfc'); l.addColorStop(1, '#ff6fb1'); g.fillStyle = l; g.fillRect(0, 0, 2.3, 1.15); serif(g, hi, 1.15, 0.52, 0.34, '#fff'); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0.55, 0.82, 1.2, 0.05); } }), -0.04, 1.62, 0.05],
    [part(1.02, 1.05, { body: '#ffffff', r: 0.3, draw: ({ g, R, W }) => { g.fillStyle = '#ffb547'; g.beginPath(); g.arc(0.51, 0.36, 0.19, 0, 7); g.fill(); W(opt + ' 1', 0.51, 0.7, 0.16, '#333', 600, 'center'); R(0.2, 0.84, 0.62, 0.04, 0.02, '#bbb'); } }), -0.62, 0.42, -0.07],
    [part(1.12, 0.92, { body: '#dff3ff', r: 0.02, draw: ({ g, R }) => { g.fillStyle = '#2aa3dd'; g.fillRect(0.4, 0.16, 0.32, 0.32); serif(g, opt + ' 2', 0.56, 0.64, 0.17, '#135'); R(0.2, 0.78, 0.72, 0.04, 0, '#9cc'); } }), 0.56, 0.34, 0.06],
    [part(2.05, 0.86, { body: '#e4e4e4', r: 0.12, draw: ({ g, R }) => { serif(g, lorem, 0.16, 0.25, 0.2, '#555', 'left'); for (let k = 0; k < 3; k++) R(0.16, 0.44 + k * 0.12, [1.7, 1.5, 1.1][k], 0.045, 0.02, '#aaa'); } }), 0.1, -0.68, -0.035],
    [part(1.5, 0.52, { body: '#2f7bff', r: 0.05, d: 0.14, draw: ({ W }) => { W(more, 0.75, 0.27, 0.2, '#fff', 700, 'center'); } }), -0.3, -1.72, 0.09]
  ];
}

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), again = $('[data-at-again]'), asks = [...root.querySelectorAll('[data-at-ask]')], tell = t => { if (say.textContent !== t) say.textContent = t; };
  const S = createStage(root, {
    fov: 26, ambient: 0x101118, exposure: 1.05, sky: ['#e6e8ff', '#2a2733', 0.75], key: { color: '#fff6ec', power: 2.7, from: [-5, 11, 9], half: 10.5 },
    panels: [{ pos: [0, 10, 4], size: [14, 4], color: '#e8ebff', power: 3 }, { pos: [-10, 4, 6], size: [4, 7], color: '#ffffff', power: 2.8 }, { pos: [10, 3, 2], size: [3, 8], color: '#8f7bff', power: 4 }]
  }), { scene, camera } = S;

  /* --- Studio : sol et fond d'un seul tenant --- */
  { const g = new PlaneGeometry(70, 46, 1, 46), p = g.attributes.position, R = 6, B = -7.5; // s : distance déroulée depuis l'avant
    for (let i = 0; i < p.count; i++) { const s = p.getY(i), q = R * Math.PI / 2, a = clamp(s / q) * Math.PI / 2, u = s < 0 ? [0, B - s] : s < q ? [R - R * Math.cos(a), B - R * Math.sin(a)] : [R + s - q, B - R]; p.setXYZ(i, p.getX(i), u[0], u[1]); }
    g.computeVertexNormals(); const m = new Mesh(g, std('#23222f', 0.85, 0, { envMapIntensity: 0.3 })); m.receiveShadow = true; scene.add(m); }
  const rim = new SpotLight('#7b61ff', 190, 34, 0.7, 0.9, 1.6); rim.position.set(9, 9, -5); rim.target.position.set(1, 1.5, 0); scene.add(rim, rim.target);

  /* --- Pupitre du design system --- */
  const PW = 6.1, PH = 3.75, desk = new Group(), panel = new Group(); scene.add(desk); desk.add(panel);
  panel.add(cast(new Mesh(plate(PW, PH, 0.28, 0.3, 0.05), std('#26262f', 0.5, 0.1))));
  const SLOTS = FAMILIES.map((f, k) => V(-1.95 + (k % 3) * 1.95, 1.07 - Math.floor(k / 3) * 1.34, 0.3)), well = new MeshStandardMaterial({ color: '#15151c', roughness: 0.7, envMapIntensity: 0.3 });
  SLOTS.forEach(s => { const m = new Mesh(plate(1.82, 1.2, 0.16, 0.02, 0.005, s.x, s.y, 0.295), well); m.receiveShadow = true; panel.add(m); });
  const edge = std(VIOLET, 0.4, 0, { emissive: VIOLET, emissiveIntensity: 0 }), led = new Mesh(plate(PW - 0.5, 0.05, 0.025, 0.02, 0.005, 0, -PH / 2 + 0.1, 0.295), edge); panel.add(led);
  const name = new Mesh(new PlaneGeometry(3.1, 0.4), new MeshBasicMaterial({ map: face(3.1, 0.4, ({ W }) => W(T.ds, 0.02, 0.21, 0.27, '#ffffff', 600), 190), transparent: true })); name.position.set(-1.28, -1.48, 0.303); panel.add(name);
  const pads = THEMES[0].ramp.map((c, k) => { const m = cast(new Mesh(plate(0.3, 0.3, 0.09, 0.1, 0.03), std(c, 0.4))); m.position.set(1.18 + k * 0.38, -1.48, 0.28); panel.add(m); return m; });

  /* --- Écrans --- */
  const kits = [0, 1, 2].map(kitOf);
  const tickG = (() => { const a = new BoxGeometry(0.07, 0.2, 0.05), b = new BoxGeometry(0.07, 0.36, 0.05); a.rotateZ(0.78); a.translate(-0.1, -0.05, 0.08); b.rotateZ(-0.62); b.translate(0.07, 0.015, 0.08); return merge([a, b]); })();
  const boards = LAYOUT.map(({ size: [w, h, r] }, i) => {
    const g = new Group(), skin = std(THEMES[i].surface, 0.6), ok = new Group(); g.add(cast(new Mesh(plate(w + 0.14, h + 0.14, r + 0.07, 0.14, 0.05), std('#a9abbd', 0.28, 0.75, { envMapIntensity: 1 }))));
    const f = new Mesh(plate(w, h, r, 0.05, 0.01, 0, 0, FACE - 0.05), skin); f.receiveShadow = true; g.add(f);
    ok.add(cast(new Mesh(disc(0.33, 0.12, 0, 0, 0), std(OK, 0.4))), new Mesh(tickG, std('#ffffff', 0.5))); ok.position.set(w / 2 - 0.06, h / 2 - 0.06, 0.34); ok.visible = false; g.add(ok);
    g.visible = false; scene.add(g); return { g, skin, ok, i, spot: null, done: false, parts: {}, bob: i * 1.7 };
  });
  const homes = kits.map(k => FAMILIES.map(f => { const o = k[f], c = o.clone(), s = Math.min(1.56 / o.userData.w, 0.98 / o.userData.h, 0.85); c.scale.setScalar(s); c.visible = false; panel.add(c); return c; }));
  const bad = badKit();

  /* --- Bras robot --- */
  const L1 = 3.55, L2 = 3.35, LH = 0.78, shell = std('#eceaf2', 0.32, 0.05, { envMapIntensity: 0.8 }), joint = std('#2b2b36', 0.4, 0.4), ring = std(VIOLET, 0.35, 0, { emissive: VIOLET, emissiveIntensity: 1.1 });
  const robot = new Group(), turret = new Group(), upper = new Group(), fore = new Group(), head = new Group(), column = new Group(); scene.add(robot, head); robot.add(column, turret); turret.add(upper); upper.add(fore); fore.position.x = L1;
  const cyl = (r1, r2, h, y, n = 40) => { const g = new CylinderGeometry(r1, r2, h, n); g.translate(0, y, 0); return g; }, axle = (r, d) => { const g = new CylinderGeometry(r, r, d, 36); g.rotateX(Math.PI / 2); return g; }, hoop = (r, t, z) => { const g = new TorusGeometry(r, t, 10, 40); g.translate(0, 0, z); return g; };
  column.add(cast(new Mesh(merge([cyl(1.12, 1.25, 0.22, 0.11), cyl(0.82, 0.95, 0.5, 0.45)]), joint)));
  const post = cast(new Mesh(cyl(0.72, 0.8, 1, 0.5), shell)); column.add(post);
  const halo = new TorusGeometry(0.8, 0.045, 10, 48); halo.rotateX(Math.PI / 2); const collar = new Mesh(halo, ring); turret.add(collar); collar.position.y = -0.52;
  turret.add(cast(new Mesh(merge([plate(1.15, 1.25, 0.4, 0.24, 0.05, 0, -0.1, 0.42), plate(1.15, 1.25, 0.4, 0.24, 0.05, 0, -0.1, -0.66), cyl(0.7, 0.72, 0.3, -0.55)]), shell)));
  turret.add(cast(new Mesh(axle(0.42, 1.44), joint)), new Mesh(merge([hoop(0.3, 0.035, 0.73), hoop(0.3, 0.035, -0.73)]), ring));
  upper.add(cast(new Mesh(link(L1, 0.52, 0.4, 0.62), shell)));
  fore.add(cast(new Mesh(axle(0.36, 1.12), joint)), new Mesh(merge([hoop(0.25, 0.032, 0.57), hoop(0.25, 0.032, -0.57)]), ring), cast(new Mesh(merge([link(L2, 0.42, 0.24, 0.2, 0.43), link(L2, 0.42, 0.24, 0.2, -0.43)]), shell)), cast(new Mesh(axle(0.2, 1.1).translate(L2, 0, 0), joint)));
  const badge = new Mesh(new PlaneGeometry(0.9, 0.6), new MeshBasicMaterial({ map: face(0.9, 0.6, ({ W }) => W(T.ai, 0.45, 0.32, 0.5, '#4a36c9', 700, 'center'), 220), transparent: true })); badge.position.set(1.55, 0, 0.315); upper.add(badge);
  /* tête : du poignet (origine) vers la ventouse, le long de -y */
  head.add(cast(new Mesh(merge([(() => { const g = new SphereGeometry(0.27, 24, 18); return g; })(), cyl(0.17, 0.2, 0.36, -0.3)]), joint)), cast(new Mesh(cyl(0.2, 0.36, 0.2, -0.56), shell)), new Mesh(cyl(0.37, 0.37, 0.06, -0.69), ring), cast(new Mesh(cyl(0.3, 0.26, 0.08, -0.74), joint)));

  /* --- Curseur du designer --- */
  const me = new Group(), arrow = new Shape(); [[0, 0], [0.36, -1], [0.52, -0.54], [1, -0.36]].forEach(([x, y], k) => (k ? arrow.lineTo(x, y) : arrow.moveTo(x, y))); arrow.closePath();
  const arrowG = new ExtrudeGeometry(arrow, { depth: 0.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 4 }), warm = std(ORANGE, 0.4, 0, { emissive: ORANGE, emissiveIntensity: 0.28 });
  const label = new Group(); me.add(cast(new Mesh(arrowG, warm), false), label); label.add(cast(new Mesh(plate(1.62, 0.5, 0.25, 0.1, 0.03), warm), false));
  const tag = new Mesh(new PlaneGeometry(1.62, 0.5), new MeshBasicMaterial({ map: face(1.62, 0.5, ({ W }) => W(T.me, 0.81, 0.265, 0.27, '#24100a', 600, 'center'), 220), transparent: true })); tag.position.z = 0.106; label.add(tag); scene.add(me);
  /* cadre de sélection */
  const sel = new Group(), bars = [0, 1, 2, 3].map(() => { const m = new Mesh(new BoxGeometry(1, 1, 0.03), new MeshBasicMaterial({ color: ORANGE })); sel.add(m); return m; }), knobs = [0, 1, 2, 3].map(() => { const m = new Mesh(new BoxGeometry(0.13, 0.13, 0.05), new MeshBasicMaterial({ color: '#ffffff' })); sel.add(m); return m; }); sel.visible = false;
  const select = o => { if (!o) { sel.visible = false; return; } const w = o.userData.w + 0.1, h = o.userData.h + 0.1; bars.forEach((b, k) => { b.scale.set(k < 2 ? w : 0.035, k < 2 ? 0.035 : h, 1); b.position.set(k < 2 ? 0 : (k - 2.5) * w, k < 2 ? (k - 0.5) * h : 0, 0.2); }); knobs.forEach((b, k) => b.position.set((k % 2 - 0.5) * w, (k > 1 ? 0.5 : -0.5) * h, 0.215)); o.add(sel); sel.visible = true; };

  /* --- Effets : onde de pose, lien pointillé vers le composant d'origine --- */
  const waves = [0, 1, 2, 3].map(() => { const m = new Mesh(new TorusGeometry(1, 0.026, 8, 64), new MeshBasicMaterial({ transparent: true, blending: AdditiveBlending, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 9, size: 1 }; });
  const ping = (p, q, color, size = 1.2) => { const w = waves.reduce((a, b) => (b.t > a.t ? b : a)); w.t = 0; w.size = size; w.m.position.copy(p).addScaledVector(V(0, 0, 1).applyQuaternion(q), 0.3); w.m.quaternion.copy(q); w.c = new Color(color); };
  const DOTS = 26, dots = new InstancedMesh(new SphereGeometry(0.058, 8, 6), new MeshBasicMaterial({ color: '#b3a4ff' }), DOTS), trail = { a: V(0, 0, 0), b: V(0, 0, 0), k: 0, on: false }, tmp = new Object3D(); dots.frustumCulled = false; scene.add(dots);

  /* --- Disposition : large ou téléphone --- */
  let N = null; const qDesk = new Quaternion(), qBoard = new Quaternion();
  function layout() {
    if (N === S.narrow) return; N = S.narrow; const n = N, a = n ? 0.98 : 0.92;
    desk.position.set(n ? 0.1 : -4.35, n ? 1.55 : 1.62, n ? 3.3 : 2.1); desk.scale.setScalar(n ? 0.92 : 0.95); desk.rotation.y = n ? 0 : 0.14; label.position.set(n ? -0.1 : 1.42, n ? -1.36 : -1.12, 0); panel.rotation.x = -a;
    robot.position.set(n ? -2.3 : -0.55, 0, n ? -0.7 : 0.1); robot.userData.h = n ? 2.5 : 1.7; post.scale.y = robot.userData.h - 0.95; post.position.y = 0.4; turret.position.y = robot.userData.h;
    spots.easel = n ? [1, 0, 0].map(k => [V(k ? 1.05 : 1.15, k ? 5.65 : 5.35, -1.1), -0.1, k ? 0.98 : 0.8]) : [0, 1, 2].map(() => [V(3.75, 3.05, 0), -0.24, 1]); spots.away = [V(n ? 6 : 12, n ? 5.6 : 3.05, -1.5), -0.6, 0.9];
    spots.wall = n ? [[V(-2.35, 8.95, -4), 0.12, 0.48], [V(0.2, 9.05, -4), 0, 0.46], [V(3.1, 9.05, -4), -0.1, 0.46]] : [[V(-8.1, 4.55, -3.4), 0.3, 0.66], [V(-4.9, 4.75, -3.8), 0.18, 0.7], [V(-1.2, 5.6, -5), 0.05, 0.6]];
    boards.forEach(b => { if (b.spot) put(b, b.spot); }); scene.updateMatrixWorld(true); rest();
  }
  const spots = {}, spotOf = (b, s) => (s === 'away' ? spots.away : spots[s][b.i]);
  function put(b, s) { const [p, y, k] = spotOf(b, s); b.spot = s; b.base = p.clone(); b.g.position.copy(p); b.g.rotation.set(-0.05, y, 0); b.g.scale.setScalar(k); b.g.visible = true; }

  /* --- Bras : une pointe et une orientation de surface, le reste en découle --- */
  const tip = V(-2, 5, 2.4), tq = new Quaternion(), dir = V(0, 0, 0), wrist = V(0, 0, 0), DOWN = V(0, -1, 0);
  const restQ = new Quaternion().setFromUnitVectors(V(0, 0, 1), V(0.1, 0.75, 0.65).normalize()), restP = () => (N ? V(-2.15, 4.7, 2.7) : V(-0.9, 4.3, 3.3)); // tête penchée vers le pupitre
  const rest = () => { tip.copy(restP()); tq.copy(restQ); };
  function solve() {
    dir.set(0, 0, -1).applyQuaternion(tq); wrist.copy(tip).addScaledVector(dir, -LH); const B = robot.position, dx = wrist.x - B.x, dz = wrist.z - B.z, r = Math.hypot(dx, dz), y = wrist.y - robot.userData.h, D = clamp(Math.hypot(r, y), 0.6, L1 + L2 - 0.02), a = Math.atan2(y, r), b = Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), c = Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1));
    turret.rotation.y = -Math.atan2(dz, dx); upper.rotation.z = a + b; fore.rotation.z = c - Math.PI; head.position.copy(wrist); head.quaternion.setFromUnitVectors(DOWN, dir);
  }

  /* --- Petites chorégraphies : des générateurs nourris par le temps --- */
  const io = t => t * t * (3 - 2 * t), back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  function* tween(d, f) { let t = 0; do { t = Math.min(d, t + (yield)); f(t / d); } while (t < d); }
  function* wait(d) { yield* tween(d, () => {}); }
  function* all(...g) { g.forEach(x => x.next()); while (g.length) { const dt = yield; g = g.filter(x => !x.next(dt).done); } }
  function* later(d, g) { yield* wait(d); yield* g; }
  let held = null, loose = [], run = null, ph = '', live3 = 0, power = 0, theme = 0, zoom = 0, wide = 0, ended = false;
  const cur = { p: V(9, 3, 3), press: 0 };

  function* reach(p, q, d, lift, carry) { const a = tip.clone(), qa = tq.clone(), out = V(0, 0.55, 0.85); yield* tween(d, t => { const e = io(t); tip.lerpVectors(a, p, e).addScaledVector(out, Math.sin(e * Math.PI) * lift); tq.slerpQuaternions(qa, q, e); carry?.(e); }); }
  const world = o => { o.updateWorldMatrix(true, false); return [o.getWorldPosition(V(0, 0, 0)), o.getWorldQuaternion(new Quaternion())]; };
  /* une pièce : prise sur `from` (composant du pupitre, ou rien), posée sur l'écran */
  function* place(b, o, x, y, turn, from, k) {
    const s1 = spotOf(b, 'easel')[2], d = o.userData.d, start = from ? world(from) : [N ? V(-1.2, 3.4, 3.2) : V(-2.2, 2.7, 3), restQ.clone()], s0 = from ? from.scale.x * desk.scale.x : 0.05, n0 = V(0, 0, 1).applyQuaternion(start[1]);
    yield* reach(start[0].clone().addScaledVector(n0, d * s0 + 0.04), start[1], 0.4 * k, 0.5); if (from) from.userData.hop = 0;
    o.visible = true; scene.add(o); held = o; o.scale.setScalar(s0); if (from) { trail.a.copy(start[0]); trail.on = true; }
    const anchor = new Object3D(); b.g.add(anchor); anchor.position.set(x, y, FACE); anchor.rotation.z = turn; const [bp, bq] = world(anchor), n1 = V(0, 0, 1).applyQuaternion(bq), end = bp.clone().addScaledVector(n1, d * s1 + 0.03); b.g.remove(anchor);
    const follow = e => { const s = lerp(s0, s1, from ? smooth(0, 0.75, e) : smooth(0, 0.35, e)); o.scale.setScalar(s); o.quaternion.copy(tq); o.position.copy(tip).addScaledVector(dir.set(0, 0, 1).applyQuaternion(tq), -d * s - 0.03); trail.b.copy(o.position); };
    follow(0); yield* wait(0.05 * k); yield* reach(end, bq, 0.5 * k, 0.75, follow);
    held = null; trail.on = false; b.g.add(o); o.position.set(x, y, FACE); o.rotation.set(0, 0, turn); o.scale.setScalar(1); o.userData.snap = 0; ping(bp, bq, from ? VIOLET : '#777788', Math.min(0.7, o.userData.w * 0.4)); yield* wait(0.07 * k);
  }
  function drop(o, push = 1) { const [p, q] = world(o), s = o.getWorldScale(V(0, 0, 0)).x; scene.add(o); o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(s); o.userData.snap = null; const r = Math.sin(p.x * 91.7 + p.y * 37.3); loose.push({ o, t: 0, v: V(r * 1.3, 1.4 + Math.abs(r) * 1.4, 1.1 * push + Math.abs(r) * 0.6), w: V(2.4 + r * 2, r * 3, r * 4) }); }
  function* fly(b, s, d) { const [p, y, k] = spotOf(b, s), a = b.base.clone(), ya = b.g.rotation.y, ka = b.g.scale.x; b.spot = s; b.g.visible = true; yield* tween(d, t => { const e = io(t); b.base.lerpVectors(a, p, e); b.base.y += Math.sin(e * Math.PI) * 0.5; b.g.position.copy(b.base); b.g.rotation.y = lerp(ya, y, e); b.g.scale.setScalar(lerp(ka, k, e)); }); }
  function* point(p, d) { const a = cur.p.clone(); yield* tween(d, t => { const e = io(t); cur.p.lerpVectors(a, p, e); cur.p.y += Math.sin(e * Math.PI) * 0.35; }); }
  const on = (b, x, y, z = 0.75) => { b.g.updateWorldMatrix(true, false); return b.g.localToWorld(V(x, y, FACE + z)); };
  function* click(b, color = ORANGE) { yield* tween(0.24, t => { cur.press = Math.sin(t * Math.PI); }); cur.press = 0; ping(cur.p.clone().addScaledVector(V(0, 0, 1).applyQuaternion(b.g.quaternion), -0.6), b.g.quaternion, color, 0.8); }
  const away = () => (N ? V(1.9, 4.05, 1.6) : V(4.4, 1.75, 2.8));
  function* flip(i) { const old = homes[theme], neu = homes[i], c0 = pads.map(m => m.material.color.clone()), c1 = THEMES[i].ramp.map(c => new Color(c)), first = power === 0 || old === neu; yield* tween(first ? 0.75 : 0.95, t => { FAMILIES.forEach((f, k) => { const u = clamp(t * 1.9 - k * 0.16), h = u < 0.5; if (!first) { old[k].visible = h; old[k].userData.turn = h ? u * Math.PI : 0; } neu[k].visible = first ? u > 0 : !h; neu[k].userData.turn = first ? (1 - back(u)) * -1.5 : h ? 0 : (u - 1) * Math.PI; }); pads.forEach((m, k) => m.material.color.lerpColors(c0[k], c1[k], smooth(k * 0.12, 0.5 + k * 0.12, t))); }); theme = i; }
  function* rise(d) { const y0 = power; yield* tween(d, t => { power = Math.max(y0, io(t)); }); }

  /* --- L'histoire --- */
  function* improvise() {
    const b = boards[0]; ph = 'void'; tell(T.void); b.skin.color.set('#f1f1f4'); put(b, 'easel');
    for (const [o, x, y, r] of bad) yield* place(b, o, x, y, r, null, 0.82);
    ph = 'no'; yield* all(point(on(b, 0.6, 0.6), 0.7), later(0.35, reach(restP(), restQ, 0.6, 0.2))); tell(T.no); yield* wait(0.5); const c = cur.p.clone(); yield* tween(0.75, t => { cur.p.x = c.x + Math.sin(t * Math.PI * 5) * 0.42 * (1 - t); }); yield* click(b, '#ff4a3d'); bad.forEach(([o]) => drop(o)); yield* wait(1.35);
  }
  function* plug() { if (power === 1) return; ph = 'plug'; tell(T.plug); scene.updateMatrixWorld(true); yield* all(rise(0.9), later(0.45, flip(theme)), point(away(), 0.8)); yield* wait(0.45); }
  function* make(i, k) {
    const b = boards[i], L = LAYOUT[i], names = Object.keys(L.at), skin = new Color(THEMES[i].surface), s0 = b.skin.color.clone(); ph = 'build'; b.done = false; b.ok.visible = false; ui(i);
    tell(T.build[i]); if (b.spot !== 'easel') { put(b, 'away'); } yield* all(b.spot === 'easel' ? tween(0.5, t => b.skin.color.lerpColors(s0, skin, t)) : fly(b, 'easel', 0.8), i !== theme ? flip(i) : wait(0.1), point(away(), 0.6)); b.skin.color.copy(skin);
    for (const f of names) { const o = kits[i][f], [x, y] = L.at[f]; o.userData.f = f; b.parts[f] = o; yield* place(b, o, x, y, 0, homes[i][FAMILIES.indexOf(f)], k); }
    /* le designer attrape une pièce, les autres font de la place */
    ph = 'refine'; const o = kits[i][L.hold], [x, y, x2, y2] = L.at[L.hold]; yield* all(reach(restP(), restQ, 0.8, 0.3), (function* () { yield* point(on(b, x + o.userData.w * (N ? -0.12 : 0.16), y), 0.75); select(o); yield* click(b); })()); tell(T.refine[i]); yield* wait(0.35);
    yield* tween(1, t => { const e = io(t); for (const f of names) { const a = L.at[f], q = kits[i][f]; if (a.length < 4) continue; const g = f === L.hold ? e : smooth(0.2, 0.85, t); q.position.set(lerp(a[0], a[2], g), lerp(a[1], a[3], g), FACE + (f === L.hold ? Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.5 : 0)); } cur.p.copy(on(b, o.position.x + o.userData.w * (N ? -0.12 : 0.16), o.position.y, 0.75 + o.position.z - FACE)); });
    select(null); const [p, q] = world(o); ping(p, q, ORANGE, 0.75); yield* wait(1.25);
    ph = 'ok'; const [w, h] = L.size; yield* point(on(b, w / 2 - (N ? 0.55 : 0.1), h / 2 - (N ? 0.3 : 0.1)), 0.55); tell(T.ok); yield* click(b, OK); b.ok.visible = true; b.done = true; ui(-1); const calmTip = tip.clone(); yield* all(tween(0.45, t => b.ok.scale.setScalar(Math.max(0.01, back(t)))), later(0.35, point(away(), 0.7)), tween(0.9, t => { tip.copy(calmTip).y += Math.sin(t * Math.PI * 4) * 0.3 * (1 - t); })); yield* wait(0.45);
  }
  function* story(first) {
    let i = first, k = 1; if (i < 0) { yield* wait(0.3); yield* improvise(); i = 0; } yield* plug();
    for (;;) { yield* make(i, k); k = 0.7; const next = [1, 2, 3].map(d => (i + d) % 3).find(j => !boards[j].done); if (next === undefined) break; yield* fly(boards[i], 'wall', 0.9); i = next; }
    ph = 'end'; tell(T.end); ended = true; ui(-1); yield* wait(0.1);
  }
  function ui(now) { again.hidden = !ended; asks.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === now)); b.classList.toggle('is-done', boards[i].done); }); }
  /* tout ce qui n'est pas validé tombe ; un écran validé rejoint le mur */
  function clear(i) {
    select(null); cur.press = 0; trail.on = false; if (held) { drop(held, 0.4); held = null; }
    bad.forEach(([o]) => { if (o.parent && o.parent !== scene) drop(o); });
    boards.forEach(b => { if (b.i !== i && b.done) return; Object.values(b.parts).forEach(o => { if (o.parent === b.g) drop(o); }); b.parts = {}; b.done = false; b.ok.visible = false; if (b.i !== i && b.spot) { b.spot = null; b.g.visible = false; } });
    FAMILIES.forEach((f, k) => homes.forEach((h, j) => { h[k].userData.turn = 0; h[k].visible = power > 0 && j === theme; }));
  }
  function* request(i) { const b = boards.find(x => x.i !== i && x.spot === 'easel' && x.done); yield* all(wait(0.55), ...(b ? [fly(b, 'wall', 0.8)] : [])); loose = loose.filter(l => !Object.values(kits[i]).includes(l.o) || (l.o.visible = false)); yield* story(i); }
  function ask(i) { ended = false; ph = ''; clear(i); if (boards[i].spot === 'wall') { boards[i].spot = null; boards[i].g.visible = false; } run = request(i); ui(i); }
  function reset() { loose.forEach(l => { l.o.visible = false; }); loose = []; boards.forEach(b => { b.done = true; }); clear(-1); boards.forEach(b => { Object.values(kits[b.i]).forEach(o => { if (o.parent) o.parent.remove(o); }); b.parts = {}; b.done = false; b.ok.visible = false; b.spot = null; b.g.visible = false; }); ended = false; power = wide = 0; theme = 0; homes.flat().forEach(h => { h.visible = false; }); pads.forEach((m, k) => m.material.color.set(THEMES[0].ramp[k])); ph = ''; rest(); cur.p.copy(away()); run = story(-1); ui(-1); }

  /* --- Une image --- */
  const drag = drift(root), cam = { x: 0, y: 0 }, look = V(0, 0, 0), spin = new Quaternion(), ax = V(1, 0, 0);
  function live(dt) {
    live3 += dt; if (run && run.next(dt).done) run = null;
    panel.position.y = lerp(-4.2, 0, power); desk.visible = power > 0; edge.emissiveIntensity = power * 1.6;
    homes[theme].concat(...homes.filter((h, j) => j !== theme)).forEach(h => { if (!h.visible) return; const k = homes.find(a => a.includes(h)).indexOf(h), u = h.userData; u.hop = u.hop === undefined ? 9 : u.hop + dt; const hop = u.hop < 0.35 ? Math.sin(u.hop / 0.35 * Math.PI) * 0.16 : 0; h.position.copy(SLOTS[k]); h.position.z += 0.05 + hop + Math.abs(Math.sin(u.turn || 0)) * 0.4; h.quaternion.setFromAxisAngle(ax, u.turn || 0); });
    boards.forEach(b => { if (b.spot && b.base) b.g.position.set(b.base.x, b.base.y + (b.spot === 'wall' && !calm ? Math.sin(live3 * 0.8 + b.bob) * 0.07 : 0), b.base.z); });
    kits.concat(bad.map(x => ({ x: x[0] }))).forEach(k => Object.values(k).forEach(o => { const u = o.userData; if (u.snap === undefined || u.snap === null) return; u.snap += dt; const t = u.snap; o.scale.setScalar(1 + 0.09 * Math.exp(-t * 9) * Math.cos(t * 26)); if (t > 0.7) { u.snap = null; o.scale.setScalar(1); } }));
    loose = loose.filter(l => { l.t += dt; l.v.y -= 14 * dt; l.o.position.addScaledVector(l.v, dt); const f = 0.12; if (l.o.position.y < f && l.v.y < 0) { l.o.position.y = f; l.v.y *= -0.32; l.v.x *= 0.6; l.v.z *= 0.6; l.w.multiplyScalar(0.45); } spin.setFromAxisAngle(dir.copy(l.w).normalize(), l.w.length() * dt); l.o.quaternion.premultiply(spin); if (l.t > 1.15) l.o.scale.multiplyScalar(Math.exp(-7 * dt)); if (l.t > 1.8) { l.o.visible = false; scene.remove(l.o); return false; } return true; });
    waves.forEach(w => { w.t += dt; const u = w.t / 0.55; w.m.visible = u < 1; if (u < 1) { w.m.scale.setScalar(lerp(0.3, 1.25, Math.sqrt(u)) * w.size); w.m.material.color.copy(w.c).multiplyScalar(1.3 * (1 - u)); } });
    trail.k = damp(trail.k, trail.on ? 1 : 0, trail.on ? 20 : 6, dt); dots.visible = trail.k > 0.02;
    if (dots.visible) for (let i = 0; i < DOTS; i++) { const u = ((i + (live3 * 5) % 1) / DOTS), a = trail.a, b = trail.b, s = 4 * u * (1 - u); tmp.position.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + s * 0.5, lerp(a.z, b.z, u) + s * 0.65); tmp.scale.setScalar(trail.k * (0.35 + 0.65 * u)); tmp.updateMatrix(); dots.setMatrixAt(i, tmp.matrix); } dots.instanceMatrix.needsUpdate = true;
    zoom = damp(zoom, ph === 'refine' || ph === 'no' || ph === 'ok' ? 1 : 0, 2.2, dt); wide = damp(wide, power > 0 ? 1 : 0, 1.8, dt);
  }
  function frame(dt) {
    layout(); live(dt); cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); const n = N, idle = run || calm ? 0 : Math.sin(live3 * 0.9) * 0.08; if (idle) tip.copy(restP()).y += idle; solve();
    const fit = Math.max((n ? 7.5 : 17) / camera.aspect, n ? 12.6 : 9.2) / 2 / Math.tan(13 * Math.PI / 180), dist = fit * lerp(1, n ? 0.98 : 0.94, zoom) * lerp(n ? 0.94 : 0.86, 1, wide), az = (n ? 0.03 : -0.03) + cam.x * 0.09, el = (n ? 0.2 : 0.235) - cam.y * 0.05;
    look.set(lerp(n ? 0 : -0.55, n ? 0.1 : -0.25, zoom) + (n ? 0 : lerp(1.5, 0, wide)), n ? 3.05 : lerp(2.75, 2.5, wide) - (S.W < 1060 ? 0.85 : 0), 0); camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); camera.lookAt(look);
    me.position.copy(cur.p); if (!run && !calm) me.position.y += Math.sin(live3 * 1.3) * 0.08; me.quaternion.copy(camera.quaternion); me.scale.setScalar((n ? 0.8 : 0.78) * (1 - cur.press * 0.16)); S.draw();
  }

  layout(); S.sizes.push(layout); reset(); again.addEventListener('click', () => { reset(); asks[0].focus({ preventScroll: true }); if (calm) quick(); });
  asks.forEach((b, i) => b.addEventListener('click', () => { ask(i); if (calm) quick(); }));
  /* sans animation : on passe directement au prochain écran validé */
  function quick() {
    let n = 0; const shown = () => boards.find(b => b.done && b.spot === 'easel');
    while (run && !(ph === 'ok' && shown()) && n++ < 4000) live(1 / 30); for (let k = 0; k < 30; k++) live(1 / 30);
    run = null; ph = 'end'; zoom = 0; wide = 1; ended = boards.every(b => b.done); tell(ended ? T.end : T.build[shown().i]); ui(-1); frame(0.001);
  }
  if (still) { S.resize(); layout(); root.classList.add('is-ready'); return { play(steps) { for (const s of steps) { if (typeof s === 'number') for (let t = 0; t < s; t += 1 / 60) live(1 / 60); else if (s === 'again') reset(); else ask(+s[1]); } for (let k = 0; k < 2; k++) frame(0.0001); return [ph, say.textContent, live3.toFixed(1), run ? 'en cours' : 'fini', S.renderer.info.render.calls, S.renderer.info.render.triangles].join(' | '); }, state: () => [ph, live3, !!run] }; }
  if (calm) quick();
  S.run(frame);
}
