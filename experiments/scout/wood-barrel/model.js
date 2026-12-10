import * as THREE from "three";

// Wood barrel, as found: grey oak, shrunk staves, one hoop slipped loose, one head plank gone.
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

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

class Mesher {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  v(x, y, z, px, py) { this.p.push(x, y, z); this.uv.push(px / 1024, 1 - py / 1024); return this.p.length / 3 - 1; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  t(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}

export default function make() {
  const R = prng(21);
  const rr = (a, b) => a + (b - a) * R();
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0.0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  const add = (m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(m.geo ? m.geo() : m, mat); o.position.set(x, y, z); group.add(o); return o; };

  // ---- staves: shrunk, so each is its own curved strip with a dark gap between
  const ts = [0, 0.04, 0.12, 0.25, 0.4, 0.5, 0.6, 0.75, 0.88, 0.96, 1];
  const drop = new Array(N).fill(0).map(() => rr(0, 0.008));
  drop[18] = 0.13; drop[17] = 0.04; drop[19] = 0.03; drop[2] = 0.03; drop[11] = 0.014;
  const staves = new Mesher();
  const cap = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, hw = (Math.PI / N) * (1 - ([4, 12, 18].includes(i) ? rr(0.035, 0.05) : rr(0.002, 0.012)));
    const bottomLift = rr(0, 0.006);
    const dentAmt = i === 1 ? 0.016 : i === 0 ? 0.007 : 0;
    const dropL = drop[i] * (i === 18 ? 1.0 : 1), dropR = i === 18 ? 0.05 : drop[i];
    const side = [-1, 1], col = [];
    for (let k = 0; k < ts.length; k++) {
      const t = ts[k]; const pair = [];
      for (const sd of side) {
        const yTop = H - (sd < 0 ? dropL : dropR);
        const y = bottomLift + t * (yTop - bottomLift);
        let r = rOut(y);
        r -= dentAmt * Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.25) / 0.5)));
        const th = a + sd * hw;
        const brokenTop = k === ts.length - 1 && (drop[i] > 0.012);
        const pyv = brokenTop ? 3 : pyOfY(t * H);
        const px = ((i + (sd < 0 ? 0.01 : 0.99)) / N) * 1024;
        pair.push(staves.v(r * Math.sin(th), y, r * Math.cos(th), px, pyv));
        pair[pair.length - 1] = pair[pair.length - 1];
      }
      col.push(pair);
    }
    for (let k = 0; k < ts.length - 1; k++) staves.q(col[k][0], col[k][1], col[k + 1][1], col[k + 1][0]);
    // top edge thickness
    const top = col[col.length - 1], pos = staves.p, ui = staves.uv;
    const inner = [];
    for (let s2 = 0; s2 < 2; s2++) {
      const idx = top[s2] * 3, x = pos[idx], y = pos[idx + 1], z = pos[idx + 2], rl = Math.hypot(x, z), f = (rl - WALL) / rl;
      inner.push(staves.v(x * f, y, z * f, ui[top[s2] * 2] * 1024, 8 + (s2 ? 6 : 0)));
    }
    staves.q(top[0], top[1], inner[1], inner[0]);
  }
  add(staves);

  // ---- inside: a dark inner wall seen through the gaps and over the rim
  const inn = new Mesher();
  const iy = [0, 0.3, 0.6, 0.9];
  const iring = [];
  for (const y of iy) {
    const ring = [];
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2, r = rOut(y) - WALL;
      ring.push(inn.v(r * Math.sin(th), y, r * Math.cos(th), INS.x + ((i / N) * 0.9 + 0.02) * INS.s, INS.y + (1 - y / H) * INS.s * 0.9));
    }
    iring.push(ring);
  }
  for (let k = 0; k < iy.length - 1; k++) for (let i = 0; i < N; i++) inn.q(iring[k][i], iring[k][i + 1], iring[k + 1][i + 1], iring[k + 1][i]);
  add(inn);

  // ---- bottom head: a fan, seen only from inside through gaps
  const bot = new Mesher(); const by = 0.04, br = rOut(by) - WALL;
  const bc = bot.v(0, by, 0, INS.x + INS.s / 2, INS.y + INS.s / 2); const bv = [];
  for (let i = 0; i <= N; i++) { const th = (i / N) * Math.PI * 2; bv.push(bot.v(br * Math.sin(th), by, br * Math.cos(th), INS.x + INS.s / 2 + Math.sin(th) * INS.s * 0.4, INS.y + INS.s / 2 + Math.cos(th) * INS.s * 0.4)); }
  for (let i = 0; i < N; i++) bot.t(bc, bv[i], bv[i + 1]);
  add(bot);

  // ---- top head: four planks in the groove, one gone
  const head = new Mesher(); const hy = 0.845, hr = rOut(hy) - WALL + 0.004, sub = 3, th2 = 0.018;
  const hu = (x, z) => [HEAD.x + (x / (2 * hr) + 0.5) * HEAD.s, HEAD.y + (0.5 - z / (2 * hr)) * HEAD.s];
  for (let p = 0; p < 4; p++) {
    if (p === 1) continue; // the missing plank
    const xs = [];
    for (let j = 0; j <= sub; j++) xs.push(-hr + ((p + j / sub) * 2 * hr) / 4);
    const tv = [], bv2 = [];
    for (let j = 0; j <= sub; j++) {
      const x = xs[j], zt = Math.sqrt(Math.max(0, hr * hr - x * x)) - (p === 3 ? 0.012 : 0);
      const sag = p === 2 ? -0.006 : 0;
      const a = hu(x, zt), b = hu(x, -zt);
      tv.push([head.v(x, hy + sag, -zt, ...b), head.v(x, hy + sag, zt, ...a)]);
      bv2.push([head.v(x, hy + sag - th2, -zt, ...b), head.v(x, hy + sag - th2, zt, ...a)]);
    }
    for (let j = 0; j < sub; j++) head.q(tv[j][0], tv[j + 1][0], tv[j + 1][1], tv[j][1]);
    // plank sides at its two cut edges
    head.q(tv[0][0], tv[0][1], bv2[0][1], bv2[0][0]);
    head.q(tv[sub][0], tv[sub][1], bv2[sub][1], bv2[sub][0]);
  }
  add(head);

  // ---- hoops: flat iron bands, rusted black and brown
  const hoop = (y, w, radiusFn, off) => {
    const m = new Mesher(), th = 0.006, n = 20, rows = [];
    for (let i = 0; i <= n; i++) {
      const ang = (i / n) * Math.PI * 2, s = Math.sin(ang), c = Math.cos(ang);
      const yt = y + w / 2, yb = y - w / 2, rt = radiusFn(yt), rb = radiusFn(yb);
      const u = 1024 * (off + (i / n) * 0.5);
      const v0 = HOOP_Y0 + 2, v1 = HOOP_Y0 + HOOP_H - 2;
      rows.push([
        m.v((rt + th) * s, yt, (rt + th) * c, u, v0),
        m.v((rb + th) * s, yb, (rb + th) * c, u, v1),
        m.v((rt - 0.002) * s, yt, (rt - 0.002) * c, u, v0),
        m.v((rb - 0.002) * s, yb, (rb - 0.002) * c, u, v1),
      ]);
    }
    for (let i = 0; i < n; i++) {
      const a = rows[i], b = rows[i + 1];
      m.q(a[0], b[0], b[1], a[1]); m.q(a[0], b[0], b[2], a[2]); m.q(a[1], b[1], b[3], a[3]);
    }
    return m;
  };
  const fit = (y) => rOut(y) + 0.003;
  add(hoop(0.845, 0.036, fit, 0));
  add(hoop(0.735, 0.034, fit, 0.5));
  add(hoop(0.055, 0.036, fit, 0.25));
  // the slipped hoop: loose, tilted, resting on one side
  const loose = add(hoop(0, 0.034, () => 0.292, 0.7), 0.0, 0.165, 0.014);
  loose.rotation.x = 0.13; loose.rotation.z = -0.06;

  return group;
}
