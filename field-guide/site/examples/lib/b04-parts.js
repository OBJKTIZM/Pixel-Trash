/* Six shared parts and twelve items that use them, for the parts library card. Every item calls the same part builder. */
import * as THREE from "three";
import { buildCan, PRESETS } from "./pilota-can.js";
import { rng } from "./pilotb-booth.js";
import { MM, Paint, TAU, along, extrude, lathe, merge, moved, plain, softCorners, tube } from "./b04-kit.js";

const mesh = (g, m) => new THREE.Mesh(g, m);

/* ---------- Parts. Origin: where the part meets the item. ---------- */
export const PARTS = {
  cap: {
    name: "Screw cap",
    geometry: () => lathe([[14.2, 0, true], [15.6, 0, true], [15.6, 13.5], [14.4, 15.4, true], [0, 15.6]], { sides: 24 }),
  },
  nozzle: {
    name: "Spray nozzle",
    geometry: () => {
      const spout = lathe([[0, 0, true], [3, 0, true], [3, 1.6, true], [1.4, 1.6, true], [1.2, 0.4, true], [0, 0.4]], { sides: 8 });
      spout.rotateX(Math.PI / 2);
      return merge(lathe([[3.4, -6, true], [3.4, 0, true], [9, 0, true], [9, 2], [8.4, 11, true], [7.4, 12.6], [4, 11.4], [0, 11.2]], { sides: 14 }), moved(spout, 0, 6.6, 8.1));
    },
  },
  wire: {
    name: "Wire handle",
    // Spans 168 mm between the ears.
    geometry: () => {
      const pts = [[-81, -6, 0], [-86, -2, 0], [-85, 6, 0]];
      for (let i = 1; i < 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push([Math.cos(a) * 85, 8 + Math.sin(a) * 92, 0]); }
      pts.push([85, 6, 0], [86, -2, 0], [81, -6, 0]);
      const grip = lathe([[0, -32, true], [5, -32, true], [6.4, -24], [6.4, 24], [5, 32, true], [0, 32]], { sides: 10 });
      grip.rotateZ(Math.PI / 2);
      return merge(tube(pts, 2, { segments: 34, sides: 6 }), moved(grip, 0, 100, 0));
    },
  },
  grip: {
    name: "Grip handle",
    geometry: () => tube([[-12, 48, 0], [6, 52, 0], [22, 46, 0], [29, 28, 0], [29, -6, 0], [24, -30, 0], [8, -44, 0], [-12, -50, 0]], 8.6, { segments: 16, sides: 8, flat: 1.25 }),
  },
  ring: {
    name: "Ring tab",
    // Nose at the origin, ring toward +z.
    geometry: () => {
      const s = new THREE.Shape(), oval = (path, cx, cy, rx, ry, cw) => path.absellipse(cx, cy, rx, ry, 0, TAU, cw);
      oval(s, 0, 13, 8.8, 11.5, false);
      const hole = new THREE.Path();
      oval(hole, 0, 16.2, 5.6, 6, true);
      s.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(s, { depth: 1, curveSegments: 14, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 1 });
      const rivet = lathe([[2.9, 0, true], [2.9, 1.2, true], [2.2, 1.9], [0, 2]], { sides: 10 });
      g.rotateX(Math.PI / 2);
      g.scale(MM, MM, MM);
      g.deleteAttribute("uv");
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2).fill(0.5), 2));
      const flat = g.index ? g.toNonIndexed() : g, r = rivet.toNonIndexed();
      const out = merge(moved(flat, 0, 1.6, 0), moved(r, 0, 1.4, 5.4));
      out.setIndex([...Array(out.attributes.position.count).keys()]);
      return out;
    },
  },
  lid: {
    name: "Snap lid",
    geometry: () => lathe([[42.4, 0, true], [45, 0.4], [45.4, 4], [44, 6, true], [41.6, 7], [39.6, 16.5], [38.4, 17.6, true], [36.6, 17.2], [35.2, 13.6, true], [0, 13.2]], { sides: 28 }),
  },
};
const COLORS = { cap: ["#d43a2c", 0.42, 0], nozzle: ["#26282b", 0.45, 0], wire: ["#c4c7c9", 0.36, 0.55], grip: ["#eceae2", 0.45, 0], ring: ["#d3d5d6", 0.28, 1], lid: ["#23201d", 0.48, 0] };
// The cap's ridges are painted, not modeled.
function ridged(color) {
  const P = new Paint(512), rnd = rng(12);
  P.rect(0, 0, 512, 512, color, 0.42);
  for (let i = 0; i < 40; i++) { const x = (i / 40) * 512; P.rect(x, 278, 5, 200, "rgba(0,0,0,.34)"); P.rect(x + 5, 278, 3, 200, "rgba(255,255,255,.2)"); }
  P.shade(0, 490, 512, 470, 0.4);
  P.wear(rnd, 0.5);
  return P.material();
}
// One part, named so it can be found and highlighted inside an item.
export function part(key, color) {
  const [c, rough, metal] = COLORS[key];
  const o = mesh(PARTS[key].geometry(), key === "cap" ? ridged(color || c) : plain(color || c, rough, metal, rng(key.length * 31 + 5)));
  o.userData.part = key;
  return o;
}
const place = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.position.set(x * MM, y * MM, z * MM); o.rotation.set(rx, ry, rz); return o; };

