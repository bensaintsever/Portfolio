/* ============================================================
   Le scan de devis (étude IBAT, scan de devis)
   Un faisceau descend sur la feuille, chaque ligne s'en détache et
   vient se ranger, déjà saisie. Se rejoue d'un clic.
   ============================================================ */
import { Group, Mesh, PlaneGeometry, CylinderGeometry, BoxGeometry, MeshStandardMaterial, Vector3, Quaternion } from './three.min.js';
import { clamp, lerp, smooth, damp, slab, merge, fontsReady } from './kit.js';
import { createStage, drift, calm, FR } from './plateau.js';
import { paper, beam, face, SH, SW, LINES } from './papier.js';

const T = FR ? {
  sheet: { words: ['DEVIS', 'Désignation', 'Qté', 'Total HT', 'Total'], supplier: 'Fournisseur B', total: '772,50 €', lines: [['Ciment 25 kg', '40 sacs', '312,00 €'], ['Parpaing creux 20', '120', '186,00 €'], ['Treillis soudé ST25', '10', '274,50 €']] },
  read: 'Le devis est lu, ligne par ligne.', done: 'Trois lignes lues, rien à ressaisir.', again: 'Rescanner'
} : {
  sheet: { words: ['QUOTE', 'Item', 'Qty', 'Net total', 'Total'], supplier: 'Supplier B', total: '€772.50', lines: [['Cement 25 kg', '40 bags', '€312.00'], ['Hollow block 20', '120', '€186.00'], ['Welded mesh ST25', '10', '€274.50']] },
  read: 'The quote is read, line by line.', done: 'Three lines read, nothing to retype.', again: 'Scan again'
};
const RW = 5.9, RH = 0.92, IN = 0.9, SWEEP = 2.4, FLY = 1.15;

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const $ = s => root.querySelector(s), say = $('[data-pl-say]'), btn = $('[data-pl-again]'), tell = t => { if (say.textContent !== t) say.textContent = t; };
  const S = createStage(root, {
    fov: 24, ambient: 0x17181d, exposure: 0.95, sky: ['#f2f4ff', '#3a3a42', 0.85], key: { power: 2.5, from: [-3.6, 7, 11], half: 8 },
    panels: [{ pos: [0, 8, 6], size: [12, 3], color: '#ffffff', power: 3 }, { pos: [-9, 2, 5], size: [3, 6], color: '#ffffff', power: 3 }, { pos: [9, 0, 3], size: [3, 6], color: '#ff8a7a', power: 2.2 }]
  }), { scene, camera } = S;
  const wall = new Mesh(new PlaneGeometry(60, 40), new MeshStandardMaterial({ color: '#15161c', roughness: 0.9, envMapIntensity: 0.2 })); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall);
  const sheet = paper(T.sheet), ray = beam(); sheet.add(ray); scene.add(sheet);

  /* une ligne lue : une fiche nette, et sa coche qui s'enfonce à l'arrivée */
  const cardG = slab(RW, RH, 0.14, 0.1, 0.025, 6); cardG.rotateX(Math.PI / 2); cardG.translate(0, 0, -0.12);
  const disc = new CylinderGeometry(0.2, 0.2, 0.07, 30); disc.rotateX(Math.PI / 2); const tickA = new BoxGeometry(0.045, 0.13, 0.03), tickB = new BoxGeometry(0.045, 0.23, 0.03); tickA.rotateZ(0.78); tickA.translate(-0.065, -0.03, 0.05); tickB.rotateZ(-0.62); tickB.translate(0.045, 0.01, 0.05); const tickG = merge([tickA, tickB]);
  const rows = T.sheet.lines.map(([n, q, p], i) => {
    const g = new Group(), body = new Mesh(cardG, new MeshStandardMaterial({ color: '#f1f2f6', roughness: 0.55, envMapIntensity: 0.4 })), ok = new Group(), print = new Mesh(new PlaneGeometry(RW - 0.08, RH - 0.08), new MeshStandardMaterial({ transparent: true, roughness: 0.6, envMapIntensity: 0.3, map: face(RW - 0.08, RH - 0.08, ({ W }) => { W(n, 0.92, 0.43, 0.3, '#16181f', 600); W(q, 4.2, 0.43, 0.25, '#5b5f6c', 500, 'right'); W(p, 5.58, 0.43, 0.28, '#16181f', 600, 'right'); }) }));
    ok.add(new Mesh(disc, new MeshStandardMaterial({ color: '#3f9b46', roughness: 0.4 })), new Mesh(tickG, new MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }))); ok.position.set(-RW / 2 + 0.5, 0, 0.05); print.position.z = 0.004; body.castShadow = body.receiveShadow = print.receiveShadow = true; g.add(body, print, ok); g.visible = false; scene.add(g); return { g, ok, i, t: -1 };
  });

  let t = 0, told = false; const a = new Vector3(), b = new Vector3(), tilt = new Quaternion(), drag = drift(root), cam = { x: 0, y: 0 };
  function start() { t = 0; told = false; rows.forEach(r => { r.t = -1; r.g.visible = false; }); tell(T.read); }
  function live(dt) {
    t += dt; const n = S.narrow, k = smooth(0, IN, t), u = clamp((t - IN) / SWEEP), size = n ? 0.92 : 1.42;
    sheet.position.set(lerp(n ? -5 : -9, n ? 0 : -3.75, k), n ? 1.95 : 0.05, 0.5); sheet.scale.setScalar(size); sheet.rotation.set(-0.05, n ? 0.06 : 0.2, (1 - k) * 0.35 + (n ? 0 : 0.02)); sheet.updateMatrixWorld(); ray.visible = u > 0 && u < 1; ray.position.y = lerp(SH / 2 - 0.1, -SH / 2 + 0.5, u);
    for (const r of rows) {
      if (r.t < 0 && u > 0 && ray.position.y < LINES[r.i]) { r.t = 0; r.g.visible = true; } if (r.t < 0) continue; r.t += dt;
      const e = smooth(0, FLY, r.t), s = n ? 0.74 : 1; a.set(0, LINES[r.i], 0.12).applyMatrix4(sheet.matrixWorld); b.set(n ? 0 : 2.95, n ? -1.08 - r.i * 0.82 : 1.35 - r.i * 1.3, 0.3); r.g.position.lerpVectors(a, b, e); r.g.position.z += Math.sin(e * Math.PI) * 2; r.g.scale.setScalar(lerp(size * (SW - 0.4) / RW, s, e)); r.g.quaternion.slerpQuaternions(sheet.quaternion, tilt.identity(), e);
      const c = smooth(FLY - 0.12, FLY + 0.2, r.t); r.ok.scale.setScalar(Math.max(0.01, c + Math.sin(c * Math.PI) * 0.35));
    }
    if (!told && rows[2].t > FLY + 0.2) { told = true; tell(T.done); }
  }
  function frame(dt) {
    live(dt); cam.x = damp(cam.x, drag.x, 3, dt); cam.y = damp(cam.y, drag.y, 3, dt); const n = S.narrow, dist = Math.max((n ? 5 : 14) / camera.aspect, n ? 9.6 : 7.2) / 2 / Math.tan(12 * Math.PI / 180), az = (n ? 0.05 : 0.1) + cam.x * 0.1, y = n ? -0.35 : -0.1; camera.position.set(Math.sin(az) * dist, y + (0.05 - cam.y * 0.06) * dist, Math.cos(az) * dist); camera.lookAt(0, y, 0); S.draw();
  }
  btn.textContent = T.again; btn.addEventListener('click', () => { start(); if (calm) { live(9); live(0.1); frame(0); } }); start();
  if (still) { S.resize(); root.classList.add('is-ready'); return { go(sec) { start(); for (let i = 0; i < sec; i += 0.02) live(0.02); frame(0.02); return say.textContent; } }; }
  if (calm) for (let i = 0; i < 9; i += 0.05) live(0.05);
  S.run(frame);
}
