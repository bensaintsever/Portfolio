/* ============================================================
   Plateau commun aux petites scènes des études (scan, chantier)
   Rendu, lumières, cadrage et projection.
   ============================================================ */
import { Scene, PerspectiveCamera, DirectionalLight, HemisphereLight, PCFShadowMap, Vector3 } from './three.min.js';
import { createRenderer, createLoop, studio } from './kit.js';

export const FR = document.documentElement.lang !== 'en';
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage(root, { fov = 26, panels, ambient = 0x0b0c12, key = {}, sky = ['#dfe4ff', '#1d1a26', 0.5], exposure = 1 }) {
  const canvas = root.querySelector('[data-pl-canvas]'), renderer = createRenderer(canvas);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap; renderer.toneMappingExposure = exposure;
  const scene = new Scene(), camera = new PerspectiveCamera(fov, 1, 0.5, 120);
  scene.environment = studio(renderer, panels, ambient);

  const { color = '#ffffff', power = 2.4, from = [-5, 9, 5], half = 8, map = 2048 } = key;
  const sun = new DirectionalLight(color, power); sun.position.set(...from); sun.castShadow = true; sun.shadow.mapSize.set(map, map); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 40 });
  scene.add(sun, sun.target, new HemisphereLight(...sky));

  const S = { renderer, scene, camera, sun, W: 1, H: 1, narrow: false, sizes: [] };
  const v = new Vector3();
  /* point de la scène -> pixels dans le cadre */
  S.project = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * S.W, (1 - v.y) / 2 * S.H, v.z < 1]; };
  S.resize = () => { S.W = root.clientWidth; S.H = root.clientHeight; S.narrow = S.W < 760; renderer.setSize(S.W, S.H, false); camera.aspect = S.W / S.H; const d = +getComputedStyle(root).getPropertyValue('--shift'); if (d) camera.setViewOffset(S.W, S.H, -d * S.W, 0, S.W, S.H); else camera.clearViewOffset(); S.sizes.forEach(f => f()); camera.updateProjectionMatrix(); };
  S.run = frame => {
    S.resize(); frame(0, 0);
    new ResizeObserver(() => { S.resize(); frame(0, performance.now() / 1000); }).observe(root);
    /* l'histoire commence quand la scène est bien dans l'écran, pas dès son premier pixel */
    let seen = calm; const waits = 'plWait' in root.dataset && !calm, start = () => { seen = true; root.classList.remove('is-waiting'); };
    if (waits) {
      /* sous un titre à lire : lumières éteintes, puis la salle s'allume (tout de suite si on la touche) */
      root.classList.add('is-waiting'); ['pointerdown', 'focusin'].forEach(n => root.addEventListener(n, start, { once: true }));
      new IntersectionObserver((e, io) => { const { intersectionRect: r, boundingClientRect: b } = e[e.length - 1]; if (r.height > 0.85 * Math.min(b.height, innerHeight)) { setTimeout(start, 2600); io.disconnect(); } }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }).observe(root);
    } else new IntersectionObserver((e, io) => { if (e[e.length - 1].intersectionRatio > 0.4) { seen = true; io.disconnect(); } }, { threshold: [0, 0.41] }).observe(root);
    createLoop(root, renderer, (dt, now) => frame(seen ? dt : 0, now)); root.classList.add('is-ready');
  };
  S.draw = () => renderer.render(scene, camera);
  return S;
}

/* Léger suivi du pointeur : la scène bouge à peine, assez pour sentir le volume */
export function drift(root) {
  const p = { x: 0, y: 0 };
  if (matchMedia('(hover: hover)').matches && !calm) root.addEventListener('pointermove', e => { const b = root.getBoundingClientRect(); p.x = (e.clientX - b.left) / b.width * 2 - 1; p.y = (e.clientY - b.top) / b.height * 2 - 1; });
  root.addEventListener('pointerleave', () => { p.x = p.y = 0; });
  return p;
}
