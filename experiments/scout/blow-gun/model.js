import * as THREE from "three";

// Air blow gun, lying on its side. Drawn in side view (u forward, v up, y = thickness), in mm,
// then laid flat: u -> x, v -> -z, y stays up.

const S = 512;
const MID = 15; // middle of the 30 mm thickness

// ---------- texture areas (pixels) ----------
const TOP = { x: 0, y: 0, w: 300, h: 336, k: 3.1 };      // body face that shows
const BOT = { x: 310, y: 0, w: 202, h: 226, k: 2.08 };   // body face on the ground
const planar = (R, u, v) => [R.x + (u + 96) * R.k, R.y + (122 - v) * R.k];
const SIDE = { x: 0, y: 342, w: 512, h: 50 };
const NOZ = { x: 0, y: 398, w: 330, h: 36 };
const TIP = { x: 338, y: 398, w: 60, h: 36 };
const BORE = { x: 430, y: 420, r: 19 };
const COL = { x: 0, y: 442, w: 130, h: 32 };
const LEV = { x: 138, y: 442, w: 236, h: 32 };
const BRASS = { x: 0, y: 482, w: 250, h: 30 };
const BEND = { x: 278, y: 497, r: 13 };
const PAINT = { x: 384, y: 448, w: 60, h: 62 };
const BREAK = { x: 452, y: 448, w: 58, h: 62 };

