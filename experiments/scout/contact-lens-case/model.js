import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Units inside are millimetres; scaled to metres at the end.
const S = 512;
const N = 12;                 // sides of every round part
const WELL_X = 15.5;          // well centres at +-WELL_X
const BASE_TOP = 4;
const CAP_R = 12.5, CAP_H = 12;

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- atlas layout (pixels) ----
const BASE_K = 8.258;                       // base top, planar
const R_CAPSIDE = [0, 236, 256, 304];
const R_BEVEL = [0, 306, 256, 322];
const R_WELLOUT = [0, 324, 256, 380];
const R_LINER = [0, 382, 256, 436];
const R_WELLIN = [0, 438, 256, 492];
const DK = 5.1;                             // disc scale, px per mm
const C_LTOP = [320, 300], C_RTOP = [448, 300], C_WELL = [320, 428], C_CAPIN = [448, 428];
const CELL = 64;

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const R = rng(7);
  const clip = (r, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); ctx.clip(); fn(); ctx.restore(); };
  const fill = (r, c) => { ctx.fillStyle = c; ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  const blotches = (r, n, a, b, col, al) => clip(r, () => {
    for (let i = 0; i < n; i++) {
      const x = r[0] + R() * (r[2] - r[0]), y = r[1] + R() * (r[3] - r[1]), rad = a + R() * (b - a);
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = al * (0.5 + R() * 0.5); ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.globalAlpha = 1;
  });
  const specks = (r, n, s, col, al) => clip(r, () => {
    ctx.fillStyle = col;
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = al * (0.4 + R() * 0.6);
      const w = 0.5 + R() * s * 0.6;
      ctx.beginPath(); ctx.arc(r[0] + R() * (r[2] - r[0]), r[1] + R() * (r[3] - r[1]), w, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  const streaks = (r, n, len, col, al) => clip(r, () => {
    ctx.strokeStyle = col;
    for (let i = 0; i < n; i++) {
      const x = r[0] + R() * (r[2] - r[0]), y = r[1] + R() * (r[3] - r[1]);
      ctx.globalAlpha = al * (0.4 + R() * 0.6); ctx.lineWidth = 0.8 + R() * 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (R() - 0.5) * 3, y + len * (0.3 + R())); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  const scratches = (r, n, col, al) => clip(r, () => {
    ctx.strokeStyle = col; ctx.lineWidth = 0.7;
    for (let i = 0; i < n; i++) {
      const x = r[0] + R() * (r[2] - r[0]), y = r[1] + R() * (r[3] - r[1]), a = R() * 6.28, l = 6 + R() * 22;
      ctx.globalAlpha = al * (0.4 + R() * 0.6);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  const grad = (r, c0, c1, al) => clip(r, () => {   // c0 at top of strip, c1 at bottom
    const g = ctx.createLinearGradient(0, r[1], 0, r[3]);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    ctx.globalAlpha = al; ctx.fillStyle = g; ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); ctx.globalAlpha = 1;
  });
  const cellOf = (c) => [c[0] - CELL, c[1] - CELL, c[0] + CELL, c[1] + CELL];

  // --- base top: yellowed grey-white plastic ---
  const RB = [0, 0, 512, 232];
  fill(RB, "#cdcab5");
  blotches(RB, 40, 20, 70, "#a99a6c", 0.35);
  blotches(RB, 25, 10, 35, "#7d8566", 0.3);
  blotches(RB, 18, 8, 30, "#4d4638", 0.25);
  specks(RB, 700, 2.4, "#3a3328", 0.6);
  specks(RB, 300, 2, "#f0eedc", 0.5);
  scratches(RB, 50, "#f2f0e2", 0.6);
  scratches(RB, 30, "#4a4436", 0.5);
  // contact shadow / crust around right well, grime ring around the left cap seat
  for (const [wx, col, al] of [[WELL_X, "#e7e3cf", 0.9], [-WELL_X, "#3b342a", 0.7]]) {
    const cx = (wx + 31) * BASE_K, cy = 14 * BASE_K;
    ctx.strokeStyle = col; ctx.globalAlpha = al; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(cx, cy, 88, 0, 6.28); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "#8f8869"; ctx.lineWidth = 16; ctx.strokeRect(0, 0, 512, 232);
  ctx.strokeStyle = "#2e2a22"; ctx.globalAlpha = 0.6; ctx.lineWidth = 6; ctx.strokeRect(0, 0, 512, 232); ctx.globalAlpha = 1;

  // --- cap sides (blue) ---
  const BLUE = "#5f8ea8";
  fill(R_CAPSIDE, BLUE);
  clip(R_CAPSIDE, () => {
    for (let i = 0; i < N; i++) {
      const x = R_CAPSIDE[0] + (i / N) * 256;
      ctx.fillStyle = "#2f536a"; ctx.globalAlpha = 0.55; ctx.fillRect(x - 1.2, R_CAPSIDE[1], 2.4, 70);
      ctx.fillStyle = "#a9cbdc"; ctx.globalAlpha = 0.25; ctx.fillRect(x + 4, R_CAPSIDE[1], 5, 70);
    }
    ctx.globalAlpha = 1;
  });
  blotches(R_CAPSIDE, 20, 10, 34, "#b9a672", 0.5);
  blotches(R_CAPSIDE, 14, 6, 20, "#2e2c1e", 0.55);
  streaks(R_CAPSIDE, 60, 40, "#3a3426", 0.45);
  grad(R_CAPSIDE, "rgba(0,0,0,0)", "#2a2418", 0.7);
  specks(R_CAPSIDE, 350, 2, "#26221a", 0.6);
  specks(R_CAPSIDE, 120, 1.6, "#e4e0cc", 0.5);
  scratches(R_CAPSIDE, 25, "#d9e6ec", 0.6);
  fill(R_BEVEL, "#7aa6bd");
  blotches(R_BEVEL, 8, 6, 14, "#c8b88a", 0.4);
  specks(R_BEVEL, 160, 1.5, "#2a261c", 0.6);
  scratches(R_BEVEL, 12, "#e6eef2", 0.7);

  // --- well outer wall with painted thread ---
  fill(R_WELLOUT, "#d6d2bb");
  clip(R_WELLOUT, () => {
    for (let i = -6; i < 24; i++) {
      const x = R_WELLOUT[0] + i * 14;
      ctx.strokeStyle = "#7c765f"; ctx.globalAlpha = 0.7; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, R_WELLOUT[3]); ctx.lineTo(x + 56, R_WELLOUT[1]); ctx.stroke();
      ctx.strokeStyle = "#f4f2e4"; ctx.globalAlpha = 0.75; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 4, R_WELLOUT[3]); ctx.lineTo(x + 60, R_WELLOUT[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  blotches(R_WELLOUT, 14, 8, 24, "#a8996a", 0.4);
  streaks(R_WELLOUT, 40, 30, "#4a4232", 0.4);
  grad(R_WELLOUT, "#f6f4e6", "#3a3226", 0.6);
  specks(R_WELLOUT, 300, 2, "#2c261c", 0.6);

  // --- cap liner (dark, dirty blue) ---
  fill(R_LINER, "#3f6177");
  clip(R_LINER, () => {
    for (let i = -6; i < 24; i++) {
      const x = R_LINER[0] + i * 14;
      ctx.strokeStyle = "#1f3341"; ctx.globalAlpha = 0.7; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, R_LINER[3]); ctx.lineTo(x + 56, R_LINER[1]); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  blotches(R_LINER, 16, 8, 26, "#b8a672", 0.5);
  blotches(R_LINER, 10, 6, 16, "#d8d4c0", 0.5);
  streaks(R_LINER, 40, 24, "#e8e4d2", 0.35);
  specks(R_LINER, 300, 2, "#2a2418", 0.6);
  grad(R_LINER, "rgba(0,0,0,0)", "#2b2416", 0.5);

  // --- well inner wall: stained, waterline ring of dried solution ---
  fill(R_WELLIN, "#cfc8a8");
  grad(R_WELLIN, "#e8e2c8", "#4f4020", 0.9);
  clip(R_WELLIN, () => {
    ctx.fillStyle = "#e9e5d0"; ctx.globalAlpha = 0.8;
    const y = R_WELLIN[1] + 28;
    for (let x = 0; x < 256; x += 3) ctx.fillRect(x, y + Math.sin(x * 0.4) * 2, 3, 3 + R() * 3);
    ctx.globalAlpha = 1;
  });
  blotches(R_WELLIN, 14, 6, 20, "#6b5a2c", 0.5);
  specks(R_WELLIN, 260, 2, "#2c2412", 0.6);
  streaks(R_WELLIN, 30, 24, "#f2efdc", 0.4);

  // --- cap tops ---
  const capTop = (c, letter, mirror) => {
    const cell = cellOf(c);
    fill(cell, BLUE);
    clip(cell, () => {
      const g = ctx.createRadialGradient(c[0], c[1], 5, c[0], c[1], 64);
      g.addColorStop(0, "#7cabc3"); g.addColorStop(1, "#4f7c95");
      ctx.fillStyle = g; ctx.fillRect(cell[0], cell[1], 128, 128);
      ctx.strokeStyle = "#2f536a"; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.arc(c[0], c[1], 49, 0, 6.28); ctx.stroke();
      ctx.strokeStyle = "#b5d3e2"; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(c[0], c[1], 51, 0, 6.28); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.font = "bold 70px Arial, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.save(); ctx.translate(c[0], c[1]); if (mirror) ctx.rotate(Math.PI);
      ctx.fillStyle = "#223e50"; ctx.fillText(letter, 2, 4);
      ctx.fillStyle = "#9cc0d2"; ctx.fillText(letter, 0, 2);
      ctx.restore();
    });
    blotches(cell, 22, 8, 30, "#b9a672", 0.5);
    blotches(cell, 14, 6, 18, "#2e2c1e", 0.55);
    blotches(cell, 5, 14, 30, "#4a3c20", 0.45);
    specks(cell, 380, 2.2, "#26221a", 0.6);
    specks(cell, 40, 1.6, "#e8e4d0", 0.4);
    scratches(cell, 24, "#e2edf2", 0.7);
    scratches(cell, 10, "#20303a", 0.6);
    // dirty rim band
    ctx.save(); ctx.beginPath(); ctx.rect(cell[0], cell[1], 128, 128); ctx.clip();
    ctx.strokeStyle = "#2a2418"; ctx.globalAlpha = 0.5; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(c[0], c[1], 60, 0, 6.28); ctx.stroke(); ctx.restore();
  };
  capTop(C_LTOP, "L");
  capTop(C_RTOP, "R", true);
  // crack across the left cap top
  ctx.strokeStyle = "#16222a"; ctx.lineWidth = 2; ctx.globalAlpha = 0.9;
  ctx.beginPath(); ctx.moveTo(C_LTOP[0] + 56, C_LTOP[1] - 28); ctx.lineTo(C_LTOP[0] + 30, C_LTOP[1] - 12);
  ctx.lineTo(C_LTOP[0] + 34, C_LTOP[1] + 4); ctx.lineTo(C_LTOP[0] + 14, C_LTOP[1] + 22); ctx.stroke();
  ctx.globalAlpha = 1;

  // --- well floor (r<8.6mm = 44px) and rim ring (to 10mm = 51px) ---
  const wc = cellOf(C_WELL);
  fill(wc, "#d9d4bc");
  blotches(wc, 10, 6, 14, "#a89a6a", 0.4);
  specks(wc, 160, 2, "#4a4232", 0.5);
  ctx.fillStyle = "#4a3f22"; ctx.beginPath(); ctx.arc(C_WELL[0], C_WELL[1], 44, 0, 6.28); ctx.fill();
  blotches([C_WELL[0] - 44, C_WELL[1] - 44, C_WELL[0] + 44, C_WELL[1] + 44], 12, 8, 22, "#8a7436", 0.6);
  blotches([C_WELL[0] - 44, C_WELL[1] - 44, C_WELL[0] + 44, C_WELL[1] + 44], 6, 6, 14, "#17140c", 0.7);
  // dried lens film: cream disc with cracked edge
  ctx.fillStyle = "#e6dcb2"; ctx.globalAlpha = 0.85;
  ctx.beginPath(); ctx.ellipse(C_WELL[0] + 3, C_WELL[1] - 2, 28, 25, 0.5, 0, 6.28); ctx.fill();
  ctx.strokeStyle = "#5c4d26"; ctx.globalAlpha = 0.9; ctx.lineWidth = 2; ctx.stroke();
  ctx.globalAlpha = 0.6; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); const a = i * 1.1; ctx.moveTo(C_WELL[0] + 3 + Math.cos(a) * 26, C_WELL[1] - 2 + Math.sin(a) * 23); ctx.lineTo(C_WELL[0] + 3 + Math.cos(a + 0.2) * 10, C_WELL[1] - 2 + Math.sin(a + 0.2) * 9); ctx.stroke(); }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = "#2a2418"; ctx.globalAlpha = 0.6; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(C_WELL[0], C_WELL[1], 44, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1;
  specks(wc, 120, 2, "#f4f0dc", 0.6);

  // --- inside of the lying cap: floor (r<11.6mm = 59px) and open rim ring ---
  const ci = cellOf(C_CAPIN);
  fill(ci, "#9ec0d0");
  specks(ci, 160, 1.6, "#2a261c", 0.5);
  ctx.fillStyle = "#35566b"; ctx.beginPath(); ctx.arc(C_CAPIN[0], C_CAPIN[1], 59, 0, 6.28); ctx.fill();
  blotches([C_CAPIN[0] - 59, C_CAPIN[1] - 59, C_CAPIN[0] + 59, C_CAPIN[1] + 59], 14, 8, 24, "#b8a672", 0.5);
  blotches([C_CAPIN[0] - 59, C_CAPIN[1] - 59, C_CAPIN[0] + 59, C_CAPIN[1] + 59], 8, 6, 16, "#1c2a33", 0.5);
  ctx.strokeStyle = "#e8e4d0"; ctx.globalAlpha = 0.7; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(C_CAPIN[0], C_CAPIN[1], 52, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1;
  specks(ci, 30, 1.6, "#e8e4d0", 0.4);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers ----
const tuv = (px, py) => [px / S, 1 - py / S];

function pushTri(buf, a, b, c) {
  const e1 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
  const e2 = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
  const fn = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const sn = [a.n[0] + b.n[0] + c.n[0], a.n[1] + b.n[1] + c.n[1], a.n[2] + b.n[2] + c.n[2]];
  const d = fn[0] * sn[0] + fn[1] * sn[1] + fn[2] * sn[2];
  const t = d < 0 ? [a, c, b] : [a, b, c];
  for (const v of t) { buf.pos.push(...v.p); buf.nor.push(...v.n); buf.uv.push(...tuv(v.uv[0], v.uv[1])); }
}
const toGeo = (buf) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(buf.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(buf.nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(buf.uv, 2));
  return g;
};

function lathe(segs, off) {
  const buf = { pos: [], nor: [], uv: [] };
  for (const s of segs) {
    let nr = s.y1 - s.y0, ny = -(s.r1 - s.r0);
    const L = Math.hypot(nr, ny); nr /= L; ny /= L;
    if (s.flip) { nr = -nr; ny = -ny; }
    const vert = (r, y, j, t) => {
      const a = off + (2 * Math.PI * j) / N;
      const x = r * Math.cos(a), z = r * Math.sin(a);
      let u, v;
      if (s.rect) { u = s.rect[0] + (s.rect[2] - s.rect[0]) * (j / N); v = s.rect[3] - (s.rect[3] - s.rect[1]) * t; }
      else { u = s.c[0] + x * DK; v = s.c[1] + z * DK; }
      return { p: [x, y, z], n: [nr * Math.cos(a), ny, nr * Math.sin(a)], uv: [u, v] };
    };
    for (let j = 0; j < N; j++) {
      const A0 = vert(s.r0, s.y0, j, 0), A1 = vert(s.r0, s.y0, j + 1, 0);
      const B0 = vert(s.r1, s.y1, j, 1), B1 = vert(s.r1, s.y1, j + 1, 1);
      if (s.r0 > 0 && s.r1 > 0) { pushTri(buf, A0, A1, B1); pushTri(buf, A0, B1, B0); }
      else if (s.r0 === 0) pushTri(buf, A0, B1, B0);
      else pushTri(buf, A0, A1, B0);
    }
  }
  return toGeo(buf);
}

function baseGeo() {
  const W = 31, D = 14, c = 6.5;
  const poly = [[-W + c, -D], [W - c, -D], [W, -D + c], [W, D - c], [W - c, D], [-W + c, D], [-W, D - c], [-W, -D + c]];
  const buf = { pos: [], nor: [], uv: [] };
  const uvOf = (x, z) => [(x + W) * BASE_K, (z + D) * BASE_K];
  const top = poly.map(([x, z]) => ({ p: [x, BASE_TOP, z], n: [0, 1, 0], uv: uvOf(x, z) }));
  for (let i = 1; i < top.length - 1; i++) pushTri(buf, top[0], top[i], top[i + 1]);
  for (let i = 0; i < poly.length; i++) {
    const [x0, z0] = poly[i], [x1, z1] = poly[(i + 1) % poly.length];
    let nx = z1 - z0, nz = -(x1 - x0); const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    const mk = (x, z, y) => ({ p: [x, y, z], n: [nx, 0, nz], uv: uvOf(x, z) });
    const a = mk(x0, z0, 0), b = mk(x1, z1, 0), c2 = mk(x1, z1, BASE_TOP), d = mk(x0, z0, BASE_TOP);
    pushTri(buf, a, b, c2); pushTri(buf, a, c2, d);
  }
  return toGeo(buf);
}

const capOuter = (topC) => [
  { r0: CAP_R, y0: 0, r1: CAP_R, y1: 11, rect: R_CAPSIDE },
  { r0: CAP_R, y0: 11, r1: 11.3, y1: CAP_H, rect: R_BEVEL },
  { r0: 11.3, y0: CAP_H, r1: 0, y1: CAP_H, c: topC },
];

export default function make() {
  const parts = [];

  parts.push(baseGeo());

  // right well: open, stained inside
  {
    const g = lathe([
      { r0: 10, y0: BASE_TOP, r1: 10, y1: 12, rect: R_WELLOUT },
      { r0: 10, y0: 12, r1: 8.6, y1: 12, c: C_WELL },
      { r0: 8.6, y0: 12, r1: 8.6, y1: 7, rect: R_WELLIN, flip: true },
      { r0: 8.6, y0: 7, r1: 0, y1: 7, c: C_WELL },
    ], 0);
    g.translate(WELL_X, 0, 0);
    parts.push(g);
  }

  // left cap: screwed on crooked, a little proud on one side
  {
    const g = lathe(capOuter(C_LTOP), 0);
    g.rotateY(0.25);
    g.rotateZ(-0.07);
    g.translate(-WELL_X, BASE_TOP + 0.6, 0.3);
    parts.push(g);
  }

  // right cap: unscrewed, lying on its side, mouth turned toward the viewer
  {
    const g = lathe([
      { r0: 11.6, y0: 0, r1: CAP_R, y1: 0, c: C_CAPIN },
      ...capOuter(C_RTOP),
      { r0: 11.6, y0: 0, r1: 11.6, y1: 10.5, rect: R_LINER, flip: true },
      { r0: 11.6, y0: 10.5, r1: 0, y1: 10.5, c: C_CAPIN, flip: true },
    ], (15 * Math.PI) / 180);
    g.rotateX(-Math.PI / 2);
    g.rotateY(0.55);
    g.computeBoundingBox();
    g.translate(44, -g.boundingBox.min.y, 5);
    parts.push(g);
  }

  const geo = mergeGeometries(parts, false);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.62, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "contact-lens-case";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
