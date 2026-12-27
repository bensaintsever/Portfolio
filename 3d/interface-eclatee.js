/* ============================================================
   Interface éclatée (hero)
   Quatre couches empilées : couleurs globales, tokens sémantiques,
   composants, écran. Le défilement les sépare ; changer de thème
   envoie une onde qui part des couleurs et remonte jusqu'à l'écran.

   Les noms de tokens, les alias (primary/400, primary/500...) et les
   valeurs viennent des variables Figma du design system Hustle Up.
   L'écran est une composition inspirée du dashboard owner.
   ============================================================ */
import {
  Scene, PerspectiveCamera, Group, Mesh, LineLoop, BufferGeometry, Float32BufferAttribute, CylinderGeometry,
  PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial, ShaderMaterial, DirectionalLight,
  HemisphereLight, CanvasTexture, Color, Vector2, Vector3, AdditiveBlending
} from './three.min.js';
import {
  clamp, lerp, smooth, damp, roundedShape, slab, merge, TextAtlas, studio, createRenderer, createLoop,
  fontsReady
} from './kit.js';

const W = 10, H = 7.2, THICK = 0.2;

/* --- Thèmes : valeurs relevées dans les variables du design system --- */
const DARK = { surface: '#111111', panel: '#1c1c1c', raised: '#282828', text: '#f2f2f0', muted: '#8d8d92', track: '#2a2a2c', cards: ['#331c1b', '#1e1a32', '#0f1f27'] };
const LIGHT = { surface: '#f2f2f2', panel: '#ffffff', raised: '#d2d2d2', text: '#111111', muted: '#77777d', track: '#dddde0' };
const THEMES = {
  'owner-dark':    { ...DARK,  ramp: ['#2b2555', '#3b3280', '#493eab', '#6151ed', '#8174f1'], onPrimary: '#ffffff', variant: 'dark' },
  'athlete-light': { ...LIGHT, ramp: ['#f5fbc9', '#edf79f', '#e6f580', '#e2f266', '#b8d646'], onPrimary: '#111111', variant: 'light' },
  'coach-light':   { ...LIGHT, ramp: ['#cdcaf9', '#a49ff5', '#8174f1', '#6151ed', '#493eab'], onPrimary: '#ffffff', variant: 'light' },
  'athlete-dark':  { ...DARK,  ramp: ['#4f5c1a', '#87a230', '#b8d646', '#e2f266', '#e6f580'], onPrimary: '#111111', variant: 'dark' }
};
/* Rampe : 100 à 500 en sombre, 200 à 600 en clair. Le rôle « primary » est donc
   toujours la 4e pastille, mais pas le même alias : 400 en sombre, 500 en clair. */
const tint = (hex, base, k) => '#' + new Color(hex).lerp(new Color(base), k).getHexString();

function palette(name) {
  const t = THEMES[name], p = {
    surface: t.surface, panel: t.panel, raised: t.raised, text: t.text, muted: t.muted, track: t.track,
    primary: t.ramp[3], highlighted: t.ramp[4], faded: t.ramp[t.variant === 'dark' ? 1 : 0], onPrimary: t.onPrimary, onFaded: name === 'owner-dark' ? '#ffffff' : '#111111',
    glassText: '#f2f2f0', glassMuted: '#9aa0c8', chip: '#1b1d33'
  };
  t.ramp.forEach((c, i) => { p['ramp' + i] = c; });
  [['orange', '#df742d'], ['violet', '#8274f8'], ['blue', '#78cbfd']].forEach(([k, c], i) => {
    p[k] = c; p[k + 'Bg'] = t.cards ? t.cards[i] : tint(c, t.panel, 0.8);
  });
  return { colors: p, variant: t.variant };
}

