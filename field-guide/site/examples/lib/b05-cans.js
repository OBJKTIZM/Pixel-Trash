/* Drinks cans with printed artwork: the shape comes from pilota-can, the printing on it from here.
   buildDrink(spec)  a can at real size. spec takes every pilota-can parameter, plus
     art     "citrus", "bolt", "oval", "stripes", "burst" or "quiet"
     name    the invented brand
     rust, fade    0 to 1, how weathered it is
     mouth   "tab", "teardrop" (ring pulled off) or "punched" (opened with a can piercer)
   Brands are invented. Everything random comes from `seed`. */
import * as THREE from "three";
import { buildGeometry, canParams, paintLabel, random } from "./pilota-can.js";

const FONT = "Arial, Helvetica, sans-serif", SERIF = "Georgia, 'Times New Roman', serif";
const hsl = (h, s, l) => `hsl(${((h % 360) + 360) % 360},${s}%,${l}%)`;
// Where the wall and the lid sit on the 1024 texture, as pilota-can lays them out.
const LID = { x: 252, y: 772, r: 245 };

function text(c, s, x, y, size, max, color, { weight = 800, turn = 0, font = FONT, outline, italic, gap } = {}) {
  c.save();
  c.translate(x, y); c.rotate(turn);
  const set = (k) => { c.font = `${italic ? "italic " : ""}${weight} ${k}px ${font}`; };
  c.letterSpacing = gap ? `${gap}px` : "0px";
  set(size);
  const w = c.measureText(s).width;
  if (w > max) set((size * max) / w);
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (outline) { c.strokeStyle = outline; c.lineWidth = size * 0.18; c.strokeText(s, 0, 0); }
  c.fillStyle = color; c.fillText(s, 0, 0);
  c.restore();
}
const fill = (c, color, path) => { c.fillStyle = color; c.beginPath(); path(c); c.fill(); };
function details(c, x, y, h, rnd, ink, paper = "#f4f2ea") {
  fill(c, paper, (k) => k.rect(x - 40, y, 80, h * 0.17));
  for (let i = 5; i < 72;) { const b = 1 + rnd() * 3; fill(c, "#1a1a1a", (k) => k.rect(x - 40 + i, y + h * 0.015, b, h * 0.125)); i += b + 1.5 + rnd() * 3; }
  for (let i = 0; i < 9; i++) fill(c, ink, (k) => k.rect(x - 38, y + h * 0.22 + i * h * 0.03, 50 + rnd() * 26, h * 0.01));
}

/* Each artwork draws in a space 1000 wide and h high, in true proportion, with a front at x = 250 and x = 750.
   It returns how the printing behaves in light: [roughness, metalness]. */
