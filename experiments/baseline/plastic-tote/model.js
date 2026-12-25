import * as THREE from "three";

// Plastic tote, baseline. Two parts: the tub, and the lid with its clips, which comes off.
const W = 1024;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// A rounded rectangle, counter-clockwise from above, corner 0 at +x +z. Each corner is cut in `n` pieces.
// Each point is { p, a (its angle), c (its corner), k (its place in the corner) }.
const SIGN = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
function ring(hx, hz, y, r, n) {
  const pts = [];
  for (let c = 0; c < 4; c++) for (let k = 0; k <= n; k++) {
    const a = c * Math.PI / 2 + k * (Math.PI / 2) / n;
    pts.push({ p: [SIGN[c][0] * (hx - r) + Math.cos(a) * r, y, SIGN[c][1] * (hz - r) + Math.sin(a) * r], a, c, k });
  }
  pts.n = n; pts.hx = hx; pts.y = y;
  return pts;
}
function cumOf(r) {
  const cum = [0];
  for (let i = 1; i <= r.length; i++) {
    const p = r[i - 1].p, q = r[i % r.length].p;
    cum.push(cum[i - 1] + Math.hypot(q[0] - p[0], q[2] - p[2]));
  }
  return cum;
}

// Collects triangles; each one is turned to agree with its corners' normals.
class Mesh3 {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  v(p, n, t) {
    const l = Math.hypot(...n);
    this.pos.push(...p); this.nor.push(n[0] / l, n[1] / l, n[2] / l); this.uv.push(...t);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) {
    const P = i => this.pos.slice(i * 3, i * 3 + 3), M = i => this.nor.slice(i * 3, i * 3 + 3);
    const A = P(a), B = P(b), C = P(c), na = M(a), nb = M(b), nc = M(c);
    const u = B.map((x, i) => x - A[i]), w = C.map((x, i) => x - A[i]);
    const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const s = f.reduce((t, x, i) => t + x * (na[i] + nb[i] + nc[i]), 0);
    if (s < 0) this.idx.push(a, c, b); else this.idx.push(a, b, c);
  }
  // a flat face with its own normal: corners in order, fanned from the first
  face(pts, n, uvs) {
    const i = pts.map((p, k) => this.v(p, n, uvs[k]));
    for (let k = 1; k + 1 < i.length; k++) this.tri(i[0], i[k], i[k + 1]);
  }
  // a band between two rings; `side` is 1 for faces that look out or up, -1 for in or down
  band(r0, r1, side, uv) {
    const dy = r1.y - r0.y, dh = r1.hx - r0.hx;
    const row = (r, j) => {
      const cum = cumOf(r), tot = cum[r.length], out = [];
      for (let i = 0; i <= r.length; i++) {
        const q = r[i % r.length];
        out.push(this.v(q.p, [side * dy * Math.cos(q.a), -side * dh, side * dy * Math.sin(q.a)], uv(1 - cum[i] / tot, j, ...q.p)));
      }
      return out;
    };
    const A = row(r0, 0), B = row(r1, 1), m = r0.n, n = r1.n;
    for (let c = 0; c < 4; c++) {
      let i = 0, j = 0; const a = c * (m + 1), b = c * (n + 1);
      while (i < m || j < n) {
        if (j >= n || (i < m && (i + 0.5) / m <= (j + 0.5) / n)) { this.tri(A[a + i], A[a + i + 1], B[b + j]); i++; }
        else { this.tri(A[a + i], B[b + j], B[b + j + 1]); j++; }
      }
      this.tri(A[a + m], A[a + m + 1], B[b + n]); this.tri(A[a + m + 1], B[b + n + 1], B[b + n]);
    }
  }
  // a flat lid on a ring, split along the diagonal that keeps the warped lid low in the middle
  cap(r, up, uv) {
    const i = r.map(q => this.v(q.p, [0, up, 0], uv(0, 0, ...q.p))), n = r.n;
    const s = c => i[c * (n + 1)], e = c => i[c * (n + 1) + n];
    for (let c = 0; c < 4; c++) for (let k = 1; k < n; k++) this.tri(s(c), i[c * (n + 1) + k], i[c * (n + 1) + k + 1]);
    this.tri(s(1), e(0), s(0)); this.tri(s(1), s(0), e(3)); this.tri(s(1), e(3), s(3));
    this.tri(s(1), s(3), e(1)); this.tri(e(1), s(3), e(2)); this.tri(e(1), e(2), s(2));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

// ---- where things lie in the texture (the detailed model's places, plus the lid's underside and the clips) ----
const px = (x, y) => [x / W, 1 - y / W];
const reg = (x0, y0, x1, y1) => (a, b) => px(x0 + a * (x1 - x0), y1 - b * (y1 - y0));
const MISC = reg(0, 163, 1024, 257), INNER = reg(0, 263, 1024, 416), LIDWALL = reg(0, 883, 1024, 937);
const miscFlat = (a, t, x, y, z) => MISC((x + 0.34) / 0.68, (z + 0.23) / 0.46);
const innerFlat = (a, t, x, y, z) => INNER((x + 0.3) / 0.6, (z + 0.2) / 0.4);
const lidTop = (a, t, x, y, z) => px((x + 0.34) * 1000, 420 + (z + 0.23) * 1000);
const lidUnder = (a, t, x, y, z) => px(686 + (z + 0.23) / 0.46 * 332, 426 + (x + 0.34) / 0.68 * 448);

// ---- the tub's wall: eight pieces, four flat and four corners, each laid out in its true tapering shape ----
const FOOT = ring(0.275, 0.167, 0.014, 0.031, 2), TOP = ring(0.322, 0.210, 0.288, 0.038, 2);
function wallPieces() {
  const ct = cumOf(TOP), cb = cumOf(FOOT), tot = ct[12], out = [];
  for (let c = 0; c < 4; c++) for (const [i, j] of [[c * 3, c * 3 + 2], [c * 3 + 2, c * 3 + 3]])
    out.push({ i, j, x0: (1 - ct[j] / tot) * W, x1: (1 - ct[i] / tot) * W, ratio: (cb[j] - cb[i]) / (ct[j] - ct[i]) });
  return out;
}
function straighten(c, g) {
  const s = document.createElement("canvas"); s.width = W; s.height = 160;
  s.getContext("2d").drawImage(c, 0, 0);
  for (const w of wallPieces()) for (let y = 0; y < 160; y++) {
    const k = 1 - (1 - w.ratio) * (y + 0.5) / 160, mid = (w.x0 + w.x1) / 2;
    const a = Math.max(0, w.x0 - 1), b = Math.min(W, w.x1 + 1);
    g.drawImage(s, a, y, b - a, 1, mid + (a - mid) * k, y, (b - a) * k, 1);
  }
}
function addWall(m) {
  const dy = TOP.y - FOOT.y, dh = TOP.hx - FOOT.hx;
  for (const w of wallPieces()) {
    const mid = (w.x0 + w.x1) / 2, rows = [[], []];
    for (let i = w.i; i <= w.j; i++) [FOOT, TOP].forEach((r, t) => {
      const q = r[i % 12], f = (i - w.i) / (w.j - w.i), x = w.x1 + (w.x0 - w.x1) * f;
      rows[t].push(m.v(q.p, [dy * Math.cos(q.a), -dh, dy * Math.sin(q.a)], px(t ? x : mid + (x - mid) * w.ratio, t ? 0 : 160)));
    });
    for (let k = 0; k + 1 < rows[0].length; k++) {
      m.tri(rows[0][k], rows[0][k + 1], rows[1][k]); m.tri(rows[0][k + 1], rows[1][k + 1], rows[1][k]);
    }
  }
}

// ---- paint that stands in for shape ----
function paintRibs(g) {
  [560, 650, 740].forEach(y => {
    g.fillStyle = "rgba(60,45,10,0.22)"; g.fillRect(90, y - 13, 500, 5);
    g.fillStyle = "rgba(255,240,170,0.30)"; g.fillRect(90, y - 1, 500, 2);
  });
}
function paintUnder(g, dabs) {
  g.fillStyle = "#b39424"; g.fillRect(680, 420, 344, 460);
  dabs(682, 420, 338, 456, "#dfcb6a", 900, 0.2, 4);
  dabs(682, 420, 338, 456, "#5e4a14", 1800, 0.28, 5);
  g.strokeStyle = "rgba(60,45,15,0.5)"; g.lineWidth = 5; g.strokeRect(712, 452, 280, 396);
}
function paintClip(g, dabs) {
  // the front of a clip, 1 px to the mm, then a plain patch for its other faces
  g.fillStyle = "#1b1b1c"; g.fillRect(0, 940, 200, 84);
  dabs(0, 940, 196, 80, "#46474a", 260, 0.3, 3);
  dabs(0, 940, 196, 80, "#000", 220, 0.4, 3);
  for (let x = 8; x < 72; x += 11) { g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x, 953, 3, 58); }
  g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(2, 949, 72, 2);
  g.fillStyle = "rgba(140,142,146,0.35)"; g.fillRect(2, 951, 72, 1); g.fillRect(2, 942, 72, 2);
  g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, 1012, 76, 2);
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const R = rng(11);
  g.fillStyle = "#101010";
  g.fillRect(0, 0, W, W);
  const dabs = (x0, y0, w, h, col, n, amax, sz) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = R() * amax;
      g.fillStyle = col;
      g.fillRect(x0 + R() * w, y0 + R() * h, sz * (0.4 + R()), sz * (0.4 + R()));
    }
    g.globalAlpha = 1;
  };
  const N = 16, K = 4, cum = cumOf(ring(0.322, 0.21, 0, 0.04, 3)), tot = cum[N];
  const cornerX = [0, 1, 2, 3].map(c => (1 - (cum[c * K + 1] + cum[c * K + 2]) / 2 / tot) * W);
  const frontX = (1 - (cum[K - 1] + cum[K]) / 2 / tot) * W;

  // body wall strip
  let gr = g.createLinearGradient(0, 0, 0, 160);
  gr.addColorStop(0, "#2d2e30"); gr.addColorStop(0.5, "#202123"); gr.addColorStop(1, "#141415");
  g.fillStyle = gr; g.fillRect(0, 0, W, 160);
  dabs(0, 0, W, 160, "#4a4b4e", 2500, 0.25, 3);
  dabs(0, 0, W, 160, "#000", 2500, 0.35, 3);
  for (let i = 0; i < 64; i++) { // moulded vertical ribs
    const x = i * W / 64;
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x, 26, 4, 118);
    g.fillStyle = "rgba(120,122,126,0.22)"; g.fillRect(x + 4, 26, 2, 118);
  }
  g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(0, 18, W, 5); g.fillRect(0, 148, W, 4);
  g.fillStyle = "rgba(120,122,126,0.25)"; g.fillRect(0, 23, W, 2);
  dabs(0, 120, W, 40, "#4a3a2a", 700, 0.3, 6);
  // front moulded print
  g.font = "bold 40px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "rgba(150,152,156,0.45)"; g.fillText("HALDEN  60 L", frontX, 89);
  // corner scuffs
  cornerX.forEach(x => {
    for (let i = 0; i < 60; i++) {
      const xx = x + (R() - 0.5) * 44, top = R() < 0.5;
      g.globalAlpha = 0.1 + R() * 0.2; g.strokeStyle = "#8a8c8e"; g.lineWidth = 1 + R() * 2;
      g.beginPath(); const y0 = top ? 22 + R() * 30 : 100 + R() * 55;
      g.moveTo(xx, y0); g.lineTo(xx + (R() - 0.5) * 4, y0 + (top ? 1 : -1) * (10 + R() * 30)); g.stroke();
    }
    g.globalAlpha = 1;
  });
  dabs(0, 140, W, 20, "#7c7e80", 300, 0.3, 4);

  // misc strip (foot, lip, clips, underside)
  g.fillStyle = "#1b1b1c"; g.fillRect(0, 160, W, 100);
  dabs(0, 160, W, 100, "#46474a", 1500, 0.3, 3);
  dabs(0, 160, W, 100, "#000", 1200, 0.4, 3);
  cornerX.forEach(x => dabs(x - 30, 160, 60, 100, "#8b8d90", 220, 0.4, 4));
  dabs(0, 160, W, 100, "#6c6e70", 250, 0.25, 4);
  dabs(0, 230, W, 30, "#4a3a2a", 300, 0.3, 5);

  // inside
  g.fillStyle = "#0a0a0b"; g.fillRect(0, 260, W, 160);
  dabs(0, 260, W, 160, "#2a2219", 2200, 0.35, 8);
  dabs(0, 260, W, 160, "#3a3a38", 900, 0.2, 4);
  dabs(0, 260, W, 160, "#000", 1500, 0.4, 5);

  // lid top
  g.fillStyle = "#c4a42a"; g.fillRect(0, 420, 680, 460);
  dabs(0, 420, 680, 460, "#dfcb6a", 3500, 0.2, 4);
  dabs(0, 420, 680, 460, "#8d7418", 3500, 0.22, 4);
  dabs(0, 420, 680, 460, "#e6dcae", 300, 0.18, 14);
  // recess edge grime
  g.strokeStyle = "rgba(70,55,20,0.5)"; g.lineWidth = 7;
  g.strokeRect(53, 476, 574, 348);
  g.strokeStyle = "rgba(240,225,150,0.35)"; g.lineWidth = 3;
  g.strokeRect(34, 456, 612, 388);
  dabs(54, 478, 572, 30, "#3d3015", 500, 0.3, 6);
  dabs(54, 790, 572, 34, "#3d3015", 500, 0.3, 6);
  // the shadows beside the ribs
  [560, 650, 740].forEach(y => { g.fillStyle = "rgba(60,45,10,0.3)"; g.fillRect(90, y + 8, 500, 7); });
  paintRibs(g);
  // print
  g.font = "bold 34px Arial"; g.fillStyle = "rgba(100,80,20,0.65)";
  g.fillText("HALDEN  60 L", 340, 606);
  g.font = "18px Arial"; g.fillText("STACK  ONLY  WITH  LID  ON", 340, 700);
  // corner scuffs on lid
  [[22, 440], [658, 440], [22, 860], [658, 860]].forEach(([x, y]) => {
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.15 + R() * 0.4; g.strokeStyle = R() < 0.5 ? "#8b8777" : "#3b3626";
      g.lineWidth = 1 + R() * 2; g.beginPath();
      const xx = x + (R() - 0.5) * 70, yy = y + (R() - 0.5) * 50;
      g.moveTo(xx, yy); g.lineTo(xx + (R() - 0.5) * 24, yy + (R() - 0.5) * 24); g.stroke();
    }
    g.globalAlpha = 1;
  });
  // crack at the lifted corner
  g.strokeStyle = "rgba(40,30,10,0.85)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(642, 870); g.lineTo(618, 838); g.lineTo(626, 806); g.lineTo(598, 776); g.lineTo(604, 752); g.stroke();
  g.strokeStyle = "rgba(240,225,150,0.5)"; g.lineWidth = 1;
  g.beginPath(); g.moveTo(644, 868); g.lineTo(620, 836); g.lineTo(628, 804); g.lineTo(600, 774); g.stroke();

  // lid wall strip
  g.fillStyle = "#bd9d27"; g.fillRect(0, 880, W, 60);
  dabs(0, 880, W, 60, "#dfcb6a", 800, 0.2, 3);
  dabs(0, 880, W, 60, "#7a6216", 800, 0.3, 3);
  cornerX.forEach(x => dabs(x - 30, 880, 60, 60, "#8b8777", 160, 0.4, 4));
  dabs(0, 925, W, 15, "#4a3a2a", 250, 0.35, 4);

  straighten(c, g);
  paintUnder(g, dabs);
  paintClip(g, dabs);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- clips: `s` is the end of the lid, z the middle of the clip ----
