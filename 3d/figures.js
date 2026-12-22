/* ============================================================
   Petits personnages : un squelette calculé, des volumes instanciés
   Une pose donne le bassin, les mains et les pieds ; coudes et genoux
   s'en déduisent. Toute une salle tient ainsi en quelques appels de
   dessin. Repère local : regarde vers +z, sol en y = 0.
   ============================================================ */
import { Group, InstancedMesh, LatheGeometry, SphereGeometry, CylinderGeometry, Vector2, Vector3, Quaternion, Matrix4, Color } from './three.min.js';
import { clamp, lerp, smooth, merge } from './kit.js';

const SHIN = 0.31, THIGH = 0.32, ARM = 0.25, FORE = 0.25, SPINE = 0.41;

/* --- Volumes --- */
const pill = (r0, r1, len, seg = 12) => { const p = []; for (let i = 0; i <= 5; i++) { const a = (i / 5 - 1) * Math.PI / 2; p.push(new Vector2(Math.max(1e-4, r0 * Math.cos(a)), r0 * Math.sin(a))); } for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; p.push(new Vector2(Math.max(1e-4, r1 * Math.cos(a)), len + r1 * Math.sin(a))); } return new LatheGeometry(p, seg); };
const egg = (rx, ry, rz, x = 0, y = 0, z = 0, w = 16) => { const g = new SphereGeometry(1, w, Math.round(w * 0.7)); g.scale(rx, ry, rz); g.translate(x, y, z); return g; };
const scalp = () => { const g = new SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.56); g.scale(0.172, 0.182, 0.176); g.rotateX(-0.42); g.translate(0, 0.008, -0.008); return g; };
const curls = () => { const a = [scalp()]; for (let i = 0; i < 22; i++) { const t = i * 2.4, v = 0.16 + 0.84 * (i / 21), r = Math.sqrt(1 - v * v); a.push(egg(0.05, 0.05, 0.05, Math.cos(t) * r * 0.165, v * 0.17 + 0.02, Math.sin(t) * r * 0.165 - 0.035, 8)); } return merge(a); };
const visor = () => { const g = new CylinderGeometry(0.12, 0.12, 0.018, 20); g.scale(1, 1, 1.05); g.translate(0, 0.075, 0.11); return merge([scalp(), g]); };
const torso = () => { const g = new LatheGeometry([[1e-4, -0.05], [0.11, -0.03], [0.121, 0.06], [0.146, 0.2], [0.162, 0.32], [0.142, 0.385], [0.075, 0.425], [1e-4, 0.44]].map(p => new Vector2(...p)), 18); g.scale(1, 1, 0.72); return g; };

/* nom : [géométrie, nombre par personne, couleur] */
const PARTS = {
  shoe: [() => egg(0.058, 0.05, 0.115, 0, -0.022, 0.045, 12), 2, 'shoe'], shin: [() => pill(0.047, 0.06, SHIN, 10), 2, 'leg'], thigh: [() => pill(0.062, 0.082, THIGH, 10), 2, 'leg'], short: [() => { const g = pill(0.088, 0.098, THIGH * 0.56, 12); g.translate(0, THIGH * 0.44, 0); return g; }, 2, 'short'],
  pelvis: [() => egg(0.148, 0.115, 0.118), 1, 'short'], torso: [torso, 1, 'shirt'], head: [() => merge([egg(0.152, 0.168, 0.156, 0, 0, 0, 20), egg(0.022, 0.02, 0.024, 0, -0.018, 0.155, 8), egg(0.024, 0.034, 0.02, 0.152, -0.01, 0, 8), egg(0.024, 0.034, 0.02, -0.152, -0.01, 0, 8), (() => { const g = pill(0.052, 0.05, 0.1, 10); g.translate(0, -0.23, -0.01); return g; })()]), 1, 'skin'], eyes: [() => merge([egg(0.015, 0.021, 0.012, 0.055, 0.012, 0.142, 8), egg(0.015, 0.021, 0.012, -0.055, 0.012, 0.142, 8)]), 1, 'dark'],
  sleeve: [() => { const g = pill(0.064, 0.074, ARM * 0.5, 12); return g; }, 2, 'shirt'], arm: [() => pill(0.054, 0.047, ARM, 10), 2, 'skin'], fore: [() => pill(0.046, 0.038, FORE, 10), 2, 'skin'], hand: [() => egg(0.05, 0.05, 0.05, 0, 0, 0, 10), 2, 'skin'],
  court: [scalp, 1, 'hair'], chignon: [() => merge([scalp(), egg(0.07, 0.065, 0.07, 0, 0.17, -0.115, 12)]), 1, 'hair'], queue: [() => merge([scalp(), egg(0.05, 0.05, 0.05, 0, 0.07, -0.18, 10), egg(0.045, 0.13, 0.045, 0, -0.05, -0.215, 10)]), 1, 'hair'], boucles: [curls, 1, 'hair'], casquette: [visor, 1, 'hair']
};

