/* ============================================================
   Le poids du regard (étude Hustle Up, redesign du header)
   La page est imprimée sur une toile tendue. Plus un élément est
   contrasté, plus il pèse, et plus il creuse la toile. Le regard est
   une balle de sport : elle suit les points de l'analyse « parcours de l'œil ».
   On peut l'attraper et la lâcher : elle roule alors toute seule.
   ============================================================ */
import {
  Group, Mesh, InstancedMesh, Object3D, PlaneGeometry, SphereGeometry, CylinderGeometry, ExtrudeGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, Vector3, Quaternion
} from './three.min.js';
import { clamp, lerp, smooth, damp, roundedShape, merge, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';

/* Toile et page : la page (1500 x 970, mesures des maquettes) est centrée sur la toile */
const TW = 14.6, TD = 10.2, PW = 12, K = PW / 1500, PD = 970 * K, R = 0.36;
const X = px => px * K - PW / 2, Z = py => py * K - PD / 2;

/* Ce qui pèse : [gauche, haut, droite, bas] en pixels de maquette, profondeur, étalement, relief */
const WEIGHT = [
  [ // avant
    [462, 24, 1100, 215, 1.95, 1.8, 0.1], [87, 24, 445, 215, 0.16, 0.9, 0.05], [1117, 24, 1476, 215, 0.2, 0.9, 0.05], [87, 240, 1476, 275, 0.04, 0.8, 0.03]
  ],
  [ // après : le titre en tête, puis des poids qui décroissent dans le sens de la lecture
    [87, 20, 352, 66, 0.34, 1.5, 0.06], [87, 87, 534, 137, 0.2, 1.1, 0.06], [1117, 87, 1476, 137, 0.2, 1.1, 0.06], [94, 191, 357, 617, 0.1, 1, 0.04], [650, 191, 913, 617, 0.06, 1, 0.04], [1206, 191, 1469, 617, 0.06, 1, 0.04]
  ]
];

/* Le trajet : les points du schéma d'origine pour l'avant */
const PATH = [
  { at: [[142, 98], [512, 70], [474, 360], [480, 532], [818, 112], [1300, 152]], say: FR
    ? ["L'œil se pose sur la date, pas sur le titre.", "Le bloc sombre, très contrasté, l'aspire.", 'Il en ressort par le contenu.', "Il y cherche encore où il est.", "Il remonte vers le coach, à l'autre bout du bloc.", "Et finit sur un deuxième réglage d'affichage."]
    : ['The eye lands on the date, not on the title.', 'The dark, high-contrast block pulls it in.', 'It leaves through the content.', 'Still looking for where it is.', 'It climbs back up to the coach, across the block.', 'And ends on a second display control.'] },
  { at: [[384, 43], [588, 112], [1064, 112], [226, 330]], say: FR
    ? ["Le titre d'abord : on sait où l'on est.", "Puis ce qui règle l'affichage, regroupé au même endroit.", 'Puis les actions.', 'Et la semaine, sans détour.']
    : ['The title first: you know where you are.', 'Then the display controls, all in one place.', 'Then the actions.', 'And the week, with no detour.'] }
];
const FREE = FR
  ? ['Lâchez-la où vous voulez : elle finit dans le bloc sombre.', "Plus rien ne l'aspire : elle glisse doucement vers le titre."]
  : ['Drop it anywhere: it ends up in the dark block.', 'Nothing pulls it in any more: it drifts towards the title.'];

/* --- Le relief --- */
const pin = (x, z) => smooth(0, 1.25, Math.min(TW / 2 - Math.abs(x), TD / 2 - Math.abs(z)));
function relief(n, x, z, top = 1) {
  let h = 0, up = 0;
  for (const [l, t, r, b, w, s, e] of WEIGHT[n]) {
    const cx = X((l + r) / 2), cz = Z((t + b) / 2), hw = (r - l) / 2 * K, hd = (b - t) / 2 * K, c = Math.min(0.24, hd * 0.9);
    const dx = Math.abs(x - cx) - hw + c, dz = Math.abs(z - cz) - hd + c, d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - c;
    const o = Math.max(0, d + 0.25) / s; h -= w / (1 + o * o * (1 + o * 0.5)); up = Math.max(up, e * smooth(0.05, -0.05, d));
  }
  return h * pin(x, z) + up * top;
}

/* --- La page, dessinée aux mesures des maquettes --- */
function print(n) {
  const c = document.createElement('canvas'), k = 2048 / TW; c.width = 2048; c.height = Math.round(TD * k);
  const g = c.getContext('2d'), F = (w, s) => { g.font = `${w} ${s}px 'Space Grotesk', sans-serif`; };
  g.fillStyle = '#17181f'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k * K, 0, 0, k * K, (TW - PW) / 2 * k, (TD - PD) / 2 * k);
  const box = (l, t, r, b, q, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(l, t, r - l, b - t, q); g.fill(); };
  const text = (s, x, y, size, color, weight = 500, align = 'left') => { F(weight, size); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const bars = (x, y, w, lines, color = '#c9cbd1', gap = 14) => { for (let i = 0; i < lines; i++) box(x, y + i * gap, x + w * [1, 0.92, 0.97, 0.7, 0.88, 0.6][i % 6], y + i * gap + 5, 2.5, color); };
  const LIME = '#dff23c', INK = '#15171c';
  box(0, 0, 1500, 970, 22, '#ffffff'); g.fillStyle = '#e4e5e9'; g.fillRect(55, 0, 1.5, 970);
  for (let i = 0; i < 5; i++) { if (i === (n ? 2 : 1)) box(7, 134 + i * 42 - 42, 48, 176 + i * 42 - 42, 12, LIME); dot(27, 113 + i * 42, 6, INK); }
  box(20, 28, 36, 36, 3, INK); box(16, 40, 32, 48, 3, INK);

  if (!n) {
    box(87, 24, 445, 215, 26, '#efeff0'); box(1117, 24, 1476, 215, 26, '#e3e3e5');
    const d = g.createLinearGradient(462, 24, 1100, 215); d.addColorStop(0, '#0d2226'); d.addColorStop(1, '#17383c'); box(462, 24, 1100, 215, 26, d);
    dot(142, 98, 27, '#f0f7b8'); dot(142, 98, 19, LIME); dot(142, 98, 5, INK);
    text('Dec. 18 - 24 2023', 265, 84, 17, INK, 700, 'center'); text('Today', 265, 114, 14, INK, 500, 'center'); box(186, 143, 346, 175, 16, LIME); text('View my programs', 266, 159, 14, INK, 600, 'center');
    text('∞ Arma Training', 484, 58, 21, '#ffffff', 600); text('Private', 500, 85, 14, '#c3cfd0'); text('20 athletes', 500, 109, 14, '#c3cfd0'); text('Content apparent', 500, 134, 14, '#c3cfd0');
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(780, 45, 1.5, 150); dot(829, 65, 21, '#c9a78e'); text('Théo Moreau', 857, 59, 14, '#ffffff', 600); text('Coach', 857, 75, 11, '#9fb2b4');
    dot(875, 181, 16, '#fff'); dot(913, 181, 16, '#fff'); box(936, 165, 1080, 196, 16, '#fff'); text('See the information', 1008, 181, 13, INK, 600, 'center');
    box(1230, 73, 1362, 104, 16, LIME); text('+  New sessions', 1296, 89, 13.5, INK, 600, 'center'); box(1271, 138, 1315, 166, 14, LIME); dot(1301, 152, 11, '#fff');
    text('Vue globale', 1258, 152, 12, INK, 600, 'right'); text('Vue détaillée', 1328, 152, 12, INK, 600);
    box(87, 240, 1476, 275, 16, '#e3e4e6');
    ['Lun 18/12', 'Mar 19/12', 'Mer 20/12', 'Jeu 21/12', 'Ven 22/12', 'Sam 23/12', 'Dim 24/12'].forEach((s, i) => { const x = 87 + i * 198.4; text(s, x + 99, 258, 13.5, INK, 600, 'center'); if (i) { g.fillStyle = '#e7e8ec'; g.fillRect(x, 275, 1.5, 690); } });
    [[0, 1], [1, 2], [2, 2]].forEach(([i, m]) => { for (let j = 0; j < m; j++) { const x = 99 + i * 198.4, y = 300 + j * 340; text('Warm up', x, y + 34, 15, INK, 600); text('Aucun chrono', x + 17, y + 64, 14, INK, 700); bars(x, y + 88, 172, 10); bars(x, y + 252, 110, 5); } });
  } else {
    text('←  Training   /', 88, 43, 15, INK, 600); box(176, 28, 335, 58, 15, '#f4f7df'); text('Advanced Pilates', 200, 43, 15, INK, 600);
    box(1206, 28, 1354, 58, 15, '#f3f3f4'); dot(1222, 43, 14, '#c9a78e'); text('Théo Moreau', 1242, 43, 12.5, INK, 600); [1384, 1422, 1460].forEach(x => { dot(x, 43, 15, '#e4e5e9'); dot(x, 43, 13.5, '#fff'); dot(x, 43, 4, INK); });
    box(87, 87, 534, 137, 25, '#efeff0'); text('‹   Dec. 18 - 24   ›', 186, 112, 15.5, INK, 600, 'center'); box(268, 97, 348, 127, 15, '#fff'); text('Today', 308, 112, 13, INK, 600, 'center'); dot(371, 112, 15, '#fff'); dot(371, 112, 4, INK); box(396, 99, 514, 125, 9, '#fdeee0'); text('2 sessions hidden', 455, 112, 12.5, '#c05a12', 600, 'center');
    box(1117, 87, 1476, 137, 25, '#efeff0'); box(1134, 96, 1294, 128, 16, '#fff'); text('Manage Week', 1214, 112, 13.5, INK, 600, 'center'); box(1305, 96, 1465, 128, 16, LIME); text('+  Session', 1385, 112, 13.5, INK, 600, 'center');
    box(87, 153, 1476, 188, 16, '#efeff0');
    ['Mon 18/12', 'Tue 19/12', 'Wed 20/12', 'Thu 21/12', 'Fri 22/12'].forEach((s, i) => { const x = 87 + i * 278; text(s, x + 139, 171, 14.5, INK, 500, 'center'); if (i) { g.fillStyle = '#e7e8ec'; g.fillRect(x, 188, 1.5, 780); } });
    [0, 2, 4].forEach(i => { const x = 94 + i * 278, f = g.createLinearGradient(0, 191, 0, 260); f.addColorStop(0, '#eef6a8'); f.addColorStop(1, '#f8fae8'); box(x, 191, x + 263, 617, 16, f); text('Barbell Basics Reloaded', x + 11, 212, 14.5, INK, 600); dot(x + 17, 242, 6, '#7fe0b0'); dot(x + 48, 242, 6, '#7a5cff'); dot(x + 80, 242, 6, '#f0a070'); text('WOD', x + 11, 276, 15, INK, 600); bars(x + 11, 304, 170, 3); box(x + 11, 392, x + 63, 444, 8, '#2a3d3f'); bars(x + 11, 480, 150, 3); box(x + 11, 545, x + 77, 566, 10, '#3d3f45'); bars(x + 11, 580, 150, 2); });
  }
  /* trame très légère : elle rend la déformation lisible */
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineWidth = 1.6;
  for (let i = 0; i <= 36; i++) { const x = i / 36 * c.width; g.strokeStyle = 'rgba(96,108,190,.36)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, c.height); g.stroke(); }
  for (let i = 0; i <= 25; i++) { const y = i / 25 * c.height; g.beginPath(); g.moveTo(0, y); g.lineTo(c.width, y); g.stroke(); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const say = root.querySelector('[data-pl-say]'), S = createStage(root, {
    fov: 24, ambient: 0x101118, exposure: 0.92, sky: ['#dfe3ff', '#1a1b26', 0.34], key: { power: 3, from: [-9, 7.5, -4.5], half: 9 },
    panels: [{ pos: [0, 9, 2], size: [12, 3], color: '#ffffff', power: 3.2 }, { pos: [-9, 3, -4], size: [3, 6], color: '#ffffff', power: 4 }, { pos: [9, 3, 2], size: [3, 6], color: '#8a7bff', power: 4 }]
  }), { scene, camera } = S;

  /* --- Toile : deux reliefs précalculés, mélangés par une vague de gauche à droite --- */
  const NX = 136, NZ = 95, geo = new PlaneGeometry(TW, TD, NX, NZ); geo.rotateX(-Math.PI / 2);
  const P = geo.attributes.position, N = geo.attributes.normal, C = P.count, pre = [0, 1].map(n => { const a = new Float32Array(C * 3), e = 0.03; for (let i = 0; i < C; i++) { const x = P.getX(i), z = P.getZ(i); a[i * 3] = relief(n, x, z); a[i * 3 + 1] = (relief(n, x + e, z) - relief(n, x - e, z)) / 2 / e; a[i * 3 + 2] = (relief(n, x, z + e) - relief(n, x, z - e)) / 2 / e; } return a; });
  const U = { b: { value: print(1) }, k: { value: 0 } }, cloth = new MeshStandardMaterial({ color: '#e2e3ea', map: print(0), roughness: 0.58, envMapIntensity: 0.34 });
  cloth.onBeforeCompile = s => {
    s.uniforms.uB = U.b; s.uniforms.uK = U.k;
    s.fragmentShader = 'uniform sampler2D uB; uniform float uK;\n' + s.fragmentShader.replace('#include <map_fragment>', `if (uK < 0.001) diffuseColor *= texture2D(map, vMapUv);
    else if (uK > 0.999) diffuseColor *= texture2D(uB, vMapUv);
    else { float q = uK * 1.3 - vMapUv.x; diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uB, vMapUv), smoothstep(0.0, 0.05, q)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.88, 0.05), 0.75 * smoothstep(-0.02, 0.012, q) * smoothstep(0.075, 0.02, q)); }`);
  };
  const sheet = new Mesh(geo, cloth); sheet.receiveShadow = sheet.castShadow = true; sheet.frustumCulled = false; scene.add(sheet);
  let mode = 0, k = 0, laid = -1;
  const wave = x => smooth(0, 0.3, k * 1.3 - (x / TW + 0.5)), at = (x, z, top = 1) => { const w = wave(x); return (w < 1 ? relief(0, x, z, top) * (1 - w) : 0) + (w > 0 ? relief(1, x, z, top) * w : 0); };
  function lay() {
    if (laid === k) return; laid = k; const [A, B] = pre;
    for (let i = 0; i < C; i++) { const j = i * 3, x = P.getX(i), w = wave(x), d = (wave(x + 0.02) - wave(x - 0.02)) / 0.04, gx = lerp(A[j + 1], B[j + 1], w) + (B[j] - A[j]) * d, gz = lerp(A[j + 2], B[j + 2], w), l = 1 / Math.hypot(gx, 1, gz); P.setY(i, lerp(A[j], B[j], w)); N.setXYZ(i, -gx * l, l, -gz * l); }
    P.needsUpdate = N.needsUpdate = true; U.k.value = k;
  }

  /* --- Cadre, pieds, sol --- */
  const metal = new MeshStandardMaterial({ color: '#2a2c37', roughness: 0.34, metalness: 0.75 }), ring = roundedShape(TW + 0.5, TD + 0.5, 0.75); ring.holes.push(roundedShape(TW - 0.1, TD - 0.1, 0.5));
  const rim = new ExtrudeGeometry(ring, { depth: 0.26, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 10 }); rim.rotateX(-Math.PI / 2); rim.translate(0, -0.18, 0);
  const legs = [rim]; for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = new CylinderGeometry(0.13, 0.09, 2.5, 18); l.translate(x * (TW / 2 - 0.15), -1.4, z * (TD / 2 - 0.15)); legs.push(l); }
  const frameMesh = new Mesh(merge(legs), metal); frameMesh.castShadow = frameMesh.receiveShadow = true; scene.add(frameMesh);
  const floor = new Mesh(new PlaneGeometry(70, 50), new MeshStandardMaterial({ color: '#111218', roughness: 0.75, envMapIntensity: 0.25 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -2.65; floor.receiveShadow = true; scene.add(floor);

  /* --- La balle : façon wall ball, deux bandes et des coutures pour la voir rouler --- */
  const skin = document.createElement('canvas'); skin.width = 1024; skin.height = 512; const sk = skin.getContext('2d'); sk.fillStyle = '#dff23c'; sk.fillRect(0, 0, 1024, 512); sk.fillStyle = '#9aa91c'; for (let i = 0; i < 8; i++) sk.fillRect(i * 128 + 61, 0, 6, 512);
  /* deux bandes croisées : sous n'importe quel angle, on en voit une tourner */
  sk.fillStyle = '#141a16'; sk.fillRect(0, 217, 1024, 78); for (let y = 0; y < 512; y++) { const c = 0.238 / Math.max(0.001, Math.cos((y / 512 - 0.5) * Math.PI)), w = c >= 1 ? 256 : Math.asin(c) * 163; sk.fillRect(256 - w, y, w * 2, 1); sk.fillRect(768 - w, y, w * 2, 1); }
  const hide = new CanvasTexture(skin); hide.colorSpace = SRGBColorSpace; hide.anisotropy = 4; const ball = new Mesh(new SphereGeometry(R, 40, 28), new MeshStandardMaterial({ map: hide, roughness: 0.5, envMapIntensity: 0.7 })), spin = new Quaternion(), axle = new Vector3(), was = new Vector3(); ball.castShadow = true; ball.rotation.set(0.5, 0.3, 0.35); scene.add(ball);

  /* --- La trace : des points, comme sur le schéma d'origine --- */
  const MAX = 240, obj = new Object3D(), ink = new MeshStandardMaterial({ color: '#6a4dff', roughness: 0.5, emissive: '#6a4dff', emissiveIntensity: 0.55 }), trail = new InstancedMesh(new SphereGeometry(1, 10, 8), ink, MAX); trail.frustumCulled = false; scene.add(trail);
  let marks = [];
  const mark = (x, z, r) => { if (marks.length < MAX) marks.push([x, z, r]); };
  function trace() { trail.count = marks.length; marks.forEach(([x, z, r], i) => { obj.position.set(x, at(x, z) + r * 0.15, z); obj.scale.set(r, r * 0.35, r); obj.updateMatrix(); trail.setMatrixAt(i, obj.matrix); }); trail.instanceMatrix.needsUpdate = true; }

  /* --- Le parcours : une balle sur un fil, avec des arrêts --- */
  const p = { x: 0, z: 0, vx: 0, vz: 0, lx: 0, lz: 1 }; let step = 0, wait = 0, speed = 0, free = 0, held = false, last = null, rest = 0, hand = null;
  const goal = i => { const q = PATH[mode].at[i]; return [X(q[0]), Z(q[1])]; }, tell = t => { if (say.textContent !== t) say.textContent = t; };
  function start() { const [x, z] = goal(0); Object.assign(p, { x, z, vx: 0, vz: 0 }); step = 0; wait = 1.5; speed = 0; free = 0; rest = 0; marks = []; mark(x, z, 0.15); last = [x, z]; tell(PATH[mode].say[0]); }
  const drop = () => { if (Math.hypot(p.x - last[0], p.z - last[1]) > 0.17) { last = [p.x, p.z]; mark(p.x, p.z, 0.055); } };
  function walk(dt) {
    if (wait > 0) { wait -= dt; if (wait <= 0 && step === PATH[mode].at.length - 1) { start(); } return; }
    const [gx, gz] = goal(step + 1), dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz);
    if (d < 0.04) { step++; mark(gx, gz, 0.15); last = [gx, gz]; wait = step === PATH[mode].at.length - 1 ? 3 : 1.35; speed = 0; tell(PATH[mode].say[step]); return; }
    const e = 0.08, fall = (at(p.x, p.z, 0) - at(p.x + dx / d * e, p.z + dz / d * e, 0)) / e; // la pente accélère ou retient
    speed = clamp(speed + (3.4 + fall * 9 - speed * 0.7) * dt, 0.9, 7.5); const near = Math.min(1, d / 0.9 + 0.12), m = Math.min(d, speed * near * dt); p.x += dx / d * m; p.z += dz / d * m; drop();
  }
  function roll(dt) { // lâchée : seule la pente décide
    for (let i = 0; i < 3; i++) {
      const h = dt / 3, e = 0.07, gx = (at(p.x + e, p.z, 0) - at(p.x - e, p.z, 0)) / 2 / e, gz = (at(p.x, p.z + e, 0) - at(p.x, p.z - e, 0)) / 2 / e;
      const [ux, uz] = mode ? goal(0) : [-2.2, -2.6], px = ux - p.x, pz = uz - p.z, tilt = 1.9 / Math.max(1, Math.hypot(px, pz)); // la page penche un peu : vers le bloc sombre avant, vers le titre après
      p.vx += (-gx * 15 + px * tilt - p.vx * 0.85) * h; p.vz += (-gz * 15 + pz * tilt - p.vz * 0.85) * h; p.x += p.vx * h; p.z += p.vz * h;
      const lx = TW / 2 - R * 1.6, lz = TD / 2 - R * 1.6; if (Math.abs(p.x) > lx) { p.x = Math.sign(p.x) * lx; p.vx *= -0.5; } if (Math.abs(p.z) > lz) { p.z = Math.sign(p.z) * lz; p.vz *= -0.5; }
    }
    drop(); rest = Math.hypot(p.vx, p.vz) < 0.16 ? rest + dt : 0; free += dt; if (rest > 1.6 || free > 11) start();
  }

  /* --- Gestes --- */
  const canvas = root.querySelector('[data-pl-canvas]'), close = e => { const b = canvas.getBoundingClientRect(), [x, y] = S.project(ball.position.x, ball.position.y, ball.position.z); return Math.hypot(e.clientX - b.left - x, e.clientY - b.top - y) < 44; };
  const carry = e => { const [o, d] = S.ray(e); let t = (0.3 - o.y) / d.y; for (let i = 0; i < 24; i++) { const y = at(clamp(o.x + d.x * t, -TW / 2, TW / 2), clamp(o.z + d.z * t, -TD / 2, TD / 2)) + R * 2.4; t += (y - (o.y + d.y * t)) / d.y * 0.6; } p.x = clamp(o.x + d.x * t, -TW / 2 + 0.5, TW / 2 - 0.5); p.z = clamp(o.z + d.z * t, -TD / 2 + 0.5, TD / 2 - 0.5); };
  canvas.addEventListener('pointerdown', e => { if (!close(e)) return; held = true; canvas.setPointerCapture(e.pointerId); root.classList.add('is-held'); marks = []; p.vx = p.vz = 0; hand = null; tell(FREE[mode]); });
  canvas.addEventListener('pointermove', e => { if (held) carry(e); else root.classList.toggle('is-grab', close(e)); });
  canvas.addEventListener('touchmove', e => { if (held) e.preventDefault(); }, { passive: false });
  const letGo = () => { if (!held) return; held = false; root.classList.remove('is-held'); const v = Math.hypot(p.vx, p.vz), m = Math.min(1, 6 / (v || 1)); p.vx *= m; p.vz *= m; free = 0.001; rest = 0; last = [p.x, p.z]; };
  canvas.addEventListener('pointerup', letGo); canvas.addEventListener('pointercancel', letGo);
  root.querySelectorAll('[data-pl-mode]').forEach(i => i.addEventListener('change', () => { mode = +i.value; if (calm) { k = mode; } start(); if (calm) whole(); }));
  root.querySelector('[data-pl-again]')?.addEventListener('click', () => { start(); if (calm) whole(); });
  /* animations réduites : tout le trajet d'un coup */
  function whole() { marks = []; PATH[mode].at.forEach((_, i, l) => { const [x, z] = goal(i); mark(x, z, 0.15); if (i === l.length - 1) return Object.assign(p, { x, z }); const [u, w] = goal(i + 1), n = Math.floor(Math.hypot(u - x, w - z) / 0.17); for (let j = 1; j < n; j++) mark(lerp(x, u, j / n), lerp(z, w, j / n), 0.055); }); tell(mode ? PATH[1].say[0] : PATH[0].say[1]); frame(0, 0); }

  /* --- Caméra --- */
  const drag = drift(root), look = new Vector3(), cam = { x: 0, y: 0, f: 0 };
  function aim(dt) {
    cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); cam.f = damp(cam.f, S.narrow ? clamp(p.x * 0.62, -3.1, 3.1) : p.x * 0.05, 2.2, dt);
    const wide = S.narrow ? 8.6 : 15.2, dist = Math.max(wide / camera.aspect, S.narrow ? 11 : 9) / 2 / Math.tan(12 * Math.PI / 180), el = (S.narrow ? 56 : 47) * Math.PI / 180 + cam.y * 0.05, az = -0.16 + cam.x * 0.1;
    look.set(cam.f + (S.narrow ? 0 : 0.2), -0.8, S.narrow ? -0.2 : -0.75); camera.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist); camera.lookAt(look);
  }

  function frame(dt) {
    if (k !== mode) { k = mode ? Math.min(1, k + dt / 1.5) : Math.max(0, k - dt / 1.5); if (calm) k = mode; }
    if (held && dt) { hand ||= [p.x, p.z]; p.vx = damp(p.vx, (p.x - hand[0]) / dt, 16, dt); p.vz = damp(p.vz, (p.z - hand[1]) / dt, 16, dt); hand = [p.x, p.z]; } // vitesse de la main : nulle si elle s'arrête
    lay(); if (!held && !calm && (k === mode || wait > 1.2)) { if (free) roll(dt); else walk(dt); }
    const y = at(p.x, p.z) + R * (held ? 2.4 : 0.98); ball.position.set(p.x, held ? damp(ball.position.y, y, 12, dt) : damp(ball.position.y || y, y, dt ? 30 : 1e4, dt || 1), p.z);
    /* elle roule vraiment : un tour pour chaque circonférence parcourue */
    axle.set(ball.position.z - was.z, 0, was.x - ball.position.x); const d = axle.length(); if (d > 1e-4 && d < 1.2 && !held) ball.quaternion.premultiply(spin.setFromAxisAngle(axle.divideScalar(d), d / R)); was.copy(ball.position);
    aim(dt);
    trace(); S.draw();
  }
  start(); if (calm) whole();
  if (still) { S.resize(); root.classList.add('is-ready'); return { render(m, sec) { mode = m; k = m; root.querySelectorAll('[data-pl-mode]').forEach(i => { i.checked = +i.value === m; }); start(); for (let t = 0; t < sec; t += 0.02) walk(0.02); frame(0.5); frame(0.5); }, drop(m, x, z, sec) { mode = m; k = m; start(); marks = []; Object.assign(p, { x, z }); free = 0.001; tell(FREE[m]); for (let t = 0; t < sec && free; t += 0.02) roll(0.02); frame(0.5); return [p.x, p.z]; }, mix(q) { k = q; mode = 1; frame(0); } }; }
  S.run(frame);
}
