/* ============================================================
   L'athlète du sled push, version cartoon
   Grosse tête, boucles brunes, lunettes rondes, t-shirt vert et
   short orange. Deux techniques, sans aucun fichier 3D :
   - tête, cheveux, mains et chaussures sont des volumes fondus
     (champ de distance, converti en maillage au chargement) ;
   - buste, bras et jambes sont des tubes souples redessinés à
     chaque image, donc sans articulation visible.
   Prise de sled push : épaules contre les montants, coudes passés
   autour, mains croisées devant, tout le poids vers l'avant.
   Repère local : regarde vers +x, sol en y = 0.
   ============================================================ */
import {
  Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute, SphereGeometry, TorusGeometry, CylinderGeometry, DoubleSide, Vector3
} from './three.min.js';
import { clamp, lerp, smooth, merge } from './kit.js';

/* --- Volumes fondus --- */
const ball = (x, y, z, cx, cy, cz, r) => Math.hypot(x - cx, y - cy, z - cz) - r;
const egg = (x, y, z, cx, cy, cz, a, b, c) => {
  x -= cx; y -= cy; z -= cz; const k = Math.hypot(x / a, y / b, z / c);
  return k < 1e-4 ? -Math.min(a, b, c) : k * (k - 1) / Math.hypot(x / (a * a), y / (b * b), z / (c * c));
};
const stick = (x, y, z, ax, ay, az, bx, by, bz, r) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, t = clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / (ux * ux + uy * uy + uz * uz));
  return Math.hypot(x - ax - ux * t, y - ay - uy * t, z - az - uz * t) - r;
};
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

