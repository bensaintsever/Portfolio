/* ============================================================
   Study-page extras
   - Reading progress bar (top), driven by scroll position.
   - Subnav scroll-spy: highlights the anchor of the section
     currently in view.
   Loaded only on detail pages (hustle-up / ibat / enac).
   ============================================================ */
(function () {
  // --- Email reveal (même mécanique anti-spam que main.js) ---
  // The link ships with a LinkedIn fallback href so it always works,
  // even if this script is blocked or fails to load. JS upgrades it to mailto.
  var mail = document.getElementById('mail'), mailtext = document.getElementById('mailtext');
  if (mail && mailtext) {
    var u = 'saintseverbenjamin', d = 'gmail.com';
    mail.href = 'mailto:' + u + '@' + d;
    mailtext.textContent = u + '@' + d;
  }

  // --- Reading progress bar ---
  var bar = document.createElement('div');
  bar.id = 'read-progress';

  var spyLinks = [];   // subnav <a> elements
  var sections = [];   // matching target sections

  function setupSpy() {
    var subnav = document.querySelector('.subnav');
    if (!subnav) return;
    spyLinks = [].slice.call(subnav.querySelectorAll('a[href^="#"]'));
    sections = spyLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    });
  }

  function updateSpy() {
    if (!spyLinks.length) return;
    // active = last section whose top has passed the sticky offset
    var offset = 140; // header + subnav + a little margin
    var activeIdx = 0;
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      if (s && s.getBoundingClientRect().top - offset <= 0) activeIdx = i;
    }
    for (var j = 0; j < spyLinks.length; j++) {
      spyLinks[j].classList.toggle('is-active', j === activeIdx);
    }
  }

  function update() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var pct = max > 0 ? (window.pageYOffset / max) * 100 : 0;
    bar.style.width = pct + '%';
    updateSpy();
    ticking = false;
  }

  var ticking = false;
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  // --- Spec figures : survol croisé marqueur <-> légende ---
  function setupSpecFigures() {
    document.querySelectorAll('.spec-figure').forEach(function (fig) {
      var items = fig.querySelectorAll('[data-spec]');
      function setActive(n, on) {
        items.forEach(function (el) {
          if (el.getAttribute('data-spec') === n) el.classList.toggle('is-active', on);
        });
      }
      fig.addEventListener('mouseover', function (e) {
        var el = e.target.closest('[data-spec]');
        if (el && fig.contains(el)) setActive(el.getAttribute('data-spec'), true);
      });
      fig.addEventListener('mouseout', function (e) {
        var el = e.target.closest('[data-spec]');
        if (el && fig.contains(el)) setActive(el.getAttribute('data-spec'), false);
      });
    });
  }

  // --- Token inspector : un composant vivant, 4 thèmes, mêmes tokens ---
  function setupTokenDemos() {
    var THEMES = {
      'athlete-light': { bg: '#d7f24b', text: '#101014', surface: '#f4f4f2' },
      'athlete-dark':  { bg: '#d7f24b', text: '#101014', surface: '#17171d' },
      'owner':         { bg: '#6d5de8', text: '#ffffff', surface: '#17171d' },
      'coach':         { bg: '#5b54f0', text: '#ffffff', surface: '#f4f4f6' }
    };
    document.querySelectorAll('.tok-demo').forEach(function (demo) {
      function apply(name) {
        var t = THEMES[name];
        if (!t) return;
        demo.style.setProperty('--tok-bg', t.bg);
        demo.style.setProperty('--tok-text', t.text);
        demo.style.setProperty('--tok-surface', t.surface);
        Object.keys(t).forEach(function (k) {
          demo.querySelectorAll('[data-val="' + k + '"]').forEach(function (el) { el.textContent = t[k].toUpperCase(); });
          demo.querySelectorAll('li[data-tok="' + k + '"] .tok-swatch').forEach(function (el) { el.style.setProperty('--sw', t[k]); });
        });
      }
      demo.querySelectorAll('.tok-chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          demo.querySelectorAll('.tok-chip').forEach(function (c) { c.classList.remove('is-active'); });
          chip.classList.add('is-active');
          apply(chip.getAttribute('data-theme'));
        });
      });
      // Survoler un token surligne la partie du composant qu'il peint
      demo.querySelectorAll('li[data-tok]').forEach(function (li) {
        var target = demo.querySelector('[data-tok-target="' + li.getAttribute('data-tok') + '"]');
        if (!target) return;
        li.addEventListener('mouseenter', function () { target.classList.add('is-inspected'); });
        li.addEventListener('mouseleave', function () { target.classList.remove('is-inspected'); });
      });
      var active = demo.querySelector('.tok-chip.is-active');
      if (active) apply(active.getAttribute('data-theme'));
    });
  }

  // --- La coupe : un seul bouton en quatre calques ; ouvrir un thème élargit sa tranche ---
  function setupCuts() {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var THIN = 0.07, SLANT = 0.1; // largeur d'une tranche refermée, pente de la coupe
    document.querySelectorAll('[data-cut]').forEach(function (cut) {
      var stage = cut.querySelector('.cut__stage'), bands = stage.querySelectorAll('.cut__band'), chips = cut.querySelectorAll('.cut__themes button');
      var now, goal, open = -1, held = -1, raf = 0, last = 0;
      // Au repos : à chaque thème un quart du bouton, quelle que soit la largeur
      function rest() {
        var q = Math.min(0.25, bands[0].querySelector('.cut__btn').offsetWidth / stage.offsetWidth * 0.285);
        cut.style.setProperty('--q', q.toFixed(4));
        return [0, 0.5 - q, 0.5, 0.5 + q, 1];
      }
      function draw() { for (var i = 1; i < 4; i++) bands[i].style.setProperty('--a', (now[i] * 100).toFixed(2) + '%'); }
      function step(t) {
        var k = 1 - Math.exp(-Math.min(0.05, (t - last) / 1000) * 7), far = 0;
        last = t;
        for (var i = 1; i < 4; i++) { now[i] += (goal[i] - now[i]) * k; far = Math.max(far, Math.abs(goal[i] - now[i])); }
        if (far < 0.0005) now = goal.slice();
        draw();
        raf = far < 0.0005 ? 0 : requestAnimationFrame(step);
      }
      function go(i) {
        open = i;
        goal = i < 0 ? rest() : [0, 1, 2, 3, 4].map(function (k) { return k <= i ? k * THIN : 1 - (4 - k) * THIN; });
        chips.forEach(function (c, k) { c.setAttribute('aria-pressed', String(k === i)); });
        if (calm) { now = goal.slice(); draw(); }
        else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
      }
      function toggle(i) { held = held === i ? -1 : i; go(held); }
      function under(e) {
        var b = stage.getBoundingClientRect(), i = 0;
        var x = (e.clientX - b.left) / b.width + ((e.clientY - b.top) / b.height - 0.5) * SLANT;
        while (i < 3 && x > goal[i + 1]) i++;
        return i;
      }
      stage.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var i = under(e); if (i !== open) go(i); });
      stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') go(held); });
      stage.addEventListener('click', function (e) { toggle(under(e)); });
      chips.forEach(function (c, i) { c.addEventListener('click', function () { toggle(i); }); });
      window.addEventListener('resize', function () { if (open < 0) { goal = rest(); if (!raf) { now = goal.slice(); draw(); } } }, { passive: true });
      goal = rest();
      now = goal.slice();
      // Entrée : le bouton arrive entier, puis se coupe en quatre
      if (!calm && 'IntersectionObserver' in window) {
        now = [0, 1.1, 1.1, 1.1, 1];
        new IntersectionObserver(function (seen, io) {
          if (!seen[0].isIntersecting) return;
          io.disconnect();
          setTimeout(function () { if (open < 0) go(-1); }, 600);
        }, { threshold: 0.5 }).observe(stage);
      }
      draw();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.body.appendChild(bar);
    setupSpy();
    setupSpecFigures();
    setupTokenDemos();
    setupCuts();
    update();
  });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', update, { passive: true });
})();
