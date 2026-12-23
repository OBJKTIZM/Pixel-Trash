import * as THREE from "three";

// White school-glue bottle, junked. 65 x 40 x 165 mm. Two meshes: "body" and "cap".

const W = 512;
const BODY_H = 420; // body atlas: canvas rows 0..420, 3 px per mm of profile
const PXS = 3;
const CAP_W = 260;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// ---------- shape ----------
const D2R = Math.PI / 180;
const sup = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), 2 / p);
// t runs 0..360 from the back seam, left to right as seen from the front (t = 180)
const oval = (t, a, b, p) => {
  const th = (270 - t) * D2R;
  return [a * sup(Math.cos(th), p), b * sup(Math.sin(th), p)];
};

// arc length round the body, so print keeps its proportions
const ARC = (() => {
  const L = [0];
  let prev = oval(0, 0.0325, 0.02, 2.4);
  for (let i = 1; i <= 360; i++) {
    const q = oval(i, 0.0325, 0.02, 2.4);
    L.push(L[i - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
    prev = q;
  }
  return L;
})();
const PERIM = ARC[360] * 1000; // mm
const PXU = W / PERIM; // px per mm round the body
const arcU = (t) => {
  const i = Math.min(359, Math.floor(t));
  return (ARC[i] + (ARC[i + 1] - ARC[i]) * (t - i)) / ARC[360];
};

const uvPx = (px, py) => [px / W, 1 - py / W];

function ring(n, start, y, shape, uv) {
  // t values from 0 to 360, both ends of the seam included
  const step = 360 / n, ts = [];
  for (let t = start % step; t < 360 - 1e-6; t += step) ts.push(t);
  const seamOn = ts[0] < 1e-6;
  if (seamOn) ts.push(360);
  else ts.push(ts[0] + 360);
  return ts.map((t) => {
    const [x, z] = shape(((t % 360) + 360) % 360);
    return { t, p: [x, y, z], uv: uv(t) };
  });
}

function zipper(faces, lo, hi, g) {
  let i = 0, j = 0;
  while (i < lo.length - 1 || j < hi.length - 1) {
    const goLo = j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1].t <= hi[j + 1].t);
    if (goLo) { faces.push([g, lo[i], lo[i + 1], hi[j]]); i++; }
    else { faces.push([g, lo[i], hi[j + 1], hi[j]]); j++; }
  }
}

function disc(faces, r, g, up, uvOf) {
  const v = r.slice(0, -1).map((q) => ({ p: q.p, uv: uvOf(q.p) }));
  for (let i = 1; i < v.length - 1; i++) {
    faces.push(up ? [g, v[0], v[i], v[i + 1]] : [g, v[0], v[i + 1], v[i]]);
  }
}