/* ---------- Labels ---------- */
function wrap(outline, from, to, { base, rough = 0.5, metal = 0, label, ink = "#fff", brand, line, small = "", art, seed, size = 110 }) {
  const P = new Paint(1024, 1024), rnd = rng(seed), v = along(outline), y = (i) => 1024 * (1 - v[i]);
  P.rect(0, 0, 1024, 1024, base, rough, metal);
  const top = y(to), tall = y(from) - top;
  if (label) P.rect(0, top, 1024, tall, label, 0.5);
  art?.(P, top, tall, rnd);
  P.text(brand, 512, top + tall * 0.34, size, 300, ink);
  P.text(line, 512, top + tall * 0.56, size * 0.42, 290, ink, { weight: 700 });
  if (small) P.text(small, 512, top + tall * 0.84, size * 0.36, 260, ink);
  P.lines(130, top + tall * 0.2, 150, 9, tall * 0.062, "rgba(128,128,128,.55)", rnd);
  P.barcode(770, top + tall * 0.24, 130, tall * 0.34, rnd);
  P.shade(0, 1024, 1024, 960, 0.3);
  P.wear(rnd, 0.8);
  return P;
}
const band = (color, at, share) => (P, top, tall) => P.rect(0, top + tall * at, 1024, tall * share, color);
const disc = (color, r = 0.4) => (P, top, tall) => P.path((c) => c.ellipse(512, top + tall * 0.44, 210, tall * r, 0, 0, 7), color);

function turned(outline, opts, paint, extra) {
  const g = lathe(outline, opts), m = paint.material(extra);
  return mesh(g, m);
}
const group = (...list) => { const inner = new THREE.Group(), g = new THREE.Group(); inner.add(...list); inner.rotation.y = -0.42; g.add(inner); return g; };
const square = (p) => (a) => 1 / (Math.abs(Math.sin(a)) ** p + Math.abs(Math.cos(a)) ** p) ** (1 / p);      // rounds a circle toward a square

