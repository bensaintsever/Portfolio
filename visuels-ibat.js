/* ============================================================
   Visuels à manipuler de la page IBAT et ISYBUY (styles : visuels.css)
   - .rang  : les tuiles de l'ancienne navigation ISYBUY se rangent
              dans le panneau latéral. Redessiné d'après les deux
              captures, qui restent affichées sans script.
   - .tache : les deux versions du scan de devis, et le chemin à
              suivre dans chacune pour valider un devis.
   Icônes : Material Design Icons (Pictogrammers), licence Apache 2.0.
   ============================================================ */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function once(el, f, opt) {
    if (!window.IntersectionObserver) return f();
    var o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); f(); } }, opt);
    o.observe(el);
  }
  var NEAR = { rootMargin: '700px 0px' }, SEEN = { threshold: 0.5 };
  var each = function (l, f) { [].forEach.call(l, f); };
  // rangée de boutons : un seul choix actif
  function choices(cls, label, words, pick) {
    var bar = document.createElement('div');
    bar.className = cls; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', label);
    words.forEach(function (w, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = w; b.addEventListener('click', function () { pick(i); }); bar.appendChild(b); });
    return bar;
  }
  function press(bar, n) { each(bar.querySelectorAll('[type=button]:not(.zoom-btn)'), function (b, i) { b.setAttribute('aria-pressed', i === n); }); }

  // --- Les tuiles se rangent dans le panneau ---
  var ICONS = {
    panier: 'M17 18a2 2 0 0 1 2 2a2 2 0 0 1-2 2a2 2 0 0 1-2-2c0-1.11.89-2 2-2M1 2h3.27l.94 2H20a1 1 0 0 1 1 1c0 .17-.05.34-.12.5l-3.58 6.47c-.34.61-1 1.03-1.75 1.03H8.1l-.9 1.63l-.03.12a.25.25 0 0 0 .25.25H19v2H7a2 2 0 0 1-2-2c0-.35.09-.68.24-.96l1.36-2.45L3 4H1zm6 16a2 2 0 0 1 2 2a2 2 0 0 1-2 2a2 2 0 0 1-2-2c0-1.11.89-2 2-2m9-7l2.78-5H6.14l2.36 5z',
    camion: 'M18 18.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5s.67 1.5 1.5 1.5m1.5-9H17V12h4.46zM6 18.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5s.67 1.5 1.5 1.5M20 8l3 4v5h-2c0 1.66-1.34 3-3 3s-3-1.34-3-3H9c0 1.66-1.34 3-3 3s-3-1.34-3-3H1V6c0-1.11.89-2 2-2h14v4zM3 6v9h.76c.55-.61 1.35-1 2.24-1s1.69.39 2.24 1H15V6z',
    livre: 'M18 18.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5s.67 1.5 1.5 1.5m1.5-9H17V12h4.46zM6 18.5c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5s.67 1.5 1.5 1.5M20 8l3 4v5h-2c0 1.66-1.34 3-3 3s-3-1.34-3-3H9c0 1.66-1.34 3-3 3s-3-1.34-3-3H1V6c0-1.11.89-2 2-2h14v4zM3 6v9h.76c.55-.61 1.35-1 2.24-1s1.69.39 2.24 1H15V6zm2 4.5L6.5 9L8 10.5L11.5 7L13 8.5l-5 5z',
    facture: 'M16 0H8C6.9 0 6 .9 6 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V6zm4 18H8V2h7v5h5zM4 4v18h16v2H4c-1.1 0-2-.9-2-2V4zm6 6v2h8v-2zm0 4v2h5v-2z',
    budget: 'M10 2v2.26l2 1.33V4h10v15h-5v2h7V2zM7.5 5L0 10v11h15V10zM14 6v.93L15.61 8H16V6zm4 0v2h2V6zM7.5 7.5L13 11v8h-3v-6H5v6H2v-8zM18 10v2h2v-2zm0 4v2h2v-2z',
    suivi: 'M5 6h18v12H5zm9 3a3 3 0 0 1 3 3a3 3 0 0 1-3 3a3 3 0 0 1-3-3a3 3 0 0 1 3-3M9 8a2 2 0 0 1-2 2v4a2 2 0 0 1 2 2h10a2 2 0 0 1 2-2v-4a2 2 0 0 1-2-2zm-8 2h2v10h16v2H1z',
    groupe: 'M18 15h-2v2h2m0-6h-2v2h2m2 6h-8v-2h2v-2h-2v-2h2v-2h-2V9h8M10 7H8V5h2m0 6H8V9h2m0 6H8v-2h2m0 6H8v-2h2M6 7H4V5h2m0 6H4V9h2m0 6H4v-2h2m0 6H4v-2h2m6-10V3H2v18h20V7z',
    societe: 'M19 3v18h-6v-3.5h-2V21H5V3zm-4 4h2V5h-2zm-4 0h2V5h-2zM7 7h2V5H7zm8 4h2V9h-2zm-4 0h2V9h-2zm-4 0h2V9H7zm8 4h2v-2h-2zm-4 0h2v-2h-2zm-4 0h2v-2H7zm8 4h2v-2h-2zm-8 0h2v-2H7zM21 1H3v22h18z',
    projet: 'M20 6V5a1 1 0 0 0-1-1H9V3H6v1H5v2h1v9H5v-2H3v2H2v2h1v4h2v-4h5v4h2v-4h1v-2h-1v-2h-2v2H9V6h8v4.62c-.47.17-.81.61-.81 1.14c0 .44.24.84.61 1.06V14h.62c.34 0 .61.28.61.62s-.27.62-.61.62c-.22 0-.42-.12-.53-.31a.62.62 0 0 0-.84-.22c-.3.16-.4.54-.23.84c.33.56.94.92 1.6.92c1.01 0 1.84-.83 1.84-1.85c0-.78-.5-1.48-1.23-1.74v-.06c.38-.22.62-.62.62-1.06c0-.46-.27-.85-.65-1.06V6zM8 13.66l-1 1v-1.42l1-1zm0-2.95l-1 1v-1.42l1-1zm-1-2V7.29l1-1v1.42z',
    gens: 'M12 5a3.5 3.5 0 0 0-3.5 3.5A3.5 3.5 0 0 0 12 12a3.5 3.5 0 0 0 3.5-3.5A3.5 3.5 0 0 0 12 5m0 2a1.5 1.5 0 0 1 1.5 1.5A1.5 1.5 0 0 1 12 10a1.5 1.5 0 0 1-1.5-1.5A1.5 1.5 0 0 1 12 7M5.5 8A2.5 2.5 0 0 0 3 10.5c0 .94.53 1.75 1.29 2.18c.36.2.77.32 1.21.32s.85-.12 1.21-.32c.37-.21.68-.51.91-.87A5.42 5.42 0 0 1 6.5 8.5v-.28c-.3-.14-.64-.22-1-.22m13 0c-.36 0-.7.08-1 .22v.28c0 1.2-.39 2.36-1.12 3.31c.12.19.25.34.4.49a2.48 2.48 0 0 0 1.72.7c.44 0 .85-.12 1.21-.32c.76-.43 1.29-1.24 1.29-2.18A2.5 2.5 0 0 0 18.5 8M12 14c-2.34 0-7 1.17-7 3.5V19h14v-1.5c0-2.33-4.66-3.5-7-3.5m-7.29.55C2.78 14.78 0 15.76 0 17.5V19h3v-1.93c0-1.01.69-1.85 1.71-2.52m14.58 0c1.02.67 1.71 1.51 1.71 2.52V19h3v-1.5c0-1.74-2.78-2.72-4.71-2.95M12 16c1.53 0 3.24.5 4.23 1H7.77c.99-.5 2.7-1 4.23-1',
    cle: 'M5.8 10C5.4 8.8 4.3 8 3 8c-1.7 0-3 1.3-3 3s1.3 3 3 3c1.3 0 2.4-.8 2.8-2H7v2h2v-2h2v-2zM3 12c-.6 0-1-.4-1-1s.4-1 1-1s1 .4 1 1s-.4 1-1 1m13-8c-2.2 0-4 1.8-4 4s1.8 4 4 4s4-1.8 4-4s-1.8-4-4-4m0 6.1c-1.2 0-2.1-.9-2.1-2.1s.9-2.1 2.1-2.1s2.1.9 2.1 2.1s-.9 2.1-2.1 2.1m0 2.9c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4m6.1 5.1H9.9V17c0-.6 3.1-2.1 6.1-2.1s6.1 1.5 6.1 2.1z',
    role: 'M13.07 10.41a5 5 0 0 0 0-5.82A3.4 3.4 0 0 1 15 4a3.5 3.5 0 0 1 0 7a3.4 3.4 0 0 1-1.93-.59M5.5 7.5A3.5 3.5 0 1 1 9 11a3.5 3.5 0 0 1-3.5-3.5m2 0A1.5 1.5 0 1 0 9 6a1.5 1.5 0 0 0-1.5 1.5M16 17v2H2v-2s0-4 7-4s7 4 7 4m-2 0c-.14-.78-1.33-2-5-2s-4.93 1.31-5 2m11.95-4A5.32 5.32 0 0 1 18 17v2h4v-2s0-3.63-6.06-4Z',
    admin: 'M16.5 15.5c1.72 0 3.75.8 4 1.28v.72h-8v-.72c.25-.48 2.28-1.28 4-1.28m0-1.5c-1.83 0-5.5.92-5.5 2.75V19h11v-2.25c0-1.83-3.67-2.75-5.5-2.75M9 13c-2.33 0-7 1.17-7 3.5V19h7v-1.5H3.5v-1c0-.63 2.79-2.16 6.32-2a5.1 5.1 0 0 1 1.55-1.25A12.3 12.3 0 0 0 9 13m0-6.5A1.5 1.5 0 1 1 7.5 8A1.5 1.5 0 0 1 9 6.5M9 5a3 3 0 1 0 3 3a3 3 0 0 0-3-3m7.5 3.5a1 1 0 1 1-1 1a1 1 0 0 1 1-1m0-1.5A2.5 2.5 0 1 0 19 9.5A2.5 2.5 0 0 0 16.5 7',
    puzzle: 'M22 13.5c0 1.76-1.3 3.22-3 3.46V20a2 2 0 0 1-2 2h-3.8v-.3a2.7 2.7 0 0 0-2.7-2.7c-1.5 0-2.7 1.21-2.7 2.7v.3H4a2 2 0 0 1-2-2v-3.8h.3C3.79 16.2 5 15 5 13.5s-1.21-2.7-2.7-2.7H2V7a2 2 0 0 1 2-2h3.04c.24-1.7 1.7-3 3.46-3s3.22 1.3 3.46 3H17a2 2 0 0 1 2 2v3.04c1.7.24 3 1.7 3 3.46M17 15h1.5a1.5 1.5 0 0 0 1.5-1.5a1.5 1.5 0 0 0-1.5-1.5H17V7h-5V5.5A1.5 1.5 0 0 0 10.5 4A1.5 1.5 0 0 0 9 5.5V7H4v2.12c1.76.68 3 2.38 3 4.38s-1.25 3.7-3 4.38V20h2.12a4.7 4.7 0 0 1 4.38-3c2 0 3.7 1.25 4.38 3H17z',
    circuit: 'M21 16v-3c0-1.11-.89-2-2-2h-6V8h2V2H9v6h2v3H5c-1.11 0-2 .89-2 2v3H1v6h6v-6H5v-3h6v3H9v6h6v-6h-2v-3h6v3h-2v6h6v-6zM11 4h2v2h-2zM5 20H3v-2h2zm8 0h-2v-2h2zm8 0h-2v-2h2z',
    axe: 'M9 17H7v-7h2zm4 0h-2V7h2zm4 0h-2v-4h2zm2 2H5V5h14v14.1M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2',
    diable: 'M11.97 19.88a2.01 2.01 0 0 1-2.57-1.19a1.97 1.97 0 0 1 1.19-2.56c1.04-.38 2.19.15 2.57 1.18a2.01 2.01 0 0 1-1.19 2.57M9.9 14.25c-2.07.75-3.14 3.05-2.4 5.13a4.043 4.043 0 0 0 5.16 2.37c2.07-.75 3.13-3.05 2.38-5.12c-.76-2.08-3.07-3.13-5.14-2.38m6.04-9.67L9.37 7l1.38 3.74l6.57-2.41m3 5.29l-4.78 1.75c.17.29.31.59.43.91s.2.65.25.97L21 15.5m-1.46-6.92l-8.45 3.1l.49 1.32c1.25.09 2.42.64 3.31 1.55l6.03-2.21M2 2v2h3.09l3.57 9.75a4.95 4.95 0 0 1 1.87-.69L6.5 2',
    livret: 'M21 4H3a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2M3 19V6h8v13zm18 0h-8V6h8zm-7-9.5h6V11h-6zm0 2.5h6v1.5h-6zm0 2.5h6V16h-6z',
    famille: 'M12 13H7v5h5v2H5V10h2v1h5zM8 4v2H4V4zm2-2H2v6h8zm10 9v2h-4v-2zm2-2h-8v6h8zm-2 9v2h-4v-2zm2-2h-8v6h8z',
    groupe2: 'M11.5 1L2 6v2h19V6m-5 4v7h3v-7M2 22h19v-3H2m8-9v7h3v-7m-9 0v7h3v-7z',
    societe2: 'M5 3v18h6v-3.5h2V21h6V3zm2 2h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zM7 9h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zm-8 4h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2zm-8 4h2v2H7zm8 0h2v2h-2z',
    projet2: 'm20.5 3l-.16.03L15 5.1L9 3L3.36 4.9c-.21.07-.36.25-.36.48V20.5a.5.5 0 0 0 .5.5l.16-.03L9 18.9l6 2.1l5.64-1.9c.21-.07.36-.25.36-.48V3.5a.5.5 0 0 0-.5-.5M10 5.47l4 1.4v11.66l-4-1.4zm-5 .99l3-1.01v11.7l-3 1.16zm14 11.08l-3 1.01V6.86l3-1.16z',
    gens2: 'M12 5.5A3.5 3.5 0 0 1 15.5 9a3.5 3.5 0 0 1-3.5 3.5A3.5 3.5 0 0 1 8.5 9A3.5 3.5 0 0 1 12 5.5M5 8c.56 0 1.08.15 1.53.42c-.15 1.43.27 2.85 1.13 3.96C7.16 13.34 6.16 14 5 14a3 3 0 0 1-3-3a3 3 0 0 1 3-3m14 0a3 3 0 0 1 3 3a3 3 0 0 1-3 3c-1.16 0-2.16-.66-2.66-1.62a5.54 5.54 0 0 0 1.13-3.96c.45-.27.97-.42 1.53-.42M5.5 18.25c0-2.07 2.91-3.75 6.5-3.75s6.5 1.68 6.5 3.75V20h-13zM0 20v-1.5c0-1.39 1.89-2.56 4.45-2.9c-.59.68-.95 1.62-.95 2.65V20zm24 0h-3.5v-1.75c0-1.03-.36-1.97-.95-2.65c2.56.34 4.45 1.51 4.45 2.9z',
    droits: 'M21 18h-6v-3h-1.7c-1.1 2.4-3.6 4-6.3 4c-3.9 0-7-3.1-7-7s3.1-7 7-7c2.7 0 5.2 1.6 6.3 4H24v6h-3zm-4-2h2v-3h3v-2H11.9l-.2-.7C11 8.3 9.1 7 7 7c-2.8 0-5 2.2-5 5s2.2 5 5 5c2.1 0 4-1.3 4.7-3.3l.2-.7H17zM7 15c-1.7 0-3-1.3-3-3s1.3-3 3-3s3 1.3 3 3s-1.3 3-3 3m0-4c-.6 0-1 .4-1 1s.4 1 1 1s1-.4 1-1s-.4-1-1-1',
    circuit2: 'M13 14c-3.36 0-4.46 1.35-4.82 2.24C9.25 16.7 10 17.76 10 19a3 3 0 0 1-3 3a3 3 0 0 1-3-3c0-1.31.83-2.42 2-2.83V7.83A2.99 2.99 0 0 1 4 5a3 3 0 0 1 3-3a3 3 0 0 1 3 3c0 1.31-.83 2.42-2 2.83v5.29c.88-.65 2.16-1.12 4-1.12c2.67 0 3.56-1.34 3.85-2.23A3.01 3.01 0 0 1 14 7a3 3 0 0 1 3-3a3 3 0 0 1 3 3c0 1.34-.88 2.5-2.09 2.86C17.65 11.29 16.68 14 13 14m-6 4a1 1 0 0 0-1 1a1 1 0 0 0 1 1a1 1 0 0 0 1-1a1 1 0 0 0-1-1M7 4a1 1 0 0 0-1 1a1 1 0 0 0 1 1a1 1 0 0 0 1-1a1 1 0 0 0-1-1m10 2a1 1 0 0 0-1 1a1 1 0 0 0 1 1a1 1 0 0 0 1-1a1 1 0 0 0-1-1',
    axe2: 'M17 22v-2h3v-3h2v3.5c0 .39-.16.74-.46 1.04s-.65.46-1.04.46zM7 22H3.5c-.39 0-.74-.16-1.04-.46S2 20.89 2 20.5V17h2v3h3zM17 2h3.5c.39 0 .74.16 1.04.46s.46.65.46 1.04V7h-2V4h-3zM7 2v2H4v3H2V3.5c0-.39.16-.74.46-1.04S3.11 2 3.5 2zm3.5 4C13 6 15 8 15 10.5c0 .88-.25 1.7-.69 2.4l3.26 3.26l-1.41 1.41l-3.26-3.26c-.7.44-1.52.69-2.4.69C8 15 6 13 6 10.5S8 6 10.5 6m0 2a2.5 2.5 0 0 0 0 5a2.5 2.5 0 0 0 0-5',
    cloche: 'M10 21h4c0 1.1-.9 2-2 2s-2-.9-2-2m11-2v1H3v-1l2-2v-6c0-3.1 2-5.8 5-6.7V4c0-1.1.9-2 2-2s2 .9 2 2v.3c3 .9 5 3.6 5 6.7v6zm-4-8c0-2.8-2.2-5-5-5s-5 2.2-5 5v7h10z',
    aide: 'M11 18h2v-2h-2zm1-16A10 10 0 0 0 2 12a10 10 0 0 0 10 10a10 10 0 0 0 10-10A10 10 0 0 0 12 2m0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8s8 3.59 8 8s-3.59 8-8 8m0-14a4 4 0 0 0-4 4h2a2 2 0 0 1 2-2a2 2 0 0 1 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5a4 4 0 0 0-4-4',
    compte: 'M12 2A10 10 0 0 0 2 12a10 10 0 0 0 10 10a10 10 0 0 0 10-10A10 10 0 0 0 12 2M7.07 18.28c.43-.9 3.05-1.78 4.93-1.78s4.5.88 4.93 1.78A7.9 7.9 0 0 1 12 20c-1.86 0-3.57-.64-4.93-1.72m11.29-1.45c-1.43-1.74-4.9-2.33-6.36-2.33s-4.93.59-6.36 2.33A7.93 7.93 0 0 1 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8c0 1.82-.62 3.5-1.64 4.83M12 6c-1.94 0-3.5 1.56-3.5 3.5S10.06 13 12 13s3.5-1.56 3.5-3.5S13.94 6 12 6m0 5a1.5 1.5 0 0 1-1.5-1.5A1.5 1.5 0 0 1 12 8a1.5 1.5 0 0 1 1.5 1.5A1.5 1.5 0 0 1 12 11',
    maison: 'm12 5.69l5 4.5V18h-2v-6H9v6H7v-7.81zM12 3L2 12h3v8h6v-6h2v6h6v-8h3',
    etiquette: 'M6.5 10C7.3 10 8 9.3 8 8.5S7.3 7 6.5 7S5 7.7 5 8.5S5.7 10 6.5 10M9 6l7 7l-5 5l-7-7V6zm0-2H4c-1.1 0-2 .9-2 2v5c0 .6.2 1.1.6 1.4l7 7c.3.4.8.6 1.4.6s1.1-.2 1.4-.6l5-5c.4-.4.6-.9.6-1.4c0-.6-.2-1.1-.6-1.4l-7-7C10.1 4.2 9.6 4 9 4m4.5 1.7l1-1l6.9 6.9c.4.4.6.9.6 1.4s-.2 1.1-.6 1.4L16 19.8l-1-1l5.7-5.8z',
    colis: 'M21 16.5c0 .38-.21.71-.53.88l-7.9 4.44c-.16.12-.36.18-.57.18s-.41-.06-.57-.18l-7.9-4.44A.99.99 0 0 1 3 16.5v-9c0-.38.21-.71.53-.88l7.9-4.44c.16-.12.36-.18.57-.18s.41.06.57.18l7.9 4.44c.32.17.53.5.53.88zM12 4.15l-1.89 1.07L16 8.61l1.96-1.11zM6.04 7.5L12 10.85l1.96-1.1l-5.88-3.4zM5 15.91l6 3.38v-6.71L5 9.21zm14 0v-6.7l-6 3.37v6.71z',
    boutique: 'M5.06 3c-.43 0-.84.14-1.22.42s-.6.64-.7 1.08L2.11 8.91c-.25 1.09-.05 2.04.61 2.86l.28.28V19c0 .5.2 1 .61 1.39S4.5 21 5 21h14c.5 0 1-.2 1.39-.61S21 19.5 21 19v-6.95l.28-.28c.66-.82.86-1.77.61-2.86L20.86 4.5c-.13-.44-.36-.8-.73-1.08A1.88 1.88 0 0 0 18.94 3zm13.83 1.97l1.08 4.41c.09.43 0 .82-.28 1.17c-.25.31-.56.45-.94.45c-.31 0-.58-.1-.8-.34c-.22-.23-.34-.5-.37-.82L16.97 5zM5.06 5h1.97l-.61 4.84C6.3 10.63 5.91 11 5.25 11c-.41 0-.72-.14-.94-.45c-.28-.35-.37-.74-.28-1.17zm3.99 0H11v4.7c0 .35-.11.65-.36.92c-.25.26-.56.38-.94.38c-.34 0-.63-.12-.86-.41S8.5 10 8.5 9.66V9.5zM13 5h1.95l.55 4.5c.08.42 0 .77-.29 1.07c-.26.3-.6.43-1.01.43c-.31 0-.59-.12-.84-.38A1.3 1.3 0 0 1 13 9.7zm-5.55 7.05c.63.62 1.41.95 2.35.95c.84 0 1.58-.33 2.2-.95c.69.62 1.45.95 2.3.95c.87 0 1.62-.33 2.25-.95c.56.62 1.31.95 2.25.95h.23v6H5v-6h.25c.91 0 1.64-.33 2.2-.95',
    doc: 'M6 2a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm0 2h7v5h5v11H6zm2 8v2h8v-2zm0 4v2h5v-2z',
    roue: 'M12 8a4 4 0 0 1 4 4a4 4 0 0 1-4 4a4 4 0 0 1-4-4a4 4 0 0 1 4-4m0 2a2 2 0 0 0-2 2a2 2 0 0 0 2 2a2 2 0 0 0 2-2a2 2 0 0 0-2-2m-2 12c-.25 0-.46-.18-.5-.42l-.37-2.65c-.63-.25-1.17-.59-1.69-.99l-2.49 1.01c-.22.08-.49 0-.61-.22l-2-3.46a.493.493 0 0 1 .12-.64l2.11-1.66L4.5 12l.07-1l-2.11-1.63a.493.493 0 0 1-.12-.64l2-3.46c.12-.22.39-.31.61-.22l2.49 1c.52-.39 1.06-.73 1.69-.98l.37-2.65c.04-.24.25-.42.5-.42h4c.25 0 .46.18.5.42l.37 2.65c.63.25 1.17.59 1.69.98l2.49-1c.22-.09.49 0 .61.22l2 3.46c.13.22.07.49-.12.64L19.43 11l.07 1l-.07 1l2.11 1.63c.19.15.25.42.12.64l-2 3.46c-.12.22-.39.31-.61.22l-2.49-1c-.52.39-1.06.73-1.69.98l-.37 2.65c-.04.24-.25.42-.5.42zm1.25-18l-.37 2.61c-1.2.25-2.26.89-3.03 1.78L5.44 7.35l-.75 1.3L6.8 10.2a5.55 5.55 0 0 0 0 3.6l-2.12 1.56l.75 1.3l2.43-1.04c.77.88 1.82 1.52 3.01 1.76l.37 2.62h1.52l.37-2.61c1.19-.25 2.24-.89 3.01-1.77l2.43 1.04l.75-1.3l-2.12-1.55c.4-1.17.4-2.44 0-3.61l2.11-1.55l-.75-1.3l-2.41 1.04a5.42 5.42 0 0 0-3.03-1.77L12.75 4z',
    calcul: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2m0 16H5V5h14zM6.2 7.7h5v1.5h-5zm6.8 8.1h5v1.5h-5zm0-2.6h5v1.5h-5zM8 18h1.5v-2h2v-1.5h-2v-2H8v2H6V16h2zm6.1-7.1l1.4-1.4l1.4 1.4l1.1-1l-1.4-1.4L18 7.1L16.9 6l-1.4 1.4L14.1 6L13 7.1l1.4 1.4L13 9.9z',
    loupe: 'M9.5 3A6.5 6.5 0 0 1 16 9.5c0 1.61-.59 3.09-1.56 4.23l.27.27h.79l5 5l-1.5 1.5l-5-5v-.79l-.27-.27A6.52 6.52 0 0 1 9.5 16A6.5 6.5 0 0 1 3 9.5A6.5 6.5 0 0 1 9.5 3m0 2C7 5 5 7 5 9.5S7 14 9.5 14S14 12 14 9.5S12 5 9.5 5',
    bas: 'M7.41 8.58L12 13.17l4.59-4.59L18 10l-6 6l-6-6z',
    droite: 'M8.59 16.58L13.17 12L8.59 7.41L10 6l6 6l-6 6z'
  };
  // rubriques de l'ancienne page ; le chiffre donne la place dans le nouveau panneau
  var OLD = [
    ['Suivi Projet', [['panier', 'Commandes'], ['camion', 'Abonnements'], ['livre', 'Livraisons'], ['facture', 'Factures']]],
    ['Budget', [['budget', 'Gestion des<br>budgets'], ['suivi', 'Suivi du budget<br>Achats']]],
    ['Paramétrage Organisation', [['groupe', 'Groupe', 0], ['societe', 'Sociétés', 1], ['projet', 'Projets', 2], ['gens', 'Utilisateurs', 3], ['cle', 'Privilèges', 4], ['role', 'Rôles', 4], ['admin', 'Administration<br>des Rôles', 4], ['puzzle', 'App Exchange'], ['circuit', 'Circuits<br>d\'approbation', 5], ['axe', 'Axes analytiques', 6]]],
    ['Fournisseurs', [['diable', 'Fournisseurs'], ['livret', 'Catalogues<br>fournisseurs'], ['famille', 'Familles d\'achat']]]
  ];
  var NEW = [['groupe2', 'Groupe', 9.3], ['societe2', 'Sociétés', 13], ['projet2', 'Projets', 16.8], ['gens2', 'Utilisateurs', 20.5], ['droits', 'Droits d\'accès', 24.2], ['circuit2', 'Circuit d\'approbation', 27.9], ['axe2', 'Axes analytiques', 31.6]];
  var RED = '#c0060c', TEAL = '#0a7a77';
  var svg = function (n) { return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + ICONS[n] + '"/></svg>'; };
  var box = function (x, y, w, h, css, html, cls) { return '<div class="' + (cls || '') + '" style="left:' + x + 'em;top:' + y + 'em;width:' + w + 'em;height:' + h + 'em;' + (css || '') + '">' + (html || '') + '</div>'; };
  var word = function (x, y, t, css, cls) { return '<b class="' + (cls || '') + '" style="left:' + x + 'em;top:' + y + 'em;' + (css || '') + '"><span>' + t + '</span></b>'; };

  each(document.querySelectorAll('[data-rang]'), function (fig) {
    var words = fig.dataset.mots.split('|'), alts = fig.dataset.alt.split('|'), small = matchMedia('(max-width: 760px)');
    var page = document.createElement('div'), moves = [], state = still ? 1 : 0, taken = false, drawn = false;
    page.className = 'rang__p'; page.setAttribute('role', 'img');
    var bar = choices('rang__choix', fig.dataset.rang, words, function (i) { taken = true; go(i); });
    fig.textContent = ''; fig.appendChild(page); fig.appendChild(bar);
    var fit = function () { page.style.fontSize = page.clientWidth / (small.matches ? 48 : 100) + 'px'; };

    function go(n) {
      state = n; page.classList.toggle('is-neuf', !!n); page.setAttribute('aria-label', alts[n]); press(bar, n);
      moves.forEach(function (f) { f(n); });
    }
    function draw() {
      var m = small.matches, W = m ? 48 : 100, H = m ? 63 : 58, cols = m ? 4 : 8, y = m ? 6.4 : 9.4, k = 0, a = '', b = '', fly = '', at = [];
      fit(); page.classList.add('is-fige');
      // ancienne page : menu, filtres, rubriques
      a += box(1, 1.4, 1.5, 1.5, 'background:' + RED) + word(3.2, 2.2, 'BAT', 'color:' + RED + ';letter-spacing:.35em;font-weight:700') + box(0, 4.5, W, 0.1, 'background:#e6e6e6');
      ['cloche', 'aide', 'compte', 'panier'].forEach(function (n, i) { a += box(W - 14 + i * 3.4, 1.1, 2.1, 2.1, 'color:' + RED, svg(n)); });
      if (!m) {
        ['Commander', 'Réceptionner', 'Suivre activité', 'Gestion'].forEach(function (t, i) { a += word([12.5, 21.2, 31, 41.5][i], 2.3, t, i > 2 ? 'color:' + RED : '', 'slab'); });
        a += box(0.9, 5.3, 22.6, 2.2, 'border:.1em solid #ddd;border-radius:.3em') + box(12.4, 5.3, 5.4, 2.2, 'background:#e4f1fd;border:.1em solid #2f86d6') + word(1.9, 6.4, 'Tous les modules') + word(13.5, 6.4, 'Achat', 'color:#1a5f9e') + word(18.8, 6.4, 'Temps')
          + box(24.8, 5.3, 29, 2.2, 'border:.1em solid #2f86d6;border-radius:.3em') + box(25.4, 5.8, 1.3, 1.3, 'color:#555', svg('loupe')) + word(27.1, 6.4, 'Rechercher une option', 'color:#666');
      }
      OLD.forEach(function (sec) {
        a += box(1, y - 0.75, 1.5, 1.5, '', svg('bas')) + word(2.7, y, sec[0], '--t:1.35em', 'slab');
        sec[1].forEach(function (d, i) {
          var x = 1.3 + i % cols * 11.7, ty = y + 1.9 + Math.floor(i / cols) * 8.8, cx = x + 5.25, two = d[1].indexOf('<br>') > 0, iy = ty + (two ? 2.5 : 2.9), ly = ty + (two ? 5.7 : 5.9);
          var tile = box(x, ty, 10.5, 7.8, '--k:' + k, '', 'rang__tuile');
          if (d.length < 3) { a += tile + box(cx - 1.45, iy - 1.45, 2.9, 2.9, '', svg(d[0])) + word(x, ly, d[1], 'width:10.5em;text-align:center'); return; }
          at.push({ to: d[2], ty: ty, cx: cx, iy: iy, ly: ly });
          fly += tile + '<div class="rang__ico" style="--k:' + k + '">' + svg(d[0]) + svg(NEW[d[2]][0]) + '</div><b style="--k:' + k + ';text-align:center"><span>' + d[1] + '</span></b>'; k++;
        });
        y += 3.8 + Math.ceil(sec[1].length / cols) * 8.8;
      });
      // nouvelle page : bandeau fixe, rail, panneau, contenu
      b += box(0, 3.7, 3.1, H, 'border-right:.1em solid #e8e8e8') + box(3.1, 3.7, 20, H, 'background:#f4f6f6') + box(3.1, 7.4, 19.4, 3.8, 'background:#fff;border-left:.3em solid ' + TEAL) + box(0, 3.6, W, 0.1, 'background:#e6e6e6') + box(0.7, 1.3, 1.2, 1.2, 'border-radius:50%;background:' + TEAL) + word(2.1, 1.9, 'PROCUREMENT', '--t:.95em');
      if (!m) b += word(47.5, 1.9, 'Démo', '--t:1.9em;font-weight:700;color:' + TEAL) + word(71, 1.9, 'Ma super agence', '--t:1em') + word(81.4, 1.9, 'Mon super projet', '--t:1em');
      ['calcul', 'panier'].forEach(function (n, i) { b += box(W - 6.6 + i * 3.2, 1, 1.7, 1.7, 'color:' + TEAL, svg(n)); });
      ['maison', 'etiquette', 'colis', 'boutique', 'suivi', 'doc', 'roue'].forEach(function (n, i) { b += box(0.85, 4.6 + i * 3.1, 1.4, 1.4, 'color:' + (i > 5 ? TEAL : '#444'), svg(n)); });
      ['cloche', 'compte', 'aide'].forEach(function (n, i) { b += box(0.85, H - 9 + i * 3.1, 1.4, 1.4, 'color:#444', svg(n)); });
      b += word(4.4, 5.8, 'Paramètres', '--t:1.45em', 'slab') + box(20.4, 23.5, 1.4, 1.4, '', svg('bas')) + box(24.4, 4.8, W - 25.6, 6.6, 'background:#f3fbfa') + word(25.8, 8.2, 'Groupe', '--t:1.95em;color:' + TEAL) + box(W - 12, 6.8, 9.4, 2.7, 'border-radius:.4em;background:' + TEAL) + word(W - 10.6, 8.2, 'Enregistrer', 'color:#fff');
      ['Informations générales', 'Licences', 'Personnalisation', 'Internationalisation', 'Analytique'].forEach(function (t, i) { b += box(25, 14.3 + i * 5.5, 1.5, 1.5, '', svg('droite')) + word(26.7, 15.1 + i * 5.5, t, '--t:1.45em'); });
      [4, 5].forEach(function (i) { b += word(6.5, NEW[i][2], NEW[i][1], '', 'rang__tard'); }); // libellés qui changent : ils attendent leur icône
      page.innerHTML = '<div class="rang__page rang__page--neuf">' + b + '</div><div class="rang__page rang__page--ancien">' + a + '</div>' + fly;

      // chaque tuile connaît ses deux places
      var T = page.querySelectorAll('.rang__p > .rang__tuile'), I = page.querySelectorAll('.rang__p > .rang__ico'), L = page.querySelectorAll('.rang__p > b'), px = parseFloat(page.style.fontSize);
      moves = at.map(function (p, i) {
        var e = NEW[p.to], w = L[i].offsetWidth / px, first = !at.slice(0, i).some(function (q) { return q.to === p.to; }), renamed = p.to === 4 || p.to === 5;
        return function (n) {
          T[i].style.transform = n ? 'translate(' + (5.2 - p.cx) + 'em,' + (e[2] - p.ty - 3.9) + 'em) scale(.12)' : ''; T[i].style.opacity = n ? 0 : 1;
          I[i].style.transform = n ? 'translate(5.2em,' + e[2] + 'em) scale(.5)' : 'translate(' + p.cx + 'em,' + p.iy + 'em)'; I[i].style.opacity = n && !first ? 0 : 1;
          L[i].style.transform = 'translate(' + (n ? 6.5 : p.cx - w / 2) + 'em,' + (n ? e[2] : p.ly) + 'em) translateY(-50%)'; L[i].style.opacity = n && renamed ? 0 : 1;
          I[i].style.color = L[i].style.color = n && !p.to ? TEAL : '';
        };
      });
      go(state); drawn = true;
      requestAnimationFrame(function () { requestAnimationFrame(function () { page.classList.remove('is-fige'); }); });
    }
    go(state); fit();
    window.addEventListener('resize', function () { fit(); }, { passive: true });
    once(fig, function () {
      var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('10px "Ecran Roboto"'), document.fonts.load('10px "Ecran Slab"')]) : Promise.resolve();
      var start = function () { if (!drawn) draw(); };
      fonts.then(start, start); setTimeout(start, 2500); // police lente : on dessine quand même
      if (small.addEventListener) small.addEventListener('change', draw);
      if (!still) once(page, function () { setTimeout(function () { if (!taken) go(1); }, 1300); }, SEEN);
    }, NEAR);
  });

  // --- Le chemin de la tâche ---
  each(document.querySelectorAll('[data-tache]'), function (fig) {
    var sets = [].slice.call(fig.querySelectorAll('.tache__v')), scr = document.createElement('div'), txt = document.createElement('div'), timers = [], taken = false;
    var imgs = sets.map(function (s) { return s.querySelector('img'); }), lists = sets.map(function (s) { return s.querySelector('ol'); });
    var bar = choices('tache__choix', fig.dataset.tache, sets.map(function (s) { return s.querySelector('h3').textContent; }), function (i) { taken = true; show(i); });
    scr.className = 'tache__e'; txt.className = 'tache__mots';
    imgs.forEach(function (im) { scr.appendChild(im); }); lists.forEach(function (l) { txt.appendChild(l); });
    scr.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 1200 610" aria-hidden="true"></svg>');
    fig.textContent = ''; fig.appendChild(scr); fig.appendChild(txt); fig.appendChild(bar);
    var draw = scr.querySelector('svg');

    function show(n, quiet) { // quiet : l'écran seul, avant que le visuel soit vu
      timers.forEach(clearTimeout); timers = []; draw.innerHTML = ''; press(bar, n);
      imgs.forEach(function (im, i) { im.classList.toggle('is-on', i === n); if (i === n) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); lists[i].classList.toggle('is-on', i === n); });
      if (quiet) return;
      var z = [].map.call(lists[n].children, function (li) { return li.dataset.z.split(' ').map(Number); });
      var run = function () {
        if (!imgs[n].classList.contains('is-on')) return;
        draw.innerHTML = '<mask id="tache-trous"><rect width="1200" height="610" fill="#fff"/>' + z.map(function (q) { return '<rect class="tache__trou" x="' + q[0] + '" y="' + q[1] + '" width="' + q[2] + '" height="' + q[3] + '" rx="8"/>'; }).join('') + '</mask><rect class="tache__voile" width="1200" height="610" mask="url(#tache-trous)"/>'
          + z.slice(1).map(function (q, i) { return '<path class="tache__fil" pathLength="1" d="M' + z[i][4] + ' ' + z[i][5] + 'L' + q[4] + ' ' + q[5] + '"/>'; }).join('') + z.map(function (q, i) { return '<g class="tache__pt"><circle cx="' + q[4] + '" cy="' + q[5] + '" r="18"/><text x="' + q[4] + '" y="' + (q[5] + 7) + '">' + (i + 1) + '</text></g>'; }).join('');
        var see = function (e) { e.classList.add('is-vu'); }, at = function (t, f) { if (still) f(); else timers.push(setTimeout(f, t)); };
        var hole = draw.querySelectorAll('.tache__trou'), dot = draw.querySelectorAll('.tache__pt'), line = draw.querySelectorAll('.tache__fil');
        at(900, function () { see(draw.querySelector('.tache__voile')); });
        z.forEach(function (q, i) { if (i) at(700 + i * 800, function () { see(line[i - 1]); }); at(1200 + i * 800, function () { see(hole[i]); see(dot[i]); }); });
        // la version écartée d'abord, puis celle retenue, sauf si le visiteur a choisi
        if (!still && !n) at(6200, function () { if (!taken) show(1); });
      };
      imgs[n].complete && imgs[n].naturalWidth ? run() : imgs[n].decode().then(run, function () {}); // image absente : pas de voile
    }
    if (still) return show(1);
    show(0, true);
    once(fig, function () { if (!taken) show(0); }, SEEN);
  });
})();
