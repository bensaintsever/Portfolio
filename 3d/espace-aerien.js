/* ============================================================
   L'espace aérien (étude ENAC), sur données réelles
   - secteur de Toulouse-Blagnac : relief, eau, villes, volumes
     publiés et vols enregistrés (3d/toulouse.json, voir SOURCES.md) ;
   - le simulateur rejoue la remise de gaz de la maquette papier ;
   - un avion du trafic suit son enregistrement, jusqu'à ce qu'on
     lui donne un cap, un niveau ou une vitesse ;
   - la timeline s'enroule en cercle pour rejouer l'arbitrage ;
   - deux vues : Radar (le secteur, de nuit) et Cockpit (le Navigation
     Display), rejoint en plongeant vers l'avion.
   Repère : nord = -z, est = +x, altitude = +y. Étiquettes, messages
   et réglages sont du HTML : nets et utilisables au clavier.
   ============================================================ */
import {
  Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, BufferGeometry, BufferAttribute, PlaneGeometry, CylinderGeometry, TorusGeometry, SphereGeometry,
  LatheGeometry, ExtrudeGeometry, BoxGeometry, Shape, MeshBasicMaterial, MeshStandardMaterial, TextureLoader, Vector2, Vector3, Object3D
} from './three.min.js';
import { clamp, lerp, smooth, damp, merge, studio, createRenderer, createLoop, fontsReady } from './kit.js';
import { rendus, ink, inked, box, RAD, MAG, U, F } from './espace-rendus.js';

const FAST = 15;                                      // temps accéléré 15 fois
const turn = (a, b) => ((b - a + 540) % 360) - 180;   // plus court chemin entre deux caps
const three = h => String(Math.round((h + 720) % 360) || 360).padStart(3, '0');
/* Les vols enregistrés portent les indicatifs des maquettes ; début en secondes réelles dans la boucle */
const TRAFFIC = [{ id: 'SAB3666', vol: 'SAVAN10', from: -27 }, { id: 'SAB5854', vol: 'SAVAN06', from: -120 }, { id: 'LB772TF', vol: 'SAVAN09', from: 505 }];
/* Chaque message tombe juste avant ce que l'avion fait vraiment (« on » : fréquence écoutée par le simulateur à cet instant).
   text : ce qu'on entend, en anglais ({me} = l'avion du simulateur) ; fr / en : la même chose, dite simplement au visiteur. */
const MESSAGES = [
  { t: 0.045, from: 'APPROACH', f: '121.105', to: 'sim', on: 1, text: '{me}, turn left heading 260, reduce speed 180 knots.', fr: "{me} ralentit et tourne vers l'axe de la piste.", en: '{me} slows down and turns towards the runway.' },
  { t: 0.16, from: 'ATIS', f: '123.130', text: 'Toulouse Blagnac, information Charlie, runway in use 14.', fr: 'Bulletin enregistré : la piste 14 est en service.', en: 'Recorded bulletin: runway 14 is in use.' },
  { t: 0.29, from: 'SAB5854', f: '118.105', to: 'TOWER', text: 'Runway 14 left, cleared to land, SAB5854.', fr: "SAB5854 confirme qu'il se pose, devant {me}.", en: 'SAB5854 confirms it is landing, ahead of {me}.' },
  { t: 0.395, from: 'APPROACH', f: '121.105', to: 'SAB3666', on: 1, text: 'SAB3666, turn left heading 260, number 2 behind {me}.', fr: 'SAB3666 tourne à son tour, derrière {me}.', en: 'SAB3666 turns in as well, behind {me}.' },
  { t: 0.485, from: 'APPROACH', f: '121.105', to: 'sim', on: 1, text: '{me}, contact Tower 118.105.', fr: '{me} passe avec la tour pour se poser.', en: '{me} switches to the tower to land.' },
  { t: 0.605, from: 'TOWER', f: '118.105', to: 'sim', on: 1, text: '{me}, go around, vehicle on the runway.', fr: 'Un véhicule est sur la piste : {me} remet les gaz.', en: 'A vehicle is on the runway: {me} goes around.' },
  { t: 0.685, from: 'APPROACH', f: '121.105', to: 'sim', on: 1, text: '{me}, turn left heading 027, climb 3000 feet.', fr: '{me} remonte et fait le tour pour se représenter.', en: '{me} climbs and circles back for another try.' },
  { t: 0.87, from: 'LB772TF', f: '125.180', to: 'APPROACH', text: 'LB772TF, passing 4800 feet, climbing.', fr: 'LB772TF quitte Toulouse et continue de monter.', en: 'LB772TF leaves Toulouse and keeps climbing.' }
];
const ALPHA = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
const letters = w => [...w].map(k => (/\d/.test(k) ? k : ALPHA[k.charCodeAt(0) - 65])).join(' ');
/* Lecture à la radio : chiffres un par un, « decimal », alphabet aéronautique */
const spoken = t => t.replace(/\bSAB(?=\d)/g, 'Sabena ').replace(/\bSIMU?(?=\d)/g, 'Sim ').replace(/\bLB772TF\b/g, letters)
  .replace(/\b(\d)000\b/g, '$1 thousand').replace(/\b(\d)(\d)00 feet/g, '$1 thousand $2 hundred feet').replace(/(\d)\.(\d)/g, '$1 decimal $2').replace(/\d{2,}/g, n => [...n].join(' '));

