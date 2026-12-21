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

const sled = document.querySelector('[data-sled]');
if (sled) {
  const io = new IntersectionObserver(e => {
    if (!e.some(x => x.isIntersecting)) return;
    io.disconnect();
    import('./sled.js').then(m => m.mount(sled)).catch(err => console.warn('Scène 3D indisponible :', err));
  }, { rootMargin: '500px' });
  io.observe(sled);
}