/* Champ de distance -> maillage lisse (surface nets) */
function solidify(sdf, [x0, y0, z0], [x1, y1, z1], step) {
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, at = (i, j, k) => i + nx * (j + ny * k);
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], idx = [];
  const B = 5, far = B * step * 1.5; // par blocs : loin de la surface, une seule mesure suffit
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I = 0; I < nx; I += B) {
    const mid = sdf(x0 + (I + 2) * step, y0 + (J + 2) * step, z0 + (K + 2) * step), skip = Math.abs(mid) > far;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I; i < Math.min(nx, I + B); i++) v[at(i, j, k)] = skip ? mid : sdf(x0 + i * step, y0 + j * step, z0 + k * step);
  }
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (let c = 0; c < 8; c++) for (let e = 1; e < 8; e <<= 1) {
      if (c & e) continue; const d = c | e, a = v[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))], b = v[at(i + (d & 1), j + (d >> 1 & 1), k + (d >> 2))];
      if (a < 0 === b < 0) continue; const t = a / (a - b); n++; sx += (c & 1) + (e === 1 ? t : 0); sy += (c >> 1 & 1) + (e === 2 ? t : 0); sz += (c >> 2) + (e === 4 ? t : 0);
    }
    if (!n) continue;
    const x = x0 + (i + sx / n) * step, y = y0 + (j + sy / n) * step, z = z0 + (k + sz / n) * step, h = step * 0.5;
    const gx = sdf(x + h, y, z) - sdf(x - h, y, z), gy = sdf(x, y + h, z) - sdf(x, y - h, z), gz = sdf(x, y, z + h) - sdf(x, y, z - h), g = Math.hypot(gx, gy, gz) || 1;
    id[at(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx / g, gy / g, gz / g);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[at(i, j, k)] < 0;
    if (s !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
    if (s !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
    if (s !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  return geo;
}

/* --- Tubes souples ---
   Un chemin A -> B -> C au coude arrondi ; V pointe vers l'intérieur du pli, N est l'axe du pli. */
const P = new Vector3(), T = new Vector3(), V = new Vector3();
class Bend {
  constructor(soft) { this.soft = soft; this.a = new Vector3(); this.b = new Vector3(); this.t1 = new Vector3(); this.t2 = new Vector3(); this.n = new Vector3(); }
  set(a, b, c, axis) {
    this.a.copy(a); this.b.copy(b); this.t1.subVectors(b, a); this.l1 = this.t1.length(); this.t1.normalize(); this.t2.subVectors(c, b); this.l2 = this.t2.length(); this.t2.normalize();
    if (axis) this.n.copy(axis); else this.n.crossVectors(this.t1, this.t2); this.n.normalize(); return this;
  }
  at(s) { // point P et direction T à la distance s
    const { l1, soft: k } = this, d = s - l1;
    if (d <= -k) { P.copy(this.b).addScaledVector(this.t1, d); T.copy(this.t1); } else if (d >= k) { P.copy(this.b).addScaledVector(this.t2, d); T.copy(this.t2); }
    else { const u = (d + k) / (2 * k); P.copy(this.b).addScaledVector(this.t1, -k * (1 - u) * (1 - u)).addScaledVector(this.t2, k * u * u); T.copy(this.t1).multiplyScalar(1 - u).addScaledVector(this.t2, u).normalize(); }
    V.crossVectors(this.n, T).normalize();
  }
}
/* rings : [distance, rayon V, rayon N]. shape(s, cos, sin) ajoute les muscles. */
function tube(rings, material, shape, sides = 24) {
  const n = rings.length, pos = new Float32Array((n * sides + 2) * 3), idx = [], geo = new BufferGeometry();
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; idx.push(a, b, a + sides, b, b + sides, a + sides); }
  for (let j = 0; j < sides; j++) { const k = (j + 1) % sides, e = (n - 1) * sides; idx.push(n * sides, k, j, n * sides + 1, e + j, e + k); }
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mesh = new Mesh(geo, material), p = geo.attributes.position; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.follow = (path, k = 0) => {
    for (let i = 0; i < n; i++) {
      const [s, rv, rn] = rings[i]; path.at(s);
      if (i === 0 || i === n - 1) p.setXYZ(n * sides + (i ? 1 : 0), P.x, P.y, P.z);
      for (let j = 0; j < sides; j++) {
        const g = j / sides * Math.PI * 2, c = Math.cos(g), d = Math.sin(g), m = shape ? shape(s, c, d, k) : 0, a = c * (rv + m), b = d * ((rn ?? rv) + m);
        p.setXYZ(i * sides + j, P.x + V.x * a + path.n.x * b, P.y + V.y * a + path.n.y * b, P.z + V.z * a + path.n.z * b);
      }
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  return mesh;
}
const bell = (s, m, w) => Math.exp(-(((s - m) / w) ** 2));
/* Anneaux réguliers à partir de quelques rayons clés, bouts arrondis */
function profile(keys, n = 26, cap0 = true, cap1 = false) {
  const out = [], s0 = keys[0][0], s1 = keys[keys.length - 1][0];
  const at = s => { // courbe continue entre les rayons clés
    let i = 0; while (i < keys.length - 2 && s > keys[i + 1][0]) i++;
    const k = m => keys[clamp(m, 0, keys.length - 1)], v = (m, c) => k(m)[c] ?? k(m)[1], slope = (m, c) => (v(m + 1, c) - v(m - 1, c)) / ((k(m + 1)[0] - k(m - 1)[0]) || 1), h = keys[i + 1][0] - keys[i][0], t = clamp((s - keys[i][0]) / h);
    const r = c => { const t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v(i, c) + (t3 - 2 * t2 + t) * h * slope(i, c) + (3 * t2 - 2 * t3) * v(i + 1, c) + (t3 - t2) * h * slope(i + 1, c); };
    return [s, r(1), r(2)];
  };
  const round = (s, dir) => { const [, v, w] = at(s); return [0.12, 0.4, 0.66, 0.87].map(q => { const r = Math.sin(q * Math.PI / 2); return [s + dir * Math.cos(q * Math.PI / 2) * Math.min(v, w), v * r, w * r]; }); };
  if (cap0) out.push(...round(s0, -1));
  for (let i = 0; i <= n; i++) out.push(at(lerp(s0, s1, i / n)));
  if (cap1) out.push(...round(s1, 1).reverse());
  return out;
}
/* Ourlet : le bord revient vers l'intérieur, le tissu a une épaisseur */
const hem = rings => { const [s, v, n] = rings[rings.length - 1]; return [...rings, [s + 0.007, v - 0.003, n - 0.003], [s + 0.007, v - 0.012, n - 0.012], [s - 0.012, v - 0.02, n - 0.02]]; };

const UPPER = 0.29, FORE = 0.26, THIGH = 0.37, SHIN = 0.35, SPINE = 0.44, SHOULDER = 0.36;
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pause = () => new Promise(r => setTimeout(r));

export async function createAthlete() {
  const root = new Group(), mat = (color, roughness, extra) => new MeshStandardMaterial({ color, roughness, envMapIntensity: 0.5, ...extra });
  const skin = mat('#e8a983', 0.6), shirt = mat('#2fae72', 0.82), short = mat('#ff8a24', 0.78), hair = mat('#33201a', 0.62), dark = mat('#1b1e2a', 0.55), sole = mat('#f3f2ee', 0.7), frame = mat('#120d0b', 0.22), ink = new MeshBasicMaterial({ color: '#2a1512' }), white = mat('#ffffff', 0.35);
  const add = (parent, geo, material) => { const m = new Mesh(geo, material); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  /* --- Tête --- */
  const head = new Group(); root.add(head);
  const face = (x, y, z) => {
    let d = blend(egg(x, y, z, -0.012, 0.215, 0, 0.168, 0.172, 0.156), egg(x, y, z, 0.03, 0.11, 0, 0.125, 0.105, 0.11), 0.09);
    d = blend(d, egg(x, y, z, 0.178, 0.155, 0, 0.038, 0.032, 0.034), 0.022);
    return blend(d, egg(x, y, Math.abs(z), -0.012, 0.165, 0.158, 0.034, 0.047, 0.02), 0.018);
  };
  add(head, solidify(face, [-0.21, -0.02, -0.2], [0.24, 0.41, 0.2], 0.0105), skin);
  await pause();
  const rnd = random(23), curls = [];
  for (let i = 0; i < 120; i++) { // boucles : volume sur le dessus et les côtés, front et oreilles dégagés
    const y = 1 - (i + 0.5) / 120 * 1.6, r = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x > 0.1 ? y < 0.5 + x * 0.2 : x > -0.42 ? y < 0.2 - x * 0.1 : y < -0.5) continue;
    const s = 0.034 + rnd() * 0.02 + Math.max(0, y) * 0.01, k = 1.03 + rnd() * 0.13 + Math.max(0, y) * 0.1;
    curls.push([-0.012 + x * 0.17 * k, 0.215 + y * 0.174 * k, z * 0.16 * k, s]);
  }
  for (const z of [-1, 1]) curls.push([0.032, 0.268, z * 0.146, 0.033], [0.026, 0.232, z * 0.15, 0.024], [0.095, 0.322, z * 0.112, 0.036], [-0.075, 0.2, z * 0.148, 0.033], [-0.085, 0.15, z * 0.132, 0.03], [0.15, 0.335, z * 0.05, 0.04], [0.165, 0.318, z * 0.016 + 0.02, 0.03]);
  const mop = (x, y, z) => {
    let d = Math.max(egg(x, y, z, -0.022, 0.225, 0, 0.176, 0.18, 0.163), -((y - 0.275) * 0.8 - (x - 0.035) * 0.6));
    for (const c of curls) { const e = ball(x, y, z, c[0], c[1], c[2], c[3]); if (e < d + 0.008) d = blend(d, e, 0.008); }
    return d;
  };
  add(head, solidify(mop, [-0.28, 0.0, -0.26], [0.24, 0.5, 0.26], 0.0098), hair);
  await pause();
  /* élément posé sur la peau : il épouse la surface du visage */
  const onFace = (y, z) => { let x = 0.32; for (let i = 0; i < 40; i++) x -= face(x, y, z) * 0.8; return x; };
  const decal = (edge, lift, material, u = 18, v = 6) => { // edge(u) -> [y haut, y bas, z]
    const pos = [], idx = [];
    for (let i = 0; i <= u; i++) for (let j = 0; j <= v; j++) { const [t, b, z] = edge(i / u * 2 - 1), y = lerp(t, b, j / v); pos.push(onFace(y, z) + lift, y, z); }
    for (let i = 0; i < u; i++) for (let j = 0; j < v; j++) { const a = i * (v + 1) + j; idx.push(a, a + 1, a + v + 1, a + 1, a + v + 2, a + v + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new Mesh(g, material), o = new Group(); head.add(o); o.add(m); return o;
  };
  const both = [ink, white].map(m => { const c = m.clone(); c.side = DoubleSide; return c; }), mouthY = 0.083;
  const calm = decal(u => { const y = mouthY + u * u * 0.012, h = 0.0042 * Math.sqrt(1 - u * u * 0.9); return [y + h, y - h, u * 0.036]; }, 0.002, both[0]);
  const grit = new Group(), smile = new Group(); head.add(grit, smile);
  const pad = u => Math.pow(Math.max(0, 1 - Math.abs(u) ** 5), 0.4);
  grit.add(decal(u => [mouthY + 0.017 * pad(u) - u * u * 0.004, mouthY - 0.017 * pad(u) - u * u * 0.007, u * 0.045], 0.002, both[0]), decal(u => [mouthY + 0.0125 * pad(u) - u * u * 0.004, mouthY + 0.0012 - u * u * 0.005, u * 0.04], 0.0035, both[1]), decal(u => [mouthY - 0.0012 - u * u * 0.005, mouthY - 0.0125 * pad(u) - u * u * 0.006, u * 0.04], 0.0035, both[1]));
  const arc = u => Math.sqrt(Math.max(0, 1 - u * u));
  smile.add(decal(u => [mouthY + 0.014 + u * u * 0.012, mouthY + 0.014 + u * u * 0.012 - 0.044 * arc(u), u * 0.056], 0.002, both[0]), decal(u => [mouthY + 0.0125 + u * u * 0.011, mouthY + 0.0125 + u * u * 0.011 - 0.016 * Math.min(1, arc(u) * 1.5), u * 0.049], 0.0035, both[1]));

  const eyes = [], brows = [];
  for (const z of [-1, 1]) {
    const eye = new Group(); eye.position.set(onFace(0.195, z * 0.062) - 0.002, 0.195, z * 0.062); eye.rotation.y = -z * 0.3; head.add(eye); eyes.push(eye);
    const iris = new SphereGeometry(1, 20, 16); iris.scale(0.009, 0.0245, 0.0175); eye.add(new Mesh(iris, ink));
    const glint = new SphereGeometry(0.0058, 10, 8); glint.translate(0.0085, 0.0095, -0.005); eye.add(new Mesh(glint, new MeshBasicMaterial({ color: '#ffffff' })));
    const brow = new Group(); brow.position.set(onFace(0.268, z * 0.064) + 0.004, 0.268, z * 0.064); brow.rotation.y = -z * 0.35; head.add(brow); brows.push(brow);
    add(brow, solidify((x, y, w) => stick(x, y, w, 0, 0, -0.027, 0, 0.0, 0.027, 0.0105 - w * z * 0.05), [-0.02, -0.02, -0.05], [0.02, 0.02, 0.05], 0.0055), hair);
    const rim = new TorusGeometry(0.052, 0.0078, 12, 40); rim.rotateY(Math.PI / 2 - z * 0.2); rim.translate(0.186, 0.193, z * 0.066);
    const bar = new CylinderGeometry(0.006, 0.006, 0.18, 8); bar.rotateZ(Math.PI / 2); bar.rotateY(z * 0.24); bar.translate(0.085, 0.203, z * 0.14);
    add(head, merge([rim, bar]), frame);
  }
  const bridge = new TorusGeometry(0.017, 0.0066, 10, 16, Math.PI); bridge.rotateY(Math.PI / 2); bridge.translate(0.197, 0.196, 0); add(head, bridge, frame);
  await pause();

  /* --- Buste --- */
  const spine = new Bend(0.14), side = new Vector3(0, 0, -1);
  const neck = tube(profile([[0.36, 0.062], [0.52, 0.056]], 6, true, true), skin); root.add(neck);
  const chest = tube([...hem(profile([[0, 0.128, 0.152], [0.1, 0.122, 0.155], [0.2, 0.132, 0.182]].map(([s, v, n]) => [-s, v, n]).reverse(), 3, false)).slice(-3).reverse().map(([, v, n], i) => [[-0.015, -0.042, -0.042][i], v + 0.012, n + 0.02]),
    ...profile([[-0.035, 0.148, 0.186], [0.08, 0.131, 0.168], [0.21, 0.14, 0.192], [0.31, 0.144, 0.212], [0.375, 0.12, 0.178], [0.425, 0.076, 0.088], [0.442, 0.06, 0.062]], 30, false)], shirt,
  (s, c, d) => 0.016 * bell(s, 0.315, 0.06) * Math.max(0, c) * (1 - 0.75 * bell(d, 0, 0.16)) - 0.007 * bell(s, 0.235, 0.02) * Math.max(0, c) + 0.012 * bell(s, 0.33, 0.07) * Math.max(0, -c) * (1 - bell(d, 0, 0.2)), 40);
  root.add(chest);
  const pelvis = new Group(); root.add(pelvis); add(pelvis, solidify((x, y, z) => egg(x, y, z, 0, -0.025, 0, 0.134, 0.13, 0.165), [-0.16, -0.18, -0.19], [0.16, 0.13, 0.19], 0.014), short);

  /* --- Bras : biceps du côté du pli, avant-bras costauds --- */
  const arms = [-1, 1].map(z => {
    const flesh = (s, c, d, k) => (0.006 + k * 0.034) * bell(s, 0.155, 0.055 - k * 0.012) * Math.max(0, c) ** 0.8 + 0.012 * bell(s, 0.13, 0.07) * Math.max(0, -c) + 0.012 * bell(s, 0.375, 0.055);
    const arm = tube(profile([[0, 0.062], [0.16, 0.054], [0.29, 0.046], [0.38, 0.05], [0.55, 0.036]], 34), skin, flesh);
    const cuff = tube(hem(profile([[-0.005, 0.084], [0.07, 0.083], [0.125, 0.079]], 9)), shirt, (s, c, d, k) => k * 0.012 * bell(s, 0.13, 0.04) * Math.max(0, c));
    const hand = new Group(); root.add(arm, cuff, hand);
    const knuckles = (x, y, w) => { // poing : paume, quatre doigts repliés, pouce par-dessus ; +x = côté paume
      let d = egg(x, y, w, 0.002, 0.045, 0, 0.042, 0.052, 0.052);
      for (let i = 0; i < 4; i++) { const f = (i - 1.5) * 0.0265, l = 0.004 * (i === 1 || i === 2); d = blend(d, Math.min(stick(x, y, w, 0.0, 0.078 + l, f, 0.04, 0.075 + l, f, 0.0165), stick(x, y, w, 0.04, 0.075 + l, f, 0.046, 0.036, f, 0.0155)), 0.008); }
      d = blend(d, stick(x, y, w, 0.018, 0.02, -z * 0.045, 0.066, 0.042, -z * 0.012, 0.0165), 0.009);
      return blend(d, stick(x, y, w, 0, -0.02, 0, 0, 0.02, 0, 0.034), 0.03);
    };
    add(hand, solidify(knuckles, [-0.07, -0.07, -0.085], [0.1, 0.115, 0.085], 0.0075), skin);
    const watch = z < 0 && tube([[0.475, 0.03], [0.475, 0.0455], [0.479, 0.048], [0.505, 0.046], [0.509, 0.043], [0.509, 0.03]], dark); if (watch) root.add(watch);
    return { z, arm, cuff, hand, watch, path: new Bend(0.07), e: new Vector3(), h: new Vector3() };
  });
  await pause();

  /* --- Jambes --- */
  const upperShoe = (x, y, z) => {
    let d = blend(egg(x, y, z, 0.115, -0.056, 0, 0.088, 0.05, 0.057), egg(x, y, z, -0.012, -0.036, 0, 0.066, 0.064, 0.052), 0.07);
    d = blend(d, stick(x, y, z, 0.0, -0.02, 0, -0.004, 0.022, 0, 0.047), 0.03);
    return Math.max(d, -0.082 - y, y - 0.04);
  };
  const base = (x, y, z) => { const t = clamp((x + 0.025) / 0.145), d = Math.hypot(x - lerp(-0.025, 0.12, t), z) - lerp(0.056, 0.064, t), e = Math.abs(y + 0.088 + 0.0) - 0.011; return Math.hypot(Math.max(d, 0), Math.max(e, 0)) + Math.min(Math.max(d, e), 0) - 0.009; };
  const shoeGeo = solidify(upperShoe, [-0.1, -0.1, -0.08], [0.23, 0.06, 0.08], 0.0095), soleGeo = solidify(base, [-0.11, -0.125, -0.09], [0.22, -0.05, 0.09], 0.008);
  const legs = [-1, 1].map(z => {
    const leg = tube(profile([[0.13, 0.084], [0.2, 0.08], [0.36, 0.06], [0.45, 0.056], [0.7, 0.036]], 40), skin, (s, c) => 0.026 * bell(s, 0.475, 0.07) * Math.max(0, c) + 0.012 * bell(s, 0.25, 0.09) * Math.max(0, -c) + 0.008 * bell(s, 0.365, 0.03) * Math.max(0, -c));
    const trouser = tube(hem(profile([[0.035, 0.094], [0.12, 0.106], [0.22, 0.115]], 12)), short);
    const sock = tube([[0.61, 0.036], [0.61, 0.05], [0.615, 0.053], [0.63, 0.053], [0.636, 0.047], [0.67, 0.045], [0.72, 0.044]], sole), foot = new Group();
    root.add(leg, trouser, sock, foot); add(foot, shoeGeo, dark); add(foot, soleGeo, sole);
    return { z, leg, trouser, sock, foot, path: new Bend(0.085) };
  });

  /* --- Pose --- */
  const hip = new Vector3(), axis = new Vector3(), up = new Vector3(), a = new Vector3(), b = new Vector3(), c = new Vector3(), e2 = new Vector3(), h2 = new Vector3(), pole = new Vector3(), dir = new Vector3(), X = new Vector3(), Z = new Vector3();
  const STEP = 0.5, FRONT = 0.15, BALL = 0.12, SOLE = 0.105;
  const towards = (from, to, len) => to.sub(from).setLength(len).add(from);

  /* effort 0..1 : au repos / en poussée. walked : distance parcourue. joy 0..1 : poussée -> victoire.
     hop : hauteur de saut. flex 0..1 : contraction des biceps. glance -1..1 : regard vers un bras.
     grip : montant du traîneau, en repère local. */
  root.pose = ({ effort, walked, time, joy = 0, hop = 0, flex = 0, glance = 0, grip }) => {
    const phase = walked / (STEP * 2), beat = Math.sin(phase * Math.PI * 4), breath = Math.sin(time * 2.4);
    /* l'épaule s'écrase contre le montant ; tout le corps pend vers l'avant */
    const push = lerp(1.02, 1.2, effort) + beat * 0.02 * effort + breath * 0.008, lean = lerp(push, -0.05, joy), sway = Math.sin(phase * Math.PI * 2) * 0.05 * effort * (1 - joy);
    axis.set(Math.sin(lean), Math.cos(lean), sway).normalize();
    const sy = lerp(0.9, 0.845, effort) + beat * 0.008 * effort + breath * 0.003;
    hip.set(lerp(grip.x - 0.125 - Math.sin(push) * SHOULDER, 0, joy), lerp(sy - Math.cos(push) * SHOULDER, 0.795 + breath * 0.004, joy) + hop, 0);
    /* dos légèrement rond en poussée, bombé à l'arrivée */
    const round = lerp(0.045, -0.02, joy);
    up.set(-axis.y, axis.x, 0); a.copy(hip); b.copy(hip).addScaledVector(axis, SPINE * 0.5).addScaledVector(up, round); c.copy(hip).addScaledVector(axis, SPINE);
    spine.set(a, b, c, side); chest.follow(spine); neck.follow(spine);
    pelvis.position.copy(hip); pelvis.rotation.set(0, 0, -lean * 0.75);
    head.position.copy(c).addScaledVector(axis, lerp(0.045, 0.03, joy)); head.rotation.set(sway * 1.5, -lerp(lerp(0.42, 0.3, effort), glance * 0.65, joy), -lerp(lerp(0.2, 0.42, effort) - beat * 0.03 * effort, 0, joy));

    /* visage : concentré, dents serrées, puis grand sourire */
    const strain = smooth(0.35, 0.75, effort) * (1 - joy), blink = Math.pow(Math.max(0, Math.sin(time * 1.15)), 160);
    calm.visible = joy < 0.4 && strain < 0.5; grit.visible = joy < 0.4 && strain >= 0.5; smile.visible = joy >= 0.4;
    eyes.forEach(o => { o.scale.y = Math.max(0.12, lerp(1, 0.62, strain) * (1 - blink * 0.9)); });
    brows.forEach((o, i) => { const z = i ? 1 : -1; o.rotation.x = z * lerp(-0.08 + strain * 0.42, -0.2, joy); o.position.y = 0.268 - strain * 0.012 + joy * (0.012 + flex * 0.008); });

    for (const { z, arm, cuff, hand, watch, path, e, h } of arms) {
      a.copy(hip).addScaledVector(axis, SHOULDER - 0.01); a.z += z * 0.2;
      /* poussée : le coude passe autour du montant, l'avant-bras revient devant */
      e.set(grip.x - 0.03, a.y - 0.1, z * (grip.z + 0.185)); h.set(grip.x + 0.115, a.y - 0.05, z * (grip.z - 0.04));
      /* victoire : double biceps */
      e2.set(a.x + 0.02, a.y + 0.035 + flex * 0.02, z * 0.5); h2.set(a.x + 0.05, a.y + 0.32, z * lerp(0.44, 0.385, flex));
      const out = Math.sin(joy * Math.PI) * 0.16; e.lerp(e2, joy); h.lerp(h2, joy); e.z += z * out * 0.3; h.z += z * out; h.x -= out * 0.3;
      towards(a, e, UPPER); towards(e, h, FORE); path.set(a, e, h);
      const swell = lerp(0.25 + effort * 0.15, 0.55 + flex * 0.45, joy); arm.follow(path, swell); cuff.follow(path, swell); if (watch) watch.follow(path);
      path.at(UPPER + FORE); hand.position.copy(P); // la paume regarde l'intérieur du pli
      X.copy(V); Z.crossVectors(X, T); hand.matrix.makeBasis(X, T, Z); hand.quaternion.setFromRotationMatrix(hand.matrix); hand.rotateZ(-lerp(0.35, 0.3 + flex * 0.25, joy));
    }
    legs.forEach(({ z, leg, trouser, sock, foot, path }, i) => {
      let f = (phase + i * 0.5) % 1; if (f < 0) f += 1;
      let x, y = 0, pitch; // pas courts, sur la pointe, loin derrière le bassin
      if (f < 0.5) { const t = f * 2; x = FRONT - t * STEP; pitch = lerp(0.35, 1.0, smooth(0.1, 1, t)); }
      else { const t = (f - 0.5) * 2, s = t * t * (3 - 2 * t); x = FRONT - STEP + s * STEP; y = Math.sin(t * Math.PI) * 0.12; pitch = lerp(1.0, 0.35, s); }
      x = lerp(lerp(i ? 0.14 : -0.28, x, effort), z * 0.02, joy); y = lerp(y * effort, 0, joy) + hop;
      pitch = lerp(lerp(i ? 0.2 : 0.75, pitch, effort), clamp(hop * 3, 0, 0.7), joy);
      a.copy(hip); a.y -= 0.02; a.z += z * 0.085;
      const q = Math.cos(pitch), n = Math.sin(pitch); // l'appui se fait sur la pointe : la cheville tourne autour
      c.set(x + BALL - (BALL * q - SOLE * n), y + BALL * n + SOLE * q, z * lerp(0.1, 0.15, joy));
      dir.subVectors(c, a); const d = clamp(dir.length(), 0.1, (THIGH + SHIN) * 0.995), k = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, THIGH * THIGH - k * k)); dir.normalize();
      c.copy(a).addScaledVector(dir, d); pole.set(1, 0.25, z * 0.15); pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      b.copy(a).addScaledVector(dir, k).addScaledVector(pole, hgt);
      e2.crossVectors(pole, dir).negate(); path.set(a, b, c, e2.negate()); // V vers l'arrière : côté mollet
      leg.follow(path); trouser.follow(path); sock.follow(path);
      foot.position.copy(c); foot.rotation.set(0, -z * 0.25 * joy, -pitch);
    });
  };
  return root;
}