// ---------- paint ----------
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  const BLUE = "#495764", STEEL = "#6f6d68", LSTEEL = "#77746e", BRS = "#7a6944";
  const fill = (R, col) => { g.fillStyle = col; g.fillRect(R.x, R.y, R.w, R.h); };
  g.fillStyle = BLUE; g.fillRect(0, 0, S, S);
  fill(NOZ, STEEL); fill(TIP, STEEL); fill(COL, "#6a6863"); fill(LEV, LSTEEL);
  fill(BRASS, BRS);
  g.fillStyle = BRS; g.fillRect(BEND.x - 16, BEND.y - 15, 32, 30);
  g.fillStyle = STEEL; g.fillRect(BORE.x - 22, BORE.y - 22, 44, 44);
  fill(BREAK, "#5b6670");

  // soft dabs [x, y, r, alpha], summed in floating point so that stacked faint ones leave no weave
  const stamp = (dabs, rgb, clip = { x: 0, y: 0, w: S, h: S }) => {
    const col = rgb.split(",").map(Number);
    const img = g.getImageData(clip.x, clip.y, clip.w, clip.h);
    const keep = new Float32Array(clip.w * clip.h).fill(1);
    for (const [cx, cy, r, a] of dabs) {
      const x0 = Math.max(0, Math.floor(cx - r - clip.x)), x1 = Math.min(clip.w, Math.ceil(cx + r - clip.x));
      const y0 = Math.max(0, Math.floor(cy - r - clip.y)), y1 = Math.min(clip.h, Math.ceil(cy + r - clip.y));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const d = Math.hypot(x + clip.x + 0.5 - cx, y + clip.y + 0.5 - cy) / r;
        if (d < 1) keep[y * clip.w + x] *= 1 - a * (1 - d);
      }
    }
    for (let i = 0; i < keep.length; i++)
      for (let c = 0; c < 3; c++) img.data[i * 4 + c] = img.data[i * 4 + c] * keep[i] + col[c] * (1 - keep[i]) + rnd() - 0.5;
    g.putImageData(img, clip.x, clip.y);
  };
  // many small faint dabs inside an ellipse: a soft, ragged film
  const film = (cx, cy, rx, ry, rgb, alpha, n, size = 4, clip) =>
    stamp(Array.from({ length: n }, () => [cx + gauss() * rx, cy + gauss() * ry, size * (0.5 + rnd()), alpha]), rgb, clip);

  // slow unevenness: faded and darker clouds, very soft
  for (const [rgb, alpha] of [["178,180,176", 0.065], ["20,22,26", 0.075]])
    stamp(Array.from({ length: 350 }, () => [rnd() * S, rnd() * S, 10 + rnd() * 26, alpha]), rgb);

  // one even soft film along a line, fading out at both ends
  const smear = (pts, wide, rgb, alpha, clip) => {
    const dabs = [];
    const len = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
    const total = len.reduce((a, b) => a + b, 0);
    let done = 0;
    for (let i = 0; i < len.length; i++) {
      for (let d = 0; d < len[i]; d += 1.2) {
        const f = d / len[i], end = Math.min(1, Math.sin(Math.PI * (done + d) / total) * 1.7);
        for (let j = 0; j < 4; j++) {
          const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f + gauss() * wide * 0.5;
          const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + gauss() * wide * 0.5;
          dabs.push([x, y, wide * (0.35 + rnd() * 0.5), alpha * end]);
        }
      }
      done += len[i];
    }
    stamp(dabs, rgb, clip);
  };

  const GRIME = "34,30,25", OIL = "40,34,26", RUST = "99,72,52", RUSTD = "84,60,45";

  // ----- body faces -----
  for (const R of [TOP, BOT]) {
    const P = (u, v) => planar(R, u, v);
    const k = R.k;
    const clip = { x: R.x, y: R.y, w: R.w, h: R.h };
    // grip panel: a shallow moulded pad with cross ribs
    const panel = [[-62, 84], [-48, 76], [-56, 56], [-68, 30], [-84, 35], [-76, 58], [-68, 80]];
    const path = () => {
      g.beginPath();
      const m = (i) => {
        const a = panel[i % panel.length], b = panel[(i + 1) % panel.length];
        return P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      };
      g.moveTo(...m(0));
      for (let i = 1; i <= panel.length; i++) g.quadraticCurveTo(...P(...panel[i % panel.length]), ...m(i));
      g.closePath();
    };
    g.save();
    path(); g.fillStyle = "rgba(24,29,36,0.22)"; g.fill();
    g.lineWidth = 1.1 * k; g.strokeStyle = "rgba(18,22,28,0.45)"; path(); g.stroke();
    g.translate(0.8 * k, 0.8 * k);
    g.lineWidth = 0.6 * k; g.strokeStyle = "rgba(160,170,178,0.30)"; path(); g.stroke();
    g.restore();
    g.save(); path(); g.clip();
    g.lineCap = "round";
    const ax = 0.37, av = 0.93; // grip axis
    for (let i = 0; i < 6; i++) {
      const s = 38 + i * 8;
      const cu = -76 + (s - 30) * ax * 0.98, cv = 30 + (s - 30) * av * 0.98;
      for (const [off, col, lw] of [[0, "rgba(16,20,26,0.55)", 1.7], [-1.5, "rgba(164,174,182,0.36)", 1.0]]) {
        g.strokeStyle = col; g.lineWidth = lw * k;
        g.beginPath();
        g.moveTo(...P(cu - av * 8 + ax * off, cv + ax * 8 + av * off));
        g.lineTo(...P(cu + av * 8 + ax * off, cv - ax * 8 + av * off));
        g.stroke();
      }
    }
    g.restore();

    // moulding line round the barrel
    g.lineCap = "round";
    for (const [dv, col, lw] of [[0, "rgba(17,22,28,0.45)", 0.9], [-0.9, "rgba(165,175,182,0.30)", 0.6]]) {
      g.strokeStyle = col; g.lineWidth = lw * k;
      g.beginPath(); g.moveTo(...P(-66, 98 + dv)); g.quadraticCurveTo(...P(-40, 95.5 + dv), ...P(-23, 97 + dv)); g.stroke();
    }

    // lever pivot pin and a case screw
    for (const [u, v, r, slot] of [[-15.5, 95.5, 3.6, false], [-62, 108, 3.2, true]]) {
      const [x, y] = P(u, v), rr = r * k;
      g.fillStyle = "rgba(18,22,28,0.65)";
      g.beginPath(); g.arc(x, y, rr + 0.9 * k, 0, 7); g.fill();
      const gr = g.createLinearGradient(x - rr, y - rr, x + rr, y + rr);
      gr.addColorStop(0, "#918e87"); gr.addColorStop(1, "#4c4a46");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
      if (slot) {
        g.strokeStyle = "rgba(28,26,24,0.85)"; g.lineWidth = 1.1 * k;
        g.beginPath(); g.moveTo(x - rr * 0.7, y + rr * 0.45); g.lineTo(x + rr * 0.7, y - rr * 0.45); g.stroke();
      }
    }

    // grime by the lever: under the barrel and down the front of the grip
    smear([[-6, 91], [-20, 90], [-35, 85.5], [-44.5, 73], [-52.5, 55], [-59.5, 38]].map(([u, v]) => P(u, v)), 6 * k, GRIME, 0.065, clip);
    // brown film where the nozzle goes in
    film(...P(-3, 103), 9 * k, 11 * k, RUST, 0.22, 260, 2.3 * k, clip);
    film(...P(-4, 101), 4 * k, 9 * k, RUSTD, 0.22, 120, 1.8 * k, clip);
  }

  // print, on the showing face only
  {
    const [x, y] = planar(TOP, -41, 107.5);
    g.save();
    g.translate(x, y);
    g.fillStyle = "rgba(190,184,165,0.82)";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 23px Arial, Helvetica, sans-serif";
    g.fillText("MAX 8 BAR", 0, 0, 132);
    g.restore();
    film(x + 36, y + 2, 24, 7, "73,87,100", 0.17, 60, 4);
  }

  // ----- side band: arc length from the front-bottom corner, clockwise round the outline -----
  const L = perimeter();
  const at = (s) => SIDE.x + (s / L.total) * SIDE.w;
  const cy = SIDE.y + SIDE.h / 2;
  // parting line along the middle
  g.fillStyle = "rgba(18,22,28,0.26)"; g.fillRect(SIDE.x, cy - 1, SIDE.w, 1.6);
  g.fillStyle = "rgba(165,175,182,0.16)"; g.fillRect(SIDE.x, cy + 0.8, SIDE.w, 1.1);
  film(at(0) + 20, cy, 17, 20, RUST, 0.13, 190, 6, SIDE);
  // grime down the grip front and under the barrel
  smear([[at(L.s[10]), cy], [at(L.total) - 6, cy]], 16, GRIME, 0.052, SIDE);

  // ----- nozzle: x runs from the body (0) to the tip -----
  const nx = (t) => NOZ.x + t * NOZ.w;
  film(nx(0.02), NOZ.y + 18, 46, 30, RUST, 0.24, 520, 5, NOZ);
  film(nx(0.0), NOZ.y + 18, 20, 30, RUSTD, 0.24, 200, 4, NOZ);
  film(nx(0.22), NOZ.y + 18, 40, 26, RUST, 0.11, 160, 5, NOZ);
  // tip: a step line and a dark mouth
  g.fillStyle = "rgba(30,28,26,0.5)"; g.fillRect(TIP.x, TIP.y, 9, TIP.h);
  g.fillStyle = "rgba(160,156,146,0.35)"; g.fillRect(TIP.x + 14, TIP.y, 4, TIP.h);
  film(TIP.x + 8, TIP.y + 18, 8, 22, GRIME, 0.14, 60, 4, TIP);
  g.fillStyle = "#59554f"; g.beginPath(); g.arc(BORE.x, BORE.y, BORE.r, 0, 7); g.fill();
  g.fillStyle = "#7d7a73"; g.beginPath(); g.arc(BORE.x, BORE.y, BORE.r * 0.86, 0, 7); g.fill();
  const bore = g.createRadialGradient(BORE.x, BORE.y, 0, BORE.x, BORE.y, BORE.r * 0.62);
  bore.addColorStop(0, "#1b1916"); bore.addColorStop(0.75, "#24211d"); bore.addColorStop(1, "rgba(52,48,43,0)");
  g.fillStyle = bore; g.beginPath(); g.arc(BORE.x, BORE.y, BORE.r * 0.62, 0, 7); g.fill();

  // collar: grip flats and a brown film
  for (let x = COL.x + 4; x < COL.x + COL.w; x += 9) {
    g.fillStyle = "rgba(30,28,25,0.38)"; g.fillRect(x, COL.y + 6, 2.4, COL.h - 9);
    g.fillStyle = "rgba(170,165,154,0.22)"; g.fillRect(x + 2.6, COL.y + 6, 1.8, COL.h - 9);
  }
  film(COL.x + 65, COL.y + 16, 90, 20, RUST, 0.2, 420, 5, COL);
  film(COL.x + 65, COL.y + 28, 80, 7, RUSTD, 0.22, 160, 4, COL);

  // lever: x runs from the pivot (0) to the tip; y is round the bar
  for (let y = 4; y <= 28; y += 8) {
    smear([[LEV.x - 20, LEV.y + y], [LEV.x + 90, LEV.y + y]], 9, OIL, 0.06, LEV);
    smear([[LEV.x + 50, LEV.y + y], [LEV.x + 250, LEV.y + y]], 8, GRIME, 0.028, LEV);
  }
  for (let i = 1; i < 4; i++) { // the four long edges of the bar
    g.fillStyle = "rgba(170,166,156,0.14)"; g.fillRect(LEV.x, LEV.y + i * 8 - 1, LEV.w, 1.6);
  }

  // brass fitting: dull, a turned groove and tarnish at the grip
  film(BRASS.x + 6, BRASS.y + 15, 40, 22, "70,52,32", 0.2, 200, 5, BRASS);
  film(BRASS.x + 130, BRASS.y + 15, 90, 20, "92,88,56", 0.12, 180, 7, BRASS);
  for (const x of [52, 178]) {
    g.fillStyle = "rgba(38,30,18,0.5)"; g.fillRect(BRASS.x + x, BRASS.y, 4, BRASS.h);
    g.fillStyle = "rgba(190,172,128,0.32)"; g.fillRect(BRASS.x + x + 4, BRASS.y, 3, BRASS.h);
  }
  g.strokeStyle = "rgba(38,30,18,0.55)"; g.lineWidth = 3;
  g.beginPath(); g.arc(BEND.x, BEND.y, BEND.r * 0.55, 0, 7); g.stroke();
  g.fillStyle = "#211c14"; g.beginPath(); g.arc(BEND.x, BEND.y, BEND.r * 0.36, 0, 7); g.fill();

  // broken ends: a fine dull fracture
  for (let i = 0; i < 260; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(130,138,144,0.18)" : "rgba(30,36,44,0.2)";
    g.fillRect(BREAK.x + rnd() * BREAK.w, BREAK.y + rnd() * BREAK.h, 2 + rnd() * 3, 2 + rnd() * 3);
  }

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const cell = new Float32Array(S * S);
  for (let i = 0; i < cell.length; i++) cell[i] = rnd() - 0.5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x;
    const n = cell[i] * 0.6 + cell[(y >> 1) * S + (x >> 1)] * 0.7;
    const f = 1 + n * 0.1;
    d[i * 4] *= f; d[i * 4 + 1] *= f; d[i * 4 + 2] *= f;
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- body outline (counter-clockwise in side view): u, v, half thickness, hard corner ----------
const OUT = [
  [-4, 91, 12, 1],     // 0 front bottom
  [-3, 115, 12, 1],    // 1 front top
  [-14, 119, 15],      // 2
  [-57, 119, 15],      // 3
  [-69, 113.5, 14],    // 4
  [-73.5, 102, 13.5],  // 5
  [-70, 88, 12],       // 6 web of the hand
  [-81, 62, 15],       // 7 palm swell
  [-93, 27, 13.5, 1],  // 8 heel
  [-68, 18, 13.5, 1],  // 9 toe
  [-61, 35, 14],       // 10
  [-53, 55, 15],       // 11
  [-45, 74, 13],       // 12
  [-36, 86, 12.5],     // 13
  [-20, 89.5, 13.5],   // 14
];
const FACES = [
  [8, 9, 10], [7, 8, 10], [7, 10, 11], [6, 7, 11], [6, 11, 12], [6, 12, 13],
  [14, 0, 1], [14, 1, 2], [14, 2, 3], [13, 14, 3], [13, 3, 4], [13, 4, 5], [13, 5, 6],
];

