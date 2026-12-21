/* ============================================================
   Sled push (À propos)
   Un traîneau chargé de quatre disques, un par projet, à pousser
   sur 4 x 12,5 m. Glisser vers la droite, ou maintenir le bouton.
   ============================================================ */
import {
  Scene, PerspectiveCamera, Group, Mesh, InstancedMesh, Object3D, ExtrudeGeometry, Shape, BoxGeometry,
  CylinderGeometry, LatheGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, Color,
  Vector2, Vector3, Fog, DirectionalLight, HemisphereLight, SRGBColorSpace, RepeatWrapping, PCFShadowMap
} from './three.min.js';
import {
  clamp, lerp, damp, slab, merge, TextAtlas, studio, createRenderer, createLoop, fontsReady
} from './kit.js';

const LENGTH = 12.5, LAPS = 4, TOTAL = LENGTH * LAPS;
const PLATES = [ // du bas vers le haut : du premier projet au plus récent
  { name: 'ENAC', color: '#9a7cff', r: 0.36 },
  { name: 'IBAT', color: '#e0564e', r: 0.36 },
  { name: 'ISYBUY', color: '#e0913b', r: 0.36 },
  { name: 'HUSTLE UP', color: '#3bbf73', r: 0.36 }
];
const PLATE_H = 0.135;

/* --- Modèle --- */
function buildSled(atlas) {
  const sled = new Group(), load = new Group();
  const steel = new MeshStandardMaterial({ color: '#3a3d49', roughness: 0.38, metalness: 0.6 });
  const chrome = new MeshStandardMaterial({ color: '#c9ccd6', roughness: 0.2, metalness: 1 });
  const rubber = new MeshStandardMaterial({ color: '#2b3cf0', roughness: 0.55 });

  // patins : profil relevé aux deux extrémités, extrudé
  const s = new Shape();
  s.moveTo(-0.62, 0.17); s.quadraticCurveTo(-0.6, 0.0, -0.42, 0.0); s.lineTo(0.42, 0.0);
  s.quadraticCurveTo(0.6, 0.0, 0.62, 0.17); s.lineTo(0.56, 0.17); s.quadraticCurveTo(0.53, 0.075, 0.4, 0.075);
  s.lineTo(-0.4, 0.075); s.quadraticCurveTo(-0.53, 0.075, -0.56, 0.17); s.closePath();
  const frame = [];
  for (const z of [-0.36, 0.36]) {
    const g = new ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 14 });
    g.translate(0, 0, z - 0.035); frame.push(g);
  }
  const box = (w, h, d, x, y, z) => { const g = new BoxGeometry(w, h, d); g.translate(x, y, z); frame.push(g); };
  // châssis
  const deck = slab(0.86, 0.72, 0.06, 0.045, 0.012); deck.translate(0, 0.115, 0); frame.push(deck);
  for (const x of [-0.34, 0, 0.34]) box(0.07, 0.05, 0.74, x, 0.095, 0);
  for (const z of [-0.36, 0.36]) {
    box(0.9, 0.06, 0.06, 0, 0.13, z);
    // embases et jambes de force des montants
    const foot = slab(0.13, 0.13, 0.02, 0.1, 0.012); foot.translate(-0.4, 0.15, z); frame.push(foot);
    const brace = new BoxGeometry(0.42, 0.035, 0.035); brace.rotateZ(-0.86); brace.translate(-0.25, 0.32, z); frame.push(brace);
  }
  // boulons
  for (const z of [-0.36, 0.36]) for (const x of [-0.28, -0.1, 0.1, 0.28]) {
    const b = new CylinderGeometry(0.014, 0.014, 0.014, 6); b.translate(x, 0.166, z); frame.push(b);
  }
  sled.add(new Mesh(merge(frame), steel));

  // montants, poignées, axe
  const bars = [], grips = [];
  for (const z of [-0.36, 0.36]) {
    const p = new CylinderGeometry(0.027, 0.027, 1.05, 20); p.translate(-0.4, 0.7, z); bars.push(p);
    const cap = new CylinderGeometry(0.03, 0.03, 0.02, 20); cap.translate(-0.4, 1.23, z); bars.push(cap);
    const pts = [[0.028, 0], [0.041, 0.006], [0.041, 0.03]];
    for (let i = 0; i < 9; i++) pts.push([0.036, 0.045 + i * 0.036], [0.041, 0.06 + i * 0.036], [0.041, 0.072 + i * 0.036]);
    pts.push([0.041, 0.38], [0.028, 0.386]);
    const grip = new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 24); grip.translate(-0.4, 0.8, z); grips.push(grip);
  }
  const post = new CylinderGeometry(0.03, 0.03, 0.78, 20); post.translate(0.08, 0.52, 0); bars.push(post);
  sled.add(new Mesh(merge(bars), chrome), new Mesh(merge(grips), rubber));

  // disques : profil tourné, moyeu acier, nom du projet sur la tranche
  load.position.set(0.08, 0.165, 0);
  const plates = PLATES.map(({ name, color, r }, i) => {
    const g = new Group(), h = PLATE_H - 0.008, c = 0.014;
    const profile = [[0.05, 0], [r - c, 0], [r, c], [r, h - c], [r - c, h], [r - 0.06, h], [r - 0.075, h - 0.02], [0.13, h - 0.02], [0.115, h], [0.05, h]];
    g.add(new Mesh(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), 72), new MeshStandardMaterial({ color, roughness: 0.5, emissive: color, emissiveIntensity: 0.06 })));
    const hub = new Mesh(new LatheGeometry([[0.032, -0.001], [0.052, -0.001], [0.052, h + 0.003], [0.032, h + 0.003]].map(([x, y]) => new Vector2(x, y)), 32), chrome);
    g.add(hub);
    const labels = [];
    for (const a of [0, Math.PI]) {
      const t = atlas.plane(name, 0.075, { weight: 700 });
      const flat = new PlaneGeometry(1, 1, 24, 1), w = t.userData.w, uv = t.attributes.uv, p = flat.attributes.position, fu = flat.attributes.uv;
      const hh = t.parameters.height, u0 = uv.getX(0), u1 = uv.getX(1), v1 = uv.getY(0), v0 = uv.getY(2);
      for (let k = 0; k < p.count; k++) { // le texte épouse la tranche
        const ang = p.getX(k) * w / r + a;
        fu.setXY(k, lerp(u0, u1, fu.getX(k)), lerp(v0, v1, fu.getY(k)));
        p.setXYZ(k, Math.sin(ang) * (r + 0.0015), p.getY(k) * hh + h / 2, Math.cos(ang) * (r + 0.0015));
      }
      labels.push(flat);
    }
    g.add(new Mesh(merge(labels), new MeshBasicMaterial({ color: '#0a0a0b', alphaMap: atlas.texture, transparent: true, depthWrite: false, toneMapped: false })));
    g.position.y = i * PLATE_H; g.rotation.y = [-0.12, -0.3, -0.08, -0.26][i];
    load.add(g); return g;
  });
  sled.add(load);
  sled.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  return { sled, plates };
}