/* --- Une couche : on y dépose des volumes et des textes, regroupés par rôle de couleur --- */
class Layer {
  constructor(index, atlas, { glass = false } = {}) {
    this.index = index; this.atlas = atlas; this.glass = glass;
    this.group = new Group(); this.content = new Group(); this.group.add(this.content);
    this.solids = {}; this.texts = {}; this.mats = [];
    this.wave = { uFront: { value: 99 }, uOrigin: { value: new Vector2() } };
    this.shadow = document.createElement('canvas');
    this.shadow.width = 1024; this.shadow.height = Math.round(1024 * H / W);
    this.sctx = this.shadow.getContext('2d');
  }
  /* Coordonnées « maquette » : origine en haut à gauche, y vers le bas */
  at(x, y) { return [x - W / 2, y - H / 2]; }
  box(role, x, y, w, h, r, height = 0.14, lift = 0) {
    const g = slab(w, h, r, height, 0.035, r > 0.3 ? 14 : 6), [cx, cz] = this.at(x + w / 2, y + h / 2);
    g.translate(cx, THICK + lift, cz);
    (this.solids[role] ||= []).push(g);
    if (!lift) { // ombre de contact, dessinée plutôt que calculée
      const k = 1024 / W, c = this.sctx, o = height * 0.55;
      c.save(); c.filter = `blur(${(6 + height * 26).toFixed(1)}px)`; c.fillStyle = 'rgba(0,0,0,.62)';
      c.beginPath(); c.roundRect((x + o) * k, (y + o * 0.35) * k, w * k, h * k, r * k); c.fill(); c.restore();
    }
    return this;
  }
  /* Pièce posée au ras d'une autre : elle dépasse d'un cheveu, sinon les deux flancs partagent le même plan et grésillent */
  trim(role, x, y, w, h, r, height, lift) { const e = 0.014; return this.box(role, x - e, y - e, w + e * 2, h + e * 2, r + e, height, lift); }
  disc(role, cx, cy, r, height, lift) { return this.box(role, cx - r, cy - r, r * 2, r * 2, r, height, lift); }
  text(role, str, x, y, size, { lift = 0, align = 'left', variant, ...font } = {}) {
    const g = this.atlas.plane(str, size, font), w = g.userData.w;
    g.rotateX(-Math.PI / 2);
    const [cx, cz] = this.at(x + (align === 'left' ? w / 2 : align === 'right' ? -w / 2 : 0), y);
    g.translate(cx, THICK + lift + 0.012, cz);
    (this.texts[role + (variant ? '@' + variant : '')] ||= []).push(g);
    return this;
  }
  material(mat, role, variant) {
    const u = { uFrom: { value: new Color() }, uTo: { value: new Color() }, uA: { value: new Vector2(1, 1) } };
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, this.wave);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlan;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlan = position.xz;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vPlan; uniform vec3 uFrom, uTo; uniform vec2 uA, uOrigin; uniform float uFront;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float wd = distance(vPlan, uOrigin);
          float done = 1.0 - smoothstep(uFront - 0.5, uFront, wd);
          diffuseColor.rgb = mix(uFrom, uTo, done);
          diffuseColor.a *= mix(uA.x, uA.y, done);
          float rim = smoothstep(uFront - 1.1, uFront - 0.2, wd) * (1.0 - smoothstep(uFront - 0.2, uFront + 0.05, wd));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          totalEmissiveRadiance += diffuseColor.rgb * emissive.r + uTo * rim * 0.9;`)
        // l'émission sert de simple réglage de vivacité : on l'annule comme couleur propre
        .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = vec3(0.0);');
    };
    this.mats.push({ mat, role, variant, u });
    return mat;
  }
  build(renderer) {
    const order = this.index * 10, glass = this.glass;
    const base = new Mesh(slab(W, H, 0.55, THICK, 0.05, 20), glass
      ? new MeshStandardMaterial({ color: '#20254f', roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.74, envMapIntensity: 0.9, depthWrite: false })
      : this.material(new MeshStandardMaterial({ roughness: 0.46, envMapIntensity: 0.6, emissive: '#1a0000' }), 'surface'));
    base.renderOrder = order; this.group.add(base);

    const pts = roundedShape(W + 0.01, H + 0.01, 0.55).getPoints(16).flatMap(p => [p.x, THICK - 0.02, -p.y]);
    const edge = new BufferGeometry(); edge.setAttribute('position', new Float32BufferAttribute(pts, 3));
    this.edge = new LineLoop(edge, new LineBasicMaterial({ color: '#7e8cff', transparent: true, opacity: 0.5 }));
    this.edge.renderOrder = order + 1; this.group.add(this.edge);

    const tex = new CanvasTexture(this.shadow);
    const plane = new PlaneGeometry(W, H); plane.rotateX(-Math.PI / 2);
    this.shade = new Mesh(plane, new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    this.shade.position.y = THICK + 0.004; this.shade.renderOrder = order + 1; this.group.add(this.shade);

    for (const role in this.solids) {
      const vivid = /primary|ramp|orange|violet|blue|highlighted|faded/i.test(role) && !/Bg$/.test(role);
      this.content.add(new Mesh(merge(this.solids[role]), this.material(
        new MeshStandardMaterial({ roughness: vivid ? 0.32 : 0.5, envMapIntensity: vivid ? 0.7 : 0.6, emissive: vivid ? '#6b0000' : '#200000' }), role)));
    }
    for (const key in this.texts) {
      const [role, variant] = key.split('@');
      const m = new Mesh(merge(this.texts[key]), this.material(
        new MeshBasicMaterial({ alphaMap: this.atlas.texture, transparent: true, depthWrite: false, toneMapped: false }), role, variant));
      m.renderOrder = order + 3; this.content.add(m);
    }
    this.atlas.texture.anisotropy = tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  /* Prépare la transition : l'onde (uFront) révèle ensuite les nouvelles couleurs */
  retarget({ colors, variant }, instant) {
    for (const { role, variant: v, u } of this.mats) {
      u.uFrom.value.copy(u.uTo.value); u.uTo.value.set(colors[role] || '#ff00ff');
      u.uA.value.set(u.uA.value.y, !v || v === variant ? 1 : 0);
    }
    this.wave.uFront.value = instant ? 99 : 0;
  }
}

/* --- Contenu des quatre couches --- */
function primitives(L) {
  L.text('glassMuted', 'global colors / primary', 0.65, 3.45, 0.36, { mono: true });
  for (let i = 0; i < 5; i++) {
    const x = 0.65 + i * 1.8;
    L.box('ramp' + i, x, 4.45, 1.5, 1.5, 0.3, 0.28 + i * 0.13);
    L.text('glassText', String(100 + i * 100), x + 0.75, 6.4, 0.4, { mono: true, align: 'center', variant: 'dark' });
    L.text('glassText', String(200 + i * 100), x + 0.75, 6.4, 0.4, { mono: true, align: 'center', variant: 'light' });
  }
  L.text('glassMuted', 'neutral', 0.65, 0.75, 0.36, { mono: true });
  ['surface', 'panel', 'raised'].forEach((c, i) => L.box(c, 0.65 + i * 1.35, 1.2, 1.1, 1.1, 0.24, 0.24));
  L.text('glassMuted', 'planning', 5.6, 0.75, 0.36, { mono: true });
  ['orange', 'violet', 'blue'].forEach((c, i) => L.box(c, 5.6 + i * 1.35, 1.2, 1.1, 1.1, 0.24, 0.24));
}

function tokens(L) {
  const row = (y, h, swatch, name, dark, light, size) => {
    L.box('chip', 0.5, y, 9, h, h / 2, 0.16);
    L.disc(swatch, 0.5 + h / 2, y + h / 2, h * 0.3, 0.16, 0.12);
    L.text('glassText', name, 0.6 + h, y + h / 2, size, { mono: true, lift: 0.16 });
    const alias = { mono: true, weight: 700, lift: 0.16, align: 'right' };
    if (dark === light) L.text('glassMuted', dark, 9.05, y + h / 2, size, alias);
    else {
      L.text('glassMuted', dark, 9.05, y + h / 2, size, { ...alias, variant: 'dark' });
      L.text('glassMuted', light, 9.05, y + h / 2, size, { ...alias, variant: 'light' });
    }
  };
  L.text('glassMuted', 'interactive / background', 0.75, 0.75, 0.36, { mono: true });
  row(1.25, 1.0, 'surface', 'neutral', 'surface/default', 'surface/default', 0.36);
  row(2.5, 1.0, 'faded', 'primary/faded', 'primary/200', 'primary/200', 0.36);
  row(3.75, 1.0, 'highlighted', 'primary/highlighted', 'primary/500', 'primary/600', 0.36);
  row(5.1, 1.45, 'primary', 'primary', 'primary/400', 'primary/500', 0.52);
}

function components(L) {
  // carte de séance
  L.box('orangeBg', 0.55, 0.55, 4.5, 2.35, 0.22, 0.16).trim('orange', 0.55, 0.55, 0.2, 2.35, 0.09, 0.24);
  L.text('orange', '12:15 - 13:00', 1.05, 1.05, 0.36, { lift: 0.16 }).text('text', 'WOD', 1.05, 1.65, 0.46, { lift: 0.16, weight: 600 });
  L.text('muted', 'Sandra Graham', 1.05, 2.3, 0.34, { lift: 0.16 });
  // sélecteur segmenté
  L.box('raised', 5.6, 0.55, 3.85, 0.95, 0.47, 0.12).box('primary', 5.7, 0.65, 1.85, 0.75, 0.37, 0.14, 0.1);
  L.text('onPrimary', 'Month', 6.62, 1.03, 0.34, { lift: 0.24, align: 'center' }).text('text', 'Week', 8.48, 1.03, 0.34, { lift: 0.12, align: 'center' });
  // avatars et pastille
  ['violet', 'blue', 'orange'].forEach((c, i) => L.disc(c, 6.1 + i * 0.75, 2.35, 0.48, 0.14 + i * 0.07));
  L.disc('primary', 8.9, 2.35, 0.42, 0.2).text('onPrimary', '9', 8.9, 2.35, 0.42, { lift: 0.2, align: 'center', weight: 600 });
  // interrupteur, champ
  L.box('primary', 0.55, 3.55, 1.9, 0.98, 0.49, 0.16).disc('panel', 1.96, 4.04, 0.37, 0.18, 0.1);
  L.box('panel', 2.95, 3.55, 6.5, 0.98, 0.3, 0.1).text('muted', 'Search', 3.35, 4.04, 0.38, { lift: 0.1 });
  L.disc('muted', 8.9, 4.04, 0.14, 0.06, 0.1);
  // boutons
  L.box('primary', 0.55, 5.2, 4.4, 1.4, 0.7, 0.34);
  L.text('onPrimary', '→  Button  →', 2.75, 5.9, 0.54, { lift: 0.34, align: 'center', weight: 600 });
  L.disc('raised', 6.0, 5.9, 0.68, 0.24).text('text', '→', 6.0, 5.88, 0.56, { lift: 0.24, align: 'center', weight: 600 });
  L.text('text', 'Button', 7.15, 5.86, 0.52, { weight: 600 }).box('text', 7.2, 6.2, 1.72, 0.05, 0.02, 0.03);
}

function screen(L) {
  // navigation latérale
  L.box('panel', 0.25, 0.25, 0.85, 6.7, 0.28, 0.1).box('primary', 0.33, 0.95, 0.69, 0.69, 0.2, 0.2, 0.04);
  L.box('onPrimary', 0.57, 1.2, 0.21, 0.21, 0.05, 0.05, 0.22);
  for (let i = 0; i < 5; i++) L.box('muted', 0.56, 1.98 + i * 0.62, 0.24, 0.24, 0.07, 0.05, 0.08);
  L.disc('violet', 0.675, 6.5, 0.24, 0.08, 0.08);
  // en-tête
  L.text('text', 'Dashboard', 1.4, 0.68, 0.5, { weight: 600 });
  L.box('panel', 7.0, 0.36, 1.35, 0.62, 0.31, 0.1).box('panel', 8.45, 0.36, 1.3, 0.62, 0.31, 0.1);
  L.disc('muted', 7.35, 0.67, 0.1, 0.05, 0.08).box('muted', 7.6, 0.63, 0.5, 0.08, 0.04, 0.03, 0.08);
  L.disc('primary', 8.8, 0.67, 0.14, 0.08, 0.08).box('muted', 9.05, 0.63, 0.45, 0.08, 0.04, 0.03, 0.08);
  // planning du jour
  L.box('panel', 1.35, 1.2, 4.35, 3.3, 0.26, 0.1).text('text', 'Daily schedule', 1.62, 1.55, 0.29, { lift: 0.1, weight: 600 });
  [['orange', 'orange'], ['orange', 'blue'], ['violet', 'orange'], ['violet', 'violet']].forEach((row, r) => row.forEach((c, i) => {
    const x = 1.55 + i * 2.02, y = 1.86 + r * 0.63;
    L.box(c + 'Bg', x, y, 1.92, 0.54, 0.07, 0.07, 0.09).trim(c, x, y, 0.08, 0.54, 0.03, 0.12, 0.09);
    L.text(c, ['12:15', '13:00', '17:30', '18:30'][r], x + 0.17, y + 0.17, 0.17, { lift: 0.16 }).text('text', r > 1 ? 'WOD RX' : 'WOD', x + 0.17, y + 0.38, 0.17, { lift: 0.16 });
    L.box('muted', x + 1.42, y + 0.23, 0.34, 0.06, 0.03, 0.02, 0.16);
  }));
  // podium : le classement prend du volume
  L.box('panel', 5.9, 1.2, 3.85, 3.3, 0.26, 0.1).text('text', 'Always in', 6.17, 1.55, 0.29, { lift: 0.1, weight: 600 });
  [['faded', 0.42, '2'], ['primary', 0.78, '1'], ['highlighted', 0.28, '3']].forEach(([c, h, n], i) => {
    const x = 6.2 + i * 1.12;
    L.box(c, x, 2.35, 1.02, 1.0, 0.14, h, 0.09).text(c === 'faded' ? 'onFaded' : 'onPrimary', n, x + 0.51, 2.85, 0.42, { lift: 0.09 + h, align: 'center', weight: 600 });
    L.box('text', x + 0.2, 3.68, 0.62, 0.08, 0.04, 0.03, 0.08).box('muted', x + 0.32, 3.9, 0.38, 0.07, 0.03, 0.03, 0.08);
  });
  // KPI : la barre où aboutit le fil
  L.box('panel', 1.35, 4.7, 4.35, 2.25, 0.26, 0.1).text('text', 'KPI', 1.62, 4.98, 0.29, { lift: 0.1, weight: 600 });
  L.box('track', 1.62, 5.6, 3.8, 0.34, 0.17, 0.05, 0.08).trim('primary', 1.62, 5.6, 2.35, 0.34, 0.17, 0.26, 0.08);
  L.box('track', 1.62, 6.3, 3.8, 0.34, 0.17, 0.05, 0.08).trim('faded', 1.62, 6.3, 3.55, 0.34, 0.17, 0.16, 0.08);
  // essais et drop-in
  L.box('panel', 5.9, 4.7, 3.85, 2.25, 0.26, 0.1).text('text', 'Trial & drop in', 6.17, 5.05, 0.29, { lift: 0.1, weight: 600 });
  ['1111 11 ', ' 11 11  '].forEach((s, r) => { for (let i = 0; i < 7; i++) {
    const on = s[i] === '1';
    L.disc(on ? 'primary' : 'track', 6.4 + i * 0.475, 5.72 + r * 0.66, on ? 0.17 : 0.09, on ? 0.18 : 0.04, 0.08);
  } });
}

/* --- Fil lumineux entre deux couches (la courbe est calculée dans le shader) --- */
function thread(from, to, order, strength) {
  const g = new CylinderGeometry(0.2, 0.2, 1, 16, 36, true); g.translate(0, 0.5, 0);
  const m = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uA: { value: from }, uB: { value: to }, uColor: { value: new Color() }, uTime: { value: 0 }, uBurst: { value: -1 }, uPower: { value: strength } },
    vertexShader: `uniform vec3 uA, uB; varying float vT, vFace;
      void main() {
        float t = position.y; vT = t;
        vec3 p = vec3(mix(uA.x, uB.x, smoothstep(0.0, 1.0, t)), mix(uA.y, uB.y, t), mix(uA.z, uB.z, smoothstep(0.0, 1.0, t)));
        vec2 slope = (uB.xz - uA.xz) * 6.0 * t * (1.0 - t);
        vec3 dir = normalize(vec3(slope.x, uB.y - uA.y, slope.y) + 1e-4);
        vec3 n1 = normalize(cross(dir, vec3(0.31, 0.0, 0.95))), n2 = cross(n1, dir);
        vec3 n = normalize(n1 * normal.x + n2 * normal.z);
        vec4 mv = modelViewMatrix * vec4(p + n1 * position.x + n2 * position.z, 1.0);
        // regard ramené perpendiculairement au fil : même éclat quel que soit son angle
        vec3 axis = normalize(normalMatrix * dir), eye = normalize(-mv.xyz);
        eye = normalize(eye - axis * dot(eye, axis));
        vFace = abs(dot(normalize(normalMatrix * n), eye));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uBurst, uPower; varying float vT, vFace;
      void main() {
        float core = smoothstep(0.965, 0.992, vFace), halo = pow(vFace, 5.0);
        float pulse = pow(1.0 - abs(fract(vT * 0.5 - uTime * 0.28) - 0.5) * 2.0, 14.0);
        float burst = uBurst < 0.0 ? 0.0 : smoothstep(0.4, 0.0, abs(vT - uBurst));
        float a = core * 0.95 + halo * 0.3 + (pulse * 0.9 + burst * 2.4) * (halo * 0.6 + core);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), clamp(0.35 + pulse + burst, 0.0, 1.0) * core * 0.7), a * uPower);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order;
  return mesh;
}

