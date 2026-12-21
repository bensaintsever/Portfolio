/* ============================================================
   L'athlète du sled push
   Une figurine stylisée, sans traits de visage : boucles brunes,
   lunettes rondes, t-shirt vert et short orange. Le corps est posé
   par cinématique inverse : on place mains et pieds, coudes et
   genoux suivent. Prise de sled push : épaules calées contre les
   montants, bras pliés, avant-bras le long des tubes. Repère local : regarde vers +x, sol en y = 0.
   ============================================================ */
import {
  Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, CylinderGeometry, LatheGeometry, DoubleSide, Float32BufferAttribute, Vector2, Vector3
} from './three.min.js';
import { clamp, lerp, smooth, slab, merge } from './kit.js';

const THIGH = 0.43, SHIN = 0.42, UPPER = 0.3, FORE = 0.27, SPINE = 0.5;

/* Segment effilé à bouts ronds, de l'articulation (y = 0) vers le haut */
function limb(len, r0, r1, bulge = 0) {
  const p = [];
  for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; p.push(new Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
  for (let i = 1; i < 6; i++) { const t = i / 6; p.push(new Vector2(lerp(r0, r1, t) + Math.sin(t * Math.PI) * bulge, t * len)); }
  for (let i = 0; i <= 6; i++) { const a = i * Math.PI / 12; p.push(new Vector2(Math.max(0, Math.cos(a) * r1), len + Math.sin(a) * r1)); }
  return new LatheGeometry(p, 20);
}
/* Volume musclé : un profil tourné, puis des reliefs [y, angle, étendue y, étendue angle, amplitude].
   Angle 0 = avant (+x). Les creux sont aussi légèrement assombris. */
function sculpt(profile, reliefs, seg = 44) {
  const geo = new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), seg), p = geo.attributes.position, col = new Float32Array(p.count * 3), rows = profile.length;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z) || 1e-6, ang = Math.atan2(z, x);
    let d = 0;
    for (const [y0, a0, sy, sa, amp] of reliefs) { const da = Math.atan2(Math.sin(ang - a0), Math.cos(ang - a0)); d += amp * Math.exp(-(((y - y0) / sy) ** 2) - (da / sa) ** 2); }
    const k = Math.max(0, r + d * clamp(r / 0.03)) / r; p.setX(i, x * k); p.setZ(i, z * k);
    col.fill(clamp(0.9 + d * 11, 0.72, 1), i * 3, i * 3 + 3);
  }
  geo.setAttribute('color', new Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const n = geo.attributes.normal; // raccord invisible entre la première et la dernière colonne
  for (let j = 0; j < rows; j++) { const e = seg * rows + j, v = new Vector3(n.getX(j) + n.getX(e), n.getY(j) + n.getY(e), n.getZ(j) + n.getZ(e)).normalize(); n.setXYZ(j, v.x, v.y, v.z); n.setXYZ(e, v.x, v.y, v.z); }
  return geo;
}
/* Profil de membre à bouts ronds */
function shaft(len, r0, r1) {
  const p = [];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI / 10; p.push([Math.cos(a) * r0 + 1e-4, Math.sin(a) * r0]); }
  for (let i = 1; i < 22; i++) p.push([lerp(r0, r1, i / 22), i / 22 * len]);
  for (let i = 0; i <= 5; i++) { const a = i * Math.PI / 10; p.push([Math.cos(a) * r1 + 1e-4, len + Math.sin(a) * r1]); }
  return p;
}
/* Resserre un profil grossier en courbe régulière, pour que les reliefs aient de la matière */
function refine(pts, n = 5) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], t = k / n;
    out.push([0, 1].map(m => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)));
  }
  out.push(pts[pts.length - 1]); return out;
}
/* Manche ou jambe de short : tube évasé, ourlet épais */
function sleeve(len, r0, r1) {
  return new LatheGeometry([[0, -r0 * 0.9], [r0 * 0.75, -r0 * 0.6], [r0, 0], [r1, len], [r1 - 0.008, len + 0.006], [r1 - 0.022, len - 0.01]].map(([x, y]) => new Vector2(x, y)), 22);
}
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

