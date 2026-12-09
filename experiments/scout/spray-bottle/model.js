import * as THREE from "three";

// A 32 oz trigger spray bottle, found as junk. Metres, Y up, front +Z.
// One 512 px atlas: body strip (top), then head side, trigger, collar, nozzle.

const SIDES = 12;
const TEX = 512;
const SW = 410; // body strip width in px

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sgnpow(v, e) {
  return Math.sign(v) * Math.pow(Math.abs(v), e);
}

// Body cross-section: a rounded oblong, a wide (X) by b deep (Z). Vertex 6 faces front.
function ringPts(a, b, e) {
  const p = [];
  for (let k = 0; k < SIDES; k++) {
    const t = Math.PI + (k * 2 * Math.PI) / SIDES;
    p.push([a * sgnpow(Math.sin(t), e), b * sgnpow(Math.cos(t), e)]);
  }
  return p;
}

// The bottle body and collar, bottom to top. m: which part of the atlas the ring maps to.
const RINGS = [
  { y: 0.0, a: 0.045, b: 0.027, e: 0.6, m: "b" },
  { y: 0.005, a: 0.05, b: 0.03, e: 0.6, m: "b" },
  { y: 0.15, a: 0.0495, b: 0.0298, e: 0.6, m: "b" },
  { y: 0.168, a: 0.043, b: 0.0285, e: 0.75, m: "b" },
  { y: 0.184, a: 0.031, b: 0.0272, e: 0.9, m: "b" },
  { y: 0.192, a: 0.0262, b: 0.0262, e: 1, m: "b" },
  { y: 0.192, a: 0.0268, b: 0.0268, e: 1, m: "c" },
  { y: 0.206, a: 0.0268, b: 0.0268, e: 1, m: "c" },
  { y: 0.22, a: 0.0235, b: 0.0235, e: 1, m: "c" },
];

