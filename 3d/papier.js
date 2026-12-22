/* ============================================================
   Le devis papier : feuille pliée, lignes lisibles, faisceau de scan
   ============================================================ */
import { Group, Mesh, BoxGeometry, PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, LinearMipmapLinearFilter, AdditiveBlending, DoubleSide } from './three.min.js';
import { smooth } from './kit.js';

export const SW = 3.2, SH = 4.5, LINES = [0.42, 0.02, -0.38]; // hauteur des trois lignes, depuis le centre de la feuille

/* Dessine une face dans ses propres unités, renvoie une texture */
export function face(w, h, draw, density = 130) {
  const c = document.createElement('canvas'); c.width = Math.round(w * density); c.height = Math.round(h * density); const g = c.getContext('2d'); g.scale(density, density);
  const R = (x, y, W, H, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, W, H, r); g.fill(); }, W = (t, x, y, s, f = '#16181f', k = 500, a = 'left') => { g.font = `${k} ${s}px 'Space Grotesk', sans-serif`; g.fillStyle = f; g.textAlign = a; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  draw({ g, R, W }); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}

/* words : [titre, colonne désignation, quantité, montant, total] ; lines : trois [désignation, quantité, montant] */
export function paper({ words, supplier, lines, total }) {
  const ink = '#16181f', map = face(SW, SH, ({ g, R, W }) => {
    g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, SW, SH); W(supplier, 0.24, 0.36, 0.23, ink, 700); W(words[0], SW - 0.24, 0.36, 0.2, ink, 700, 'right'); for (let i = 0; i < 3; i++) R(0.24, 0.62 + i * 0.13, [1.1, 0.8, 0.95][i], 0.045, 0.02, '#b9b5aa'); R(SW - 1.24, 0.62, 1, 0.045, 0.02, '#b9b5aa'); R(SW - 0.94, 0.75, 0.7, 0.045, 0.02, '#b9b5aa');
    R(0.2, 1.32, SW - 0.4, 0.27, 0.02, '#3a3c44'); W(words[1], 0.3, 1.46, 0.13, '#fff', 600); W(words[2], 2.12, 1.46, 0.13, '#fff', 600, 'right'); W(words[3], SW - 0.3, 1.46, 0.13, '#fff', 600, 'right');
    lines.forEach(([n, q, p], i) => { const y = SH / 2 - LINES[i]; W(n, 0.3, y, 0.165, ink, 600); W(q, 2.12, y, 0.14, ink, 500, 'right'); W(p, SW - 0.3, y, 0.15, ink, 600, 'right'); R(0.2, y + 0.2, SW - 0.4, 0.01, 0, '#cfcabd'); });
    W(words[4], 1.6, 3.1, 0.17, ink, 700); W(total, SW - 0.3, 3.1, 0.18, ink, 700, 'right'); for (let i = 0; i < 4; i++) R(0.24, 3.45 + i * 0.12, [2.5, 2.3, 2.6, 1.4][i], 0.04, 0.02, '#cfcabd'); g.strokeStyle = '#3551c8'; g.lineWidth = 0.028; g.beginPath(); g.moveTo(2, 4.2); g.bezierCurveTo(2.15, 3.8, 2.3, 4.4, 2.42, 4.05); g.bezierCurveTo(2.5, 3.85, 2.55, 4.35, 2.95, 4.05); g.stroke();
  }, 220);
  /* légèrement cintrée, avec les plis d'un devis passé dans une poche */
  const geo = new PlaneGeometry(SW, SH, 40, 56), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), fold = 0.045 * (1 - Math.min(1, Math.abs(y - 0.72) / 0.35)) + 0.04 * (1 - Math.min(1, Math.abs(y + 0.85) / 0.35)), curl = 0.55 * smooth(0.9, 2.9, x * 0.55 - y * 0.75 - 0.35); p.setZ(i, 0.1 * (x / SW * 2) ** 2 - fold + curl + 0.012 * Math.sin(x * 5 + y * 3) * Math.sin(y * 4.2 - x)); } geo.computeVertexNormals();
  const m = new Mesh(geo, new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.85, envMapIntensity: 0.35 })); m.castShadow = m.receiveShadow = true; return m;
}

/* Trait lumineux qui balaie la feuille ; à poser en enfant de la feuille */
export function beam() {
  const map = face(1, 1, ({ g }) => { const l = g.createLinearGradient(0, 0, 0, 1); [[0, '#000'], [0.46, '#5a0a0e'], [0.5, '#ff6a60'], [0.54, '#5a0a0e'], [1, '#000']].forEach(s => l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0, 0, 1, 1); }, 128);
  const g = new Group(), glow = new Mesh(new PlaneGeometry(SW * 1.06, 0.95), new MeshBasicMaterial({ map, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false })), rod = new Mesh(new BoxGeometry(SW * 1.14, 0.05, 0.05), new MeshBasicMaterial({ color: '#ff5148', toneMapped: false }));
  glow.position.z = 0.02; g.add(glow, rod); g.position.z = 0.34; return g;
}
