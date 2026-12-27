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
      'athlete-light': { bg: '#e2f266', text: '#111111', surface: '#f2f2f2' },
      'athlete-dark':  { bg: '#e2f266', text: '#111111', surface: '#111111' },
      'coach-light':   { bg: '#6151ed', text: '#ffffff', surface: '#f2f2f2' },
      'owner-dark':    { bg: '#6151ed', text: '#ffffff', surface: '#111111' }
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

  // --- Agrandir une image : plein écran, défilement libre, flèches entre les images d'une même galerie ---
  function setupZoom() {
    var FR = document.documentElement.lang !== 'en', T = FR ? ['Agrandir', 'Fermer', 'Image précédente', 'Image suivante'] : ['Enlarge', 'Close', 'Previous image', 'Next image'];
    var icon = function (d) { return '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; };
    var dlg = document.createElement('dialog');
    if (!dlg.showModal) return;
    dlg.className = 'zoom';
    dlg.innerHTML = '<div class="zoom__bar"><p></p><button type="button" aria-label="' + T[2] + '">' + icon('M12 4l-6 6 6 6') + '</button><button type="button" aria-label="' + T[3] + '">' + icon('M8 4l6 6-6 6') + '</button><button type="button" aria-label="' + T[1] + '">' + icon('M5 5l10 10M15 5L5 15') + '</button></div><div class="zoom__view" tabindex="0"><img alt=""></div>';
    var text = dlg.querySelector('p'), btn = dlg.querySelectorAll('button'), view = dlg.querySelector('.zoom__view'), big = view.querySelector('img'), group = [], at = 0;
    function size() {
      var w = big.naturalWidth, h = big.naturalHeight, vw = view.clientWidth, vh = view.clientHeight - 24;
      if (!w) return;
      // écran de téléphone : entier ; vue large sur petit écran : lisible, à faire glisser ; sinon toute la largeur
      var full = w / h < 0.55 ? Math.min(vh * w / h, vw * 0.92) : vw < 760 && w > h ? Math.min(w, vh * 0.8 * w / h, vw * 2.4) : Math.min(w, vw * 0.94, w < h ? 900 : 1700);
      if (w / h < 0.4) full = Math.min(w, vw * 0.92);
      big.style.width = Math.round(full) + 'px';
    }
    function show(i) {
      at = (i + group.length) % group.length;
      var im = group[at], item = im.closest('.gallery__item, .route li'), cap = item && item.querySelector('.gallery__caption, .route__mot');
      big.style.width = ''; big.alt = im.alt; big.src = im.dataset.grand || im.currentSrc || im.src;
      text.textContent = cap ? cap.textContent : im.alt;
      view.scrollTo(0, 0); size();
    }
    function open(im) {
      var g = im.closest('.gallery, .parcours, .route__un, .marque, .avap, .tache');
      group = g ? [].slice.call(g.querySelectorAll('.gallery__item img, .parcours__tel img, .route__tel img, .marque__ecran img, .avap img, .tache__e img')) : [im];
      btn[0].hidden = btn[1].hidden = group.length < 2;
      dlg.showModal(); show(group.indexOf(im));
      document.documentElement.style.overflow = 'hidden';
    }
    big.addEventListener('load', size);
    btn[0].addEventListener('click', function () { show(at - 1); });
    btn[1].addEventListener('click', function () { show(at + 1); });
    btn[2].addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    dlg.addEventListener('click', function (e) { if (e.target === view) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (group.length < 2 || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.preventDefault(); show(at + (e.key === 'ArrowLeft' ? -1 : 1));
    });
    window.addEventListener('resize', function () { if (dlg.open) size(); }, { passive: true });
    document.body.appendChild(dlg);
    document.querySelectorAll('.study__image > img, .study__image > picture > img, .gallery__item > img').forEach(function (im) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'zoom-btn'; b.innerHTML = icon('M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6');
      b.setAttribute('aria-label', T[0] + ' : ' + im.alt);
      if (im.closest('.gallery__item')) { // le bouton se cale sur l'image, pas sur sa légende
        var shot = document.createElement('span');
        shot.className = 'shot'; im.before(shot); shot.appendChild(im);
      }
      var bloc = im.parentNode.nodeName === 'PICTURE' ? im.parentNode : im; // une image par format d'écran
      bloc.parentNode.classList.add('has-zoom');
      bloc.after(b);
      im.addEventListener('click', function () { b.focus(); open(im); });
      b.addEventListener('click', function () { open(im); });
    });
    document.querySelectorAll('.route, .marque, .avap, .tache').forEach(function (fig) { // visuels.js : le bouton ouvre ce qui est affiché
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'zoom-btn'; b.innerHTML = icon('M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6');
      b.setAttribute('aria-label', FR ? 'Agrandir' : 'Enlarge');
      (fig.querySelector('.marque__choix, .tache__choix') || fig).appendChild(b);
      b.addEventListener('click', function () { open(fig.querySelector('.route__un:not([hidden]) img, .marque__ecran img.is-on, .avap img, .tache__e img.is-on')); });
      fig.querySelectorAll('.route__tel img, .marque__ecran img').forEach(function (im) { im.addEventListener('click', function () { b.focus({ preventScroll: true }); open(im); }); });
    });
    document.querySelectorAll('.parcours').forEach(function (fig) { // un seul bouton : il ouvre le téléphone le plus proche du milieu de l'écran
      var ims = [].slice.call(fig.querySelectorAll('.parcours__tel img')), b = document.createElement('button');
      var loin = function (im) { var r = im.getBoundingClientRect(); return Math.abs(r.top + r.height / 2 - innerHeight / 2); };
      b.type = 'button'; b.className = 'zoom-btn'; b.innerHTML = icon('M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6');
      b.setAttribute('aria-label', FR ? 'Agrandir les écrans' : 'Enlarge the screens');
      barre(fig).appendChild(b);
      b.addEventListener('click', function () { open(ims.slice().sort(function (x, y) { return loin(x) - loin(y); })[0]); });
      ims.forEach(function (im) { im.addEventListener('click', function () { b.focus({ preventScroll: true }); open(im); }); });
    });
  }

  // --- IBAT Achat : les téléphones arrivent un par un en descendant la page, puis flottent ---
  // Sans script ou sans animation, la même composition s'affiche, immobile.
  function setupParcours() {
    var fig = document.querySelector('[data-parcours]');
    if (!fig || !window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var FR = document.documentElement.lang !== 'en', T = FR ? ['Mettre l\'animation en pause', 'Reprendre l\'animation'] : ['Pause the animation', 'Resume the animation'];
    var btn = document.createElement('button'), held = false;
    btn.type = 'button'; btn.className = 'zoom-btn';
    function label() {
      btn.setAttribute('aria-label', T[held ? 1 : 0]);
      btn.innerHTML = '<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="' + (held ? 'M7 4.5v11l8.5-5.5z' : 'M6 4.5h2.8v11H6zM11.2 4.5H14v11h-2.8z') + '"/></svg>';
      fig.classList.toggle('is-still', held);
    }
    btn.addEventListener('click', function () { held = !held; label(); });
    label();
    barre(fig).prepend(btn);
    fig.classList.add('is-anime');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var pas = e.target.parentNode, im = e.target.querySelector('img');
        pas.classList.toggle('is-off', !e.isIntersecting); // rien ne tourne hors de l'écran
        if (e.intersectionRatio < 0.3 || pas.dataset.vu) return;
        pas.dataset.vu = '1';
        var go = function () { pas.classList.add('is-in'); };
        im.decode ? im.decode().then(go, go) : go();
        setTimeout(go, 2500); // image lente : on montre quand même l'étape
      });
    }, { threshold: [0, 0.3] });
    fig.querySelectorAll('.parcours__tel').forEach(function (t) { io.observe(t); });
  }
  // Boutons du parcours : ils suivent la lecture en haut du cadre
  function barre(fig) {
    var b = fig.querySelector('.parcours__cmd');
    if (!b) { b = document.createElement('div'); b.className = 'parcours__cmd'; fig.prepend(b); }
    return b;
  }

  // --- Détail replié : la page change de hauteur, les révélations se recalent ---
  document.addEventListener('toggle', function (e) {
    if (e.target.matches && e.target.matches('.more') && window.ScrollTrigger) window.ScrollTrigger.refresh();
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    document.body.appendChild(bar);
    setupZoom();
    setupParcours();
    setupSpy();
    setupSpecFigures();
    setupTokenDemos();
    setupCuts();
    update();
  });
  // Lien direct vers une étude (…#dashboard) : le défilement du navigateur est parfois coupé
  // pendant le chargement. On se replace une fois la page prête, sauf si le visiteur a déjà bougé.
  var moved = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(function (n) { window.addEventListener(n, function () { moved = true; }, { passive: true, once: true }); });
  window.addEventListener('load', function () {
    var to = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (to) [60, 600].forEach(function (t) { setTimeout(function () { if (!moved) to.scrollIntoView({ behavior: 'instant' }); }, t); });
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', update, { passive: true });
})();