const clipFront = (z, y) => px(37 + z * 1000, 942 + (0.361 - y) * 1000);
const clipSide = (a, b) => px(100 + a * 1000, 946 + b * 1000);
function addClip(m, s, z) {
  // a block sunk in the lid's edge, its foot hooked in under the tub's lip
  const prof = [[0.3345, 0.354], [0.3475, 0.354], [0.3475, 0.282], [0.3305, 0.284]], h = 0.035;
  const at = (q, w) => [s * q[0], q[1], z + w];
  const quad = (k, l, n, uv) => m.face([at(prof[k], -h), at(prof[k], h), at(prof[l], h), at(prof[l], -h)], n, uv);
  const plain = d => [clipSide(0, 0), clipSide(0.07, 0), clipSide(0.07, d), clipSide(0, d)];
  quad(1, 2, [s, 0, 0], [clipFront(-h, 0.354), clipFront(h, 0.354), clipFront(h, 0.282), clipFront(-h, 0.282)]);
  quad(0, 1, [0, 1, 0], plain(0.013));
  quad(2, 3, [-s * 0.1, -1, 0], plain(0.017));
  quad(3, 0, [-s, 0, 0], plain(0.066));
  for (const e of [-1, 1]) m.face(prof.map(q => at(q, e * h)), [0, 0, e], prof.map(q => clipSide(q[0] - 0.326, 0.361 - q[1])));
  // the narrower tab on top: a low ridge
  const t = 0.025, o = [0.3485, 0.354], r = [0.3435, 0.361], i = [0.335, 0.354];
  const strip = d => [clipSide(0.01, 0), clipSide(0.06, 0), clipSide(0.06, d), clipSide(0.01, d)];
  m.face([at(o, -t), at(o, t), at(r, t), at(r, -t)], [s, 0.5, 0], strip(0.008));
  m.face([at(i, -t), at(i, t), at(r, t), at(r, -t)], [-s * 0.25, 1, 0], strip(0.014));
  for (const e of [-1, 1]) m.face([at(o, e * t), at(r, e * t), at(i, e * t)], [0, 0, e], [clipSide(0, 0.008), clipSide(0.005, 0), clipSide(0.018, 0.008)]);
}
// The sunk panel is two flat planes, folded along one diagonal. Each rib is a low ridge standing on them.
function panelY(x, z) {
  const u = x / 0.288, v = z / 0.176, a = 0.0011, b = 0.0149, c = u + v > 0 ? 0.0231 : 0.0093;
  return 0.343 + (u + v > 0 ? c + (a - c) * (1 - u) / 2 + (b - c) * (1 - v) / 2 : c + (b - c) * (1 + u) / 2 + (a - c) * (1 + v) / 2);
}
function addRib(m, z) {
  const L = 0.25, w = 0.012, P = (x, dz, h) => [x, panelY(x, z) + h, z + dz], uv = p => lidTop(0, 0, ...p);
  const ridge = [P(-L, 0, 0.008), P(L, 0, 0.008)];
  for (const e of [-1, 1]) {
    const q = [P(-L, e * w, -0.005), P(L, e * w, -0.005), ridge[1], ridge[0]];
    m.face(q, [0, 0.62, e * 0.78], q.map(uv));
    const t = [P(e * L, -w, -0.005), P(e * L, w, -0.005), P(e * L, 0, 0.008)];
    m.face(t, [e, 0.2, 0], t.map(uv));
  }
}
function addStub(m, s, z) {
  // what is left of a snapped clip: its top bar and two broken legs
  const out = 0.3475, a = 0.034, b = 0.022;
  const F = (y, dz, x = out) => [s * x, y, z + dz], uvF = q => clipFront(q[2] - z, q[1]);
  const front = q => m.face(q, [s, 0, 0], q.map(uvF));
  const side = (q, n) => m.face(q, n, q.map(p => clipSide(Math.abs(p[0]) - 0.326, 0.361 - p[1])));
  const wide = (q, n) => m.face(q, n, q.map(p => clipSide(p[2] - z + a, Math.abs(p[0]) - 0.326)));
  const T = 0.356, B = 0.346, L = 0.334, R = 0.328;
  front([F(T, -a), F(T, -b), F(L, -b), F(L + 0.003, -a)]);
  front([F(T, -b), F(T, b), F(B, b), F(B, -b)]);
  front([F(T, b), F(T, a), F(R, a), F(R + 0.004, b)]);
  wide([F(T, -a), F(T, a), F(0.347, a, 0.329), F(0.347, -a, 0.329)], [-s * 0.45, 0.9, 0]);
  side([F(T, -a), F(L + 0.003, -a), F(L + 0.003, -a, 0.334), F(0.347, -a, 0.329)], [0, 0, -1]);
  side([F(T, a), F(R, a), F(R, a, 0.334), F(0.347, a, 0.329)], [0, 0, 1]);
  side([F(B, -b), F(L, -b), F(L, -b, 0.334), F(B, -b, 0.329)], [0, 0, 1]);
  side([F(B, b), F(R + 0.004, b), F(R + 0.004, b, 0.334), F(B, b, 0.329)], [0, 0, -1]);
  wide([F(B, -b), F(B, b), F(B, b, 0.329), F(B, -b, 0.329)], [0, -1, 0]);
  wide([F(L + 0.003, -a), F(L, -b), F(L, -b, 0.334), F(L + 0.003, -a, 0.334)], [0, -1, 0]);
  wide([F(R + 0.004, b), F(R, a), F(R, a, 0.334), F(R + 0.004, b, 0.334)], [0, -1, 0]);
}