const ringData = RINGS.map((r) => {
  const pts = ringPts(r.a, r.b, r.e);
  const len = [0];
  for (let k = 0; k < SIDES; k++) {
    const p = pts[k];
    const q = pts[(k + 1) % SIDES];
    len.push(len[k] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  return { pts, f: len.map((l) => l / len[SIDES]), per: len[SIDES] };
});
const PX_PER_M = SW / ringData[1].per; // strip pixels per metre (square pixels)

const uvOf = (px, row) => [px / TEX, 1 - row / TEX];

function ringUV(ri, k) {
  const r = RINGS[ri];
  const f = ringData[ri].f[k];
  if (r.m === "b") return uvOf(f * SW, (0.192 - r.y) * PX_PER_M);
  return uvOf(336 + f * 104, 300 + (r.y - 0.192) * 1800);
}

// ---------------------------------------------------------------- texture
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(11);
  const s = PX_PER_M / 1000; // px per mm
  const rowOf = (yMM) => (192 - yMM) * s;

  // --- body strip: faded white plastic
  g.fillStyle = "#e7e4d7";
  g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 60; i++) {
    const x = R() * SW, y = R() * 300, r = 10 + R() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const warm = R() < 0.6;
    gr.addColorStop(0, warm ? "rgba(196,176,110,0.12)" : "rgba(120,130,120,0.08)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  // --- label: printed, then torn
  const gx = SW / 2;
  const top = rowOf(146), bot = rowOf(30);
  const lw = 100 * s;
  g.save();
  g.beginPath();
  g.rect(gx - lw, top, 2 * lw, bot - top);
  g.clip();
  g.fillStyle = "#4f9aa2";
  g.fillRect(gx - lw, top, 2 * lw, bot - top);
  // lighter wave behind
  g.fillStyle = "#6fb3b6";
  g.beginPath();
  g.moveTo(gx - lw, bot - 60);
  for (let x = -lw; x <= lw; x += 10) g.lineTo(gx + x, bot - 60 + Math.sin(x * 0.05) * 9);
  g.lineTo(gx + lw, bot);
  g.lineTo(gx - lw, bot);
  g.fill();
  // top band
  g.fillStyle = "#f2efe2";
  g.fillRect(gx - lw, top, 2 * lw, 28);
  g.fillStyle = "#c9573e";
  g.fillRect(gx - lw, top + 28, 2 * lw, 5);
  g.fillStyle = "#2a5d66";
  g.font = "bold 15px Arial, Helvetica, sans-serif";
  g.textAlign = "center";
  g.fillText("ALL SURFACES  •  STREAK FREE", gx, top + 20);
  // brand
  g.fillStyle = "#fbf7e8";
  g.font = "bold 46px Arial, Helvetica, sans-serif";
  g.fillText("SPARKLO", gx, top + 88);
  g.fillStyle = "#f2c94c";
  g.font = "bold 17px Arial, Helvetica, sans-serif";
  g.fillText("MULTI-SURFACE CLEANER", gx, top + 112);
  // sparkles
  g.fillStyle = "#fbf7e8";
  for (const [dx, dy, r] of [[-70, 50, 9], [78, 36, 7], [-96, 78, 5], [92, 104, 6]]) {
    g.beginPath();
    g.moveTo(gx + dx, top + dy - r);
    g.lineTo(gx + dx + r * 0.3, top + dy - r * 0.3);
    g.lineTo(gx + dx + r, top + dy);
    g.lineTo(gx + dx + r * 0.3, top + dy + r * 0.3);
    g.lineTo(gx + dx, top + dy + r);
    g.lineTo(gx + dx - r * 0.3, top + dy + r * 0.3);
    g.lineTo(gx + dx - r, top + dy);
    g.lineTo(gx + dx - r * 0.3, top + dy - r * 0.3);
    g.fill();
  }
  g.fillStyle = "#f2efe2";
  g.fillRect(gx - lw, bot - 22, 2 * lw, 22);
  g.fillStyle = "#2a5d66";
  g.font = "bold 13px Arial, Helvetica, sans-serif";
  g.fillText("32 FL OZ (946 mL)  •  SPRAY", gx, bot - 7);
  g.restore();

  // tear: everything above a ragged diagonal comes off, and the bottom right corner
  const mid = (top + bot) / 2 - 30;
  const tear = [
    [gx + lw + 6, top - 10], [gx - lw - 6, top - 10], [gx - lw - 6, mid + 38],
    [gx - 118, mid + 22], [gx - 96, mid + 40], [gx - 70, mid + 18], [gx - 52, mid + 24],
    [gx - 30, mid - 2], [gx - 12, mid + 10], [gx + 14, mid - 22], [gx + 38, mid - 10],
    [gx + 58, mid - 36], [gx + 84, mid - 28], [gx + 100, mid - 52], [gx + lw + 6, mid - 58],
  ];
  const corner = [
    [gx + lw + 6, bot + 6], [gx + lw + 6, bot - 62], [gx + 112, bot - 50], [gx + 100, bot - 34],
    [gx + 82, bot - 24], [gx + 70, bot - 8], [gx + 58, bot + 6],
  ];
  const plasticPatch = (poly) => {
    g.save();
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.clip();
    g.fillStyle = "#e4e0d0";
    g.fillRect(0, 0, SW, 300);
    // ghost of the label's glue: yellowed, blotchy, a little rough
    g.fillStyle = "rgba(205,185,120,0.34)";
    g.fillRect(gx - lw, top, 2 * lw, bot - top);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(150,125,70,0.22)" : "rgba(250,246,226,0.35)";
      g.fillRect(gx - lw + R() * 2 * lw, top + R() * (bot - top), 2 + R() * 7, 1 + R() * 4);
    }
    g.restore();
  };
  plasticPatch(tear);
  plasticPatch(corner);
  // the torn edge: a pale lifted lip with a dark shadow under
  for (const poly of [tear.slice(2, 15), corner.slice(1, 6)]) {
    g.lineJoin = "round";
    g.strokeStyle = "rgba(80,70,50,0.35)";
    g.lineWidth = 3;
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y + 2) : g.moveTo(x, y + 2)));
    g.stroke();
    g.strokeStyle = "rgba(250,248,235,0.9)";
    g.lineWidth = 1.6;
    g.beginPath();
    poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }

  // back: a scrap of the label by the seam, with a barcode
  const backRows = [rowOf(120), rowOf(70)];
  for (const [x0, x1] of [[0, 52], [SW - 40, SW]]) {
    g.fillStyle = "#efeadb";
    g.fillRect(x0, backRows[0], x1 - x0, backRows[1] - backRows[0]);
  }
  g.fillStyle = "#3a3a36";
  for (let x = 6; x < 46; x += 2 + (R() < 0.4 ? 2 : 0)) g.fillRect(x, backRows[0] + 14, 1 + (R() < 0.3 ? 1 : 0), 26);
  g.fillStyle = "#6a6a62";
  for (let i = 0; i < 4; i++) g.fillRect(6, backRows[0] + 48 + i * 6, 34 - (i % 2) * 10, 2);

  // grime: bottom darkening, drips of dirt, scuffs
  const gr = g.createLinearGradient(0, rowOf(60), 0, rowOf(0));
  gr.addColorStop(0, "rgba(90,80,55,0)");
  gr.addColorStop(1, "rgba(90,80,55,0.45)");
  g.fillStyle = gr;
  g.fillRect(0, rowOf(60), SW, rowOf(0) - rowOf(60) + 4);
  g.fillStyle = "rgba(90,76,50,0.07)";
  for (let i = 0; i < 8; i++) {
    const x = R() * SW;
    g.fillRect(x, rowOf(150), 1 + R() * 2, R() * 30 + 10);
  }
  g.strokeStyle = "rgba(110,104,92,0.35)";
  g.lineWidth = 1;
  for (let i = 0; i < 26; i++) {
    const x = R() * SW, y = R() * 290;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (R() - 0.5) * 30, y + (R() - 0.5) * 8);
    g.stroke();
  }
  // shoulder + neck rows (above the label): plain, a little dirt
  g.fillStyle = "rgba(120,100,60,0.1)";
  g.fillRect(0, 0, SW, rowOf(160));

  // --- head: faded teal plastic
  const headBase = (x0, y0, x1, y1, col) => {
    g.fillStyle = col;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < 40; i++) {
      const x = x0 + R() * (x1 - x0), y = y0 + R() * (y1 - y0), r = 6 + R() * 18;
      const q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, R() < 0.5 ? "rgba(235,235,215,0.12)" : "rgba(60,70,50,0.07)");
      q.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = q;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  };
  headBase(0, 296, 256, 512, "#8cb2b4");
  // pivot screw, a seam, finger scuffs
  g.fillStyle = "#5e8588";
  g.beginPath();
  g.arc(8 + (0.047 + 0.04) * 1900, 300 + (0.285 - 0.252) * 1900, 6, 0, 7);
  g.fill();
  g.strokeStyle = "rgba(60,90,92,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(8 + 0.01 * 1900, 300 + (0.285 - 0.25) * 1900);
  g.lineTo(8 + 0.09 * 1900, 300 + (0.285 - 0.25) * 1900);
  g.stroke();
  g.fillStyle = "rgba(60,80,70,0.25)";
  g.fillRect(0, 300 + (0.285 - 0.222) * 1900, 256, 14);
  g.strokeStyle = "rgba(250,250,240,0.35)";
  for (let i = 0; i < 18; i++) {
    const x = R() * 250, y = 300 + R() * 190;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + 6 + R() * 16, y + (R() - 0.5) * 6);
    g.stroke();
  }

  // trigger: same plastic, cracked
  headBase(256, 296, 332, 450, "#84abad");
  const trX = (z) => 256 + (z - 0.036) * 1900;
  const trY = (y) => 300 + (0.255 - y) * 1900;
  g.strokeStyle = "#2c3a3a";
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(trX(0.0585), trY(0.226));
  g.lineTo(trX(0.054), trY(0.2245));
  g.lineTo(trX(0.0525), trY(0.2185));
  g.lineTo(trX(0.0485), trY(0.2165));
  g.lineTo(trX(0.047), trY(0.2085));
  g.lineTo(trX(0.0442), trY(0.2055));
  g.stroke();
  g.strokeStyle = "rgba(255,255,245,0.7)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(trX(0.0585), trY(0.2245));
  g.lineTo(trX(0.0535), trY(0.2225));
  g.lineTo(trX(0.0515), trY(0.2165));
  g.stroke();
  g.fillStyle = "rgba(200,205,190,0.55)";
  g.fillRect(trX(0.049), trY(0.2), 12, 5);

  // collar: ribbed cap
  headBase(336, 296, 440, 356, "#90b6b7");
  g.strokeStyle = "rgba(55,85,88,0.5)";
  g.lineWidth = 2;
  for (let x = 336; x < 440; x += 4.3) {
    g.beginPath();
    g.moveTo(x, 300 + 8);
    g.lineTo(x, 350);
    g.stroke();
  }
  g.fillStyle = "rgba(55,85,88,0.55)";
  g.fillRect(336, 300, 104, 7);

  // nozzle: white barrel, ribbed cap band, with the off mark
  headBase(336, 358, 440, 428, "#e9e8dc");
  g.strokeStyle = "rgba(90,95,85,0.5)";
  g.lineWidth = 1.5;
  for (let x = 336; x < 440; x += 13) {
    g.beginPath();
    g.moveTo(x, 402);
    g.lineTo(x, 426);
    g.stroke();
  }
  g.fillStyle = "#4a4a40";
  g.beginPath();
  g.moveTo(336 + 4, 414);
  g.lineTo(336 + 12, 405);
  g.lineTo(336 + 12, 423);
  g.fill();
  g.fillRect(336 + 16, 412, 14, 4);
  g.fillStyle = "rgba(190,175,110,0.5)";
  g.fillRect(336 + 40, 358, 20, 44);

  // nozzle face, with its closed orifice and a dried crust
  headBase(336, 430, 440, 500, "#e9e8dc");
  g.fillStyle = "#32322c";
  g.beginPath();
  g.arc(388, 465, 3.2, 0, 7);
  g.fill();
  g.fillStyle = "rgba(235,232,210,0.9)";
  g.beginPath();
  g.arc(392, 469, 5, 0, 7);
  g.fill();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