function turf() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d'); x.fillStyle = '#0e0f13'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 26000; i++) {
    const l = Math.random();
    x.fillStyle = l > 0.985 ? 'rgba(126,140,255,.5)' : `rgba(${l > 0.5 ? '255,255,255' : '0,0,0'},${(Math.random() * 0.13).toFixed(3)})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 3, 1);
  }
  const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.colorSpace = SRGBColorSpace; return t;
}

export async function mount(root, { still = false } = {}) {
  await fontsReady();
  const canvas = root.querySelector('[data-sled-canvas]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = createRenderer(canvas);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new PerspectiveCamera(26, 1, 0.1, 60);
  scene.fog = new Fog('#0c0c0e', 6, 21); scene.background = new Color('#0c0c0e');
  scene.environment = studio(renderer, [
    { pos: [0, 7, 3], size: [10, 2], color: '#ffffff', power: 9 },
    { pos: [0, 7, -4], size: [10, 1.2], color: '#ffffff', power: 7 },
    { pos: [-7, 2, 5], size: [3, 5], color: '#ffffff', power: 3.4 },
    { pos: [8, 2, -3], size: [3, 6], color: '#2b3cf0', power: 9 }
  ], 0x08090d);
  const key = new DirectionalLight('#ffffff', 2.4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 5; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 9 });
  scene.add(key, key.target, new HemisphereLight('#dfe4ff', '#111219', 0.3));

  const atlas = new TextAtlas(1024, 900), marks = new TextAtlas(1024, 260);
  const { sled, plates } = buildSled(atlas);
  atlas.texture.needsUpdate = true; atlas.texture.anisotropy = 8; scene.add(sled);

  /* --- Piste --- */
  const tex = turf(); tex.anisotropy = 8; tex.repeat.set(40, 24);
  const floor = new Mesh(new PlaneGeometry(60, 36), new MeshStandardMaterial({ map: tex, roughness: 0.88, envMapIntensity: 0.22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const white = new MeshStandardMaterial({ color: '#e9e9e6', roughness: 0.8, envMapIntensity: 0.4 });
  const flat = (w, d) => { const g = new PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return g; };
  const rails = [-0.95, 0.95, 2.95, -2.95, -4.95].map(z => { const g = flat(60, 0.05); g.translate(0, 0.003, z); return g; });
  const lanes = new Mesh(merge(rails), white); lanes.receiveShadow = true; scene.add(lanes);

  const obj = new Object3D(), ticks = [], bars = [];
  for (let m = -10; m <= TOTAL + 14; m++) ticks.push(m);
  const tick = new InstancedMesh(flat(0.03, 0.16), white, ticks.length * 2);
  ticks.forEach((m, i) => [-0.86, 0.86].forEach((z, k) => { obj.position.set(m, 0.004, z); obj.updateMatrix(); tick.setMatrixAt(i * 2 + k, obj.matrix); }));
  tick.frustumCulled = false; tick.receiveShadow = true; scene.add(tick);
  const labels = [];
  for (let k = 0; k <= LAPS; k++) {
    const line = flat(0.09, 1.9); line.translate(k * LENGTH + 0.62, 0.005, 0); bars.push(line);
    const g = marks.plane(k ? String(k * LENGTH).replace('.', ',') + ' m' : 'START', 0.36, { weight: 700 });
    g.rotateX(-Math.PI / 2); g.translate(k * LENGTH + 0.8 + g.userData.w / 2, 0.006, 0.62); labels.push(g);
  }
  const lines = new Mesh(merge(bars), new MeshStandardMaterial({ color: '#7e8cff', emissive: '#2b3cf0', emissiveIntensity: 0.9, roughness: 0.7 })); lines.receiveShadow = true;
  marks.texture.needsUpdate = true; marks.texture.anisotropy = 8;
  const names = new Mesh(merge(labels), new MeshBasicMaterial({ color: '#d8dbf5', alphaMap: marks.texture, transparent: true, depthWrite: false }));
  scene.add(lines, names);

  /* --- Néons de la salle --- */
  const neon = new InstancedMesh(new BoxGeometry(1.7, 0.035, 0.07), new MeshBasicMaterial({ color: '#dfe3ff', toneMapped: false }), 90);
  for (let i = 0; i < 90; i++) { obj.position.set(-14 + Math.floor(i / 3) * 2.9, 1.98 + (i % 3) * 0.42, -6.2 - (i % 3) * 3.2); obj.updateMatrix(); neon.setMatrixAt(i, obj.matrix); }
  neon.frustumCulled = false; scene.add(neon);

  /* --- Miettes de gazon --- */
  const N = 70, crumbs = new InstancedMesh(new BoxGeometry(0.014, 0.014, 0.014), new MeshStandardMaterial({ color: '#3a3d4d', roughness: 1 }), N);
  const bits = Array.from({ length: N }, () => ({ p: new Vector3(0, -1, 0), v: new Vector3(), life: 0 }));
  crumbs.frustumCulled = false; scene.add(crumbs);
  let nextBit = 0;

  /* --- Interaction --- */
  const btn = root.querySelector('[data-sled-push]'), meter = root.querySelector('[data-sled-meter]'), msg = root.querySelector('[data-sled-msg]');
  const segs = [...root.querySelectorAll('[data-sled-lap]')];
  const says = JSON.parse(root.dataset.sledSays || '[]'), fmt = new Intl.NumberFormat(document.documentElement.lang || 'fr', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  let dist = 0, vel = 0, accel = 0, drag = null, dragSpeed = 0, hold = false, lap = 0, rewind = false, shown = '';
  canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, t: e.timeStamp }; canvas.setPointerCapture(e.pointerId); root.classList.add('is-pushing'); });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const dt = Math.max(1, e.timeStamp - drag.t);
    dragSpeed = lerp(dragSpeed, Math.max(0, (e.clientX - drag.x) / dt), 0.5); drag = { x: e.clientX, t: e.timeStamp };
  });
  const release = () => { drag = null; hold = false; root.classList.remove('is-pushing'); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => canvas.addEventListener(n, release));
  const press = () => { if (dist >= TOTAL) { rewind = true; lap = 0; msg.textContent = ''; } else hold = true; };
  btn.addEventListener('pointerdown', e => { if (!e.button) { btn.setPointerCapture(e.pointerId); press(); } });
  ['pointerup', 'pointercancel', 'blur'].forEach(n => btn.addEventListener(n, release));
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) press(); } });
  btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') release(); });

  let vw = 1, vh = 1;
  const resize = () => { vw = root.clientWidth; vh = root.clientHeight; renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(root); resize();

  let tilt = 0, slide = 0;
  function draw(dt, time) {
    /* un traîneau lourd : long à lancer, aussitôt arrêté */
    const want = rewind ? 0 : hold ? 2.6 : drag ? Math.min(dragSpeed * 4.2, 5) : 0;
    dragSpeed *= Math.exp(-dt * 5);
    const before = vel; vel = damp(vel, want, want > vel ? 4.5 : 3.4, dt); if (vel < 0.004) vel = 0;
    accel = damp(accel, (vel - before) / Math.max(dt, 1e-3), 10, dt);
    dist = Math.min(TOTAL, dist + vel * dt);
    if (rewind) { dist = damp(dist, 0, 3.2, dt); if (dist < 0.02) { dist = 0; rewind = false; } }

    tilt = damp(tilt, clamp(-accel * 0.006, -0.022, 0.03), 9, dt); slide = damp(slide, clamp(-accel * 0.004, -0.014, 0.014), 8, dt);
    const buzz = calm ? 0 : Math.min(vel, 2) * 0.0016;
    sled.position.set(dist, Math.abs(Math.sin(time * 47)) * buzz, 0); sled.rotation.z = tilt + Math.sin(time * 39) * buzz * 0.6;
    plates.forEach((p, i) => { p.position.x = slide * (i + 1) * 0.5; p.position.z = Math.sin(time * 41 + i) * buzz * 0.8; });

    key.position.set(dist - 1.7, 3.8, 2.3); key.target.position.set(dist, 0.3, 0);
    floor.position.x = lanes.position.x = dist; tex.offset.x = (dist * 40 / 60) % 1;

    /* cadrage : le traîneau à droite du compteur, ou dessous sur petit écran */
    const narrow = vw / vh < 1.5, wideness = calm ? 0 : vel * 0.35;
    camera.fov = (narrow ? 33 : 25) + wideness; camera.updateProjectionMatrix();
    const cx = dist + (narrow ? 0.1 : -0.55);
    camera.position.set(cx - 1.75, 1.42, 4.35); camera.lookAt(cx + (narrow ? 0 : 0.02), narrow ? 0.56 : 0.76, 0);

    if (!calm && vel > 0.35) for (let k = 0; k < 2; k++) if (Math.random() < vel * 0.4) {
      const b = bits[nextBit++ % N]; b.life = 1;
      b.p.set(dist + 0.5 - Math.random() * 0.2, 0.02, (Math.random() < 0.5 ? -1 : 1) * (0.36 + Math.random() * 0.06));
      b.v.set(vel * (0.7 + Math.random() * 0.8), 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 0.9);
    }
    bits.forEach((b, i) => {
      if (b.life > 0) { b.life -= dt * 1.1; b.v.y -= 5.5 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < 0.008) { b.p.y = 0.008; b.v.multiplyScalar(0.4); b.v.y = 0; } }
      obj.position.copy(b.p); obj.rotation.set(i, i * 2, 0); obj.scale.setScalar(Math.max(0, Math.min(1, b.life * 2)) || 1e-5); obj.updateMatrix(); crumbs.setMatrixAt(i, obj.matrix);
    });
    obj.scale.setScalar(1); obj.rotation.set(0, 0, 0); crumbs.instanceMatrix.needsUpdate = true;

    /* compteur */
    const txt = fmt.format(dist); if (txt !== shown) { meter.textContent = shown = txt; segs.forEach((s, i) => s.style.setProperty('--fill', clamp(dist / LENGTH - i).toFixed(3))); }
    const now = Math.floor(dist / LENGTH + 1e-4);
    if (!rewind && now > lap) { lap = now; msg.textContent = says[lap - 1] || ''; }
    root.classList.toggle('is-moving', dist > 0.6); root.classList.toggle('is-done', dist >= TOTAL);
    renderer.render(scene, camera);
  }
  if (!still) createLoop(root, renderer, draw);
  root.classList.add('is-ready');
  return { renderer, render(d = 0, v = 0) { dist = d; vel = v; draw(0.016, 1); }, state: () => ({ dist, vel, lap }) };
}
