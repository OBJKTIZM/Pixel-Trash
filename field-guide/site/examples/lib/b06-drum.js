/* An oil drum with a painted label, for the readable labels card. Everything measured on the card comes from here:
   where the name is on the sheet, how tall its capitals are, and the colors under and in it. */
import * as THREE from "three";
import { el, rng } from "./pilotb-booth.js";
import { TAU, canvasTexture } from "./b06-kit.js";
import { finish } from "./b04-kit.js";

export const RADIUS = 0.286, HEIGHT = 0.88;
const W = 2048, H = 1024;                              // the sheet: once around, and the whole height of the wall
const UP = H / HEIGHT, ROUND = W / (TAU * RADIUS);     // sheet pixels per meter

const OUTLINE = [[0, 0.02], [0.27, 0.02, 1], [0.27, 0, 1], [0.292, 0, 1], [0.292, 0.02, 1], [RADIUS, 0.028], [RADIUS, 0.275], [0.298, 0.288], [0.298, 0.3], [RADIUS, 0.313], [RADIUS, 0.567], [0.298, 0.58], [0.298, 0.592], [RADIUS, 0.605], [RADIUS, 0.852, 1], [0.292, 0.86, 1], [0.292, 0.88, 1], [0.272, 0.88, 1], [0.272, 0.858, 1], [0, 0.856]];
export function drumGeometry(sides = 20) {
  const pos = [], uv = [], keys = [], index = [];
  let last = null, run = 0;
  OUTLINE.forEach(([r, y, hard], j) => {
    const row = () => { const first = pos.length / 3; for (let i = 0; i <= sides; i++) { const a = (i / sides) * TAU - Math.PI; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(i / sides, y / HEIGHT); keys.push(`${run}:${j}:${i % sides}`); } return first; };
    const id = row();
    if (last !== null) for (let i = 0; i < sides; i++) index.push(last + i, last + i + 1, id + i + 1, last + i, id + i + 1, id + i);
    last = id;
    if (hard) { run++; last = row(); }
  });
  const g = finish(pos, uv, keys, index);
  // The lid and base are plain: use a spot of bare paint
  for (let i = 0; i < pos.length / 3; i++) if (Math.hypot(pos[i * 3], pos[i * 3 + 2]) < 0.28) g.attributes.uv.setXY(i, 0.01 + g.attributes.position.getX(i) * 0.02, 0.5);
  return g;
}

