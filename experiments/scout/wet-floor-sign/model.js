import * as THREE from "three";

// Folding wet floor sign, standing open. Built in millimetres, exported in metres.
const H = 604;          // top of the boards (the hinge cap rises above)
const ZFOOT = 165;      // half depth at the feet
const T = 13;           // board thickness, measured level
const SLOPE = (ZFOOT - T) / H;
const SLANT = Math.hypot(1, SLOPE);

// Outlines in (across, height), counter-clockwise seen from outside.
const WHOLE = [[-150, 0], [-108, 0], [-86, 40], [86, 40], [108, 0], [150, 0],
  [113, 568], [86, 604], [-86, 604], [-113, 568]];
// Front board: cracked across the lower right corner, foot and all gone.
const BROKEN = [[-150, 0], [-108, 0], [-86, 40], [86, 40], [97, 88], [123, 75], [142.8, 112],
  [113, 568], [86, 604], [-86, 604], [-113, 568]];
// Carrying slot, clockwise.
const SLOT = [[-58, 545], [-43, 562], [43, 562], [58, 545], [43, 528], [-43, 528]];

// ---------- texture layout (pixels on a 1024 canvas) ----------
const S = 1.4;
const FRONT = { x: 4, y: 4, s: S };
const BACK = { x: 432, y: 4, s: S };
const INNER = { x: 860, y: 4, s: 0.53 };
const SIDE = { x: 4, y: 886, w: 512, h: 30 };
const FOOT = { x: 4, y: 924, w: 512, h: 30 };
const SLOTR = { x: 4, y: 962, w: 512, h: 30 };
const BREAK = { x: 524, y: 886, w: 196, h: 30 };
const HINGE = { x: 524, y: 924, w: 492, h: 92 };

const facePx = (r, u, y) => [r.x + (u + 150) * r.s, r.y + (H - y) * SLANT * r.s];
const toUV = (px, py) => [px / 1024, 1 - py / 1024];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed, cell) {
  const r = rng(seed);
  const n = 64;
  const g = Array.from({ length: n * n }, () => r());
  const at = (i, j) => g[((j % n + n) % n) * n + ((i % n + n) % n)];
  const sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell;
    const i = Math.floor(fx), j = Math.floor(fy);
    const a = sm(fx - i), b = sm(fy - j);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}

function path(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// Inset a counter-clockwise (or, for the slot, clockwise) outline into the material.
function inset(pts, d) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const dir = (q, r) => {
      const l = Math.hypot(r[0] - q[0], r[1] - q[1]);
      return [(r[0] - q[0]) / l, (r[1] - q[1]) / l];
    };
    const e1 = dir(a, p), e2 = dir(p, b);
    const n1 = [-e1[1], e1[0]], n2 = [-e2[1], e2[0]];
    const k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
}

