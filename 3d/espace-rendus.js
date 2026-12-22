/* ============================================================
   L'espace aérien : trois rendus du même secteur
   maquette : carton découpé en courbes de niveau, volumes teintés
   nuit     : relief sombre, lumières des villes, volumes éclairés
   cockpit  : le Navigation Display, d'où le trafic sort en relief
   Chaque rendu fournit : palette, réglages de caméra, décor, et
   éventuellement update() (le cockpit fait tourner le monde
   autour de l'avion du simulateur).
   ============================================================ */
import {
  Group, Mesh, LineLoop, LineSegments, BufferGeometry, Float32BufferAttribute, PlaneGeometry, CylinderGeometry, ExtrudeGeometry, LatheGeometry, BoxGeometry, TorusGeometry, Shape,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, DirectionalLight, HemisphereLight, Color, Vector2, Vector4, DoubleSide, BackSide, AdditiveBlending
} from './three.min.js';
import { slab, merge, TextAtlas } from './kit.js';

export const RAD = Math.PI / 180, MAG = 1.9;              // déclinaison : l'AIP donne 142,9° vrai pour 141° magnétique
export const R = 10, U = R / 22, F = U / 6076.12 * 6;     // 22 NM de rayon, altitudes exagérées 6 fois
const M = 3.28084 * F;                                    // mètres -> hauteur
const flat = g => { g.rotateX(-Math.PI / 2); return g; };

