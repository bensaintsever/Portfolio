/* ============================================================
   Du papier au panier (étude IBAT, scan de devis)
   Un faisceau lit le devis, ses lignes s'en détachent. Le visiteur
   refait la tâche du test : valider les trois lignes, une fois dans la
   page, une fois en modale. Son temps s'affiche, rien n'est envoyé.
   ============================================================ */
import {
  Group, Mesh, BoxGeometry, CylinderGeometry, SphereGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, AdditiveBlending, Vector3, Quaternion, Color
} from './three.min.js';
import { clamp, lerp, smooth, damp, slab, merge, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';

const T = FR ? {
  mine: [['Ciment 25 kg', '40 sacs', '312,00 €'], ['Parpaing creux 20', '120', '186,00 €'], ['Treillis soudé ST25', '10', '274,50 €']],
  other: [['Ciment prompt 5 kg', '6 sacs', '54,00 €'], ['Parpaing plein 15', '80', '148,00 €'], ['Treillis à enduire', '4', '92,40 €'], ['Sable 0/4', '2 t', '78,00 €'], ['Tube PVC 100', '24', '132,00 €']],
  title: 'Transformez votre devis en panier', page: ['Panier', 'Précisions', 'Validation'], list: 'Liste des articles', scan: 'Analyse de document', files: ['devis_1841.pdf', 'plan_R+2.pdf', 'facture_07.pdf'], tabs: ['Commander', 'Réceptionner', 'Suivre', 'Gérer'], quote: ['DEVIS', 'Fournisseur B', 'Désignation', 'Qté', 'Total HT', 'Total', '772,50 €'],
  read: 'Le devis est lu, ligne par ligne.', task: 'Validez les 3 lignes du devis.', left: n => n > 1 ? `Encore ${n} lignes du devis.` : 'Encore une ligne du devis.', not: "Celle-ci n'est pas sur le devis.", done: s => `Validé en ${s} s.`, other_: ['Essayez en modale.', 'Essayez dans la page.'], win: "La modale isole la tâche : c'est elle qui a été retenue.", lose: "Cette fois, la page a gagné. En test, c'est la modale.", check: n => `Valider ${n}`, s: ' s'
} : {
  mine: [['Cement 25 kg', '40 bags', '€312.00'], ['Hollow block 20', '120', '€186.00'], ['Welded mesh ST25', '10', '€274.50']],
  other: [['Fast cement 5 kg', '6 bags', '€54.00'], ['Solid block 15', '80', '€148.00'], ['Render mesh', '4', '€92.40'], ['Sand 0/4', '2 t', '€78.00'], ['PVC pipe 100', '24', '€132.00']],
  title: 'Turn your quote into a cart', page: ['Cart', 'Details', 'Approval'], list: 'Item list', scan: 'Document analysis', files: ['quote_1841.pdf', 'plan_L2.pdf', 'invoice_07.pdf'], tabs: ['Order', 'Receive', 'Track', 'Manage'], quote: ['QUOTE', 'Supplier B', 'Item', 'Qty', 'Net total', 'Total', '€772.50'],
  read: 'The quote is read, line by line.', task: 'Approve the 3 lines of the quote.', left: n => n > 1 ? `${n} quote lines to go.` : 'One quote line to go.', not: 'This one is not on the quote.', done: s => `Approved in ${s} s.`, other_: ['Now try the modal.', 'Now try it in the page.'], win: 'The modal isolates the task: it is the version we kept.', lose: 'The page won this time. In testing, the modal did.', check: n => `Approve ${n}`, s: ' s'
};
const RED = '#d3222a', INK = '#16181f', SW = 3.2, SH = 4.5, RW = 6.4, RH = 0.66, LINES = [0.42, 0.02, -0.38];
/* Places : large puis étroit. Page = au milieu des autres lignes, modale = seules */
const PLACE = {
  wide: { page: [15.6, 8.2, -0.1], x: 0.15, first: 1.5, gap: 0.7, sheet: [[-5.95, -0.75, 0.35, 0.74, 0.2], [-3.35, -0.25, 1.7, 1.04, 0.16]], rows: [[0, 1.5], [2.35, 1.6]], basket: [[5.75, -1.75, 1], [2.9, -2.3, 1.9]], modal: [12.6, 7, 0.15, -0.05] },
  tall: { page: [7.5, 12.4, -0.6], x: 0, first: 1.35, gap: 0.76, sheet: [[-1.75, 3.55, 0.35, 0.62, 0.16], [-1.35, 2.7, 1.2, 0.86, 0.12]], rows: [[0, 1.35], [0, -0.45]], basket: [[1.9, 2.75, 0.6], [2.05, 1.55, 1.7]], modal: [7, 9.4, 0, 0.75] }
};

/* --- Dessin des faces --- */
function face(w, h, draw, density = 130) {
  const c = document.createElement('canvas'); c.width = Math.round(w * density); c.height = Math.round(h * density); const g = c.getContext('2d'); g.scale(density, density);
  const F = (s, k = 500) => { g.font = `${k} ${s}px 'Space Grotesk', sans-serif`; }, R = (x, y, W, H, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, W, H, r); g.fill(); }, W = (t, x, y, s, f = INK, k = 500, a = 'left') => { F(s, k); g.fillStyle = f; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  draw({ g, F, R, W }); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
const upright = (w, h, r, d) => { const g = slab(w, h, r, d, 0.025, 6); g.rotateX(Math.PI / 2); return g; }; // face avant en z = 0, tournée vers la caméra
const card = (w, h, r, d, tex, side = '#eceef3') => { const g = new Group(), b = new Mesh(upright(w, h, r, d), new MeshStandardMaterial({ color: side, roughness: 0.55, envMapIntensity: 0.4 })), f = new Mesh(new PlaneGeometry(w - 0.06, h - 0.06), new MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6, envMapIntensity: 0.3 })); const z = b.geometry; z.computeBoundingBox(); z.translate(0, 0, -z.boundingBox.max.z); f.position.z = 0.004; b.castShadow = b.receiveShadow = f.receiveShadow = true; g.add(b, f); return g; };
const line = ([n, q, p], tint) => face(RW - 0.06, RH - 0.06, ({ W, R }) => { if (tint) R(0, 0, 0.09, RH, 0, tint); W(n, 0.92, 0.31, 0.25, INK, 600); W(q, 4.4, 0.31, 0.22, '#5b5f6c', 500, 'right'); W(p, 6.1, 0.31, 0.24, INK, 600, 'right'); });

