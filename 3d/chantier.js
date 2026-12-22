/* ============================================================
   Le chantier sans réseau (étude IBAT Achat mobile)
   Le catalogue est enregistré dans le téléphone : sans réseau, on
   parcourt les articles et on prépare sa commande. Elle attend, fermée,
   et part chez le fournisseur dès que le signal revient.
   Six articles au plus, six travées de façade.
   ============================================================ */
import {
  Group, Mesh, InstancedMesh, Object3D, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, TorusGeometry, LatheGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, SpotLight, AdditiveBlending, Vector2, Vector3, Quaternion, Color
} from './three.min.js';
import { clamp, lerp, smooth, damp, slab, merge, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';
import { face } from './papier.js';

const T = FR ? {
  items: ['Parpaings', 'Ciment', 'Treillis', 'Tubes PVC', 'Isolant', 'Fenêtres'], state: { wait: 'En attente', air: 'Envoi', depot: 'Envoyée', truck: 'En route', done: 'Livrée' },
  shop: 'Commander', head: 'Mes commandes', off: 'Hors ligne', on: 'En ligne', empty: 'Aucune commande', local: 'Catalogue enregistré ici', keptHere: 'Gardé sur ce téléphone', depot: 'FOURNISSEUR', number: n => `Commande ${n}`, count: n => n > 1 ? `${n} articles` : '1 article',
  add: a => `Ajouter à la commande : ${a}`, order: 'Commander', fresh: 'Nouvelle commande', again: 'Nouveau chantier',
  open: 'Le chef de chantier choisit ses articles dans le catalogue.', cut: 'Plus de réseau sur le chantier.', openOff: 'Le catalogue est déjà dans le téléphone. Choisissez vos articles.', full: 'La caisse est pleine : passez la commande.', picked: n => n > 1 ? '2 articles dans la commande.' : '1 article dans la commande.',
  kept: n => n > 1 ? `${n} commandes prêtes, gardées sur le téléphone.` : 'Commande prête, gardée sur le téléphone.', wake: n => n > 1 ? 'Rétablissez le réseau : elles partiront toutes seules.' : 'Rétablissez le réseau : elle partira toute seule.', hello: 'Avec du réseau, la commande part aussitôt.', back: n => n > 1 ? `Réseau revenu : ${n} commandes partent chez le fournisseur.` : n ? 'Réseau revenu : la commande part chez le fournisseur.' : 'Réseau revenu.',
  ship: 'Le fournisseur livre, la grue décharge.', try: 'Coupez le réseau et passez une autre commande.', end: 'Tout est livré, sans un coup de fil.'
} : {
  items: ['Blocks', 'Cement', 'Mesh', 'PVC pipes', 'Insulation', 'Windows'], state: { wait: 'Waiting', air: 'Sending', depot: 'Sent', truck: 'On its way', done: 'Delivered' },
  shop: 'Order', head: 'My orders', off: 'Offline', on: 'Online', empty: 'No orders yet', local: 'Catalogue saved here', keptHere: 'Saved on this phone', depot: 'SUPPLIER', number: n => `Order ${n}`, count: n => n > 1 ? `${n} items` : '1 item',
  add: a => `Add to the order: ${a}`, order: 'Place order', fresh: 'New order', again: 'New site',
  open: 'The site foreman picks items from the catalogue.', cut: 'No signal on site.', openOff: 'The catalogue is already on the phone. Pick your items.', full: 'The crate is full: place the order.', picked: n => n > 1 ? '2 items in the order.' : '1 item in the order.',
  kept: n => n > 1 ? `${n} orders ready, saved on the phone.` : 'Order ready, saved on the phone.', wake: n => `Bring the network back: ${n > 1 ? 'they' : 'it'} will leave on ${n > 1 ? 'their' : 'its'} own.`, hello: 'With a signal, the order leaves at once.', back: n => n > 1 ? `Signal is back: ${n} orders leave for the supplier.` : n ? 'Signal is back: the order leaves for the supplier.' : 'Signal is back.',
  ship: 'The supplier delivers, the crane unloads.', try: 'Cut the network and place another order.', end: 'Everything delivered, without a phone call.'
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
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), btn = $('[data-pl-order]'), set = $('.pl__set'), nets = [...root.querySelectorAll('[data-pl-net]')], tell = t => { if (say.textContent !== t) say.textContent = t; };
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
  /* neuf poteaux coulés sur le toit : le travail qui n'attend pas le réseau */
  const roofPosts = []; for (const z of [BD - 0.15, BD / 2, 0.15]) for (const x of [BW - 0.15, BW / 2, 0.15]) { const g = new BoxGeometry(0.26, 1, 0.26); g.translate(0, 0.5, 0); const m = solid([g], M.slab); m.position.set(BX + x, 3 * LEVEL + 0.2, BZ + z); m.visible = false; scene.add(m); if (x > 1 || z > 2) roofPosts.push({ m, x: BX + x, z: BZ + z, h: 0 }); }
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

  const SILO = [2.95, 0.95], bucket = solid([tube(0.16, 0.5, 0, -0.3, 0, 20, 0.36), tube(0.39, 0.07, 0, -0.03, 0, 20)], M.pvc); bucket.position.set(SILO[0], 0.75, SILO[1]); scene.add(bucket, solid([tube(0.24, 0.2, SILO[0], 0.1, SILO[1], 20)], M.dark));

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
  man.position.set(-5.9, 0, 5.1); man.rotation.y = 0.25; man.scale.setScalar(1.12); scene.add(man);

  /* --- Camion --- */
  const truck = new Group(), wheels = []; for (const x of [-1.35, 0.75, 1.35]) for (const z of [-0.5, 0.5]) { const g = new CylinderGeometry(0.27, 0.27, 0.2, 22); g.rotateX(Math.PI / 2); g.translate(x, 0.27, z); wheels.push(g); }
  const cab = slab(0.95, 1.22, 0.14, 1.15, 0.08, 6); cab.translate(-1.45, 0.36, 0); truck.add(solid([cab], M.red), solid([box(3.6, 0.14, 0.9, 0, 0.42, 0), ...wheels], M.dark), solid([box(2.55, 0.08, 1.24, 0.68, 0.55, 0)], M.steel), solid([box(0.02, 0.42, 0.98, -1.93, 1.12, 0), box(0.5, 0.36, 1.24, -1.52, 1.14, 0)], M.glass)); const lights = new Mesh(merge([box(0.03, 0.12, 0.2, -1.94, 0.58, -0.42), box(0.03, 0.12, 0.2, -1.94, 0.58, 0.42)]), M.lamp); truck.add(lights); truck.position.set(HOME, 0.05, DROP[1]); scene.add(truck);

  /* --- Téléphone : l'écran est redessiné à chaque changement --- */
  const phone = new Group(), PH = 7.5, PWD = 3.7, shell = slab(PWD, PH, 0.42, 0.3, 0.09, 12); shell.rotateX(Math.PI / 2); shell.translate(0, PH / 2, -0.15); phone.add(solid([shell], std('#14151b', 0.3, 0.6)));
  const sc2 = document.createElement('canvas'), SW = 560, SH = Math.round(SW * (PH - 0.24) / (PWD - 0.24)); sc2.width = SW; sc2.height = SH; const g2 = sc2.getContext('2d'), stex = new CanvasTexture(sc2); stex.colorSpace = SRGBColorSpace; stex.anisotropy = 8; const screen = new Mesh(new PlaneGeometry(PWD - 0.24, PH - 0.24), new MeshBasicMaterial({ map: stex, toneMapped: false })); screen.position.set(0, PH / 2, 0.156); phone.add(screen);
  phone.position.set(-8.05, 0.02, 3.3); phone.rotation.set(-0.12, 0.34, 0, 'YXZ'); scene.add(phone);

  /* --- Le catalogue : six fiches qui sortent de l'écran, chacune avec son article en volume --- */
  const stock = goods(M), white = std('#f6f7fa', 0.55, 0, { emissive: '#ffffff', emissiveIntensity: 0.1 }), cardG = slab(1.5, 1.76, 0.14, 0.09, 0.025, 6); cardG.rotateX(Math.PI / 2); cardG.translate(0, 0, -0.12);
  const shelf = stock.map((g, i) => {
    const c = new Group(), base = new Mesh(cardG, white), print = new Mesh(new PlaneGeometry(1.42, 1.68), new MeshStandardMaterial({ map: face(1.42, 1.68, ({ g: x, R, W }) => { x.clearRect(0, 0, 9, 9); R(0.06, 0.06, 1.3, 1.12, 0.1, '#e7eaf1'); W(T.items[i], 0.1, 1.42, 0.2, '#16181f', 700); x.fillStyle = RED; x.beginPath(); x.arc(1.22, 1.41, 0.13, 0, 7); x.fill(); R(1.145, 1.392, 0.15, 0.036, 0.01, '#fff'); R(1.202, 1.335, 0.036, 0.15, 0.01, '#fff'); }, 170), transparent: true, roughness: 0.6 })), model = g.clone();
    base.castShadow = base.receiveShadow = true; print.position.z = 0.012; model.scale.setScalar(0.62); model.position.set(0, -0.02, 0.42); model.rotation.x = 0.28; c.add(base, print, model); c.visible = false; scene.add(c); return { c, model, i, over: 0, hit: 0, k: 0 };
  });
  const hits = $('[data-pl-hits]'); shelf.forEach(f => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl__hit'; b.hidden = true; b.setAttribute('aria-label', T.add(T.items[f.i])); b.addEventListener('click', () => { played = true; if (pick(f.i)) cat.user = true; if (calm) quick(1.4); }); for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(e, () => { f.over = v; }); hits.append(b); f.b = b; });

  /* --- La commande : une caisse ouverte, qu'un couvercle ferme --- */
  const wood = std('#c98a3c', 0.8), woodDark = std('#8a5a22', 0.85), walls = [box(1.76, 0.07, 1, 0, 0.09, 0)], edges = [], CH = 0.62;
  for (const z of [-0.49, 0.49]) for (let i = 0; i < 2; i++) walls.push(box(1.8, 0.2, 0.05, 0, 0.18 + i * 0.25, z)); for (const x of [-0.89, 0.89]) for (let i = 0; i < 2; i++) walls.push(box(0.05, 0.2, 0.96, x, 0.18 + i * 0.25, 0)); for (const x of [-0.87, 0.87]) for (const z of [-0.49, 0.49]) edges.push(box(0.12, CH + 0.04, 0.1, x, 0.35, z)); for (const x of [-0.7, 0, 0.7]) edges.push(box(0.14, 0.08, 1, x, 0.02, 0));
  const wallsG = merge(walls), edgesG = merge(edges), lidG = merge([-0.4, -0.2, 0, 0.2, 0.4].map(z => box(1.86, 0.06, 0.185, 0, 0, z))), strapG = merge([-0.52, 0.52].flatMap(x => [box(0.1, 0.03, 1.12, x, 0.045, 0), box(0.1, CH, 0.03, x, -CH / 2 + 0.03, 0.545), box(0.1, CH, 0.03, x, -CH / 2 + 0.03, -0.545)]));
  function newOrder() {
    const g = new Group(), lid = new Group(), strap = new MeshStandardMaterial({ color: '#ffb347', emissive: '#ff9a1f', emissiveIntensity: 1, roughness: 0.5 }), put = (to, geo, m) => { const o = new Mesh(geo, m); o.castShadow = o.receiveShadow = true; to.add(o); }; put(g, wallsG, wood); put(g, edgesG, woodDark); put(lid, lidG, wood); put(lid, strapG, strap); lid.visible = false; g.add(lid); g.scale.setScalar(0.01); scene.add(g);
    const trail = new InstancedMesh(dotG, dotM, 16); trail.frustumCulled = false; trail.visible = false; scene.add(trail); const o = { n: orders.length + 1, s: 'cart', t: 0, shut: 0, items: [], g, lid, strap, trail }; g.position.copy(place(o)); orders.push(o); return o;
  }
  const dotG = new SphereGeometry(0.11, 10, 8), dotM = new MeshBasicMaterial({ color: '#8ff0b6', toneMapped: false });
  const puffs = [0, 1, 2].map(() => { const m = new Mesh(ringGeo, new MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 9 }; }); let nextPuff = 0; const thud = v => { const f = puffs[nextPuff++ % 3]; f.t = 0; f.m.position.set(v.x, v.y + 0.06, v.z); };

  /* --- Sans réseau, le téléphone devient la lampe du chantier --- */
  const torch = new SpotLight('#fff0dc', 0, 24, 0.95, 0.8, 1.5); torch.position.set(-7.6, 5.4, 8.6); torch.target.position.set(-4, 2.2, 3.4); scene.add(torch, torch.target);
  const seek = [0, 1].map(() => { const m = new Mesh(ringGeo, new MeshBasicMaterial({ color: '#ffb347', transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })); m.position.set(-8.1, PH + 0.35, 2.4); scene.add(m); return m; }), hemi = scene.children.find(o => o.isHemisphereLight), power = [S.sun.intensity, hemi.intensity];

  let orders = [], online = true, played = false, idle = 0, finished = 0, drawn = '', dim = 0, auto = 0, flash = 0, built = 0;
  const cat = { on: false, k: 0, user: false }, units = () => orders.flatMap(o => o.items), left = () => 6 - units().length, cart = () => orders.find(o => o.s === 'cart'), is = (...l) => units().filter(u => l.includes(u.s)), waiting = () => orders.filter(o => o.s === 'wait').length;
  /* état affiché d'une commande : celui de son article le moins avancé */
  const stage = o => o.s !== 'sent' ? o.s : ['depot', 'truck', 'lift', 'done'].find(k => o.items.some(u => u.s === k)).replace('lift', 'truck');

  function paint() {
    const list = orders.filter(o => o.s !== 'cart'), c0 = cart(), key = [online, cat.on, c0?.items.map(u => u.a), list.map(o => stage(o) + o.items.length)].join('|'); if (key === drawn) return; drawn = key;
    const c = g2, F = (w, s) => { c.font = `${w} ${s}px 'Space Grotesk', sans-serif`; }, R = (x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }, W = (t, x, y, w, s, f, a = 'left', max) => { F(w, s); c.fillStyle = f; c.textAlign = a; c.fillText(t, x, y, max); };
    c.clearRect(0, 0, SW, SH); c.save(); c.beginPath(); c.roundRect(0, 0, SW, SH, 62); c.clip(); c.fillStyle = '#f4f5f8'; c.fillRect(0, 0, SW, SH); c.fillStyle = RED; c.fillRect(0, 0, SW, 232); c.textBaseline = 'middle';
    W('9:41', 44, 46, 600, 27, '#fff'); for (let i = 0; i < 4; i++) R(SW - 118 + i * 17, 47 - i * 7, 11, 9 + i * 7, 3, online ? '#fff' : 'rgba(255,255,255,.35)'); if (!online) { c.strokeStyle = '#fff'; c.lineWidth = 6; c.beginPath(); c.moveTo(SW - 126, 24); c.lineTo(SW - 48, 62); c.stroke(); }
    W(cat.on ? T.shop : T.head, 40, 124, 700, 50, '#fff'); F(600, 27); R(40, 168, c.measureText(online ? T.on : T.off).width + 62, 44, 22, online ? 'rgba(255,255,255,.2)' : '#2a0b0d'); c.fillStyle = online ? '#a8ffcb' : '#ffb347'; c.beginPath(); c.arc(64, 190, 8, 0, 7); c.fill(); W(online ? T.on : T.off, 84, 191, 600, 27, '#fff');
    const col = { wait: ['#fff0d9', '#9a5200'], air: ['#dff7e9', '#14703f'], depot: ['#e4e9ff', '#2b3cc0'], truck: ['#e4e9ff', '#2b3cc0'], done: ['#dff7e9', '#14703f'] }; let act = T.fresh, live = left() > 0;
    if (cat.on) {
      T.items.forEach((t, i) => { const y = 254 + i * 106, n = c0.items.filter(u => u.a === i).length; R(24, y, SW - 48, 94, 18, '#fff'); if (n) { c.strokeStyle = RED; c.lineWidth = 4; c.beginPath(); c.roundRect(26, y + 2, SW - 52, 90, 17); c.stroke(); } R(42, y + 19, 56, 56, 12, '#e7eaf1'); R(56, y + 35, 28, 24, 5, ['#a3a7b0', '#cdb891', '#59606f', '#e27a35', '#e9c54c', '#8fb4d8'][i]); W(t, 118, y + 48, 600, 31, '#16181f'); c.fillStyle = n ? RED : '#eceef4'; c.beginPath(); c.arc(SW - 72, y + 47, 25, 0, 7); c.fill(); W(n ? String(n) : '+', SW - 72, y + 48, 700, 30, n ? '#fff' : '#4a4e5b', 'center'); });
      act = T.order.toUpperCase() + (c0.items.length ? ` (${c0.items.length})` : ''); live = c0.items.length > 0;
    } else { if (!list.length) W(T.empty, SW / 2, 430, 500, 30, '#7b7f8c', 'center'); list.forEach((o, i) => { const y = 256 + i * 126, st = stage(o); R(24, y, SW - 48, 112, 20, '#fff'); W(T.number(o.n), 48, y + 40, 700, 31, '#16181f'); W(T.count(o.items.length), 48, y + 78, 500, 25, '#5b5f6c'); F(600, 24); const w = c.measureText(T.state[st]).width + 36; R(SW - 44 - w, y + 34, w, 45, 22, col[st][0]); W(T.state[st], SW - 26 - w, y + 57, 600, 24, col[st][1]); }); }
    if (!online) W(cat.on ? T.local : T.keptHere, SW / 2, SH - 176, 600, 27, '#9a5200', 'center'); R(32, SH - 146, SW - 64, 92, 24, live ? RED : '#c9ccd4'); W(act, SW / 2, SH - 99, 700, 32, '#fff', 'center'); R(SW / 2 - 90, SH - 28, 180, 8, 4, '#16181f'); c.restore(); stex.needsUpdate = true;
  }

  /* --- Le déroulé --- */
  const cr = { a: 0, r: 3, y: 5, from: null, plan: null, step: 0, t: 0, rest: 0 }, tk = { x: HOME, to: HOME, load: [] };
  const polar = (x, z) => { const a = Math.atan2(-(z - CRANE[1]), x - CRANE[0]); return [a > 1 ? a - 2 * Math.PI : a, Math.hypot(x - CRANE[0], z - CRANE[1])]; }, spot = i => [tk.x - 0.12 + (i % 2) * 1.25, 0.64 + Math.floor(i / 2) * 1.02, DROP[1]];
  const hint = v => { set.dataset.hint = v; }, ui = () => { btn.textContent = finished ? T.again : cat.on ? T.order : T.fresh; btn.setAttribute('aria-disabled', finished ? false : cat.on ? !cart().items.length : left() <= 0); };
  function press() { if (finished) reset(); if (cat.on) send(); else open(); }
  function open() { if (cat.on || left() <= 0) return; cat.on = true; cat.user = false; idle = auto = 0; newOrder(); hint(''); tell(online ? T.open : T.openOff); ui(); }
  function pick(a) { const o = cart(); if (!cat.on || cat.k < 0.9 || !o || o.items.length > 2 || left() <= 0) return false; const f = shelf[a], g = stock[a].clone(); f.hit = 1; f.model.getWorldPosition(v0); scene.add(g); o.items.push({ a, g, s: 'drop', t: 0, from: v0.clone() }); idle = 0; tell(left() && o.items.length < 3 ? T.picked(o.items.length) : T.full); ui(); return true; }
  function send() { const o = cart(); if (!o?.items.length) return; o.s = 'wait'; o.t = 0; cat.on = false; idle = 0; tell(online ? T.hello : T.kept(waiting())); ui(); }
  function reset() { orders.forEach(o => { scene.remove(o.g, o.trail); o.trail.dispose(); o.strap.dispose(); o.items.forEach(u => u.g.removeFromParent()); }); orders = []; finished = built = 0; cat.on = false; tk.load = []; cr.plan = cr.from = null; bays.forEach(b => { b.g.visible = false; b.k = 0; b.go = false; }); roofPosts.forEach(c => { c.h = 0; }); bucket.position.set(SILO[0], 0.75, SILO[1]); idle = 0; ui(); }
  function network(on) { if (on === online) return; online = on; idle = 0; played = true; hint(''); nets.forEach(i => { i.checked = (i.value === '1') === on; }); if (!on && !cat.on && !finished && left() > 0) auto = 1.5; tell(on ? T.back(waiting()) : cat.on ? T.openOff : waiting() ? T.kept(waiting()) : T.cut); }

  const v0 = new Vector3(), v1 = new Vector3(), v2 = new Vector3(), q = new Vector3(), obj = new Object3D(), amberC = new Color('#ff9a1f'), greenC = new Color('#2fd47c'), A1 = new Vector3(AX, AH + 1, AZ), A2 = new Vector3(DX, 1, DZ + 1), OUT = new Vector3(-7.95, 4, 3.6);
  const slot = i => S.narrow ? v1.set(-5.15 + (i % 2) * 1.68, 6.35 - Math.floor(i / 2) * 1.94, 3.5) : v1.set(-5.05 + (i % 3) * 1.72, 5.25 - Math.floor(i / 3) * 1.98, 3.1);
  function place(o) { const n = orders.filter(k => k.n < o.n && k.s === 'wait').length; return v2.set(-4.35 + Math.floor(n / 3) * 2.05, (n % 3) * 0.76, 4.75); }
  const flight = (u, from) => { if (u < 0.62) { const k = u / 0.62; q.lerpVectors(from, A1, k); q.y += Math.sin(k * Math.PI) * 2.2; } else q.lerpVectors(A1, A2, (u - 0.62) / 0.38); return q; }, seatIn = j => v0.set((j - 1) * 0.56, 0.3, 0);

  function shelve(dt) {
    cat.k = clamp(cat.k + (cat.on ? dt : -dt * 1.6) / 0.9);
    for (const f of shelf) { const k = f.k = smooth(0, 1, clamp(cat.k * 1.5 - f.i * 0.1)), to = slot(f.i); f.c.visible = k > 0.01; f.lift = damp(f.lift || 0, f.over, 12, dt); f.hit = damp(f.hit, 0, 5, dt); f.c.position.lerpVectors(OUT, to, k); f.c.position.z += Math.sin(k * Math.PI) * 1.4 + f.lift * 0.22 - f.hit * 0.25; f.c.scale.setScalar(Math.max(0.01, lerp(0.12, 1, k))); f.c.rotation.y = lerp(1.2, 0.06, k); f.spin = (f.spin || f.i) + dt * (0.5 + f.lift * 2); f.model.rotation.y = calm ? -0.5 : -0.5 + Math.sin(f.spin) * 0.55; }
    /* sans visiteur, le chef de chantier compose lui-même la commande */
    if (cat.on && shelf.some(f => f.over)) idle = Math.min(idle, 0); // une main hésite sur une fiche : on la laisse choisir
    if (cat.on && !cat.user && cat.k === 1) { const n = cart().items.length; if (idle > (n ? 1.25 : online ? 0.7 : 2.2)) { if (n < 3 && left() > 0) pick((units().length * 2 + (units().length > 2 ? 1 : 0)) % 6); else if (idle > 1.5) send(); } }
  }
  function carry(o, dt) {
    o.t += dt; const g = o.g; g.visible = o.s !== 'sent'; if (!g.visible) return; const to = place(o);
    if (o.s !== 'air') { g.scale.setScalar(damp(g.scale.x, 1, 9, dt)); g.position.set(damp(g.position.x, to.x, 8, dt), damp(g.position.y, to.y, 8, dt), to.z); g.rotation.set(0, 0, 0); }
    if (o.s === 'wait') { if (o.items.every(u => u.s === 'in')) o.shut = Math.min(1, o.shut + dt / 0.5); o.lid.visible = o.shut > 0; o.lid.position.y = lerp(2.2, CH + 0.09, o.shut ** 2); if (o.shut === 1 && !o.said) { o.said = 1; o.t = 0; thud(g.position); } if (o.said && online && o.t > 0.45 && !orders.some(k => k.s === 'air' && k.t < 0.5)) { o.s = 'air'; o.t = 0; o.from = g.position.clone(); } }
    if (o.s === 'cart' || o.s === 'wait') { o.strap.emissive.copy(online ? greenC : amberC); o.strap.color.set(online ? '#8ff0b6' : '#ffb347'); }
    if (o.s === 'air') { // la caisse décolle, passe par l'antenne, arrive chez le fournisseur
      const u = o.t / 2.2, w = clamp(u < 0.3 ? u * u / 0.6 : u - 0.15); g.position.copy(flight(w, o.from)); g.scale.setScalar(Math.max(0.01, lerp(1, 0.55, smooth(0, 0.45, w)) * (1 - smooth(0.94, 1, w)))); g.rotation.set(0, w * 6, Math.sin(w * 9) * 0.2);
      o.trail.visible = true; for (let i = 0; i < 16; i++) { const z = w - 0.025 - i * 0.013; obj.position.copy(flight(clamp(z), o.from)); obj.position.y += 0.2; obj.scale.setScalar(z > 0 && z < 1 ? 1 - i * 0.06 : 0); obj.updateMatrix(); o.trail.setMatrixAt(i, obj.matrix); } o.trail.instanceMatrix.needsUpdate = true;
      if (u > 1.36) { o.s = 'sent'; o.trail.visible = false; flash = 1; o.items.forEach(k => { k.s = 'depot'; k.g.visible = false; scene.add(k.g); k.g.rotation.set(0, 0, 0); k.g.scale.setScalar(1); }); }
    }
  }
  function handle(u, j, o, dt) {
    u.t += dt; const g = u.g;
    if (u.s === 'drop') { const k = smooth(0, 0.85, u.t), to = seatIn(j).add(o.g.position); g.position.lerpVectors(u.from, to, k); g.position.y += Math.sin(k * Math.PI) * 0.9; g.position.z += Math.sin(k * Math.PI) * 0.7; g.scale.setScalar(lerp(0.62, 0.4, k)); g.rotation.set(0.28 * (1 - k), (1 - k) * 3, 0); if (k >= 1) { u.s = 'in'; thud(to); o.g.add(g); g.position.copy(seatIn(j)); g.rotation.set(0, 0, 0); } }
    else if (u.s === 'truck') { g.visible = true; g.scale.setScalar(1); g.rotation.y = 0; g.position.set(...spot(u.n)); }
    else if (u.s === 'done') { const b = bays[u.bay]; b.k = damp(b.k, 1, 4.5, dt); b.g.visible = true; b.g.scale.y = Math.max(0.02, b.k); g.visible = b.k < 0.9; g.scale.setScalar(Math.max(0.01, 1 - b.k * 1.1)); }
  }

  /* grue : décharger le camion d'abord ; sinon couler les poteaux du toit, réseau ou pas */
  function unload(u) {
    u.bay = built++; const b = bays[u.bay].g.position, [sx, sy, sz] = spot(u.n), [ta, tr] = polar(sx, sz), [ba, br] = polar(b.x, b.z + 0.85), hi = Math.max(3.4, b.y + 2.1);
    return { u, go: [[ta, tr, 4.2, 0.85], [ta, tr, sy + 0.8, 0.5, () => { u.s = 'lift'; }], [ta, tr, hi, 0.65], [ba, br, hi, 1.05], [ba, br, b.y + 0.85, 0.5, () => { u.s = 'done'; if (left() <= 0 && units().every(k => k.s === 'done')) { finished = 0.001; tell(T.end); ui(); } }]],
      carry() { if (u.s === 'lift') { u.g.position.set(CRANE[0] + Math.cos(cr.a) * cr.r, cr.y - 0.8, CRANE[1] - Math.sin(cr.a) * cr.r); u.g.rotation.y = cr.a - lerp(ta, ba, clamp((cr.a - ta) / (ba - ta || 1))); } } };
  }
  function pour(c) {
    const [sa, sr] = polar(...SILO), [ca, cd] = polar(c.x, c.z), top = 7.75; let held = false;
    return { go: [[sa, sr, 3, 0.9], [sa, sr, 1.5, 0.5, () => { held = true; }], [sa, sr, top, 1.1], [ca, cd, top, 1.7], [ca, cd, top, 0.9, null, e => { c.h = Math.max(c.h, e); }], [sa, sr, top, 1.5], [sa, sr, 1.5, 1, () => { held = false; }]], carry() { if (held) bucket.position.set(CRANE[0] + Math.cos(cr.a) * cr.r, cr.y - 0.75, CRANE[1] - Math.sin(cr.a) * cr.r); } };
  }
  function crane(dt) {
    if (!cr.plan) { const c = roofPosts.find(k => k.h < 1); if (tk.x === DROP[0] && tk.load.length) cr.plan = unload(tk.load.pop()); else if (c && !orders.some(o => o.s === 'air') && !is('depot', 'truck', 'lift').length && (cr.rest += dt) > 0.6) cr.plan = pour(c); else cr.y = damp(cr.y, 5.6, 1.5, dt); Object.assign(cr, { step: 0, t: 0, from: null }); if (!cr.plan) return; cr.rest = 0; }
    const p = cr.plan, [a, r, y, d, end, during] = p.go[cr.step]; cr.from ||= [cr.a, cr.r, cr.y]; cr.t += dt / d * (p.u || !tk.load.length ? 1 : 1.8); const e = smooth(0, 1, cr.t); cr.a = lerp(cr.from[0], a, e); cr.r = lerp(cr.from[1], r, e); cr.y = lerp(cr.from[2], y, e); during?.(e); p.carry();
    if (cr.t >= 1) { cr.t = 0; cr.from = null; cr.step++; end?.(); if (cr.step === p.go.length) cr.plan = null; }
  }

  function live(dt) {
    idle += dt; if (auto > 0 && (auto -= dt) <= 0 && !online) open(); shelve(dt); for (const o of orders) { carry(o, dt); o.items.forEach((u, j) => handle(u, j, o, dt)); }
    /* camion : il attend la fin des envois, puis emporte tout ce qui est prêt */
    const ready = is('depot'); if (tk.to === HOME && Math.abs(tk.x - HOME) < 0.03 && ready.length && !orders.some(o => o.s === 'air' || (online && o.s === 'wait'))) { tk.load = ready.slice(0, 4); tk.load.forEach((u, i) => { u.s = 'truck'; u.n = i; }); tk.to = DROP[0]; if (online && !cat.on) tell(T.ship); }
    if (tk.to === DROP[0] && !is('truck', 'lift').length) tk.to = HOME;
    const d = tk.to - tk.x; tk.x += clamp(d * 2.6, -4.6, 4.6) * dt; if (Math.abs(d) < 0.02) tk.x = tk.to;
    crane(dt); if (finished) finished += dt; dim = damp(dim, online ? 0 : 1, online ? 3 : 4, dt); flash = damp(flash, 0, 3, dt);
    /* chef de chantier : il vérifie sa caisse, puis revient au téléphone */
    const by = waiting() && !cat.on, wx = (by ? -4.2 : -5.95) - man.position.x, wz = (by ? 5.8 : 5.3) - man.position.z, w = Math.hypot(wx, wz); if (w > 0.04) { const m = Math.min(w, 1.7 * dt); man.position.x += wx / w * m; man.position.z += wz / w * m; man.walk += dt; } else man.walk = 0; man.rotation.y = damp(man.rotation.y, w > 0.04 ? Math.atan2(wx, wz) : cat.on ? 2.2 : by ? 2.9 : 0.25, 8, dt);
    if (!online && waiting() && !cat.on && idle > 3.5) { tell(T.wake(waiting())); hint('1'); idle = -99; } if (!played && online && !cat.on && left() > 0 && units().length && units().every(u => u.s === 'done') && idle > 1) { tell(T.try); hint('0'); idle = -99; }
  }
  man.walk = 0;

  const drag = drift(root), cam = { x: 0, y: 0, f: -5.7, z: 1 }, look = new Vector3(), near = new Vector3(), green = new Color('#4be08c'), red = new Color('#ff4a3a');
  /* petit écran : la caméra suit l'action, du téléphone à l'antenne, puis au camion et à la grue */
  const focus = () => { const a = orders.find(o => o.s === 'air'); if (a) return clamp(a.g.position.x, -4.6, 5.2); if (waiting()) return -5.7; if (cr.plan?.u) return -0.6; if (tk.load.length) return clamp(tk.x - 2.2, -0.6, 4.6); return finished ? -1.8 : -2.4; };
  function aim(dt) {
    cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); cam.z = calm ? +cat.on : damp(cam.z, +cat.on, cat.on ? 3 : 1.9, dt);
    const n = S.narrow, z = smooth(0, 1, cam.z), tan = 2 * Math.tan(12 * Math.PI / 180), dist = lerp(Math.max((n ? 11.6 : 25.5) / camera.aspect, n ? 18 : 15.9), Math.max((n ? 8.1 : 11.5) / camera.aspect, 9.6), z) / tan, el = lerp(n ? 32 : 25, 11, z) * Math.PI / 180 + cam.y * 0.05, az = lerp(0.2, 0.1, z) + cam.x * 0.13;
    if (n) cam.f = damp(cam.f, focus(), 1.7, dt); look.set(n ? cam.f : 0.3, n ? 2.6 : 3.95, 0.2).lerp(near.set(n ? -6.3 : -4.9, n ? 2.9 : 3.35, 3), z); camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(look);
  }
  /* boutons posés sur les fiches, à l'écran */
  function overlay() { const full = !cat.on || cart().items.length > 2 || left() <= 0; for (const f of shelf) { const ok = cat.on && f.k > 0.98; f.b.hidden = !ok; if (!ok) continue; f.b.setAttribute('aria-disabled', full); const { x, y, z } = slot(f.i), [x0, y0] = S.project(x - 0.75, y + 0.88, z), [x1, y1] = S.project(x + 0.75, y - 0.88, z); Object.assign(f.b.style, { width: `${x1 - x0}px`, height: `${y1 - y0}px`, transform: `translate(${x0}px, ${y0}px)` }); } }
  function frame(dt, now) {
    live(dt); paint(); truck.position.x = tk.x;
    head.rotation.y = cr.a; trolley.position.x = cr.r; const ly = cr.y - head.position.y; hook.position.set(cr.r, ly, 0); cable.position.set(cr.r, (ly + 0.4) / 2, 0); cable.scale.y = Math.max(0.1, 0.25 - ly);
    /* la coupure : le ciel et le fournisseur s'éteignent, projecteurs et téléphone restent */
    S.sun.intensity = lerp(power[0], 0.42, dim); hemi.intensity = lerp(power[1], 0.3, dim); scene.environmentIntensity = lerp(1, 0.35, dim); torch.intensity = 230 * dim; sign.material.color.setScalar(lerp(1, 0.16, dim) + flash * 0.9);
    beacon.material.color.lerpColors(green, red, dim); beacon.scale.setScalar(online ? 1 : 0.8 + 0.45 * (calm ? 1 : Math.max(0, Math.sin(now * 5)))); rings.forEach((r, i) => { const k = calm ? (i + 1) / 4 : (now * 0.42 + i / 3) % 1; r.visible = online; r.scale.setScalar(0.3 + k * 3.4); r.material.opacity = (1 - k) * 0.55; });
    seek.forEach((r, i) => { const k = calm ? (i + 1) / 3 : (now * 0.7 + i / 2) % 1; r.visible = !online; r.scale.setScalar(0.2 + k * 1.3); r.material.opacity = (1 - k) * 0.6 * dim; });
    puffs.forEach(f => { f.t += dt; const k = f.t / 0.6; f.m.visible = k < 1; f.m.scale.setScalar(0.7 + k * 0.7); f.m.material.opacity = (1 - k) * 0.6; });
    roofPosts.forEach(c => { c.m.visible = c.h > 0; c.m.scale.y = Math.max(0.01, c.h * 0.72); });
    bays.forEach((b, i) => { b.pane.material.emissiveIntensity = finished ? 1.7 * smooth(0.3 + i * 0.22, 0.7 + i * 0.22, finished) : 0; });
    man.position.y = calm ? 0 : man.walk ? Math.abs(Math.sin(man.walk * 9)) * 0.1 : Math.abs(Math.sin(now * 1.6)) * 0.02; aim(dt); camera.updateMatrixWorld(); overlay(); S.draw();
  }

  btn.addEventListener('click', () => { if (btn.getAttribute('aria-disabled') === 'true') return; played = true; press(); if (cat.on) cat.user = true; if (calm) quick(cat.on ? 1.2 : 32); }); nets.forEach(i => i.addEventListener('change', () => { if (i.checked) { network(i.value === '1'); if (calm) quick(cat.on ? 0.1 : 32); } }));
  function quick(sec) { for (let i = 0; i < sec; i += 0.05) live(0.05); puffs.forEach(f => { f.t = 9; }); frame(0, 1); }
  if (still) { S.resize(); root.classList.add('is-ready'); return { play(steps) { reset(); online = true; dim = cat.k = 0; cam.z = 0; tk.x = tk.to = HOME; for (const s of steps) { if (s === '+') press(); else if (s === 'off') network(false); else if (s === 'on') network(true); else if (typeof s === 'string') { cat.user = true; pick(+s); } else for (let t = 0; t < s; t += 0.02) { live(0.02); aim(0.02); } } frame(0.02, 1.3); return [orders.map(o => stage(o) + o.items.length).join(), +tk.x.toFixed(2), say.textContent, btn.textContent, S.renderer.info.render.calls]; } }; }
  open(); if (calm) quick(32);
  S.run(frame);
}