const ART = {
  bolt(c, h, p, rnd) {
    const ink = hsl(p.hue, 95, 55), dark = "#15171b";
    fill(c, dark, (k) => k.rect(0, 0, 1000, h));
    fill(c, "#23262c", (k) => { for (let i = 0; i < 26; i++) { const x = i * 40; k.moveTo(x, 0); k.lineTo(x + 12, 0); k.lineTo(x - 60, h); k.lineTo(x - 72, h); } });
    for (const x of [250, 750]) {
      const jag = [[-150, 0.02], [40, 0.02], [0, 0.36], [130, 0.33], [-110, 0.99], [-40, 0.53], [-165, 0.57]];
      fill(c, ink, (k) => jag.forEach(([dx, y], i) => (i ? k.lineTo(x + dx, y * h) : k.moveTo(x + dx, y * h))));
      text(c, p.name, x + 4, h * 0.47, h * 0.17, h * 0.84, "#f6f7f2", { turn: -Math.PI / 2, italic: true, outline: dark });
      text(c, "ENERGY DRINK", x + 84, h * 0.47, 34, h * 0.6, ink, { turn: -Math.PI / 2, gap: 4 });
      text(c, "250 ml", x + 62, h * 0.93, 34, 120, "#f6f7f2", { weight: 700 });
    }
    details(c, 500, h * 0.2, h, rnd, "rgba(255,255,255,.6)");
    return [0.5, 0.3];
  },
  oval(c, h, p, rnd) {
    const main = hsl(p.hue, 62, 30), second = hsl(p.hue + 150, 48, 36);
    fill(c, "#e9dcbb", (k) => k.rect(0, 0, 1000, h));
    for (const [y, t, color] of [[0, 0.13, main], [0.15, 0.015, second], [0.85, 0.015, second], [0.88, 0.12, main]]) fill(c, color, (k) => k.rect(0, y * h, 1000, t * h));
    for (const x of [250, 750]) {
      fill(c, main, (k) => k.ellipse(x, h * 0.44, 190, h * 0.2, 0, 0, 7));
      fill(c, "#e9dcbb", (k) => k.ellipse(x, h * 0.44, 180, h * 0.184, 0, 0, 7));
      fill(c, main, (k) => k.ellipse(x, h * 0.44, 174, h * 0.174, 0, 0, 7));
      text(c, p.name, x, h * 0.445, 92, 300, "#f4ead0", { font: SERIF, italic: true });
      text(c, "FINE " + p.drink, x, h * 0.71, 38, 330, second, { font: SERIF, gap: 3 });
      text(c, "12 FL OZ", x, h * 0.79, 26, 200, main, { weight: 700, gap: 2 });
    }
    for (const x of [0, 500, 1000]) for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; fill(c, second, (q) => q.arc(x + Math.sin(a) * 22, h * 0.45 + Math.cos(a) * 22, 12, 0, 7)); }
    return [0.5, 0.15];
  },
  stripes(c, h, p, rnd) {
    const base = hsl(p.hue + 10, 45, 84), bands = [hsl(p.hue, 60, 24), hsl(p.hue + 4, 78, 40), hsl(p.hue + 22, 85, 52), hsl(p.hue + 40, 88, 62)];
    fill(c, base, (k) => k.rect(0, 0, 1000, h));
    const n = 3 + Math.floor(rnd() * 2), thick = h * 0.065, swing = h * (0.08 + rnd() * 0.06);
    for (let i = 0; i < n; i++) {
      const y = h * 0.64 + i * thick * 1.12;
      fill(c, bands[i], (k) => {
        for (let x = 0; x <= 1000; x += 20) k.lineTo(x, y + Math.sin((x / 500) * Math.PI * 2) * swing);
        for (let x = 1000; x >= 0; x -= 20) k.lineTo(x, y + thick + Math.sin((x / 500) * Math.PI * 2) * swing);
      });
    }
    fill(c, bands[0], (k) => k.rect(0, 0, 1000, h * 0.09));
    for (const x of [250, 750]) {
      text(c, p.name.toLowerCase(), x, h * 0.31, 124, 360, bands[0], { font: "'Arial Rounded MT Bold', Arial, sans-serif", outline: "#fff7e6" });
      text(c, p.drink.toLowerCase(), x, h * 0.45, 46, 260, bands[1], { weight: 700 });
      text(c, "12 fl oz (355 ml)", x, h * 0.95, 28, 240, bands[0], { weight: 700 });
    }
    details(c, 500, h * 0.2, h, rnd, bands[0]);
    return [0.36, 0.35];
  },
  burst(c, h, p, rnd) {
    const main = hsl(p.hue, 84, 40), deep = hsl(p.hue + 8, 88, 22), hot = hsl(p.hue + 50, 96, 58);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, main); g.addColorStop(1, deep);
    c.fillStyle = g; c.fillRect(0, 0, 1000, h);
    for (const x of [250, 750]) {
      fill(c, hot, (k) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, r = i % 2 ? 108 : 168 + rnd() * 44; k.lineTo(x + Math.cos(a) * r * 1.05, h * 0.43 + Math.sin(a) * r); } });
      fill(c, "#fff", (k) => { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283 + 0.14, r = i % 2 ? 84 : 122; k.lineTo(x + Math.cos(a) * r * 1.2, h * 0.43 + Math.sin(a) * r); } });
      text(c, p.name, x + 6, h * 0.445, 120, 380, "rgba(0,0,0,.45)", { italic: true, turn: -0.12, weight: 900 });
      text(c, p.name, x, h * 0.43, 120, 380, "#fffdf4", { italic: true, turn: -0.12, weight: 900, outline: deep });
      text(c, p.drink, x, h * 0.75, 46, 320, hot, { italic: true, gap: 2 });
      text(c, "330 ml", x, h * 0.88, 30, 160, "#fff", { weight: 700 });
      for (let i = 0; i < 18; i++) fill(c, "rgba(255,255,255,.18)", (k) => k.arc(x - 250 + rnd() * 500, rnd() * h, 2 + rnd() * 7, 0, 7));
    }
    details(c, 500, h * 0.28, h, rnd, "rgba(255,255,255,.7)");
    return [0.32, 0.5];
  },
  quiet(c, h, p, rnd) {
    const base = hsl(p.hue, 34, 78), ink = hsl(p.hue + 200, 34, 20), spot = hsl(p.hue + 170, 62, 58);
    fill(c, base, (k) => k.rect(0, 0, 1000, h));
    for (const x of [250, 750]) {
      const n = 2 + Math.floor(rnd() * 2);
      for (let i = 0; i < n; i++) fill(c, i ? hsl(p.hue + 20, 46, 62) : spot, (k) => k.ellipse(x - 60 + i * 70, h * (0.6 + i * 0.05), 92 - i * 14, h * (0.13 - i * 0.02), 0.5 * i, 0, 7));
      text(c, p.name.toLowerCase(), x, h * 0.24, 112, 340, ink, { weight: 700 });
      text(c, `sparkling ${p.drink.toLowerCase()}`, x, h * 0.35, 36, 330, ink, { weight: 400 });
      text(c, "no added sugar", x, h * 0.8, 30, 300, ink, { weight: 400 });
      text(c, "330 ml", x, h * 0.92, 30, 200, ink, { weight: 700 });
    }
    details(c, 500, h * 0.34, h, rnd, ink);
    return [0.62, 0.1];
  },
};

