import * as THREE from "three";

// Junk hair dryer: faded teal plastic, soot-black nozzle, cracked and dented,
// cord torn off a short way out. One mesh, one 512 px atlas, one material.

const S = 512;
// atlas regions: [x, y, w, h] in canvas pixels
const R = {
  body: [0, 0, 256, 192],
  nozzle: [256, 0, 256, 128],
  handle: [256, 128, 256, 128],
  grille: [0, 192, 128, 128],
  rearSide: [128, 192, 128, 64],
  cord: [128, 256, 128, 32],
  copper: [128, 288, 32, 32],
  sw: [0, 320, 128, 64],
  inner: [256, 256, 128, 128],
  rim: [384, 256, 128, 64],
  collar: [384, 320, 128, 64],
};

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

let seed = 7;
const rnd = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const rr = (a, b) => a + (b - a) * rnd();

// ---------------------------------------------------------------- painting
function clipTo(ctx, r) {
  ctx.beginPath();
  ctx.rect(r[0], r[1], r[2], r[3]);
  ctx.clip();
}
// blotch that wraps sideways inside a region
function blot(ctx, r, x, y, rad, color, alpha, sx = 1, sy = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (const dx of [-r[2], 0, r[2]]) {
    ctx.save();
    ctx.translate(r[0] + x + dx, r[1] + y);
    ctx.scale(sx, sy);
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function blotches(ctx, r, n, rmin, rmax, color, alpha, sx = 1, sy = 1) {
  for (let i = 0; i < n; i++)
    blot(ctx, r, rr(0, r[2]), rr(0, r[3]), rr(rmin, rmax), color, alpha, sx, sy);
}
function streaks(ctx, r, n, color, alpha, lmin, lmax, wmin, wmax) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = rr(0, r[2]);
    const y = rr(0, r[3]);
    const l = rr(lmin, lmax);
    const g = ctx.createLinearGradient(0, r[1] + y, 0, r[1] + y + l);
    g.addColorStop(0, "rgba(0,0,0,0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(r[0] + x, r[1] + y, rr(wmin, wmax), l);
  }
  ctx.globalAlpha = 1;
}
function speckle(ctx, r, n, color, alpha, size) {
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++)
    ctx.fillRect(r[0] + rr(0, r[2]), r[1] + rr(0, r[3]), rr(1, size), rr(1, size));
  ctx.globalAlpha = 1;
}
function scratches(ctx, r, n, color, alpha, len) {
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const x = r[0] + rr(0, r[2]);
    const y = r[1] + rr(0, r[3]);
    const a = rr(-0.6, 0.6) + (rnd() < 0.5 ? 0 : Math.PI / 2);
    const l = rr(len * 0.3, len);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// chipped paint: ragged flakes down to primer/rust
function chips(ctx, r, n, size, under, rust) {
  for (let i = 0; i < n; i++) {
    const cx = r[0] + rr(0, r[2]);
    const cy = r[1] + rr(0, r[3]);
    const rad = rr(size * 0.4, size);
    const pts = 7;
    ctx.beginPath();
    for (let k = 0; k < pts; k++) {
      const a = (k / pts) * Math.PI * 2;
      const d = rad * rr(0.5, 1.2);
      const px = cx + Math.cos(a) * d * 1.3;
      const py = cy + Math.sin(a) * d;
      k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = "#1a1410";
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = rnd() < rust ? "#8b4a22" : under;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(0.8, 0.8);
    ctx.translate(-cx, -cy);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}
function crack(ctx, x, y, dx, dy, len, color = "#171310") {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  let cx = x,
    cy = y;
  for (let i = 0; i < len; i += 6) {
    cx += dx * 6 + rr(-3, 3);
    cy += dy * 6 + rr(-3, 3);
    ctx.lineTo(cx, cy);
    if (rnd() < 0.25) {
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + rr(-9, 9), cy + rr(-9, 9));
      ctx.moveTo(cx, cy);
    }
  }
  ctx.stroke();
}

function paintBody(ctx, r, base, light, dark, hi) {
  ctx.save();
  clipTo(ctx, r);
  ctx.fillStyle = base;
  ctx.fillRect(...r);
  blotches(ctx, r, 18, 20, 55, light, 0.16);
  blotches(ctx, r, 18, 20, 55, dark, 0.14);
  // underside (mirrored u: bottom is near 0.25) grimier, top sun-bleached
  const gx = r[0] + r[2] * 0.25;
  let g = ctx.createLinearGradient(gx - r[2] * 0.3, 0, gx + r[2] * 0.3, 0);
  g.addColorStop(0, "rgba(40,28,18,0)");
  g.addColorStop(0.5, "rgba(40,28,18,0.5)");
  g.addColorStop(1, "rgba(40,28,18,0)");
  ctx.fillStyle = g;
  ctx.fillRect(...r);
  const tx = r[0] + r[2] * 0.75;
  g = ctx.createLinearGradient(tx - r[2] * 0.25, 0, tx + r[2] * 0.25, 0);
  g.addColorStop(0, "rgba(255,245,210,0)");
  g.addColorStop(0.5, "rgba(255,245,210," + hi + ")");
  g.addColorStop(1, "rgba(255,245,210,0)");
  ctx.fillStyle = g;
  ctx.fillRect(...r);
  // dirt streaks along the length
  streaks(ctx, r, 45, "#2b1f14", 0.2, 30, r[3], 1, 4);
  streaks(ctx, r, 20, "#9a5a2a", 0.22, 20, 90, 1, 3);
  speckle(ctx, r, 900, "#2a2018", 0.35, 2);
  speckle(ctx, r, 300, "#e8e0c8", 0.25, 2);
  ctx.restore();
}

function paintAtlas() {
  seed = 7;
  const cv = makeCanvas(S, S);
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#555";
  ctx.fillRect(0, 0, S, S);

  // ---- barrel: faded teal, heavy wear
  const b = R.body;
  paintBody(ctx, b, "#6aa39b", "#a9cdc2", "#2f5a56", 0.18);
  ctx.save();
  clipTo(ctx, b);
  chips(ctx, b, 50, 4, "#8d8a7c", 0.3);
  // big peeled patch on the upper side + rust bloom
  for (let i = 0; i < 16; i++) {
    const px = b[2] * 0.7 + rr(-16, 16);
    const py = 62 + rr(-32, 32);
    blot(ctx, b, px, py, rr(3, 8), "#8d8a7c", 0.9, 1.3, 1);
    if (rnd() < 0.5) blot(ctx, b, px + 2, py + 3, rr(1, 3), "#8b4a22", 0.9);
  }
  for (let i = 0; i < 6; i++) {
    const px = rr(0, b[2]);
    const py = rr(0, b[3]);
    for (let k = 0; k < 6; k++) blot(ctx, b, px + rr(-6, 6), py + rr(-6, 6), rr(1, 3), "#8b4a22", 0.75);
  }
  // seam lines (where the shells meet): top and bottom
  ctx.strokeStyle = "rgba(20,30,28,0.55)";
  ctx.lineWidth = 1.5;
  for (const f of [0.25, 0.75]) {
    ctx.beginPath();
    ctx.moveTo(b[0] + b[2] * f, b[1]);
    ctx.lineTo(b[0] + b[2] * f, b[1] + b[3]);
    ctx.stroke();
  }
  // brand label, right side (letters read nose to tail)
  const lab = (cx, cy, w, h, paper, draw, rot = -Math.PI / 2) => {
    ctx.save();
    ctx.translate(b[0] + cx, b[1] + cy);
    ctx.rotate(rot);
    ctx.fillStyle = paper;
    ctx.fillRect(-h / 2, -w / 2, h, w);
    draw(h, w);
    ctx.restore();
  };
  lab(b[2] * 0.88, 100, 34, 118, "#d8d2bc", (L, W) => {
    ctx.fillStyle = "#c2452a";
    ctx.fillRect(-L / 2, -W / 2, L, 5);
    ctx.fillStyle = "#1d3a45";
    ctx.font = "bold 20px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("AEROLUX", 0, 5);
    ctx.font = "bold 10px Arial, sans-serif";
    ctx.fillStyle = "#333";
    ctx.fillText("PRO  1800 W", 0, 16);
  });
  // label scuffed + stained
  blotches(ctx, [b[0] + b[2] * 0.8, b[1] + 40, 34, 120], 8, 3, 10, "#6a4a2a", 0.4);
  // rating sticker, left side
  lab(b[2] * 0.6, 120, 36, 70, "#cfc9b0", (L, W) => {
    ctx.fillStyle = "#333";
    ctx.font = "7px Arial, sans-serif";
    ctx.textAlign = "left";
    const t = ["230V ~ 50Hz", "1800W  CLASS II", "MOD. AX-18", "KEEP DRY"];
    t.forEach((s, i) => ctx.fillText(s, -L / 2 + 3, -W / 2 + 10 + i * 8));
    ctx.fillStyle = "#b02a1c";
    ctx.fillRect(-L / 2 + 3, W / 2 - 8, 14, 5);
  }, Math.PI / 2);
  blotches(ctx, [b[0] + b[2] * 0.5, b[1] + 80, 36, 70], 6, 3, 8, "#4a3220", 0.45);
  // cracks
  crack(ctx, b[0] + b[2] * 0.38, b[1] + 20, 0.2, 1, 60);
  crack(ctx, b[0] + b[2] * 0.62, b[1] + 150, -0.1, 1, 36);
  // soot toward the nose (bottom of the rect), dust toward the tail
  let g = ctx.createLinearGradient(0, b[1] + b[3] * 0.7, 0, b[1] + b[3]);
  g.addColorStop(0, "rgba(20,14,10,0)");
  g.addColorStop(1, "rgba(20,14,10,0.55)");
  ctx.fillStyle = g;
  ctx.fillRect(...b);
  g = ctx.createLinearGradient(0, b[1], 0, b[1] + 40);
  g.addColorStop(0, "rgba(90,80,70,0.5)");
  g.addColorStop(1, "rgba(90,80,70,0)");
  ctx.fillStyle = g;
  ctx.fillRect(...b);
  scratches(ctx, b, 40, "#d8e8e2", 0.35, 30);
  ctx.restore();

  // ---- nozzle: scorched charcoal, melted at the lip
  const n = R.nozzle;
  ctx.save();
  clipTo(ctx, n);
  ctx.fillStyle = "#33312e";
  ctx.fillRect(...n);
  blotches(ctx, n, 16, 14, 40, "#5d5a53", 0.25);
  blotches(ctx, n, 14, 10, 30, "#15130f", 0.3);
  // heat discolouration toward the nose (bottom of rect)
  g = ctx.createLinearGradient(0, n[1] + 40, 0, n[1] + n[3]);
  g.addColorStop(0, "rgba(120,90,50,0)");
  g.addColorStop(1, "rgba(150,110,60,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(...n);
  streaks(ctx, n, 40, "#8c8a80", 0.25, 20, 80, 1, 3);
  streaks(ctx, n, 16, "#9a5a2a", 0.3, 15, 60, 1, 3);
  speckle(ctx, n, 500, "#c9c3b0", 0.3, 2);
  chips(ctx, n, 18, 5, "#6c6a60", 0.6);
  crack(ctx, n[0] + 90, n[1] + 55, 0.1, 1, 70, "#0a0806");
  crack(ctx, n[0] + 190, n[1] + 40, -0.1, 1, 80, "#0a0806");
  // ribs of the cooling slots
  ctx.fillStyle = "#0d0c0a";
  for (let i = 0; i < 6; i++) ctx.fillRect(n[0] + 8 + i * 42, n[1] + 6, 20, 5);
  ctx.restore();

  // ---- handle: same teal, grip worn smooth and greasy, rubbed to cream
  const h = R.handle;
  paintBody(ctx, h, "#5f9890", "#a9cdc2", "#2b4f4b", 0.1);
  ctx.save();
  clipTo(ctx, h);
  ctx.fillStyle = "rgba(20,30,28,0.5)";
  for (let y = 24; y < 104; y += 9) ctx.fillRect(h[0], h[1] + y, h[2], 3);
  blotches(ctx, h, 10, 6, 12, "#b9ad8a", 0.16, 1.6, 0.7);
  blotches(ctx, h, 8, 8, 16, "#2c2218", 0.35);
  chips(ctx, h, 22, 5, "#8d8a7c", 0.35);
  scratches(ctx, h, 40, "#e0eee8", 0.3, 22);
  crack(ctx, h[0] + 150, h[1] + 100, 0.2, -1, 30);
  ctx.restore();

  // ---- rear grille disc: cream-yellowed, slotted, furred with lint
  const gR = R.grille;
  ctx.save();
  clipTo(ctx, gR);
  ctx.fillStyle = "#b8ae8a";
  ctx.fillRect(...gR);
  const cx = gR[0] + 64,
    cy = gR[1] + 64;
  ctx.fillStyle = "#16120e";
  // concentric slots
  for (const [rad, cnt, sz] of [[44, 14, 7], [30, 10, 6], [17, 6, 5]])
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + 0.2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      ctx.rotate(a);
      ctx.fillRect(-sz / 2 - 1, -2, sz + 2, 4);
      ctx.restore();
    }
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, 7);
  ctx.fill();
  // lint/dust mat over some slots
  for (let i = 0; i < 26; i++)
    blot(ctx, [gR[0], gR[1], 128, 128], rr(15, 110), rr(15, 110), rr(3, 8), "#7d7566", 0.55);
  blotches(ctx, gR, 10, 8, 20, "#6a4a28", 0.3);
  speckle(ctx, gR, 200, "#2a2018", 0.4, 2);
  ctx.restore();

  // ---- rear shell side
  const rs = R.rearSide;
  paintBody(ctx, rs, "#b2a888", "#d6cfb4", "#5a4a30", 0.1);
  ctx.save();
  clipTo(ctx, rs);
  streaks(ctx, rs, 12, "#16120e", 0.5, 20, 60, 2, 5);
  chips(ctx, rs, 8, 4, "#6a6558", 0.5);
  ctx.restore();

  // ---- cord: cracked black rubber
  const c = R.cord;
  ctx.save();
  clipTo(ctx, c);
  ctx.fillStyle = "#1e1c1a";
  ctx.fillRect(...c);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(c[0], c[1] + 8, c[2], 3);
  speckle(ctx, c, 120, "#6a645a", 0.5, 2);
  streaks(ctx, c, 14, "#7a5a2a", 0.4, 6, 20, 1, 3);
  ctx.restore();
  ctx.fillStyle = "#b8703a";
  ctx.fillRect(...R.copper);
  ctx.fillStyle = "#e0a560";
  for (let i = 0; i < 5; i++) ctx.fillRect(R.copper[0] + 3 + i * 6, R.copper[1], 2, 32);

  // ---- switch plate
  const s = R.sw;
  ctx.save();
  clipTo(ctx, s);
  ctx.fillStyle = "#c9c0a0";
  ctx.fillRect(...s);
  blotches(ctx, s, 6, 6, 14, "#6a5a38", 0.3);
  ctx.fillStyle = "#17140f";
  ctx.fillRect(s[0] + 30, s[1] + 22, 66, 8);
  ctx.fillRect(s[0] + 30, s[1] + 40, 66, 8);
  ctx.fillStyle = "#8a2a1e";
  ctx.fillRect(s[0] + 50, s[1] + 18, 16, 16);
  ctx.fillStyle = "#4a4a48";
  ctx.fillRect(s[0] + 76, s[1] + 36, 16, 16);
  ctx.fillStyle = "#222";
  ctx.font = "bold 11px Arial, sans-serif";
  ctx.fillText("0", s[0] + 34, s[1] + 14);
  ctx.fillText("I", s[0] + 60, s[1] + 14);
  ctx.fillText("II", s[0] + 80, s[1] + 14);
  speckle(ctx, s, 80, "#2a2018", 0.4, 2);
  ctx.restore();

  // ---- inner: nozzle bore + heating element, orange rust and black
  const ii = R.inner;
  ctx.save();
  clipTo(ctx, ii);
  ctx.fillStyle = "#14110e";
  ctx.fillRect(...ii);
  ctx.strokeStyle = "#8a5a30";
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(ii[0] + 10, ii[1] + 10 + i * 9);
    ctx.lineTo(ii[0] + 118, ii[1] + 10 + i * 9);
    ctx.stroke();
  }
  blotches(ctx, ii, 12, 6, 18, "#6a3a18", 0.45);
  blotches(ctx, ii, 10, 6, 16, "#000", 0.4);
  ctx.restore();

  // ---- front rim: steel band, rusted
  const rm = R.rim;
  ctx.save();
  clipTo(ctx, rm);
  ctx.fillStyle = "#7d7e7a";
  ctx.fillRect(...rm);
  blotches(ctx, rm, 14, 6, 20, "#8b4a22", 0.6);
  blotches(ctx, rm, 8, 6, 16, "#2a2622", 0.4);
  speckle(ctx, rm, 200, "#3a2a1a", 0.5, 3);
  ctx.restore();

  // ---- collar between barrel and nozzle
  const co = R.collar;
  ctx.save();
  clipTo(ctx, co);
  ctx.fillStyle = "#8d887a";
  ctx.fillRect(...co);
  blotches(ctx, co, 10, 6, 18, "#4a4034", 0.5);
  blotches(ctx, co, 8, 4, 12, "#8b4a22", 0.5);
  speckle(ctx, co, 150, "#1a1410", 0.4, 2);
  ctx.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- geometry
const P = [];
const U = [];
const I = [];
const seams = [];
const vtx = (x, y, z, u, v) => {
  P.push(x, y, z);
  U.push(u, v);
  return P.length / 3 - 1;
};
const uvOf = (r, fu, fv) => [(r[0] + fu * r[2]) / S, 1 - (r[1] + fv * r[3]) / S];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

// A tube along a path of {p, rx, ry}. Rings are N-gons; right x up = tangent.
function tube(path, N, rect, o = {}) {
  const Rn = path.length;
  const base = P.length / 3;
  const L = [0];
  for (let i = 1; i < Rn; i++) L.push(L[i - 1] + Math.hypot(...sub(path[i].p, path[i - 1].p)));
  const tot = L[Rn - 1] || 1;
  const rings = [];
  for (let i = 0; i < Rn; i++) {
    const a = path[Math.max(i - 1, 0)].p;
    const bb = path[Math.min(i + 1, Rn - 1)].p;
    const t = norm(sub(bb, a));
    let side = o.side || [1, 0, 0];
    if (Math.abs(dot(t, side)) > 0.9) side = [0, 1, 0];
    const k = dot(side, t);
    const right = norm([side[0] - t[0] * k, side[1] - t[1] * k, side[2] - t[2] * k]);
    const up = cross(t, right);
    const ring = [];
    for (let j = 0; j <= N; j++) {
      const ang = (2 * Math.PI * j) / N;
      let s = 1;
      if (o.dent && o.dent.i === i && o.dent.j === j) s = o.dent.k;
      const cx = Math.cos(ang) * path[i].rx * s;
      const cy = Math.sin(ang) * path[i].ry * s;
      const p = path[i].p;
      const pos = [
        p[0] + right[0] * cx + up[0] * cy,
        p[1] + right[1] * cx + up[1] * cy,
        p[2] + right[2] * cx + up[2] * cy,
      ];
      ring.push(pos);
      const [u, v] = uvOf(rect, 1 - j / N, L[i] / tot);
      vtx(pos[0], pos[1], pos[2], u, v);
    }
    rings.push({ ring, t });
    seams.push([base + i * (N + 1), base + i * (N + 1) + N]);
  }
  for (let i = 0; i < Rn - 1; i++)
    for (let j = 0; j < N; j++) {
      const a = base + i * (N + 1) + j;
      const b2 = a + 1;
      const c = a + N + 1;
      const d = c + 1;
      if (o.flip) I.push(a, c, b2, b2, c, d);
      else I.push(a, b2, c, b2, d, c);
    }
  const cap = (idx, rectC, end) => {
    const { ring } = rings[idx];
    const p = path[idx].p;
    const c0 = vtx(p[0], p[1], p[2], ...uvOf(rectC, 0.5, 0.5));
    const vs = [];
    for (let j = 0; j < N; j++) {
      const ang = (2 * Math.PI * j) / N;
      vs.push(vtx(ring[j][0], ring[j][1], ring[j][2], ...uvOf(rectC, 0.5 + 0.5 * Math.cos(ang), 0.5 + 0.5 * Math.sin(ang))));
    }
    for (let j = 0; j < N; j++) {
      const a = vs[j];
      const b2 = vs[(j + 1) % N];
      if (end) I.push(c0, a, b2);
      else I.push(c0, b2, a);
    }
  };
  if (o.capEnd) cap(Rn - 1, o.capEnd, true);
  if (o.capStart) cap(0, o.capStart, false);
}

// flat ring face at the nozzle lip, facing +z
function annulus(co, ci, N, rect) {
  const base = P.length / 3;
  for (const c of [co, ci])
    for (let j = 0; j < N; j++) {
      const a = (2 * Math.PI * j) / N;
      const k = c === co ? 1 : 0.6;
      const rxr = c.rx;
      const ryr = c.ry;
      vtx(c.p[0] + Math.cos(a) * rxr, c.p[1] + Math.sin(a) * ryr, c.p[2], ...uvOf(rect, 0.5 + 0.5 * Math.cos(a) * (c === co ? 1 : 0.6), 0.5 + 0.5 * Math.sin(a) * (c === co ? 1 : 0.6)));
    }
  for (let j = 0; j < N; j++) {
    const j1 = (j + 1) % N;
    const o0 = base + j;
    const o1 = base + j1;
    const i0 = base + N + j;
    const i1 = base + N + j1;
    I.push(o0, o1, i1, o0, i1, i0);
  }
}
function disc(c, N, rect) {
  const base = P.length / 3;
  vtx(c.p[0], c.p[1], c.p[2], ...uvOf(rect, 0.5, 0.5));
  for (let j = 0; j < N; j++) {
    const a = (2 * Math.PI * j) / N;
    vtx(c.p[0] + Math.cos(a) * c.rx, c.p[1] + Math.sin(a) * c.ry, c.p[2], ...uvOf(rect, 0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)));
  }
  for (let j = 0; j < N; j++) I.push(base, base + 1 + j, base + 1 + ((j + 1) % N));
}
function box(cx, cy, cz, w, h, d, rect) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const faces = [
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], // +z (front of the plate)
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  ];
  for (const f of faces) {
    const b = P.length / 3;
    const uv = [[0, 1], [1, 1], [1, 0], [0, 0]];
    f.forEach((p, i) => vtx(p[0], p[1], p[2], ...uvOf(rect, uv[i][0], uv[i][1])));
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
}

