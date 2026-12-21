/* ============================================================
   L'athlète du sled push
   Une figurine stylisée, sans traits de visage : boucles brunes,
   lunettes rondes, t-shirt vert et short orange. Le corps est posé
   par cinématique inverse : on place mains et pieds, coudes et
   genoux suivent. Repère local : regarde vers +x, sol en y = 0.
   ============================================================ */
import {
  Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, CylinderGeometry, LatheGeometry, DoubleSide, Vector2, Vector3, Quaternion
} from './three.min.js';
import { clamp, lerp, smooth, slab, merge } from './kit.js';

const THIGH = 0.43, SHIN = 0.42, UPPER = 0.3, FORE = 0.27, SPINE = 0.5;
const UP = new Vector3(0, 1, 0);

/* Segment effilé à bouts ronds, de l'articulation (y = 0) vers le haut */
function limb(len, r0, r1, bulge = 0) {
  const p = [];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; p.push(new Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
  for (let i = 1; i < 6; i++) { const t = i / 6; p.push(new Vector2(lerp(r0, r1, t) + Math.sin(t * Math.PI) * bulge, t * len)); }
  for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 12; p.push(new Vector2(Math.max(0, Math.cos(a) * r1), len + Math.sin(a) * r1)); }
  return new LatheGeometry(p, 20);
}
/* Manche ou jambe de short : tube évasé, ourlet épais */
function sleeve(len, r0, r1) {
  return new LatheGeometry([[0, -r0 * 0.9], [r0 * 0.75, -r0 * 0.6], [r0, 0], [r1, len], [r1 - 0.008, len + 0.006], [r1 - 0.022, len - 0.01]].map(([x, y]) => new Vector2(x, y)), 22);
}
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function createAthlete() {
  const root = new Group();
  const mat = (color, roughness, extra) => new MeshStandardMaterial({ color, roughness, envMapIntensity: 0.55, ...extra });
  const skin = mat('#d99f7e', 0.62), shirt = mat('#2f9e69', 0.85, { side: DoubleSide }), short = mat('#f07d1e', 0.8, { side: DoubleSide }), hair = mat('#2a1c15', 0.7),
    dark = mat('#14161d', 0.5), sole = mat('#e9e9e6', 0.7), frame = mat('#1a120e', 0.25);
  const add = (parent, geo, material) => { const m = new Mesh(geo, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const part = () => { const g = new Group(); root.add(g); return g; };

  /* tronc */
  const torso = part(), pelvis = part();
  const lathe = pts => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 32);
  const tee = lathe([[0.176, -0.055], [0.184, -0.058], [0.186, -0.045], [0.174, 0.08], [0.172, 0.22], [0.2, 0.36], [0.196, 0.43], [0.15, 0.485], [0.075, 0.515], [0.062, 0.505]]);
  tee.scale(0.72, 1, 1); add(torso, tee, shirt);
  const hips = lathe([[0.001, -0.1], [0.11, -0.1], [0.16, -0.04], [0.164, 0.05], [0.001, 0.06]]); hips.scale(0.7, 1, 1); add(pelvis, hips, short);
  const neck = limb(0.1, 0.052, 0.05); neck.translate(0, 0.47, 0); add(torso, neck, skin);

  /* tête */
  const head = part();
  const skull = new SphereGeometry(0.128, 32, 24); skull.scale(0.94, 1.12, 0.86); skull.translate(0, 0.13, 0);
  const sp = skull.attributes.position; // un seul volume, affiné vers le menton
  for (let i = 0; i < sp.count; i++) { const k = clamp((0.13 - sp.getY(i)) / 0.143); sp.setX(i, sp.getX(i) * (1 - 0.12 * k) + 0.022 * k); sp.setZ(i, sp.getZ(i) * (1 - 0.24 * k * k)); }
  skull.computeVertexNormals();
  const nose = new SphereGeometry(0.02, 12, 10); nose.scale(1.1, 1.3, 0.8); nose.translate(0.127, 0.105, 0);
  const ears = [-1, 1].map(z => { const e = new SphereGeometry(0.028, 12, 10); e.scale(0.75, 1.15, 0.5); e.translate(-0.008, 0.115, z * 0.111); return e; });
  add(head, merge([skull, nose, ...ears]), skin);

  const rnd = random(11), curls = [];
  const base = new SphereGeometry(0.128, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.47); base.scale(1.0, 1.14, 0.93); base.rotateZ(0.42); base.translate(-0.012, 0.138, 0); curls.push(base);
  for (let i = 0; i < 260; i++) { // boucles réparties sur le crâne, sauf visage, nuque et oreilles
    const y = 1 - (i + 0.5) / 260 * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x > 0.22 && y < 0.62 + 0.1 * Math.abs(z)) continue;
    if (x > -0.2 && y < 0.18) continue;
    if (y < -0.28) continue;
    const s = 0.021 + rnd() * 0.014, k = 1.05 + rnd() * 0.1, c = new SphereGeometry(s, 8, 6);
    c.scale(1, 0.85, 1); c.rotateX(rnd() * 3); c.translate(x * 0.122 * k - 0.004, 0.137 + y * 0.143 * k, z * 0.114 * k); curls.push(c);
  }
  add(head, merge(curls), hair);

  const specs = [];
  for (const z of [-1, 1]) {
    const rim = new TorusGeometry(0.034, 0.0062, 10, 28); rim.rotateY(Math.PI / 2); rim.rotateY(-z * 0.16); rim.translate(0.121, 0.132, z * 0.044); specs.push(rim);
    const temple = new CylinderGeometry(0.0045, 0.0045, 0.125, 8); temple.rotateZ(Math.PI / 2); temple.rotateY(z * 0.24); temple.translate(0.053, 0.139, z * 0.095); specs.push(temple);
  }
  const bridge = new CylinderGeometry(0.005, 0.005, 0.026, 8); bridge.rotateX(Math.PI / 2); bridge.translate(0.127, 0.139, 0); specs.push(bridge);
  add(head, merge(specs), frame);

  const smile = new TorusGeometry(0.034, 0.0055, 8, 20, Math.PI * 0.8); smile.rotateZ(Math.PI * 1.1); smile.rotateY(Math.PI / 2); smile.rotateZ(-0.22); smile.translate(0.11, 0.083, 0);
  const grin = add(head, smile, mat('#7d3a2c', 0.6));

  /* membres */
  const arms = [-1, 1].map(side => {
    const upper = part(), fore = part();
    add(upper, limb(UPPER, 0.052, 0.04, 0.006), skin); add(upper, sleeve(0.17, 0.068, 0.07), shirt);
    add(fore, limb(FORE, 0.041, 0.028, 0.006), skin);
    const palm = new SphereGeometry(0.045, 16, 12); palm.scale(0.95, 1.1, 0.8); palm.translate(0, FORE + 0.02, 0);
    const thumb = new SphereGeometry(0.018, 10, 8); thumb.scale(1, 1.7, 1); thumb.translate(0.03, FORE + 0.012, -side * 0.02);
    add(fore, merge([palm, thumb]), skin);
    if (side === -1) { const w = new CylinderGeometry(0.036, 0.036, 0.03, 20); w.translate(0, FORE - 0.035, 0); add(fore, w, dark); }
    return { side, upper, fore };
  });
  const legs = [-1, 1].map(side => {
    const thigh = part(), shin = part(), foot = part();
    add(thigh, limb(THIGH, 0.082, 0.056, 0.008), skin); add(thigh, sleeve(0.27, 0.102, 0.112), short);
    add(shin, limb(SHIN, 0.055, 0.036, 0.012), skin);
    const sock = new CylinderGeometry(0.042, 0.044, 0.09, 18); sock.translate(0, SHIN - 0.035, 0); add(shin, sock, dark);
    const shoe = slab(0.27, 0.096, 0.046, 0.075, 0.03, 10); shoe.translate(0.062, -0.062, 0);
    const heel = new SphereGeometry(0.05, 16, 12); heel.scale(1.15, 0.95, 0.9); heel.translate(-0.012, -0.004, 0);
    add(foot, merge([shoe, heel]), dark);
    const under = slab(0.285, 0.104, 0.05, 0.026, 0.008, 10); under.translate(0.062, -0.085, 0); add(foot, under, sole);
    return { side, thigh, shin, foot };
  });

  /* --- Pose --- */
  const q = new Quaternion(), dir = new Vector3(), mid = new Vector3(), pole = new Vector3();
  const aim = (g, a, b) => { g.position.copy(a); g.quaternion.copy(q.setFromUnitVectors(UP, dir.subVectors(b, a).normalize())); };
  function reach(first, second, a, b, l1, l2, px, py, pz) { // deux segments, une articulation orientée vers « pole »
    dir.subVectors(b, a); const d = clamp(dir.length(), 0.05, (l1 + l2) * 0.998); dir.normalize(); b.copy(a).addScaledVector(dir, d);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    pole.set(px, py, pz); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    mid.copy(a).addScaledVector(dir, x).addScaledVector(pole, h);
    aim(first, a, mid); aim(second, mid, b);
  }
  const hip = new Vector3(), chest = new Vector3(), axis = new Vector3(), a = new Vector3(), b = new Vector3(), STEP = 0.72, FRONT = 0.2;

  /* effort 0..1 : au repos / en poussée. walked : distance parcourue.
     joy 0..1 : poussée -> victoire. hop : hauteur de saut. grip : poignée du traîneau, en repère local. */
  root.pose = ({ effort, walked, time, joy = 0, hop = 0, grip }) => {
    const phase = walked / (STEP * 2), bob = Math.abs(Math.sin(phase * Math.PI * 2)) * 0.022 * effort, breath = Math.sin(time * 2.2) * 0.006;
    hip.set(lerp(lerp(-0.02, -0.1, effort), 0, joy), lerp(lerp(0.83, 0.735, effort) + bob, 0.885, joy) + hop + breath * 0.5, 0);
    const lean = lerp(lerp(0.5, 0.92, effort) + Math.sin(phase * Math.PI * 4) * 0.02 * effort, -0.07, joy) + breath;
    const roll = Math.sin(phase * Math.PI * 2) * 0.05 * effort * (1 - joy);
    axis.set(Math.sin(lean), Math.cos(lean), roll).normalize(); chest.copy(hip).addScaledVector(axis, SPINE);
    pelvis.position.copy(hip); pelvis.rotation.set(0, 0, -lean * 0.55); aim(torso, hip, chest); // le t-shirt suit la colonne
    head.position.copy(chest).addScaledVector(axis, 0.055); head.rotation.set(roll, 0, -lean * lerp(0.42, 1, joy) + joy * 0.1);

    grin.scale.setScalar(Math.max(0.001, joy)); grin.visible = joy > 0.3;

    for (const { side, upper, fore } of arms) {
      a.copy(hip).addScaledVector(axis, SPINE - 0.085); a.z += side * 0.185;
      const wave = Math.sin(time * 7 + side) * 0.025 * joy;
      b.set(grip.x, grip.y, side * grip.z);
      const vx = 0.06 + wave, vy = chest.y + 0.42, vz = side * (0.4 + wave);
      const lift = Math.sin(joy * Math.PI) * 0.12; // la main contourne le montant en se levant
      b.set(lerp(b.x, vx, joy) - lift, lerp(b.y, vy, joy), lerp(b.z, vz, joy) + side * lift);
      reach(upper, fore, a, b, UPPER, FORE, lerp(-0.2, -0.5, joy), lerp(-0.7, -0.1, joy), side * lerp(0.75, 0.9, joy));
    }
    legs.forEach(({ side, thigh, shin, foot }, i) => {
      let f = (phase + i * 0.5) % 1; if (f < 0) f += 1;
      let x, y = 0, pitch;
      if (f < 0.5) { const t = f * 2; x = FRONT - t * STEP; pitch = smooth(0.35, 1, t) * 0.85; } // appui : le pied reste fixe au sol
      else { const t = (f - 0.5) * 2, s = t * t * (3 - 2 * t); x = FRONT - STEP + s * STEP; y = Math.sin(t * Math.PI) * 0.15; pitch = lerp(0.85, -0.1, s) * (1 - smooth(0.85, 1, t)); }
      const restX = i ? 0.16 : -0.24, restP = i ? 0 : 0.35;
      x = lerp(lerp(restX, x, effort), side * 0.02, joy); y = lerp(y * effort, 0, joy) + hop; pitch = lerp(lerp(restP, pitch, effort), clamp(hop * 3, 0, 0.7), joy);
      a.copy(hip); a.y -= 0.03; a.z += side * 0.092;
      b.set(x, 0.1 + y + Math.sin(Math.max(0, pitch)) * 0.1, side * lerp(0.105, 0.13, joy));
      reach(thigh, shin, a, b, THIGH, SHIN, 1, 0.25, side * 0.12);
      foot.position.copy(b); foot.rotation.set(0, 0, -pitch);
    });
  };
  return root;
}