/* --- Avion : fuselage, voilure en flèche, empennage, réacteurs. Nez vers -z. --- */
function airliner() {
  const body = new LatheGeometry([[0.001, 0.5], [0.024, 0.488], [0.046, 0.455], [0.058, 0.4], [0.059, -0.18], [0.05, -0.32], [0.028, -0.44], [0.008, -0.5]].map(([r, y]) => new Vector2(r, y)).reverse(), 18); body.rotateX(-Math.PI / 2);
  const wing = (span, root, tip, sweep, z, y, t) => [-1, 1].map(s => { const f = new Shape(); f.moveTo(0, 0); f.lineTo(s * span, sweep); f.lineTo(s * span, sweep + tip); f.lineTo(0, root); f.closePath(); const g = new ExtrudeGeometry(f, { depth: t, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, y, z); return g; });
  const fin = new Shape(); fin.moveTo(0, 0); fin.lineTo(0.15, 0.2); fin.lineTo(0.22, 0.2); fin.lineTo(0.19, 0); fin.closePath();
  const tail = new ExtrudeGeometry(fin, { depth: 0.014, bevelEnabled: false }); tail.translate(0, 0, -0.007); tail.rotateY(-Math.PI / 2); tail.translate(0, 0.04, 0.27);
  const pods = [-1, 1].map(s => { const g = new CylinderGeometry(0.028, 0.022, 0.13, 12); g.rotateX(-Math.PI / 2); g.translate(s * 0.17, -0.05, -0.06); return g; });
  return merge([body, ...wing(0.52, 0.19, 0.07, 0.25, -0.13, -0.008, 0.018), ...wing(0.19, 0.1, 0.05, 0.1, 0.35, 0.02, 0.012), tail, ...pods]);
}
/* Symboles du ND : l'avion en croix, le trafic en losange */
const cross = () => merge([[0.07, 0.95, 0.02], [0.8, 0.07, -0.1], [0.34, 0.06, 0.4]].map(([w, d, z]) => { const g = new BoxGeometry(w, 0.05, d); g.translate(0, 0, z); return g; }));
const diamond = () => { const g = new CylinderGeometry(0.001, 0.2, 0.3, 4), h = new CylinderGeometry(0.2, 0.001, 0.3, 4); g.translate(0, 0.15, 0); h.translate(0, -0.15, 0); return merge([g, h]); };

/* Traînée : un ruban à plat (vu de dessus) et un rideau jusqu'au sol (vu de côté) */
class Trail {
  constructor(color, n = 54) {
    this.n = n; this.pos = new Float32Array(n * 12); this.a = new Float32Array(n * 4); const idx = [];
    for (let i = 0; i < n - 1; i++) for (const o of [0, 2]) { const p = i * 4 + o, q = p + 4; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(this.pos, 3)); g.setAttribute('a', new BufferAttribute(this.a, 1)); g.setIndex(idx);
    this.mesh = new Mesh(g, ink(color)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  draw(list, width, curtain = 0, power = 1.3, k = 1) { // points du plus proche au plus lointain
    const { n, pos, a } = this, m = list.length;
    for (let i = 0; i < n; i++) {
      const j = Math.min(i, m - 1), p = list[j], q = list[Math.min(j + 1, m - 1)], o = list[Math.max(0, j - 1)];
      let dx = o[0] - q[0], dz = o[2] - q[2]; const l = Math.hypot(dx, dz) || 1; dx = dx / l * width; dz = dz / l * width;
      pos.set([p[0] - dz, p[1], p[2] + dx, p[0] + dz, p[1], p[2] - dx, p[0], p[1], p[2], p[0], 0.05, p[2]], i * 12);
      const f = i >= m ? 0 : k * (1 - i / m) ** power; a.set([f, f, f * curtain, 0], i * 4);
    }
    this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.a.needsUpdate = true;
  }
}

/* Vol enregistré : points toutes les 8 s [est, nord, altitude/10, vitesse], interpolés sans à-coups */
function sampler(list, loop) {
  const n = list.length, at = i => list[loop ? (i % n + n) % n : clamp(i, 0, n - 1)];
  const cr = (k, i, f) => { const a = at(i - 1)[k], b = at(i)[k], c = at(i + 1)[k], d = at(i + 2)[k]; return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
  return s => { const v = s / 8, i = Math.floor(v), f = v - i; return { x: cr(0, i, f) / 100 * U, z: -cr(1, i, f) / 100 * U, alt: cr(2, i, f) * 10, kt: cr(3, i, f) }; };
}

/* Chaque vue : inclinaison de la caméra (0 = à la verticale) et habillage */
const VIEWS = { radar: [0, 'nuit'], cockpit: [1, 'cockpit'] };

export async function mount(root, { still = false } = {}) {
  const here = f => new URL(f, import.meta.url).href, load = f => new TextureLoader().loadAsync(here(f));
  const [data, sol, relief] = await Promise.all([fetch(here('toulouse.json')).then(r => r.json()), load('toulouse-sol.webp'), load('toulouse-relief.webp'), fontsReady()]);
  sol.anisotropy = 8;
  const T = data.duree, $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const canvas = $('[data-air-canvas]'), labels = $('[data-air-labels]'), time = $('[data-air-time]'), said = $('[data-air-said]'), live = $('[data-air-live]'), panel = $('[data-air-panel]'), handle = $('[data-air-handle]'), shareOut = $('[data-air-share]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, ME = root.dataset.airOwn || 'SIMU01', FR = document.documentElement.lang !== 'en';
  const renderer = createRenderer(canvas), scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.5, 200);
  scene.environment = studio(renderer, [{ pos: [0, 9, 0], size: [12, 12], color: '#dfe4ff', power: 1.5 }, { pos: [-8, 3, 5], size: [6, 8], color: '#a78bff', power: 1.8 }, { pos: [9, 3, 3], size: [6, 7], color: '#ffffff', power: 1.5 }], 0x10121a);

  /* Hauteur du sol, pour poser les tiges */
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(relief.image, 0, 0, 256, 256); const px = cx.getImageData(0, 0, 256, 256).data;
  const soil = (x, z) => { const i = clamp(Math.round((x / 20 + 0.5) * 255), 0, 255), j = clamp(Math.round((z / 20 + 0.5) * 255), 0, 255); return (70 + px[(j * 256 + i) * 4] / 255 * 290) * 3.28084 * F; };

  /* --- Avions : l'état ne dépend pas de l'habillage --- */
  const tag = (id, own) => { const b = document.createElement(own ? 'span' : 'button'); b.className = 'air__tag' + (own ? ' is-own' : ''); if (!own) { b.type = 'button'; b.setAttribute('aria-pressed', 'false'); } b.innerHTML = '<i></i><b></b><i></i>'; b.children[1].textContent = id; labels.append(b); return b; };
  const planes = TRAFFIC.map(t => { const list = data.vols[t.vol]; return { ...t, at: sampler(list), dur: (list.length - 1) * 8, free: false, seen: 0, hist: [], stamp: 0, roll: 0, el: tag(t.id) }; });
  const own = { at: sampler(data.simulateur, true), roll: 0, seen: 1, el: tag(ME, true) };
  const heading = (at, s) => { const a = at(s - 3), b = at(s + 3); return (Math.atan2(b.x - a.x, a.z - b.z) / RAD + 360) % 360; };
  const age = (p, c) => { const s = ((c * T - p.from) % T + T) % T; return s <= p.dur ? s : -1; };
  let clock = 0, now = 0, picked = null, look = null, stage = null, world = null, name = '';
  const suits = {}; // un habillage construit reste en mémoire : on y revient sans attendre

  /* --- Habillage : tout ce qui change d'une vue à l'autre --- */
  const shape = airliner(), obj = new Object3D(), DOTS = 26; let rose, arrow, wave, halo, van;
  function dress(color, model, size, lamps) {
    const g = new Group(), body = new Group(), mesh = new Mesh(model, new MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1, emissive: color, emissiveIntensity: look.symbols ? 0.85 : 0.08 })); mesh.scale.setScalar(size); body.add(mesh); g.add(body);
    if (lamps) for (const s of [-1, 1]) { const l = new Mesh(new SphereGeometry(0.035, 8, 6), new MeshBasicMaterial({ color: s < 0 ? '#ff4a42' : '#3dea84' })); l.position.set(s * 0.52 * size, 0, 0.16 * size); body.add(l); }
    const rod = new CylinderGeometry(look.stem, look.stem, 1, 6); rod.translate(0, 0.5, 0); const line = inked(rod, look.line, 0.75), r = new TorusGeometry(0.12, look.stem * 1.2, 6, 28); r.rotateX(Math.PI / 2); const drop = inked(r, look.line, 0.9);
    world.add(g, line, drop); return { g, body, mesh, line, drop };
  }
  function build(n) {
    stage = new Group(); world = new Group(); stage.add(world); look = rendus[n]({ data, sol, relief, world, scene: stage });
    const model = look.symbols ? diamond() : shape, S = { stage, world, look };
    S.planes = planes.map(() => { const d = dress(look.paint, model, look.scale, look.lamps); d.trail = new Trail(look.trail); d.lead = new Trail(look.line, 4); world.add(d.trail.mesh, d.lead.mesh); return d; });
    S.own = dress(look.own, look.symbols ? cross() : shape, look.scale * (look.symbols ? 1.25 : 1.4), look.lamps); S.own.route = new Trail(look.ahead, 110); world.add(S.own.route.mesh); S.own.trail = look.behind ? new Trail(look.behind, 90) : null; if (S.own.trail) world.add(S.own.trail.mesh);
    const ring = new TorusGeometry(1.1, look.stem * 1.3, 6, 72); ring.rotateX(Math.PI / 2); const parts = [ring]; for (let d = 0; d < 360; d += 15) { const l = d % 45 ? 0.07 : 0.14, g = new PlaneGeometry(0.02, l); g.rotateX(-Math.PI / 2); g.translate(0, 0, -1.1 + l / 2); g.rotateY(-d * RAD); parts.push(g); }
    const needle = new PlaneGeometry(0.03, 0.68); needle.rotateX(-Math.PI / 2); needle.translate(0, 0, -0.76); S.rose = new Group(); S.arrow = inked(needle, look.on, 1); S.rose.add(inked(merge(parts), look.on, 0.9), S.arrow); world.add(S.rose);
    S.wave = new InstancedMesh(new SphereGeometry(0.045, 8, 6), new MeshBasicMaterial({ color: look.radio, transparent: true, depthWrite: false }), DOTS); S.wave.frustumCulled = false; const hush = new TorusGeometry(1, 0.012, 6, 96); hush.rotateX(Math.PI / 2); S.halo = inked(hush, look.radio, 1); S.halo.position.set(0, 0.32, 0); world.add(S.wave, S.halo);
    const [ax, ay, bx, by] = data.seuils[0], spot = new SphereGeometry(0.15, 16, 10), pulse = new TorusGeometry(1, 0.06, 6, 48); pulse.rotateX(Math.PI / 2); S.van = new Group(); S.van.position.set((ax * 0.6 + bx * 0.4) * U, 0.4, -(ay * 0.6 + by * 0.4) * U); S.van.add(inked(spot, '#ff4766', 1), inked(pulse, '#ff4766', 0.9)); S.van.visible = false; world.add(S.van);
    return S;
  }
  function wear(n) {
    if (stage) scene.remove(stage);
    const S = suits[n] ||= build(n); ({ stage, world, look, rose, arrow, wave, halo, van } = S); planes.forEach((p, i) => Object.assign(p, S.planes[i])); Object.assign(own, S.own);
    name = n; scene.add(stage); renderer.toneMappingExposure = look.exposure; scene.environmentIntensity = 0.9;
    const w = look.win; box.value.set(w ? -w : -99, w || 99, w ? -w : -99, w || 99); root.classList.toggle('is-nd', !!w); paint();
  }
  const paint = () => { for (const q of planes) { const on = q === picked, c = on ? look.on : look.trail; q.mesh.material.color.set(on ? look.chosen : look.paint); q.mesh.material.emissive.set(on ? look.chosen : look.paint); q.trail.mesh.material.uniforms.c.value.set(c); for (const m of [q.line, q.drop, q.lead.mesh]) m.material.uniforms.c.value.set(on ? look.on : look.line); q.el.classList.toggle('is-on', on); q.el.setAttribute('aria-pressed', on); } };

  /* --- Avion choisi --- */
  const out = Object.fromEntries($$('[data-air-out]').map(e => [e.dataset.airOut, e]));
  const fill = () => { panel.hidden = !picked; if (!picked) return; const p = picked, t = { id: p.id, h: three((p.free ? p.to : p.h) - MAG) + '°', fl: (Math.round((p.free ? p.alt2 : p.alt) / 100) * 100).toLocaleString(FR ? 'fr-FR' : 'en-GB') + ' ft', kt: Math.round(p.free ? p.kt2 : p.kt) + ' kt' }; for (const k in out) if (out[k] && out[k].textContent !== t[k]) out[k].textContent = t[k]; };
  const select = p => { picked = p; paint(); fill(); };
  const take = p => { if (!p.free) { p.free = true; p.to = p.h; p.alt2 = p.alt; p.kt2 = p.kt; } }; // l'avion quitte son enregistrement
  planes.forEach(p => p.el.addEventListener('click', () => select(p)));
  $$('[data-air-step]').forEach(b => b.addEventListener('click', () => {
    if (!picked) return; const p = picked, [k, d] = b.dataset.airStep.split(':'); take(p);
    if (k === 'h') p.to = (p.to + +d + 360) % 360; if (k === 'fl') p.alt2 = clamp(p.alt2 + d * 100, 1500, 9500); if (k === 'kt') p.kt2 = clamp(p.kt2 + +d, 120, 300);
    if (calm) { p.h = p.to; p.alt = p.alt2; p.kt = p.kt2; frame(0, now); } fill();
  }));

  /* --- Vue et forme de la timeline --- */
  let band = 92, current = 'radar', suitTo = 'nuit', dive = 0, view = calm ? 0 : 1, viewTo = view, // la scène s'ouvre inclinée, puis se redresse en radar
    bend = 0, bendTo = 0, az = 0, azTo = 0, W = 1, H = 1, narrow = false, dragHead = false, spin = null, tested = '', dip = 0;
  const redraw = () => { if (calm) frame(0, now); };
  $$('[data-air-view]').forEach(i => i.addEventListener('change', () => { show(i.value); redraw(); }));
  $$('[data-air-shape]').forEach(i => i.addEventListener('change', () => { bendTo = i.value === 'circle' ? 1 : 0; if (calm) bend = bendTo; root.classList.toggle('is-circle', !!bendTo); redraw(); }));
  /* Changer d'habillage : la caméra plonge vers l'avion du simulateur, l'image s'éteint, puis on ressort dans l'autre */
  const swap = () => { wear(suitTo); viewTo = VIEWS[current][0]; view = calm ? viewTo : 1; az = azTo = 0; };
  function show(next, cut) {
    current = next; suitTo = VIEWS[next][1]; $$('[data-air-view]').forEach(i => { i.checked = i.value === next; });
    if (suitTo !== name) { if (calm || cut) swap(); else viewTo = 1; } else viewTo = VIEWS[next][0];
    if (calm || cut) view = viewTo;
  }

  /* --- Messages --- */
  const msgs = MESSAGES.map(m => { const b = document.createElement('button'); b.type = 'button'; b.className = 'air__msg' + (m.on ? ' is-freq' : ''); const put = t => t.replaceAll('{me}', ME), plain = put(FR ? m.fr : m.en); b.textContent = m.from; b.setAttribute('aria-label', `${m.from}, ${plain}`); time.append(b); return { ...m, plain, text: put(m.text), el: b, src: planes.find(p => p.id === m.from), dst: planes.find(p => p.id === m.to) }; });
  let call = null, heard = null, eyed = false, seek = null, hold = 0, pace = FAST, last = 0; // seek : trajet du curseur ; hold : temps restant en vitesse réelle, pendant qu'on parle
  const wavePath = m => { call = { t: 0, src: m.src, dst: m.to === 'sim' ? own : m.dst, all: !m.to }; };
  const ahead = m => (slide && !bendTo ? within(m.t - clock, edge()) : m.t - clock); // chemin jusqu'au message, tel qu'on le voit
  function fire(m) {
    heard = m;
    said.innerHTML = '<b></b><span></span><q lang="en"></q>'; said.firstChild.textContent = `${m.from} ${m.f}${m.to ? ' → ' + (m.to === 'sim' ? ME : m.to) : ''}`; said.children[1].textContent = m.plain; said.lastChild.textContent = m.text; said.classList.toggle('is-freq', !!m.on); msgs.forEach(q => q.el.classList.toggle('is-now', q === m));
    wavePath(m);
  }
  /* Clic : le curseur rejoint le moment du message, on l'entend en vitesse réelle, puis l'avion exécute */
  function play(m) {
    const p = m.dst || m.src; fire(m); call = null; live.textContent = m.plain; if (p) p.free = false;
    seek = { from: clock, to: clock + ahead(m) + 0.006, t: calm ? 1 : 0, m, p }; hold = 1.5;
    if ('speechSynthesis' in window) {
      const id = ++last, text = spoken(m.text), u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 1.08; u.pitch = m.src ? 0.85 : 1.05;
      hold = 2 + text.split(' ').length * 0.42; // durée de secours, si le navigateur ne signale pas la fin
      u.onend = u.onerror = () => { if (id === last) hold = Math.min(hold, seek ? 1.5 : 0.3); }; speechSynthesis.cancel(); speechSynthesis.speak(u);
    }
    redraw();
  }
  msgs.forEach(m => m.el.addEventListener('click', () => play(m)));

  /* --- Timeline : une droite qui s'enroule ---
     Un bloc commence à l'instant de son message : le curseur l'atteint quand on l'entend.
     Sous 1200 px, les blocs ne tiennent pas dans la largeur : le curseur reste en place et la frise avance, toujours sur une ligne. --- */
  const track = $$('[data-air-track]'), head = $('[data-air-head]'), STRIP = 1320; let ringR = 0, slide = false, base = 0;
  const within = (d, a) => ((d - a) % 1 + 1) % 1 + a, spot = () => W * 0.3, edge = () => (slide ? -(spot() + 110) / STRIP : -0.5); // la frise boucle : un bloc sorti à gauche revient par la droite, hors du cadre
  const curve = t => {
    band = lerp(92, narrow ? 76 : 92, t);
    const rad = ringR = Math.min((H - (narrow ? 250 : 0)) / 2, W / 2) - band / 2 - (narrow ? 4 : 14), full = 2 * Math.PI, a = edge();
    if (t === 0 || t === 1) base = clock > 0.5 ? clock - 1 : clock;
    const u0 = slide ? base + within(clock - base, -0.5) : 0.5, len = lerp(slide ? STRIP : W, full * rad, t), k = t * full / len, th = full * u0 * t; // point d'ancrage : le curseur, ou le milieu
    const x0 = lerp(slide ? spot() : W / 2, W / 2 + rad * Math.sin(full * u0), t), y0 = lerp(H - band / 2, H / 2 + (narrow ? 10 : 0) - rad * Math.cos(full * u0), t);
    return { a, of: u => within(u - u0, a), at: (d, dx = 0) => { const s = d * len + dx; if (k < 1e-5) return [x0 + s, y0, 0]; const g = th + k * s; return [x0 + (Math.sin(g) - Math.sin(th)) / k, y0 - (Math.cos(g) - Math.cos(th)) / k, g]; } };
  };
  let drawn = -1;
  function layout(t) {
    const c = curve(t), moved = drawn !== t;
    if (moved) { let d = ''; for (let i = 0; i <= 96; i++) { const [x, y] = c.at(c.a + i / 96); d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); } track.forEach(p => p.setAttribute('d', d)); track[0].style.strokeWidth = band; msgs.forEach(m => { m.w = m.el.offsetWidth; m.h = m.el.offsetHeight; }); drawn = t; }
    if (moved || (slide && t < 1)) msgs.forEach(m => { const d = c.of(m.t), half = dx => { const g = c.at(d, dx)[2]; return Math.abs(Math.cos(g)) * m.w / 2 + Math.abs(Math.sin(g)) * m.h / 2; }, [x, y] = c.at(d, half(half(0))); m.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; });
    const [x, y, g] = c.at(c.of(clock)); head.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(g / RAD).toFixed(2)}) scale(1 ${(band / 92).toFixed(3)})`);
  }
  /* Glisser la frise du doigt : le temps avance ou recule, le trafic suit */
  let scrub = null, skip = false;
  root.addEventListener('pointerdown', e => { skip = false; scrub = slide && !bend && !bendTo && !e.button && e.clientY - root.getBoundingClientRect().top > H - band ? { x: e.clientX, from: clock, on: false } : null; }, true);
  root.addEventListener('pointermove', e => {
    if (!scrub) return; const dx = e.clientX - scrub.x;
    if (!scrub.on) { if (Math.abs(dx) < 6) return; scrub.on = true; root.setPointerCapture(e.pointerId); seek = null; hold = 0; last++; window.speechSynthesis?.cancel(); }
    clock = within(scrub.from - dx / STRIP, 0); planes.forEach(p => { if (!p.free) p.seen = 0; });
    const m = msgs.filter(q => q.t <= clock).pop() || msgs[msgs.length - 1]; if (m !== heard) fire(m); redraw();
  });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, () => { skip = !!scrub?.on; scrub = null; });
  root.addEventListener('click', e => { if (skip) { skip = false; e.preventDefault(); e.stopPropagation(); } }, true); // un glissé n'est pas un clic
  /* Au clavier, la frise amène le bloc choisi dans le cadre et l'y garde */
  msgs.forEach(m => {
    m.el.addEventListener('focus', () => { eyed = m.el.matches(':focus-visible'); if (!eyed || !slide || bendTo) return; const x = spot() + ahead(m) * STRIP; if (x < 0 || x + m.w > W) { seek = { from: clock, to: clock + ahead(m), t: calm ? 1 : 0 }; redraw(); } });
    m.el.addEventListener('blur', () => { eyed = false; });
  });
  root.addEventListener('scroll', () => { root.scrollLeft = root.scrollTop = 0; });
  function aim(wrap, e, near = 0) {
    const V = look.view, el = lerp(89.9, narrow ? V.el + 12 : V.el, e) * RAD, a = (V.az + az) * e, usable = H - lerp(narrow ? 248 : band + 8, narrow ? 250 : 8, wrap), size = V.w || 11, cy = V.y * e, cz = V.z || 0;
    const dist = Math.max(size * H / usable, (narrow ? size * 0.97 : size) / camera.aspect) / Math.tan(13 * RAD) * lerp(1, narrow ? 1 : V.fit, e) * lerp(1, 0.2, near);
    v.set(0, cy, cz); if (near) v.lerp(mark.set(own.x, own.y, own.z).applyMatrix4(world.matrixWorld), near);
    camera.position.set(v.x + Math.sin(a) * Math.cos(el) * dist, v.y + Math.sin(el) * dist, v.z + Math.cos(a) * Math.cos(el) * dist); camera.lookAt(v);
    camera.setViewOffset(W, H, 0, lerp(narrow ? 25 : band / 2, narrow ? -10 : 0, wrap), W, H); camera.updateMatrixWorld();
  }
  /* Part de la vue que la timeline recouvre, mesurée sur l'image d'arrivée */
  function share() {
    aim(bendTo, viewTo); curve(bendTo);
    let all = 0, hid = 0; const w = look.win, cy = H / 2 + (narrow ? 10 : 0);
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { let x = i / 14, z = j / 14; if (!w && x * x + z * z > 1) continue; v.set(x * (w || 10), 0.2, z * (w || 10)).project(camera); const X = (v.x + 1) / 2 * W, Y = (1 - v.y) / 2 * H; all++; if (bendTo ? Math.abs(Math.hypot(X - W / 2, Y - cy) - ringR) < band / 2 : Y > H - band) hid++; }
    if (shareOut) shareOut.textContent = Math.round(hid / all * 100);
  }

  /* --- Gestes : tourner la vue, tirer le cap --- */
  const v = new Vector3(), mark = new Vector3(), project = (x, y, z) => { v.set(x, y, z).applyMatrix4(world.matrixWorld); const w = look.win, inside = !w || (Math.abs(v.x) < w - 0.2 && v.z < w - 0.2 && v.z - 1.15 * v.y > 0.2 - w); v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, inside]; };
  const steer = e => { const b = canvas.getBoundingClientRect(), p = picked, y = v.set(p.x, p.y, p.z).applyMatrix4(world.matrixWorld).y; v.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, 0.5).unproject(camera).sub(camera.position); const k = (y - camera.position.y) / v.y; v.multiplyScalar(k).add(camera.position); world.worldToLocal(v); take(p); p.to = Math.round((Math.atan2(v.x - p.x, p.z - v.z) / RAD + 360) % 360); if (calm) { p.h = p.to; redraw(); } fill(); };
  canvas.addEventListener('pointerdown', e => { if (scrub) return; spin = { x: e.clientX, az: azTo }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { const m = look.view.azMax; if (spin && m) { azTo = clamp(spin.az - (e.clientX - spin.x) * 0.006, -m, m); if (calm) az = azTo; redraw(); } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { spin = null; });
  handle.addEventListener('pointerdown', e => { dragHead = true; handle.setPointerCapture(e.pointerId); e.preventDefault(); });
  handle.addEventListener('pointermove', e => { if (dragHead && picked) steer(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(n, () => { dragHead = false; });

  function resize() { W = root.clientWidth; H = root.clientHeight; narrow = W < 760; slide = W < 1200; drawn = -1; renderer.setSize(W, H, false); camera.aspect = W / H; time.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`); }
  new ResizeObserver(() => { resize(); if ((calm || still) && look) frame(0, now); }).observe(root); resize();

  function place(p, k) {
    const y0 = Math.min(soil(p.x, p.z), p.y - 0.02), on = k > 0.02; for (const o of [p.g, p.line, p.drop]) o.visible = on; if (!on) return;
    p.g.position.set(p.x, p.y, p.z); p.g.scale.setScalar(k); p.g.rotation.y = -p.h * RAD; p.body.rotation.z = look.symbols ? 0 : -p.roll; p.line.position.set(p.x, y0, p.z); p.line.scale.y = p.y - y0; p.drop.position.set(p.x, y0 + 0.02, p.z);
  }
  const write = (p, a, b) => { const c = p.el.children; if (p.s !== a) c[0].textContent = p.s = a; if (p.q !== b) c[2].textContent = p.q = b; };

  function frame(dt, t) {
    now = t; if (eyed && slide && !bendTo) hold = Math.max(hold, 0.2); if (!seek) hold = Math.max(0, hold - dt); pace = seek || hold ? 1 : damp(pace, FAST, 3, dt);
    const real = (calm ? 0 : dt) * pace, jump = seek, was = clock;
    if (seek) { seek.t = Math.min(1, seek.t + dt / 0.7); clock = within(lerp(seek.from, seek.to, smooth(0, 1, seek.t)), 0); planes.forEach(p => { if (!p.free) p.seen = 0; }); if (seek.t === 1) seek = null; }
    else if (!scrub?.on) clock = (clock + real / T) % 1;
    view = damp(view, viewTo, 2.6, dt); if (Math.abs(view - viewTo) < 0.0005) view = viewTo; az = damp(az, azTo, 6, dt);
    bend = bend < bendTo ? Math.min(bendTo, bend + dt / 1.25) : Math.max(bendTo, bend - dt / 1.25); const wrap = smooth(0, 1, bend), e = smooth(0, 1, view);

    if (suitTo !== name) { dive = Math.min(1, dive + dt / 0.6); if (dive === 1) swap(); } else if (dt) dive = Math.max(0, dive - dt / 0.8);
    const near = smooth(0, 1, dive); if (dip !== dive) { dip = dive; root.style.setProperty('--dip', (1 - smooth(0.45, 0.95, dive)).toFixed(3)); }

    /* simulateur : circuit fermé, tiré de la fiche papier */
    const s0 = clock * T, o = own.at(s0); own.h = heading(own.at, s0); own.roll = clamp(turn(heading(own.at, s0 - 8), heading(own.at, s0 + 8)) / 26, -1, 1) * 0.5; Object.assign(own, o); own.y = o.alt * F; place(own, 1); write(own, String(Math.round(o.alt / 100)).padStart(3, '0'), String(Math.round(o.kt)));
    look.update?.(own); stage.updateMatrixWorld(true);
    const back = [], next = []; for (let i = 0; i < 90; i++) { const q = own.at(s0 - i * 3.4); back.push([q.x, q.alt * F, q.z]); } for (let i = 0; i < 110; i++) { const q = own.at(s0 + 10 + i * 4.6); next.push([q.x, q.alt * F, q.z]); }
    own.trail?.draw(back, 0.026, 0.34 * e, 1.1); own.route.draw(next, look.symbols ? 0.02 : 0.022, look.symbols ? 0.22 * e : 0, 0.35);

    /* trafic : rejoué, ou piloté */
    for (const p of planes) {
      const s = age(p, clock); let k = 0;
      if (p.free) {
        const d = turn(p.h, p.to); p.h = (p.h + clamp(d * 0.12, -1.7, 1.7) * real + 360) % 360; p.roll = damp(p.roll, clamp(d / 14, -1, 1) * 0.5, 5, dt); p.kt = damp(p.kt, p.kt2, 0.9, real ? dt : 0); p.alt += clamp(p.alt2 - p.alt, -28, 28) * Math.min(1, real);
        const w = p.kt / 3600 * U * real; p.x += Math.sin(p.h * RAD) * w; p.z -= Math.cos(p.h * RAD) * w; k = 1 - smooth(9.3, 9.95, Math.hypot(p.x, p.z)); if (k <= 0 && !dragHead) { p.free = false; p.hist = []; if (p === picked) picked = null; }
      } else if (s >= 0) { const q = p.at(s); Object.assign(p, q); p.h = heading(p.at, clamp(s, 3, p.dur - 3)); p.roll = clamp(turn(heading(p.at, Math.max(3, s - 8)), heading(p.at, Math.min(p.dur - 3, s + 8))) / 26, -1, 1) * 0.5; k = smooth(0, 14, s) * smooth(0, 14, p.dur - s) * smooth(10400, 9400, p.alt); k = k || 0; k *= p.alt > 10400 ? 0 : 1; }
      p.y = (p.alt || 0) * F; const on = k > 0.02;
      if (on && p.seen < 0.02) { p.hist = []; if (!p.free) for (let i = 1; i < 50; i++) { const b = s - i * 5; if (b < 0) break; const q = p.at(b); p.hist.push([q.x, q.alt * F, q.z]); } }
      p.seen = k; place(p, k); p.trail.mesh.visible = p.lead.mesh.visible = on; p.el.hidden = !on; if (!on) { if (p === picked && !p.free) { picked = null; } continue; }
      p.stamp += real; if (p.stamp > 5) { p.stamp = 0; p.hist.unshift([p.x, p.y, p.z]); if (p.hist.length > 50) p.hist.pop(); }
      p.trail.draw([[p.x, p.y, p.z], ...p.hist], 0.02, 0.3 * e, 1.3, k); const hx = Math.sin(p.h * RAD), hz = -Math.cos(p.h * RAD), l = p.kt / 60 * U; p.lead.draw([[p.x + hx * 0.4, p.y, p.z + hz * 0.4], [p.x + hx * l, p.y, p.z + hz * l]], 0.01, 0, 0.01, 0.8); // vecteur : une minute de vol
      const [X, Y, inside] = project(p.x, p.y, p.z); p.el.hidden = !inside; if (!inside && p === picked && !p.free) picked = null; if (!inside) p.g.visible = p.line.visible = p.drop.visible = false; p.el.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px)`;
      if (look.tcas) { const r = Math.round((p.alt - own.alt) / 100), w = p.free ? p.alt2 - p.alt : (p.at(Math.min(p.dur, s + 6)).alt - p.at(Math.max(0, s - 6)).alt) * 5; write(p, (r < 0 ? '-' : '+') + String(Math.abs(r)).padStart(2, '0') + (w > 500 ? ' ↑' : w < -500 ? ' ↓' : ''), ''); }
      else write(p, String(Math.round(p.alt / 100)).padStart(3, '0'), String(Math.round(p.kt)));
    }
    if (!picked && !dragHead && dt >= 0) { paint(); const p = planes.filter(q => q.seen > 0.5 && !q.el.hidden).sort((a, b) => (a.id === 'SAB3666' ? -1 : b.id === 'SAB3666' ? 1 : 0))[0]; if (p) select(p); }
    fill();

    /* caméra : à la verticale, puis de trois quarts */
    const goal = `${bendTo}${viewTo}${W}${H}${name}${azTo.toFixed(1)}`; if (tested !== goal) { tested = goal; share(); }
    aim(wrap, e, near);
    for (const p of [own, ...planes]) if (!p.el.hidden) { const [X, Y] = project(p.x, p.y, p.z), x = p === own ? Math.max(X, 84) : Math.min(X, W - 84); p.el.style.transform = `translate(${x.toFixed(1)}px, ${Y.toFixed(1)}px)`; } // l'étiquette reste dans le cadre

    /* rose des caps */
    const shown = !!picked && picked.seen > 0.05 && picked.g.visible; rose.visible = shown; handle.hidden = !shown;
    if (shown) { const p = picked, to = (p.free ? p.to : p.h) * RAD; rose.position.set(p.x, p.y, p.z); arrow.rotation.y = -to; const [X, Y] = project(p.x + Math.sin(to) * 1.1, p.y, p.z - Math.cos(to) * 1.1); handle.style.transform = `translate(${X.toFixed(1)}px, ${Y.toFixed(1)}px) translate(-50%, -50%)`; }

    /* radio : l'onde part de l'émetteur, la tour étant au centre du secteur */
    van.visible = !look.symbols && clock > 0.56 && clock < 0.7; if (van.visible) { const k = calm ? 0.5 : (t * 0.8) % 1; van.children[1].scale.setScalar(0.25 + k * 0.75); van.children[1].material.uniforms.k.value = 1 - k; }
    wave.visible = halo.visible = false;
    if (call) {
      call.t += dt; const c = call, tower = [0.02, 0.32, -0.02], pt = q => (q ? (q.seen > 0.02 ? [q.x, q.y, q.z] : null) : tower), A = pt(c.src), B = c.src ? tower : pt(c.dst);
      if (c.all) { const k = clamp(c.t / 2.2); halo.visible = true; halo.scale.setScalar(0.3 + k * 9); halo.material.uniforms.k.value = 1 - k; }
      else if (A && B) { const mid = Math.max(A[1], B[1]) + 0.9; wave.visible = true; for (let i = 0; i < DOTS; i++) { const u = i / (DOTS - 1), g = Math.exp(-(((c.t * 0.95 - 0.1 - u) / 0.16) ** 2)), w = 1 - u; obj.position.set(w * A[0] + u * B[0], w * w * A[1] + 2 * w * u * mid + u * u * B[1], w * A[2] + u * B[2]); obj.scale.setScalar(!look.symbols || project(...obj.position)[2] ? 0.3 + g * 1.5 : 0); obj.updateMatrix(); wave.setMatrixAt(i, obj.matrix); } wave.instanceMatrix.needsUpdate = true; }
      if (c.t > 3) call = null;
    }
    if (jump?.m && !seek) { wavePath(jump.m); if (jump.p?.seen > 0.5 && !jump.p.el.hidden) select(jump.p); }
    if (real && !jump) for (const m of msgs) if (was <= clock ? was < m.t && clock >= m.t : m.t > was || m.t <= clock) fire(m);
    layout(wrap); renderer.render(scene, camera);
  }

  wear('nuit'); frame(0, 0);
  if (!still) {
    createLoop(root, renderer, frame);
    if (calm) { clock = 0.42; fire(msgs[3]); frame(0, 0); }
    else new IntersectionObserver((x, io) => { if (x[0].intersectionRatio > 0.5) { io.disconnect(); setTimeout(() => { if (current === 'radar') viewTo = 0; }, 700); } }, { threshold: [0, 0.51, 1] }).observe(root);
    /* Le cockpit se prépare quand le navigateur est libre : la première plongée ne saccade pas */
    const ready = () => { if (suits.cockpit) return; const back = name; wear('cockpit'); renderer.compile(scene, camera); wear(back); if (calm) frame(0, now); };
    'requestIdleCallback' in window ? requestIdleCallback(ready, { timeout: 4000 }) : setTimeout(ready, 2500);
  }
  requestAnimationFrame(() => root.classList.add('is-ready'));
  setTimeout(() => root.classList.add('is-live'), 900);
  return {
    /* Image arrêtée : sert à produire l'image fixe de la page */
    render({ v: w = 'radar', tilt = null, c = 0, t = 0.42, a = 0, msg = -1, run = 0, to = null, d = 0 } = {}) {
      planes.forEach(p => { p.free = false; p.seen = 0; }); show(w, true); if (tilt !== null) view = viewTo = tilt; bend = bendTo = c; root.classList.toggle('is-circle', !!c); az = azTo = a; clock = t; dive = d; $$('[data-air-shape]').forEach(i => { i.checked = (i.value === 'circle') === !!c; });
      frame(0, now); if (msg >= 0) fire(msgs[msg]); if (to != null && picked) { take(picked); picked.to = to; } for (let i = 0; i < run * 25; i++) frame(0.04, now + 0.04); frame(0, now);
    }
  };
}