/* --- Poses : bassin 0-2, buste 3 penché 4 tourné, tête 5, mains 6-11, pieds 12-17, coudes 18-23, pointes 24-25, genoux 26 --- */
export const pose = () => new Float32Array(27);
const both = (P, k, x, y, z) => { P[k] = x; P[k + 1] = y; P[k + 2] = z; P[k + 3] = -x; P[k + 4] = y; P[k + 5] = z; };
const base = (P, y = 0.68, z = 0, lean = 0) => { P.fill(0); P[1] = y; P[2] = z; P[3] = lean; both(P, 6, 0.23, 0.63, 0.05); both(P, 12, 0.105, 0.07, 0); both(P, 18, 0.5, -0.1, -1); P[26] = 0.3; return P; };
export const mix = (O, A, B, k) => { for (let i = 0; i < 27; i++) O[i] = lerp(A[i], B[i], k); return O; };
const shoulder = P => [P[1] + 0.365 * Math.cos(P[3]), P[2] + 0.365 * Math.sin(P[3])];
const wave = u => (1 - Math.cos(u * Math.PI * 2)) / 2;

/* Chaque mouvement remplit la pose et, dans o, la place de son matériel */
export const MOVES = {
  stand(P, u) { base(P, 0.678 + Math.sin(u * 2) * 0.003); P[5] = Math.sin(u * 0.7) * 0.06; P[4] = Math.sin(u * 0.45) * 0.14; },
  walk(P, d) { const a = d * 5.4, s = Math.sin(a), c = Math.cos(a); base(P, 0.655 + Math.abs(s) * 0.018, 0, 0.07); P[14] = c * 0.2; P[17] = -c * 0.2; P[13] = 0.07 + Math.max(0, -s) * 0.1; P[16] = 0.07 + Math.max(0, s) * 0.1; P[24] = Math.max(0, -c) * 0.5; P[25] = Math.max(0, c) * 0.5; P[8] = -c * 0.17 + 0.04; P[11] = c * 0.17 + 0.04; P[4] = -c * 0.12; },
  thruster(P, u, o) { // squat, puis la barre finit au-dessus de la tête
    const k = u / 2.1 % 1, s = smooth(0, 0.28, k) * smooth(0.52, 0.3, k), up = smooth(0.42, 0.58, k) * smooth(0.98, 0.78, k); base(P, lerp(0.68, 0.36, s), -0.13 * s, 0.36 * s); P[26] = 0.5; both(P, 12, 0.17, 0.07, 0.02);
    const [y, z] = shoulder(P); o.y = lerp(y + 0.03, y + 0.49, up); o.z = lerp(z + 0.14, z + 0.02, up); both(P, 6, 0.24, o.y, o.z); both(P, 18, 0.35, -0.6, lerp(1, 0.2, up)); P[5] = -0.1; },
  deadlift(P, u, o) { const k = wave(u / 2.5), s = smooth(0.1, 0.95, k); base(P, lerp(0.68, 0.45, s), lerp(0.02, -0.2, s), lerp(-0.05, 1.02, s)); P[26] = 0.35; both(P, 12, 0.13, 0.07, 0); const [y, z] = shoulder(P); o.y = Math.max(0.215, y - 0.475); o.z = lerp(0.13, 0.2, s); both(P, 6, 0.22, o.y, o.z); both(P, 18, 1, 0, -0.4); P[5] = -0.35 * s; },
  swing(P, u, o) { const k = wave(u / 1.55), a = lerp(-0.62, 1.62, smooth(0.05, 0.95, k)), s = 1 - smooth(0, 0.6, k); base(P, lerp(0.68, 0.53, s), -0.17 * s, 0.95 * s); both(P, 12, 0.19, 0.07, 0); P[26] = 0.4; const [y, z] = shoulder(P), r = 0.47; both(P, 6, 0.045, y - Math.cos(a) * r, z + Math.sin(a) * r); both(P, 18, 1, -0.2, 0); o.y = y - Math.cos(a) * (r + 0.02); o.z = z + Math.sin(a) * (r + 0.02); o.a = a; P[5] = -0.3 * s; },
  pull(P, u, o) { const k = wave(u / 1.75), a = Math.sin(u / 1.75 * Math.PI * 2 + 0.9), up = smooth(0.25, 1, k); base(P, lerp(1.45, 1.78, up), -0.05 + a * 0.06, -a * 0.16); both(P, 6, 0.25, 2.35, 0); both(P, 18, 1, -0.6, -0.2); both(P, 12, 0.075, P[1] - 0.585, P[2] + a * 0.17 - 0.06); P[24] = P[25] = 0.6; P[5] = -0.35 * up; },
  row(P, u, o) { const k = wave(u / 2.2 + 0.05), s = smooth(0.05, 0.8, k), b = smooth(0.35, 1, k); base(P, 0.4, lerp(0.17, -0.27, s), lerp(0.5, -0.32, b)); both(P, 12, 0.09, 0.27, 0.62); P[24] = P[25] = -0.55; P[26] = 0.05; const [y, z] = shoulder(P); o.y = 0.66; o.z = lerp(0.66, z + 0.12, smooth(0.1, 1, k)); both(P, 6, 0.1, o.y, o.z); both(P, 18, 0.6, -0.5, -0.6); },
  jump(P, u) { // saut sur la caisse, puis on redescend
    const k = u / 2.6 % 1, load = smooth(0.04, 0.16, k) * smooth(0.24, 0.17, k), air = clamp((k - 0.18) / 0.2), land = smooth(0.36, 0.41, k) * smooth(0.56, 0.42, k), back = clamp((k - 0.68) / 0.2), H = 0.52;
    const lift = k < 0.6 ? smooth(0, 0.75, air) * H + Math.sin(air * Math.PI) * 0.3 : lerp(H, 0, smooth(0.25, 1, back)) + Math.sin(back * Math.PI) * 0.06, go = k < 0.6 ? smooth(0, 1, air) : 1 - smooth(0, 0.8, back), z = lerp(-0.42, 0.3, go), s = Math.max(load, land * 0.85), tuck = Math.sin(air * Math.PI) * (k < 0.6 ? 1 : 0);
    base(P, lerp(0.68, 0.45, s) + lift - tuck * 0.06, z - 0.12 * s, 0.55 * s + tuck * 0.2); both(P, 12, 0.11, 0.07 + lift + tuck * 0.06, z); both(P, 6, 0.24, lerp(0.63, 0.7, s) + lift + tuck * 0.42, z + lerp(0.05, -0.28, load) + tuck * 0.26); P[24] = P[25] = tuck * 0.5; },
  rope(P, u, o) { const a = u * Math.PI * 2 * 1.9, h = Math.max(0, Math.cos(a)) * 0.11; base(P, 0.665 + h, 0, 0.02); both(P, 6, 0.33, 0.72 + h * 0.6, 0.08); both(P, 12, 0.07, 0.07 + h, 0); P[24] = P[25] = 0.2 + h * 3; both(P, 18, 0.5, -0.3, -1); o.y = 0.72 + h * 0.6; o.a = a; },
  ball(P, u, o) { // squat, lancer contre la cible, réception
    const k = u / 2.3 % 1, s = smooth(0, 0.24, k) * smooth(0.44, 0.27, k), f = clamp((k - 0.42) / 0.5), hold = f > 0 && f < 1 ? 0 : 1, up = smooth(0.36, 0.44, k) * smooth(1, 0.72, k); base(P, lerp(0.68, 0.38, s), -0.12 * s, 0.32 * s); both(P, 12, 0.16, 0.07, 0); P[26] = 0.5; const [y, z] = shoulder(P), y0 = lerp(y - 0.02, y + 0.42, up), z0 = z + lerp(0.24, 0.14, up);
    o.y = hold ? y0 : lerp(1.5, 2.72, 1 - (f * 2 - 1) ** 2); o.z = hold ? z0 : lerp(0.2, 0.86, 1 - Math.abs(f * 2 - 1)); both(P, 6, 0.13, y0 - 0.03, z0 - 0.02); both(P, 18, 0.7, -0.7, 0.2); P[5] = -0.35 * up; },
  type(P, u) { base(P, 0.678, 0, 0.12); both(P, 6, 0.13, 0.9 + Math.sin(u * 9) * 0.008, 0.33); both(P, 18, 0.7, -0.7, -0.4); P[8] += Math.sin(u * 7) * 0.012; P[5] = 0.26; },
  five(P, u) { base(P, 0.68); const k = smooth(0, 0.3, u) * smooth(1.5, 1.15, u); P[9] = lerp(-0.23, 0, k); P[10] = lerp(0.63, 1.34, k); P[11] = lerp(0.05, 0.32, k); P[4] = 0.25 * k; P[21] = -0.8; P[22] = -0.4; P[23] = 0.1; }
};

