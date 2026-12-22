/* ============================================================
   Le chantier sans réseau (étude IBAT Achat mobile)
   On coupe le réseau : les commandes s'empilent, gardées par le
   téléphone. On le rétablit : elles partent d'un coup, le fournisseur
   charge le camion et la grue livre. Six commandes, six travées.
   ============================================================ */
import {
  Group, Mesh, InstancedMesh, Object3D, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, TorusGeometry, LatheGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, SpotLight, AdditiveBlending, Vector2, Vector3, Quaternion, Color
} from './three.min.js';
import { clamp, lerp, smooth, damp, slab, merge, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';

const T = FR ? {
  items: ['Parpaings', 'Ciment', 'Treillis soudé', 'Tubes PVC', 'Isolant', 'Fenêtres'], state: { wait: 'Gardée ici', air: 'Envoi', depot: 'Envoyée', truck: 'En route', done: 'Livrée' },
  head: 'Mes commandes', off: 'Hors ligne', on: 'En ligne', empty: 'Aucune commande', offNote: 'Tout est gardé sur ce téléphone', depot: 'FOURNISSEUR', order: 'Commander', again: 'Nouveau chantier',
  hello: 'Le réseau passe : la commande part tout de suite chez le fournisseur.', cut: 'Plus de réseau. Commandez quand même.', kept: n => n > 1 ? `${n} commandes gardées sur le téléphone.` : '1 commande gardée sur le téléphone.',
  back: n => n > 1 ? `Réseau revenu : ${n} commandes partent d'un coup.` : n ? 'Réseau revenu : la commande part.' : 'Réseau revenu.', ship: 'Le fournisseur livre, la grue décharge.', try: 'Coupez le réseau, puis continuez de commander.', end: 'Tout est livré, sans un coup de fil.'
} : {
  items: ['Concrete blocks', 'Cement', 'Welded mesh', 'PVC pipes', 'Insulation', 'Windows'], state: { wait: 'Saved here', air: 'Sending', depot: 'Sent', truck: 'On its way', done: 'Delivered' },
  head: 'My orders', off: 'Offline', on: 'Online', empty: 'No orders yet', offNote: 'Everything is saved on this phone', depot: 'SUPPLIER', order: 'Order', again: 'New site',
  hello: 'With a signal, the order goes straight to the supplier.', cut: 'No signal. Order anyway.', kept: n => n > 1 ? `${n} orders saved on the phone.` : '1 order saved on the phone.',
  back: n => n > 1 ? `Signal is back: ${n} orders leave at once.` : n ? 'Signal is back: the order leaves.' : 'Signal is back.', ship: 'The supplier delivers, the crane unloads.', try: 'Cut the network, then keep ordering.', end: 'Everything delivered, without a phone call.'
};
const RED = '#d3222a', BX = -4.9, BW = 6.3, BZ = -4.4, BD = 4.7, LEVEL = 1.75, CRANE = [3.35, -2.6], DROP = [2.1, 4.35], HOME = 8.3;

/* --- Petite boîte à outils de modelage --- */
const std = (color, roughness = 0.7, metalness = 0, more = {}) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6, ...more });
const box = (w, h, d, x, y, z, ry = 0) => { const g = new BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };
const tube = (r, h, x, y, z, n = 14, r2 = r) => { const g = new CylinderGeometry(r2, r, h, n); g.translate(x, y, z); return g; };
const up = new Vector3(0, 1, 0), dir = new Vector3(), turn = new Quaternion();
const strut = (a, b, r = 0.05) => { dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = dir.length(), g = new BoxGeometry(r, l, r); g.applyQuaternion(turn.setFromUnitVectors(up, dir.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
const solid = (list, mat) => { const m = new Mesh(merge(list), mat); m.castShadow = m.receiveShadow = true; return m; };
/* Poutre en treillis : quatre membrures et des diagonales, le long de y */
function lattice(h, w, step, r = 0.07) {
  const s = w / 2, c = [[-s, -s], [s, -s], [s, s], [-s, s]], out = c.map(([x, z]) => box(r * 1.3, h, r * 1.3, x, h / 2, z));
  for (let y = 0, i = 0; y < h - 0.01; y += step, i++) c.forEach(([x, z], k) => { const [u, v] = c[(k + 1) % 4], e = Math.min(h, y + step); out.push(strut(i % 2 ? [x, y, z] : [u, y, v], i % 2 ? [u, e, v] : [x, e, z], r * 0.7), strut([x, e, z], [u, e, v], r * 0.7)); });
  return out;
}

/* --- Les six palettes --- */
function goods(M) {
  const wood = () => { const l = []; for (const z of [-0.36, -0.12, 0.12, 0.36]) l.push(box(1.12, 0.045, 0.17, 0, 0.13, z)); for (const x of [-0.45, 0, 0.45]) l.push(box(0.12, 0.1, 0.88, x, 0.055, 0)); return l; };
  const load = [
    () => { const l = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) l.push(box(0.32, 0.2, 0.38, -0.34 + x * 0.34, 0.26 + y * 0.215, -0.2 + z * 0.4)); return [[l, M.block]]; },
    () => { const l = []; for (let y = 0; y < 4; y++) for (let k = 0; k < 2; k++) { const g = slab(y % 2 ? 0.52 : 1.02, y % 2 ? 0.84 : 0.4, 0.12, 0.17, 0.07, 5); g.translate(y % 2 ? -0.26 + k * 0.53 : 0, 0.155 + y * 0.155, y % 2 ? 0 : -0.21 + k * 0.42); l.push(g); } return [[l, M.bag]]; },
    () => { const l = []; for (let k = 0; k < 5; k++) { for (let i = 0; i < 7; i++) l.push(box(1.24, 0.022, 0.022, 0, 0.19 + k * 0.075, -0.42 + i * 0.14)); for (let i = 0; i < 9; i++) l.push(box(0.022, 0.022, 0.94, -0.56 + i * 0.14, 0.21 + k * 0.075, 0)); } return [[l, M.steel]]; },
    () => { const l = []; for (let y = 0; y < 4; y++) for (let i = 0; i < 5 - (y % 2); i++) { const g = new CylinderGeometry(0.085, 0.085, 1.5, 12); g.rotateZ(Math.PI / 2); g.translate(0, 0.24 + y * 0.15, -0.35 + i * 0.175 + (y % 2) * 0.087); l.push(g); } return [[l, M.pvc]]; },
    () => { const l = []; for (let y = 0; y < 2; y++) for (let i = 0; i < 2; i++) { const g = new CylinderGeometry(0.21, 0.21, 1.05, 22); g.rotateZ(Math.PI / 2); g.translate(0, 0.365 + y * 0.41, -0.215 + i * 0.43); l.push(g); } return [[l, M.wool]]; },
    () => { const f = [], g = []; for (let i = 0; i < 4; i++) { const z = -0.3 + i * 0.2; f.push(box(0.98, 0.07, 0.08, 0, 0.19, z), box(0.98, 0.07, 0.08, 0, 1, z), box(0.07, 0.88, 0.08, -0.455, 0.595, z), box(0.07, 0.88, 0.08, 0.455, 0.595, z)); g.push(box(0.86, 0.76, 0.02, 0, 0.595, z)); } return [[f, M.white], [g, M.glass]]; }
  ];
  return load.map(f => { const g = new Group(); g.add(solid(wood(), M.wood)); f().forEach(([l, m]) => g.add(solid(l, m))); return g; });
}

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), btn = $('[data-pl-order]'), nets = [...root.querySelectorAll('[data-pl-net]')], tell = t => { if (say.textContent !== t) say.textContent = t; };
  const S = createStage(root, {
    fov: 24, ambient: 0x12131a, exposure: 1.08, sky: ['#cfd6ff', '#4a3a30', 1.15], key: { color: '#dfe4ff', power: 2.5, from: [-9, 14, 7], half: 14 },
    panels: [{ pos: [0, 10, 3], size: [14, 3], color: '#aebcff', power: 2.6 }, { pos: [-10, 4, 5], size: [4, 6], color: '#ffffff', power: 2.4 }, { pos: [10, 3, -6], size: [4, 7], color: '#ff7a4a', power: 4 }]
  }), { scene, camera } = S;
  const M = {
    earth: std('#6a5a4d', 1, 0, { envMapIntensity: 0.25 }), edge: std('#2a2c38', 0.55, 0.3), road: std('#3a3d49', 0.95), line: std('#c9ccd8', 0.8), slab: std('#8d919d', 0.85), dark: std('#4c505c', 0.8), red: std(RED, 0.42, 0.15), steel: std('#59606f', 0.42, 0.7), white: std('#e6e8ee', 0.5), glass: std('#8fc4ff', 0.12, 0.1, { transparent: true, opacity: 0.5 }),
    wood: std('#a9794a', 0.85), block: std('#a3a7b0', 0.95), bag: std('#cdb891', 0.9), pvc: std('#e27a35', 0.45), wool: std('#e9c54c', 0.95), brick: std('#b0573f', 0.9), pane: std('#1c2233', 0.2, 0.2, { emissive: '#ffc070', emissiveIntensity: 0 }), vest: std('#ff7a1c', 0.7, 0, { emissive: '#ff5a00', emissiveIntensity: 0.18 }), skin: std('#d9a07c', 0.7), jean: std('#33415f', 0.85), helmet: std('#f4f5f8', 0.35), lamp: new MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false })
  };

  /* --- Terrain --- */
  const top = slab(21.4, 14, 1.3, 0.5, 0.06, 10), base = slab(21.9, 14.5, 1.5, 0.34, 0.08, 10); top.translate(0, -0.5, 0); base.translate(0, -0.8, 0);
  const land = solid([top], M.earth); scene.add(land, solid([base], M.edge));
  const road = slab(13.6, 2.5, 0.15, 0.05, 0.01); road.translate(3.85, 0, DROP[1]); scene.add(solid([road], M.road)); const dash = []; for (let x = -1.8; x < 10.4; x += 1.2) dash.push(box(0.6, 0.012, 0.07, x, 0.056, DROP[1])); scene.add(solid(dash, M.line));

  /* --- L'immeuble : dalles, poteaux, noyau, fers en attente --- */
  const floors = [], posts = [], bars = []; for (let i = 0; i <= 3; i++) { const g = slab(BW + 0.3, BD + 0.3, 0.06, 0.2, 0.02, 3); g.translate(BX + BW / 2, i * LEVEL, BZ + BD / 2); floors.push(g); }
  for (let i = 0; i < 4; i++) for (const x of [0.15, BW / 2, BW - 0.15]) for (const z of [0.15, BD / 2, BD - 0.15]) { if (i < 3) posts.push(box(0.26, LEVEL - 0.2, 0.26, BX + x, i * LEVEL + 0.2 + (LEVEL - 0.2) / 2, BZ + z)); else for (const [a, b] of [[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]]) bars.push(box(0.025, 0.75, 0.025, BX + x + a, 3 * LEVEL + 0.55, BZ + z + b)); }
  posts.push(box(1.5, 3 * LEVEL + 1.1, 1.4, BX + 1.1, (3 * LEVEL + 1.1) / 2, BZ + 0.95)); scene.add(solid(floors, M.slab), solid(posts, M.dark), solid(bars, M.steel));
  /* échafaudage, côté gauche */
  const sc = [], planks = []; for (let i = 0; i < 4; i++) for (const x of [-0.35, -1.15]) sc.push(tube(0.035, 3 * LEVEL + 0.9, BX + x, (3 * LEVEL + 0.9) / 2, BZ + 0.2 + i * 1.42, 8)); for (let k = 1; k <= 3; k++) { planks.push(box(0.8, 0.06, 4.5, BX - 0.75, k * LEVEL + 0.02, BZ + 2.33)); for (const x of [-0.35, -1.15]) for (const h of [0, 0.5, 0.95]) sc.push(box(0.045, 0.045, 4.4, BX + x, k * LEVEL + h, BZ + 2.33)); } for (let i = 0; i < 3; i++) sc.push(strut([BX - 1.15, i * LEVEL, BZ + 0.2 + i * 1.42], [BX - 1.15, (i + 1) * LEVEL, BZ + 1.62 + i * 1.42], 0.045)); scene.add(solid(sc, M.steel), solid(planks, M.wood));
  /* six travées en façade : un mur, une fenêtre qui s'allume */
  const bays = Array.from({ length: 6 }, (_, i) => { const g = new Group(), w = BW / 2 - 0.36, h = LEVEL - 0.2, a = []; for (let r = 0; r < 9; r++) { const y = (r + 0.5) * h / 9; for (let c = -1; c < 7; c++) { const l = -w / 2 + (c + (r % 2) * 0.5) * w / 6.5, x0 = Math.max(-w / 2, l), x1 = Math.min(w / 2, l + w / 6.5 - 0.025); for (const [p, q] of r > 1 && r < 7 ? [[x0, Math.min(x1, -0.62)], [Math.max(x0, 0.62), x1]] : [[x0, x1]]) if (q - p > 0.03) a.push(box(q - p, h / 9 - 0.022, 0.16, (p + q) / 2, y, 0)); } }
    const f = [box(1.24, 0.07, 0.2, 0, h * 2 / 9 + 0.03, 0.01), box(1.24, 0.07, 0.2, 0, h * 7 / 9 - 0.03, 0.01), box(0.07, h * 5 / 9, 0.2, -0.59, h / 2, 0.01), box(0.07, h * 5 / 9, 0.2, 0.59, h / 2, 0.01), box(0.05, h * 5 / 9, 0.12, 0, h / 2, 0.01)], pane = new Mesh(new PlaneGeometry(1.16, h * 5 / 9), M.pane.clone()); pane.position.set(0, h / 2, 0.02);
    g.add(solid(a, M.brick), solid(f, M.white), pane); g.position.set(BX + BW / 4 + (i % 2) * BW / 2, Math.floor(i / 2) * LEVEL + 0.2, BZ + BD - 0.1); g.visible = false; scene.add(g); return { g, pane, k: 0 }; });

  /* --- La grue --- */
  const MH = 8.1, mast = solid(lattice(MH, 0.62, 0.62), M.red); mast.position.set(CRANE[0], 0.3, CRANE[1]); scene.add(mast, solid([box(1.8, 0.35, 1.8, CRANE[0], 0.17, CRANE[1])], M.slab));
  const head = new Group(), jib = lattice(9.6, 0.46, 0.52, 0.055).map(g => { g.rotateZ(-Math.PI / 2); g.translate(0.3, 0.55, 0); return g; }), tail = lattice(3, 0.5, 0.6, 0.06).map(g => { g.rotateZ(Math.PI / 2); g.translate(-0.3, 0.5, 0); return g; }), peak = lattice(1.7, 0.4, 0.55, 0.055).map(g => { g.translate(0, 0.7, 0); return g; });
  head.add(solid([...jib, ...tail, ...peak, box(0.8, 0.3, 0.8, 0, 0.2, 0)], M.red), solid([box(0.9, 1.1, 0.8, -2.7, 0.15, 0), box(0.5, 0.9, 0.7, -2, 0.2, 0)], M.slab), solid([strut([0, 2.4, 0], [6.6, 0.8, 0], 0.03), strut([0, 2.4, 0], [3.4, 0.8, 0], 0.03), strut([0, 2.4, 0], [-2.8, 0.75, 0], 0.03)], M.steel), solid([box(0.62, 0.72, 0.6, 0.42, -0.12, 0.55)], M.white), solid([box(0.05, 0.4, 0.5, 0.75, -0.02, 0.55)], M.glass));
  head.position.set(CRANE[0], MH + 0.3, CRANE[1]); scene.add(head);
  const trolley = solid([box(0.5, 0.14, 0.5, 0, 0.27, 0)], M.steel), cable = new Mesh(new CylinderGeometry(0.018, 0.018, 1, 6), M.steel), hook = solid([box(0.24, 0.26, 0.16, 0, 0.1, 0), ...[-1, 1].flatMap(a => [-1, 1].map(b => strut([0, 0, 0], [a * 0.5, -0.75, b * 0.38], 0.016)))], M.steel); head.add(trolley, cable, hook);

  /* --- Antenne --- */
  const AX = 9.2, AZ = -4.9, AH = 6.4, mastA = solid([...lattice(AH, 0.42, 0.55, 0.045), ...[0, 2.1, 4.2].map(a => { const g = box(0.16, 1, 0.09, 0, AH - 0.5, 0.38); g.rotateY(a); return g; }), tube(0.03, 1, 0, AH + 0.45, 0, 8)], M.white); mastA.position.set(AX, 0, AZ); scene.add(mastA);
  const beacon = new Mesh(new SphereGeometry(0.13, 16, 12), new MeshBasicMaterial({ color: '#4be08c', toneMapped: false })); beacon.position.set(AX, AH + 1, AZ); scene.add(beacon);
  const ringGeo = new TorusGeometry(1, 0.012, 6, 72); ringGeo.rotateX(Math.PI / 2); const rings = [0, 1, 2].map(() => { const r = new Mesh(ringGeo, new MeshBasicMaterial({ color: '#7fe9ac', transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })); r.position.copy(beacon.position); scene.add(r); return r; });

  /* --- Fournisseur, bungalow, clôture, éclairage, tas de sable --- */
  const DX = 8.3, DZ = 0.75, shed = [box(3.9, 2.3, 2.6, DX, 1.15, DZ - 0.3)], roof = []; for (let i = 0; i < 13; i++) roof.push(box(0.17, 0.1, 2.9, DX - 1.86 + i * 0.31, 2.35, DZ - 0.3)); const door = []; for (let i = 0; i < 9; i++) door.push(box(1.9, 0.16, 0.06, DX, 0.12 + i * 0.185, DZ + 1.02));
  scene.add(solid(shed, M.dark), solid(roof, M.steel), solid(door, M.slab));
  const board = (t, w, h, bg, fg) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, c.height); g.fillStyle = fg; g.font = `700 ${Math.round(c.height * 0.56)}px 'Space Grotesk', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, c.height * 0.54, 480); const x = new CanvasTexture(c); x.colorSpace = SRGBColorSpace; return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: x, toneMapped: false })); };
  const sign = board(T.depot, 2.7, 0.42, '#e9ecf6', '#14161d'); sign.position.set(DX, 2.02, DZ + 1.03); scene.add(sign);
  const cabin = solid([box(2.9, 1.35, 1.5, 6.1, 0.85, -5.3)], M.white), trim = solid([box(3, 0.1, 1.6, 6.1, 1.56, -5.3), box(3, 0.12, 1.6, 6.1, 0.16, -5.3)], M.red), win = new Mesh(merge([box(0.8, 0.55, 0.02, 5.5, 1, -4.54), box(0.55, 1.05, 0.02, 6.9, 0.72, -4.54)]), M.lamp); scene.add(cabin, trim, win);
  const fence = []; for (let x = -9.9; x < 4.4; x += 1.75) { fence.push(tube(0.035, 1.25, x, 0.62, -6.35, 8), box(1.75, 0.03, 0.03, x + 0.87, 1.2, -6.35), box(1.75, 0.03, 0.03, x + 0.87, 0.2, -6.35)); for (let i = 1; i < 9; i++) fence.push(box(0.014, 1, 0.014, x + i * 0.194, 0.7, -6.35)); } scene.add(solid(fence, M.steel));
  const heap = new LatheGeometry([[0, 0.95], [0.3, 0.82], [0.8, 0.42], [1.25, 0.1], [1.5, 0]].reverse().map(([x, y]) => new Vector2(x, y)), 26); heap.translate(-8.4, 0, -4.4); scene.add(solid([heap], std('#a5865c', 1)));
  const cones = []; for (const [x, z] of [[-2.7, 3.2], [-2.7, 5.5], [0.2, 2.75], [4.1, 2.75]]) cones.push(tube(0.15, 0.42, x, 0.25, z, 16, 0.03), box(0.36, 0.05, 0.36, x, 0.03, z)); scene.add(solid(cones, M.pvc));
  const tower = [tube(0.06, 6.4, -6.9, 3.2, -5.9, 10), box(1.2, 0.08, 0.08, -6.9, 6.4, -5.9)], heads = [box(0.42, 0.34, 0.12, -7.25, 6.58, -5.82, 0.5), box(0.42, 0.34, 0.12, -6.55, 6.58, -5.82, 0.5)]; scene.add(solid(tower, M.steel), new Mesh(merge(heads), M.lamp));
  const flood = new SpotLight('#ffcf94', 340, 30, 0.72, 0.75, 1.8); flood.position.set(-9.4, 6.2, 3.4); flood.target.position.set(-0.6, 1.4, 0.4); scene.add(flood, flood.target);

  /* --- Chef de chantier, en miniature --- */
  const man = new Group(), ell = (rx, ry, rz, x, y, z) => { const g = new SphereGeometry(1, 20, 14); g.scale(rx, ry, rz); g.translate(x, y, z); return g; };
  man.add(solid([tube(0.09, 0.5, -0.1, 0.27, 0, 12, 0.11), tube(0.09, 0.5, 0.1, 0.27, 0, 12, 0.11)], M.jean), solid([ell(0.23, 0.31, 0.17, 0, 0.74, 0), strut([-0.2, 0.9, 0], [-0.25, 0.62, 0.16], 0.1), strut([0.2, 0.9, 0], [0.22, 0.66, 0.2], 0.1)], M.vest), solid([ell(0.15, 0.17, 0.15, 0, 1.16, 0), ell(0.055, 0.055, 0.055, -0.2, 0.62, 0.24), ell(0.055, 0.055, 0.055, 0.15, 0.68, 0.28)], M.skin), solid([ell(0.19, 0.15, 0.2, 0, 1.25, -0.01), tube(0.23, 0.025, 0, 1.22, 0.03, 22)], M.helmet), solid([ell(0.236, 0.022, 0.178, 0, 0.74, 0), ell(0.228, 0.022, 0.172, 0, 0.62, 0)], M.line));
  man.position.set(-5.35, 0, 4.2); man.rotation.y = 0.25; man.scale.setScalar(1.12); scene.add(man);

  /* --- Camion --- */
  const truck = new Group(), wheels = []; for (const x of [-1.35, 0.75, 1.35]) for (const z of [-0.5, 0.5]) { const g = new CylinderGeometry(0.27, 0.27, 0.2, 22); g.rotateX(Math.PI / 2); g.translate(x, 0.27, z); wheels.push(g); }
  const cab = slab(0.95, 1.22, 0.14, 1.15, 0.08, 6); cab.translate(-1.45, 0.36, 0); truck.add(solid([cab], M.red), solid([box(3.6, 0.14, 0.9, 0, 0.42, 0), ...wheels], M.dark), solid([box(2.55, 0.08, 1.24, 0.68, 0.55, 0)], M.steel), solid([box(0.02, 0.42, 0.98, -1.93, 1.12, 0), box(0.5, 0.36, 1.24, -1.52, 1.14, 0)], M.glass)); const lights = new Mesh(merge([box(0.03, 0.12, 0.2, -1.94, 0.58, -0.42), box(0.03, 0.12, 0.2, -1.94, 0.58, 0.42)]), M.lamp); truck.add(lights); truck.position.set(HOME, 0.05, DROP[1]); scene.add(truck);

  /* --- Téléphone : l'écran est redessiné à chaque changement --- */
  const phone = new Group(), PH = 7.5, PWD = 3.7, shell = slab(PWD, PH, 0.42, 0.3, 0.09, 12); shell.rotateX(Math.PI / 2); shell.translate(0, PH / 2, -0.15); phone.add(solid([shell], std('#14151b', 0.3, 0.6)));
  const sc2 = document.createElement('canvas'), SW = 560, SH = Math.round(SW * (PH - 0.24) / (PWD - 0.24)); sc2.width = SW; sc2.height = SH; const g2 = sc2.getContext('2d'), stex = new CanvasTexture(sc2); stex.colorSpace = SRGBColorSpace; stex.anisotropy = 8; const screen = new Mesh(new PlaneGeometry(PWD - 0.24, PH - 0.24), new MeshBasicMaterial({ map: stex, toneMapped: false })); screen.position.set(0, PH / 2, 0.156); phone.add(screen);
  phone.position.set(-8.05, 0.02, 3.3); phone.rotation.set(-0.12, 0.34, 0, 'YXZ'); scene.add(phone);

  /* --- Commandes : d'abord un fantôme près du téléphone, puis une vraie palette --- */
  const real = goods(M), ghostMat = new MeshStandardMaterial({ color: '#ffb347', emissive: '#ff9a1f', emissiveIntensity: 0.75, transparent: true, opacity: 0.42, roughness: 0.4, depthWrite: false });
  const ghosts = real.map(g => { const c = g.clone(); c.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = o.receiveShadow = false; } }); return c; }); real.concat(ghosts).forEach(g => { g.visible = false; scene.add(g); });
  const packs = real.map(() => { const m = new InstancedMesh(new SphereGeometry(0.11, 12, 10), new MeshBasicMaterial({ color: '#8ff0b6', toneMapped: false }), 14); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
  let orders = [], online = true, played = false, idle = 0, finished = 0, drawn = '';

  function paint() {
    const key = online + orders.map(o => o.s).join(); if (key === drawn) return; drawn = key;
    const c = g2, F = (w, s) => { c.font = `${w} ${s}px 'Space Grotesk', sans-serif`; }, R = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    c.clearRect(0, 0, SW, SH); c.save(); c.beginPath(); c.roundRect(0, 0, SW, SH, 62); c.clip(); c.fillStyle = '#f4f5f8'; c.fillRect(0, 0, SW, SH); c.fillStyle = RED; c.fillRect(0, 0, SW, 232); c.textBaseline = 'middle';
    F(600, 27); c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText('9:41', 44, 46); for (let i = 0; i < 4; i++) R(SW - 118 + i * 17, 56 - 9 - i * 7, 11, 9 + i * 7, 3, online ? '#fff' : 'rgba(255,255,255,.35)'); if (!online) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(SW - 126, 24); c.lineTo(SW - 48, 62); c.stroke(); }
    c.fillStyle = '#fff'; F(700, 50); c.fillText(T.head, 40, 128); F(600, 27); R(40, 168, c.measureText(online ? T.on : T.off).width + 62, 44, 22, online ? 'rgba(255,255,255,.2)' : '#2a0b0d'); c.fillStyle = online ? '#a8ffcb' : '#ffb347'; c.beginPath(); c.arc(64, 190, 8, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillText(online ? T.on : T.off, 84, 191);
    const col = { wait: ['#fff0d9', '#9a5200'], air: ['#dff7e9', '#14703f'], depot: ['#e4e9ff', '#2b3cc0'], truck: ['#e4e9ff', '#2b3cc0'], done: ['#dff7e9', '#14703f'] };
    if (!orders.length) { F(500, 30); c.fillStyle = '#7b7f8c'; c.textAlign = 'center'; c.fillText(T.empty, SW / 2, 420); c.textAlign = 'left'; }
    orders.forEach((o, i) => { const y = 256 + i * 116, st = o.s === 'lift' ? 'truck' : o.s; R(24, y, SW - 48, 102, 20, '#fff'); R(44, y + 25, 52, 52, 14, st === 'wait' ? '#ffb347' : RED); F(700, 27); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(String(i + 1), 70, y + 52); c.textAlign = 'left'; F(600, 30); c.fillStyle = '#16181f'; c.fillText(T.items[o.i], 116, y + 52, 218); F(600, 23); const w = c.measureText(T.state[st]).width + 34; R(SW - 42 - w, y + 30, w, 43, 21, col[st][0]); c.fillStyle = col[st][1]; c.fillText(T.state[st], SW - 25 - w, y + 52); });
    if (!online) { F(500, 25); c.fillStyle = '#7b7f8c'; c.textAlign = 'center'; c.fillText(T.offNote, SW / 2, SH - 178); c.textAlign = 'left'; } R(32, SH - 146, SW - 64, 92, 24, orders.length < 6 ? RED : '#c9ccd4'); F(700, 33); c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(T.order, SW / 2, SH - 99); R(SW / 2 - 90, SH - 28, 180, 8, 4, '#16181f'); c.restore(); stex.needsUpdate = true;
  }

  /* --- Le déroulé --- */
  const cr = { a: 0, r: 3, y: 5, from: null, job: null, step: 0, t: 0 }, tk = { x: HOME, to: HOME, load: [] }, waiting = () => orders.filter(o => o.s === 'wait').length;
  const polar = (x, z) => [Math.atan2(-(z - CRANE[1]), x - CRANE[0]), Math.hypot(x - CRANE[0], z - CRANE[1])], spot = i => [tk.x - 0.12 + (i % 2) * 1.25, 0.64 + Math.floor(i / 2) * 1.02, DROP[1]];
  function order() { if (orders.length >= 6) return reset(); const o = { i: orders.length, s: 'wait', t: 0, k: 0 }; orders.push(o); idle = 0; tell(online ? T.hello : T.kept(waiting())); if (orders.length === 6) btn.disabled = true; return o; }
  function reset() { orders = []; finished = 0; tk.load = []; cr.job = null; cr.from = null; bays.forEach(b => { b.g.visible = false; b.k = 0; b.pane.material.emissiveIntensity = 0; }); real.concat(ghosts, packs).forEach(g => { g.visible = false; }); btn.textContent = T.order; btn.disabled = false; tell(T.try); idle = 0; }
  function network(on) { if (on === online) return; online = on; idle = 0; played = true; nets.forEach(i => { i.checked = (i.value === '1') === on; }); tell(on ? T.back(waiting()) : waiting() ? T.kept(waiting()) : T.cut); }
  const A0 = new Vector3(-7.7, 7.9, 3), A1 = new Vector3(AX, AH + 1, AZ), A2 = new Vector3(DX, 1.4, DZ + 1), q = new Vector3(), obj = new Object3D();
  const flight = u => { if (u < 0.62) { const k = u / 0.62; q.lerpVectors(A0, A1, k); q.y += Math.sin(k * Math.PI) * 2.6; } else q.lerpVectors(A1, A2, (u - 0.62) / 0.38); return q; };
  const pile = o => { const k = orders.filter(x => x.s === 'wait' && x.i < o.i).length; return [-3.95 + (k % 2) * 1.4, Math.floor(k / 2) * 1.12, 4.5]; };

  function live(dt) {
    let gap = 0; const sending = orders.find(o => o.s === 'air' && o.t < 0.28);
    for (const o of orders) {
      o.t += dt; const g = real[o.i], h = ghosts[o.i], pk = packs[o.i];
      if (o.s === 'wait') { o.k = damp(o.k, 1, 7, dt); const [x, y, z] = pile(o); if (!h.visible) h.position.set(x, y + 0.7, z); h.visible = true; h.position.x = damp(h.position.x, x, 9, dt); h.position.y = damp(h.position.y, y, 7, dt); h.position.z = z; h.scale.setScalar(Math.max(0.01, o.k)); if (online && o.t > 0.75 && !sending && !gap) { o.s = 'air'; o.t = 0; gap = 1; } }
      if (o.s === 'air') { const s = 1 - smooth(0, 0.4, o.t); h.scale.setScalar(Math.max(0.01, s)); h.visible = s > 0.02; pk.visible = true; const u = o.t / 1.7; for (let i = 0; i < 14; i++) { const w = clamp(u - i * 0.014), on = u - i * 0.014 > 0 && w < 1; obj.position.copy(flight(w)); obj.scale.setScalar(on ? 1 - i * 0.066 : 0); obj.updateMatrix(); pk.setMatrixAt(i, obj.matrix); } pk.instanceMatrix.needsUpdate = true; if (u > 1.2) { o.s = 'depot'; o.t = 0; pk.visible = false; } }
      if (o.s === 'truck') { const [x, y, z] = spot(o.n); g.visible = true; g.scale.setScalar(1); g.rotation.y = 0; g.position.set(x, y, z); }
      if (o.s === 'done') { const b = bays[o.i]; b.k = damp(b.k, 1, 4.5, dt); b.g.visible = true; b.g.scale.y = Math.max(0.02, b.k); g.visible = b.k < 0.9; g.scale.setScalar(Math.max(0.01, 1 - b.k * 1.1)); }
      else g.visible = o.s === 'truck' || o.s === 'lift';
    }
    /* camion : il attend la fin de l'envoi, puis emporte tout ce qui est prêt */
    const ready = orders.filter(o => o.s === 'depot'), busy = orders.some(o => o.s === 'air');
    if (tk.to === HOME && Math.abs(tk.x - HOME) < 0.03 && ready.length && !busy) { ready.slice(0, 4).forEach((o, i) => { o.s = 'truck'; o.n = i; }); tk.load = ready.slice(0, 4); tk.to = DROP[0]; if (online) tell(T.ship); }
    if (tk.to === DROP[0] && !tk.load.length && !cr.job) tk.to = HOME;
    const d = tk.to - tk.x; tk.x += clamp(d * 2.6, -4.6, 4.6) * dt; if (Math.abs(d) < 0.02) tk.x = tk.to;
    /* grue : aller, descendre, lever, tourner, poser */
    if (!cr.job && tk.x === DROP[0] && tk.load.length) { cr.job = tk.load.pop(); cr.step = 0; cr.from = null; }
    if (cr.job) {
      const o = cr.job, b = bays[o.i].g.position, [sx, sy, sz] = spot(o.n), [ta, tr] = polar(sx, sz), [ba, br] = polar(b.x, b.z + 0.85), hi = Math.max(3.4, b.y + 2.1);
      const [a, r, y, d2] = [[ta, tr, 4.2, 0.85], [ta, tr, sy + 0.8, 0.5], [ta, tr, hi, 0.65], [ba, br, hi, 1.05], [ba, br, b.y + 0.85, 0.5]][cr.step];
      cr.from ||= [cr.a, cr.r, cr.y]; cr.t += dt / d2; const e = smooth(0, 1, cr.t); cr.a = lerp(cr.from[0], a, e); cr.r = lerp(cr.from[1], r, e); cr.y = lerp(cr.from[2], y, e);
      if (cr.t >= 1) { cr.t = 0; cr.from = null; cr.step++; if (cr.step === 2) { o.s = 'lift'; o.t = 0; } if (cr.step === 5) { o.s = 'done'; o.t = 0; cr.job = null; if (orders.length === 6 && orders.every(x => x.s === 'done')) finished = 0.001; } }
      if (o.s === 'lift') { const g = real[o.i]; g.position.set(CRANE[0] + Math.cos(cr.a) * cr.r, cr.y - 0.8, CRANE[1] - Math.sin(cr.a) * cr.r); g.rotation.y = cr.a - polar(sx, sz)[0] * (1 - smooth(0, 1, cr.step - 2 + cr.t)) * 1; }
    } else if (!tk.load.length) cr.y = damp(cr.y, 5.2, 1.5, dt);
    if (finished) { if (finished < 0.01) { tell(T.end); btn.disabled = false; btn.textContent = T.again; } finished += dt; }
    idle += dt; if (!played && idle > 7 && !finished && orders.length && orders.every(o => o.s === 'done')) { tell(T.try); idle = 0; }
  }

  const drag = drift(root), cam = { x: 0, y: 0, f: -5.7 }, look = new Vector3(), green = new Color('#4be08c'), amber = new Color('#ff4a3a');
  /* petit écran : la caméra suit l'action, du téléphone à l'antenne, puis au camion et à la grue */
  const focus = () => { const a = orders.find(o => o.s === 'air'); if (a) return clamp(flight(clamp(a.t / 1.7)).x, -4.6, 5.2); if (waiting()) return -5.7; if (cr.job) return -0.6; if (tk.load.length) return clamp(tk.x - 2.2, -0.6, 4.6); return finished ? -1.8 : orders.length ? -3.2 : -5.7; };
  function aim(dt) {
    cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); const n = S.narrow, wide = n ? 11.6 : 25.5, dist = Math.max(wide / camera.aspect, n ? 18 : 15.9) / 2 / Math.tan(12 * Math.PI / 180), el = (n ? 32 : 25) * Math.PI / 180 + cam.y * 0.05, az = 0.2 + cam.x * 0.13;
    if (n) cam.f = damp(cam.f, focus(), 1.7, dt); look.set(n ? cam.f : 0.3, n ? 2.6 : 3.95, 0.2); camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(look);
  }
  function frame(dt, now) {
    live(dt); paint(); truck.position.x = tk.x;
    head.rotation.y = cr.a; trolley.position.x = cr.r; const ly = cr.y - head.position.y; hook.position.set(cr.r, ly, 0); cable.position.set(cr.r, (ly + 0.4) / 2, 0); cable.scale.y = Math.max(0.1, 0.25 - ly);
    beacon.material.color.lerpColors(amber, green, online ? 1 : 0); beacon.scale.setScalar(online ? 1 : 0.8 + 0.45 * (calm ? 1 : Math.max(0, Math.sin(now * 5)))); rings.forEach((r, i) => { const k = calm ? (i + 1) / 4 : (now * 0.42 + i / 3) % 1; r.visible = online; r.scale.setScalar(0.3 + k * 3.4); r.material.opacity = (1 - k) * 0.55; });
    bays.forEach((b, i) => { b.pane.material.emissiveIntensity = finished ? 1.7 * smooth(0.3 + i * 0.22, 0.7 + i * 0.22, finished) : 0; });
    ghostMat.emissiveIntensity = 0.75 + (calm ? 0 : Math.sin(now * 3) * 0.2); man.position.y = calm ? 0 : Math.abs(Math.sin(now * 1.6)) * 0.02; aim(dt); S.draw();
  }

  btn.textContent = T.order; btn.addEventListener('click', () => { played = true; order(); if (calm) quick(); }); nets.forEach(i => i.addEventListener('change', () => { if (i.checked) { network(i.value === '1'); if (calm) quick(); } }));
  function quick() { for (let i = 0; i < 900; i++) live(0.05); frame(0, 1); }
  tell(T.hello);
  if (still) { S.resize(); root.classList.add('is-ready'); return { play(steps) { reset(); online = true; for (const s of steps) { if (s === '+') order(); else if (s === 'off') network(false); else if (s === 'on') network(true); else for (let t = 0; t < s; t += 0.02) live(0.02); } frame(0.02, 1.3); frame(0.02, 1.3); return [orders.map(o => o.s).join(), +tk.x.toFixed(2), say.textContent, S.renderer.info.render.calls]; } }; }
  order(); if (calm) quick();
  S.run(frame);
}