export default function make(step) {
  if (step === "under") return null;
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.6, metalness: 0 });

  // ---- tub ----
  const tub = new Mesh3();
  const under = ring(0.262, 0.155, 0, 0.029, 2);
  const lipLow = ring(0.335, 0.222, 0.294, 0.042, 3), lipTop = ring(0.335, 0.222, 0.312, 0.042, 3);
  const mouth = ring(0.313, 0.200, 0.312, 0.038, 2), floor = ring(0.262, 0.150, 0.012, 0.026, 1);
  tub.cap(under, -1, miscFlat);
  tub.band(under, FOOT, 1, MISC);
  addWall(tub);
  tub.band(TOP, lipLow, 1, MISC);
  tub.band(lipLow, lipTop, 1, MISC);
  tub.band(lipTop, mouth, 1, MISC);
  tub.band(mouth, floor, 1, INNER);
  tub.cap(floor, 1, innerFlat);

  // ---- lid ----
  const lid = new Mesh3();
  const edge = ring(0.335, 0.222, 0.313, 0.042, 3), wallTop = ring(0.335, 0.222, 0.340, 0.042, 3);
  const rimOut = ring(0.322, 0.210, 0.355, 0.040, 3), rimIn = ring(0.296, 0.184, 0.355, 0.035, 2);
  const panel = ring(0.288, 0.176, 0.343, 0.030, 1), hollow = ring(0.302, 0.190, 0.337, 0.034, 1);
  lid.band(edge, wallTop, 1, LIDWALL);
  lid.band(wallTop, rimOut, 1, lidTop);
  lid.band(rimOut, rimIn, 1, lidTop);
  lid.band(rimIn, panel, 1, lidTop);
  lid.cap(panel, 1, lidTop);
  lid.band(edge, hollow, -1, lidUnder);
  lid.cap(hollow, -1, lidUnder);
  addClip(lid, -1, -0.11); addClip(lid, -1, 0.11); addClip(lid, 1, -0.11);
  addStub(lid, 1, 0.11);

  // warped: one end up, and one corner of it higher still
  for (let i = 0; i < lid.pos.length; i += 3) {
    const nx = Math.max(-1, Math.min(1, lid.pos[i] / 0.335)), nz = Math.max(-1, Math.min(1, lid.pos[i + 2] / 0.222));
    lid.pos[i + 1] += 0.016 * (nx + 1) / 2 + 0.012 * Math.max(0, nx * nz);
  }
  for (const z of [-0.09, 0, 0.09]) addRib(lid, z);
  const lidGeo = lid.geometry();
  lidGeo.rotateY(0.03);
  lidGeo.translate(0.006, 0, -0.004);

  const group = new THREE.Group();
  for (const [name, geo] of [["tub", tub.geometry()], ["lid", lidGeo]]) {
    const mesh = new THREE.Mesh(geo, mat); mesh.name = name; group.add(mesh);
  }
  return group;
}