// ---------- print: a figure slipping, and WET FLOOR ----------
function drawPrint(ctx, r) {
  const k = r.s;
  const P = (u, y) => facePx(r, u, y);
  const line = (pts, w) => {
    ctx.lineWidth = w * k;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(...P(...p)) : ctx.moveTo(...P(...p))));
    ctx.stroke();
  };
  ctx.strokeStyle = ctx.fillStyle = "#1d1a14";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // head, thrown back
  ctx.beginPath();
  ctx.arc(...P(-48, 436), 21 * k, 0, Math.PI * 2);
  ctx.fill();
  line([[-27, 405], [8, 358]], 35);                        // trunk
  line([[-22, 402], [18, 416], [46, 448]], 15);            // arm flung up
  line([[-28, 397], [-57, 373], [-84, 381]], 15);          // arm flung out behind
  line([[8, 358], [46, 371], [78, 408]], 21);              // leg kicked high
  line([[4, 353], [32, 323], [13, 286]], 21);              // trailing leg
  // floor with a ripple of water, and two slip strokes
  line([[-82, 263], [76, 263]], 9);
  ctx.lineWidth = 6 * k;
  ctx.beginPath();
  ctx.moveTo(...P(24, 281));
  ctx.quadraticCurveTo(...P(46, 291), ...P(62, 281));
  ctx.stroke();
  line([[55, 327], [78, 350]], 6);
  line([[64, 305], [88, 322]], 6);

  // words, stretched to their true widths
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const word = (text, y, cap, width) => {
    ctx.save();
    ctx.font = `bold 100px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    const m = ctx.measureText(text);
    const capH = m.actualBoundingBoxAscent;
    ctx.translate(...P(0, y));
    ctx.scale((width * k) / m.width, (cap * k * SLANT) / capH);
    ctx.lineWidth = 3;
    ctx.fillText(text, 0, 0);
    ctx.strokeText(text, 0, 0);
    ctx.restore();
  };
  word("WET", 180, 62, 150);
  word("FLOOR", 100, 62, 202);
}

function fadedPrint(r, seed, sunny) {
  const [c, ctx] = canvas(1024, 1024);
  drawPrint(ctx, r);
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const big = valueNoise(seed, 90), mid = valueNoise(seed + 1, 22), fine = valueNoise(seed + 2, 3);
  for (let py = 0; py < 880; py++) {
    for (let px = r.x; px < r.x + 420; px++) {
      const i = (py * 1024 + px) * 4 + 3;
      if (!img.data[i]) continue;
      const u = (px - r.x) / r.s - 150;
      const y = H - (py - r.y) / (r.s * SLANT);
      let keep;
      if (sunny) {
        // the sun came from the upper left: that side is bleached, the lower right still black
        const sun = THREE.MathUtils.smoothstep((y - 20) / 340 - u / 230 + (big(px, py) - 0.5) * 0.9, 0.05, 1.05);
        keep = 0.97 - 0.66 * sun + (mid(px, py) - 0.5) * 0.3 * sun + (fine(px, py) - 0.5) * 0.4 * sun;
      } else {
        keep = 0.92 + (mid(px, py) - 0.5) * 0.14 + (fine(px, py) - 0.5) * 0.14;
      }
      img.data[i] *= THREE.MathUtils.clamp(keep, 0.16, 0.97);
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// ---------- scuffs ----------
function smear(ctx, x, y, len, wid, ang, alpha, rgb = "22,18,13") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(len / 2, wid / 2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.75})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function footScuffs(ctx, r, outline, seed, amount) {
  const R = rng(seed);
  const k = r.s;
  ctx.save();
  path(ctx, outline.map((p) => facePx(r, ...p)));
  ctx.clip();
  const foot = (u) => (Math.abs(u) < 86 ? 40 : Math.max(0, 40 * (108 - Math.abs(u)) / 22));
  const anywhere = () => (R() < 0.76 ? (R() < 0.5 ? -1 : 1) * (84 + R() * 68) : (R() - 0.5) * 180);
  // ground-in dirt: broad soft smudges first, then fine grit, thickest at the very bottom
  for (let i = 0; i < 260 * amount; i++) {
    const u = anywhere();
    const [px, py] = facePx(r, u, foot(u) + Math.pow(R(), 2) * (Math.abs(u) < 86 ? 12 : 40));
    smear(ctx, px, py, (16 + R() * 26) * k, (8 + R() * 14) * k, (R() - 0.5) * 0.6, 0.09 + R() * 0.12, "50,36,16");
  }
  for (let i = 0; i < 1100 * amount; i++) {
    const u = anywhere();
    const [px, py] = facePx(r, u, foot(u) + Math.pow(R(), 2.6) * (Math.abs(u) < 86 ? 24 : 62));
    smear(ctx, px, py, (1.5 + R() * 4) * k, (1.2 + R() * 2.4) * k, (R() - 0.5) * 1.2, 0.12 + R() * 0.24);
  }
  // black rubber scuffs: long thin drags, crossing and uneven, heaviest on the feet
  const marks = [[-122, 26, -0.13, 1], [-101, 37, 0.05, 0.9], [-112, 80, 0.24, 0.85], [124, 30, 0.16, 1],
    [-58, 50, 0.04, 0.8], [-20, 47, -0.07, 0.5], [68, 57, -0.15, 0.75], [131, 76, -0.24, 0.6], [-134, 112, -0.1, 0.4]];
  marks.forEach(([cu, cy, ang, big]) => {
    const [cx, cz] = facePx(r, cu, cy);
    smear(ctx, cx, cz, 70 * big * k, 17 * big * k, ang, 0.17 * amount);
    for (let i = 0; i < 11 * big; i++) {
      const along = (R() - 0.5) * 46 * big * k, across = (R() - 0.5) * 20 * big * k;
      smear(ctx, cx + Math.cos(ang) * along - Math.sin(ang) * across,
        cz + Math.sin(ang) * along + Math.cos(ang) * across,
        (14 + R() * 48) * big * k, (1.2 + R() * 2.6) * k, ang + (R() - 0.5) * 0.2,
        (0.3 + R() * 0.55) * amount);
    }
  });
  // the worn lower edge itself: one ragged black band
  for (let i = 0; i < 520 * amount; i++) {
    const u = (R() - 0.5) * 302;
    if (Math.abs(u) > 84 && Math.abs(u) < 108) continue;
    const [px, py] = facePx(r, u, foot(u) + Math.pow(R(), 2) * 9);
    smear(ctx, px, py, (4 + R() * 12) * k, (2 + R() * 5) * k, (R() - 0.5) * 0.5, 0.16 + R() * 0.3);
  }
  ctx.restore();
}

function crack(ctx, r, pts, width, style, dx = 0, dy = 0) {
  ctx.strokeStyle = style;
  ctx.lineCap = "round";
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b] = [facePx(r, ...pts[i]), facePx(r, ...pts[i + 1])];
    ctx.lineWidth = Math.max(0.5, width * (1 - i / pts.length));
    ctx.beginPath();
    ctx.moveTo(a[0] + dx, a[1] + dy);
    ctx.lineTo(b[0] + dx, b[1] + dy);
    ctx.stroke();
  }
}
// from the break, running in and up, thinning away to nothing
const CRACK = [[97, 88], [89, 94], [87, 104], [76, 109], [71, 121], [59, 125], [52, 135], [40, 140], [31, 149]];

function makeTextures() {
  const [c, ctx] = canvas(1024, 1024);
  const BASE = [176, 143, 58];
  ctx.fillStyle = `rgb(${BASE})`;
  ctx.fillRect(0, 0, 1024, 1024);

  // chalky, bleached upper part on the sunny front; a browner, yellowed back
  const tint = (r, stops) => {
    const g = ctx.createLinearGradient(0, r.y, 0, r.y + 872);
    stops.forEach(([t, col]) => g.addColorStop(t, col));
    ctx.fillStyle = g;
    ctx.fillRect(r.x - 4, r.y - 4, 428, 880);
  };
  tint(FRONT, [[0, "rgba(212,196,146,0.42)"], [0.45, "rgba(200,180,120,0.14)"], [1, "rgba(128,90,32,0.16)"]]);
  tint(BACK, [[0, "rgba(226,204,132,0.18)"], [0.5, "rgba(160,116,36,0.08)"], [1, "rgba(132,94,32,0.22)"]]);
  ctx.fillStyle = "rgba(120,92,36,0.2)";
  ctx.fillRect(852, 0, 172, 880);

  ctx.drawImage(fadedPrint(FRONT, 11, true), 0, 0);
  ctx.drawImage(fadedPrint(BACK, 37, false), 0, 0);

  // moulded rims: a soft shadow and highlight along the step
  for (const [r, outline] of [[FRONT, BROKEN], [BACK, WHOLE]]) {
    ctx.save();
    path(ctx, outline.map((p) => facePx(r, ...p)));
    ctx.clip();
    for (const loop of [inset(WHOLE, 14), inset(SLOT, 12)]) {
      const q = loop.map((p) => facePx(r, ...p));
      ctx.lineJoin = "round";
      ctx.filter = "blur(1.4px)";
      ctx.lineWidth = 3.4;
      ctx.strokeStyle = "rgba(82,58,14,0.34)";
      path(ctx, q);
      ctx.stroke();
      ctx.strokeStyle = "rgba(246,224,158,0.2)";
      ctx.lineWidth = 2.4;
      path(ctx, q.map(([x, y]) => [x, y - 3]));
      ctx.stroke();
      ctx.filter = "none";
    }
    ctx.restore();
  }

  footScuffs(ctx, FRONT, BROKEN, 5, 1.15);
  footScuffs(ctx, BACK, WHOLE, 9, 1);

  // inner faces: plain, scuffed only round the feet
  const R = rng(21);
  for (let i = 0; i < 260; i++) {
    const [px, py] = facePx(INNER, (R() - 0.5) * 295, Math.pow(R(), 2) * 60);
    smear(ctx, px, py, 3 + R() * 9, 2 + R() * 3, (R() - 0.5) * 0.8, 0.12 + R() * 0.25);
  }

  // hairline crack and the dirtied lip of the break
  crack(ctx, FRONT, CRACK, 3.6, "rgba(232,208,130,0.45)", 1.5, 1.8);
  crack(ctx, FRONT, CRACK, 3.2, "rgba(38,27,10,0.92)");
  ctx.save();
  path(ctx, BROKEN.map((p) => facePx(FRONT, ...p)));
  ctx.clip();
  for (let i = 0; i < 90; i++) {
    const t = R() * 2;
    const j = 3 + Math.floor(t * 1.5);
    const [a, b] = [BROKEN[j], BROKEN[j + 1]];
    const f = (t * 1.5) % 1;
    const [px, py] = facePx(FRONT, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
    smear(ctx, px, py, 4 + R() * 10, 3 + R() * 6, R() * 3, 0.14 + R() * 0.2, "74,52,20");
  }
  ctx.restore();

  // edge strips
  const strip = (s, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8);
  };
  strip(SIDE, "#a9893a");
  strip(FOOT, "#8a7132");
  strip(SLOTR, "#977a35");
  strip(BREAK, "#c0ad77");
  const scatter = (s, n, fx, len, wid, alpha, rgb) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(s.x - 3, s.y - 3, s.w + 6, s.h + 6);
    ctx.clip();
    for (let i = 0; i < n; i++) {
      smear(ctx, s.x + fx(R()) * s.w, s.y + R() * s.h, len * (0.4 + R()), wid * (0.4 + R()),
        (R() - 0.5) * 0.4, alpha * (0.4 + R()), rgb);
    }
    ctx.restore();
  };
  scatter(SIDE, 120, (t) => Math.pow(t, 3) * 0.3, 18, 6, 0.4);   // u = 0 is the foot end
  scatter(FOOT, 260, (t) => t, 22, 9, 0.42);
  scatter(BREAK, 90, (t) => t, 14, 5, 0.3, "92,68,28");

  // hinge: cap along the top, divided into knuckles
  strip(HINGE, "#b09246");
  for (const f of [0.2, 0.4, 0.6, 0.8]) {
    const x = HINGE.x + f * HINGE.w;
    ctx.fillStyle = "rgba(52,36,8,0.72)";
    ctx.fillRect(x - 2, HINGE.y - 4, 4, HINGE.h + 8);
    ctx.fillStyle = "rgba(250,228,150,0.45)";
    ctx.fillRect(x + 2, HINGE.y - 4, 2.5, HINGE.h + 8);
  }
  ctx.fillStyle = "rgba(78,56,14,0.35)";
  ctx.fillRect(HINGE.x - 4, HINGE.y - 4, HINGE.w + 8, 9);
  ctx.fillRect(HINGE.x - 4, HINGE.y + HINGE.h - 5, HINGE.w + 8, 9);

  // fine grain and slow unevenness over everything
  const img = ctx.getImageData(0, 0, 1024, 1024);
  const slow = valueNoise(3, 120), mid = valueNoise(4, 38), grain = valueNoise(7, 2.1);
  const g2 = rng(8);
  for (let py = 0; py < 1024; py++) {
    for (let px = 0; px < 1024; px++) {
      const i = (py * 1024 + px) * 4;
      const f = 1 + (slow(px, py) - 0.5) * 0.14 + (mid(px, py) - 0.5) * 0.07 +
        (grain(px, py) - 0.5) * 0.085 + (g2() - 0.5) * 0.04;
      const warm = (slow(px + 400, py + 170) - 0.5) * 0.08;
      img.data[i] *= f * (1 + warm * 0.3);
      img.data[i + 1] *= f;
      img.data[i + 2] *= f * (1 - warm);
    }
  }
  ctx.putImageData(img, 0, 0);

  // ---- normal map from a painted height field ----
  const [hc, h] = canvas(1024, 1024);
  h.fillStyle = "#606060";
  h.fillRect(0, 0, 1024, 1024);
  for (const [r, outline] of [[FRONT, BROKEN], [BACK, WHOLE]]) {
    h.save();
    path(h, outline.map((p) => facePx(r, ...p)));
    h.clip();
    h.lineJoin = "round";
    h.filter = "blur(2px)";
    // raised band between the outline and the inset
    h.fillStyle = "#b0b0b0";
    path(h, WHOLE.map((p) => facePx(r, ...p)));
    h.fill();
    h.fillStyle = "#606060";
    path(h, inset(WHOLE, 14).map((p) => facePx(r, ...p)));
    h.fill();
    h.strokeStyle = "#b0b0b0";
    h.lineWidth = 24 * r.s;
    path(h, SLOT.map((p) => facePx(r, ...p)));
    h.stroke();
    h.restore();
  }
  crack(h, FRONT, CRACK, 3, "#202020");
  h.fillStyle = "#101010";
  for (const f of [0.2, 0.4, 0.6, 0.8]) h.fillRect(HINGE.x + f * HINGE.w - 2, HINGE.y - 4, 4, HINGE.h + 8);

  const src = h.getImageData(0, 0, 1024, 1024).data;
  const [nc, n] = canvas(1024, 1024);
  const out = n.createImageData(1024, 1024);
  const at = (x, y) => src[(Math.min(1023, Math.max(0, y)) * 1024 + Math.min(1023, Math.max(0, x))) * 4] / 255;
  for (let py = 0; py < 1024; py++) {
    for (let px = 0; px < 1024; px++) {
      const nx = -(at(px + 1, py) - at(px - 1, py)) * 3.2;
      const ny = (at(px, py + 1) - at(px, py - 1)) * 3.2;
      const l = Math.hypot(nx, ny, 1);
      const i = (py * 1024 + px) * 4;
      out.data[i] = (nx / l * 0.5 + 0.5) * 255;
      out.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
      out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  n.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- geometry ----------
function builder() {
  const pos = [], uv = [], nor = [];
  return {
    tri(p, t, n) {
      let fn = n;
      if (!fn) {
        const a = new THREE.Vector3(...p[0]);
        fn = new THREE.Vector3(...p[1]).sub(a)
          .cross(new THREE.Vector3(...p[2]).sub(a)).normalize().toArray();
        fn = [fn, fn, fn];
      }
      for (let i = 0; i < 3; i++) {
        pos.push(...p[i]);
        uv.push(...t[i]);
        nor.push(...fn[i]);
      }
    },
    quad(p, t, n) {
      this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], n && [n[0], n[1], n[2]]);
      this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], n && [n[0], n[2], n[3]]);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v / 1000), 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      return g;
    },
  };
}

const zOuter = (y) => ZFOOT - y * SLOPE;
const outer = ([u, y]) => [u, y, zOuter(y)];
const inner = ([u, y]) => [u, y, zOuter(y) - T];

function board(outline, region, broken) {
  const b = builder();
  const contour = outline.map((p) => new THREE.Vector2(...p));
  const hole = SLOT.map((p) => new THREE.Vector2(...p));
  const all = [...outline, ...SLOT];
  for (const f of THREE.ShapeUtils.triangulateShape(contour, [hole])) {
    let [i, j, k] = f;
    const area = (all[j][0] - all[i][0]) * (all[k][1] - all[i][1]) -
      (all[k][0] - all[i][0]) * (all[j][1] - all[i][1]);
    if (area < 0) [j, k] = [k, j];
    const p = [all[i], all[j], all[k]];
    b.tri(p.map(outer), p.map((q) => toUV(...facePx(region, ...q))));
    const back = [p[0], p[2], p[1]];
    b.tri(back.map(inner), back.map((q) => toUV(...facePx(INNER, -q[0], q[1]))));
  }

  // edge walls: P to Q with the empty side on the right
  const wall = (P, Q, s, t0, t1) => {
    const a = s.x + t0 * s.w, c = s.x + t1 * s.w;
    b.quad([outer(P), inner(P), inner(Q), outer(Q)],
      [toUV(a, s.y), toUV(a, s.y + s.h), toUV(c, s.y + s.h), toUV(c, s.y)]);
  };
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    const P = outline[i], Q = outline[(i + 1) % n];
    if (P[1] === H && Q[1] === H) continue;          // closed by the hinge cap
    const len = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    const frac = Math.min(1, len / 600);
    if (broken && i >= 3 && i <= 5) wall(P, Q, BREAK, 0, 1);
    else if (P[1] <= 40 && Q[1] <= 40) wall(P, Q, FOOT, 0.02, 0.02 + frac * 1.6);
    else if (Math.abs(P[1] - Q[1]) > 300) {
      // long sides: keep the scuffed end of the strip at the foot
      const foot = Math.min(P[1], Q[1]) / 600;       // a broken side starts higher up
      if (P[1] < Q[1]) wall(P, Q, SIDE, foot, foot + frac * 0.8);
      else wall(P, Q, SIDE, foot + frac * 0.8, foot);
    } else wall(P, Q, SIDE, 0.55, 0.55 + frac);
  }
  for (let i = 0; i < SLOT.length; i++) {
    wall(SLOT[i], SLOT[(i + 1) % SLOT.length], SLOTR, i / 6, i / 6 + 0.15);
  }
  return b.geometry();
}

function hingeCap() {
  const b = builder();
  const X = 86;
  // (z, y) profile from front to back
  const prof = [[T, H], [7, 620], [-7, 620], [-T, H]];
  const norm = (z, y) => { const l = Math.hypot(z, y); return [0, y / l, z / l]; };
  const normals = [norm(0.95, 0.31), norm(0.6, 0.8), norm(-0.6, 0.8), norm(-0.95, 0.31)];
  const vs = [0, 0.34, 0.66, 1];
  for (let i = 0; i < 3; i++) {
    const [z0, y0] = prof[i], [z1, y1] = prof[i + 1];
    const v0 = HINGE.y + HINGE.h * (1 - vs[i]), v1 = HINGE.y + HINGE.h * (1 - vs[i + 1]);
    b.quad([[-X, y0, z0], [X, y0, z0], [X, y1, z1], [-X, y1, z1]],
      [toUV(HINGE.x, v0), toUV(HINGE.x + HINGE.w, v0), toUV(HINGE.x + HINGE.w, v1), toUV(HINGE.x, v1)],
      [normals[i], normals[i], normals[i + 1], normals[i + 1]]);
  }
  for (const side of [1, -1]) {
    const p = prof.map(([z, y]) => [side * X, y, z]);
    const t = prof.map(([z, y]) => toUV(HINGE.x + 30 + (z + T) * 2, HINGE.y + 20 + (620 - y) * 2));
    const order = side > 0 ? [[0, 3, 2], [0, 2, 1]] : [[0, 2, 3], [0, 1, 2]];
    for (const o of order) b.tri(o.map((i) => p[i]), o.map((i) => t[i]));
  }
  return b.geometry();
}

export default function make() {
  const { map, normalMap } = makeTextures();
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.62, metalness: 0 });
  const group = new THREE.Group();
  group.name = "wet floor sign";

  // Each part pivots on the hinge line, so a board can be folded by turning it about X.
  const add = (name, geometry) => {
    geometry.translate(0, -H / 1000, 0);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.y = H / 1000;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  add("front board", board(BROKEN, FRONT, true));
  const backGeo = board(WHOLE, BACK, false);
  backGeo.rotateY(Math.PI);
  add("back board", backGeo);
  add("hinge", hingeCap());
  return group;
}