export default function make() {
  P.length = 0;
  U.length = 0;
  I.length = 0;
  seams.length = 0;

  const YB = 0.17; // barrel axis height
  const HZ = 0.002; // handle centre z at the top

  // barrel (a dent in the upper left of the middle ring)
  tube(
    [
      { p: [0, YB, -0.09], rx: 0.035, ry: 0.035 },
      { p: [0, YB, -0.02], rx: 0.041, ry: 0.041 },
      { p: [0, YB, 0.07], rx: 0.04, ry: 0.04 },
    ],
    10,
    R.body,
    { dent: { i: 1, j: 3, k: 0.8 } }
  );
  // rear intake cap: a step smaller than the barrel, grille on its end
  tube(
    [
      { p: [0, YB, -0.088], rx: 0.0345, ry: 0.0345 },
      { p: [0, YB, -0.127], rx: 0.0325, ry: 0.0325 },
    ],
    10,
    R.rearSide,
    { capEnd: R.grille }
  );
  // collar
  tube(
    [
      { p: [0, YB, 0.066], rx: 0.0425, ry: 0.0425 },
      { p: [0, YB, 0.079], rx: 0.0425, ry: 0.0425 },
    ],
    10,
    R.collar
  );
  // nozzle: widens and flattens toward the lip, crushed a little off-axis
  const n0 = { p: [0, YB, 0.078], rx: 0.04, ry: 0.04 };
  const n1 = { p: [0.0008, YB - 0.0012, 0.099], rx: 0.0425, ry: 0.03 };
  const n2 = { p: [0.003, YB - 0.004, 0.119], rx: 0.0455, ry: 0.0215 };
  tube([n0, n1, n2], 10, R.nozzle);
  annulus(n2, { p: n2.p, rx: 0.038, ry: 0.0145 }, 10, R.rim);
  const i0 = { p: [n2.p[0], n2.p[1], 0.119], rx: 0.038, ry: 0.0145 };
  const i1 = { p: [0.0016, YB - 0.002, 0.098], rx: 0.0365, ry: 0.0185 };
  tube([i1, i0], 10, R.inner, { flip: true });
  disc({ p: i1.p, rx: i1.rx, ry: i1.ry }, 10, R.inner);

  // handle: slightly back-raked grip, flat foot on the ground
  tube(
    [
      { p: [0, 0.14, HZ + 0.001], rx: 0.0255, ry: 0.022 },
      { p: [0, 0.072, HZ - 0.001], rx: 0.0215, ry: 0.0195 },
      { p: [0, 0.0, HZ - 0.009], rx: 0.0245, ry: 0.0215 },
    ],
    8,
    R.handle,
    { capEnd: R.rearSide }
  );

  // switch plate on the front of the grip
  box(0, 0.102, HZ + 0.0205, 0.016, 0.03, 0.006, R.sw);

  // torn cord lying on the ground
  tube(
    [
      { p: [0, 0.018, HZ - 0.012], rx: 0.006, ry: 0.006 },
      { p: [0, 0.009, HZ - 0.03], rx: 0.0055, ry: 0.0055 },
      { p: [0.012, 0.0036, -0.058], rx: 0.0036, ry: 0.0036 },
      { p: [0.05, 0.0036, -0.09], rx: 0.0036, ry: 0.0036 },
      { p: [0.088, 0.0036, -0.068], rx: 0.0036, ry: 0.0036 },
    ],
    4,
    R.cord,
    { capEnd: R.copper }
  );

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  // smooth the seam columns
  const nrm = g.attributes.normal;
  for (const [a, b] of seams) {
    const x = nrm.getX(a) + nrm.getX(b);
    const y = nrm.getY(a) + nrm.getY(b);
    const z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l);
    nrm.setXYZ(b, x / l, y / l, z / l);
  }
  g.translate(0, 0, 0.007);

  const mat = new THREE.MeshStandardMaterial({ map: paintAtlas(), roughness: 0.72, metalness: 0.0 });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "hair-dryer";
  const group = new THREE.Group();
  group.name = "hair-dryer";
  group.add(mesh);
  return group;
}
