// The shared damage sheet: one texture of damage that any object can use, so a damaged copy of an object needs no
// texture of its own. Sixteen patches, each 256 px of a 1024 px sheet, drawn here in code.
//
//   import { PATCHES, material, patch, uvOf } from "/experiments/tiers/damage/sheet.js";
//
// material("blend")  soft marks that lie over a surface: scorch, cracks, scratches, dent shading, shattered glass
// material("cut")    hard-edged patches: torn edges, holes, and the solid surfaces for new faces
// patch(name, w, h)  a flat two-triangle piece showing one patch, w by h metres, facing +Z, centred. Set it 1 mm off
//                    the surface it lies on.
// uvOf(name)         { u0, v0, u1, v1 } for your own triangles. v1 is the top of the patch.
//
// Every call returns the same texture and the same two materials, so every damaged object in a scene shares them.
import * as THREE from "three";

const SIZE = 1024, CELL = 256, GUTTER = 8;
// name: [column, row, which material, what it is]
export const PATCHES = {
  scorch:       [0, 0, "blend", "soot and burn, black in the middle, brown at the rim"],
  cracks:       [1, 0, "blend", "cracks spreading from a chip: enamel, hard plastic, paint"],
  scratch:      [2, 0, "blend", "a deep gouge with finer scratches beside it, running left to right"],
  dent:         [3, 0, "blend", "the shading of a dent: dark above, light below, to lay over a caved-in face"],
  "torn metal": [0, 1, "cut", "a jagged torn edge of sheet metal, teeth up, solid below, repeats left to right"],
  "torn card":  [1, 1, "cut", "a torn edge of card or paper, fibres up, solid below, repeats left to right"],
  "snapped":    [2, 1, "cut", "the pale edge of snapped plastic, break up, solid below, repeats left to right"],
  hole:         [3, 1, "cut", "a ragged hole with a rusty rim and a dark inside, to fake a hole without cutting one"],
  "bare metal": [0, 2, "cut", "bare steel with rust, for the inside of metal things and new metal faces"],
  charred:      [1, 2, "cut", "burnt black and cracked, for new faces after fire"],
  "raw card":   [2, 2, "cut", "plain grey-white card with a water stain, for the inside of cartons and boxes"],
  hollow:       [3, 2, "cut", "a dark inside, darker toward the bottom of the patch, for looking into a thing"],
  stuffing:     [0, 3, "cut", "a tuft of white stuffing or foam"],
  shatter:      [1, 3, "blend", "shattered glass or screen: pale lines from one point"],
  innards:      [2, 3, "cut", "wires, a coil and a bit of circuit board on dark, for inside machines"],
  "bare plastic": [3, 3, "cut", "the pale matte face of broken plastic, for new plastic faces"],
};

function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

