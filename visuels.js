/* ============================================================
   Visuels à manipuler des pages d'étude (styles : visuels.css)
   Les textes et les images de départ sont dans la page ; ce
   script ajoute le choix, le changement de marque et la poignée.
   Chargé avant study-extras.js, qui ajoute l'agrandissement.
   ============================================================ */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // fait f une seule fois : à l'approche (marge) ou quand une bonne part est à l'écran (seuil)
  function once(el, f, opt) {
    if (!window.IntersectionObserver) return f();
    var o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); f(); } }, opt);
    o.observe(el);
  }
  var NEAR = { rootMargin: '700px 0px' }, SEEN = { threshold: 0.4 };
  var each = function (l, f) { [].forEach.call(l, f); };

  // --- Un parcours à la fois ---
  each(document.querySelectorAll('[data-route]'), function (fig) {
    var lots = fig.querySelectorAll('.route__un'), bar = document.createElement('div');
    bar.className = 'route__choix'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', fig.dataset.route);
    function pick(n) {
      each(lots, function (l, i) { l.hidden = i !== n; bar.children[i].setAttribute('aria-pressed', i === n); });
      var ol = lots[n].querySelector('ol'); ol.scrollLeft = 0; reach();
    }
    function reach() { // liste qui défile sur petit écran : accessible aussi au clavier
      each(lots, function (l) { var ol = l.querySelector('ol'); if (l.hidden) return; if (ol.scrollWidth > ol.clientWidth + 2) ol.tabIndex = 0; else ol.removeAttribute('tabindex'); });
    }
    each(lots, function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = l.querySelector('h3').textContent;
      b.addEventListener('click', function () { pick(i); }); bar.appendChild(b);
    });
    fig.prepend(bar); fig.classList.add('is-on'); pick(0);
    window.addEventListener('resize', reach, { passive: true });
    once(fig, function () { each(fig.querySelectorAll('img'), function (im) { im.loading = 'eager'; }); }, NEAR); // pas d'attente au changement de parcours
    once(fig, function () { fig.classList.add('is-vu'); }, { threshold: 0.3 });
  });

  // --- Une interface, plusieurs marques : la nouvelle s'étend depuis son bouton ---
  each(document.querySelectorAll('[data-marque]'), function (fig) {
    var scr = fig.querySelector('.marque__ecran'), row = fig.querySelector('.marque__choix'), btns = row.querySelectorAll('button'), top = 1, taken = false, ready = false;
    each(btns, function (b, i) {
      if (i) { var im = new Image(2000, 1250); im.alt = b.dataset.alt; im.setAttribute('aria-hidden', 'true'); im.style.zIndex = 0; scr.appendChild(im); }
      b.addEventListener('click', function () { taken = true; load(); pick(i); });
    });
    scr.children[0].style.zIndex = 1; row.hidden = false;
    function load() { if (!ready) { ready = true; each(btns, function (b, i) { if (i) scr.children[i].src = b.dataset.img; }); } }
    function pick(n) {
      var im = scr.children[n], b = btns[n], e = scr.getBoundingClientRect(), r = b.getBoundingClientRect();
      if (+im.style.zIndex === top) return;
      var go = function () {
        each(btns, function (x, i) { x.setAttribute('aria-pressed', i === n); var s = scr.children[i]; s.classList.toggle('is-on', i === n); if (i === n) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); });
        im.style.zIndex = ++top; fig.style.setProperty('--c', b.style.getPropertyValue('--p'));
        var x = r.left + r.width / 2 - e.left, y = r.top - e.top, d = Math.hypot(Math.max(x, e.width - x), y);
        if (!still && im.animate) im.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + d + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 900, easing: 'cubic-bezier(.45,0,.2,1)' });
      };
      im.complete && im.naturalWidth ? go() : im.decode().then(go, function () {}); // image absente : on garde la marque en place
    }
    once(fig, load, NEAR);
    // un seul tour de démonstration, interrompu dès que le visiteur choisit
    if (!still) once(fig, function () { [1, 2, 3, 0].forEach(function (n, k) { setTimeout(function () { if (!taken) pick(n); }, 900 + k * 1150); }); }, SEEN);
  });

  // --- Avant et après, superposés ---
  each(document.querySelectorAll('[data-avap]'), function (fig) {
    var inp = document.createElement('input'), bar = document.createElement('div'), taken = false, END = 55;
    inp.type = 'range'; inp.min = 0; inp.max = 100; inp.step = 0.5; inp.value = END; inp.autocomplete = 'off'; inp.setAttribute('aria-label', fig.dataset.avap);
    bar.className = 'avap__barre'; bar.innerHTML = '<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 5l-6 6 6 6M15 5l6 6-6 6"/></svg>';
    var put = function (v) { fig.style.setProperty('--p', v + '%'); };
    inp.addEventListener('input', function () { taken = true; put(inp.value); });
    fig.appendChild(bar); fig.appendChild(inp); fig.classList.add('is-on');
    if (still) return;
    put(100);
    once(fig, function () { // la poignée balaie une fois, s'arrête sur l'après, puis c'est au visiteur
      var t0 = 0, soft = function (u) { u = Math.min(1, Math.max(0, u)); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
      requestAnimationFrame(function step(t) {
        if (taken) return;
        t0 = t0 || t;
        var d = t - t0, v = 100 - 97 * soft((d - 700) / 1500) + (END - 3) * soft((d - 3500) / 1200);
        put(v); inp.value = v;
        if (d < 4700) requestAnimationFrame(step);
      });
    }, SEEN);
  });
})();