function paper() {
  const tex = face(SW, SH, ({ g, R, W }) => {
    g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, SW, SH); W(T.quote[1], 0.24, 0.36, 0.23, INK, 700); W(T.quote[0], SW - 0.24, 0.36, 0.2, INK, 700, 'right'); for (let i = 0; i < 3; i++) R(0.24, 0.62 + i * 0.13, [1.1, 0.8, 0.95][i], 0.045, 0.02, '#b9b5aa'); R(SW - 1.24, 0.62, 1, 0.045, 0.02, '#b9b5aa'); R(SW - 0.94, 0.75, 0.7, 0.045, 0.02, '#b9b5aa');
    R(0.2, 1.32, SW - 0.4, 0.27, 0.02, '#3a3c44'); W(T.quote[2], 0.3, 1.46, 0.13, '#fff', 600); W(T.quote[3], 2.12, 1.46, 0.13, '#fff', 600, 'right'); W(T.quote[4], SW - 0.3, 1.46, 0.13, '#fff', 600, 'right');
    T.mine.forEach(([n, q, p], i) => { const y = SH / 2 - LINES[i]; W(n, 0.3, y, 0.165, INK, 600); W(q, 2.12, y, 0.14, INK, 500, 'right'); W(p, SW - 0.3, y, 0.15, INK, 600, 'right'); R(0.2, y + 0.2, SW - 0.4, 0.01, 0, '#cfcabd'); });
    W(T.quote[5], 1.7, 3.1, 0.17, INK, 700); W(T.quote[6], SW - 0.3, 3.1, 0.18, INK, 700, 'right'); for (let i = 0; i < 4; i++) R(0.24, 3.45 + i * 0.12, [2.5, 2.3, 2.6, 1.4][i], 0.04, 0.02, '#cfcabd'); g.strokeStyle = '#3551c8'; g.lineWidth = 0.028; g.beginPath(); g.moveTo(2, 4.2); g.bezierCurveTo(2.15, 3.8, 2.3, 4.4, 2.42, 4.05); g.bezierCurveTo(2.5, 3.85, 2.55, 4.35, 2.95, 4.05); g.stroke();
  }, 220);
  /* feuille légèrement cintrée, avec les plis d'un devis passé dans une poche */
  const geo = new PlaneGeometry(SW, SH, 60, 84), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), fold = 0.045 * (1 - Math.min(1, Math.abs(y - 0.72) / 0.35)) + 0.04 * (1 - Math.min(1, Math.abs(y + 0.85) / 0.35)), curl = 0.55 * smooth(0.9, 2.9, x * 0.55 - y * 0.75 - 0.35); p.setZ(i, 0.1 * (x / SW * 2) ** 2 - fold + curl + 0.012 * Math.sin(x * 5 + y * 3) * Math.sin(y * 4.2 - x)); } geo.computeVertexNormals();
  const m = new Mesh(geo, new MeshStandardMaterial({ map: tex, side: 2, roughness: 0.85, envMapIntensity: 0.35 })); m.castShadow = m.receiveShadow = true; return m;
}