function paint(p) {
  const own = ART[p.art];
  const { color, surface } = paintLabel({ ...p, brand: p.name ?? p.brand, label: own ? "none" : "drink", hole: p.mouth === "tab" });
  const c = color.getContext("2d"), o = surface.getContext("2d"), rnd = random(p.seed, "print");
  if (own) {
    const lo = p.baseSeam ? p.rimHigh : 0.6, h = (1000 * (p.height - p.rimHigh - lo)) / (Math.PI * p.diameter);
    c.save();
    c.beginPath(); c.rect(0, 0, 1024, 512); c.clip(); c.scale(1.024, 512 / h);
    const [rough, metal] = own(c, h, p, rnd);
    if (p.fade) { c.fillStyle = `rgba(236,226,200,${p.fade * 0.42})`; c.fillRect(0, 0, 1000, h); }
    o.save();
    o.setTransform(0.512, 0, 0, 256 / h, 0, 0);
    o.fillStyle = `rgb(255,${Math.round((rough + p.fade * 0.2) * 255)},${Math.round(metal * 255)})`; o.fillRect(0, 0, 1000, h);
    // Scuffs, then rust that starts at the rims and eats into the print
    for (let i = 0; i < 34; i++) {
      const x = rnd() * 1000, y = rnd() * h, l = 6 + rnd() * 40, a = rnd() * 3;
      c.strokeStyle = `rgba(238,238,232,${0.1 + rnd() * 0.28})`; c.lineWidth = 0.8 + rnd() * 1.7;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
    }
    const blots = Math.round(p.rust * 130);
    for (let i = 0; i < blots; i++) {
      const edge = rnd() < 0.62, x = rnd() * 1000, y = edge ? (rnd() < 0.5 ? rnd() ** 2 * h * 0.18 : h - rnd() ** 2 * h * 0.18) : rnd() * h;
      const r = (edge ? 8 : 4) + rnd() * 20;
      for (const [k, shade] of [[1, "rgba(120,62,24,.4)"], [0.66, "rgba(92,44,18,.75)"], [0.36, "rgba(58,28,14,.8)"]]) {
        const path = (q) => { for (let j = 0; j < 10; j++) { const a = (j / 10) * 6.283, d = r * k * (0.65 + rnd() * 0.6); q.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d); } };
        fill(c, shade, path);
        if (k === 0.66) fill(o, "rgba(255,225,20,.85)", path);
      }
    }
    for (const [y0, y1] of [[0, h * 0.05], [h, h * 0.93]]) {
      const g = c.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, "rgba(20,14,8,.4)"); g.addColorStop(1, "rgba(20,14,8,0)");
      c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), 1000, Math.abs(y1 - y0));
    }
    o.restore(); c.restore();
  }
  lid(c, o, p, rnd);
  return { color, surface };
}