export function createAthlete() {
  const root = new Group();
  const mat = (color, roughness, extra) => new MeshStandardMaterial({ color, roughness, envMapIntensity: 0.55, ...extra });
  const skin = mat('#d99f7e', 0.56), body = mat('#e2a685', 0.5, { vertexColors: true }), shirt = mat('#2f9e69', 0.8, { side: DoubleSide }), jersey = mat('#33aa71', 0.78, { side: DoubleSide, vertexColors: true }), short = mat('#f07d1e', 0.8, { side: DoubleSide }), hair = mat('#2a1c15', 0.7),
    dark = mat('#14161d', 0.5), sole = mat('#e9e9e6', 0.7), frame = mat('#1a120e', 0.25);
  const add = (parent, geo, material) => { const m = new Mesh(geo, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const part = () => { const g = new Group(); root.add(g); return g; };

  /* tronc */
  const torso = part(), pelvis = part();
  const lathe = pts => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 32);
  /* t-shirt près du corps : pectoraux, dorsaux, omoplates, sillons */
  const tee = sculpt(refine([[0.172, -0.028], [0.181, -0.034], [0.182, -0.018], [0.17, 0.06], [0.17, 0.16], [0.194, 0.28], [0.214, 0.375], [0.206, 0.437], [0.15, 0.485], [0.08, 0.512], [0.062, 0.505]]), [
    [0.385, 0.66, 0.062, 0.5, 0.017], [0.385, -0.66, 0.062, 0.5, 0.017], [0.37, 0, 0.08, 0.13, -0.008], [0.3, 0.6, 0.016, 0.45, -0.005], [0.3, -0.6, 0.016, 0.45, -0.005],
    [0.13, 0, 0.1, 0.09, -0.006], [0.19, 0.3, 0.026, 0.22, 0.006], [0.19, -0.3, 0.026, 0.22, 0.006], [0.115, 0.3, 0.026, 0.22, 0.006], [0.115, -0.3, 0.026, 0.22, 0.006],
    [0.28, 1.75, 0.1, 0.45, 0.012], [0.28, -1.75, 0.1, 0.45, 0.012], [0.37, 2.5, 0.07, 0.4, 0.018], [0.37, -2.5, 0.07, 0.4, 0.018], [0.25, Math.PI, 0.2, 0.16, -0.014]
  ], 64);
  tee.scale(0.72, 1, 1); add(torso, tee, jersey);
  const hips = lathe([[0.001, -0.1], [0.12, -0.115], [0.164, -0.065], [0.166, -0.01], [0.13, 0.04], [0.001, 0.05]]); hips.scale(0.72, 1, 1); add(pelvis, hips, short);
  const neck = limb(0.1, 0.06, 0.053); neck.translate(0, 0.47, 0); add(torso, neck, skin);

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
    add(upper, sculpt(shaft(UPPER, 0.054, 0.04), [[0.16, Math.PI, 0.075, 0.7, 0.012], [0.16, 1.55, 0.06, 0.18, -0.005], [0.16, -1.55, 0.06, 0.18, -0.005]]), body);
    add(upper, sculpt(refine([[0.004, -0.07], [0.056, -0.05], [0.077, 0], [0.079, 0.045], [0.071, 0.09], [0.069, 0.125], [0.062, 0.131], [0.05, 0.12]], 4), [[0.04, side * 1.57, 0.05, 1, 0.008], [0.1, side * 1.57, 0.02, 0.8, -0.004]]), jersey);
    const biceps = new Group(); biceps.position.set(0.016, 0.172, 0); upper.add(biceps);
    const belly = new SphereGeometry(1, 26, 20); belly.scale(0.035, 0.082, 0.036); add(biceps, belly, skin);
    add(fore, sculpt(shaft(FORE, 0.041, 0.027), [[0.075, 1.2, 0.055, 0.7, 0.012], [0.07, -1.2, 0.055, 0.7, 0.01], [0.09, Math.PI, 0.06, 0.5, 0.005], [0.1, 0, 0.07, 0.2, -0.004]]), body);
    /* main fermée : quatre doigts et un pouce enroulés, comme sur le montant */
    const hand = new Group(); fore.add(hand);
    const fist = [0, 1, 2, 3].map(i => { const t = new TorusGeometry(0.045, 0.0135 - i * 0.0006, 9, 20, Math.PI * 1.45); t.rotateX(Math.PI / 2); t.rotateY(side * 0.5 + (side > 0 ? Math.PI * 0.95 : Math.PI * 1.5)); t.translate(0, 0.036 - i * 0.0235, 0); return t; });
    const palm = new SphereGeometry(0.05, 18, 14); palm.scale(0.5, 1.12, 0.82); palm.translate(-0.05, -0.004, 0);
    const wrist = new SphereGeometry(0.03, 14, 10); wrist.scale(0.95, 1.4, 1); wrist.translate(-0.058, -0.04, 0);
    const core = new SphereGeometry(0.042, 16, 12); core.scale(1, 1.3, 1);
    const thumb = new SphereGeometry(0.017, 12, 10); thumb.scale(1.9, 0.95, 1); thumb.rotateY(side * 0.5); thumb.translate(-0.008, 0.054, -side * 0.047);
    add(hand, merge([...fist, palm, wrist, core, thumb]), skin);
    if (side === -1) { const w = new CylinderGeometry(0.035, 0.036, 0.03, 20); w.translate(0, FORE - 0.035, 0); add(fore, w, dark); }
    return { side, upper, fore, hand, biceps };
  });
  const legs = [-1, 1].map(side => {
    const thigh = part(), shin = part(), foot = part();
    
    add(thigh, sculpt(shaft(THIGH, 0.086, 0.054), [[0.24, 0, 0.12, 0.8, 0.012], [0.345, 0.85, 0.05, 0.42, 0.015], [0.33, -0.85, 0.055, 0.42, 0.013], [0.31, 0.42, 0.08, 0.14, -0.006], [0.31, -0.42, 0.08, 0.14, -0.006], [0.27, Math.PI, 0.1, 0.8, 0.013], [0.28, 1.65, 0.1, 0.16, -0.006], [0.28, -1.65, 0.1, 0.16, -0.006], [0.43, 0, 0.03, 0.6, 0.006]]), body);
    add(thigh, sleeve(0.235, 0.104, 0.113), short);
    add(shin, sculpt(shaft(SHIN, 0.052, 0.034), [[0.13, 2.65, 0.07, 0.55, 0.021], [0.115, -2.65, 0.065, 0.55, 0.023], [0.15, Math.PI, 0.08, 0.13, -0.008], [0.225, Math.PI, 0.03, 0.9, -0.004], [0.13, 0.7, 0.09, 0.35, 0.005], [0.14, 1.5, 0.09, 0.18, -0.005], [0.14, -1.5, 0.09, 0.18, -0.005]]), body);
    const sock = new CylinderGeometry(0.042, 0.044, 0.09, 18); sock.translate(0, SHIN - 0.035, 0); add(shin, sock, dark);
    const shoe = slab(0.27, 0.096, 0.046, 0.075, 0.03, 10); shoe.translate(0.062, -0.062, 0);
    const heel = new SphereGeometry(0.05, 16, 12); heel.scale(1.15, 0.95, 0.9); heel.translate(-0.012, -0.004, 0);
    add(foot, merge([shoe, heel]), dark);
    const under = slab(0.285, 0.104, 0.05, 0.026, 0.008, 10); under.translate(0.062, -0.085, 0); add(foot, under, sole);
    return { side, thigh, shin, foot };
  });

  /* --- Pose --- */
  const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), dir = new Vector3(), mid = new Vector3(), pole = new Vector3(), front = new Vector3(), palmTo = new Vector3();
  /* pose un segment de a vers b ; « ref » donne l'avant du muscle, pour qu'il ne vrille jamais */
  const aim = (g, a, b, ref) => {
    Y.subVectors(b, a).normalize(); X.copy(ref).addScaledVector(Y, -ref.dot(Y)).normalize(); Z.crossVectors(X, Y);
    g.position.copy(a); g.matrix.makeBasis(X, Y, Z); g.quaternion.setFromRotationMatrix(g.matrix);
  };
  function reach(first, second, a, b, l1, l2, refA, refB) { // deux segments, l'articulation part vers « pole »
    dir.subVectors(b, a); const d = clamp(dir.length(), 0.05, (l1 + l2) * 0.998); dir.normalize(); b.copy(a).addScaledVector(dir, d);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    mid.copy(a).addScaledVector(dir, x).addScaledVector(pole, h);
    aim(first, a, mid, refA); aim(second, mid, b, refB);
  }
  const hip = new Vector3(), chest = new Vector3(), axis = new Vector3(), a = new Vector3(), b = new Vector3(), fwd = new Vector3(1, 0, 0);
  const STEP = 0.56, FRONT = 0.29, SHOULDER = SPINE - 0.085, BALL = 0.12, SOLE = 0.098;

  /* effort 0..1 : au repos / en poussée. walked : distance parcourue. joy 0..1 : poussée -> victoire.
     hop : hauteur de saut. flex 0..1 : contraction des biceps. glance -1..1 : regard vers un bras.
     grip : montant du traîneau, en repère local. */
  root.pose = ({ effort, walked, time, joy = 0, hop = 0, flex = 0, glance = 0, grip }) => {
    const phase = walked / (STEP * 2), breath = Math.sin(time * 2.2) * 0.006;
    /* l'épaule reste calée contre le montant : le bassin s'en déduit */
    const push = lerp(0.78, 0.97, effort) + Math.sin(phase * Math.PI * 4) * 0.018 * effort + breath, lean = lerp(push, -0.06, joy);
    const roll = Math.sin(phase * Math.PI * 2) * 0.035 * effort * (1 - joy);
    axis.set(Math.sin(lean), Math.cos(lean), roll).normalize();
    hip.set(lerp(grip.x - 0.115 - Math.sin(push) * SHOULDER, 0, joy), lerp(grip.y - Math.cos(push) * SHOULDER, 0.885, joy) + hop, 0);
    chest.copy(hip).addScaledVector(axis, SPINE);
    pelvis.position.copy(hip); pelvis.rotation.set(0, 0, -lean * 0.6); aim(torso, hip, chest, fwd);
    head.position.copy(chest).addScaledVector(axis, 0.055); head.rotation.set(roll, -glance * 0.6 * joy, -lean * lerp(0.4, 1, joy));
    grin.scale.setScalar(Math.max(0.001, joy)); grin.visible = joy > 0.3;

    for (const { side, upper, fore, hand, biceps } of arms) {
      a.copy(hip).addScaledVector(axis, SHOULDER); a.z += side * 0.205;
      /* poussée : poignet contre le montant, coude bas. Victoire : double biceps. */
      const curl = 0.1 + flex * 0.045, out = Math.sin(joy * Math.PI) * 0.1;
      b.set(lerp(grip.x - 0.06, a.x + 0.05, joy) - out, lerp(grip.y - 0.045, a.y + 0.055 + Math.sqrt(FORE * FORE - curl * curl), joy), side * lerp(grip.z, 0.205 + UPPER - curl, joy) + side * out);
      pole.set(lerp(0.12, 0, joy), lerp(-1, -0.25, joy), side * lerp(0.1, 1, joy));
      front.set(1 - joy, joy, 0.001); palmTo.set(1 - joy * 0.75, 0, -side * joy);
      reach(upper, fore, a, b, UPPER, FORE, front, palmTo);
      hand.position.set(lerp(0.06, 0.03, joy), FORE + 0.045, 0); hand.rotation.set(joy * Math.PI / 2, 0, -joy * (0.25 + flex * 0.2));
      const swell = lerp(0.12 + effort * 0.18, 0.55 + flex * 0.45, joy); biceps.scale.set(1 + swell * 0.85, 1 - swell * 0.2, 1 + swell * 0.25); biceps.position.x = 0.016 + swell * 0.012;
    }
    legs.forEach(({ side, thigh, shin, foot }, i) => {
      let f = (phase + i * 0.5) % 1; if (f < 0) f += 1;
      let x, y = 0, pitch; // pas courts, sur l'avant du pied, loin derrière le bassin
      if (f < 0.5) { const t = f * 2; x = FRONT - t * STEP; pitch = lerp(0.3, 0.95, smooth(0.1, 1, t)); }
      else { const t = (f - 0.5) * 2, s = t * t * (3 - 2 * t); x = FRONT - STEP + s * STEP; y = Math.sin(t * Math.PI) * 0.13; pitch = lerp(0.95, 0.3, s); }
      x = lerp(lerp(i ? 0.24 : -0.16, x, effort), side * 0.02, joy); y = lerp(y * effort, 0, joy) + hop;
      pitch = lerp(lerp(i ? 0.12 : 0.6, pitch, effort), clamp(hop * 3, 0, 0.7), joy);
      a.copy(hip); a.y -= 0.03; a.z += side * 0.092; // l'appui se fait sur la pointe : la cheville tourne autour
      const c = Math.cos(pitch), n = Math.sin(pitch);
      b.set(x + BALL - (BALL * c - SOLE * n), y + BALL * n + SOLE * c, side * lerp(0.105, 0.15, joy));
      pole.set(1, 0.25, side * 0.12); front.set(1, 0.25, side * 0.1);
      reach(thigh, shin, a, b, THIGH, SHIN, front, front);
      foot.position.copy(b); foot.rotation.set(0, -side * 0.2 * joy, -pitch);
    });
  };
  return root;
}
