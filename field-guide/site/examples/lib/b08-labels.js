/* Label artwork for the b08 cards. Every brand is invented.
   Can labels draw in a space 1000 wide and h high, in true proportion, with the front at x = 250 and 750. */
import { rng } from "./pilotb-booth.js";

export const SERIF = "Didot, 'Bodoni 72', 'Playfair Display', Georgia, serif", GEO = "Futura, 'Century Gothic', 'Avenir Next', Arial, sans-serif", HEAVY = "Impact, 'Haettenschweiler', 'Arial Narrow Bold', sans-serif",
  SANS = "'Avenir Next', 'Helvetica Neue', Arial, sans-serif", CAPS = "Copperplate, 'Copperplate Gothic Light', Georgia, serif", SLAB = "Rockwell, 'American Typewriter', Georgia, serif";

// Paints color on one canvas and roughness and metalness on another at the same time.
export class Ink {
  constructor(c, o) { this.c = c; this.o = o; }
  both(fn) { fn(this.c); if (this.o) fn(this.o); return this; }
  surf(rough, metal) { return `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`; }
  fill(path, color, rough, metal = 0) {
    const { c, o } = this;
    c.fillStyle = color; c.beginPath(); path(c); c.fill();
    if (o && rough !== undefined) { o.fillStyle = this.surf(rough, metal); o.beginPath(); path(o); o.fill(); }
    return this;
  }
  rect(x, y, w, h, ...a) { return this.fill((c) => c.rect(x, y, w, h), ...a); }
  circle(x, y, r, ...a) { return this.fill((c) => c.arc(x, y, r, 0, 7), ...a); }
  line(path, color, width, rough, metal = 0) {
    const { c, o } = this;
    c.strokeStyle = color; c.lineWidth = width; c.lineJoin = c.lineCap = "round"; c.beginPath(); path(c); c.stroke();
    if (o && rough !== undefined) { o.strokeStyle = this.surf(rough, metal); o.lineWidth = width; o.beginPath(); path(o); o.stroke(); }
    return this;
  }
  text(s, x, y, size, max, color, { font = SANS, weight = 700, align = "center", track = 0, skew = 0, turn = 0, style = "", outline, out = 0.14, rough, metal = 0 } = {}) {
    const draw = (c, paint, edge) => {
      c.save();
      c.translate(x, y); c.rotate(turn); c.transform(1, 0, skew, 1, 0, 0);
      c.textAlign = align; c.textBaseline = "middle";
      const set = (z) => { c.font = `${style} ${weight} ${z}px ${font}`; if ("letterSpacing" in c) c.letterSpacing = `${track * z}px`; };
      set(size);
      const w = c.measureText(s).width;
      if (max && w > max) set((size * max) / w);
      const shift = align === "center" ? track * size / 2 : 0;
      if (edge) { c.lineJoin = "round"; c.lineWidth = size * out; c.strokeStyle = edge; c.strokeText(s, shift, 0); }
      c.fillStyle = paint; c.fillText(s, shift, 0);
      c.restore();
    };
    draw(this.c, color, outline);
    if (this.o && rough !== undefined) draw(this.o, this.surf(rough, metal));
    return this;
  }
  // Letters along an arc. angle is the middle, in radians from straight up.
  arc(s, x, y, r, size, color, { font = SANS, weight = 700, spread = 0.09, angle = 0, inside = false } = {}) {
    const { c } = this, n = s.length;
    [...s].forEach((ch, i) => {
      const a = angle + (i - (n - 1) / 2) * spread * (inside ? -1 : 1);
      c.save(); c.translate(x + Math.sin(a) * r, y - Math.cos(a) * r); c.rotate(inside ? a + Math.PI : a);
      c.font = `${weight} ${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(ch, 0, 0); c.restore();
    });
    return this;
  }
  barcode(x, y, w, h, rnd, paper = "#f4f2ea") {
    this.rect(x, y, w, h, paper, 0.6, 0);
    for (let i = w * 0.08; i < w * 0.9;) { const b = w * (0.012 + rnd() * 0.03); this.rect(x + i, y + h * 0.08, b, h * 0.7, "#1a1a1a"); i += b + w * (0.014 + rnd() * 0.03); }
    this.text(Array.from({ length: 9 }, () => Math.floor(rnd() * 10)).join(" "), x + w / 2, y + h * 0.89, h * 0.11, w * 0.84, "#1a1a1a", { weight: 500 });
    return this;
  }
  print(lines, x, y, size, width, color, gap = 1.35) { lines.forEach((l, i) => this.text(l, x, y + i * size * gap, size, width, color, { weight: 500, align: "left" })); return this; }
  star(x, y, n, r1, r2, turn, ...a) { return this.fill((c) => { for (let i = 0; i < n * 2; i++) { const k = turn + i * Math.PI / n, r = i % 2 ? r2 : r1; c.lineTo(x + Math.cos(k) * r, y + Math.sin(k) * r); } }, ...a); }
}

// Small invented rows of contents, so the back of a pack reads as a pack.
const facts = (I, x, y, w, color, rows, rnd) => {
  I.line((c) => c.rect(x, y, w, rows.length * 17 + 22), color, 1.6);
  I.text("PER CAN, ROUGHLY", x + w / 2, y + 11, 9.5, w - 8, color);
  rows.forEach(([a, b], i) => { const yy = y + 28 + i * 17; I.line((c) => { c.moveTo(x, yy - 8); c.lineTo(x + w, yy - 8); }, color, 0.8); I.text(a, x + 5, yy, 10, w * 0.62, color, { align: "left", weight: 500 }); I.text(b, x + w - 5, yy, 10, w * 0.4, color, { align: "right", weight: 600 }); });
};

export const CANS = [
  { id: "umberlock", name: "Umberlock", what: "Cold brew coffee", draw(I, h, rnd) {
    const cream = "#efe5d3", brown = "#2a1810", copper = "#c9814b";
    I.rect(0, 0, 1000, h, cream, 0.62, 0.05);
    for (let i = 0; i < 1400; i++) I.circle(rnd() * 1000, rnd() * h, 0.5 + rnd() * 1.1, `rgba(96,66,40,${0.05 + rnd() * 0.12})`);
    // Coffee rising from the base, with a copper edge
    const wave = (off) => (c) => { c.moveTo(0, h); c.lineTo(0, h * 0.7 + off); for (let x = 0; x <= 1000; x += 8) c.lineTo(x, h * 0.7 + off + 16 * Math.sin(x / 1000 * Math.PI * 8) + 7 * Math.sin(x / 1000 * Math.PI * 22 + 1)); c.lineTo(1000, h); };
    I.fill(wave(-7), copper, 0.28, 0.95).fill(wave(0), brown, 0.5, 0.1);
    I.rect(0, h * 0.135, 1000, 4, copper, 0.28, 0.95);
    for (const x of [250, 750]) {
      // Padlock whose keyhole is a coffee bean
      const y = h * 0.315;
      I.line((c) => c.arc(x, y - 22, 34, Math.PI, 0), brown, 13);
      I.fill((c) => c.roundRect(x - 55, y - 24, 110, 92, 20), brown, 0.5, 0.1);
      I.line((c) => c.roundRect(x - 48, y - 17, 96, 78, 15), copper, 2.4, 0.28, 0.95);
      I.fill((c) => c.ellipse(x, y + 22, 18, 27, 0.35, 0, 7), copper, 0.28, 0.95);
      I.line((c) => { c.moveTo(x + 9, y - 2); c.bezierCurveTo(x - 12, y + 12, x + 12, y + 30, x - 9, y + 46); }, brown, 4);
      I.text("UMBERLOCK", x, h * 0.515, 58, 320, brown, { font: SERIF, weight: 700, track: 0.06 });
      I.text("cold brew coffee", x, h * 0.6, 29, 260, "#7a4a2a", { font: SERIF, weight: 400, style: "italic" });
      I.text("STEEPED SLOWLY, UNLOCKED QUICKLY", x, h * 0.795, 13.5, 290, cream, { weight: 600, track: 0.1 });
      I.text("240 ml", x, h * 0.865, 17, 100, copper, { weight: 600, track: 0.06 });
    }
    I.barcode(466, h * 0.27, 84, 96, rnd);
    I.print(["Water, coffee, patience.", "Best kept cold. Best drunk", "before the second meeting.", "Keep away from birds."], 950 - 12, h * 0.25, 11, 120, "#6b5138");
    facts(I, 468, h * 0.46, 82, "#6b5138", [["Energy", "9 kJ"], ["Sugar", "0 g"], ["Regret", "trace"]]);
  } },
  { id: "orbalou", name: "Orbalou", what: "Sparkling blood orange", draw(I, h) {
    I.rect(0, 0, 1000, h, "#f7e3bd", 0.42, 0.25);
    const rings = ["#8c1237", "#c8203f", "#ec4d2f", "#f78a2a", "#fbbd3e", "#f7e3bd"];
    for (const x of [250, 750]) {
      I.c.save(); I.c.beginPath(); I.c.rect(x - 250, 0, 500, h); I.c.clip();
      rings.forEach((color, i) => I.circle(x, h * 0.6, 196 - i * 26, color));
      I.c.restore();
      // Lower half becomes water lines
      I.c.save(); I.c.beginPath(); I.c.rect(x - 250, h * 0.6, 500, h); I.c.clip();
      I.rect(x - 250, h * 0.6, 500, h * 0.5, "#8c1237");
      for (let k = 0; k < 8; k++) { const y = h * 0.625 + k * 22, w = 205 - k * 13 + (k % 2) * 34; I.fill((c) => c.roundRect(x - w, y, w * 2, 12, 6), ["#c8203f", "#ec4d2f", "#f78a2a", "#fbbd3e"][k % 4]); }
      I.c.restore();
      // Half slice as the sun
      I.fill((c) => c.arc(x, h * 0.6, 70, Math.PI, 0), "#fff6e2");
      for (let k = 0; k < 5; k++) { const a = Math.PI + (k + 0.5) / 5 * Math.PI; I.fill((c) => { c.moveTo(x + Math.cos(a) * 9, h * 0.6 + Math.sin(a) * 9 - 2); c.arc(x, h * 0.6, 60, a - 0.27, a + 0.27); }, "#c8203f"); }
      I.text("orbalou", x, h * 0.175, 78, 320, "#8c1237", { font: GEO, weight: 700, track: -0.02 });
      I.text("SPARKLING BLOOD ORANGE", x, h * 0.73, 21, 300, "#fff6e2", { font: GEO, weight: 700, track: 0.06, outline: "#8c1237", out: 0.5 });
      I.text("330 ml", x, h * 0.86, 18, 100, "#fff6e2", { font: GEO, weight: 500, outline: "#8c1237", out: 0.4 });
    }
    const rnd = rng(8);
    I.barcode(462, h * 0.2, 76, 90, rnd);
  } },
  { id: "vrombat", name: "Vrombat", what: "Burrowberry energy drink", draw(I, h, rnd) {
    const lime = "#ffc84a", violet = "#f0347a";
    I.rect(0, 0, 1000, h, "#260f38", 0.3, 0.55);
    for (const x of [0, 500]) {
      const slash = (a, w, color, ...s) => I.fill((c) => { c.moveTo(x + a, h); c.lineTo(x + a + 210, 0); c.lineTo(x + a + 210 + w, 0); c.lineTo(x + a + w, h); }, color, ...s);
      slash(-30, 74, violet, 0.25, 0.8); slash(60, 12, violet, 0.25, 0.8); slash(236, 26, "#46185f", 0.3, 0.6); slash(292, 120, violet, 0.25, 0.8); slash(424, 10, lime, 0.3, 0.4);
    }
    for (const x of [250, 750]) {
      // Wombat head built from flat planes
      const y = h * 0.315, P = (pts, color) => { for (const s of [1, -1]) I.fill((c) => pts.forEach(([a, b]) => c.lineTo(x + a * s, y + b)), color, 0.4, 0.3); };
      P([[0, -52], [38, -50], [46, -66], [62, -70], [76, -60], [78, -42], [84, -14], [74, 6], [0, 0]], lime);
      P([[0, -2], [74, 4], [66, 44], [34, 74], [0, 78]], "#d9861c");
      P([[52, -56], [62, -60], [69, -53], [66, -42], [54, -44]], violet);
      P([[22, -22], [50, -27], [52, -11], [28, -8]], "#260f38");
      P([[0, 8], [30, 14], [24, 40], [0, 46]], "#260f38");
      P([[0, 60], [16, 56], [12, 74], [0, 78]], "#f4f7e4");
      I.text("VROMBAT", x - 4, h * 0.56, 104, 330, "#ffffff", { font: HEAVY, weight: 400, skew: -0.2, track: 0.01, outline: "#260f38", out: 0.22 });
      I.fill((c) => { c.moveTo(x - 150, h * 0.648); c.lineTo(x + 160, h * 0.648); c.lineTo(x + 148, h * 0.712); c.lineTo(x - 162, h * 0.712); }, lime, 0.35, 0.3);
      I.text("BURROWBERRY ENERGY", x, h * 0.681, 25, 290, "#260f38", { font: HEAVY, weight: 400, skew: -0.2, track: 0.05 });
      I.text("DIG IN", x, h * 0.775, 24, 200, lime, { font: HEAVY, weight: 400, skew: -0.2, track: 0.16 });
      I.text("500 ml · 150 mg caffeine", x, h * 0.865, 16, 240, "#e6e2f4", { weight: 600 });
    }
    I.barcode(470, h * 0.22, 72, 92, rnd);
    I.print(["Not a digging licence.", "Do not feed to wombats."], 462, h * 0.45, 10.5, 92, "#cfc6ea");
  } },
  { id: "pemberwick", name: "Pemberwick's", what: "Ginger beer", draw(I, h, rnd) {
    const green = "#123a2c", gold = "#d3a64a", paper = "#f1e4c1", ink = "#2b1d10";
    I.rect(0, 0, 1000, h, green, 0.45, 0.2);
    for (let i = 0; i < 26; i++) I.line((c) => { c.moveTo(i * 40, 0); c.lineTo(i * 40, h); }, "rgba(255,255,255,.035)", 14);
    for (const y of [0.13, 0.145, 0.885, 0.9]) I.rect(0, h * y, 1000, y === 0.13 || y === 0.9 ? 5 : 1.8, gold, 0.28, 0.95);
    for (const x of [250, 750]) {
      const y = h * 0.5, rx = 172, ry = h * 0.335;
      I.fill((c) => c.ellipse(x, y, rx, ry, 0, 0, 7), gold, 0.28, 0.95).fill((c) => c.ellipse(x, y, rx - 5, ry - 5, 0, 0, 7), ink).fill((c) => c.ellipse(x, y, rx - 8, ry - 8, 0, 0, 7), paper, 0.7, 0);
      I.line((c) => c.ellipse(x, y, rx - 16, ry - 16, 0, 0, 7), "#8f3a1c", 1.6);
      for (let k = 0; k < 64; k++) { const a = k / 64 * 6.2832; I.circle(x + Math.cos(a) * (rx - 22.5), y + Math.sin(a) * (ry - 22.5), 1.5, "#8f3a1c"); }
      // Ginger root, engraved
      const gy = h * 0.315, root = (c) => { c.moveTo(x - 66, gy + 10); c.bezierCurveTo(x - 78, gy - 14, x - 46, gy - 26, x - 32, gy - 10); c.bezierCurveTo(x - 36, gy - 40, x - 4, gy - 42, x, gy - 14); c.bezierCurveTo(x + 10, gy - 30, x + 36, gy - 36, x + 38, gy - 10); c.bezierCurveTo(x + 56, gy - 28, x + 82, gy - 12, x + 66, gy + 6); c.bezierCurveTo(x + 52, gy + 24, x + 22, gy + 14, x + 12, gy + 22); c.bezierCurveTo(x - 4, gy + 38, x - 26, gy + 28, x - 24, gy + 14); c.bezierCurveTo(x - 40, gy + 26, x - 58, gy + 24, x - 66, gy + 10); };
      I.fill(root, "#d9ab62").line(root, ink, 2.6);
      I.c.save(); I.c.beginPath(); root(I.c); I.c.clip();
      for (let k = 0; k < 17; k++) { const a = x - 72 + k * 9; I.line((c) => { c.moveTo(a, gy + 34); c.quadraticCurveTo(a + 9, gy + 6, a + 3, gy - 6 + (k % 3) * 5); }, ink, 1.1); }
      I.c.restore();
      // Ribbon
      const ry0 = h * 0.452;
      for (const s of [1, -1]) I.fill((c) => { c.moveTo(x + s * 128, ry0 + 14); c.lineTo(x + s * 196, ry0 + 14); c.lineTo(x + s * 178, ry0 + 38); c.lineTo(x + s * 196, ry0 + 62); c.lineTo(x + s * 128, ry0 + 62); }, "#5f2410", 0.6, 0);
      I.fill((c) => { c.moveTo(x - 166, ry0); c.quadraticCurveTo(x, ry0 - 18, x + 166, ry0); c.lineTo(x + 166, ry0 + 50); c.quadraticCurveTo(x, ry0 + 32, x - 166, ry0 + 50); }, "#8f3a1c", 0.6, 0);
      I.line((c) => { c.moveTo(x - 160, ry0 + 5); c.quadraticCurveTo(x, ry0 - 12, x + 160, ry0 + 5); c.moveTo(x - 160, ry0 + 45); c.quadraticCurveTo(x, ry0 + 28, x + 160, ry0 + 45); }, gold, 1.5);
      I.text("PEMBERWICK'S", x, ry0 + 19, 43, 296, "#fbefcf", { font: CAPS, weight: 700, track: 0.02 });
      I.text("GINGER BEER", x, h * 0.625, 43, 250, ink, { font: SERIF, weight: 700, track: 0.03 });
      I.text("fiery since last Tuesday", x, h * 0.69, 18, 220, "#8f3a1c", { font: SERIF, weight: 400, style: "italic" });
      I.text("275 ML", x, h * 0.752, 14, 100, ink, { font: CAPS, weight: 700, track: 0.1 });
    }
    I.barcode(464, h * 0.3, 72, 88, rnd, paper);
    I.print(["Shake gently, or not.", "The cloud is ginger."], 462, h * 0.52, 10.5, 90, "#e6d6a6");
  } },
  { id: "osterplom", name: "Osterplom", what: "Plum and elderflower", draw(I, h, rnd) {
    I.rect(0, 0, 1000, h, "#f4f3ef", 0.5, 0.05);
    for (const x of [250, 750]) {
      const y = h * 0.42, r = 118;
      I.circle(x, y, r, "#4a1d52");
      I.c.save(); I.c.beginPath(); I.c.arc(x, y, r, 0, 7); I.c.clip();
      I.circle(x + 46, y - 26, 118, "#71307a").circle(x + 78, y - 46, 92, "#9a4f9b");
      I.line((c) => { c.moveTo(x - 20, y - r); c.bezierCurveTo(x - 72, y - 50, x - 70, y + 50, x - 22, y + r); }, "#361039", 4);
      I.c.restore();
      I.line((c) => { c.moveTo(x - 16, y - r + 4); c.quadraticCurveTo(x - 12, y - r - 22, x + 4, y - r - 34); }, "#3d4a2c", 6);
      I.fill((c) => { c.moveTo(x, y - r - 12); c.bezierCurveTo(x + 20, y - r - 48, x + 70, y - r - 42, x + 88, y - r - 20); c.bezierCurveTo(x + 58, y - r - 4, x + 24, y - r + 2, x, y - r - 12); }, "#7e9a4e");
      for (const [a, b, s] of [[-128, 66, 1], [118, 78, 0.8], [-110, -84, 0.7], [134, 10, 0.6]]) for (let k = 0; k < 5; k++) I.circle(x + a + Math.cos(k * 1.2566) * 9 * s, y + b + Math.sin(k * 1.2566) * 9 * s, 6.4 * s, "#ead9a0").circle(x + a, y + b, 4 * s, "#c7a13c");
      I.text("OSTERPLOM", x, h * 0.715, 44, 290, "#4a1d52", { font: GEO, weight: 500, track: 0.16 });
      I.text("plum and elderflower", x, h * 0.785, 23, 250, "#7a5a7d", { font: SANS, weight: 500 });
      I.text("330 ml", x, h * 0.86, 15, 100, "#4a1d52", { weight: 600 });
    }
    I.rect(0, h * 0.925, 1000, h * 0.08, "#4a1d52", 0.4, 0.2);
    I.barcode(464, h * 0.28, 72, 88, rnd);
    facts(I, 462, h * 0.5, 78, "#4a1d52", [["Energy", "71 kJ"], ["Sugar", "4 g"], ["Plum", "some"]]);
  } },
];
// Scuffs, so a label isn't factory fresh.
export function scuff(I, w, h, rnd, n = 40) {
  for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, l = 4 + rnd() * 26, a = rnd() * 3; I.line((c) => { c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }, `rgba(235,235,230,${0.08 + rnd() * 0.22})`, 0.6 + rnd() * 1.2, 0.5, 0.4); }
}