/* La page du panier, telle qu'elle a été testée : dense */
function pageFace(w, h, tall) {
  return face(w, h, ({ g, R, W }) => {
    g.fillStyle = '#f7f8fa'; g.fillRect(0, 0, w, h); R(0, 0, w, 0.6, 0, '#ffffff'); R(0, 0.6, w, 0.02, 0, '#dfe1e7'); R(0.3, 0.16, 0.3, 0.3, 0.05, RED); W('i', 0.45, 0.32, 0.22, '#fff', 700, 'center'); W('BAT', 0.7, 0.32, 0.24, RED, 700);
    if (!tall) { T.tabs.forEach((t, i) => { W(t, 1.9 + i * 1.45, 0.32, 0.18, i ? '#5b5f6c' : RED, 600); }); for (let i = 0; i < 6; i++) { R(w - 3.6 + i * 0.56, 0.17, 0.26, 0.26, 0.06, '#e7b9bc'); if (i % 2) { g.fillStyle = RED; g.beginPath(); g.arc(w - 3.34 + i * 0.56, 0.18, 0.1, 0, 7); g.fill(); } } }
    const b = g.createLinearGradient(0, 0, w, 0); b.addColorStop(0, '#b9c3cf'); b.addColorStop(0.5, '#d9c08c'); b.addColorStop(1, '#8fa1b5'); g.fillStyle = b; g.fillRect(0, 0.62, w, tall ? 0.6 : 0.95);
    if (tall) { R(0.25, 5.02, w - 0.5, 0.02, 0, '#dfe1e7'); return; }
    T.page.forEach((t, i) => { const x = w / 2 - 2.7 + i * 2.7; g.fillStyle = i ? '#fff' : RED; g.beginPath(); g.arc(x, 0.98, 0.2, 0, 7); g.fill(); W(String(i + 1), x, 0.99, 0.2, i ? '#5b5f6c' : '#fff', 700, 'center'); W(t, x, 1.36, 0.16, INK, 600, 'center'); });
    W(T.list, 4.75, 1.92, 0.26, INK, 600); R(9.7, 1.78, 1.35, 0.28, 0.06, '#cfe3ff'); R(11.4, 1.75, 3.9, 4.1, 0.1, '#ffffff'); W(T.scan, 11.65, 2.06, 0.2, INK, 600); T.files.forEach((f, i) => { const y = 2.42 + i * 0.86; R(11.65, y, 3.4, 0.7, 0.08, '#f1f2f6'); R(11.78, y + 0.13, 0.36, 0.44, 0.04, RED); W(f, 12.3, y + 0.25, 0.17, INK, 500); R(12.3, y + 0.43, 2, 0.11, 0.05, '#59b04a'); }); R(11.65, 5.15, 1.6, 0.42, 0.08, '#fdeee0'); R(13.4, 5.15, 1.6, 0.42, 0.08, RED);
    R(0.3, 1.8, 3.8, 0.42, 0.08, '#fff'); R(0.3, 7.35, 2.2, 0.45, 0.08, '#fff'); R(5, 7.72, 5.6, 0.28, 0.06, '#fdeee0');
  }, tall ? 110 : 120);
}