let made = null;
export function canvas() {
  if (made) return made;
  const cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
  const c = cv.getContext("2d"), W = CELL - 2 * GUTTER;
  const draw = {
    scorch(R) {
      const blob = (x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, "0)")); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
      for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = R() * W * 0.24; blob(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, W * (0.12 + R() * 0.14), "rgba(92,52,20,0.34)"); }
      for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = R() * W * 0.17; blob(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, W * (0.07 + R() * 0.12), "rgba(14,11,9,0.62)"); }
      for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = W * (0.2 + R() * 0.2); blob(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, 2 + R() * 5, "rgba(14,11,9,0.7)"); }
    },
    cracks(R) {
      let P = R;
      const line = (x, y, a, len, w, depth) => {
        c.beginPath(); c.moveTo(x, y);
        for (let s = 0; s < len; s += 9) { a += (P() - 0.5) * 0.7; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); if (depth && P() < 0.14) { c.stroke(); line(x, y, a + (R() < 0.5 ? 0.8 : -0.8), len * 0.4, w * 0.6, depth - 1); c.beginPath(); c.moveTo(x, y); } }
        c.lineWidth = w; c.stroke();
      };
      for (const [col, off, k] of [["rgba(255,255,255,0.3)", 1.5, 1], ["rgba(18,16,14,0.92)", 0, 1]]) {
        const Q = (P = rng(77)); c.strokeStyle = col; c.save(); c.translate(off, off);
        for (let i = 0; i < 8; i++) line(W / 2, W / 2, (i / 8) * 6.28 + Q() * 0.5, W * (0.26 + Q() * 0.18), 3.2 * k, 2);
        c.restore();
      }
      c.fillStyle = "rgba(40,38,36,0.95)"; c.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28, r = 9 + R() * 9; c.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } c.fill();
    },
    scratch(R) {
      const gouge = (y, w, bright, dark) => { for (const [col, lw, dy] of [[dark, w + 3, 1.5], [bright, w, 0]]) { const Q = rng(Math.round(y * 13)); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.beginPath(); let yy = y; c.moveTo(14, yy + dy); for (let x = 14; x < W - 14; x += 12) { yy += (Q() - 0.5) * 3; c.lineTo(x, yy + dy); } c.stroke(); } };
      gouge(W * 0.5, 7, "rgba(206,204,196,0.95)", "rgba(20,18,16,0.7)");
      for (let i = 0; i < 9; i++) gouge(W * (0.2 + R() * 0.6), 1 + R() * 1.6, "rgba(215,213,205,0.7)", "rgba(20,18,16,0.3)");
    },
    dent() {
      c.save(); c.beginPath(); c.ellipse(W / 2, W / 2, W * 0.42, W * 0.36, 0, 0, 6.29); c.clip();
      const g = c.createLinearGradient(0, W * 0.14, 0, W * 0.86);
      g.addColorStop(0, "rgba(0,0,0,0.6)"); g.addColorStop(0.42, "rgba(0,0,0,0.18)"); g.addColorStop(0.62, "rgba(255,255,255,0.05)"); g.addColorStop(1, "rgba(255,255,255,0.42)");
      c.fillStyle = g; c.fillRect(0, 0, W, W); c.restore();
      c.globalCompositeOperation = "destination-in";
      const m = c.createRadialGradient(W / 2, W / 2, W * 0.2, W / 2, W / 2, W * 0.43); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = m; c.fillRect(0, 0, W, W);
      c.globalCompositeOperation = "source-over";
    },
    // The three torn edges: solid below a ragged line, so the patch repeats left to right. The left and right ends match.
    edge(R, base, lip, shade, tooth, fine) {
      const top = [], n = 48; for (let i = 0; i <= n; i++) top.push(W * 0.3 + (R() - 0.5) * tooth + (i % 5 === 0 ? -R() * tooth * 1.4 : 0)); top[n] = top[0];
      const path = (dy) => { c.beginPath(); c.moveTo(0, W); for (let i = 0; i <= n; i++) c.lineTo((i / n) * W, top[i] + dy); c.lineTo(W, W); c.closePath(); };
      path(0); c.fillStyle = base; c.fill(); c.save(); c.clip();
      const g = c.createLinearGradient(0, W * 0.2, 0, W * 0.62); g.addColorStop(0, lip); g.addColorStop(1, lip.replace(/[\d.]+\)$/, "0)")); c.fillStyle = g; c.fillRect(0, 0, W, W);
      for (let i = 0; i < fine; i++) { c.fillStyle = shade; const x = R() * W, y = W * 0.3 + R() * W * 0.7; c.fillRect(x, y, 1 + R() * 3, 2 + R() * 14); }
      c.restore();
    },
    "torn metal"(R) { draw.edge(R, "rgb(122,124,122)", "rgba(138,70,26,0.95)", "rgba(96,52,24,0.5)", 30, 160); },
    "torn card"(R) { draw.edge(R, "rgb(214,207,190)", "rgba(244,241,232,0.95)", "rgba(150,140,120,0.35)", 12, 300); },
    snapped(R) { draw.edge(R, "rgb(176,176,170)", "rgba(232,232,226,0.95)", "rgba(120,120,116,0.3)", 22, 40); },
    hole(R) {
      const ring = (r0, jag, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.28, r = r0 + (R() - 0.5) * jag; c.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r * 0.86); } c.fill(); };
      ring(W * 0.4, W * 0.1, "rgb(120,62,24)"); ring(W * 0.35, W * 0.09, "rgb(70,38,18)"); ring(W * 0.3, W * 0.08, "rgb(14,12,11)");
      const g = c.createRadialGradient(W / 2, W * 0.62, 0, W / 2, W * 0.62, W * 0.2); g.addColorStop(0, "rgba(52,46,40,0.9)"); g.addColorStop(1, "rgba(14,12,11,0)"); c.fillStyle = g; c.fillRect(W * 0.3, W * 0.42, W * 0.4, W * 0.4);
    },
    "bare metal"(R) {
      c.fillStyle = "rgb(128,130,128)"; c.fillRect(0, 0, W, W);
      for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(${R() < 0.5 ? "255,255,255" : "0,0,0"},0.05)`; c.fillRect(R() * W, R() * W, 30 + R() * 80, 1); }
      for (let i = 0; i < 46; i++) { const x = R() * W, y = R() * W, r = 6 + R() * 30, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(120,58,20,0.9)"); g.addColorStop(0.6, "rgba(150,82,30,0.55)"); g.addColorStop(1, "rgba(150,82,30,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
    },
    charred(R) {
      c.fillStyle = "rgb(20,18,17)"; c.fillRect(0, 0, W, W); c.strokeStyle = "rgba(96,92,88,0.75)"; c.lineWidth = 1.6;
      const pts = []; for (let i = 0; i < 60; i++) pts.push([R() * W, R() * W]);
      for (const [x, y] of pts) { const near = pts.map(([a, b]) => [Math.hypot(a - x, b - y), a, b]).sort((p, q) => p[0] - q[0]).slice(1, 3); for (const [, a, b] of near) { c.beginPath(); c.moveTo(x, y); c.lineTo((x + a) / 2 + (R() - 0.5) * 8, (y + b) / 2 + (R() - 0.5) * 8); c.lineTo(a, b); c.stroke(); } }
      for (let i = 0; i < 30; i++) { c.fillStyle = "rgba(120,116,110,0.25)"; c.beginPath(); c.arc(R() * W, R() * W, 2 + R() * 7, 0, 6.29); c.fill(); }
    },
    "raw card"(R) {
      c.fillStyle = "rgb(196,190,176)"; c.fillRect(0, 0, W, W);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() < 0.5 ? "255,250,235" : "90,80,60"},0.08)`; c.fillRect(R() * W, R() * W, 1, 4 + R() * 16); }
      const g = c.createRadialGradient(W * 0.6, W * 0.7, W * 0.1, W * 0.6, W * 0.7, W * 0.4); g.addColorStop(0, "rgba(120,100,60,0.3)"); g.addColorStop(0.85, "rgba(110,90,50,0.38)"); g.addColorStop(1, "rgba(120,100,60,0)"); c.fillStyle = g; c.fillRect(0, 0, W, W);
    },
    hollow(R) {
      const g = c.createLinearGradient(0, 0, 0, W); g.addColorStop(0, "rgb(64,58,52)"); g.addColorStop(0.5, "rgb(30,27,24)"); g.addColorStop(1, "rgb(8,7,6)"); c.fillStyle = g; c.fillRect(0, 0, W, W);
      for (let i = 0; i < 200; i++) { c.fillStyle = "rgba(0,0,0,0.12)"; c.fillRect(R() * W, R() * W, 2 + R() * 10, 2 + R() * 10); }
    },
    stuffing(R) {
      for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = R() * W * 0.26, x = W / 2 + Math.cos(a) * d, y = W / 2 + Math.sin(a) * d, r = 12 + R() * 24; c.fillStyle = i % 3 ? "rgb(236,232,222)" : "rgb(206,200,188)"; c.beginPath(); c.arc(x, y, r, 0, 6.29); c.fill(); }
      for (let i = 0; i < 40; i++) { const a = R() * 6.28, d = R() * W * 0.22; c.fillStyle = "rgb(248,246,240)"; c.beginPath(); c.arc(W / 2 + Math.cos(a) * d, W / 2 + Math.sin(a) * d, 8 + R() * 14, 0, 6.29); c.fill(); }
    },
    shatter(R) {
      const x0 = W * 0.42, y0 = W * 0.46, rays = [];
      c.strokeStyle = "rgba(232,240,244,0.85)"; c.lineWidth = 1.8;
      for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28 + R() * 0.3; rays.push(a); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * W * 0.6, y0 + Math.sin(a) * W * 0.6); c.stroke(); }
      for (const r of [0.1, 0.19, 0.3, 0.42]) { c.beginPath(); rays.forEach((a, i) => { const k = W * r * (0.85 + R() * 0.3); c[i ? "lineTo" : "moveTo"](x0 + Math.cos(a) * k, y0 + Math.sin(a) * k); }); c.closePath(); c.stroke(); }
      c.fillStyle = "rgba(240,246,250,0.5)"; c.beginPath(); c.arc(x0, y0, 9, 0, 6.29); c.fill();
      c.globalCompositeOperation = "destination-in"; const m = c.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.5); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = m; c.fillRect(0, 0, W, W); c.globalCompositeOperation = "source-over";
    },
    innards(R) {
      c.fillStyle = "rgb(26,24,22)"; c.fillRect(0, 0, W, W);
      c.fillStyle = "rgb(34,86,52)"; c.fillRect(W * 0.08, W * 0.55, W * 0.5, W * 0.36);
      for (let i = 0; i < 26; i++) { c.fillStyle = i % 4 ? "rgb(190,180,150)" : "rgb(20,20,20)"; c.fillRect(W * 0.1 + R() * W * 0.44, W * 0.58 + R() * W * 0.3, 4 + R() * 12, 3 + R() * 6); }
      c.lineWidth = 5; c.lineCap = "round";
      ["rgb(190,40,34)", "rgb(230,190,40)", "rgb(40,80,170)", "rgb(230,230,224)", "rgb(30,30,30)"].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.moveTo(W * 0.05, W * (0.1 + i * 0.07)); c.bezierCurveTo(W * 0.4, W * (0.02 + R() * 0.3), W * 0.5, W * (0.3 + R() * 0.3), W * 0.95, W * (0.2 + i * 0.09)); c.stroke(); });
      c.strokeStyle = "rgb(176,104,52)"; c.lineWidth = 3; for (let i = 0; i < 12; i++) { c.beginPath(); c.ellipse(W * 0.66 + i * 5, W * 0.72, 7, W * 0.13, 0, 0, 6.29); c.stroke(); }
    },
    "bare plastic"(R) {
      c.fillStyle = "rgb(198,198,192)"; c.fillRect(0, 0, W, W); c.strokeStyle = "rgba(120,120,116,0.3)"; c.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(W * 0.2, W * 1.1, W * (0.2 + i * 0.07) + R() * 6, -1.7, 0); c.stroke(); }
      for (let i = 0; i < 300; i++) { c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(R() * W, R() * W, 2, 2); }
    },
  };
  for (const [name, [col, row]] of Object.entries(PATCHES)) {
    c.save(); c.translate(col * CELL + GUTTER, row * CELL + GUTTER); c.beginPath(); c.rect(0, 0, W, W); c.clip();
    draw[name](rng(1 + col + row * 4)); c.restore();
  }
  return (made = cv);
}