// The lid of a can opened without a stay tab.
function lid(c, o, p, rnd) {
  const { x, y, r } = LID;
  const hole = (path) => {
    c.strokeStyle = "#f0f1f1"; c.lineWidth = 9; c.beginPath(); path(c); c.closePath(); c.stroke();
    fill(c, "#0d0b09", path);
    o.save(); o.setTransform(0.5, 0, 0, 0.5, 0, 0); fill(o, "rgb(255,240,0)", path); o.restore();
  };
  if (p.mouth === "teardrop") {
    const k = r * 0.62;
    hole((q) => { q.moveTo(x, y - k * 0.12); q.bezierCurveTo(x + k * 0.1, y + k * 0.2, x + k * 0.52, y + k * 0.35, x + k * 0.46, y + k * 0.78); q.bezierCurveTo(x + k * 0.4, y + k * 1.05, x - k * 0.4, y + k * 1.05, x - k * 0.46, y + k * 0.78); q.bezierCurveTo(x - k * 0.52, y + k * 0.35, x - k * 0.1, y + k * 0.2, x, y - k * 0.12); });
    c.strokeStyle = "rgba(60,64,68,.5)"; c.lineWidth = 4; c.beginPath(); c.arc(x, y - k * 0.2, 14, 0, 7); c.stroke();
  }
  if (p.mouth === "punched") for (const s of [1, -1]) hole((q) => { q.moveTo(x + s * 4, y + s * r * 0.84); q.lineTo(x - r * 0.24, y + s * r * 0.82); q.lineTo(x, y + s * r * 0.36); q.lineTo(x + r * 0.24, y + s * r * 0.82); });
  if (!p.rust) return;
  for (let i = 0; i < p.rust * 46; i++) { const a = rnd() * 6.283, d = r * (0.3 + 0.62 * Math.sqrt(rnd())), s = 4 + rnd() * 16; fill(c, `rgba(98,50,20,${0.25 + rnd() * 0.45})`, (q) => q.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 1.4, s, a, 0, 7)); }
  // Bare rims and base
  for (let i = 0; i < p.rust * 120; i++) fill(c, `rgba(104,54,22,${0.15 + rnd() * 0.4})`, (q) => q.ellipse(512 + rnd() * 508, 524 + rnd() * 236, 4 + rnd() * 22, 2 + rnd() * 10, 0, 0, 7));
}

export const DRINK = { hole: false, mouth: "tab", tab: "stay", art: "citrus", name: "ZINDARO", drink: "SODA", rust: 0, fade: 0 };
export function buildDrink(spec) {
  const p = canParams(DRINK, spec);
  if (p.mouth !== "tab") p.tab = "none";
  const { color, surface } = paint(p);
  const map = new THREE.CanvasTexture(color), orm = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, orm]) { t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; }
  const mesh = new THREE.Mesh(buildGeometry({ ...p, label: "drink" }), new THREE.MeshStandardMaterial({ map, metalnessMap: orm, roughnessMap: orm, metalness: 1, roughness: 1 }));
  mesh.name = "can";
  const can = new THREE.Group();
  can.add(mesh);
  return can;
}
