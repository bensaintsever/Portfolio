/* ============================================================
   La box, ce matin
   Une salle miniature se remplit au fil de la journée. À chaque cours
   la lumière baisse : des poursuites ne gardent que les personnes à
   voir : les essais, et les absents, silhouettes à leur place vide.
   Un absent relancé dans la journée revient au dernier cours.
   ============================================================ */
import {
  Group, Mesh, InstancedMesh, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, PlaneGeometry, HemisphereLight, SpotLight, CanvasTexture,
  SRGBColorSpace, AdditiveBlending, DoubleSide, Vector3, Quaternion, Color, Object3D
} from './three.min.js';
import { clamp, lerp, smooth, damp, merge, slab, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';
import { face } from './papier.js';
import { Crowd, MOVES, pose, mix, outfit } from './figures.js';

const list = (a, et) => a.length > 1 ? `${a.slice(0, -1).join(', ')} ${et} ${a[a.length - 1]}` : a[0];
const T = FR ? {
  wall: 'LA BOX', wod: ['WOD', '10 thrusters', '10 tractions', '10 box jumps', '200 m rameur'],
  open: 'La salle est vide, la journée commence.', fill: [n => `10 h : ${n} athlètes arrivent.`, n => `12 h 15 : ${n} athlètes sur la pause de midi.`, n => `17 h 30 : ${n} athlètes après le travail.`, n => `18 h 30 : ${n} athlètes, dernier cours du jour.`],
  trial: n => `${n} fait sa première séance.`, gone: a => `${list(a, 'et')} ne ${a.length > 1 ? 'viennent' : 'vient'} plus.`, hail: n => `Le gérant accueille ${n}.`, send: n => `Un message part vers ${n}.`, soon: n => `${n} reviendra ce soir.`, back: a => `${list(a, 'et')} ${a.length > 1 ? 'sont' : 'est'} de retour.`,
  end: n => `${n} passages, 4 personnes à voir : le dashboard montre d'abord celles-là.`, left: a => `Fin de journée. Encore à voir : ${list(a, 'et')}.`, ask: 'Où agir ?',
  first: '1re séance', since: (d, f) => `Absent${f ? 'e' : ''} depuis ${d} jours`, doTrial: 'Accueillir', doGone: 'Relancer', going: ['Accueil en cours', 'Message en route'], okTrial: f => `Accueilli${f ? 'e' : ''}`, okGone: 'Message envoyé', slot: (h, n) => `${h}, ${n} athlètes`, hours: ['10 h', '12 h 15', '17 h 30', '18 h 30']
} : {
  wall: 'THE BOX', wod: ['WOD', '10 thrusters', '10 pull-ups', '10 box jumps', '200 m row'],
  open: 'The gym is empty, the day begins.', fill: [n => `10:00: ${n} athletes arrive.`, n => `12:15: ${n} athletes on their lunch break.`, n => `17:30: ${n} athletes after work.`, n => `18:30: ${n} athletes, last class of the day.`],
  trial: n => `${n} is here for a first session.`, gone: a => `${list(a, 'and')} stopped coming.`, hail: n => `The owner welcomes ${n}.`, send: n => `A message goes out to ${n}.`, soon: n => `${n} will be back tonight.`, back: a => `${list(a, 'and')} ${a.length > 1 ? 'are' : 'is'} back.`,
  end: n => `${n} visits, 4 people to see: the dashboard shows those first.`, left: a => `End of the day. Still to see: ${list(a, 'and')}.`, ask: 'Where do I act?',
  first: 'First session', since: d => `Away for ${d} days`, doTrial: 'Welcome', doGone: 'Reach out', going: ['Welcoming', 'On its way'], okTrial: () => 'Welcomed', okGone: 'Message sent', slot: (h, n) => `${h}, ${n} athletes`, hours: ['10:00', '12:15', '17:30', '18:30']
};
const VIOLET = '#7b61ff', AMBER = '#ff9a3c';

/* --- Petite boîte à outils de modelage --- */
const std = (color, roughness = 0.75, metalness = 0, more = {}) => new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6, ...more });
const box = (w, h, d, x, y, z) => { const g = new BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const tube = (r, h, x, y, z, axis = 'y', n = 14, r2 = r) => { const g = new CylinderGeometry(r2, r, h, n); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const solid = (parts, mat) => { const m = new Mesh(merge(parts), mat); m.castShadow = m.receiveShadow = true; return m; };

/* --- Les douze places : mouvement, x, z, cap, chemin depuis l'allée --- */
const H = Math.PI / 2;
const PLACES = [
  ['thruster', -2.7, -0.75, 0.15, [[-4, 1.4], [-3.5, 0.2]]], ['thruster', 2.5, -0.75, -0.1, [[1.1, 3.3], [1.3, 0.4]]], ['pull', -1.15, -3.45, 0, [[-4.1, 1.2], [-4.1, -2], [-1.6, -2.4]]], ['swing', -1.7, 1.95, 0.1, [[-2.7, 2.9]]],
  ['jump', 5, 0.75, -H, [[3.35, 3.3], [3.3, 0.2], [5.4, -0.2]]], ['row', 6.35, -2.1, -H - 0.12, [[3.35, 3.3], [3.4, 0], [4.9, -1.2]]], ['deadlift', -0.1, -0.75, 0, [[-0.5, 3.2], [-0.5, 0.4]]], ['rope', 2.25, 2.1, -0.15, [[1.6, 3.2]]],
  ['pull', 1.15, -3.45, 0, [[-4.1, 1.2], [-4.1, -2], [0.6, -2.4]]], ['ball', 4.1, -3.72, Math.PI, [[3.35, 3.3], [3.4, 0], [3.7, -2.4]]], ['row', 6.35, -0.75, -H - 0.12, [[3.35, 3.3], [3.4, 0], [5, 0]]], ['jump', 5, 2.55, -H, [[3, 3.6], [5.4, 3.6]]]
];
const DOOR = [[-8.55, -0.6], [-8.5, 2.6], [-7.6, 3.05], [-5, 3.2]], DESK = [-5.52, 0.35], NEW = 3; // place des essais
const HOURS = [10, 12.25, 17.5, 18.5], CAST = [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 8, 9], [0, 1, 2, 3, 4, 5, 8, 9, 10, 11], [0, 1, 2, 3, 4, 5, 8, 9, 10, 11]];

/* --- Tenues --- */
const SKIN = ['#eab998', '#c88a62', '#8a5638', '#f0c9ab', '#6b4129', '#d9a07a'], HAIRS = ['#2a1c14', '#5b3a22', '#17130f', '#c9995a', '#7a4326', '#3a2a22'], TOPS = ['#e9eaf0', '#e8743a', '#3fb98a', '#3d86d8', '#f0c14b', '#8b90a3', '#d9536a', '#2f3342'], CUTS = ['court', 'chignon', 'queue', 'boucles', 'court', 'casquette', 'queue'];
const look = i => outfit({ cut: CUTS[i * 3 % 7], skin: SKIN[i * 5 % 6], hair: HAIRS[(i * 7 + 1) % 6], shirt: TOPS[(i * 3 + 2) % 8], short: ['#23263a', '#3b3f52', '#1b1c26'][i % 3], leg: i % 3 ? SKIN[i * 5 % 6] : '#23263a', shoe: ['#f1f2f6', '#ff6a4a', '#b9c4ff'][i % 3] });

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), slots = [...root.querySelectorAll('[data-box-slot]')], tags = $('[data-box-tags]'), again = $('[data-box-again]'), day = $('.box__day'), tell = t => { if (say.textContent !== t) say.textContent = t; };
  const S = createStage(root, {
    fov: 24, ambient: 0x12131a, exposure: 1.06, sky: ['#e4e6ff', '#6a5f78', 2.1], key: { color: '#fff0dc', power: 2.6, from: [-7, 9, 8], half: 11 },
    panels: [{ pos: [0, 10, 4], size: [14, 4], color: '#dfe3ff', power: 2.4 }, { pos: [-10, 4, 6], size: [4, 6], color: '#ffffff', power: 2.2 }, { pos: [10, 3, 4], size: [3, 6], color: '#9a86ff', power: 2.4 }]
  }), { scene, camera } = S, hemi = scene.children.find(o => o.isHemisphereLight), sky = hemi.intensity;
  S.sun.shadow.radius = 5;
  const M = {
    floor: std('#5a5d6e', 0.95), tile: std('#656979', 0.95), edge: std('#20222c', 0.6, 0.2), wall: std('#8a8ca3', 0.95), trim: std('#3a3c4b', 0.7), turf: std('#4c4394', 0.98), line: std('#dfe1ee', 0.8), rig: std('#262834', 0.45, 0.4), steel: std('#aeb4c4', 0.32, 0.8), wood: std('#b98a58', 0.8), black: std('#191b24', 0.6), white: std('#e9ebf2', 0.6), leaf: std('#3f9a68', 0.85), pot: std('#d8d2c6', 0.9),
    red: std('#dd4a4f', 0.6), blue: std('#3f7fe0', 0.6), yellow: std('#efc04a', 0.6), green: std('#43a872', 0.6), glass: std('#a9c8ff', 0.15, 0, { transparent: true, opacity: 0.16, depthWrite: false })
  };

  /* --- La salle : deux murs, une vitrine, une porte --- */
  const X = 7.6, Z = 4.9, TOP = 3.7, floor = slab(2 * X + 0.5, 2 * Z + 0.5, 0.3, 0.3, 0.05, 6), base = slab(2 * X + 0.9, 2 * Z + 0.9, 0.45, 0.35, 0.08, 6); floor.translate(0, -0.3, 0); base.translate(0, -0.66, 0);
  scene.add(solid([floor], M.floor), solid([base], M.edge));
  const tiles = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) tiles.push(box(1.42, 0.004, 1.42, -5.8 + i * 1.45, 0.001, -3.9 + j * 1.45)); scene.add(solid(tiles, M.tile));
  const marks = [box(11.4, 0.014, 0.06, 1.3, 0.012, 2.98), box(11.4, 0.014, 0.06, 1.3, 0.012, 4.42)]; for (let i = 0; i < 7; i++) marks.push(box(0.05, 0.014, 0.3, -3.6 + i * 1.65, 0.013, 4.24)); scene.add(solid([box(11.4, 0.012, 1.5, 1.3, 0.005, 3.7)], M.turf), solid(marks, M.line));
  const L = -X, side = (z0, z1, y0, y1) => box(0.22, y1 - y0, z1 - z0, L, (y0 + y1) / 2, (z0 + z1) / 2); // mur gauche, vitrine et porte découpées
  scene.add(solid([box(2 * X + 0.22, TOP, 0.22, 0, TOP / 2, -Z), side(-Z, -4.1, 0, TOP), side(-4.1, -1, 0, 0.8), side(-4.1, -1, 3.05, TOP), side(-1, 2.2, 0, TOP), side(2.2, 3.9, 2.55, TOP), side(3.9, Z, 0, TOP)], M.wall));
  scene.add(solid([box(2 * X + 0.34, 0.1, 0.34, 0, TOP + 0.04, -Z), box(0.34, 0.1, 2 * Z + 0.1, L, TOP + 0.04, 0), box(2 * X, 0.16, 0.05, 0, 0.08, -Z + 0.13), box(0.3, 0.06, 3.2, L, 0.79, -2.55), box(0.12, 2.25, 0.06, L, 1.92, -3.05), box(0.12, 2.25, 0.06, L, 1.92, -2.05), box(0.3, 2.6, 0.08, L, 1.3, 2.2), box(0.3, 2.6, 0.08, L, 1.3, 3.9), box(0.3, 0.08, 1.78, L, 2.58, 3.05)], M.trim));
  const pave = slab(1.7, 6.4, 0.2, 0.26, 0.04, 4); pave.translate(-8.65, -0.28, 1.7); scene.add(solid([pave], M.tile));
  const pane = new Mesh(new PlaneGeometry(3.1, 2.25), new MeshBasicMaterial({ color: '#ffffff' })); pane.rotation.y = H; pane.position.set(L - 0.06, 1.92, -2.55); scene.add(pane);
  /* ruban lumineux en haut des murs */
  const neon = new MeshBasicMaterial({ color: VIOLET }), halo = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, map: face(1, 1, ({ g }) => { const k = g.createLinearGradient(0, 0, 0, 1); k.addColorStop(0, '#6a50e0'); k.addColorStop(0.5, '#241a55'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, 1, 1); }, 128) });
  scene.add(new Mesh(merge([box(2 * X - 0.3, 0.05, 0.05, 0.1, TOP - 0.16, -Z + 0.15), box(0.05, 0.05, 2 * Z - 0.5, L + 0.15, TOP - 0.16, 0.1)]), neon)); const h1 = new Mesh(new PlaneGeometry(2 * X - 0.3, 1.4), halo), h2 = new Mesh(new PlaneGeometry(Z - 0.6 + 2.2, 0.5), halo); h1.position.set(0.1, TOP - 0.86, -Z + 0.118); h2.rotation.y = H; h2.position.set(L + 0.118, TOP - 0.41, -1); scene.add(h1, h2);

  /* enseigne peinte, tableau du jour, chrono */
  const paint = face(4.6, 1.5, ({ g, W }) => { g.fillStyle = '#6a50e8'; for (let i = 0; i < 26; i++) { const y = 0.22 + i * 0.042, a = Math.sin(i * 7.3) * 0.16, b = Math.sin(i * 4.1 + 2) * 0.22; g.beginPath(); g.moveTo(0.3 + a, y + 0.02); g.lineTo(4.25 + b, y - 0.12); g.lineTo(4.28 + b, y - 0.06); g.lineTo(0.32 + a, y + 0.09); g.fill(); } W(T.wall, 2.3, 0.77, 0.92, '#fff', 700, 'center'); }, 150);
  const sign = new Mesh(new PlaneGeometry(4.6, 1.5), new MeshStandardMaterial({ map: paint, transparent: true, depthWrite: false, roughness: 0.9, envMapIntensity: 0.6 })); sign.scale.setScalar(0.92); sign.position.set(-5.15, 2.3, -Z + 0.125); sign.renderOrder = 2; scene.add(sign);
  const board = new Mesh(new PlaneGeometry(1.5, 1.36), new MeshStandardMaterial({ roughness: 0.5, envMapIntensity: 0.6, map: face(1.5, 1.36, ({ g, R, W }) => { R(0, 0, 1.5, 1.36, 0.03, '#f3f4f8'); T.wod.forEach((t, i) => W(t, 0.13, i ? 0.32 + i * 0.21 : 0.24, i ? 0.145 : 0.24, i ? '#2a2c38' : '#5a3fe0', i ? 500 : 700)); }, 220) })); board.position.set(6.35, 1.72, -Z + 0.16); scene.add(board, solid([box(1.62, 1.48, 0.05, 6.35, 1.72, -Z + 0.13)], M.trim));
  const cc = document.createElement('canvas'); cc.width = 320; cc.height = 116; const cg = cc.getContext('2d'), ctex = new CanvasTexture(cc); ctex.colorSpace = SRGBColorSpace; const clock = new Mesh(new PlaneGeometry(1.86, 0.675), new MeshBasicMaterial({ map: ctex })); clock.position.set(6.35, 3, -Z + 0.2); scene.add(clock, solid([box(1.98, 0.78, 0.09, 6.35, 3, -Z + 0.15)], M.black)); let shown = '';
  const digits = h => { const m = Math.floor(h * 60 + 0.01), t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (t === shown) return; shown = t; cg.fillStyle = '#0a0a10'; cg.fillRect(0, 0, 320, 116); cg.font = "700 92px 'Space Mono', monospace"; cg.textAlign = 'center'; cg.textBaseline = 'middle'; cg.fillStyle = '#ff6a4a'; cg.fillText(t, 160, 62); ctex.needsUpdate = true; };

  /* cage de traction, cible, bancs, plantes, rangements */
  const RZ = -3.45, rig = []; for (const x of [-2.3, 0, 2.3]) { rig.push(box(0.09, 2.75, 0.09, x, 1.375, RZ), box(0.09, 2.75, 0.09, x, 1.375, RZ - 1.2), box(0.07, 0.07, 1.2, x, 2.7, RZ - 0.6), box(0.07, 0.07, 1.2, x, 1.2, RZ - 0.6)); } rig.push(box(4.7, 0.09, 0.09, 0, 2.7, RZ), box(4.7, 0.07, 0.07, 0, 2.7, RZ - 1.2)); scene.add(solid(rig, M.rig), solid([tube(0.028, 4.6, 0, 2.35, RZ, 'x')], M.steel));
  scene.add(solid([tube(0.34, 0.05, 4.1, 2.72, -Z + 0.14, 'z', 28)], M.white), solid([tube(0.24, 0.07, 4.1, 2.72, -Z + 0.14, 'z', 28)], M.red), solid([tube(0.12, 0.09, 4.1, 2.72, -Z + 0.14, 'z', 24)], M.white));
  scene.add(solid([box(0.42, 0.07, 1.5, -7.1, 0.44, -2.6), ...[-3.2, -2].map(z => box(0.34, 0.42, 0.07, -7.1, 0.21, z))], M.wood));
  const rack = [], discs = [[], [], [], []]; for (let i = 0; i < 8; i++) discs[i % 4].push(tube(0.215, 0.07, -6.5 + i * 0.115, 0.3, -4.42, 'x', 24)); rack.push(box(1.1, 0.06, 0.36, -6.1, 0.06, -4.42), box(0.05, 0.5, 0.36, -6.6, 0.25, -4.42), box(0.05, 0.5, 0.36, -5.58, 0.25, -4.42)); scene.add(solid(rack, M.rig)); discs.forEach((d, i) => scene.add(solid(d, [M.red, M.blue, M.yellow, M.green][i])));
  const plant = (x, z, s) => { const l = []; for (let i = 0; i < 9; i++) { const g = new SphereGeometry(1, 8, 6); g.scale(0.07, 0.34, 0.025); g.translate(0, 0.32, 0); g.rotateX(0.25 + (i % 3) * 0.28); g.rotateY(i * 2.4); g.translate(0, 0.34, 0); l.push(g); } const p = new Group(); p.add(solid(l, M.leaf), solid([tube(0.15, 0.36, 0, 0.18, 0, 'y', 18, 0.2)], M.pot)); p.position.set(x, 0, z); p.scale.setScalar(s); scene.add(p); }; plant(-7.05, 1.5, 1.15); plant(-7.05, 4.4, 1.35); plant(7, 4.35, 1.2);

  /* comptoir : le dashboard, en tout petit */
  const DX = -6.35, DZ = 0.35; scene.add(solid([box(0.72, 0.06, 1.7, DX, 0.87, DZ)], M.wood), solid([box(0.6, 0.84, 1.55, DX, 0.42, DZ)], M.trim), solid([box(0.12, 0.2, 0.12, DX - 0.1, 0.99, DZ), box(0.24, 0.02, 0.26, DX - 0.1, 0.91, DZ), box(0.18, 0.02, 0.44, DX + 0.2, 0.91, DZ)], M.black));
  const screen = new Group(), glow = new Mesh(new PlaneGeometry(0.94, 0.58), new MeshBasicMaterial({ map: face(0.94, 0.58, ({ R }) => { R(0, 0, 0.94, 0.58, 0, '#15151b'); R(0.03, 0.03, 0.88, 0.07, 0.02, '#6a50e8'); for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) R(0.03 + k * 0.23, 0.14 + i * 0.105, 0.21, 0.085, 0.015, i < 2 ? '#c4622d' : '#7b61ff'); R(0.5, 0.14, 0.41, 0.17, 0.02, '#26262f'); for (let i = 0; i < 5; i++) R(0.53 + i * 0.075, 0.2, 0.05, 0.05, 0.025, '#8b74ff'); R(0.5, 0.34, 0.41, 0.2, 0.02, '#26262f'); for (let i = 0; i < 3; i++) R(0.53, 0.37 + i * 0.05, [0.32, 0.24, 0.28][i], 0.028, 0.014, '#ff9a3c'); }, 400) }));
  glow.position.z = 0.026; screen.add(solid([box(1, 0.64, 0.05, 0, 0, 0)], M.black), glow); screen.position.set(DX - 0.1, 1.36, DZ); screen.rotation.y = 1.02; scene.add(screen);

  /* --- Le matériel de chaque place --- */
  const Y0 = 0.215, gear = {
    bar: (a, b) => { const g = new Group(), p = []; for (const e of [-1, 1]) p.push(tube(Y0, 0.075, e * 0.72, 0, 0, 'x', 26)); const q = [-1, 1].map(e => tube(Y0 * 0.8, 0.05, e * 0.79, 0, 0, 'x', 26)); g.add(solid([tube(0.018, 1.9, 0, 0, 0, 'x', 10)], M.steel), solid(p, a), solid(q, b)); return g; }
  };
  const places = PLACES.map(([move, x, z, h, via], i) => {
    const g = new Group(), st = { i, move, x, z, h, k: 0, u: i * 0.37, o: { y: 0, z: 0, a: 0 }, set() {} }, o = st.o; g.position.set(x, 0, z); g.rotation.y = h; scene.add(g);
    st.way = [...DOOR, ...via, [x, z]]; st.len = st.way.reduce((n, p, j, a) => j ? n + Math.hypot(p[0] - a[j - 1][0], p[1] - a[j - 1][1]) : 0, 0);
    if (move === 'thruster' || move === 'deadlift') { const b = gear.bar(...(move === 'deadlift' ? [M.red, M.blue] : i ? [M.blue, M.yellow] : [M.green, M.yellow])); g.add(b); st.set = k => { b.position.set(0, lerp(Y0, o.y, k), lerp(0.3, o.z, k)); }; }
    if (move === 'swing') { const r = new TorusGeometry(0.075, 0.018, 8, 18), b = new SphereGeometry(0.125, 18, 12), w = new Group(); b.translate(0, -0.17, 0); w.add(solid([r], M.steel), solid([b], M.yellow)); g.add(w); st.set = k => { w.position.set(0, lerp(0.3, o.y, k), lerp(0.34, o.z, k)); w.rotation.x = -(o.a || 0) * k; }; }
    if (move === 'rope') { const t = new TorusGeometry(0.8, 0.014, 6, 40, Math.PI); t.scale(0.43, 1, 1); const w = new Group(), m = solid([t], M.yellow); w.add(m); g.add(w); st.set = k => { w.visible = k > 0.5; w.position.set(0, o.y, 0.08); w.rotation.x = calm ? 0.4 : o.a; }; }
    if (move === 'ball') { const w = solid([new SphereGeometry(0.165, 20, 14)], M.black), s = solid([new TorusGeometry(0.166, 0.012, 6, 28)], M.red); w.add(s); g.add(w); st.set = k => { w.position.set(lerp(0.4, 0, k), lerp(0.165, o.y, k), lerp(0.2, o.z, k)); w.rotation.x = o.y * 3; }; }
    if (move === 'jump') { const w = [box(0.74, 0.5, 0.6, 0, 0.25, 0.34)]; g.add(solid(w, M.wood), solid([box(0.76, 0.03, 0.62, 0, 0.505, 0.34)], M.trim)); }
    if (move === 'row') { const seat = solid([box(0.24, 0.05, 0.22, 0, 0.3, 0)], M.black), grip = solid([tube(0.018, 0.34, 0, 0, 0, 'x', 8)], M.black), chain = solid([box(0.012, 0.012, 1, 0, 0, 0.5)], M.steel); g.add(solid([box(0.07, 0.07, 1.5, 0, 0.23, 0.2), box(0.3, 0.03, 0.06, 0, 0.02, -0.5), box(0.05, 0.22, 0.05, 0, 0.12, -0.5), box(0.36, 0.03, 0.06, 0, 0.02, 0.9), box(0.05, 0.22, 0.05, 0, 0.12, 0.9), box(0.03, 0.55, 0.03, 0, 0.8, 1.12)], M.steel), solid([tube(0.29, 0.16, 0, 0.42, 1.12, 'x', 28), box(0.24, 0.17, 0.03, 0, 1.1, 1.08), box(0.3, 0.02, 0.2, 0, 0.2, 0.68)], M.black), seat, grip, chain); st.set = (k, P) => { seat.position.z = lerp(0.1, P ? P[2] : 0.1, k); const z = lerp(0.92, o.z || 0.92, k), y = lerp(0.6, o.y || 0.6, k); grip.position.set(0, y, z); chain.position.set(0, y, z); chain.scale.z = Math.max(0.05, 1 - z); }; }
    st.set(0); return st;
  });

  /* --- Les personnes --- */
  const crowd = new Crowd(27, std('#ffffff', 0.78)); scene.add(crowd.group);
  /* silhouettes des absents : la profondeur d'abord, le contour ensuite */
  const deep = new MeshBasicMaterial({ colorWrite: false }), veil = new MeshStandardMaterial({ color: '#000', emissive: AMBER, transparent: true, opacity: 0, roughness: 1, envMapIntensity: 0, depthWrite: false });
  veil.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 1.7); totalEmissiveRadiance = mix(emissive, vec3(1.0, 0.86, 0.68), rim * 0.55) * (0.5 + rim * 1.9); diffuseColor.a = opacity * (0.2 + rim);'); };
  const ghosts = [deep, veil].map((m, i) => { const c = new Crowd(2, m, false); c.group.traverse(o => { if (o.isMesh) o.renderOrder = 4 + i; }); scene.add(c.group); return c; });
  const boss = { look: outfit({ cut: 'court', skin: '#e6b08c', hair: '#33231a', shirt: '#6f57f0', short: '#1b1c26', leg: '#1b1c26', shoe: '#f1f2f6' }), x: DESK[0], z: DESK[1], h: -H, way: null, d: 0, five: -1, s: 0, u: 0, k: 1, job: null };
  const jobs = [
    { id: 'lea', name: 'Léa', f: 1, trial: 1, at: NEW, c: 0, look: outfit({ cut: 'queue', skin: '#f0c9ab', hair: '#a8562c', shirt: '#f1f2f6', short: '#3d86d8', leg: '#f0c9ab', shoe: '#f1f2f6' }) }, { id: 'nora', name: 'Nora', f: 1, days: 44, at: 6, c: 0, look: outfit({ cut: 'chignon', skin: '#8a5638', hair: '#17130f', shirt: '#f0c14b', short: '#1b1c26', leg: '#1b1c26', shoe: '#f1f2f6' }) },
    { id: 'julien', name: 'Julien', days: 40, at: 7, c: 1, look: outfit({ cut: 'boucles', skin: '#eab998', hair: '#5b3a22', shirt: '#3fb98a', short: '#3b3f52', leg: '#eab998', shoe: '#ff6a4a' }) }, { id: 'hugo', name: 'Hugo', trial: 1, at: NEW, c: 2, look: outfit({ cut: 'court', skin: '#6b4129', hair: '#17130f', shirt: '#f1f2f6', short: '#e8743a', leg: '#6b4129', shoe: '#f1f2f6' }) }
  ];
  jobs.forEach(j => {
    j.s = j.t = 0; const b = j.b = document.createElement('button'); b.type = 'button'; b.className = 'box__tag'; b.dataset.kind = j.trial ? 'trial' : 'gone'; b.hidden = true; const w = j.trial ? T.first : T.since(j.days, j.f); b.innerHTML = `<b>${j.name}</b><span>${w}</span><i></i>`; b.setAttribute('aria-label', `${j.trial ? T.doTrial : T.doGone} ${j.name}, ${w.toLowerCase()}`); j.i = b.lastChild;
    b.addEventListener('click', () => { if (j.s || b.getAttribute('aria-disabled') === 'true') return; user = true; idle = over = 0; queue(j); if (calm) quick(() => jobs.some(k => k.s === 1)); }); b.addEventListener('pointerenter', () => { over = 1; }); b.addEventListener('pointerleave', () => { over = 0; }); tags.append(b);
  });
  let people = [], cls = -1, ph = 'open', t = 0, mode = 0, user = false, over = 0, idle = 0, dim = 0, hour = 9.5, from = 9.5, night = 0, visits = 0, wait = [];
  const enter = (st, look, delay, job) => { const p = { st, look, job, d: 0, wait: delay, s: 'in', k: 0, g: 0, h: H, x: DOOR[0][0], z: DOOR[0][1], u: st.i * 0.83, size: 0.94 + (st.i * 7 % 5) * 0.026, way: st.way, len: st.len }; people.push(p); visits++; return p; };
  const leave = (p, delay) => { if (p.s === 'out') return; p.wait = p.s === 'in' && p.wait > 0 ? 99 : delay; if (p.wait === 99) visits--; p.way = [...p.st.way].reverse(); p.d = p.s === 'in' ? Math.max(0, p.len - p.d) : 0; p.s = 'out'; };
  const open = () => jobs.filter(j => !j.s && (j.trial ? j.c === cls : j.c <= cls)), busy = () => jobs.some(j => j.s === 1);

  function begin(c) {
    people.forEach((p, i) => leave(p, (p.st.len - 6) * 0.045 + (i % 3) * 0.12)); people = people.filter(p => p.wait !== 99);
    cls = c; ph = 'in'; mode = t = 0; from = hour; idle = 0; night = 0; boss.job = null; wait = []; jobs.forEach(j => { if (j.s === 1) j.s = 0; }); if (boss.way || boss.five >= 0) stroll(DESK);
    const come = CAST[c].map(i => ({ st: places[i], job: jobs.find(j => j.trial && j.c === c && j.at === i) })); if (c === 3) jobs.forEach(j => { if (!j.trial && j.s === 2) come.push({ st: places[j.at], job: j }); });
    come.sort((a, b) => b.st.len - a.st.len).forEach(({ st, job }, i) => enter(st, job?.look || look(c * 5 + st.i), (people.some(p => p.s === 'out') ? 1.1 : 0.1) + i * 0.21, job)); tell(T.fill[c](come.length)); ui();
  }
  function brief() { const a = open(), gone = a.filter(j => !j.trial).map(j => j.name), back = jobs.filter(j => !j.trial && j.s === 2).map(j => j.name); const say = [cls === 3 && back.length && T.back(back), mode && a.length && T.ask, ...(mode ? a.filter(j => j.trial).map(j => T.trial(j.name)) : []), mode && gone.length && T.gone(gone)].filter(Boolean); if (say.length) tell(say.join(' ')); }
  function light(on) { if (on === mode) return; mode = on; idle = 0; t = Math.min(t, 1); if (ph === 'work') brief(); ui(); }
  function queue(j) { if (j.s) return; j.s = 1; j.v = 0; wait.push(j); j.i.textContent = T.going[j.trial ? 0 : 1]; if (!boss.job) next(); }
  function next() { const j = boss.job = wait.shift(); if (!j) return; j.v = 0; stroll(j.trial ? [places[j.at].x - 0.6, places[j.at].z + 0.27] : DESK); }
  function stroll([x, z]) { boss.way = [boss.x, boss.z, x, z]; boss.d = 0; boss.five = -1; boss.s = 0; }
  function done(j) { j.s = 2; j.t = 0; idle = 0; j.i.textContent = j.trial ? T.okTrial(j.f) : T.okGone; boss.job = null; if (!j.trial) { if (cls === 3) { enter(places[j.at], j.look, 0.3, j); tell(T.back([j.name])); } else tell(T.soon(j.name)); } ui(); next(); }
  function finish() { ph = 'end'; t = 0; from = hour; people.forEach((p, i) => leave(p, 0.4 + (p.st.len - 6) * 0.05 + (i % 3) * 0.15)); const n = jobs.filter(j => !j.s).map(j => j.name); tell(n.length ? T.left(n) : T.end(visits)); light(0); stroll(DESK); ui(); }
  function replay() { jobs.forEach(j => { j.s = 0; }); visits = 0; hour = 9.5; user = false; begin(0); }
  function ui() {
    slots.forEach((b, i) => { b.setAttribute('aria-current', i === cls && ph !== 'end' ? 'true' : 'false'); b.classList.toggle('is-past', i < cls || ph === 'end'); if (i === 3) { const n = 10 + jobs.filter(j => !j.trial && j.s === 2).length; b.querySelector('[data-box-n]').textContent = n; b.setAttribute('aria-label', T.slot(T.hours[3], n)); } jobs.filter(j => j.c === i).forEach((j, k) => { const d = b.querySelectorAll('[data-box-dot]')[k]; if (d) d.className = `box__dot is-${j.trial ? 'trial' : 'gone'}${j.s === 2 ? ' is-ok' : ''}`; }); });
    again.hidden = ph !== 'end'; jobs.forEach(j => { if (!j.s) j.i.textContent = j.trial ? T.doTrial : T.doGone; });
  }

  /* --- Poursuites : un faisceau qui cherche, puis se pose --- */
  const v0 = new Vector3(), v1 = new Vector3(), DOWN = new Vector3(0, -1, 0), q = new Quaternion(), obj = new Object3D(), LEN = 10, cone = new CylinderGeometry(0.16, 0.92, 1, 72, 6, true); cone.translate(0, -0.5, 0);
  const beams = [[-3.4, 1.6], [3.6, 2.4]].map(([ox, oz], i) => {
    const mat = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { c: { value: new Color(VIOLET) }, k: { value: 0 } }, vertexShader: 'varying vec3 n, v; varying float y; void main() { y = -position.y; vec4 p = modelViewMatrix * vec4(position, 1.0); v = -p.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n, v; varying float y; void main() { float e = pow(abs(dot(normalize(n), normalize(v))), 2.2); gl_FragColor = vec4(c * e * k * smoothstep(0.02, 0.5, y) * (1.0 - smoothstep(0.9, 1.0, y)) * 0.3, 1.0);\n#include <colorspace_fragment>\n}' });
    const m = new Mesh(cone, mat), pool = new Mesh(new PlaneGeometry(2.5, 2.5), new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0, map: face(1, 1, ({ g }) => { const r = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); r.addColorStop(0, '#8a8a8a'); r.addColorStop(0.66, '#6a6a6a'); r.addColorStop(0.78, '#1a1a1a'); r.addColorStop(1, '#000'); g.fillStyle = r; g.fillRect(0, 0, 1, 1); }, 128) }));
    pool.rotation.x = -H; pool.position.y = 0.03; m.renderOrder = 8; pool.renderOrder = 3; const l = new SpotLight('#fff', 0, 30, 0.105, 0.35, 2); scene.add(m, pool, l, l.target); return { m, pool, l, k: 0, x: ox * 1.3, z: 3, job: null, ox, oz, rest: [ox * 1.3, 3.4], i };
  });
  const tint = { trial: new Color('#8f7bff'), gone: new Color('#ffa552') }, lamp = { trial: new Color('#e4dcff'), gone: new Color('#ffe0b8') };
  function follow(dt, now) {
    const live = mode && ph === 'work' ? jobs.filter(j => (!j.s || j.s === 1 || j.t < 1.3) && (j.trial ? j.c === cls : j.c <= cls) && !(j.s === 2 && j.trial && j.c !== cls)) : [];
    for (const b of beams) if (!live.includes(b.job)) b.job = null; for (const j of live) if (!beams.some(b => b.job === j)) { const f = beams.find(b => !b.job); if (f) f.job = j; }
    for (const b of beams) {
      const j = b.job, p = j && places[j.at], sway = calm ? 0 : Math.sin(now * 0.9 + b.i * 2) * 0.05; b.k = damp(b.k, j ? 1 : 0, j ? 3.2 : 6, dt); if (j) { const kind = j.trial ? 'trial' : 'gone'; b.m.material.uniforms.c.value.lerp(tint[kind], 1 - Math.exp(-9 * dt)); b.pool.material.color.copy(b.m.material.uniforms.c.value); b.l.color.lerp(lamp[kind], 0.2); }
      b.x = damp(b.x, j ? p.x + sway : b.rest[0], j ? 4.2 : 1.2, dt); b.z = damp(b.z, j ? p.z + 0.05 : b.rest[1], j ? 4.2 : 1.2, dt); v0.set(b.x + b.ox * 0.5, LEN, b.z + b.oz * 0.4); b.m.position.copy(v0); v1.set(b.x, 0, b.z).sub(v0); b.m.scale.set(1, v1.length(), 1); b.m.quaternion.setFromUnitVectors(DOWN, v1.normalize());
      b.m.material.uniforms.k.value = b.k * dim; b.m.visible = b.pool.visible = b.k * dim > 0.01; b.pool.position.set(b.x, 0.03, b.z); b.pool.material.opacity = b.k * dim * 0.5; b.l.position.copy(v0); b.l.target.position.set(b.x, 0, b.z); b.l.intensity = 560 * b.k * dim;
    }
  }
  /* message qui part du comptoir, étincelles quand quelqu'un est vu */
  const note = new Group(); { const s = slab(0.5, 0.34, 0.12, 0.08, 0.02, 6); s.rotateX(H); note.add(new Mesh(s, new MeshBasicMaterial({ color: '#ffffff' })), new Mesh(merge([-0.12, 0, 0.12].map(x => { const g = new SphereGeometry(0.034, 10, 8); g.translate(x, 0, 0.06); return g; })), new MeshBasicMaterial({ color: '#7b61ff' })), new Mesh((() => { const g = new CylinderGeometry(0, 0.09, 0.14, 4); g.rotateX(Math.PI); g.translate(-0.1, -0.22, 0); return g; })(), new MeshBasicMaterial({ color: '#ffffff' }))); note.visible = false; scene.add(note); }
  const bits = new InstancedMesh(new BoxGeometry(0.07, 0.07, 0.02), new MeshBasicMaterial({ color: '#ffffff' }), 36); bits.frustumCulled = false; bits.visible = false; scene.add(bits); const pop = { t: 9, x: 0, y: 0, z: 0 }, burst = (x, y, z, c) => { Object.assign(pop, { t: 0, x, y, z }); bits.material.color.set(c); };
  function sparks(dt) { pop.t += dt; const k = pop.t / 0.9; bits.visible = k < 1; if (!bits.visible) return; for (let i = 0; i < 36; i++) { const a = i * 2.4, r = (0.35 + (i * 7 % 10) / 10) * (1 - (1 - k) ** 3) * 1.1; obj.position.set(pop.x + Math.cos(a) * r, pop.y + (0.6 + (i * 3 % 7) / 7) * k * 1.5 - k * k * 1.7, pop.z + Math.sin(a) * r * 0.8); obj.rotation.set(k * 7 + i, k * 5, i); obj.scale.setScalar(1 - k * k); obj.updateMatrix(); bits.setMatrixAt(i, obj.matrix); } bits.instanceMatrix.needsUpdate = true; }

  /* --- Mouvement d'une image --- */
  const P = pose(), A = pose(), B = pose(), O = { y: 0, z: 0, a: 0 }, bend = (a, b, k) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  function along(p, dt) { let d = p.d; for (let i = 1; i < p.way.length; i++) { const [x0, z0] = p.way[i - 1], [x1, z1] = p.way[i], l = Math.hypot(x1 - x0, z1 - z0); if (d <= l || i === p.way.length - 1) { const k = clamp(d / l); const h = Math.atan2(x1 - x0, z1 - z0), e = 0.24 * smooth(0, 1.4, p.s === 'out' ? p.d : p.len - p.d); p.x = damp(p.x, lerp(x0, x1, k) - Math.cos(h) * e, 16, dt); p.z = damp(p.z, lerp(z0, z1, k) + Math.sin(h) * e, 16, dt); return h; } d -= l; } }
  function act(p, dt) {
    p.wait -= dt; if (p.wait > 0 && p.s === 'in') return false; const st = p.st, turn = 1 - Math.exp(-11 * dt); let face = p.h;
    if (p.s === 'in') { p.d += 4.7 * dt; face = along(p, dt); if (p.d >= p.len) p.s = 'work'; }
    if (p.s === 'work') { face = p.g > 0.02 ? bend(st.h, Math.atan2(-0.6, 0.27), p.g) : st.h; p.k = Math.min(1, p.k + dt / 0.45); p.u += dt * (1 - p.g); }
    if (p.s === 'out') { p.k = Math.max(0, p.k - dt / 0.35); p.g = 0; if (p.wait <= 0 && p.k === 0) { p.d += 5 * dt; face = along(p, dt); if (p.d >= p.len) return null; } }
    p.h = bend(p.h, face, turn); return true;
  }
  function draw(p) {
    const w = smooth(0, 1, p.k * (1 - p.g)), st = p.st; if (p.s === 'work' || p.k > 0) { MOVES[st.move](B, p.u, st.o); if (p.g > 0) MOVES.five(A, 0.6); else MOVES.stand(A, p.u); } else { MOVES.walk(A, p.d); }
    if (w > 0) { mix(P, A, B, w); } else P.set(A); if (w > 0) { st.now = w; st.set(w, B); } if (crowd.n < 26) crowd.put(p.look, P, p.x, 0, p.z, p.h, p.size);
  }
  function chief(dt) {
    const b = boss, j = b.job; b.u += dt; let face = -H, k = 1;
    if (b.way) { const [x0, z0, x1, z1] = b.way, l = Math.hypot(x1 - x0, z1 - z0); b.d += 3.4 * dt; const e = l ? clamp(b.d / l) : 1; b.x = lerp(x0, x1, e); b.z = lerp(z0, z1, e); face = Math.atan2(x1 - x0, z1 - z0); k = 0; if (e >= 1) { b.way = null; b.s = 0; } }
    const here = !b.way && j; if (here) { b.s += dt; if (j.trial) { face = Math.atan2(0.6, -0.27); const p = people.find(n => n.job === j); if (p) p.g = Math.min(1, p.g + dt / 0.3); if (b.five < 0) { b.five = 0; tell(T.hail(j.name)); } b.five += dt; if (b.five > 0.45 && !j.v) { j.v = 1; burst(places[j.at].x - 0.3, 1.36, places[j.at].z + 0.14, '#b7a6ff'); } if (b.five > 1.6) { b.five = -1; done(j); } } else if (b.s > 0.55) { if (!j.v) tell(T.send(j.name)); j.v = Math.min(1, j.v + dt / 1.15); if (j.v === 1) { burst(places[j.at].x, 1.3, places[j.at].z, '#ffc48a'); done(j); } } }
    for (const p of people) if (p.g > 0 && !(here && p.job === j)) p.g = Math.max(0, p.g - dt / 0.35);
    if (!b.way && !b.job && Math.hypot(b.x - DESK[0], b.z - DESK[1]) > 0.1) { b.s += dt; k = 0; face = 0.5; if (b.s > 0.9) stroll(DESK); }
    b.h = bend(b.h, face, 1 - Math.exp(-11 * dt)); b.k = damp(b.k, k, 9, dt);
    if (b.way) MOVES.walk(A, b.d); else MOVES.stand(A, b.u); if (b.five >= 0) MOVES.five(B, b.five); else MOVES.type(B, calm ? 0.2 : b.u); mix(P, A, B, b.five >= 0 ? 1 : b.k); crowd.put(b.look, P, b.x, 0, b.z, b.h, 1.03);
    /* le message en vol */
    note.visible = !!(here && !j.trial && j.v > 0 && j.v < 1); if (note.visible) { const e = smooth(0, 1, j.v), s = places[j.at]; note.position.set(lerp(DX, s.x, e), lerp(1.5, 1.35, e) + Math.sin(e * Math.PI) * 1.7, lerp(DZ, s.z, e) + 0.1); note.scale.setScalar(smooth(0, 0.15, j.v) * (1 - smooth(0.92, 1, j.v)) * 1.25 + 0.01); note.rotation.set(0, 0.35 + Math.sin(e * 6) * 0.2, Math.sin(e * 8) * 0.15); }
  }
  function live(dt) {
    t += dt; idle = over ? 0 : idle + dt;
    if (ph === 'open' && t > 2.3) begin(0);
    if (ph === 'in' && !people.some(p => p.s !== 'work') && t > 1) { ph = 'work'; t = 0; idle = 0; brief(); }
    if (ph === 'work' && !calm) {
      const a = open();
      if (!mode && a.length && t > 1.3) light(1);
      else if (mode && a.length && !busy() && idle > (user ? 6.5 : 2)) queue(a[0]);
      if (!busy() && !a.length) { if (mode && idle > 1.5) light(0); if (!mode && idle > (cls === 3 ? 4.8 : 3.2) && people.every(p => p.s === 'work')) cls < 3 ? begin(cls + 1) : finish(); }
    }
    if (ph === 'work' && calm && !busy()) light(open().length ? 1 : 0); // sans animation : l'état éclairé, tout de suite
    jobs.forEach(j => { if (j.s === 2) j.t += dt; });
    const goal = ph === 'open' ? 9.5 : ph === 'end' ? 20.25 : HOURS[cls]; hour = ph === 'in' || ph === 'end' ? lerp(from, goal, smooth(0, 2.6, t)) : ph === 'work' ? goal + Math.min(0.7, t / 26) : hour; night = damp(night, ph === 'end' && !people.length ? 1 : 0, 2, dt); dim = damp(dim, mode && ph === 'work' ? 1 : 0, mode ? 3.4 : 4.5, dt);
    crowd.begin(); places.forEach(s => { s.now = 0; }); people = people.filter(p => { const r = act(p, dt); if (r) draw(p); return r !== null; }); places.forEach(s => { if (!s.now) s.set(s.k = 0); }); chief(dt); crowd.end();
  }

  /* silhouettes des absents, à leur place */
  function absent(now) { const a = jobs.filter(j => !j.trial && j.c <= cls && (j.s < 2 || j.t < 0.9)); veil.opacity = dim * 0.95; ghosts.forEach(c => { c.group.visible = dim > 0.02 && ph === 'work'; c.begin(); if (c.group.visible) for (const j of a) { const s = places[j.at], k = j.s === 2 ? 1 - smooth(0.1, 0.9, j.t) : 1; MOVES.stand(P, calm ? 0 : now * 0.8 + j.at); P[5] += 0.22; if (k > 0.02) c.put(j.look, P, s.x, (1 - k) * 0.5, s.z, s.h + 0.12, 0.98 * (0.7 + 0.3 * k)); } c.end(); }); }

  /* --- Lumière du jour : matin, midi, fin d'après-midi, soir --- */
  const DAY = [[9.5, '#ffdcb4', 3.3, [-8, 8, 8], '#ffe6c8'], [12.25, '#fff6e8', 3.6, [-5, 11, 7], '#dce8ff'], [17.5, '#ffa86c', 3.3, [-9, 6.4, 7], '#ff9a5c'], [18.6, '#b9b0ff', 2.1, [-7, 9, 8], '#4a4594'], [20.25, '#7f86e8', 1, [-6, 10, 8], '#1b1c3c']].map(([h, c, p, d, w]) => ({ h, c: new Color(c), p, d, w: new Color(w) }));
  function daylight() { let i = 0; while (i < DAY.length - 2 && hour > DAY[i + 1].h) i++; const a = DAY[i], b = DAY[i + 1], k = clamp((hour - a.h) / (b.h - a.h)), low = lerp(1, 0.42, night); S.sun.color.lerpColors(a.c, b.c, k); S.sun.position.set(...a.d.map((v, n) => lerp(v, b.d[n], k))); S.sun.intensity = lerp(a.p, b.p, k) * lerp(1, 0.07, dim) * low; hemi.intensity = sky * lerp(1, 0.13, dim) * low; scene.environmentIntensity = lerp(1, 0.2, dim) * low; pane.material.color.lerpColors(a.w, b.w, k).multiplyScalar(lerp(0.9, 0.22, dim)); neon.color.set(VIOLET).multiplyScalar(lerp(1, 0.45, dim)); halo.opacity = lerp(0.55, 0.3, dim) * lerp(1, 1.5, smooth(17, 19, hour)); digits(hour); }

  const drag = drift(root), cam = { x: 0, y: 0, f: -4.4, z: 0 }, eye = new Vector3();
  /* petit écran : la caméra suit la porte, la salle, puis la personne éclairée */
  const focus = () => { if (ph === 'open') return -4.4; const j = boss.job || (mode && ph === 'work' ? open()[0] : null); if (j) { const x = places[j.at].x; return j.trial || !j.v ? clamp(x, -3.6, 3) : clamp(lerp(DX, x, smooth(0, 1, j.v)), -3.9, 3); } if (ph === 'in') return lerp(-3.9, 0.4, smooth(0.6, 4.2, t)); return ph === 'end' ? lerp(0.4, -3.9, smooth(0, 3, t)) : 0.9; };
  function aim(dt) {
    cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); const n = S.narrow, asp = camera.aspect, tan = 2 * Math.tan(12 * Math.PI / 180), dist = Math.max((n ? 8.3 : 20.4) / asp, n ? 12 : 10.9) / tan, el = (n ? 31 : 27) * Math.PI / 180 + cam.y * 0.05, az = 0.36 + cam.x * 0.14; cam.f = damp(cam.f, n ? focus() : 0, 2.2, dt);
    eye.set(n ? cam.f : -0.1, n ? -0.2 : 0.62, 0); camera.position.set(eye.x + Math.sin(az) * Math.cos(el) * dist, eye.y + Math.sin(el) * dist, eye.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(eye);
  }
  /* sur l'accueil : un faisceau relie l'écran du bureau à l'aperçu du vrai dashboard */
  const beam = root.querySelector('[data-box-beam]'), real = beam && root.parentNode.querySelector('.real'), corner = (x, y) => { const p = glow.localToWorld(new Vector3(x, y, 0)); return S.project(p.x, p.y, p.z).slice(0, 2); };
  function project() {
    if (!beam.offsetWidth) return; const l = real.offsetLeft, r = l + real.offsetWidth, y = real.offsetTop + 8, a = corner(-0.47, -0.29), b = corner(0.47, -0.29);
    beam.style.clipPath = 'polygon(' + [a, b, [r - 8, y], [l + 8, y]].map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')'; beam.style.setProperty('--top', a[1].toFixed(0) + 'px'); beam.style.setProperty('--end', y + 'px');
  }
  function overlay() { if (beam) project();
    for (const j of jobs) {
      const on = dim > 0.55 && ph === 'work' && (j.trial ? j.c === cls : j.c <= cls) && (j.s < 2 || j.t < 1.5); if (j.b.hidden === on) { if (!on) { over = 0; if (document.activeElement === j.b) slots[cls]?.focus({ preventScroll: true }); } j.b.hidden = !on; } if (!on) continue; j.b.setAttribute('aria-disabled', !!j.s); j.b.classList.toggle('is-ok', j.s === 2);
      const s = places[j.at], low = s.z > 1, [x, y] = low ? S.project(s.x, 0, s.z + 1.02) : S.project(s.x, 1.72, s.z), w = j.b.offsetWidth / 2 + 8; j.b.style.transform = `translate(${clamp(x, w, S.W - w).toFixed(1)}px, ${(low ? Math.min(y, day.offsetTop - 10 - j.b.offsetHeight) : Math.max(y, 118)).toFixed(1)}px) translate(-50%, ${low ? 0 : -100}%)`;
    }
  }
  function frame(dt, now) { live(dt); daylight(); follow(dt || 0.001, now); absent(now); sparks(dt); aim(dt); camera.updateMatrixWorld(); overlay(); S.draw(); }
  const run = sec => { for (let i = 0; i < sec; i += 0.04) { live(0.04); follow(0.04, 1); sparks(0.04); aim(0.04); } }, quick = more => { let n = 0; do { run(0.4); } while (more() && ++n < 60); run(1.6); pop.t = 9; frame(0.001, 1); }, settled = () => ph !== 'work';

  slots.forEach((b, i) => b.addEventListener('click', () => { user = true; if (ph === 'end') { jobs.forEach(j => { j.s = 0; }); visits = 0; } begin(i); if (calm) quick(settled); }));
  again.addEventListener('click', () => { replay(); slots[0].focus({ preventScroll: true }); if (calm) quick(settled); });

  S.resize(); cam.f = S.narrow ? -4.4 : 0; digits(hour); tell(T.open); ui();
  if (still) { root.classList.add('is-ready'); return { play(steps) { for (const s of steps) { if (typeof s === 'number') run(s); else if (s[0] === 'c') begin(+s[1]); else if (s === 'lit') light(1); else { user = true; queue(jobs.find(j => j.id === s)); } } frame(0.001, 1.3); return [ph, cls, +t.toFixed(1), people.length, shown, say.textContent, S.renderer.info.render.calls, S.renderer.info.render.triangles].join(' | '); } }; }
  if (calm) { begin(0); quick(settled); }
  S.run(frame);
}