// smooth inside a group, hard between groups
function geometry(faces, yOff = 0) {
  const key = (g, p) => g + ":" + p.map((c) => Math.round(c * 1e6)).join(",");
  const sums = new Map();
  const V = (p) => new THREE.Vector3(...p);
  for (const [g, ...v] of faces) {
    const P = v.map((q) => V(q.p));
    const n = new THREE.Vector3().subVectors(P[1], P[0]).cross(new THREE.Vector3().subVectors(P[2], P[0])).normalize();
    v.forEach((q, i) => {
      const e1 = P[(i + 1) % 3].clone().sub(P[i]), e2 = P[(i + 2) % 3].clone().sub(P[i]);
      const k = key(q.g || g, q.p);
      if (!sums.has(k)) sums.set(k, new THREE.Vector3());
      sums.get(k).addScaledVector(n, e1.angleTo(e2));
    });
  }
  const pos = [], nor = [], uv = [];
  for (const [g, ...v] of faces) {
    for (const q of v) {
      pos.push(q.p[0], q.p[1] - yOff, q.p[2]);
      const n = sums.get(key(q.g || g, q.p)).clone().normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(...q.uv);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

function bodyGeometry() {
  const faces = [];
  const bodyUV = (s) => (t) => uvPx(arcU(Math.min(t, 360)) * W, BODY_H - s * PXS);
  const wall = (t) => oval(t, 0.0325, 0.02, 2.4);
  const B = ring(12, 0, 0, wall, bodyUV(0));
  const D = ring(12, 0, 0.098, wall, bodyUV(98));
  const E = ring(12, 0, 0.1135, (t) => oval(t, 0.0266, 0.016, 2.25), bodyUV(115));
  const N = ring(7, 0, 0.1215, (t) => oval(t, 0.0108, 0.0108, 2), bodyUV(131));
  const M = ring(7, 0, 0.1275, (t) => oval(t, 0.0103, 0.0103, 2), bodyUV(139));

  // wall: plain all round, but the front is squeezed in round two sunk points
  const inFront = (a, b) => a.t >= 119 && b.t <= 241;
  for (let i = 0; i < B.length - 1; i++) {
    if (inFront(B[i], B[i + 1])) continue;
    faces.push(["wall", B[i], B[i + 1], D[i + 1]], ["wall", B[i], D[i + 1], D[i]]);
  }
  const at = (r, t) => r.find((q) => Math.abs(q.t - t) < 1e-3);
  // a trough squeezed across the middle: its fold falls between two lines of print.
  // The sunk points keep their columns' u, so the label only folds and never kinks sideways.
  const sunk = (t) => {
    const q = at(B, t);
    return {
      p: [q.p[0], 0.0508, q.p[2] - 0.006],
      uv: uvPx(arcU(t) * W, BODY_H - 50.8 * PXS),
    };
  };
  const L = sunk(150), C = sunk(180), R = sunk(210);
  const [b0, b1, b2, b3, b4] = [120, 150, 180, 210, 240].map((t) => at(B, t));
  const [d0, d1, d2, d3, d4] = [120, 150, 180, 210, 240].map((t) => at(D, t));
  // under the fold, and the two shoulders of the trough
  for (const tri of [[b1, b2, C], [b1, C, L], [b2, b3, R], [b2, R, C], [b0, b1, L], [b0, L, d0], [d0, L, d1], [b3, b4, R], [R, b4, d4], [R, d4, d3]]) {
    faces.push(["wall", ...tri]);
  }
  // over the fold: its own normals along the fold only
  const over = (q) => ({ ...q, g: "wall" });
  faces.push(["head", L, C, over(d2)], ["head", L, over(d2), over(d1)], ["head", C, R, over(d3)], ["head", C, over(d3), over(d2)]);

  zipper(faces, D, E, "wall");
  zipper(faces, E, N, "wall");
  zipper(faces, N, M, "neck");

  disc(faces, B, "base", false, (p) => uvPx(335 + p[0] * 2200, 466 - p[2] * 2000));
  disc(faces, M, "mouth", true, (p) => uvPx(466 + p[0] * 2800, 466 + p[2] * 2800));
  return geometry(faces);
}

// cap profile: s in mm from the cap's base, painted at 2.25 px per mm up from the atlas foot
const capPy = (s) => 510 - s * 1.95;
function capFaces() {
  const faces = [];
  const round = (r) => (t) => oval(t, r, r, 2);
  const uv = (s) => (t) => uvPx((t / 360) * CAP_W, capPy(s));
  const A = ring(10, 0, 0.127, round(0.0138), uv(0));
  const Bm = ring(10, 0, 0.139, round(0.013), uv(12));
  const C = ring(5, 0, 0.156, round(0.0052), uv(31));
  const T = ring(5, 0, 0.165, round(0.0039), uv(40));
  zipper(faces, A, Bm, "skirt");
  zipper(faces, Bm, C, "cone");
  zipper(faces, C, T, "tip");
  disc(faces, A, "under", false, (p) => uvPx(130 + p[0] * 600, 455 + p[2] * 600));
  disc(faces, T, "end", true, (p) => uvPx((180 / 360) * CAP_W + p[0] * 2500, capPy(43) + p[2] * 900));
  return faces;
}

// ---------- paint ----------
function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  return c;
}

// where the upright half plane at t cuts the cone's triangles, as atlas px
function meridian(faces, t) {
  const th = (270 - t) * D2R, c = Math.cos(th), sn = Math.sin(th);
  const lines = [];
  for (const [g, ...v] of faces) {
    if (g !== "cone") continue;
    const cut = [];
    for (let i = 0; i < 3; i++) {
      const a = v[i], b = v[(i + 1) % 3];
      const da = a.p[0] * sn - a.p[2] * c, db = b.p[0] * sn - b.p[2] * c;
      if (da >= 0 === db >= 0) continue;
      const f = da / (da - db);
      const mix = (m, n) => m + (n - m) * f;
      if (mix(a.p[0], b.p[0]) * c + mix(a.p[2], b.p[2]) * sn <= 0) continue;
      cut.push([mix(a.uv[0], b.uv[0]) * W, (1 - mix(a.uv[1], b.uv[1])) * W]);
    }
    if (cut.length === 2) lines.push(cut);
  }
  return lines;
}

function paint(capFaces) {
  const r = rng(7);
  const col = canvas(), x = col.getContext("2d", { willReadFrequently: true });
  const hgt = canvas(), h = hgt.getContext("2d", { willReadFrequently: true });
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, W, W);

  const dab = (ctx, px, py, rad, rgb, a, sx = 1) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sx, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rad);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    ctx.restore();
  };

  const PLASTIC = "201,196,177";
  x.fillStyle = `rgb(${PLASTIC})`;
  x.fillRect(0, 0, W, W);
  // slow unevenness
  for (let i = 0; i < 150; i++) {
    dab(x, r() * W, r() * W, 25 + r() * 55, r() < 0.6 ? "158,145,112" : "220,217,204", 0.14);
  }

  // ----- label, front and sides -----
  const LX = 92, LW = W - 184, LY = BODY_H - 83 * PXS, LH = 66 * PXS;
  const cx = W / 2;
  x.fillStyle = "#5a7a8e";
  x.fillRect(LX, LY, LW, LH);
  h.fillStyle = "rgb(140,140,140)";
  h.fillRect(LX, LY, LW, LH);
  for (let i = 0; i < 70; i++) {
    x.save();
    x.beginPath(); x.rect(LX, LY, LW, LH); x.clip();
    dab(x, LX + r() * LW, LY + r() * LH, 18 + r() * 34, r() < 0.5 ? "62,92,115" : "132,160,172", 0.2);
    x.restore();
  }
  // print, laid out in px at the true proportion
  const text = (str, px, py, size, fill, maxW, weight = "bold", face = "Arial Rounded MT Bold, Trebuchet MS, Arial, sans-serif") => {
    x.save();
    x.font = `${weight} ${size}px ${face}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillStyle = fill;
    const w = x.measureText(str).width;
    x.translate(px, py);
    x.scale((PXU / PXS) * Math.min(1, maxW / (w * (PXU / PXS))), 1);
    x.fillText(str, 0, 0);
    x.restore();
  };
  text("Mossby", cx, LY + 30, 46, "#e3decb", 180);
  x.fillStyle = "#ddd8c4";
  x.beginPath(); x.roundRect(cx - 100, LY + 57, 200, 76, 12); x.fill();
  text("SCHOOL", cx, LY + 79, 33, "#34536b", 180);
  text("GLUE", cx, LY + 113, 42, "#34536b", 180);
  // small print kept narrow, clear of the squeeze's side folds
  text("washable", cx, LY + 146, 19, "#dfdac7", 110, "bold", "Arial, sans-serif");
  text("dries clear", cx, LY + 165, 19, "#dfdac7", 115, "bold", "Arial, sans-serif");
  text("4 FL OZ", cx, LY + 184, 14, "#dfdac7", 100, "bold", "Arial, sans-serif");
  // back of the label, split by the seam
  for (const bx of [LX + 8, W - LX - 50]) {
    for (let i = 0; i < 9; i++) {
      x.fillStyle = "rgba(223,218,199,0.55)";
      x.fillRect(bx, LY + 30 + i * 9, 30 + r() * 12, 2.5);
    }
  }
  x.fillStyle = "#ddd8c4";
  x.fillRect(LX + 6, LY + 128, 40, 40);
  x.fillStyle = "#33373a";
  for (let px = LX + 10; px < LX + 42; px += 2 + Math.floor(r() * 3)) x.fillRect(px, LY + 132, r() < 0.4 ? 2 : 1, 32);

  // label edges rubbed white: faint dabs, heavier in stretches
  const rub = (px, py, nx, ny, along) => {
    const heavy = 0.5 + 0.5 * Math.sin(along * 0.043 + 1.3) * Math.sin(along * 0.017 + 0.4) + (r() - 0.5) * 0.25;
    const wear = Math.max(0, heavy - 0.3);
    const depth = 3 + wear * 16;
    for (let k = 0; k < 7; k++) {
      const d = r() * r() * depth - 2;
      const jx = px + nx * d + (r() - 0.5) * 5, jy = py + ny * d + (r() - 0.5) * 5;
      dab(x, jx, jy, 0.8 + r() * (1.6 + wear * 3), "203,198,180", 0.2 + r() * (0.3 + wear * 0.6));
    }
  };
  for (let a = 0; a <= LW; a += 2) { rub(LX + a, LY, 0, 1, a); rub(LX + a, LY + LH, 0, -1, a + 190); }
  for (let a = 0; a <= LH; a += 2) { rub(LX, LY + a, 1, 0, a + 410); rub(LX + LW, LY + a, -1, 0, a + 77); }
  for (const [px, py] of [[LX, LY + LH], [LX + LW, LY + LH], [LX + LW, LY], [cx + 68, LY + LH]]) {
    for (let i = 0; i < 45; i++) dab(x, px + (r() - 0.5) * 30, py + (r() - 0.5) * 20, 2 + r() * 4, "203,198,180", 0.35);
  }

  // creases left by the squeeze, soft in both the paint and the normal map
  const at = (mx, my) => [cx + mx * PXU, BODY_H - my * PXS];
  for (const [a, b] of [[[-19, 51], [19, 51]], [[-19, 51], [-27, 66]], [[19, 51], [27, 37]], [[-19, 51], [-26, 38]], [[19, 51], [26, 67]]]) {
    const [ax, ay] = at(...a), [bx, by] = at(...b);
    for (let i = 0; i <= 40; i++) {
      const f = i / 40, w = Math.sin(Math.PI * (0.1 + 0.8 * f));
      const px = ax + (bx - ax) * f + (r() - 0.5) * 2, py = ay + (by - ay) * f + (r() - 0.5) * 2;
      dab(x, px + 2, py, 3 + w * 5, "88,82,66", 0.035 * w);
      dab(x, px - 4, py, 3 + w * 4, "238,235,222", 0.025 * w);
      dab(h, px, py, 4 + w * 5, "92,92,92", 0.1 * w);
    }
  }

  // soft shade where the bottle meets the ground, and a mould seam down each side
  let g = x.createLinearGradient(0, BODY_H, 0, BODY_H - 16);
  g.addColorStop(0, "rgba(90,82,62,0.34)");
  g.addColorStop(1, "rgba(90,82,62,0)");
  x.fillStyle = g;
  x.fillRect(0, BODY_H - 16, W, 16);
  for (const sx of [W * 0.25, W * 0.75]) {
    h.fillStyle = "rgb(150,150,150)";
    h.fillRect(sx - 1, BODY_H - 96 * PXS, 2, 12 * PXS);
    h.fillRect(sx - 1, BODY_H - 17 * PXS, 2, 14 * PXS);
  }
  // mouth and cap underside
  x.fillStyle = "#b9b19a";
  x.fillRect(420, 422, 92, 90);
  dab(x, 466, 466, 14, "70,60,40", 0.9);

  // ----- cap: faded orange, ribbed -----
  x.save();
  x.beginPath(); x.rect(0, 421, CAP_W, W); x.clip();
  x.fillStyle = "#9f6c49";
  x.fillRect(0, 420, CAP_W, 92);
  for (let i = 0; i < 45; i++) {
    dab(x, r() * CAP_W, 422 + r() * 88, 8 + r() * 22, r() < 0.55 ? "124,84,58" : "188,150,116", 0.28);
  }
  const rib = (top, bot, count, spread) => {
    for (let i = 0; i <= count; i++) {
      const px = (i * CAP_W) / count;
      for (const [ctx, off, style, lw] of [
        [x, -2.2, "rgba(214,176,140,0.5)", 2.6], [x, 1.6, "rgba(90,52,30,0.6)", 2.8],
        [h, -1, "rgb(185,185,185)", 4], [h, 3, "rgb(85,85,85)", 3],
      ]) {
        ctx.strokeStyle = style;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(px + off, bot);
        ctx.lineTo(px + off * spread, top);
        ctx.stroke();
      }
    }
  };
  rib(capPy(11), capPy(1.2), 22, 1);
  for (let i = 0; i < 20; i++) {
    for (const [a, b] of meridian(capFaces, i * 18 + 9)) {
      for (const [ctx, off, style, lw] of [
        [x, -1.6, "rgba(214,176,140,0.4)", 2.2], [x, 1.2, "rgba(90,52,30,0.5)", 2.4],
        [h, -0.6, "rgb(175,175,175)", 3.4], [h, 2.4, "rgb(95,95,95)", 2.6],
      ]) {
        ctx.strokeStyle = style;
        ctx.lineWidth = lw;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a[0] + off, a[1]);
        ctx.lineTo(b[0] + off, b[1]);
        ctx.stroke();
      }
    }
  }
  // the ledge between skirt and cone
  x.fillStyle = "rgba(214,176,140,0.5)";
  x.fillRect(0, capPy(12.6), CAP_W, 2);
  x.fillStyle = "rgba(90,52,30,0.45)";
  x.fillRect(0, capPy(11.6), CAP_W, 2);
  x.restore();

  // ----- dried glue: yellow crust, dirt stuck in it -----
  const crustPath = (pts, onBody, seed) => {
    const q = rng(seed);
    const marks = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, ar] = pts[i], [bx, by, br] = pts[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.6);
      for (let k = 0; k < n; k++) {
        const f = k / n;
        marks.push([ax + (bx - ax) * f, ay + (by - ay) * f, ar + (br - ar) * f]);
      }
    }
    // stain halo, body of the crust, lumps, then lit tops
    for (const [px, py, w] of marks) {
      for (let k = 0; k < 2; k++) dab(x, px + (q() - 0.5) * w * 2.3, py + (q() - 0.5) * 7, 2 + q() * w * 0.6, "146,120,70", 0.16);
    }
    for (const [px, py, w] of marks) {
      dab(x, px + (q() - 0.5) * w * 0.25, py, 1.5 + w * 0.62, "170,139,76", 0.55);
      dab(h, px, py, 2 + w * 0.8, "200,200,200", 0.16);
      for (let k = 0; k < 2; k++) {
        const jx = px + (q() - 0.5) * w * 1.3, jy = py + (q() - 0.5) * 5, rad = 1.2 + q() * w * 0.36;
        dab(x, jx, jy, rad, q() < 0.5 ? "152,121,64" : "186,162,104", 0.6);
        dab(h, jx, jy, rad * 1.5, "210,210,210", 0.14);
      }
    }
    for (const [px, py, w] of marks) {
      if (q() < 0.16) {
        const jx = px + (q() - 0.5) * w, jy = py + (q() - 0.5) * 5;
        dab(x, jx + 1, jy + 1.8, 1.5 + q() * 2.8, "104,80,42", 0.45);
        dab(x, jx - 0.6, jy - 0.8, 1 + q() * 2.3, "214,199,154", 0.65);
      }
      if (q() < 0.09) {
        const jx = px + (q() - 0.5) * w, jy = py + (q() - 0.5) * 8;
        for (let k = 0; k < 9; k++) dab(x, jx + (q() - 0.5) * 9, jy + (q() - 0.5) * 12, 0.7 + q() * q() * 3.2, "74,62,44", 0.25 + q() * 0.5);
      }
    }
    // a grey-brown smudge of grit caught low on the run
    if (onBody) {
      const [ex, ey] = pts[pts.length - 2];
      for (let i = 0; i < 90; i++) dab(x, ex + (q() - 0.5) * 26, ey + (q() - 0.35) * 34, 0.8 + q() * 2.4, "92,78,56", 0.3);
    }
  };
  const runU = (t) => arcU(t) * W;
  const sy = (s) => BODY_H - s * PXS;
  // round the neck, then down the front right shoulder
  crustPath([[runU(180), sy(136), 3], [runU(205), sy(134), 8], [runU(232), sy(136), 11], [runU(262), sy(134), 7], [runU(292), sy(137), 3]], false, 11);
  crustPath([
    [runU(230), sy(139), 26], [runU(226), sy(128), 20], [runU(229), sy(115), 13], [runU(224), sy(102), 11],
    [runU(230), sy(95), 7], [runU(231), sy(90), 10], [runU(231), sy(87), 4],
  ], true, 23);
  crustPath([[runU(237), sy(130), 9], [runU(251), sy(116), 7], [runU(254), sy(104), 4], [runU(255), sy(98), 6]], false, 31);

  x.save(); h.save();
  for (const c of [x, h]) { c.beginPath(); c.rect(0, 421, CAP_W, W); c.clip(); }
  const cu = (t) => (t / 360) * CAP_W;
  // crust round the tip
  for (let t = 0; t <= 360; t += 24) {
    const low = 29 + 3.5 * Math.sin(t * 0.031) + 2 * Math.sin(t * 0.083 + 2);
    crustPath([[cu(t), capPy(37), 8], [cu(t + 8), capPy(low), 10]], false, 100 + t);
  }
  crustPath([[cu(232), capPy(34), 15], [cu(225), capPy(27), 6], [cu(233), capPy(19), 11], [cu(229), capPy(13), 5], [cu(232), capPy(6), 8], [cu(228), capPy(1), 14]], false, 57);
  // the dried plug on the very end
  const ex = cu(180), ey = capPy(43);
  for (let i = 0; i < 90; i++) dab(x, ex + (r() - 0.5) * 24, ey + (r() - 0.5) * 5, 1.5 + r() * 2.5, r() < 0.5 ? "154,126,70" : "188,164,108", 0.65);
  for (let i = 0; i < 18; i++) dab(x, ex + (r() - 0.5) * 16, ey + (r() - 0.5) * 5, 0.8 + r() * 1.4, "80,66,44", 0.65);
  x.restore(); h.restore();

  // fine grain everywhere
  const img = x.getImageData(0, 0, W, W), hi = h.getImageData(0, 0, W, W);
  const coarse = new Float32Array(257 * 257).map(() => r() - 0.5);
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      const n = coarse[(py >> 1) * 257 + (px >> 1)] * 9 + (r() - 0.5) * 6;
      for (let k = 0; k < 3; k++) img.data[i + k] += n;
    }
  }
  x.putImageData(img, 0, 0);

  // normal map from the height canvas
  const nrm = canvas(), nx = nrm.getContext("2d");
  const out = nx.createImageData(W, W);
  const H = (px, py) => hi.data[(Math.max(0, Math.min(W - 1, py)) * W + Math.max(0, Math.min(W - 1, px))) * 4];
  for (let py = 0; py < W; py++) {
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      const dx = ((H(px + 1, py) - H(px - 1, py)) / 255) * 2.2;
      const dy = ((H(px, py + 1) - H(px, py - 1)) / 255) * 2.2;
      const l = Math.hypot(dx, dy, 1);
      out.data[i] = 128 - (dx / l) * 127;
      out.data[i + 1] = 128 + (dy / l) * 127;
      out.data[i + 2] = 128 + (1 / l) * 127;
      out.data[i + 3] = 255;
    }
  }
  nx.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

export default function make() {
  const faces = capFaces();
  const { map, normalMap } = paint(faces);
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.52, metalness: 0 });
  mat.name = "glue-bottle";
  const group = new THREE.Group();
  group.name = "glue bottle";
  const body = new THREE.Mesh(bodyGeometry(), mat);
  body.name = "body";
  const cap = new THREE.Mesh(geometry(faces, 0.127), mat);
  cap.name = "cap";
  cap.position.y = 0.127;
  group.add(body, cap);
  return group;
}
