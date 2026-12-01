/* Five everyday items whose label colors come from a table, for the grayscale card. Every item also has an ID texture,
   so a render can be split into label base, label mark and everything else. Brands are invented. Lengths in mm. */
import * as THREE from "three";
import { Paint, along, extrude, lathe, moved, plain, softCorners, tube } from "./b04-kit.js";
import { rng } from "./pilotb-booth.js";
import { canvasOf } from "./b14-kit.js";

// [base, mark]. `fixed` keeps each hue and moves light and dark apart.
export const NAMES = ["Soda can", "Bean tin", "Milk carton", "Laundry bottle", "Spray can"];
export const COLORS = {
  first: [["#c83228", "#287a3c"], ["#efe2c2", "#4a2418"], ["#f1f0ea", "#23489c"], ["#d9791c", "#7b86d6"], ["#1d1f22", "#f2cf2e"]],
  fixed: [["#96190f", "#a9e3ae"], ["#efe2c2", "#4a2418"], ["#f1f0ea", "#23489c"], ["#f39a3c", "#27306f"], ["#1d1f22", "#f2cf2e"]],
};
const ID = { none: "#000000", base: "#ff0000", mark: "#00ff00" };
class Sheet extends Paint {
  constructor() { super(1024); this.ids = canvasOf(1024); this.i = this.ids.getContext("2d"); this.i.fillStyle = ID.none; this.i.fillRect(0, 0, 1024, 1024); }
  zone(id, fn, color, rough, metal) { this.path(fn, color, rough, metal); this.i.fillStyle = ID[id]; this.i.beginPath(); fn(this.i); this.i.fill(); return this; }
  word(s, x, y, size, max, color) {
    this.text(s, x, y, size, max, color);
    this.i.save(); this.i.font = `800 ${size}px Arial, Helvetica, sans-serif`;
    const w = this.i.measureText(s).width;
    if (w > max) this.i.font = `800 ${(size * max) / w}px Arial, Helvetica, sans-serif`;
    this.i.textAlign = "center"; this.i.textBaseline = "middle"; this.i.fillStyle = ID.mark; this.i.fillText(s, x, y); this.i.restore();
    return this;
  }
}
const box = (x, y, w, h) => (c) => c.rect(x, y, w, h);
function mesh(g, P) {
  const m = new THREE.Mesh(g, P.material()), t = new THREE.CanvasTexture(P.ids);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  m.userData.ids = t;
  return m;
}
function soda([base, mark]) {
  const o = [[0, 7], [24, 0], [26, 1, true], [30, 5], [33, 10], [33, 101], [31, 107], [27.6, 112, true], [28.4, 112.6, true], [28.4, 115, true], [26.6, 115, true], [26, 110, true], [0, 111]], v = along(o), y = (i) => 1024 * (1 - v[i]), P = new Sheet(), r = rng(3);
  P.rect(0, 0, 1024, 1024, "#c2c5c7", 0.34, 1);
  const top = y(7), tall = y(3) - top, mid = top + tall * 0.47;
  P.zone("base", box(0, top, 1024, tall), base, 0.36, 0.1);
  for (const x of [0, 512, 1024]) P.zone("mark", (c) => { for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, q = k % 2 ? 150 : 215; c.lineTo(x + Math.cos(a) * q * 0.86, mid + Math.sin(a) * q * 0.92); } }, mark, 0.36, 0.1);
  for (const x of [0, 512, 1024]) { P.zone("base", (c) => c.ellipse(x, mid, 118, 74, 0, 0, 7), base, 0.36, 0.1); P.word("KELVO", x, mid, 74, 200, mark); }
  P.zone("mark", box(0, top + tall * 0.87, 1024, tall * 0.05), mark, 0.36, 0.1);
  P.wear(r, 0.5);
  return [mesh(lathe(o, { sides: 24 }), P)];
}
function beans([base, mark]) {
  const o = [[0, 4], [36, 4, true], [36, 0, true], [38.4, 0.4, true], [38.4, 3.4, true], [37, 4, true], [37, 28], [35.4, 32], [37, 36], [35.4, 40], [37, 44], [37, 64], [35.4, 68], [37, 72], [35.4, 76], [37, 80], [37, 104, true], [38.4, 104.6, true], [38.4, 108, true], [36, 108, true], [35.6, 104, true], [0, 105]], v = along(o), y = (i) => 1024 * (1 - v[i]), P = new Sheet(), r = rng(8);
  P.rect(0, 0, 1024, 1024, "#b9bcbd", 0.36, 1);
  const top = y(16), tall = y(5) - top, mid = top + tall * 0.42;
  P.zone("base", box(0, top, 1024, tall), base, 0.7);
  for (const x of [0, 512, 1024]) { P.zone("mark", (c) => c.ellipse(x, mid, 196, tall * 0.24, 0, 0, 7), mark, 0.7); P.zone("base", (c) => c.ellipse(x, mid, 178, tall * 0.205, 0, 0, 7), base, 0.7); P.word("PELLOWAY", x, mid, 66, 320, mark); P.word("baked beans", x, top + tall * 0.76, 46, 330, mark); }
  P.zone("mark", box(0, top, 1024, tall * 0.06), mark, 0.7); P.zone("mark", box(0, top + tall * 0.94, 1024, tall * 0.06), mark, 0.7);
  for (const i of [7, 9, 12, 14]) { P.shade(0, y(i), 1024, y(i) - 18, 0.3); P.shade(0, y(i), 1024, y(i) + 18, 0.3); }
  P.wear(r, 0.6);
  return [mesh(lathe(o, { sides: 24 }), P)];
}
function milk([base, mark]) {
  const o = softCorners([[-36, 0], [36, 0], [36, 148], [3, 182], [3, 198], [-3, 198], [-3, 182], [-36, 148]], 1), P = new Sheet(), r = rng(12);
  P.rect(0, 0, 1024, 1024, base, 0.5); P.zone("base", box(0, 0, 1024, 1024), base, 0.5);
  // Left half: the front panel. Right half: the gable end
  for (const x of [0, 512]) {
    P.zone("mark", (c) => { c.moveTo(x, 620); c.bezierCurveTo(x + 170, 520, x + 340, 740, x + 512, 620); c.lineTo(x + 512, 1024); c.lineTo(x, 1024); }, mark, 0.5);
    P.word("HOLLOW", x + 256, 400, 108, 430, mark);
    P.zone("mark", (c) => { c.moveTo(x + 256, 90); c.bezierCurveTo(x + 330, 200, x + 340, 300, x + 256, 310); c.bezierCurveTo(x + 172, 300, x + 182, 200, x + 256, 90); }, mark, 0.5);
    P.word("farm milk", x + 256, 520, 60, 400, mark);
    P.text("1 litre", x + 256, 900, 70, 300, base);
  }
  P.wear(r, 0.7);
  const pairs = o.map((_, i) => i), g = extrude(o, 72, { side: () => [0, 0, 0.5, 1], cap: () => [0.5, 0, 1, 1] });
  // Sloped and narrow sides are plain label
  const uv = g.attributes.uv, pos = g.attributes.position;
  for (let i = 0; i < pairs.length * 4; i++) { const py = pos.getY(i) * 1000, flat = Math.abs(Math.abs(pos.getX(i)) - 0.036) < 0.002; uv.setXY(i, flat ? ((pos.getZ(i) > 0) === (pos.getX(i) > 0) ? 0 : 0.5) : 0.02, flat ? Math.min(1, py / 198) : 0.97); }
  for (let i = pairs.length * 4; i < uv.count; i++) uv.setY(i, Math.min(1, (pos.getY(i) * 1000) / 198));
  return [mesh(g, P)];
}
function laundry([base, mark]) {
  const o = [[0, 4], [42, 0], [50, 1], [54, 8], [54, 120], [52, 150], [44, 178], [30, 200], [18, 211], [14.5, 215, true], [14.5, 220]], v = along(o), y = (i) => 1024 * (1 - v[i]), P = new Sheet(), r = rng(21);
  P.rect(0, 0, 1024, 1024, base, 0.42); P.zone("base", box(0, 0, 1024, 1024), base, 0.42);
  const top = y(5), tall = y(3) - top, mid = top + tall * 0.5;
  for (const x of [0, 512, 1024]) {
    P.zone("mark", (c) => c.ellipse(x, mid, 176, tall * 0.46, 0, 0, 7), mark, 0.42);
    P.zone("base", (c) => c.ellipse(x, mid, 154, tall * 0.4, 0, 0, 7), base, 0.42);
    P.word("VELUNE", x, mid - tall * 0.06, 84, 270, mark);
    P.zone("mark", (c) => { c.moveTo(x - 110, mid + tall * 0.12); c.bezierCurveTo(x - 40, mid, x + 40, mid + tall * 0.26, x + 110, mid + tall * 0.11); c.bezierCurveTo(x + 40, mid + tall * 0.36, x - 40, mid + tall * 0.12, x - 110, mid + tall * 0.18); }, mark, 0.42);
  }
  P.wear(r, 0.5);
  const cap = new THREE.Mesh(lathe([[17, 214, true], [18, 215], [18, 232, true], [16.6, 234, true], [0, 234]], { sides: 22 }), plain("#f2f0e8", 0.45, 0, rng(5)));
  const grip = new THREE.Mesh(moved(tube([[-12, 48, 0], [6, 52, 0], [22, 46, 0], [29, 28, 0], [29, -6, 0], [24, -30, 0], [8, -44, 0], [-12, -50, 0]], 8.6, { segments: 16, sides: 8, flat: 1.25 }), 50, 122, 0), plain(base, 0.42, 0, rng(6)));
  return [mesh(lathe(o, { sides: 24, stretch: 0.66 }), P), cap, grip];
}
function spray([base, mark]) {
  const R = 32, T = 146, o = [[0, 6], [R - 5, 2], [R, 0, true], [R + 1.4, 1.4, true], [R + 1.4, 4.5, true], [R, 6, true], [R, T, true], [R + 1.4, T + 1, true], [R + 1.4, T + 4.5, true], [R - 1.5, T + 5, true], [R - 4, T + 13], [17, T + 22], [13.5, T + 24, true], [13.5, T + 29, true], [12, T + 29, true], [11, T + 26, true], [0, T + 26]], v = along(o), y = (i) => 1024 * (1 - v[i]), P = new Sheet(), r = rng(41);
  P.rect(0, 0, 1024, 1024, "#b9bcbd", 0.32, 1);
  const top = y(6), tall = y(5) - top, mid = top + tall * 0.42;
  P.zone("base", box(0, top, 1024, tall), base, 0.42);
  for (const x of [0, 512, 1024]) { P.zone("mark", (c) => { c.moveTo(x - 190, mid + 66); c.lineTo(x - 150, mid - 66); c.lineTo(x + 190, mid - 66); c.lineTo(x + 150, mid + 66); }, mark, 0.42); P.text("KRUMBO", x, mid, 82, 280, base); P.word("gloss black", x, top + tall * 0.68, 48, 300, mark); }
  P.zone("mark", box(0, top + tall * 0.84, 1024, tall * 0.05), mark, 0.42);
  P.wear(r, 0.5);
  const cap = new THREE.Mesh(lathe([[3.4, T + 24, true], [3.4, T + 31, true], [9, T + 31, true], [9, T + 33], [8.4, T + 42, true], [7.4, T + 43.6], [0, T + 42]], { sides: 18 }), plain(base, 0.45, 0, rng(9)));
  return [mesh(lathe(o, { sides: 24 }), P), cap];
}
const BUILD = [soda, beans, milk, laundry, spray], TURN = [0.24, 0.13, -0.42, -0.1, -0.24];
export const AT = [-0.272, -0.15, -0.015, 0.14, 0.275];
export function buildSet(version) {
  return BUILD.map((build, i) => {
    const g = new THREE.Group();
    g.add(...build(COLORS[version][i]));
    g.rotation.y = TURN[i];
    g.position.x = AT[i];
    g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    return g;
  });
}