export async function mount(hero, { still = false } = {}) {
  await fontsReady();
  const canvas = hero.querySelector('[data-x3d-canvas]');
  const renderer = createRenderer(canvas);
  const scene = new Scene(), camera = new PerspectiveCamera(20, 1, 10, 120);
  scene.environment = studio(renderer, [
    { pos: [0, 9, 2], size: [9, 7], color: '#ffffff', power: 3.2 },
    { pos: [-9, 3, 5], size: [5, 6], color: '#c9d0ff', power: 3.4 },
    { pos: [9, 2, 3], size: [3, 7], color: '#ffffff', power: 3 },
    { pos: [0, 2.5, -10], size: [14, 3], color: '#aab2e6', power: 0.5 }
  ]);
  const key = new DirectionalLight('#ffffff', 1.5); key.position.set(-4, 9, 5); scene.add(key);
  scene.add(new HemisphereLight('#cfd6ff', '#14162a', 0.55));

  const stack = new Group(); scene.add(stack);
  const atlas = new TextAtlas();
  const layers = [primitives, tokens, components, screen].map((fill, i) => {
    const l = new Layer(i, atlas, { glass: i < 2 }); fill(l); l.build(renderer); stack.add(l.group); return l;
  });

  /* Points de passage du fil : pastille primary, token primary, bouton, barre de KPI */
  const pt = (x, y) => new Vector3(x - W / 2, 0, y - H / 2);
  const route = [pt(6.8, 5.2), pt(1.22, 5.82), pt(2.75, 5.9), pt(2.8, 5.77)];
  const side = [pt(1.2, 1.75), pt(1.0, 1.75), pt(6.0, 5.9), pt(7.8, 2.8)]; // neutral, en retrait
  layers.forEach((l, i) => l.wave.uOrigin.value.set(route[i].x, route[i].z));
  const threads = [];
  for (const [r, strength] of [[route, 1], [side, 0.28]]) for (let i = 0; i < 3; i++) {
    const m = thread(r[i].clone(), r[i + 1].clone(), i ? i * 10 + 6 : 14, strength); // le premier fil se lit à travers le verre
    m.userData = { i, main: strength === 1 }; stack.add(m); threads.push(m);
  }

  /* --- Thème --- */
  let theme = null, waveT = 9, touched = false;
  const threadFrom = new Color(), threadTo = new Color();
  function setTheme(name, instant = false) {
    if (name === theme || !THEMES[name]) return;
    theme = name;
    const p = palette(name);
    layers.forEach(l => l.retarget(p, instant));
    threadFrom.copy(threadTo); threadTo.set(p.colors.primary);
    if (instant) threadFrom.copy(threadTo);
    waveT = instant ? 9 : 0;
    const input = hero.querySelector(`[data-x3d-theme][value="${name}"]`);
    if (input) input.checked = true;
  }
  hero.querySelectorAll('[data-x3d-theme]').forEach(i => i.addEventListener('change', () => { touched = true; setTheme(i.value); }));
  setTheme('owner-dark', true);
  layers.forEach(l => l.mats.forEach(({ u }) => { u.uFrom.value.copy(u.uTo.value); u.uA.value.x = u.uA.value.y; }));

  /* --- Mise en page --- */
  const track = hero.closest('[data-x3d-track]'), content = hero.querySelector('.hero-content');
  const legend = [...hero.querySelectorAll('[data-x3d-layer]')].map(el => ({ el, layer: layers[+el.dataset.x3dLayer], line: el.querySelector('.x3d-legend__line'), out: 0, over: false }));
  legend.forEach(r => {
    r.el.addEventListener('pointerenter', () => { r.over = true; });
    r.el.addEventListener('pointerleave', () => { r.over = false; });
  });
  let vw = 1, vh = 1, left = 0;
  function resize() {
    vw = hero.clientWidth; vh = hero.clientHeight;
    left = content ? content.getBoundingClientRect().left - hero.getBoundingClientRect().left : 0;
    hero.style.setProperty('--x3d-left', left + 'px');
    renderer.setSize(vw, vh, false); camera.aspect = vw / vh;
  }
  new ResizeObserver(resize).observe(hero); resize();

  const pointer = new Vector2(), look = new Vector2();
  if (!still) window.addEventListener('pointermove', e => pointer.set(e.clientX / vw * 2 - 1, e.clientY / vh * 2 - 1), { passive: true });
  const target = () => {
    if (!track) return 0;
    const span = track.offsetHeight - vh;
    return span > 1 ? clamp(-track.getBoundingClientRect().top / span) : 0;
  };

  const v = new Vector3(), ELEV = 0.50, DIST = 60;
  let progress = still ? 0 : target(), intro = still ? 1 : 0;
  function draw(dt, time) {
    progress = still ? progress : damp(progress, target(), 7, dt);
    intro = still ? 1 : Math.min(1, intro + dt / 1.6);
    const p = progress, arrive = 1 - Math.pow(1 - intro, 4);
    const open = 0.17 * arrive + 0.83 * smooth(0.02, 0.62, p), move = smooth(0.0, 0.55, p);

    /* cadrage : l'objet vit à droite du titre, puis se recentre en s'ouvrant */
    const gap = lerp(0.24, 3.05, open), total = gap * 3;
    const pxClosed = (vw * 0.405) / 12.4, pxOpen = Math.min((vw * 0.5) / 12.4, (vh * 0.86) / (total * Math.cos(ELEV) + 12.6 * Math.sin(ELEV) + 0.9));
    const px = lerp(pxClosed, pxOpen, move) * lerp(0.92, 1, arrive);
    camera.fov = 20; camera.zoom = px * 2 * Math.tan(10 * Math.PI / 180) * DIST / vh;
    camera.setViewOffset(vw, vh, -vw * (lerp(0.757, 0.68, move) - 0.5), -vh * (lerp(0.52, 0.5, move) - 0.5), vw, vh);
    look.x = damp(look.x, pointer.x, 4, dt); look.y = damp(look.y, pointer.y, 4, dt);
    const el = ELEV - look.y * 0.05;
    camera.position.set(0, Math.sin(el) * DIST, Math.cos(el) * DIST); camera.lookAt(0, 0, 0);
    stack.rotation.y = 0.62 + look.x * 0.1 + (1 - arrive) * 0.7;

    /* couches */
    layers.forEach((l, i) => {
      const bob = still ? 0 : Math.sin(time * 0.9 + i * 1.1) * 0.045 * (0.4 + open);
      l.group.position.y = i * gap - total / 2 + bob;
      const rise = i === 3 ? 1 : smooth(0.1, 0.55, open);
      l.content.scale.y = lerp(0.12, 1, rise); l.content.position.y = THICK * (1 - l.content.scale.y);
      l.shade.material.opacity = 0.9 * rise;
    });

    /* onde de thème : elle monte de couche en couche */
    waveT += dt;
    layers.forEach((l, i) => { const t = (waveT - i * 0.42) / 0.95; l.wave.uFront.value = t <= 0 ? 0 : t >= 1 ? 99 : t * t * 13 + 0.05; });
    threads.forEach(m => {
      const { i, main } = m.userData, u = m.material.uniforms, a = layers[i].group.position, b = layers[i + 1].group.position;
      u.uA.value.y = a.y + THICK + 0.2; u.uB.value.y = b.y;
      const r = main ? route : side;
      u.uA.value.x = r[i].x + a.x; u.uB.value.x = r[i + 1].x + b.x;
      u.uTime.value = time - i * 0.35;
      const t = (waveT - i * 0.42 - 0.05) / 0.42;
      u.uBurst.value = main && t > -0.4 && t < 1.4 ? t : -9;
      u.uColor.value.copy(main ? (t > 0.4 ? threadTo : threadFrom) : v3c).lerp(white, main ? 0.12 : 0);
    });

    /* texte du hero et légende */
    if (content) {
      const o = 1 - smooth(0.04, 0.24, p);
      content.style.opacity = o.toFixed(3); content.style.visibility = o < 0.01 ? 'hidden' : '';
      content.style.translate = `0 ${(-40 * (1 - o)).toFixed(1)}px`;
    }
    stack.updateMatrixWorld(); camera.updateMatrixWorld();
    legend.forEach((r, k) => {
      r.out = damp(r.out, r.over && open > 0.9 ? 1 : 0, 8, dt); r.layer.group.position.x = -r.out * 0.9;
      r.layer.edge.material.opacity = 0.38 + r.out * 0.6;
      const o = smooth(0.4 + k * 0.04, 0.6 + k * 0.04, p);
      v.set(-W / 2 + r.layer.group.position.x, r.layer.group.position.y, -H / 2 + 0.4).applyMatrix4(stack.matrixWorld).project(camera);
      const x = (v.x + 1) / 2 * vw, y = (1 - v.y) / 2 * vh;
      r.el.style.opacity = o.toFixed(3); r.el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      r.el.style.transform = `translate(${left}px, ${y.toFixed(1)}px)`;
      r.line.style.width = Math.max(0, (x - left - 6) * o).toFixed(1) + 'px';
    });
    hero.classList.toggle('is-open', p > 0.4);

    /* première ouverture complète : on montre l'onde une fois, sauf si le visiteur a déjà choisi */
    if (!still && !touched && p > 0.72) { touched = true; setTheme('athlete-dark'); }
    renderer.render(scene, camera);
  }
  const white = new Color('#ffffff'), v3c = new Color('#7e8cff');

  if (!still) createLoop(hero, renderer, draw);
  hero.classList.add('is-ready');
  return { setTheme, render(p, t = 1, wave) { progress = p; if (wave !== undefined) waveT = wave; draw(0.016, t); }, renderer };
}