function perimeter() {
  const s = [0];
  // walked from point 0 upwards, the same order as OUT
  for (let i = 1; i <= OUT.length; i++) {
    const a = OUT[i - 1], b = OUT[i % OUT.length];
    s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return { s, total: s[OUT.length] };
}

// ---------- geometry helpers ----------
class Buf {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // each vertex: { p: [u, v, y], n: [nu, nv, ny], t: [px, py] }
  tri(a, b, c) {
    const e = [0, 1, 2].map((i) => b.p[i] - a.p[i]), f = [0, 1, 2].map((i) => c.p[i] - a.p[i]);
    const nn = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const d = [0, 1, 2].reduce((s, i) => s + nn[i] * (a.n[i] + b.n[i] + c.n[i]), 0);
    for (const q of d < 0 ? [a, c, b] : [a, b, c]) {
      this.p.push(q.p[0] / 1000, q.p[2] / 1000, -q.p[1] / 1000);
      const l = Math.hypot(...q.n) || 1;
      this.n.push(q.n[0] / l, q.n[2] / l, -q.n[1] / l);
      this.t.push(q.t[0] / S, 1 - q.t[1] / S);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}

function body(buf) {
  const N = OUT.length, B = 5;
  const per = perimeter();
  const en = OUT.map((a, i) => { // outward normal of edge i -> i+1
    const b = OUT[(i + 1) % N];
    const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv);
    return [dv / l, -du / l];
  });
  const vn = OUT.map((a, i) => {
    const p = en[(i + N - 1) % N], q = en[i];
    const x = p[0] + q[0], y = p[1] + q[1], l = Math.hypot(x, y);
    const n = [x / l, y / l];
    const c = Math.max(0.6, n[0] * q[0] + n[1] * q[1]);
    return { n, k: 1 / c };
  });
  const inset = OUT.map((a, i) => [a[0] - vn[i].n[0] * B * vn[i].k, a[1] - vn[i].n[1] * B * vn[i].k]);

  const face = (i, up) => {
    const [u, v] = inset[i], w = OUT[i][2];
    return { p: [u, v, MID + up * w], n: [0, 0, up], t: planar(up > 0 ? TOP : BOT, u, v) };
  };
  for (const [a, b, c] of FACES) for (const up of [1, -1]) buf.tri(face(a, up), face(b, up), face(c, up));

  const rim = (i, up, edge) => {
    const [u, v, w, hard] = OUT[i];
    const n = hard ? en[edge] : vn[i].n;
    return { u, v, y: MID + up * (w - B), n: [n[0], n[1], 0] };
  };
  for (let e = 0; e < N; e++) {
    const i = e, j = (e + 1) % N;
    for (const up of [1, -1]) {
      const R = up > 0 ? TOP : BOT;
      const a = rim(i, up, e), b = rim(j, up, e);
      const V = (r) => ({ p: [r.u, r.v, r.y], n: r.n, t: planar(R, r.u, r.v) });
      buf.quad(face(i, up), V(a), V(b), face(j, up));
    }
    const s0 = per.s[e], s1 = per.s[e + 1];
    const W = (r, s) => ({ p: [r.u, r.v, r.y], n: r.n, t: [SIDE.x + (s / per.total) * SIDE.w, SIDE.y + SIDE.h - 1 - (r.y / 30) * (SIDE.h - 2)] });
    buf.quad(W(rim(i, 1, e), s0), W(rim(i, -1, e), s0), W(rim(j, -1, e), s1), W(rim(j, 1, e), s1));
  }
}

// frames along a path in the side plane
function frames(path) {
  const dir = (a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv); return [du / l, dv / l]; };
  let len = 0;
  return path.map((p, i) => {
    if (i) len += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    const a = i ? dir(path[i - 1], p) : dir(p, path[i + 1]);
    const b = i < path.length - 1 ? dir(p, path[i + 1]) : a;
    const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
    const t = [x / l, y / l];
    return { p, t, s: [-t[1], t[0]], len };
  });
}

// round tube or turned profile: pts = [u, v, radius]
function round(buf, pts, sides, area, { u0 = 0, u1 = 1, hard = false } = {}) {
  const F = frames(pts);
  const total = F[F.length - 1].len;
  const vert = (i, k, n) => {
    const f = F[i], r = pts[i][2], a = (k / sides) * Math.PI * 2 + Math.PI / 2;
    const c = Math.cos(a), s = Math.sin(a);
    return {
      p: [f.p[0] + f.s[0] * c * r, f.p[1] + f.s[1] * c * r, MID + s * r],
      n: [f.s[0] * c * n[0] + f.t[0] * n[1], f.s[1] * c * n[0] + f.t[1] * n[1], s * n[0]],
      t: [area.x + (u0 + (u1 - u0) * (f.len / total)) * area.w, area.y + 1 + (k / sides) * (area.h - 2)],
    };
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const dl = F[i + 1].len - F[i].len, dr = pts[i + 1][2] - pts[i][2], l = Math.hypot(dl, dr);
    const own = [dl / l, -dr / l];
    for (let k = 0; k < sides; k++) {
      // steep steps get their own hard normals
      const step = hard || Math.abs(dr) > 0.5 * dl;
      const na = step ? own : [1, 0];
      buf.quad(vert(i, k, na), vert(i + 1, k, na), vert(i + 1, k + 1, na), vert(i, k + 1, na));
    }
  }
  return F;
}

// flat end of a round part; dish > 0 pushes a middle point inwards
function cap(buf, f, r, sides, disc, dish = 0) {
  const vert = (k) => {
    const a = (k / sides) * Math.PI * 2 + Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    return {
      p: [f.p[0] + f.s[0] * c * r, f.p[1] + f.s[1] * c * r, MID + s * r],
      n: [f.t[0], f.t[1], 0],
      t: [disc.x + c * disc.r, disc.y - s * disc.r],
    };
  };
  if (dish) {
    const mid = { p: [f.p[0] - f.t[0] * dish, f.p[1] - f.t[1] * dish, MID], n: [f.t[0], f.t[1], 0], t: [disc.x, disc.y] };
    for (let k = 0; k < sides; k++) buf.tri(vert(k), vert(k + 1), mid);
  } else {
    for (let k = 1; k < sides - 1; k++) buf.tri(vert(0), vert(k), vert(k + 1));
  }
}

// flat bar with real thickness: pts = [u, v, thickness, width]
function bar(buf, pts, area, endArea, slant = 0) {
  const F = frames(pts);
  const total = F[F.length - 1].len;
  const corner = (i, k) => {
    const [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k % 4];
    const f = F[i], th = pts[i][2] / 2, w = pts[i][3] / 2;
    const push = i === pts.length - 1 ? slant * a : 0;
    return [f.p[0] + f.s[0] * a * th + f.t[0] * push, f.p[1] + f.s[1] * a * th + f.t[1] * push, MID + b * w];
  };
  const faceN = (i, k) => {
    const f = F[i];
    return [[0, 0, 1], [-f.s[0], -f.s[1], 0], [0, 0, -1], [f.s[0], f.s[1], 0]][k];
  };
  const vert = (i, k, face) => ({
    p: corner(i, k), n: faceN(i, face),
    t: [area.x + 1 + (F[i].len / total) * (area.w - 2), area.y + ((face + (k - face)) / 4) * area.h],
  });
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < 4; k++)
      buf.quad(vert(i, k, k), vert(i + 1, k, k), vert(i + 1, k + 1, k), vert(i, k + 1, k));
  const last = pts.length - 1, f = F[last];
  const e = [0, 1, 2, 3].map((k) => ({
    p: corner(last, k), n: [f.t[0], f.t[1], 0],
    t: [endArea.x + [8, 8, 40, 40][k], endArea.y + [8, 40, 40, 8][k]],
  }));
  buf.quad(e[0], e[1], e[2], e[3]);
}

