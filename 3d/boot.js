/* Charge les scènes 3D au bon moment : jamais avant le contenu.
   Si WebGL ou un module manque, la page garde ses images fixes. */
const hero = document.querySelector('[data-x3d]');
if (hero && document.documentElement.classList.contains('x3d-on')) {
  const start = () => import('./interface-eclatee.js').then(m => m.mount(hero)).catch(err => {
    console.warn('Scène 3D indisponible :', err);
    document.documentElement.classList.remove('x3d-on');
    const img = hero.querySelector('[data-x3d-poster]');
    if (img) { img.closest('picture').querySelectorAll('source').forEach(s => s.remove()); }
  });
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}

/* Scènes placées plus bas : chargées seulement quand on s'en approche */
for (const [name, file] of [['[data-sled]', './sled.js'], ['[data-air]', './espace-aerien.js'], ['[data-scan]', './scan.js'], ['[data-chantier]', './chantier.js'], ['[data-box]', './la-box.js'], ['[data-atelier]', './atelier.js']]) {
  const el = document.querySelector(name);
  if (!el) continue;
  new IntersectionObserver((e, io) => {
    if (!e.some(x => x.isIntersecting)) return;
    io.disconnect();
    import(file).then(m => m.mount(el)).catch(err => console.warn('Scène 3D indisponible :', err));
  }, { rootMargin: '500px' }).observe(el);
}