/* ---------- Items ---------- */
function water() {
  const o = [[0, 8], [18, 0], [28, 0], [32, 6], [32, 52], [30, 57], [32, 62], [30, 67], [32, 72], [32, 120], [30, 126], [32, 132], [31, 144], [24, 162], [15, 176], [13.6, 180], [16.5, 181, true], [16.5, 183, true], [13.4, 184, true], [13.4, 196]];
  const P = wrap(o, 8, 11, { base: "#b9d3df", rough: 0.12, label: "#1f6fae", brand: "OLDRIGG", line: "still spring water", small: "500 ml", seed: 3, size: 70, art: band("#8fd0ec", 0.72, 0.06) });
  for (let i = 0; i < 50; i++) P.path((c) => c.ellipse((i * 197) % 1024, 80 + ((i * 331) % 900), 3, 22, 0.2, 0, 7), "rgba(255,255,255,.16)");
  return group(turned(o, { sides: 16 }, P, { transparent: true, opacity: 0.86 }), place(part("cap", "#2f79bd"), 0, 184.5, 0));
}
function juice() {
  // Side outline with a sloped top, pushed sideways. The cap sits on the slope.
  const o = softCorners([[-38, 0], [38, 0], [38, 178], [-38, 208]], 1.4), P = new Paint(1024), rnd = rng(14);
  P.rect(0, 0, 1024, 1024, "#f08a1d", 0.5);
  for (const x of [0, 512]) {
    P.rect(x, 0, 512, 1024, x ? "#f4f0e2" : "#f08a1d");
    P.path((c) => c.arc(x + 256, 610, 190, 0, 7), x ? "#f6b64a" : "#fff2cc"); P.path((c) => c.arc(x + 256, 610, 168, 0, 7), "#f39a1f");
    for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU; P.path((c) => { c.moveTo(x + 256 + Math.cos(a) * 22, 610 + Math.sin(a) * 22); c.arc(x + 256, 610, 150, a + 0.07, a + 0.6); }, "#ffd27a"); }
    P.text("SOLANDRA", x + 256, 280, 84, 420, x ? "#c8531a" : "#fffaf0"); P.text("orange juice", x + 256, 356, 50, 380, x ? "#c8531a" : "#fffaf0", { weight: 700 });
    P.text("1 litre", x + 256, 900, 54, 300, x ? "#c8531a" : "#fffaf0");
  }
  P.wear(rnd, 1);
  const names = [0, 0, 1, 1, 2, 2, 3, 3];
  const g = extrude(o, 76, { side: (i) => { const k = names[i]; return k % 2 === 1 ? [0, 0, 0.5, 1] : [0.02, 0.02, 0.06, 0.06]; }, cap: () => [0.5, 0, 1, 1] });
  // Front and back pictures stand upright: along the outline is up.
  const { uv } = g.attributes;
  for (const [q, up] of [[3, true], [7, false]]) {
    const s = q * 4, across = [0, 0.5, 0.5, 0], rise = up ? [0, 0, 1, 1] : [1, 1, 0, 0];
    for (let k = 0; k < 4; k++) uv.setXY(s + k, up ? across[k] : 0.5 - across[k], rise[k]);
  }
  g.rotateY(-Math.PI / 2);
  const cap = part("cap", "#2c7a3d"), slope = Math.atan2(30, 76);
  place(cap, 0, 192, 2, slope);
  const out = new THREE.Group();
  out.add(mesh(g, P.material()), cap);
  return out;
}
function detergent() {
  const o = [[0, 4], [40, 0], [50, 0], [54, 8], [54, 120], [52, 150], [44, 178], [30, 200], [18, 212], [14, 216, true], [16.6, 217, true], [16.6, 219, true], [13.6, 220, true], [13.6, 228]];
  const P = wrap(o, 3, 5, { base: "#1c8f8a", rough: 0.4, label: "#1c8f8a", brand: "VELUNE", line: "laundry liquid", small: "", seed: 21, size: 96, art: (Q, t, h) => { disc("#e8f6f2")(Q, t, h); Q.path((c) => c.ellipse(512, t + h * 0.44, 196, h * 0.37, 0, 0, 7), "#125e73"); } });
  return group(turned(o, { sides: 20, stretch: 0.66 }, P), place(part("cap", "#f08a1d"), 0, 220.5, 0), place(part("grip", "#1c8f8a"), 50, 122, 0));
}
function milk() {
  const o = [[0, 4], [34, 0], [40, 2], [42, 8], [42, 150], [39, 172], [28, 198], [17, 214], [14, 218, true], [16.6, 219, true], [16.6, 221, true], [13.6, 222, true], [13.6, 230]];
  const P = wrap(o, 3, 4, { base: "#eeece4", rough: 0.46, brand: "HOLLOW", line: "farm whole milk", small: "2 pints", ink: "#1d3f86", seed: 17, size: 66, art: (Q, t, h) => { Q.rect(0, t + h * 0.1, 1024, h * 0.84, "#f8f7f2"); Q.rect(0, t + h * 0.64, 1024, h * 0.1, "#2f5fb3"); } });
  return group(turned(o, { sides: 16, shape: square(4) }, P), place(part("cap", "#2f5fb3"), 0, 222.5, 0), place(part("grip"), 41, 132, 0));
}
const SPRAY = (R, H) => [[0, 6], [R - 5, 2], [R, 0, true], [R + 1.5, 1.4, true], [R + 1.5, 4.5, true], [R, 6, true], [R, H, true], [R + 1.5, H + 1, true], [R + 1.5, H + 4.5, true], [R - 1.5, H + 5, true], [R - 5, H + 13], [16, H + 22], [13.5, H + 24, true], [13.5, H + 29, true], [12, H + 29, true], [11, H + 26, true], [0, H + 26]];
function sprayCan(R, H, look, color) {
  const o = SPRAY(R, H), P = wrap(o, 5, 6, look), v = along(o), y = (i) => 1024 * (1 - v[i]);
  P.rect(0, 0, 1024, y(6), "#bfc2c4", 0.3, 1); P.rect(0, y(5), 1024, 1024 - y(5), "#b4b7b9", 0.34, 1);
  P.shade(0, y(9), 1024, y(9) - 18, 0.4);
  return group(turned(o, { sides: 18 }, P), place(part("nozzle", color), 0, H + 31, 0));
}
const paint = () => sprayCan(32, 146, { base: "#c5c8ca", rough: 0.3, metal: 0.9, label: "#7a2fa0", brand: "KRUMBO", line: "spray paint", small: "satin violet", seed: 41, size: 100, art: band("#e9d94a", 0.7, 0.04) }, "#7a2fa0");
const freshener = () => sprayCan(25, 172, { base: "#c5c8ca", rough: 0.3, metal: 0.9, label: "#e6f0df", ink: "#2d6a46", brand: "MEADLE", line: "air freshener", small: "cut grass", seed: 45, size: 96, art: (Q, t, h, r) => { for (let i = 0; i < 26; i++) Q.path((c) => c.ellipse(r() * 1024, t + h * (0.7 + r() * 0.3), 14, 60, r() * 1.6 - 0.8, 0, 7), i % 2 ? "#8bbf5a" : "#4f9a5b"); } }, "#f3f3ee");
function paintTin() {
  const o = [[0, 4], [80, 4, true], [80, 0, true], [83.5, 0, true], [83.5, 4, true], [82, 5, true], [82, 158, true], [83.5, 159, true], [83.5, 165, true], [79, 166, true], [76, 160, true], [67, 160, true], [66, 164, true], [62, 164], [60, 161], [0, 161]];
  const P = wrap(o, 5, 6, { base: "#bcbfc1", rough: 0.32, metal: 1, label: "#f3efe4", ink: "#26374d", brand: "CALDERSTONE", line: "masonry paint", small: "2.5 litres", seed: 52, size: 70, art: (Q, t, h) => { Q.rect(0, t, 1024, h * 0.14, "#26374d"); Q.rect(0, t + h * 0.66, 1024, h * 0.34, "#c9a27a"); } });
  const ear = (s) => { const g = lathe([[0, 0, true], [8, 0, true], [8, 2], [4, 5], [0, 5.4]], { sides: 10 }); g.rotateZ((-s * Math.PI) / 2); return mesh(moved(g, s * 81.5, 128, 0), plain("#b3b6b8", 0.34, 1, rng(6))); };
  return group(turned(o, { sides: 24 }, P), ear(1), ear(-1), place(part("wire"), 0, 134, 0, 0.5));
}
function tub() {
  const o = [[0, 4], [62, 0], [66, 2], [78, 138, true], [83, 139, true], [83, 146, true], [82, 148, true], [0, 149]];
  const P = wrap(o, 2, 3, { base: "#e8e4d6", rough: 0.5, label: "#e8e4d6", ink: "#fff7e0", brand: "PECKWOLD", line: "fat balls for birds", small: "50 balls", seed: 57, size: 110, art: (Q, t, h) => { Q.path((c) => c.roundRect(250, t + h * 0.08, 524, h * 0.84, 40), "#2f6b34", 0.4); Q.rect(290, t + h * 0.66, 444, h * 0.05, "#9ac455"); } });
  const ear = (s) => { const g = lathe([[0, 0, true], [9, 0, true], [9, 5], [0, 6]], { sides: 10 }); g.rotateZ((-s * Math.PI) / 2); return mesh(moved(g, s * 78, 122, 0), plain("#e2ddcc", 0.5, 0, rng(7))); };
  return group(turned(o, { sides: 24 }, P), ear(1), ear(-1), place(part("wire"), 0, 128, 0, -0.35));
}
function fish() {
  const p = { ...PRESETS.fish, tab: "none" }, g = buildCan(p), deck = 25 - (2.8 - 0.9);
  g.add(place(part("ring"), 46, deck - 0.2, 0, 0, -Math.PI / 2));
  return g;
}
function soup() {
  const p = { ...PRESETS.food, open: false, torn: 0, tab: "none", label: "food", hue: 8, brand: "PELLOWAY", seed: 4 }, g = buildCan(p), deck = 108 - 4 + 2.5;
  g.add(place(part("ring"), 0, deck, 27, 0, Math.PI));
  return g;
}
const CUP = (H) => [[0, 8], [26, 7, true], [27, 0, true], [28.5, 0.4], [40, H - 4], [40.4, H, true], [42.4, H + 0.5], [42.4, H + 4, true], [40, H + 4, true], [0, H + 4]];
function coffee() {
  const o = CUP(106), P = wrap(o, 3, 4, { base: "#f2efe6", rough: 0.7, brand: "BRASKET", line: "coffee", small: "hot", ink: "#f6ead2", seed: 61, size: 92, art: (Q, t, h) => Q.rect(0, t + h * 0.14, 1024, h * 0.56, "#8c5a34", 0.85) });
  return group(turned(o, { sides: 20 }, P), place(part("lid"), 0, 104, 0));
}
function soupCup() {
  const o = CUP(62), P = wrap(o, 3, 4, { base: "#d9c9a6", rough: 0.75, brand: "LADLE LANE", line: "soup to go", ink: "#8a2c1c", seed: 66, size: 84, art: band("#8a2c1c", 0.74, 0.08) });
  return group(turned(o, { sides: 20 }, P), place(part("lid", "#eeece6"), 0, 60, 0));
}
export const ITEMS = [
  ["Water bottle", water], ["Juice carton", juice], ["Laundry liquid", detergent], ["Milk bottle", milk], ["Spray paint", paint], ["Air freshener", freshener],
  ["Paint tin", paintTin], ["Bird food tub", tub], ["Fish tin", fish], ["Bean tin", soup], ["Coffee cup", coffee], ["Soup cup", soupCup],
].map(([name, build]) => ({ name, build }));
export function partsOf(object) {
  const found = [];
  object.traverse((o) => { if (o.userData.part) found.push(o); });
  return found;
}