export const READABLE = { big: true, contrast: true, plain: true, few: true };
export const FUSSY = { big: false, contrast: false, plain: false, few: false };
const BASE = "#1f4f86";
/* Paints one label. big: the name fills the label. contrast: colors far apart. plain: bold sans capitals. few: the name and one mark. */
export function paintDrum({ big, contrast, plain, few }) {
  const c = el("canvas", { width: W, height: H }), x = c.getContext("2d", { willReadFrequently: true }), r = rng(17);
  x.fillStyle = BASE; x.fillRect(0, 0, W, H);
  const back = contrast ? "#f4f1e6" : "#b9a06a", ink = contrast ? "#14171b" : "#94743c", accent = contrast ? "#d62f22" : "#a98a52";
  // Letters are drawn in meters, so they aren't stretched by the sheet. The front is at u = 0.5.
  const front = (fn) => { x.save(); x.translate(W / 2, H); x.scale(ROUND, -UP); fn(); x.restore(); };
  let cap = 0, base = 0;
  const text = (s, y, size, font, color, max) => {
    x.save();
    x.translate(0, y); x.scale(0.001, -0.001);
    x.textAlign = "center"; x.textBaseline = "alphabetic";
    let px = size * 1000;
    x.font = `${font[0]} ${px}px ${font[1]}`;
    const w = x.measureText(s).width;
    if (max && w > max * 1000) { px *= (max * 1000) / w; x.font = `${font[0]} ${px}px ${font[1]}`; }
    const m = x.measureText(s[0]);
    x.fillStyle = color; x.fillText(s, 0, 0);
    x.restore();
    return { cap: m.actualBoundingBoxAscent / 1000 };
  };
  const L = 0.56, LOW = 0.327, TOP = 0.553;             // the label's width, bottom and top, between the two ribs
  front(() => {
    x.fillStyle = back; x.fillRect(-L / 2, LOW, L, TOP - LOW);
    const bold = ["900", "Arial, Helvetica, sans-serif"], fancy = ["italic 400", "'Snell Roundhand', 'Brush Script MT', 'Apple Chancery', Georgia, serif"], name = plain ? "DUNMARL" : "Dunmarl", font = plain ? bold : fancy;
    const size = big ? (few ? 0.15 : 0.11) : 0.06, y = few ? LOW + (big ? 0.082 : 0.11) : LOW + (big ? 0.085 : 0.115);
    const got = text(name, y, size, font, ink, L - 0.03);
    cap = got.cap; base = y;
    if (few) { x.fillStyle = accent; x.fillRect(-L / 2, LOW, L, 0.045); text("MACHINE OIL", LOW + 0.011, 0.034, bold, contrast ? "#ffffff" : "#c9b07c", L - 0.05); } else {
      // Borders, ornaments and small print
      x.strokeStyle = accent;
      for (const [d, w] of [[0.006, 0.0022], [0.011, 0.001], [0.014, 0.001]]) { x.lineWidth = w; x.strokeRect(-L / 2 + d, LOW + d, L - 2 * d, TOP - LOW - 2 * d); }
      for (const sx of [-1, 1]) for (const sy of [LOW + 0.03, TOP - 0.03]) for (let k = 1; k < 6; k++) { x.lineWidth = 0.0012; x.beginPath(); x.arc(sx * (L / 2 - 0.03), sy, 0.0035 * k, 0, 5); x.stroke(); }
      const serif = ["italic 400", "Georgia, 'Times New Roman', serif"];
      text("The Original & Celebrated", TOP - 0.034, 0.016, serif, ink);
      if (!big) { text("Fine Machine Oil", y - 0.034, 0.026, font, ink); text("for Looms, Lathes, Locomotives & Agricultural Engines", y - 0.053, 0.0125, serif, ink); }
      for (let k = 0; k < 4; k++) text("Prepared in small batches to the receipt of the founders, and proved against wear, heat, damp and gumming", LOW + 0.018 + k * 0.0095, 0.0072, serif, ink, L - 0.07);
      for (const sx of [-1, 1]) { x.lineWidth = 0.0014; for (const k of [0.026, 0.023, 0.016]) { x.beginPath(); x.arc(sx * 0.205, LOW + 0.118, k, 0, 7); x.stroke(); } x.save(); x.translate(sx * 0.205, 0); text("1887", LOW + 0.1145, 0.0125, serif, ink); x.restore(); }
      for (const sx of [-1, 1]) for (let k = 0; k < 9; k++) { x.lineWidth = 0.0011; x.beginPath(); x.moveTo(sx * 0.06, y - 0.012); x.bezierCurveTo(sx * 0.1, y - 0.02 - k * 0.002, sx * 0.13, y + 0.02 - k * 0.003, sx * (0.16 + k * 0.002), y - 0.01); x.stroke(); }
    }
  });
  // Contrast between the name and what it is painted on, as web accessibility rules compute it.
  const lum = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((q) => (q <= 0.04045 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const [hi, lo] = [lum(back), lum(ink)].sort((p, q) => q - p), contrastRatio = (hi + 0.05) / (lo + 0.05);
  // Wear
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${r() > 0.5 ? "84,46,22" : "16,30,50"},${0.08 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * W, H - r() * r() * H * 0.5, 1 + r() * 7, 1 + r() * 5, r() * 3, 0, 7); x.fill(); }
  for (const [y0, y1] of [[0.02, 0.12], [0.313, 0.345], [0.605, 0.635]]) { const g = x.createLinearGradient(0, H - y0 * UP, 0, H - y1 * UP); g.addColorStop(0, "rgba(24,16,10,.5)"); g.addColorStop(1, "rgba(24,16,10,0)"); x.fillStyle = g; x.fillRect(0, H - y1 * UP, W, (y1 - y0) * UP); }
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(200,205,210,${0.1 + r() * 0.25})`; x.lineWidth = 1 + r(); const X = r() * W, Y = r() * H; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + r() * 60 - 30, Y + r() * 30); x.stroke(); }
  return { canvas: c, cap, y: base, contrast: contrastRatio };
}
export function drumMaterial(canvas) {
  const map = canvasTexture(canvas, { repeat: true });
  map.anisotropy = 16;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.15 });
}