function basket() {
  const v = new Vector3(), up = new Vector3(0, 1, 0), q = new Quaternion(), bar = (a, b, r) => { v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = v.length(), g = new CylinderGeometry(r, r, l, 8); g.applyQuaternion(q.setFromUnitVectors(up, v.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
  const ring = (y, w, d, r) => { const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25; pts.push([c * k * w / 2, y, s * k * d / 2]); } return pts.map((p, i) => bar(p, pts[(i + 1) % 28], r)); };
  const wires = [], at = (y, i, n) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** -0.25, t = (y + 0.7) / 1.4; return [c * k * lerp(1, 1.3, t), y, s * k * lerp(0.62, 0.82, t)]; };
  for (let i = 0; i < 28; i++) wires.push(bar(at(-0.7, i, 28), at(0.7, i, 28), 0.017)); for (const y of [-0.7, -0.36, 0, 0.36]) { const t = (y + 0.7) / 1.4; wires.push(...ring(y, lerp(2, 2.6, t), lerp(1.24, 1.64, t), 0.02)); } for (let i = -3; i <= 3; i++) wires.push(bar([i * 0.28, -0.7, -0.6], [i * 0.28, -0.7, 0.6], 0.017));
  const red = [...ring(0.7, 2.62, 1.66, 0.055)]; for (const z of [-0.3, 0.3]) { let p = [-1.28, 0.7, z * 2]; for (let i = 1; i <= 14; i++) { const a = Math.PI * (1 - i / 14), n = [Math.cos(a) * 1.28, 0.7 + Math.sin(a) * 0.85, z * 2 * (1 - Math.sin(a) * 0.9)]; red.push(bar(p, n, 0.045)); p = n; } }
  const g = new Group(), a = new Mesh(merge(wires), new MeshStandardMaterial({ color: '#aab0bf', roughness: 0.25, metalness: 0.9 })), b = new Mesh(merge(red), new MeshStandardMaterial({ color: RED, roughness: 0.4 })); a.castShadow = b.castShadow = true; g.add(a, b); return g;
}

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), score = [...root.querySelectorAll('[data-pl-time]')], hits = $('[data-pl-hits]'), tell = t => { if (say.textContent !== t) say.textContent = t; };
  const S = createStage(root, {
    fov: 24, ambient: 0x17181d, exposure: 0.95, sky: ['#f2f4ff', '#3a3a42', 0.85], key: { power: 2.45, from: [-3.2, 6.5, 13], half: 9.5 },
    panels: [{ pos: [0, 8, 6], size: [12, 3], color: '#ffffff', power: 3 }, { pos: [-9, 2, 5], size: [3, 6], color: '#ffffff', power: 3 }, { pos: [9, 0, 3], size: [3, 6], color: '#ffd9d2', power: 1.6 }]
  }), { scene, camera } = S;
  let mode = 0, m = 0, L = PLACE.wide;

  /* --- La page et ses lignes déjà présentes --- */
  const pages = {}, backs = new Group(); scene.add(backs);
  const page = n => pages[n] ||= (() => { const [w, h, y] = PLACE[n].page, g = card(w, h, 0.25, 0.22, pageFace(w - 0.06, h - 0.06, n === 'tall'), '#dfe2ea'); g.position.y = y; backs.add(g); return g; })();
  const pill = () => { const g = new Group(), t = new Mesh(upright(0.5, 0.29, 0.145, 0.07), new MeshStandardMaterial({ color: '#c5c8d2', roughness: 0.5 })), k = new CylinderGeometry(0.115, 0.115, 0.07, 26); k.rotateX(Math.PI / 2); const n = new Mesh(k, new MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })); n.position.set(-0.1, 0, 0.05); n.castShadow = true; g.add(t, n); g.position.set(-RW / 2 + 0.46, 0, 0.03); g.userData = { t, n }; return g; };
  const row = (d, own, i) => { const g = card(RW, RH, 0.1, 0.1, line(d)); const s = pill(); g.add(s); scene.add(g); return { g, s, own, i, name: d[0], st: 'off', t: 0, on: 0, lift: 0, shake: 0 }; };
  const mine = T.mine.map((d, i) => row(d, true, i)), others = T.other.map((d, i) => row(d, false, i)), all = [...mine, ...others]; others.forEach(o => { backs.add(o.g); o.on = 1; });
  const SLOT = { mine: [1, 4, 6], other: [0, 2, 3, 5, 7] }; // les lignes du devis se perdent entre des lignes voisines
  const veil = new Mesh(new PlaneGeometry(90, 60), new MeshBasicMaterial({ color: '#08080b', transparent: true, opacity: 0, depthWrite: false })); scene.add(veil);

  /* --- La modale --- */
  const modals = {}, modal = n => modals[n] ||= (() => { const [w, h] = PLACE[n].modal, g = card(w, h, 0.28, 0.16, face(w - 0.06, h - 0.06, ({ g: c, W, R }) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); W(T.title, 0.45, 0.52, n === 'tall' ? 0.32 : 0.34, INK, 600); c.strokeStyle = '#8a8e9b'; c.lineWidth = 0.035; c.beginPath(); c.arc(w - 0.58, 0.5, 0.19, 0, 7); c.moveTo(w - 0.65, 0.43); c.lineTo(w - 0.51, 0.57); c.moveTo(w - 0.51, 0.43); c.lineTo(w - 0.65, 0.57); c.stroke(); }, 110), '#eceef3'); scene.add(g); return g; })();

  /* --- Devis, faisceau, panier --- */
  const sheet = paper(), bin = basket(); scene.add(sheet, bin);
  const glow = face(1, 1, ({ g }) => { const l = g.createLinearGradient(0, 0, 0, 1); l.addColorStop(0, '#000'); l.addColorStop(0.46, '#5a0a0e'); l.addColorStop(0.5, '#ff6a60'); l.addColorStop(0.54, '#5a0a0e'); l.addColorStop(1, '#000'); g.fillStyle = l; g.fillRect(0, 0, 1, 1); }, 128), beam = new Group(), light = new Mesh(new PlaneGeometry(SW * 1.06, 0.95), new MeshBasicMaterial({ map: glow, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })), rod = new Mesh(new BoxGeometry(SW * 1.14, 0.05, 0.05), new MeshBasicMaterial({ color: '#ff5148', toneMapped: false })); beam.add(light, rod); light.position.z = 0.02; sheet.add(beam); beam.position.z = 0.34;

  /* --- Zones cliquables : de vrais boutons, posés sur les lignes --- */
  for (const r of all) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pl__hit'; b.setAttribute('aria-label', T.check(r.name)); b.addEventListener('click', () => press(r)); b.addEventListener('pointerenter', () => { r.over = true; }); b.addEventListener('pointerleave', () => { r.over = false; }); hits.append(b); r.b = b; }

  /* --- Déroulé --- */
  let phase = 'scan', t = 0, clock = 0, left = 3; const times = [0, 0];
  const show = () => { score[0].parentNode.classList.toggle('has-time', times.some(Boolean)); score.forEach((o, i) => { o.textContent = times[i] ? times[i].toFixed(1).replace('.', FR ? ',' : '.') + T.s : '–'; }); };
  function start() { phase = 'scan'; t = -0.55; clock = 0; left = 3; mine.forEach(r => { r.st = 'off'; r.t = 0; r.on = 0; }); others.forEach(r => { r.shake = 0; }); tell(T.read); }
  function press(r) {
    if (phase !== 'task') return; if (!r.own) { r.shake = 1; tell(T.not); return; } if (r.st !== 'rest') return;
    r.st = 'drop'; r.t = calm ? 9 : 0; r.n = 3 - left; left--; if (left) return tell(T.left(left));
    phase = 'done'; times[mode] = Math.max(0.1, clock); show(); const s = times[mode].toFixed(1).replace('.', FR ? ',' : '.');
    tell(times[0] && times[1] ? (times[1] < times[0] ? T.win : T.lose) : `${T.done(s)} ${T.other_[mode]}`);
  }
  const green = new Color('#3f9b46'), grey = new Color('#c5c8d2'), a = new Vector3(), b = new Vector3(), c = new Vector3(), qa = new Quaternion(), qb = new Quaternion(), flat = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.7), mix = (u, v, k) => u.map((x, i) => lerp(x, v[i], k)), put = o => o.g.scale;
  function live(dt) {
    t += dt; m = calm ? mode : damp(m, mode, 5.5, dt); if (Math.abs(m - mode) < 0.002) m = mode; const e = m, P = L.page, SC = 1.75;
    backs.position.z = -7.5 * e; backs.position.y = 0.5 * e; veil.position.z = backs.position.z + 1; veil.material.opacity = 0.74 * e; veil.visible = e > 0.01; const M = modal(L === PLACE.wide ? 'wide' : 'tall'); M.position.set(L.modal[2], L.modal[3] - (1 - e) * 11, 0.9); M.visible = e > 0.01;
    const [sx, sy, sz, ss, sr] = mix(...L.sheet, e); sheet.position.set(sx, sy, sz + 0.2); sheet.scale.setScalar(ss); sheet.rotation.set(-0.04, sr, 0); sheet.updateMatrixWorld();
    const [bx, by, bz] = mix(...L.basket, e); bin.position.set(bx, by, bz + 0.6); bin.rotation.set(0.2, -0.42, 0);
    /* le faisceau descend, chaque ligne se détache à son passage */
    const u = clamp(t / SC); beam.visible = phase === 'scan' && t > 0 && t < SC; beam.position.y = lerp(SH / 2 - 0.1, -SH / 2 + 0.5, u);
    if (phase === 'scan') { mine.forEach((r, i) => { if (r.st === 'off' && t > 0 && beam.position.y < LINES[i]) { r.st = 'fly'; r.t = 0; } }); if (mine.every(r => r.st === 'rest')) { phase = 'task'; clock = 0; tell(T.task); } }
    if (phase === 'task') clock += dt;
    const X = lerp(L.x + L.rows[0][0], L.rows[1][0], e);
    for (const r of mine) {
      r.t += dt; const page0 = L.first - SLOT.mine[r.i] * L.gap, y = lerp(page0, L.rows[1][1] - r.i * 0.88, e), z = lerp(0.14, 1.12, e); r.g.visible = r.st !== 'off'; if (!r.g.visible) continue;
      r.lift = damp(r.lift, r.over && phase === 'task' ? 1 : 0, 12, dt); b.set(X, y, z + r.lift * 0.14); let s = 1; qb.identity();
      if (r.st === 'fly') { const k = smooth(0, 0.95, r.t); a.set(0, LINES[r.i], 0.1).applyMatrix4(sheet.matrixWorld); c.lerpVectors(a, b, k); c.z += Math.sin(k * Math.PI) * 1.9; s = lerp(ss * (SW - 0.4) / RW, 1, k); qa.copy(sheet.quaternion); r.g.quaternion.slerpQuaternions(qa, qb, k); if (k >= 1) r.st = 'rest'; r.g.position.copy(c); }
      else if (r.st === 'rest') { r.g.position.copy(b); r.g.quaternion.copy(qb); }
      else { const k = smooth(0.28, 1.1, r.t), h = smooth(0.95, 1.25, r.t); a.set(bx + 0.02, by - 0.5 + r.n * 0.3, bz + 0.72 - r.n * 0.05); c.lerpVectors(b, a, k); c.y += Math.sin(k * Math.PI) * 1.7 + Math.sin(h * Math.PI) * 0.12; c.z += Math.sin(k * Math.PI) * 1.2; s = lerp(1, 0.31, k); qa.copy(bin.quaternion).multiply(flat); r.g.quaternion.slerpQuaternions(qb, qa, k); r.g.position.copy(c); }
      r.g.scale.setScalar(s); r.on = damp(r.on, r.st === 'drop' ? 1 : 0, 16, dt);
    }
    for (const r of others) { r.shake = Math.max(0, r.shake - dt * 2); r.lift = damp(r.lift, r.over && phase === 'task' ? 1 : 0, 12, dt); r.g.position.set(L.x + L.rows[0][0] + Math.sin(r.shake * 22) * 0.12 * r.shake, L.first - SLOT.other[r.i] * L.gap, 0.14 + r.lift * 0.14); }
    for (const r of all) { const { t: T0, n } = r.s.userData; T0.material.color.lerpColors(grey, green, r.on); n.position.x = lerp(-0.1, 0.1, r.on); }
  }
  /* boutons : même place que les lignes, à l'écran */
  function place() { for (const r of all) { const ok = phase === 'task' && (r.own ? r.st === 'rest' : mode === 0 && m < 0.05); r.b.hidden = !ok; if (!ok) continue; r.g.getWorldPosition(a); const [x0, y0] = S.project(a.x - RW / 2, a.y + RH / 2, a.z), [x1, y1] = S.project(a.x + RW / 2, a.y - RH / 2, a.z), h = Math.max(y1 - y0, 30); Object.assign(r.b.style, { width: `${x1 - x0}px`, height: `${h}px`, transform: `translate(${x0}px, ${(y0 + y1 - h) / 2}px)` }); } }

  const drag = drift(root), cam = { x: 0, y: 0 };
  function aim(dt) { cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); const n = S.narrow, dist = Math.max((n ? 7.9 : 17.6) / camera.aspect, n ? 12.8 : 9.1) / 2 / Math.tan(12 * Math.PI / 180), az = (n ? 0.1 : 0.24) + cam.x * 0.12, el = 0.09 - cam.y * 0.06, y = n ? -0.25 : 0; camera.position.set(Math.sin(az) * dist, y + el * dist, Math.cos(az) * dist); camera.lookAt(0, y, 0); }
  S.sizes.push(() => { const n = S.narrow ? 'tall' : 'wide'; L = PLACE[n]; page(n); modal(n); for (const k in pages) pages[k].visible = k === n; for (const k in modals) modals[k].visible = false; });
  function frame(dt) { live(dt); aim(dt); camera.updateMatrixWorld(); place(); S.draw(); }

  root.querySelectorAll('[data-pl-mode]').forEach(i => i.addEventListener('change', () => { mode = +i.value; start(); if (calm) skip(); }));
  $('[data-pl-again]').addEventListener('click', () => { start(); if (calm) skip(); });
  function skip() { for (let i = 0; i < 80; i++) live(0.05); frame(0); }
  show(); start();
  if (still) { S.resize(); root.classList.add('is-ready'); return { go(n, sec, picks = [], after = 0) { mode = m = n; times[0] = times[1] = 0; start(); for (let i = 0; i < sec; i += 0.02) live(0.02); picks.forEach(k => { press(mine[k]); for (let i = 0; i < 0.5; i += 0.02) live(0.02); }); for (let i = 0; i < after; i += 0.02) live(0.02); frame(0.02); return [phase, say.textContent, [...hits.children].filter(x => !x.hidden).length, S.renderer.info.render.calls]; }, half(k) { m = k; mode = 1; const d = mode; mode = k; live(0); mode = d; m = k; aim(1); S.draw(); } }; }
  if (calm) { S.resize(); skip(); }
  S.run(frame);
}
