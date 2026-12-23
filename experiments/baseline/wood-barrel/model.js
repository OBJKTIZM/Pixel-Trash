import * as THREE from "three";

// Wood barrel, baseline. The staves are one continuous shell with the gaps painted; each hoop is one band; the head is one
// disc with the missing plank painted dark. The painting is the detailed model's own, plus what left the mesh.
const H = 0.9, RM = 0.30, RE = 0.246, N = 20, WALL = 0.02;
const rOut = (y) => { const u = (2 * y) / H - 1; return RE + (RM - RE) * (1 - u * u); };

function prng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// atlas layout (1024): staves rows 0-600, hoop strip 610-690, head 12-342 x 696-1020, inside 352-682 x 696-1020
const SH = 600, HOOP_Y0 = 610, HOOP_H = 80, HEAD = { x: 12, y: 696, s: 330 }, INS = { x: 352, y: 696, s: 330 };
const pyOfY = (y) => (1 - y / H) * SH;

function makeTexture() {
  const S = 1024;
  const cv = document.createElement("canvas"); cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const R = prng(7);
  const rr = (a, b) => a + (b - a) * R();
  const hoopYs = [0.845, 0.735, 0.055, 0.165];

  g.fillStyle = "#6f685d"; g.fillRect(0, 0, S, S);
  const cw = S / N;
  // staves
  for (let i = 0; i < N; i++) {
    const l = 30 + R() * 26, sat = rr(3, 16), hue = rr(22, 44);
    g.fillStyle = `hsl(${hue},${sat}%,${l}%)`; g.fillRect(i * cw, 0, cw + 1, SH);
    // sun-bleached upper part, darker lower
    const gr = g.createLinearGradient(0, 0, 0, SH);
    gr.addColorStop(0, "rgba(200,196,184,0.25)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(25,20,14,0.38)");
    g.fillStyle = gr; g.fillRect(i * cw, 0, cw + 1, SH);
    // grain lines
    for (let k = 0; k < 85; k++) {
      let x = i * cw + rr(2, cw - 2), y = 0; const dark = R() < 0.6;
      g.strokeStyle = dark ? `rgba(30,24,17,${rr(0.15, 0.5)})` : `rgba(215,208,194,${rr(0.06, 0.2)})`;
      g.lineWidth = rr(0.6, 1.8); g.beginPath(); g.moveTo(x, y);
      const len = rr(80, 420); const y1 = rr(0, SH - len);
      y = y1; g.moveTo(x, y);
      for (let t = 0; t < len; t += 20) { x += rr(-0.9, 0.9); y += 20; g.lineTo(Math.min(Math.max(x, i * cw + 1), i * cw + cw - 1), y); }
      g.stroke();
    }
    // knots
    if (R() < 0.35) {
      const kx = i * cw + rr(12, cw - 12), ky = rr(60, SH - 60);
      for (let q = 4; q > 0; q--) { g.strokeStyle = `rgba(30,24,18,${0.18 + 0.1 * q})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, q * 2.6, q * 5, 0, 0, 7); g.stroke(); }
    }
    // dark edge lines (shrunk gaps)
    for (let y = 0; y < SH; y += 12) { const hh = rr(10, 40); g.fillStyle = `rgba(${R() < 0.25 ? "150,142,124" : "170,160,140"},${rr(0.1, 0.3)})`; g.fillRect(i * cw + 2, y, 3, hh); g.fillRect(i * cw + cw - 5, y, 3, hh); }
    g.fillStyle = "rgba(12,9,6,0.9)"; g.fillRect(i * cw, 0, 2, SH); g.fillRect(i * cw + cw - 2, 0, 2, SH);
  }
  // broad blotches of fade and dirt
  for (let k = 0; k < 70; k++) {
    const x = rr(0, S), y = rr(0, SH), rad = rr(30, 110), low = y / SH;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = R() < 0.5 + low * 0.3 ? "30,24,16" : "205,200,186";
    gr.addColorStop(0, `rgba(${c},${rr(0.08, 0.2)})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // end grain, dark, with cracks
  for (const [y0, y1, dir] of [[0, 26, 1], [SH - 22, SH, -1]]) {
    const gr = g.createLinearGradient(0, dir > 0 ? y0 : y1, 0, dir > 0 ? y1 : y0);
    gr.addColorStop(0, "rgba(28,22,16,0.92)"); gr.addColorStop(1, "rgba(28,22,16,0)");
    g.fillStyle = gr; g.fillRect(0, y0 - 2, S, y1 - y0 + 4);
  }
  // iron stains round each hoop, and run-down streaks
  for (const hy of hoopYs) {
    const py = pyOfY(hy);
    for (let k = 0; k < 90; k++) {
      const x = rr(0, S), len = rr(15, 110);
      const gr = g.createLinearGradient(0, py + 10, 0, py + 10 + len);
      gr.addColorStop(0, `rgba(${R() < 0.6 ? "20,15,10" : "85,48,24"},${rr(0.25, 0.55)})`); gr.addColorStop(1, "rgba(30,20,10,0)");
      g.fillStyle = gr; g.fillRect(x, py + 10, rr(1, 3.5), len);
    }
    const gr = g.createLinearGradient(0, py - 28, 0, py + 28);
    gr.addColorStop(0, "rgba(20,15,10,0)"); gr.addColorStop(0.5, "rgba(20,14,9,0.55)"); gr.addColorStop(1, "rgba(20,15,10,0)");
    g.fillStyle = gr; g.fillRect(0, py - 28, S, 56);
  }
  // grime in lower third
  { const gr = g.createLinearGradient(0, SH * 0.62, 0, SH);
    gr.addColorStop(0, "rgba(40,33,22,0)"); gr.addColorStop(1, "rgba(35,30,20,0.5)"); g.fillStyle = gr; g.fillRect(0, SH * 0.62, S, SH * 0.38); }
  // splits along the grain
  for (let k = 0; k < 34; k++) {
    let x = rr(0, S), y = R() < 0.5 ? rr(0, 30) : rr(SH - 150, SH - 20); const len = rr(40, 150);
    g.strokeStyle = "rgba(10,8,5,0.8)"; g.lineWidth = rr(0.8, 2); g.beginPath(); g.moveTo(x, y);
    for (let t = 0; t < len; t += 8) { x += rr(-1, 1); y += 8; g.lineTo(x, y); }
    g.stroke();
  }
  // faded burnt brand on the front staves
  { const bx = cw, by = 285; g.save(); g.globalAlpha = 0.55; g.strokeStyle = "#2a1c12"; g.lineWidth = 5;
    g.beginPath(); g.arc(bx, by, 34, 0, 7); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(bx - 20, by + 18); g.lineTo(bx, by - 22); g.lineTo(bx + 20, by + 18); g.moveTo(bx - 12, by + 4); g.lineTo(bx + 12, by + 4); g.stroke(); g.restore();
    for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${R() < 0.5 ? "130,124,112" : "90,84,74"},${rr(0.3, 0.7)})`; g.fillRect(bx + rr(-42, 42), by + rr(-42, 42), rr(1, 4), rr(1, 4)); } }
  // extra: dirt and mould in the gaps, damp foot, mould, splash, long rust runs, end grain of broken staves
  for (let i = 0; i < N; i++) for (const ex of [i * cw, i * cw + cw]) for (let k = 0; k < 9; k++) { const y = rr(0, SH), len = rr(10, 90); g.fillStyle = R() < 0.35 ? `rgba(34,44,22,${rr(0.4, 0.8)})` : `rgba(48,38,26,${rr(0.4, 0.8)})`; g.fillRect(ex - rr(1, 2), y, rr(1.5, 3), len); }
  { const gr = g.createLinearGradient(0, SH * 0.55, 0, SH); gr.addColorStop(0, "rgba(30,26,18,0)"); gr.addColorStop(1, "rgba(22,20,14,0.6)"); g.fillStyle = gr; g.fillRect(0, SH * 0.55, S, SH * 0.45); }
  for (let k = 0; k < 40; k++) { const x = rr(0, S), y = rr(SH * 0.6, SH), r = rr(10, 45); const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = R() < 0.5 ? "30,42,22" : "18,16,10"; gr.addColorStop(0, `rgba(${c},${rr(0.3, 0.6)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let k = 0; k < 1500; k++) { g.fillStyle = `rgba(${R() < 0.6 ? "70,56,38" : "40,32,22"},${rr(0.3, 0.7)})`; g.fillRect(rr(0, S), SH - Math.pow(R(), 2) * 190, rr(1, 4), rr(1, 5)); }
  for (let k = 0; k < 70; k++) { const hy = [0.845, 0.735, 0.055, 0.165][k % 4], x = rr(0, S), py = pyOfY(hy) + 12, len = rr(40, 230); const gr = g.createLinearGradient(0, py, 0, py + len); gr.addColorStop(0, `rgba(${R() < 0.5 ? "110,58,26" : "70,36,16"},${rr(0.4, 0.75)})`); gr.addColorStop(1, "rgba(90,50,24,0)"); g.fillStyle = gr; g.fillRect(x, py, rr(1.5, 5), Math.min(len, SH - py)); }
  for (const i of [2, 11, 17, 18, 19]) { const cx = i * cw + cw / 2; g.fillStyle = "rgba(150,128,92,0.9)"; g.fillRect(i * cw + 3, 0, cw - 6, 7); for (let q = 1; q < 4; q++) { g.strokeStyle = `rgba(60,42,24,${0.3 + q * 0.1})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, 18, q * 6, q * 2.6, 0, Math.PI, 0); g.stroke(); } for (let k = 0; k < 10; k++) { g.strokeStyle = "rgba(30,20,12,0.6)"; g.beginPath(); g.moveTo(cx, 2); g.lineTo(cx + rr(-20, 20), rr(10, 28)); g.stroke(); } g.fillStyle = "rgba(20,14,8,0.4)"; g.fillRect(i * cw, 7, cw, 14); }
  // fine grain specks
  for (let k = 0; k < 14000; k++) {
    const x = rr(0, S), y = rr(0, SH), l = R() < 0.5;
    g.fillStyle = l ? `rgba(200,194,180,${rr(0.04, 0.16)})` : `rgba(20,16,10,${rr(0.12, 0.4)})`;
    g.fillRect(x, y, rr(1, 3.5), rr(1, 4));
  }
  // scratches
  for (let k = 0; k < 140; k++) {
    const x = rr(0, S), y = Math.pow(R(), 0.6) * SH, a = rr(-0.5, 0.5) + Math.PI / 2, len = rr(8, 36);
    g.strokeStyle = R() < 0.6 ? `rgba(225,220,205,${rr(0.15, 0.4)})` : `rgba(15,12,8,${rr(0.2, 0.5)})`; g.lineWidth = rr(0.7, 1.4);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }

  // hoop strip: rust over black scale
  g.fillStyle = "#3a2518"; g.fillRect(0, HOOP_Y0, S, HOOP_H);
  for (let k = 0; k < 120; k++) {
    const x = rr(0, S), y = HOOP_Y0 + rr(0, HOOP_H), rad = rr(10, 60);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const c = R() < 0.4 ? "14,10,8" : R() < 0.7 ? "92,52,26" : "125,72,34";
    gr.addColorStop(0, `rgba(${c},${rr(0.25, 0.6)})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 6000; k++) {
    g.fillStyle = R() < 0.15 ? `rgba(190,100,40,${rr(0.2, 0.6)})` : R() < 0.5 ? `rgba(10,8,6,${rr(0.2, 0.6)})` : `rgba(120,78,46,${rr(0.15, 0.45)})`;
    g.fillRect(rr(0, S), HOOP_Y0 + rr(0, HOOP_H), rr(1, 3), rr(1, 3));
  }
  g.fillStyle = "rgba(95,92,88,0.35)"; // bare steel worn on the edges
  for (let k = 0; k < 160; k++) { g.fillStyle = R() < 0.5 ? "rgba(130,126,120,0.5)" : "rgba(70,68,66,0.5)"; g.fillRect(rr(0, S), HOOP_Y0 + (R() < 0.5 ? rr(0, 7) : rr(HOOP_H - 7, HOOP_H)), rr(6, 40), rr(1, 3)); }
  for (let k = 0; k < 45; k++) { g.fillStyle = `rgba(8,7,6,${rr(0.6, 0.9)})`; g.beginPath(); g.ellipse(rr(0, S), HOOP_Y0 + rr(10, HOOP_H - 10), rr(3, 12), rr(2, 6), 0, 0, 7); g.fill(); }
  for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(205,105,40,${rr(0.3, 0.8)})`; g.fillRect(rr(0, S), HOOP_Y0 + rr(0, HOOP_H), rr(1, 3), rr(1, 3)); }

  // head: grey planks, four across
  const plank = (ox, oy, s, grime) => {
    for (let p = 0; p < 4; p++) {
      const x0 = ox + (p * s) / 4, w = s / 4;
      g.fillStyle = `hsl(${rr(30, 40)},${rr(4, 10)}%,${rr(44, 54)}%)`; g.fillRect(x0, oy, w + 1, s);
      for (let k = 0; k < 40; k++) {
        let x = x0 + rr(2, w - 2), y = rr(0, s * 0.6); g.strokeStyle = R() < 0.6 ? `rgba(35,30,22,${rr(0.1, 0.35)})` : `rgba(210,204,190,${rr(0.1, 0.2)})`;
        g.lineWidth = rr(0.6, 1.6); g.beginPath(); g.moveTo(x, y); for (let t = 0; t < s * 0.4; t += 16) { x += rr(-0.8, 0.8); y += 16; g.lineTo(x, y); } g.stroke();
      }
      g.fillStyle = "rgba(12,9,6,0.85)"; g.fillRect(x0, oy, 2.5, s); g.fillRect(x0 + w - 2.5, oy, 2.5, s);
    }
    for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(${R() < 0.5 ? "28,22,14" : "190,184,170"},${rr(0.08, 0.2)})`; const x = ox + rr(0, s), y = oy + rr(0, s), r = rr(20, 60); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, g.fillStyle); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    // rim shadow and grime near the wall, with dead leaf litter stains
    const cx = ox + s / 2, cy = oy + s / 2; const gr = g.createRadialGradient(cx, cy, s * 0.36, cx, cy, s * 0.72);
    gr.addColorStop(0, "rgba(25,20,12,0)"); gr.addColorStop(1, `rgba(20,16,10,${grime})`); g.fillStyle = gr; g.fillRect(ox, oy, s, s);
    for (let k = 0; k < 2500; k++) { g.fillStyle = R() < 0.5 ? `rgba(215,208,194,${rr(0.08, 0.25)})` : `rgba(18,14,9,${rr(0.1, 0.35)})`; g.fillRect(ox + rr(0, s), oy + rr(0, s), rr(1, 3.5), rr(1, 3.5)); }
    for (let k = 0; k < 12; k++) { let x = ox + rr(0, s), y = oy + rr(0, s); g.strokeStyle = "rgba(10,8,5,0.7)"; g.lineWidth = rr(0.8, 1.6); g.beginPath(); g.moveTo(x, y); for (let t = 0; t < rr(30, 90); t += 8) { x += rr(-1, 1); y += 8; g.lineTo(x, y); } g.stroke(); }
  };
  plank(HEAD.x, HEAD.y, HEAD.s, 0.9);
  for (let k = 0; k < 90; k++) { const x = HEAD.x + rr(0, HEAD.s), y = HEAD.y + rr(0, HEAD.s), r = rr(8, 40); const gr = g.createRadialGradient(x, y, 0, x, y, r); const c = R() < 0.45 ? "28,40,20" : R() < 0.5 ? "16,13,9" : "52,42,28"; gr.addColorStop(0, `rgba(${c},${rr(0.35, 0.7)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  // inside: dark, sooty, damp
  g.fillStyle = "#1d1812"; g.fillRect(INS.x, INS.y, INS.s, INS.s);
  for (let k = 0; k < 60; k++) { const x = INS.x + rr(0, INS.s); g.strokeStyle = `rgba(${R() < 0.5 ? "60,52,40" : "6,5,3"},${rr(0.15, 0.4)})`; g.lineWidth = rr(1, 3); g.beginPath(); g.moveTo(x, INS.y); g.lineTo(x + rr(-6, 6), INS.y + INS.s); g.stroke(); }
  for (let k = 0; k < 3000; k++) { g.fillStyle = `rgba(${R() < 0.5 ? "90,80,62" : "0,0,0"},${rr(0.1, 0.3)})`; g.fillRect(INS.x + rr(0, INS.s), INS.y + rr(0, INS.s), rr(1, 3), rr(1, 3)); }

  paintCuts(g);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

// What the mesh no longer holds: the open joints, the pale broken wood and the short head plank.
function paintCuts(g) {
  const cw = 1024 / N;
  // three staves shrunk open: their joints are wider and darker
  g.fillStyle = "rgba(8,6,4,0.95)";
  for (const i of [4, 12, 18]) { g.fillRect(i * cw, 0, 3.5, SH); g.fillRect((i + 1) * cw - 3.5, 0, 3.5, SH); }
  // pale wood along each broken top, where the staves' outer faces end
  for (const [i, l, r] of [[2, 0.03, 0.03], [11, 0.014, 0.014], [17, 0.04, 0.04], [18, 0.13, 0.05], [19, 0.03, 0.03]]) {
    g.fillStyle = "rgba(150,128,92,0.9)";
    g.beginPath(); g.moveTo(i * cw + 3, pyOfY(H - l)); g.lineTo((i + 1) * cw - 3, pyOfY(H - r));
    g.lineTo((i + 1) * cw - 3, pyOfY(H - r) + 7); g.lineTo(i * cw + 3, pyOfY(H - l) + 7); g.fill();
  }
  // the lit top edge of the flat iron
  g.fillStyle = "rgba(150,140,128,0.4)"; g.fillRect(0, HOOP_Y0 + 2, 1024, 6);
  const s = HEAD.s;
  // the last plank is short: a dark sliver at both ends
  g.save(); g.beginPath(); g.rect(HEAD.x + 0.75 * s, HEAD.y, 0.25 * s, s); g.clip();
  g.beginPath(); g.rect(HEAD.x, HEAD.y, s, s); g.arc(HEAD.x + s / 2, HEAD.y + s / 2, s / 2 - 9, 0, Math.PI * 2, true);
  g.fillStyle = "#15110d"; g.fill("evenodd"); g.restore();
}

// Each stave was a flat face. A small normal map puts the facets back on the round shell.
function makeFacets() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "rgb(128,128,255)"; g.fillRect(0, 0, S, S);
  for (let x = 0; x < S; x++) {
    const turn = ((x + 0.5) / S) * 360, mid = (Math.floor(turn / 18) + 0.5) * 18, d = ((mid - turn) * Math.PI) / 180;
    g.fillStyle = `rgb(${Math.round((Math.sin(d) * 0.5 + 0.5) * 255)},128,${Math.round((Math.cos(d) * 0.5 + 0.5) * 255)})`;
    g.fillRect(x, 0, 1, (SH / 1024) * S);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
}

class Mesher {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  v(p, n, px, py) { this.p.push(...p); const l = Math.hypot(...n); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(px / 1024, 1 - py / 1024); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); return g;
  }
}

const rad = (d) => (d * Math.PI) / 180;
const at = (a, r, y) => [r * Math.sin(rad(a)), y, r * Math.cos(rad(a))];
// how far the radius shrinks per metre of height, for the normals
const lean = (y) => -((RM - RE) * -2 * ((2 * y) / H - 1) * (2 / H));

export default function make(step) {
  const under = step === "under";
  const R = prng(21);
  const rr = (a, b) => a + (b - a) * R();
  // the detailed model's own heights: how far each stave's top and foot are broken or lifted
  const drop = new Array(N).fill(0).map(() => rr(0, 0.008));
  drop[18] = 0.13; drop[17] = 0.04; drop[19] = 0.03; drop[2] = 0.03; drop[11] = 0.014;
  const foot = [];
  for (let i = 0; i < N; i++) { [4, 12, 18].includes(i) ? rr(0.035, 0.05) : rr(0.002, 0.012); foot.push(rr(0, 0.006)); }

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), normalMap: makeFacets(), roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const add = (name, m) => { const o = new THREE.Mesh(m.geo(), mat); o.name = name; group.add(o); return o; };

  // Corners round the barrel, in degrees from the front. They sit on stave edges round the three low places, and are
  // even elsewhere. Under has one corner fewer in each even run.
  const turns = [-9, 9, 27, 45];
  const run = (from, to, parts) => { for (let k = 1; k < parts; k++) turns.push(from + ((to - from) * k) / parts); };
  run(45, 189, under ? 5 : 6);
  turns.push(189, 207);
  run(207, 297, under ? 3 : 4);
  turns.push(297, 315, 333);
  const n = turns.length, turn = (i) => (i < n ? turns[i] : turns[i % n] + 360);
  const stave = (a) => Math.floor(((a + 9 + 360) % 360) / 18);   // which stave a turn lies on

  // ---- staves: rings at these heights; the middle ones stand a little proud, so the flats don't sit inside the curve
  const ys = [0, 0.16, 0.34, 0.53, 0.7, H], push = [0, 0.001, 0.001, 0.001, 0.001, 0];
  const dent = (a, k) => (ys[k] > 0.3 && ys[k] < 0.6 ? (a === 9 || a === 27 ? 0.01 : a === -9 ? 0.004 : 0) : 0);
  const ringR = (i, k) => (rOut(ys[k]) + push[k]) - dent(turns[i % n], k);
  // radius of the shell at any height, up one column of corners
  const colR = (i, y) => { let k = 0; while (k < ys.length - 2 && y > ys[k + 1]) k++; const t = (y - ys[k]) / (ys[k + 1] - ys[k]); return ringR(i, k) * (1 - t) + ringR(i, k + 1) * t; };
  const u = (a) => ((a + 9) / 360) * 1024;
  // the top of the stave between corner i and i+1, at each of its ends. A low stave ends flat on its own two corners, so
  // its sides stand upright; its neighbours take their height from their own side of the shared corner.
  const lowStave = { 2: [0.03, 0.03], 11: [0.014, 0.014], 17: [0.04, 0.04], 18: [0.13, 0.05], 19: [0.03, 0.03] };
  const height = (a) => H - drop[lowStave[stave(a - 1)] ? stave(a + 1) : stave(a - 1)];
  const tops = (i) => {
    const s = stave((turn(i) + turn(i + 1)) / 2);
    return lowStave[s] ? lowStave[s].map((d) => H - d) : [height(turn(i)), height(turn(i + 1))];
  };
  const shell = new Mesher();
  const vert = (i, y) => { const a = turn(i); return shell.v(at(a, colR(i, y), y), [Math.sin(rad(a)), lean(y), Math.cos(rad(a))], u(a), pyOfY(y)); };
  const low = (i) => foot[stave(turn(i) + 1)];
  const rings = [];
  for (let k = 0; k < ys.length - 1; k++) { const ring = []; for (let i = 0; i <= n; i++) ring.push(vert(i, k === 0 ? low(i % n) : ys[k])); rings.push(ring); }
  const rim = new Mesher();
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < ys.length - 2; k++) shell.q(rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]);
    const [l, r] = tops(i), k = ys.length - 2;
    shell.q(rings[k][i], rings[k][i + 1], vert(i + 1, r), vert(i, l));
    // the end of the stave: its thickness, seen from above
    const broken = l < H - 0.012;
    const edge = (j, y, inner) => {
      const a = turn(j), o = colR(j % n, y) - (inner ? WALL : 0);
      return rim.v(at(a, o, y), inner ? [0, 1, 0] : [Math.sin(rad(a)), 1, Math.cos(rad(a))], u(a), inner ? 11 : broken ? 3 : 0);
    };
    rim.q(edge(i, l), edge(i + 1, r), edge(i + 1, r, true), edge(i, l, true));
  }
  add("staves", shell);
  add("rim", rim);

  // ---- inside: the dark wall, above the head and seen through the hole in it. One straight band from the bottom head to
  // the rim, inside the bulging staves all the way.
  const inn = new Mesher(), iy = [0.04, H];
  const wallFoot = (i) => colR(i % n, iy[0]) - 0.003, wallTop = (i) => colR(i % n, H) - WALL - 0.0005;
  const inR = (i, y) => wallFoot(i) + ((wallTop(i) - wallFoot(i)) * (y - iy[0])) / (H - iy[0]);
  const iv = (i, y) => { const a = turn(i); return inn.v(at(a, inR(i, y), y), [Math.sin(rad(a)), 0, Math.cos(rad(a))], INS.x + ((u(a) / 1024) * 0.9 + 0.02) * INS.s, INS.y + (1 - y / H) * INS.s * 0.9); };
  for (let i = 0; i < n; i++) inn.q(iv(i, iy[0]), iv(i + 1, iy[0]), iv(i + 1, iy[1]), iv(i, iy[1]));
  add("inside", inn);

  // ---- the two heads: flat discs, the top one sunk in its groove, the bottom one up inside the foot
  const disc = (name, y, r, uvOf) => {
    const m = new Mesher(), c = [];
    for (let i = 0; i < n; i++) { const p = at(turns[i], r(i), y); c.push(m.v(p, [0, 1, 0], ...uvOf(p))); }
    for (let i = 1; i < n - 1; i++) m.i.push(c[0], c[i], c[i + 1]);
    add(name, m);
  };
  const hr = 0.2424, by = 0.04;
  disc("bottom head", by, (i) => colR(i, by) - 0.001, (p) => [INS.x + INS.s / 2 + (p[0] / 0.256) * INS.s * 0.4, INS.y + INS.s / 2 + (p[2] / 0.256) * INS.s * 0.4]);
  // the second plank is gone: the disc is two pieces, one each side of the gap
  const headEdge = turns.map((a, i) => at(a, inR(i, 0.845) + 0.003, 0.845)), head = new Mesher();
  // the part of the outline on one side of a line across the head
  const keep = (x, side) => headEdge.flatMap((p, i) => {
    const q = headEdge[(i + 1) % n], pin = (p[0] - x) * side >= 0, qin = (q[0] - x) * side >= 0, t = (x - p[0]) / (q[0] - p[0]);
    return [...(pin ? [p] : []), ...(pin !== qin ? [[x, p[1], p[2] + (q[2] - p[2]) * t]] : [])];
  });
  for (const piece of [keep(-hr / 2, -1), keep(0, 1)]) {
    const c = piece.map((p) => head.v(p, [0, 1, 0], HEAD.x + (p[0] / (2 * hr) + 0.5) * HEAD.s, HEAD.y + (0.5 - p[2] / (2 * hr)) * HEAD.s));
    for (let i = 1; i < c.length - 1; i++) head.i.push(c[0], c[i], c[i + 1]);
  }
  add("top head", head);

  // ---- hoops: one band each, standing proud of the staves
  const hoop = (name, y, w, corners, radius, off, top, bottom, lip) => {
    const m = new Mesher(), rows = [];
    for (let i = 0; i <= corners.length; i++) {
      const j = i % corners.length, a = corners[j] + (i === corners.length ? 360 : 0);
      const yt = y + w / 2, yb = y - w / 2, px = 1024 * (off + ((a - corners[0]) / 360) * 0.5);
      const nrm = [Math.sin(rad(a)), 0.15, Math.cos(rad(a))];
      rows.push([m.v(at(a, radius(j, yb) + bottom, yb), nrm, px, HOOP_Y0 + HOOP_H - 2), m.v(at(a, radius(j, yt) + top, yt), nrm, px, HOOP_Y0 + 2)]);
    }
    for (let i = 0; i < corners.length; i++) m.q(rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]);
    // the iron's top edge, in from the face, on the pieces asked for (12 mm: the detailed hoop also has an inner face): it keeps the hoop's width when seen edge-on
    for (const i of lip || []) {
      const v = (k, r, row) => { const a = corners[k % corners.length]; return m.v(at(a, r, y + w / 2), [0, 1, 0], 1024 * (off + ((a - corners[0]) / 360) * 0.5), HOOP_Y0 + row); };
      const r = (k) => radius(k % corners.length, y + w / 2) + top;
      m.q(v(i, r(i), 2), v(i + 1, r(i + 1), 2), v(i + 1, r(i + 1) - 0.012, 20), v(i, r(i) - 0.012, 20));
    }
    return add(name, m);
  };
  const fit = (j, y) => colR(j, y);
  hoop("top hoop", 0.845, 0.036, turns, fit, 0, 0.002, 0.0095);
  hoop("second hoop", 0.735, 0.034, turns, fit, 0.5, 0.002, 0.0095);
  hoop("foot hoop", 0.055, 0.036, turns, fit, 0.25, 0.002, 0.0095);
  // the slipped hoop: loose, tilted, resting on one side (its picture no longer runs off the edge of the texture)
  const sides = 16, round = Array.from({ length: sides }, (_, i) => (360 * i) / sides);
  // its top edge runs from the left round the front to the right (270 to 135 degrees); the back rests on the staves
  const clear = Array.from({ length: 10 }, (_, k) => (12 + k) % sides);
  const loose = hoop("loose hoop", 0, 0.034, round, () => 0.298, 0.5, 0, 0, clear);
  loose.position.set(0, 0.165, 0.014);
  loose.rotation.set(0.13, 0, -0.06);

  return group;
}