/* --- Encre : traits, voiles et traînées. Fondu au bord d'une fenêtre (utile au cockpit). --- */
export const box = { value: new Vector4(-99, 99, -99, 99) };
export function ink(color, k = 1, { map = null, add = false } = {}) {
  return new ShaderMaterial({
    uniforms: { c: { value: new Color(color) }, k: { value: k }, box, ...(map ? { map: { value: map } } : {}) }, defines: map ? { TXT: 1 } : {},
    vertexShader: `attribute float a; varying float v; varying vec3 w; varying vec2 u;
      void main(){ v = a; u = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying float v; varying vec3 w; varying vec2 u; uniform vec3 c; uniform float k; uniform vec4 box;
      #ifdef TXT
      uniform sampler2D map;
      #endif
      void main(){
        vec2 e = min(vec2(w.x - box.x, w.z - box.z), vec2(box.y - w.x, box.w - w.z)); float s = clamp(min(e.x, e.y) / .35, 0., 1.);
        #ifdef TXT
        s *= texture2D(map, u).g;
        #else
        s *= v;
        #endif
        if (s < .004) discard;
        gl_FragColor = vec4(c, s * k);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: DoubleSide, ...(add ? { blending: AdditiveBlending } : {})
  });
}
const ones = g => { g.setAttribute('a', new Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return g; };
export const inked = (g, color, k, o) => new Mesh(ones(g), ink(color, k, o));
const segments = (pos, color, k, a) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); if (a) g.setAttribute('a', new Float32BufferAttribute(a, 1)); else ones(g); return new LineSegments(g, ink(color, k)); };

/* --- Volumes d'espace aérien publiés (AIP) --- */
function volumes(data, looks) {
  const g = new Group(); g.userData.walls = [];
  data.volumes.forEach((vol, n) => {
    const { color, wall, line } = looks[n], y0 = Math.max(vol.bas * F, 0.12), y1 = vol.haut * F, pts = vol.p.map(([x, y]) => [x * U, -y * U]), pos = [], a = [];
    pts.forEach(([x, z], i) => { const [u, w] = pts[(i + 1) % pts.length]; pos.push(x, y0, z, u, y0, w, u, y1, w, x, y0, z, u, y1, w, x, y1, z); a.push(1, 1, 0.3, 1, 0.3, 0.3); });
    const s = new BufferGeometry(); s.setAttribute('position', new Float32BufferAttribute(pos, 3)); s.setAttribute('a', new Float32BufferAttribute(a, 1));
    const m = new Mesh(s, ink(color, wall)); m.renderOrder = 4 + n; g.add(m); g.userData.walls.push([m.material.uniforms.k, wall]);
    for (const [y, o] of [[y0, 1], [y1, 0.75]]) { const l = new BufferGeometry(); l.setAttribute('position', new Float32BufferAttribute(pts.flatMap(([x, z]) => [x, y, z]), 3)); const q = new LineLoop(ones(l), ink(color, line * o)); q.renderOrder = 8; g.add(q); }
    const e = []; pts.forEach(([x, z], i) => { const [p, q] = pts[(i + pts.length - 1) % pts.length], [u, w] = pts[(i + 1) % pts.length], t = Math.abs(Math.atan2((x - p) * (w - z) - (z - q) * (u - x), (x - p) * (u - x) + (z - q) * (w - z))); if (t > 0.25) e.push(x, y0, z, x, y1, z); });
    const p = segments(e, color, line * 0.6); p.renderOrder = 8; g.add(p); g.userData.walls.push([p.material.uniforms.k, line * 0.6]);
  });
  return g;
}
const threads = (data, color, k) => { const pos = [], a = []; for (const t of data.traces) for (let i = 1; i < t.length; i++) { const p = t[i - 1], q = t[i], o = h => Math.min(1, Math.max(0, (1000 - h) / 350)); if (p[2] > 1000 || q[2] > 1000) continue; pos.push(p[0] / 100 * U, p[2] * 10 * F, -p[1] / 100 * U, q[0] / 100 * U, q[2] * 10 * F, -q[1] / 100 * U); a.push(o(p[2]), o(q[2])); } return segments(pos, color, k, a); };
const contours = (data, color, k, lift = 0.006) => { const pos = []; for (const [lv, polys] of data.courbes) for (const poly of polys) for (const r of poly) for (let i = 0; i < r.length; i += 2) { const j = (i + 2) % r.length, X = r[i] / 100, Y = r[i + 1] / 100, V = r[j] / 100, W = r[j + 1] / 100; if (Math.hypot(X, Y) > 21.9 && Math.hypot(V, W) > 21.9) continue; pos.push(X * U, lv * M + lift, -Y * U, V * U, lv * M + lift, -W * U); } return segments(pos, color, k); };

/* --- Pistes 14R/32L et 14L/32R : seuils publiés, largeur grossie --- */
function runways(data, y, width) {
  return data.seuils.map(([x, n, u, w]) => { const l = Math.hypot(u - x, w - n) * U, g = flat(new PlaneGeometry(width, l)); g.rotateY(-Math.atan2(u - x, w - n)); g.translate((x + u) / 2 * U, y, -(n + w) / 2 * U); return g; });
}
const axis = (data, y, n0, n1, step, len, w) => { const [x, n, u, v] = data.seuils[0], h = Math.atan2(u - x, v - n), out = []; for (let d = n0; d < n1; d += step) { const g = flat(new PlaneGeometry(w, len * U)); g.rotateY(-h); g.translate((x - Math.sin(h) * d) * U, y, -(n - Math.cos(h) * d) * U); out.push(g); } return out; };

/* Couronne graduée : caps magnétiques, comme sur un cadran */
function dial(atlas, r, y, size, { major = 0.3, minor = 0.16, every = 30, out = 0.42 } = {}) {
  const t = [], ticks = [];
  for (let d = 5; d <= 360; d += 5) {
    const l = d % 10 ? minor * 0.7 : d % 30 ? minor : major, g = flat(new PlaneGeometry(0.03, l)); g.translate(0, y, -(r + l / 2)); g.rotateY(-d * RAD); ticks.push(g);
    if (d % every === 0) { const p = flat(atlas.plane(String(d / 10).padStart(2, '0'), size, { mono: true, weight: 700 })); p.translate(0, y, -(r + out)); p.rotateY(-d * RAD); t.push(p); }
  }
  return { text: merge(t), ticks: merge(ticks) };
}

const SOL = `uniform sampler2D sol; varying vec2 g; vec2 cover(){ float s = texture2D(sol, g).g, f = max(fwidth(s), .02); return vec2(1. - smoothstep(.25 - f, .25 + f, s), smoothstep(.75 - f, .75 + f, s)); }`;

/* ===================== 1. MAQUETTE ===================== */
function maquette({ data, sol, world }) {
  const card = [], tint = [];
  const low = new CylinderGeometry(R, R, 0.1, 160); low.translate(0, 80 * M - 0.05, 0); card.push(low.toNonIndexed()); tint.push(80);
  for (const [lv, polys] of data.courbes) for (const poly of polys) {
    const ring = r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push(new Vector2(r[i] / 100 * U, r[i + 1] / 100 * U)); return p; };
    const s = new Shape(ring(poly[0])); s.holes = poly.slice(1).map(ring);
    const g = flat(new ExtrudeGeometry(s, { depth: 20 * M, bevelEnabled: false })); g.translate(0, (lv - 20) * M, 0); card.push(g); tint.push(lv);
  }
  const counts = card.map(g => (g.index ? g.index.count : g.attributes.position.count)), geo = merge(card), pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3);
  const a = new Color('#cfc8ba'), b = new Color('#f6f1e6'), c = new Color(); let i = 0;
  counts.forEach((n, k) => { c.lerpColors(a, b, (tint[k] - 80) / 260); for (let e = i + n; i < e; i++) { const s = nor.getY(i) < 0.5 ? 0.7 : 1; col.set([c.r * s, c.g * s, c.b * s], i * 3); uv.setXY(i, (pos.getX(i) / R + 1) / 2, (1 - pos.getZ(i) / R) / 2); } });
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  const board = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
  board.onBeforeCompile = s => {
    s.uniforms.sol = { value: sol };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 g; varying float up;').replace('#include <begin_vertex>', '#include <begin_vertex>\ng = uv; up = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${SOL}\nvarying float up;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 cv = up > .5 ? cover() : vec2(0.); vec2 q = abs(fract(g * 330.) - .5); float blk = 1. - smoothstep(.30, .42, max(q.x, q.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * .80, vec3(.47, .40, .36), blk * .75), cv.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .155, .42), cv.x);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .18, cv.x);');
  };
  const land = new Mesh(geo, board); land.receiveShadow = land.castShadow = true; world.add(land);
  const plate = new LatheGeometry([[0, -0.62], [R + 0.72, -0.62], [R + 0.82, -0.54], [R + 0.82, 0.06], [R + 0.74, 0.14], [R + 0.03, 0.14], [R + 0.03, 0], [0, 0]].map(p => new Vector2(...p)), 180);
  const base = new Mesh(plate, new MeshStandardMaterial({ color: '#1a1b26', roughness: 0.34, metalness: 0.35 })); base.receiveShadow = true; world.add(base);
  const atlas = new TextAtlas(1024, 100), d = dial(atlas, R + 0.12, 0.146, 0.34, { major: 0.2, minor: 0.1 }); atlas.texture.needsUpdate = true; atlas.texture.anisotropy = 8;
  world.add(inked(d.text, '#d9dcf0', 0.95, { map: atlas.texture }), inked(d.ticks, '#8f95b5', 0.9));
  const y = 140 * M + 0.012; world.add(new Mesh(merge(runways(data, y, 0.052)), new MeshStandardMaterial({ color: '#23242e', roughness: 0.7 })), inked(merge(axis(data, 0.5 * y + 0.13, 0.4, 13, 0.7, 0.36, 0.022)), '#23242e', 0.75));
  world.add(volumes(data, [{ color: '#6d4dff', wall: 0.34, line: 1 }, { color: '#3e63e0', wall: 0.16, line: 0.75 }, { color: '#8fa4ff', wall: 0.1, line: 0.6 }]), threads(data, '#3a3560', 0.34));
  const sun = new DirectionalLight('#fff2df', 3.1); sun.position.set(-9, 13, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -11.5, right: 11.5, top: 11.5, bottom: -11.5, near: 2, far: 32 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.012; sun.shadow.radius = 3;
  world.add(sun, new HemisphereLight('#e6eaff', '#4a4252', 0.95));
  return { paint: '#2b2d42', chosen: '#6a45ff', own: '#f0532d', line: '#4a4d68', on: '#6a45ff', trail: '#2b2d42', ahead: '#12a35c', behind: '#d8322a', scale: 0.7, stem: 0.014, radio: '#6a45ff', view: { el: 32, az: -0.5, fit: 0.8, y: 0.9 }, exposure: 0.95, shadows: true };
}

/* ===================== 2. NUIT ===================== */
function nuit({ data, sol, relief, world }) {
  const time = { value: 0 }, g = flat(new PlaneGeometry(2 * R, 2 * R, 220, 220));
  const ground = new ShaderMaterial({
    uniforms: { sol: { value: sol }, relief: { value: relief }, time },
    vertexShader: `uniform sampler2D relief; varying vec2 g; varying vec2 p; varying float h; varying vec3 nn;
      float alt(vec2 t){ return (70. + texture2D(relief, t).g * 290.) * ${M.toFixed(6)}; }
      void main(){ g = uv; p = position.xz; h = alt(uv); float e = 1. / 256.; nn = normalize(vec3((alt(uv - vec2(e, 0.)) - alt(uv + vec2(e, 0.))) * 5., .16, (alt(uv + vec2(0., e)) - alt(uv - vec2(0., e))) * 5.));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, h, position.z, 1.); }`,
    fragmentShader: `${SOL} varying vec2 p; varying float h; varying vec3 nn; uniform float time;
      float rnd(vec2 i){ return fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453); }
      float lamps(vec2 q, float n, float keep){ vec2 i = floor(q * n), f = fract(q * n) - .5; vec2 o = (vec2(rnd(i + 3.), rnd(i + 9.)) - .5) * .5; float w = max(fwidth(q.x * n), .001), s = .2 + rnd(i) * .14; return step(keep, rnd(i + 21.)) * (1. - smoothstep(s - w, s + w, length(f - o))) * min(1., .45 / w); }
      void main(){
        float r = length(p); if (r > ${R.toFixed(1)}) discard;
        vec2 cv = cover(); float lit = clamp(dot(normalize(nn), normalize(vec3(-.6, .55, -.35))), 0., 1.);
        vec3 c = mix(vec3(.012, .016, .036), vec3(.034, .045, .090), lit);
        c = mix(c, vec3(.030, .085, .215), cv.x);
        float near = smoothstep(.52, .98, textureLod(sol, g, 4.).g), wide = smoothstep(.52, .95, textureLod(sol, g, 5.5).g), dense = near * (.35 + .65 * wide);
        c += vec3(.30, .13, .045) * dense * .42;
        float a = lamps(p, 17., .30) * (.25 + 1.1 * dense) + lamps(p + 4.7, 31., .35) * dense * .9;
        c += mix(vec3(1., .56, .20), vec3(1., .88, .70), clamp(rnd(floor(p * 17.) + 5.) * .7 + dense * .35, 0., 1.)) * a * cv.y * (1. - cv.x);
        gl_FragColor = vec4(c * mix(1., .55, smoothstep(7.5, 10., r)), 1.);
        #include <colorspace_fragment>
      }`
  });
  world.add(new Mesh(g, ground));
  const plate = new LatheGeometry([[0, -0.5], [R + 0.7, -0.5], [R + 0.78, -0.42], [R + 0.78, 0.05], [R + 0.7, 0.12], [R + 0.02, 0.12], [R + 0.02, 0.02], [0, 0.02]].map(p => new Vector2(...p)), 180);
  world.add(new Mesh(plate, new MeshStandardMaterial({ color: '#0e1019', roughness: 0.3, metalness: 0.6 })));
  const atlas = new TextAtlas(1024, 100), d = dial(atlas, R + 0.1, 0.128, 0.32, { major: 0.2, minor: 0.1 }); atlas.texture.needsUpdate = true; atlas.texture.anisotropy = 8;
  world.add(inked(d.text, '#a9b2dc', 0.9, { map: atlas.texture }), inked(d.ticks, '#6f79a8', 0.8), contours(data, '#5d74c8', 0.1));
  const y = 150 * M + 0.03; world.add(inked(merge(runways(data, y, 0.03)), '#fff3dc', 1), inked(merge(axis(data, y, 0.15, 1.1, 0.16, 0.05, 0.1)), '#ffffff', 0.95), inked(merge(axis(data, y + 0.02, 1.4, 13, 0.7, 0.36, 0.018)), '#ffffff', 0.34));
  const vol = volumes(data, [{ color: '#a08cff', wall: 0.3, line: 0.95 }, { color: '#7e8cff', wall: 0.12, line: 0.62 }, { color: '#6f93e8', wall: 0.075, line: 0.45 }]); world.add(vol, threads(data, '#9fb0ff', 0.2));
  const sun = new DirectionalLight('#cdd6ff', 1.7); sun.position.set(-7, 10, 6); world.add(sun, new HemisphereLight('#aab6ff', '#2a2d48', 0.8));
  return { paint: '#eef0fa', chosen: '#b7a3ff', own: '#ffffff', line: '#aeb6dc', on: '#b7a3ff', trail: '#aeb6dc', ahead: '#3bdc84', behind: '#ff6a61', scale: 0.7, stem: 0.009, lamps: true, radio: '#cbbcff', view: { el: 27, az: -0.62, fit: 0.8, y: 0.95 }, exposure: 1 };
}

/* ===================== 3. COCKPIT (Navigation Display) ===================== */
function cockpit({ data, relief, world, scene }) {
  const S = 9.7, OWN = 7.3, ARC = 15.2, K = ARC / (20 * U), inv = { value: new Vector4() }, low = { value: 3000 }, screen = new Group(); scene.add(screen);
  const shell = slab(2 * S + 2.6, 2 * S + 2.6, 1.5, 1.5, 0.18, 14); shell.translate(0, -1.62, 0);
  const rim = new Shape(), hole = new Shape(), rr = (s, w, r) => { s.moveTo(-w + r, -w); s.lineTo(w - r, -w); s.quadraticCurveTo(w, -w, w, -w + r); s.lineTo(w, w - r); s.quadraticCurveTo(w, w, w - r, w); s.lineTo(-w + r, w); s.quadraticCurveTo(-w, w, -w, w - r); s.lineTo(-w, -w + r); s.quadraticCurveTo(-w, -w, -w + r, -w); };
  rr(rim, S + 0.95, 1.1); rr(hole, S + 0.08, 0.9); rim.holes.push(hole); const frame = flat(new ExtrudeGeometry(rim, { depth: 0.22, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 14 })); frame.translate(0, -0.12, 0);
  screen.add(new Mesh(merge([shell, frame]), new MeshStandardMaterial({ color: '#4b515c', roughness: 0.62, metalness: 0.25 })));
  const heads = []; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const h = new CylinderGeometry(0.27, 0.27, 0.1, 24); h.translate(x * (S + 0.52), 0.2, z * (S + 0.52)); heads.push(h); } screen.add(new Mesh(merge(heads), new MeshStandardMaterial({ color: '#8d939e', roughness: 0.35, metalness: 0.8 })));
  const glass = flat(new PlaneGeometry(2 * S + 0.2, 2 * S + 0.2)); glass.translate(0, -0.03, 0); screen.add(new Mesh(glass, new MeshBasicMaterial({ color: '#040405' })));
  /* Relief en points, à la manière du « terrain » du ND : la couleur dépend de l'écart avec l'avion */
  const dots = new ShaderMaterial({
    uniforms: { relief: { value: relief }, inv, low },
    vertexShader: `uniform sampler2D relief; uniform vec4 inv; varying vec2 g; varying vec2 p; varying float ft;
      void main(){ vec2 q = vec2(position.x - inv.x, position.z - inv.y); q = vec2(q.x * inv.z - q.y * inv.w, q.x * inv.w + q.y * inv.z) / ${K.toFixed(5)}; g = q; p = position.xz; ft = (70. + texture2D(relief, vec2(q.x, -q.y) / ${(2 * R).toFixed(1)} + .5).g * 290.) * 3.28084;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, (ft - 230.) * ${(F * K).toFixed(6)}, position.z, 1.); }`,
    fragmentShader: `uniform float low; varying vec2 g; varying vec2 p; varying float ft;
      void main(){ if (length(g) > ${R.toFixed(1)}) discard;
        float d = ft - low; vec3 c = d > -500. ? vec3(.92, .52, .05) : vec3(.10, .62, .24); float dens = d > -500. ? .34 : d > -1000. ? .34 : .24, n = d > -2000. ? 5.2 : 3.6;
        vec2 f = fract(p * n + vec2(0., .5 * mod(floor(p.x * n), 2.))) - .5; float w = fwidth(p.x * n), a = 1. - smoothstep(dens - w, dens + w, length(f));
        a *= .30 + .55 * smoothstep(300., 1100., ft); if (a < .02) discard; gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`, transparent: true, depthWrite: false
  });
  screen.add(new Mesh(flat(new PlaneGeometry(2 * S, 2 * S, 110, 110)), dots));
  const atlas = new TextAtlas(1024, 72), rose = new Group(), d = dial(atlas, ARC, 0, 0.62, { major: 0.46, minor: 0.32, every: 10, out: 0.95 }); rose.position.set(0, 0.02, OWN);
  const rings = [ARC, ARC * 0.25, ARC * 0.5, ARC * 0.75].map((r, i) => { const t = new TorusGeometry(r, i ? 0.018 : 0.026, 4, 200); t.rotateX(Math.PI / 2); return t; });
  const marks = [5, 10, 15].flatMap((n, i) => [-1, 1].map(s => { const p = flat(atlas.plane(String(n), 0.5, { mono: true })); const r = ARC * (i + 1) / 4, h = s * (i ? 0.5 : 0.95); p.translate(Math.sin(h) * r + s * 0.42, 0.02, OWN - Math.cos(h) * r); return p; }));
  rose.add(inked(d.text, '#ffffff', 1, { map: atlas.texture }), inked(d.ticks, '#ffffff', 1)); const arcs = inked(merge(rings), '#ffffff', 0.62); arcs.position.set(0, 0.02, OWN);
  const lub = flat(new PlaneGeometry(0.09, 0.9)); lub.translate(0, 0.05, OWN - ARC + 0.15); screen.add(rose, arcs, inked(merge(marks), '#00ffff', 0.95, { map: atlas.texture }), inked(lub, '#ffff00', 1));
  /* Repères géographiques : piste, axe ILS, balise TOE et son QDR 332 */
  const geo = new Group(); world.add(geo); geo.add(inked(merge(runways(data, 500 * F, 0.02).concat(runways(data, 500 * F, 0.02).map(g => g.translate(0.03, 0, 0.02)))), '#ffffff', 1), inked(merge(axis(data, 500 * F, 0.3, 14, 0.7, 0.36, 0.022)), '#ff94ff', 0.9));
  const [tx, ty] = data.toe, q = (332 + MAG) * RAD, pos = []; for (let i = 0; i < 30; i++) pos.push((tx + Math.sin(q) * i) * U, 0.05, -(ty + Math.cos(q) * i) * U, (tx + Math.sin(q) * (i + 0.5)) * U, 0.05, -(ty + Math.cos(q) * (i + 0.5)) * U);
  const tri = new TorusGeometry(0.15, 0.014, 4, 3); tri.rotateX(-Math.PI / 2); tri.rotateY(Math.PI / 2); tri.translate(tx * U, 0.05, -ty * U); const name = flat(atlas.plane('TOE', 0.4, { mono: true })); name.scale(0.75, 1, 0.75); name.translate(tx * U + 0.55, 0.05, -ty * U);
  geo.add(segments(pos, '#00ffff', 0.75), inked(tri, '#ff94ff', 1), inked(name, '#ff94ff', 1, { map: atlas.texture })); atlas.texture.needsUpdate = true; atlas.texture.anisotropy = 8;
  const sun = new DirectionalLight('#ffffff', 2.4); sun.position.set(-8, 14, 4); scene.add(sun, new HemisphereLight('#dfe4ff', '#20222c', 0.8)); screen.userData.lights = [sun]; world.scale.setScalar(K);
  return {
    paint: '#ffffff', chosen: '#00ffff', own: '#ffff00', line: '#ffffff', on: '#00ffff', trail: '#8a8f98', ahead: '#00ff00', behind: null, scale: 0.62 / K * 1.35, stem: 0.007, radio: '#00ffff', symbols: true, tcas: true, view: { el: 41, az: 0, azMax: 0.6, fit: 0.93, y: 0.1, w: 11.2, z: 0.25 }, exposure: 1, win: S,
    update(own) { const h = own.h * RAD, c = Math.cos(h), s = Math.sin(h); world.rotation.y = h; const x = own.x * K, z = own.z * K; world.position.set(-(x * c + z * s), 0, OWN - (-x * s + z * c)); rose.rotation.y = (own.h - MAG) * RAD; inv.value.set(world.position.x, world.position.z, c, s); low.value = own.alt; }
  };
}
export const rendus = { maquette, nuit, cockpit };