/* --- Une foule --- */
const F = new Matrix4(), M = new Matrix4(), Q = new Quaternion(), R = new Quaternion(), UP = new Vector3(0, 1, 0), AX = new Vector3(1, 0, 0), ONE = new Vector3(1, 1, 1), S3 = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), n = new Vector3(), hip = new Vector3();
function joint(from, to, l1, l2, pole, out) { // coude ou genou ; ramène « to » à portée
  d.subVectors(to, from); const len = clamp(d.length(), 0.02, (l1 + l2) * 0.999); d.normalize(); to.copy(from).addScaledVector(d, len);
  const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); n.copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); return out.copy(from).addScaledVector(d, x).addScaledVector(n, h);
}
const GEO = {};
export class Crowd { // begin(), put() par personnage, end() : seuls les présents sont dessinés
  constructor(max, material, shadow = true) {
    this.group = new Group(); this.m = {}; this.n = 0;
    for (const [k, [make, per, key]] of Object.entries(PARTS)) { const m = new InstancedMesh(GEO[k] ||= make(), material, max * per); m.frustumCulled = false; m.castShadow = shadow && k !== 'eyes'; m.receiveShadow = shadow; m.setColorAt(0, new Color('#ffffff')); Object.assign(m.userData, { per, key, n: 0 }); this.m[k] = m; this.group.add(m); }
  }
  begin() { this.n = 0; for (const m of Object.values(this.m)) m.userData.n = 0; }
  /* look : coupe et couleurs ; P : pose ; x, y, z, h : place et cap ; s : taille */
  put(look, P, x, y, z, h, s = 1) {
    this.n++; const set = k => { const m = this.m[k], i = m.userData.n++; m.setMatrixAt(i, M.premultiply(F)); m.setColorAt(i, look[m.userData.key]); };
    F.compose(S3.set(x, y, z), Q.setFromAxisAngle(UP, h), b.set(s, s, s)); hip.set(P[0], P[1], P[2]);
    R.setFromAxisAngle(UP, P[4]); Q.setFromAxisAngle(AX, P[3]); R.multiply(Q); // orientation du buste
    M.compose(hip, R, ONE); set('torso'); M.compose(hip, Q.setFromAxisAngle(AX, P[3] * 0.4), ONE); set('pelvis');
    const link = (k, p, q) => { d.subVectors(q, p).normalize(); M.compose(p, Q.setFromUnitVectors(UP, d), ONE); set(k); };
    for (const [j, e] of [[0, 1], [1, -1]]) {
      const H = 6 + j * 3, K = 12 + j * 3, E = 18 + j * 3;
      a.set(e * 0.158, 0.352, 0).applyQuaternion(R).add(hip); b.set(P[H], P[H + 1], P[H + 2]); joint(a, b, ARM, FORE, S3.set(P[E], P[E + 1], P[E + 2]), c);
      link('arm', a, c); link('sleeve', a, c); link('fore', c, b); M.makeTranslation(b.x, b.y, b.z); set('hand');
      a.set(e * 0.082, -0.02, 0).add(hip); b.set(P[K], P[K + 1], P[K + 2]); joint(a, b, THIGH, SHIN, S3.set(e * P[26], 0.15, 1), c);
      link('thigh', c, a); link('short', c, a); link('shin', b, c); Q.setFromAxisAngle(UP, e * 0.16); M.compose(b, Q.multiply(S4.setFromAxisAngle(AX, P[24 + j])), ONE); set('shoe');
    }
    a.set(0, SPINE + 0.035, 0).applyQuaternion(R).add(hip); Q.setFromAxisAngle(UP, P[4] * 1.4).multiply(S4.setFromAxisAngle(AX, P[3] * 0.4 + P[5])); a.add(b.set(0, 0.165, 0.012).applyQuaternion(Q));
    M.compose(a, Q, ONE); D4.copy(M); for (const k of ['head', 'eyes', look.cut]) { M.copy(D4); set(k); }
  }
  end() { for (const m of Object.values(this.m)) { m.count = m.userData.n; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
}
/* Tenue : les couleurs sont lues une seule fois */
export const outfit = o => { const l = { cut: o.cut, dark: new Color('#15130f') }; for (const k of ['skin', 'hair', 'shirt', 'short', 'leg', 'shoe']) l[k] = new Color(o[k]); return l; };
const S4 = new Quaternion(), D4 = new Matrix4();
