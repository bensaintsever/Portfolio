/* « À vous de trancher » : le visiteur choisit un côté, puis découvre mon arbitrage.
   Les textes sont dans la page (.duel__list), lisibles sans JavaScript ; ici, le jeu et les dessins. */
(function () {
  var FR = document.documentElement.lang !== 'en', calm = matchMedia('(prefers-reduced-motion: reduce)');
  var R = function (x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r == null ? 6 : r) + '" fill="' + f + '"/>'; };
  var T = function (x, y, t, s, a, f) { return '<text x="' + x + '" y="' + y + '" font-size="' + (s || 15) + '"' + (a ? ' text-anchor="' + a + '"' : '') + (f ? ' style="fill:' + f + '"' : '') + '>' + t + '</text>'; };
  var tick = function (x, y, c) { return '<circle cx="' + x + '" cy="' + y + '" r="10" fill="' + (c || '#1f9d57') + '"/><path d="M' + (x - 4.5) + ' ' + y + 'l3.3 3.4 6-6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var phone = function (head, body) { return R(125, 0, 170, 300, '#07070a', 26) + R(130, 5, 160, 290, '#fff', 21) + T(210, 38, head, 15.5, 'middle') + body; };
  var button = function (t) { return R(144, 242, 132, 38, '#c4161e', 9) + T(210, 266, t, 15.5, 'middle', '#fff'); };
  var win = function (body) { return R(0, 14, 420, 272, '#fff', 12) + '<path d="M0 26a12 12 0 0 1 12-12h396a12 12 0 0 1 12 12v18H0z" fill="#c4161e"/>' + T(16, 35, FR ? 'Panier' : 'Cart', 15, '', '#fff') + body; };
  var lines = function (x, y, w, n, gap, f) { for (var s = '', i = 0; i < n; i++) s += R(x, y + i * gap, w * [1, .8, .92, .7, .86][i % 5], 7, f || 'var(--l)', 3); return s; };
  var row = function (y, n, name, pts, extra, bg) { return R(70, y, 280, 48, bg || '#fff', 12) + T(88, y + 30, n, 18) + '<circle cx="126" cy="' + (y + 24) + '" r="14" fill="var(--g)"/>' + T(150, y + 30, name, 18) + (pts ? T(304, y + 30, pts, 17, 'end') : '') + extra; };
  var radar = function (cx, cy, r) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#0d1130"/>' + [1, .66, .33].map(function (k) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r * k + '" fill="none" stroke="#7d86c9" stroke-width="1.5"/>'; }).join('') + '<path d="M' + cx + ' ' + (cy - r) + 'v' + 2 * r + 'M' + (cx - r) + ' ' + cy + 'h' + 2 * r + '" stroke="#7d86c9" stroke-width="1" opacity=".6"/>' + [[-.42, -.3, 40], [.36, -.5, 120], [.5, .3, 200], [-.2, .48, 300]].map(function (p, i) { return '<path transform="translate(' + (cx + p[0] * r) + ' ' + (cy + p[1] * r) + ') rotate(' + p[2] + ')" d="M0-10l7 18-7-4-7 4z" fill="' + (i ? '#fff' : '#ffd54a') + '"/>'; }).join(''); };
  var arc = function (cx, cy, r, a, b, w, c) { var p = function (t) { return (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t)).toFixed(1); }; return '<path d="M' + p(a) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(b) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; };

  var D = FR ? ['L', 'M', 'M', 'J', 'V'] : ['M', 'T', 'W', 'T', 'F'];
  var ART = {
    formulaire: phone(FR ? 'Ajouter des heures' : 'Add hours', [[FR ? 'Chantier' : 'Site', FR ? 'Les Ormes' : 'Elm Row'], [FR ? 'Jour' : 'Day', FR ? 'Jeudi 16' : 'Thursday 16'], [FR ? 'Heures' : 'Hours', '4']].map(function (f, i) { return T(144, 72 + i * 56, f[0], 13) + '<rect x="144.75" y="' + (79.75 + i * 56) + '" width="130.5" height="29.5" rx="6" fill="#fff" stroke="var(--g)" stroke-width="1.5"/>' + T(154, 100 + i * 56, f[1], 14.5); }).join('') + button(FR ? 'Enregistrer' : 'Save')),
    case: phone(FR ? 'Pointage semaine' : 'Weekly hours', D.map(function (d, i) { return T(152 + i * 29, 68, d, 13.5, 'middle'); }).join('') + [[FR ? 'Les Ormes' : 'Elm Row', '8', '8', '8', '4', ''], [FR ? 'Le Parc' : 'The Park', '', '', '', '4', '8']].map(function (r, y) { return T(140, 90 + y * 56, r[0], 13) + r.slice(1).map(function (h, x) { var on = y && x === 3; return '<rect x="' + (140 + x * 29) + '" y="' + (97 + y * 56) + '" width="24" height="27" rx="5" fill="' + (on ? '#ffe9ea' : '#fff') + '" stroke="' + (on ? '#c4161e' : 'var(--g)') + '" stroke-width="' + (on ? 3 : 1.5) + '"/>' + T(152 + x * 29 - (on ? 2 : 0), 116 + y * 56, h, 15, 'middle') + (on ? '<path d="M' + (158 + x * 29) + ' ' + (103 + y * 56) + 'v15" stroke="#c4161e" stroke-width="2"/>' : ''); }).join(''); }).join('') + R(130, 192, 160, 30, 'var(--l)', 0) + D.map(function (d, i) { return T(152 + i * 29, 212, '8', 14, 'middle'); }).join('') + button(FR ? 'Pointer' : 'Submit')),
    panier: win(lines(16, 60, 190, 3, 16) + R(16, 116, 250, 1.5, 'var(--g)', 0) + [0, 1, 2, 3, 4].map(function (i) { return R(16, 128 + i * 30, 18, 18, 'var(--l)', 4) + R(42, 133 + i * 30, 90 - i * 7, 8, 'var(--g)', 4) + R(150, 133 + i * 30, 34, 8, 'var(--l)', 4) + R(196, 133 + i * 30, 26, 8, 'var(--l)', 4) + R(234, 133 + i * 30, 32, 8, 'var(--g)', 4); }).join('') + R(284, 56, 122, 92, 'var(--l)', 8) + lines(296, 70, 90, 4, 18, 'var(--g)') + R(284, 158, 122, 76, '#ffe9ea', 8) + '<rect x="284" y="158" width="122" height="76" rx="8" fill="none" stroke="#c4161e" stroke-width="2.5"/>' + T(296, 180, FR ? 'Devis scanné' : 'Scanned quote', 13.5) + lines(296, 192, 90, 2, 14, '#e2a4a7') + R(284, 244, 58, 28, 'var(--l)', 6) + R(348, 244, 58, 28, '#c4161e', 6)),
    modale: win(lines(16, 60, 200, 3, 16) + [0, 1, 2, 3, 4].map(function (i) { return R(16, 128 + i * 30, 240, 10, 'var(--l)', 4); }).join('') + R(290, 60, 114, 190, 'var(--l)', 8) + '<path d="M0 44h420v230a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12z" fill="#15161d" opacity=".62"/>' + R(58, 60, 304, 206, '#fff', 12) + T(76, 88, FR ? 'Vérifier le devis' : 'Check the quote', 17) + R(76, 102, 92, 146, '#f6f1e4', 4) + lines(86, 116, 72, 3, 14, '#d8cfb6') + R(86, 162, 72, 7, '#b9ae90', 3) + R(86, 180, 60, 7, '#b9ae90', 3) + R(86, 198, 66, 7, '#b9ae90', 3) + [0, 1, 2].map(function (i) { return R(182, 102 + i * 34, 162, 27, 'var(--l)') + R(192, 111 + i * 34, 80 - i * 12, 9, 'var(--k)', 4) + tick(328, 115.5 + i * 34); }).join('') + R(214, 212, 130, 36, '#c4161e', 9) + T(279, 235, FR ? 'Ajouter' : 'Add', 15, 'middle', '#fff')),
    direct: '<circle cx="80" cy="24" r="7" fill="#ff5a4f"/>' + T(97, 31, FR ? 'En direct' : 'Live', 19, '', '#fff') + [['1', 'Alex', '09:58'], ['2', 'Marcus', '11:30'], ['3', 'Lina', '11:42'], ['4', 'Thomas', '12:00']].map(function (r, i) { return row(52 + i * 56, r[0], r[1], r[2], T(334, 83 + i * 56, '?', 23, 'end', '#e0463c'), i ? '' : '#ffdedb'); }).join('') + '<path d="M368 244c34-46 34-118 0-166m0 0l-2 19m2-19l17 9" fill="none" stroke="#ff8b82" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    valide: '<circle cx="80" cy="24" r="7" fill="var(--g)"/>' + T(97, 31, FR ? 'Provisoire' : 'Provisional', 19, '', '#fff') + [['1', 'Marcus', '11:30'], ['2', 'Lina', '11:42'], ['3', 'Thomas', '12:00']].map(function (r, i) { return row(52 + i * 56, r[0], r[1], r[2], tick(328, 76 + i * 56)); }).join('') + '<rect x="71" y="221" width="278" height="46" rx="11" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 7" opacity=".85"/>' + T(88, 250, 'Alex', 18, '', '#fff') + T(332, 250, FR ? 'à valider' : 'to validate', 17, 'end', '#fff'),
    cercle: radar(210, 150, 88) + '<circle cx="210" cy="150" r="121" fill="none" stroke="#fff" stroke-width="38" opacity=".16"/>' + [[-1.5, -1.05, '#b79cff'], [-.85, -.3, '#fff'], [.05, .5, '#b79cff'], [.8, 1.6, '#b79cff'], [1.95, 2.4, '#fff'], [2.9, 3.6, '#b79cff']].map(function (a) { return arc(210, 150, 121, a[0], a[1], 26, a[2]); }).join('') + '<path d="M210 8v44" stroke="#ffd54a" stroke-width="4" stroke-linecap="round"/>',
    ligne: radar(210, 114, 112) + R(0, 240, 420, 52, 'rgba(255,255,255,.16)', 10) + [[14, 58, '#b79cff'], [80, 46, '#fff'], [134, 60, '#b79cff'], [222, 74, '#b79cff'], [306, 42, '#fff'], [356, 52, '#b79cff']].map(function (a) { return R(a[0], 251, a[1], 30, a[2], 7); }).join('') + '<path d="M210 232v66" stroke="#ffd54a" stroke-width="4" stroke-linecap="round"/>'
  };


  var W = FR
    ? { pick: 'Choisissez un côté. Je vous dis ensuite ce que j\'ai fait, et pourquoi.', me: ['Comme moi : ', 'J\'ai fait l\'inverse : '], we: ['Comme nous : ', 'Nous avons fait l\'inverse : '], next: 'Dilemme suivant', end: 'Voir le résultat', again: 'Recommencer', read: 'Lire l\'étude →', talk: 'On en parle ?', sum: 'Chaque bande mène à l\'étude.', out: ['Jamais d\'accord', 'D\'accord une fois sur quatre', 'D\'accord deux fois sur quatre', 'D\'accord trois fois sur quatre', 'D\'accord sur toute la ligne'] }
    : { pick: 'Pick a side. Then I\'ll tell you what I did, and why.', me: ['Same as me: ', 'I did the opposite: '], we: ['Same as us: ', 'We did the opposite: '], next: 'Next dilemma', end: 'See the result', again: 'Start over', read: 'Read the study →', talk: 'Shall we talk?', sum: 'Each band leads to its study.', out: ['We never agreed', 'We agreed once out of four', 'We agreed twice out of four', 'We agreed three times out of four', 'We agreed all the way'] };
  var svg = function (k) { return '<svg class="duel__art" viewBox="0 0 420 300" aria-hidden="true">' + ART[k] + '</svg>'; };
  var SIDE = function (k) { return '<button type="button" class="duel__side duel__side--' + k + '"><span class="duel__in"><span class="duel__pic"></span><span class="duel__label"><svg class="duel__check" viewBox="0 0 18 18" aria-hidden="true"><path d="M3.5 9.5l3.6 3.6 7.4-8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="duel__name"></span></span></span></button>'; };

  document.querySelectorAll('[data-duel]').forEach(function (el) {
    var items = [].map.call(el.querySelectorAll('.duel__list li'), function (li) {
      var t = function (s) { return li.querySelector(s).textContent.trim(); }, no = t('s'), yes = t('b'), a = li.dataset.mine === 'a';
      return { q: li.querySelector('h3').innerHTML, a: [li.dataset.a, a ? yes : no], b: [li.dataset.b, a ? no : yes], mine: li.dataset.mine, tone: li.dataset.tone, who: li.dataset.who === 'we' ? W.we : W.me, yes: yes, why: t('.duel__why'), to: li.querySelector('a').getAttribute('href'), name: li.dataset.name };
    });
    var game = document.createElement('div');
    game.innerHTML = '<div class="duel__top"><h3 class="duel__q" id="duel-q"></h3><ol class="duel__dots" aria-hidden="true">' + items.map(function () { return '<li></li>'; }).join('') + '</ol></div>'
      + '<div class="duel__stage" role="group" aria-labelledby="duel-q">' + SIDE('a') + SIDE('b') + '<ul class="duel__sum" hidden></ul></div>'
      + '<div class="duel__foot"><p class="duel__say" role="status"></p><div class="duel__act"><a href="#contact" hidden></a><button type="button" class="duel__next" hidden></button></div></div>';
    el.append(game); el.classList.add('is-on');
    var $ = function (s) { return game.querySelector(s); }, at = 0, picks = [];
    var q = $('.duel__q'), side = { a: $('.duel__side--a'), b: $('.duel__side--b') }, sum = $('.duel__sum'), next = $('.duel__next'), link = $('.duel__act a'), say = $('.duel__say'), dots = game.querySelectorAll('.duel__dots li');

    function tell(strong, text) { say.textContent = ''; if (strong) { var b = document.createElement('b'); b.textContent = strong; say.append(b); } say.append(text); }
    function dot() { dots.forEach(function (o, i) { o.className = i < at ? 'is-done' : i === at ? 'is-now' : ''; }); }
    function draw() {
      var d = items[at]; el.classList.remove('is-cut'); el.dataset.mine = d.mine; el.style.setProperty('--mine', d.tone);
      q.innerHTML = d.q; tell('', W.pick); next.hidden = link.hidden = sum.hidden = true; dot();
      ['a', 'b'].forEach(function (k) { side[k].hidden = false; side[k].removeAttribute('aria-disabled'); side[k].querySelector('.duel__pic').innerHTML = svg(d[k][0]); side[k].querySelector('.duel__name').textContent = d[k][1]; });
    }
    function choose(k) {
      if (picks.length > at) return;
      var d = items[at]; picks.push(k === d.mine); el.classList.add('is-cut'); side.a.setAttribute('aria-disabled', 'true'); side.b.setAttribute('aria-disabled', 'true');
      tell(d.who[picks[at] ? 0 : 1] + d.yes.charAt(0).toLowerCase() + d.yes.slice(1) + '.', d.why);
      link.href = d.to; link.textContent = W.read; next.textContent = at < items.length - 1 ? W.next : W.end; link.hidden = next.hidden = false;
    }
    function finish() {
      q.textContent = W.out[picks.filter(Boolean).length] + '.'; tell('', W.sum); dot(); side.a.hidden = side.b.hidden = true;
      sum.innerHTML = items.map(function (d, i) { return '<li style="--i:' + i + '"><a style="--tone:' + d.tone + '" href="' + d.to + '"><span class="duel__band">' + svg(d[d.mine][0]) + '<span><b></b><span></span></span></span></a></li>'; }).join('');
      sum.querySelectorAll('a').forEach(function (a, i) { a.querySelector('b').textContent = items[i].yes; a.querySelector('b + span').textContent = items[i].name; });
      sum.hidden = false; link.href = '#contact'; link.textContent = W.talk; next.textContent = W.again;
    }
    /* petit écran : la question suivante peut être au-dessus de l'écran, on y remonte */
    function top() { if (q.getBoundingClientRect().top < 80) q.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); }
    side.a.addEventListener('click', function () { choose('a'); });
    side.b.addEventListener('click', function () { choose('b'); });
    next.addEventListener('click', function () {
      if (at === items.length) { at = 0; picks = []; } else at++;
      if (at === items.length) { finish(); sum.querySelector('a').focus({ preventScroll: true }); } else { draw(); side.a.focus({ preventScroll: true }); }
      top();
    });
    draw();
  });
})();