export default function make() {
  const map = paint();
  const painted = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.08 });
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.4 });

  // body and the two stubs of the hanging loop
  const b = new Buf();
  body(b);
  bar(b, [[-26.5, 117, 6.5, 9.5], [-26, 126, 6, 9], [-29.5, 132.5, 5.5, 9], [-35.5, 135, 5, 8.5]], PAINT, BREAK, 1.6);
  bar(b, [[-52, 117, 6.5, 9.5], [-52, 124, 6, 9], [-48.5, 129, 5.5, 8.5]], PAINT, BREAK, -1.4);

  // nozzle: collar, bent tube, small tip
  const n = new Buf();
  const col = round(n, [[-5.5, 103, 8.8], [8, 103, 8.8]], 8, COL);
  cap(n, col[1], 8.8, 8, { x: COL.x + 65, y: COL.y + 16, r: 13 });
  const kink = [47, 103], end = [103, 94.6];
  round(n, [[8, 103, 3.8], [kink[0], kink[1], 3.8], [end[0], end[1], 3.8]], 6, NOZ);
  const dl = Math.hypot(end[0] - kink[0], end[1] - kink[1]);
  const along = (d, r) => [end[0] + ((end[0] - kink[0]) / dl) * d, end[1] + ((end[1] - kink[1]) / dl) * d, r];
  const tip = round(n, [along(0, 3.8), along(2, 5.6), along(11.5, 4.9)], 6, TIP);
  cap(n, tip[2], 4.9, 6, BORE, 2.5);

  // curved lever, from inside the underside of the barrel
  const l = new Buf();
  bar(l, [[-15, 92, 6, 11], [-23.5, 80, 5.5, 10.5], [-28, 66, 5, 10], [-28.5, 54, 5, 10], [-24.5, 43, 5.5, 11]], LEV, { x: NOZ.x + 250, y: NOZ.y - 6 });

  // brass air fitting at the grip's foot: hex, neck, plug
  const a = new Buf();
  const c = [-80.5, 22.5], d = [-0.34, -0.94];
  const on = (s, r) => [c[0] + d[0] * s, c[1] + d[1] * s, r];
  const hex = round(a, [on(-0.5, 10.5), on(7.5, 10.5)], 6, BRASS, { u0: 0, u1: 0.18, hard: true });
  cap(a, hex[1], 10.5, 6, { x: BRASS.x + 100, y: BRASS.y + 15, r: 13 });
  // flat facets on the hex
  flatten(a, 0, 12);
  const plug = round(a, [on(7.5, 4.6), on(12.5, 4.6), on(14, 6.2), on(22, 5)], 8, BRASS, { u0: 0.22, u1: 0.95 });
  cap(a, plug[3], 5, 8, BEND);

  const parts = [b.mesh("body", painted), n.mesh("nozzle", metal), l.mesh("lever", metal), a.mesh("air fitting", metal)];

  // turn the working end a little to the viewer, then stand on y = 0, centred
  const turn = new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(-15));
  const box = new THREE.Box3();
  for (const m of parts) {
    m.geometry.applyMatrix4(turn);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const mid = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "blow gun";
  for (const m of parts) {
    m.geometry.translate(-mid.x, -box.min.y, -mid.z);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}

// give the first `count` triangles flat normals
function flatten(buf, from, count) {
  for (let t = from; t < from + count; t++) {
    const i = t * 9;
    const A = new THREE.Vector3().fromArray(buf.p, i), B = new THREE.Vector3().fromArray(buf.p, i + 3), C = new THREE.Vector3().fromArray(buf.p, i + 6);
    const nn = B.sub(A).cross(C.sub(A)).normalize();
    for (let k = 0; k < 3; k++) nn.toArray(buf.n, i + k * 3);
  }
}