const P = [], U = [], N = [];

function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a) {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

// v = {p, uv, n?}. dir: the way the face must look. Without n, the face is flat.
function tri(a, b, c, dir) {
  const fn = cross(sub(b.p, a.p), sub(c.p, a.p));
  if (dot(fn, dir) < 0) [b, c] = [c, b];
  const flat = norm(cross(sub(b.p, a.p), sub(c.p, a.p)));
  for (const v of [a, b, c]) {
    P.push(...v.p);
    U.push(...v.uv);
    N.push(...(v.n || flat));
  }
}

// A convex profile (z, y) swept across X with a half width at each point.
function prism(profile, hws, uvf) {
  const n = profile.length;
  const L = profile.map(([z, y], i) => ({ p: [-hws[i], y, z] }));
  const Rr = profile.map(([z, y], i) => ({ p: [hws[i], y, z] }));
  for (const v of [...L, ...Rr]) v.uv = uvf(v.p);
  const mk = (v) => ({ p: v.p, uv: v.uv });
  const c = [0, 0, 0];
  for (const v of [...L, ...Rr]) for (let i = 0; i < 3; i++) c[i] += v.p[i] / (2 * n);
  const dirOf = (a, b, d) => sub([(a.p[0] + b.p[0] + d.p[0]) / 3, (a.p[1] + b.p[1] + d.p[1]) / 3, (a.p[2] + b.p[2] + d.p[2]) / 3], c);
  for (let i = 1; i < n - 1; i++) {
    tri(mk(L[0]), mk(L[i]), mk(L[i + 1]), [-1, 0, 0]);
    tri(mk(Rr[0]), mk(Rr[i]), mk(Rr[i + 1]), [1, 0, 0]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(mk(L[i]), mk(L[j]), mk(Rr[i]), dirOf(L[i], L[j], Rr[i]));
    tri(mk(L[j]), mk(Rr[j]), mk(Rr[i]), dirOf(L[j], Rr[j], Rr[i]));
  }
}

function buildBody() {
  const R = RINGS.length;
  const pos = (r, k) => {
    const q = ringData[r].pts[((k % SIDES) + SIDES) % SIDES];
    return [q[0], RINGS[r].y, q[1]];
  };
  const nrm = (r, k) => {
    const tr = sub(pos(r, k + 1), pos(r, k - 1));
    let r0 = Math.max(r - 1, 0), r1 = Math.min(r + 1, R - 1);
    // the collar's first ring sits on top of the body's last; look only along its own part
    if (RINGS[r0].m !== RINGS[r].m) r0 = r;
    if (RINGS[r1].m !== RINGS[r].m) r1 = r;
    const tu = sub(pos(r1, k), pos(r0, k));
    return norm(cross(tr, tu));
  };
  const vert = (r, k) => ({ p: pos(r, k), uv: ringUV(r, k), n: nrm(r, k) });
  for (let r = 0; r < R - 1; r++) {
    if (RINGS[r].m !== RINGS[r + 1].m) continue; // the body-to-collar step is flush
    for (let k = 0; k < SIDES; k++) {
      const a = vert(r, k), b = vert(r, k + 1), c = vert(r + 1, k), d = vert(r + 1, k + 1);
      const dir = [(a.p[0] + d.p[0]) / 2, 0, (a.p[2] + d.p[2]) / 2];
      tri(a, b, c, dir.map((v, i) => (i === 1 ? 0 : v)));
      tri(b, d, c, dir);
    }
  }
  // bottom: a flat disc; top: the collar's flat lid
  const bu = uvOf(SW / 2, 289);
  for (let k = 0; k < SIDES; k++) {
    const a = { p: pos(0, k), uv: bu, n: [0, -1, 0] };
    const b = { p: pos(0, k + 1), uv: bu, n: [0, -1, 0] };
    tri({ p: [0, 0, 0], uv: bu, n: [0, -1, 0] }, a, b, [0, -1, 0]);
    const tu = uvOf(388, 326);
    const ta = { p: pos(R - 1, k), uv: tu, n: [0, 1, 0] };
    const tb = { p: pos(R - 1, k + 1), uv: tu, n: [0, 1, 0] };
    tri({ p: [0, 0.22, 0], uv: tu, n: [0, 1, 0] }, ta, tb, [0, 1, 0]);
  }
}

// A short cylinder along Z (the nozzle), smooth sides.
function cylZ(yc, r, z0, z1, sides, uvf, backAnnulusR) {
  const pt = (k, z, rr) => {
    const t = (k / sides) * Math.PI * 2;
    return [rr * Math.cos(t), yc + rr * Math.sin(t), z];
  };
  const rad = (k) => {
    const t = (k / sides) * Math.PI * 2;
    return [Math.cos(t), Math.sin(t), 0];
  };
  const v = (k, z, rr, frac) => ({ p: pt(k, z, rr), uv: uvf(k / sides, z, pt(k, z, rr)), n: rad(k) });
  for (let k = 0; k < sides; k++) {
    const a = v(k, z0, r), b = v(k + 1, z0, r), c = v(k, z1, r), d = v(k + 1, z1, r);
    const dir = rad(k + 0.5);
    tri(a, b, c, dir);
    tri(b, d, c, dir);
  }
  if (backAnnulusR) {
    for (let k = 0; k < sides; k++) {
      const mk = (kk, rr) => ({ p: pt(kk, z0, rr), uv: uvf(kk / sides, z0, pt(kk, z0, rr)), n: [0, 0, -1] });
      const a = mk(k, backAnnulusR), b = mk(k + 1, backAnnulusR), c = mk(k, r), d = mk(k + 1, r);
      tri(a, b, c, [0, 0, -1]);
      tri(b, d, c, [0, 0, -1]);
    }
  }
}

function nozzleFace(yc, r, z, sides, uvf) {
  const pt = (k) => {
    const t = (k / sides) * Math.PI * 2;
    return [r * Math.cos(t), yc + r * Math.sin(t), z];
  };
  const mk = (p) => ({ p, uv: uvf(p), n: [0, 0, 1] });
  for (let k = 0; k < sides; k++) tri(mk([0, yc, z]), mk(pt(k)), mk(pt(k + 1)), [0, 0, 1]);
}

export default function make() {
  P.length = U.length = N.length = 0;
  buildBody();

  // head housing: a tapering block, side view mapped to the head patch
  const housing = [
    [-0.03, 0.224], [-0.032, 0.262], [-0.02, 0.28], [0.03, 0.28],
    [0.054, 0.27], [0.058, 0.25], [0.04, 0.226], [0.0, 0.22],
  ];
  const hwOf = ([z]) => 0.0185 - ((z + 0.032) / 0.09) * 0.0065;
  prism(
    housing,
    housing.map(hwOf),
    (p) => uvOf(8 + (p[2] + 0.04) * 1900, 300 + (0.285 - p[1]) * 1900)
  );

  // trigger: hangs under the nozzle, tip chipped
  const trig = [
    [0.043, 0.25], [0.058, 0.248], [0.0645, 0.228], [0.0615, 0.205],
    [0.054, 0.1985], [0.0445, 0.2055], [0.0412, 0.232],
  ];
  prism(
    trig,
    trig.map(() => 0.0095),
    (p) => uvOf(256 + (p[2] - 0.036) * 1900, 300 + (0.255 - p[1]) * 1900)
  );

  // nozzle: barrel and a wider ribbed cap, turned to off
  const yN = 0.262;
  cylZ(yN, 0.0092, 0.05, 0.072, 8, (f, z) => uvOf(336 + f * 104, 360 + (z - 0.05) * 1800), 0);
  cylZ(yN, 0.0122, 0.072, 0.0855, 8, (f, z) => uvOf(336 + f * 104, 400 + (z - 0.072) * 1800), 0.0092);
  nozzleFace(yN, 0.0122, 0.0855, 8, (p) => uvOf(388 + p[0] * 1800, 465 - (p[1] - yN) * 1800));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.62, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "spray-bottle";

  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