let tex = null; const mats = {};
export function texture() {
  if (!tex) { tex = new THREE.CanvasTexture(canvas()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.name = "damage sheet"; }
  return tex;
}
export function material(kind = "cut") {
  if (kind !== "cut" && kind !== "blend") throw new Error(`no damage material called "${kind}": use "cut" or "blend"`);
  mats[kind] ||= kind === "cut"
    ? new THREE.MeshStandardMaterial({ name: "damage, cut", map: texture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 })
    : new THREE.MeshStandardMaterial({ name: "damage, blend", map: texture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
  return mats[kind];
}
export function uvOf(name) {
  const p = PATCHES[name]; if (!p) throw new Error(`no damage patch called "${name}"`);
  const g = GUTTER / SIZE, k = CELL / SIZE;
  return { u0: p[0] * k + g, u1: (p[0] + 1) * k - g, v0: 1 - (p[1] + 1) * k + g, v1: 1 - p[1] * k - g, material: p[2] };
}
// repeat: how many times a torn edge repeats along the piece's width. It only makes sense for the three torn edges.
export function patch(name, w = 0.05, h = w, repeat = 1) {
  const { u0, u1, v0, v1 } = uvOf(name), n = Math.max(1, Math.round(repeat)), pos = [], uv = [], idx = [];
  for (let i = 0; i < n; i++) { const x0 = -w / 2 + (w * i) / n, x1 = -w / 2 + (w * (i + 1)) / n, b = i * 4;
    pos.push(x0, -h / 2, 0, x1, -h / 2, 0, x1, h / 2, 0, x0, h / 2, 0); uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material(PATCHES[name][2])); m.name = `damage: ${name}`;
  return m;
}
