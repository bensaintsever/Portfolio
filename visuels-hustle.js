/* ============================================================
   Hustle Up, l'animation de fin de séance en grand format (.bravo, styles : visuels.css)
   Redessinée d'après la planche d'images clés de la maquette : des barres à 50° remplissent
   l'écran, « Congrats! » apparaît, deux poings se tapent. Elle joue une fois et s'arrête sur
   le choc. La planche ne donne pas les durées, elles sont choisies dans RYTHME.
   Sans ce script, l'image du choc reste affichée.
   ============================================================ */
(function () {
  const boxes = document.querySelectorAll('[data-bravo]'); if (!boxes.length) return;
  const NS = 'http://www.w3.org/2000/svg', JAUNE = '#dcf247', ENCRE = '#16151d', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOT = 'M89.2 1Q84.3 1 80.7 -0.8Q77.2 -2.6 74.9 -5.4Q72.7 -8.2 71.7 -11.5Q70.6 -14.8 70.6 -17.8V-18.9Q70.6 -22.3 71.7 -25.7Q72.8 -29 75 -31.7Q77.3 -34.4 80.7 -36Q84.2 -37.6 89 -37.6Q93.9 -37.6 97.6 -35.8Q101.3 -34.1 103.5 -30.8Q105.7 -27.6 106.2 -23.3H99Q98.6 -25.8 97.2 -27.5Q95.9 -29.3 93.7 -30.1Q91.6 -31 89 -31Q86.3 -31 84.2 -30.1Q82.1 -29.2 80.7 -27.5Q79.3 -25.8 78.5 -23.4Q77.8 -21.1 77.8 -18.3Q77.8 -15.6 78.5 -13.3Q79.3 -11 80.7 -9.3Q82.2 -7.6 84.3 -6.6Q86.4 -5.7 89.2 -5.7Q93.3 -5.7 96.2 -7.7Q99 -9.7 99.6 -13.4H106.8Q106.3 -9.5 104.1 -6.2Q102 -3 98.2 -1Q94.4 1 89.2 1ZM125.3 1Q121.7 1 118.9 -0.2Q116.2 -1.4 114.3 -3.3Q112.4 -5.3 111.4 -7.8Q110.4 -10.3 110.4 -13V-14.1Q110.4 -16.9 111.5 -19.4Q112.5 -21.9 114.4 -23.9Q116.3 -25.9 119.1 -27Q121.9 -28.2 125.3 -28.2Q128.8 -28.2 131.5 -27Q134.3 -25.9 136.2 -23.9Q138.1 -21.9 139.1 -19.4Q140.1 -16.9 140.1 -14.1V-13Q140.1 -10.3 139.2 -7.8Q138.2 -5.3 136.3 -3.3Q134.4 -1.4 131.6 -0.2Q128.9 1 125.3 1ZM125.3 -5Q127.9 -5 129.6 -6.1Q131.4 -7.3 132.3 -9.2Q133.2 -11.1 133.2 -13.6Q133.2 -16.1 132.2 -18Q131.3 -19.9 129.5 -21.1Q127.8 -22.2 125.3 -22.2Q122.9 -22.2 121.1 -21.1Q119.3 -19.9 118.3 -18Q117.4 -16.1 117.4 -13.6Q117.4 -11.1 118.3 -9.2Q119.2 -7.3 121 -6.1Q122.8 -5 125.3 -5ZM146.3 0V-27.2H151.8V-15.5H151.3Q151.3 -19.7 152.4 -22.5Q153.5 -25.3 155.6 -26.7Q157.8 -28.1 161.1 -28.1H161.4Q166.2 -28.1 168.7 -24.9Q171.3 -21.8 171.3 -15.6V0H164.3V-16.2Q164.3 -18.7 162.9 -20.2Q161.4 -21.8 158.9 -21.8Q156.4 -21.8 154.8 -20.2Q153.2 -18.6 153.2 -16V0ZM189.3 10.7Q187.4 10.7 185.4 10.6Q183.3 10.4 181.6 10.2V4.4Q183.4 4.6 185.4 4.7Q187.5 4.9 189.3 4.9Q192.6 4.9 194.7 4.1Q196.8 3.3 197.8 1.6Q198.8 -0.2 198.8 -2.8V-8.2L200.3 -11.6Q200.1 -7.8 198.7 -5.2Q197.3 -2.6 194.9 -1.2Q192.5 0.2 189.3 0.2Q186.5 0.2 184.3 -0.9Q182 -1.9 180.3 -3.8Q178.7 -5.6 177.8 -8.1Q176.9 -10.6 176.9 -13.5V-14.5Q176.9 -17.4 177.8 -19.9Q178.8 -22.3 180.5 -24.2Q182.2 -26.1 184.5 -27.1Q186.9 -28.1 189.7 -28.1Q193.1 -28.1 195.6 -26.6Q198.1 -25.2 199.5 -22.4Q200.9 -19.6 201 -15.6L199.8 -15.4V-27.2H205.3V-3.2Q205.3 1.8 203.6 4.8Q201.9 7.9 198.4 9.3Q194.8 10.7 189.3 10.7ZM191.3 -5.8Q193.3 -5.8 195 -6.7Q196.7 -7.6 197.7 -9.3Q198.7 -11 198.7 -13.4V-15.1Q198.7 -17.4 197.6 -19Q196.6 -20.6 194.9 -21.5Q193.3 -22.3 191.3 -22.3Q189.1 -22.3 187.5 -21.3Q185.8 -20.2 184.8 -18.4Q183.9 -16.5 183.9 -14Q183.9 -11.5 184.8 -9.6Q185.8 -7.8 187.5 -6.8Q189.1 -5.8 191.3 -5.8ZM212.9 0V-27.2H218.4V-15.7H218.3Q218.3 -21.5 220.8 -24.5Q223.3 -27.6 228.2 -27.6H229.2V-21.5H227.3Q223.8 -21.5 221.8 -19.6Q219.9 -17.7 219.9 -14.2V0ZM250.3 0V-8.1H249.2V-17Q249.2 -19.4 248 -20.5Q246.9 -21.7 244.4 -21.7Q243.2 -21.7 241.4 -21.6Q239.7 -21.6 237.9 -21.5Q236.1 -21.4 234.7 -21.3V-27.3Q235.9 -27.4 237.3 -27.5Q238.8 -27.6 240.3 -27.6Q241.8 -27.6 243.2 -27.6Q247.4 -27.6 250.2 -26.5Q253 -25.4 254.4 -23Q255.8 -20.7 255.8 -16.9V0ZM241.5 0.7Q238.6 0.7 236.4 -0.4Q234.1 -1.4 232.9 -3.4Q231.7 -5.3 231.7 -8.1Q231.7 -11.1 233.2 -13Q234.6 -14.9 237.3 -15.8Q240 -16.8 243.6 -16.8H249.9V-12.6H243.5Q241.1 -12.6 239.8 -11.4Q238.5 -10.3 238.5 -8.4Q238.5 -6.6 239.8 -5.4Q241.1 -4.3 243.5 -4.3Q244.9 -4.3 246.2 -4.8Q247.4 -5.3 248.2 -6.6Q249.1 -7.9 249.2 -10.1L250.9 -8.1Q250.6 -5.3 249.5 -3.3Q248.4 -1.4 246.4 -0.3Q244.4 0.7 241.5 0.7ZM275.1 0.4Q271.4 0.4 268.9 -0.6Q266.5 -1.6 265.3 -3.9Q264.1 -6.3 264.1 -10.2L264.1 -34.9H270.7L270.6 -9.8Q270.6 -7.8 271.7 -6.7Q272.8 -5.6 274.8 -5.6H279V0.4ZM259.8 -22.1V-27.2H279V-22.1ZM294.7 0.9Q289.1 0.9 286 -1.5Q282.8 -3.9 282.6 -8.1H288.9Q289 -6.7 290.4 -5.6Q291.8 -4.4 294.8 -4.4Q297.4 -4.4 298.8 -5.3Q300.3 -6.2 300.3 -7.8Q300.3 -9.1 299.2 -9.9Q298.1 -10.7 295.4 -11L292.9 -11.2Q288.4 -11.7 285.9 -13.8Q283.5 -15.9 283.5 -19.4Q283.5 -22.2 284.9 -24.1Q286.3 -26.1 288.8 -27Q291.2 -28 294.4 -28Q299.5 -28 302.6 -25.8Q305.7 -23.6 305.8 -19.3H299.6Q299.5 -20.7 298.2 -21.7Q296.9 -22.7 294.4 -22.7Q292.2 -22.7 291 -21.9Q289.8 -21 289.8 -19.7Q289.8 -18.4 290.8 -17.7Q291.7 -17 293.9 -16.7L296.4 -16.5Q301.2 -16 303.9 -13.8Q306.6 -11.7 306.6 -8Q306.6 -5.3 305.1 -3.3Q303.7 -1.4 301 -0.3Q298.4 0.9 294.7 0.9ZM312.6 -11.9V-36.6H319.7V-11.9ZM312.1 0V-7.4H320.3V0Z';
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const clamp = v => Math.max(0, Math.min(1, v)), seg = (p, a, b) => clamp((p - a) / (b - a)), out = t => 1 - (1 - t) ** 3, inn = t => t * t * t, mix = (a, b, t) => a + (b - a) * t;

  /* le temps en secondes, et la position en images clés : 0 = noir, 3 = plein jaune, 4 = poings en place, 5 = choc */
  const RYTHME = [[0, 0], [1.05, 3], [1.65, 4], [2.35, 5]], FIN = 2.35, CHOC = 5;
  const place = t => { let i = 0; while (i < RYTHME.length - 2 && t > RYTHME[i + 1][0]) i++; const [a, pa] = RYTHME[i], [b, pb] = RYTHME[i + 1]; return mix(pa, pb, clamp((t - a) / (b - a))); };

  /* les barres : des voies parallèles, 65 unités d'écart, chacune avec son départ */
  const DX = .637, DY = -.771, NX = .771, NY = .637, PAS = 65, RAYON = 35;
  function voies(W, H) {
    const l = []; let g = 7; const al = () => (g = (g * 16807) % 2147483647) / 2147483647; al(); al();
    for (let n = -21; n < NX * W + NY * H + PAS; n += PAS) l.push({ n, a: Math.max(-NX * n / DX, (NY * n - H) / -DY) - 82, b: Math.min((W - NX * n) / DX, NY * n / -DY) + 82, d: al() * 1.5 });
    return l;
  }

  /* les poings, au trait, relevés sur la maquette (1918 unités de large pour un écran de 390) */
  const GAUCHE = ['M97 457C150 415 190 350 250 310C310 270 372 247 430 263', 'M-9000 415H135', 'M538 298C560 312 582 322 612 322H830C875 322 892 345 892 385V420C892 455 885 475 862 490H770', 'M590 322C612 332 628 352 650 376L865 622C845 668 800 690 757 690C712 690 690 672 662 645L540 518C505 550 475 580 440 590C405 597 370 593 343 588', 'M878 490C898 520 898 625 878 655C898 688 898 790 878 822L882 850', 'M800 490H850C876 505 894 540 896 580', 'M468 596C480 640 512 655 545 655H665', 'M600 657C555 657 530 700 530 740C530 790 560 822 600 822H850L882 850', 'M592 830C572 850 572 880 572 905C572 950 600 985 640 988', 'M882 962C862 985 850 988 835 988H400C320 988 260 950 215 912C190 893 180 873 160 873H-9000'];
  const DROITE = ['M1822 457L1700 335C1650 290 1570 255 1525 255C1490 255 1430 290 1330 322H1085C1045 322 1028 345 1028 385V420C1028 455 1036 475 1058 490H1160', 'M1785 415H10900', 'M1330 322C1308 332 1290 352 1268 376L1055 622C1075 668 1118 690 1160 690C1208 690 1230 672 1258 645L1380 518C1415 550 1445 580 1480 590C1515 597 1550 593 1577 588', 'M1042 490C1022 520 1022 625 1042 655C1022 688 1022 790 1042 822C1026 850 1028 880 1028 905C1028 960 1050 988 1090 988H1388', 'M1120 490H1070C1044 505 1026 540 1024 580', 'M1452 596C1440 640 1408 655 1375 655H1255', 'M1320 657C1365 657 1390 700 1390 740C1390 790 1360 822 1320 822H1050', 'M1328 830C1348 850 1348 880 1348 905C1348 950 1320 985 1280 988', 'M1500 990C1600 990 1650 940 1700 900C1730 880 1742 873 1760 873H10900'];
  const ECLATS = [[978, 172, 978, 92], [896, 198, 850, 133], [1062, 198, 1108, 133], [978, 1088, 978, 1168], [896, 1062, 850, 1126], [1062, 1062, 1108, 1126]];

  function scene(W, H, z) {
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'xMidYMid slice', focusable: 'false' }), ech = 390 / 1918;
    el('rect', { width: W, height: H, fill: '#000' }, svg);
    const bars = el('g', { stroke: JAUNE, 'stroke-width': RAYON * 2, 'stroke-linecap': 'round' }, svg), V = voies(W, H).map(v => ({ ...v, l: el('line', { x1: NX * v.n + DX * v.a, y1: NY * v.n + DY * v.a }, bars) })), plein = el('rect', { width: W, height: H, fill: JAUNE }, svg);
    const g = el('g', { transform: `translate(${W / 2 - 195 * z} ${H / 2 - 562 * z}) scale(${z})` }, svg), mot = el('path', { d: MOT, fill: ENCRE }, g);
    const mains = el('g', { transform: `translate(0 481) scale(${ech})`, fill: 'none', stroke: ENCRE, 'stroke-width': 48, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g), mg = el('g', {}, mains), md = el('g', {}, mains);
    GAUCHE.forEach(d => el('path', { d }, mg)); DROITE.forEach(d => el('path', { d }, md));
    const ec = ECLATS.map(e => ({ e, l: el('line', { 'stroke-width': 50, opacity: .9, x1: e[0], y1: e[1] }, mains) })), loin = (W / 2 / z + 60) / ech;
    return {
      svg, draw(p) {
        plein.style.display = p >= 3 ? '' : 'none'; bars.style.display = p >= 3 ? 'none' : '';
        if (p < 3) for (const v of V) { const k = seg(p, v.d, v.d + 1.4), h = mix(v.a, v.b, k * k * (3 - 2 * k)); v.l.style.display = k ? '' : 'none'; v.l.setAttribute('x2', (NX * v.n + DX * h).toFixed(1)); v.l.setAttribute('y2', (NY * v.n + DY * h).toFixed(1)); }
        const m = out(seg(p, 3.3, 3.9)); mot.style.opacity = m.toFixed(3); mot.setAttribute('transform', `translate(0 ${(437.4 + 24 * (1 - m)).toFixed(2)})`);
        // arrivée des deux bords, élan, choc, retour en place
        mains.style.display = p > 3.1 ? '' : 'none';
        const x = p < 4 ? mix(loin, 0, out(seg(p, 3.15, 4))) : p < 4.3 ? 190 * out(seg(p, 4, 4.3)) : p < 4.5 ? mix(190, -44, inn(seg(p, 4.3, 4.5))) : mix(-44, 0, out(seg(p, 4.5, 4.9)));
        mg.setAttribute('transform', `translate(${(-x).toFixed(1)} 0)`); md.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
        const a = out(seg(p, 4.5, 4.9)); for (const { e, l } of ec) { l.style.display = a ? '' : 'none'; l.setAttribute('x2', e[0] + (e[2] - e[0]) * a); l.setAttribute('y2', e[1] + (e[3] - e[1]) * a); }
      }
    };
  }

  for (const box of boxes) {
    const img = box.querySelector('img'), alt = img.alt, bt = document.createElement('button'); let S, w = 0, t = 0, raf = 0, avant = 0, vu = false;
    bt.type = 'button'; bt.className = 'bravo__encore'; bt.setAttribute('aria-label', box.dataset.bravo); bt.title = box.dataset.bravo;
    bt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.300-5.200M7 3v4.300h4.300" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const pose = () => { const r = box.getBoundingClientRect(); w = r.width; const s = scene(Math.round(844 * r.width / r.height), 844, r.width < 700 ? 1.25 : 1.9); s.svg.setAttribute('role', 'img'); s.svg.setAttribute('aria-label', alt); s.svg.classList.add('bravo__anim'); (S ? S.svg : img).replaceWith(s.svg); S = s; S.draw(vu ? raf ? place(t) : CHOC : 0); };
    const fini = () => { raf = 0; box.classList.add('is-fini'); };
    const pas = n => { t += Math.min(.05, (n - avant) / 1000); avant = n; S.draw(place(t)); if (t < FIN) raf = requestAnimationFrame(pas); else fini(); };
    const joue = () => { cancelAnimationFrame(raf); vu = true; t = 0; avant = performance.now(); box.classList.remove('is-fini'); raf = requestAnimationFrame(pas); };
    if (still || !window.IntersectionObserver) vu = true;
    pose(); box.classList.add('is-on'); box.appendChild(bt); bt.addEventListener('click', joue);
    addEventListener('resize', () => { if (Math.abs(box.clientWidth - w) > 1) pose(); });
    if (vu) { fini(); continue; }
    const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); setTimeout(() => { if (!vu) joue(); }, 250); } }, { threshold: .55 }); o.observe(box);
  }
})();
