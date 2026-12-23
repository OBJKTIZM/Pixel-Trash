import * as THREE from "three";

// A strip of tread torn off a tyre. Local frame: s along the strip,
// h through the thickness (tread side +), z across the width. Units: mm.
const L = 248, W = 95, T = 14, NOTCH = 8;
const SEG = 6;
const SWEEP = 1.2; // how far it still curls, radians
const TW = 512;

// Atlas rows, in pixels.
const TOP = { x: 0, y: 0, w: 512, h: 200 };
const BOT = { x: 0, y: 202, w: 512, h: 146 };
const SIDE_F = { x: 0, y: 352, w: 512, h: 38 };
const SIDE_B = { x: 0, y: 394, w: 512, h: 38 };
const CAP_A = { x: 2, y: 438, w: 224, h: 70 };
const CAP_B = { x: 232, y: 438, w: 224, h: 70 };
const WIRE = { x: 464, y: 438, w: 46, h: 70 };

// The two deep grooves wander in steps, block by block.
function zig(s) {
  const p = (((s + 6) / 46) % 1 + 1) % 1;
  if (p < 0.34) return -1;
  if (p < 0.5) return -1 + (p - 0.34) / 0.08;
  if (p < 0.84) return 1;
  return 1 - (p - 0.84) / 0.08;
}
const grooveA = (s) => -18 + zig(s) * 2.6;
const grooveB = (s) => 17 + zig(s + 17) * 2.6;

// Slots across the shoulders (s where each meets the outer edge).
const SLOTS_F = [22, 56, 93, 126, 161, 197, 231];
const SLOTS_B = [38, 74, 108, 145, 178, 214, 248];
const SLANT = 9;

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

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function paint() {
  const R = rng(4107);
  const col = canvas(TW, TW), g = col.getContext("2d", { willReadFrequently: true });
  const hgt = canvas(TW, TW), k = hgt.getContext("2d", { willReadFrequently: true });

  g.fillStyle = "#27282a";
  g.fillRect(0, 0, TW, TW);
  k.fillStyle = "rgb(200,200,200)";
  k.fillRect(0, 0, TW, TW);

  const dab = (ctx, x, y, r, rgb, a) => {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (ctx, r, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    fn();
    ctx.restore();
  };
  const path = (ctx, pts, width, style, dx = 0, dy = 0, blur = 0) => {
    ctx.save();
    ctx.filter = blur ? `blur(${blur}px)` : "none";
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)));
    ctx.stroke();
    ctx.restore();
  };

  // --- tread face ---
  const px = (s) => TOP.x + (s / L) * TOP.w;
  const pz = (z) => TOP.y + (z / W + 0.5) * TOP.h;
  const main = [grooveA, grooveB].map((f) => {
    const pts = [];
    for (let s = -8; s <= L + 8; s += 3) pts.push([px(s), pz(f(s))]);
    return pts;
  });
  const slots = [];
  for (const s of SLOTS_F)
    slots.push([[px(s - SLANT), pz(grooveB(s - SLANT))], [px(s - 3), pz(31)], [px(s), pz(50)]]);
  for (const s of SLOTS_B)
    slots.push([[px(s - SLANT), pz(grooveA(s - SLANT))], [px(s - 3), pz(-32)], [px(s), pz(-50)]]);
  const hooks = [];
  for (let i = 0; i < 6; i++) {
    const s = 20 + i * 44;
    hooks.push([[px(s), pz(grooveA(s))], [px(s + 9), pz(-7)], [px(s + 16), pz(-3)]]);
    hooks.push([[px(s + 26), pz(grooveB(s + 26))], [px(s + 17), pz(6)], [px(s + 10), pz(2)]]);
  }
  const sipes = [];
  for (const s of SLOTS_F) sipes.push([[px(s + 12), pz(47)], [px(s + 8), pz(36)], [px(s + 10), pz(29)]]);
  for (const s of SLOTS_B) sipes.push([[px(s + 12), pz(-47)], [px(s + 8), pz(-37)], [px(s + 9), pz(-30)]]);

  // bloom on the high blocks, gathered in three patches
  clip(g, TOP, () => {
    for (const [s, z, rs, rz, n] of [[58, 2, 48, 36, 260], [178, -28, 56, 24, 220], [214, 24, 40, 28, 170]]) {
      for (let i = 0; i < n; i++) {
        const a = R() * 6.283, d = Math.sqrt(R());
        dab(g, px(s + Math.cos(a) * d * rs), pz(z + Math.sin(a) * d * rz), 4 + R() * 9, "128,129,126", 0.1);
      }
    }
  });

  const cut = (pts, w, depth) => {
    clip(g, TOP, () => {
      path(g, pts, 2.4, "rgba(135,136,134,0.5)", 0, w / 2 + 0.8, 0.6); // lit lip
      path(g, pts, w + 2.4, "rgba(14,14,15,0.55)", 0, -0.6, 1.2);
      path(g, pts, w, depth > 0.6 ? "#111112" : "#18181a", 0, 0, 0.5);
    });
    const v = Math.round(200 - 170 * depth);
    clip(k, TOP, () => path(k, pts, w, `rgb(${v},${v},${v})`, 0, 0, 1.4));
  };
  slots.forEach((p) => cut(p, 9, 0.75));
  hooks.forEach((p) => cut(p, 6, 0.65));
  main.forEach((p) => cut(p, 17, 1));
  clip(g, TOP, () => sipes.forEach((p) => {
    path(g, p, 1.3, "rgba(120,121,119,0.35)", 1.2, 0.8);
    path(g, p, 1.6, "rgba(10,10,10,0.8)");
  }));
  clip(k, TOP, () => sipes.forEach((p) => path(k, p, 2, "rgb(90,90,90)", 0, 0, 0.6)));

  // old dried mud, mostly fallen out: one groove packed for about half its
  // length and crumbled out beyond, the other holding a few uneven remnants
  const packed = canvas(TW, TW), q = packed.getContext("2d", { willReadFrequently: true });
  const MUD = "80,73,62";
  const along = (pts, t) => {
    const f = Math.max(0, Math.min(1, t)) * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(f)), u = f - i;
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
  };
  const clod = (x, y, r, a) => clip(q, TOP, () => {
    q.fillStyle = `rgba(255,255,255,${a})`;
    q.beginPath();
    q.arc(x, y, r, 0, 6.2832);
    q.fill();
  });
  // a run from t0 to t1; tail0 and tail1 are the shares of it that break up
  const run = (pts, t0, t1, tail0, tail1) => {
    const n = Math.round((t1 - t0) * 260);
    const p = R() * 6.3;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const e = Math.max(0, Math.min(1, u / tail0, (1 - u) / tail1));
      const [x, y] = along(pts, t0 + (t1 - t0) * u);
      if (R() < e * e * 1.6) {
        const r = (3 + 4.6 * e) * (0.88 + 0.2 * R() + 0.08 * Math.sin(u * 23 + p));
        clod(x + (R() - 0.5) * 2, y + (R() - 0.5) * (1.5 + (1 - e) * 8), r, 0.97);
      }
      for (let j = 0; j < 2; j++)
        if (e < 0.9 || R() < 0.35)
          clod(x + (R() - 0.5) * 6, y + (R() < 0.5 ? -1 : 1) * R() * 9, 0.9 + R() * 2, 0.75);
      if (i % 5 === 0 && e > 0.3)
        clip(g, TOP, () => dab(g, x + (R() - 0.5) * 14, y + (R() < 0.5 ? -1 : 1) * (10 + R() * 12), 5 + R() * 8, MUD, 0.13));
    }
  };
  run(main[0], 0.0, 0.54, 0.05, 0.3);
  run(main[1], 0.11, 0.24, 0.4, 0.3);
  run(main[1], 0.45, 0.52, 0.45, 0.45);
  run(main[1], 0.66, 0.86, 0.25, 0.5);
  run(main[1], 0.93, 1.0, 0.45, 0.2);
  // what is left where the rest crumbled out
  for (let i = 0; i < 70; i++) {
    const u = R() * R();
    const [x, y] = along(main[0], 0.52 + u * 0.42);
    clod(x + (R() - 0.5) * 6, y + (R() - 0.5) * 12, 0.7 + R() * 2.4 * (1 - u), 0.8);
  }
  // lay the mud colour, and its height, through the mask
  const laid = (rgb) => {
    const c = canvas(TW, TW), x = c.getContext("2d");
    x.filter = "blur(0.7px)";
    x.drawImage(packed, 0, 0);
    x.filter = "none";
    x.globalCompositeOperation = "source-in";
    x.fillStyle = `rgb(${rgb})`;
    x.fillRect(0, 0, TW, TW);
    return c;
  };
  g.drawImage(laid(MUD), 0, 0);
  k.drawImage(laid("170,170,170"), 0, 0);

  // short curved cracks
  const crack = (x, y, r, a0, span) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = a0 + (span * i) / 6, rr = r + (R() - 0.5) * 1.6;
      pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
    path(g, pts, 1, "rgba(125,126,124,0.45)", 1, 1);
    path(g, pts, 1.4, "rgba(8,8,8,0.85)");
    path(k, pts, 1.6, "rgb(80,80,80)", 0, 0, 0.5);
  };
  crack(px(34), pz(3), 12, 2.4, 1.3);
  crack(px(38), pz(5), 17, 2.6, 0.8);
  crack(px(226), pz(-2), 14, -0.6, 1.2);
  crack(px(150), pz(38), 9, 3.4, 1.4);

  // --- inner face: plain, with one patch of short cracks ---
  clip(g, BOT, () => {
    crack(BOT.x + 150, BOT.y + 60, 16, 0.2, 1.1);
    crack(BOT.x + 158, BOT.y + 72, 11, 0.5, 0.9);
    crack(BOT.x + 400, BOT.y + 96, 13, 3.3, 1.0);
  });

  // --- side edges: the shoulder slots run a little way down ---
  for (const [r, list] of [[SIDE_F, SLOTS_F], [SIDE_B, SLOTS_B]]) {
    clip(g, r, () => {
      for (const s of list) {
        const x = r.x + (s / L) * r.w;
        const poly = (c, pts) => {
          c.beginPath();
          pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
          c.closePath();
          c.fill();
        };
        g.filter = "blur(0.7px)";
        g.fillStyle = "rgba(130,131,129,0.45)";
        poly(g, [[x + 6, r.y], [x + 9, r.y], [x + 3, r.y + 25], [x + 1, r.y + 24]]);
        g.fillStyle = "#121213";
        poly(g, [[x - 8, r.y], [x + 6, r.y], [x + 1, r.y + 24], [x - 4, r.y + 23]]);
        g.filter = "none";
        k.fillStyle = "rgb(80,80,80)";
        poly(k, [[x - 8, r.y], [x + 6, r.y], [x + 1, r.y + 24], [x - 4, r.y + 23]]);
      }
    });
  }

  // --- torn ends: the inside of the rubber, grainy, with cut cords ---
  for (const r of [CAP_A, CAP_B]) {
    g.fillStyle = "#393634";
    g.fillRect(r.x - 2, r.y - 4, r.w + 4, r.h + 8);
    clip(g, r, () => {
      for (let i = 0; i < 520; i++) {
        const x = r.x + R() * r.w, y = r.y + R() * r.h;
        dab(g, x, y, 1.2 + R() * 2.6, R() < 0.5 ? "96,90,84" : "14,13,13", 0.5);
      }
      for (let x = r.x + 5; x < r.x + r.w; x += 7 + R() * 7) {
        const y = r.y + r.h * 0.4 + (R() - 0.5) * 7;
        dab(g, x, y + 1.5, 4, "10,10,10", 0.8);
        dab(g, x, y, 2.6 + R(), R() < 0.6 ? "122,96,74" : "140,136,128", 0.95);
      }
    });
    clip(k, r, () => {
      for (let i = 0; i < 260; i++) {
        const v = R() < 0.5 ? "240,240,240" : "110,110,110";
        dab(k, r.x + R() * r.w, r.y + R() * r.h, 2 + R() * 4, v, 0.6);
      }
    });
  }

  // --- cord and wire: dull umber, worn grey in places ---
  g.fillStyle = "#3b312a";
  g.fillRect(WIRE.x - 4, WIRE.y - 4, WIRE.w + 8, WIRE.h + 8);
  clip(g, WIRE, () => {
    for (let i = 0; i < 150; i++) {
      const c = ["36,28,23", "88,60,42", "104,99,92"][(R() * 3) | 0];
      dab(g, WIRE.x + R() * WIRE.w, WIRE.y + R() * WIRE.h, 2 + R() * 7, c, 0.65);
    }
  });

  // slow unevenness and a fine grain over everything
  const lattice = (cell) => {
    const n = Math.ceil(TW / cell) + 2;
    const v = Array.from({ length: n * n }, () => R() - 0.5);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, i = fx | 0, j = fy | 0;
      let u = fx - i, w = fy - j;
      u = u * u * (3 - 2 * u);
      w = w * w * (3 - 2 * w);
      const a = v[j * n + i], b = v[j * n + i + 1], c = v[(j + 1) * n + i], d = v[(j + 1) * n + i + 1];
      return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
    };
  };
  const CELL = 13;
  const ROW = Math.ceil(TW / CELL) + 3;
  const seeds = Array.from({ length: ROW * ROW }, () => [R(), R(), R()]);
  const crazed = (x, y) => {
    const cx = (x / CELL) | 0, cy = (y / CELL) | 0;
    let d1 = 1e9, d2 = 1e9, tone = 0;
    for (let j = cy - 1; j <= cy + 1; j++)
      for (let i = cx - 1; i <= cx + 1; i++) {
        const c = seeds[(j + 1) * ROW + i + 1];
        const d = Math.hypot((i + c[0]) * CELL - x, (j + c[1]) * CELL - y);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          tone = c[2];
        } else if (d < d2) d2 = d;
      }
    return { crack: Math.max(0, 1 - (d2 - d1) / 1.2), tone: tone - 0.5 };
  };
  const mask = q.getImageData(0, 0, TW, TW).data;
  const slow = lattice(46), mid = lattice(17), fine = lattice(2), hfine = lattice(3);
  const img = g.getImageData(0, 0, TW, TW);
  const hd = k.getImageData(0, 0, TW, TW).data;
  const H = new Float32Array(TW * TW);
  for (let y = 0; y < TW; y++)
    for (let x = 0; x < TW; x++) {
      const i = (y * TW + x) * 4;
      const m = 1 + slow(x, y) * 0.13 + mid(x, y) * 0.07 + fine(x, y) * 0.14;
      let mc = 1, hc = 0;
      const wet = mask[i + 3] / 255;
      if (wet > 0.05) {
        const { crack, tone } = crazed(x, y);
        // only some of the edges have opened
        const open = Math.max(0, Math.min(1, mid(x + 31, y + 7) * 5 + 0.45));
        mc = 1 + wet * (tone * 0.05 - crack * open * 0.2);
        hc = -wet * crack * open * 0.1;
      }
      for (let c = 0; c < 3; c++) img.data[i + c] = Math.min(255, img.data[i + c] * m * mc);
      H[y * TW + x] = hd[i] / 255 + hfine(x, y) * 0.06 + hc;
    }
  g.putImageData(img, 0, 0);

  const nrm = canvas(TW, TW), n = nrm.getContext("2d");
  const out = n.createImageData(TW, TW);
  const at = (x, y) => H[Math.max(0, Math.min(TW - 1, y)) * TW + Math.max(0, Math.min(TW - 1, x))];
  for (let y = 0; y < TW; y++)
    for (let x = 0; x < TW; x++) {
      const nx = -(at(x + 1, y) - at(x - 1, y)) * 2.2;
      const ny = (at(x, y + 1) - at(x, y - 1)) * 2.2;
      const l = Math.hypot(nx, ny, 1), i = (y * TW + x) * 4;
      out.data[i] = (nx / l) * 127.5 + 127.5;
      out.data[i + 1] = (ny / l) * 127.5 + 127.5;
      out.data[i + 2] = (1 / l) * 127.5 + 127.5;
      out.data[i + 3] = 255;
    }
  n.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// The curl: tighter toward the +X end, with a slight twist.
function frame(s) {
  const angle = (u) => SWEEP * (0.5 - (0.45 * u + 0.55 * u * u));
  let x = 0, y = 0;
  const n = 80;
  for (let i = 0; i < n; i++) {
    const a = angle((((i + 0.5) / n) * s) / L);
    x += Math.cos(a) * (s / n);
    y += Math.sin(a) * (s / n);
  }
  const a = angle(s / L);
  const t = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
  const up = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0);
  const across = new THREE.Vector3(0, 0, 1);
  const twist = (s / L - 0.5) * 0.17;
  up.applyAxisAngle(t, twist);
  across.applyAxisAngle(t, twist);
  return { c: new THREE.Vector3(x, y, 0), t, up, across };
}

function vert(s, h, z, extra) {
  const f = frame(s);
  return {
    p: f.c.clone().addScaledVector(f.up, h).addScaledVector(f.across, z),
    up: f.up, across: f.across, t: f.t, s, h, z, ...extra,
  };
}

export default function make() {
  const tex = paint();
  const P = [], N = [], U = [];
  const uv = (r, a, b) => [(r.x + a * r.w) / TW, 1 - (r.y + b * r.h) / TW];
  const clamp = (v) => Math.max(0, Math.min(1, v));

  // Add a triangle, wound to face `want` (or left as given when it is null).
  const tri = (vs, want, uvOf, normalOf) => {
    let [a, b, c] = vs;
    const n = new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
    if (want && n.dot(want) < 0) {
      [b, c] = [c, b];
      n.negate();
    }
    n.normalize();
    for (const v of [a, b, c]) {
      P.push(v.p.x, v.p.y, v.p.z);
      const m = normalOf ? normalOf(v) : n;
      N.push(m.x, m.y, m.z);
      U.push(...uvOf(v));
    }
  };

  // Middle rings. The front (+Z) edge is the moulded shoulder, nearly straight;
  // the back edge has been torn a little narrower in places.
  const back = [0, 1.5, -0.5, 6.5, 2, 0, 0];
  const front = [0, 0, 0.5, 0, -0.8, 0, 0];
  const rings = [];
  for (let i = 1; i < SEG; i++) {
    const s = (i / SEG) * L;
    const z0 = -W / 2 + back[i], z1 = W / 2 + front[i];
    rings.push({
      tl: vert(s, T / 2, z0), tr: vert(s, T / 2, z1),
      bl: vert(s, -T / 2, z0), br: vert(s, -T / 2, z1),
    });
  }

  // Ragged ends. Offsets are outward, mm: long runs and short nicks.
  const end = (s0, dir, topOff, botOff, botZ) => {
    const a = grooveA(s0), b = grooveB(s0);
    const zs = [-W / 2 + 1.5, a - 5, a, a + 5, b - 5, b, b + 5, W / 2];
    const hs = [T / 2, T / 2, T / 2 - NOTCH, T / 2, T / 2, T / 2 - NOTCH, T / 2, T / 2];
    const top = zs.map((z, i) => vert(s0 + dir * topOff[i], hs[i], z));
    const bz = [-W / 2 + 1.5, botZ, W / 2];
    const bot = bz.map((z, i) => vert(s0 + dir * botOff[i], -T / 2, z));
    return { top, bot, dir, cap: [] };
  };
  const A = end(0, -1, [-11, 1, -3, 2, 16, 13, 11, -13], [-13, 9, -6], -8);
  const B = end(L, 1, [10, 14, 9, 5, -6, -12, -9, -2], [2, -9, 6], 12);

  const planar = (r) => (v) => uv(r, v.s / L, v.z / W + 0.5);
  const sideUV = (r) => (v) => uv(r, v.s / L, clamp((T / 2 - v.h) / T));
  const upN = (v) => v.up, downN = (v) => v.up.clone().negate();

  const UP = (s) => frame(s).up;
  const strip = (tris, want, uvOf, nOf) => tris.forEach((t) => tri(t, want, uvOf, nOf));

  for (let i = 0; i + 1 < rings.length; i++) {
    const p = rings[i], q = rings[i + 1];
    const s = ((i + 1.5) / SEG) * L, up = UP(s), z = new THREE.Vector3(0, 0, 1);
    strip([[p.tl, q.tl, q.tr], [p.tl, q.tr, p.tr]], up, planar(TOP), upN);
    strip([[p.bl, q.bl, q.br], [p.bl, q.br, p.br]], up.clone().negate(), planar(BOT), downN);
    strip([[p.tr, q.tr, q.br], [p.tr, q.br, p.br]], z, sideUV(SIDE_F));
    strip([[p.tl, q.tl, q.bl], [p.tl, q.bl, p.bl]], z.clone().negate(), sideUV(SIDE_B));
  }

  for (const [E, ring, s, cap] of [[A, rings[0], L / 12, CAP_A], [B, rings[rings.length - 1], L - L / 12, CAP_B]]) {
    const t = E.top, b = E.bot, l = ring.tl, r = ring.tr;
    const up = UP(s), z = new THREE.Vector3(0, 0, 1);
    // Torn ends can tip a sliver past sideways, so the two faces are wound
    // by their order round the fan, not by which way each one looks.
    const fan = (tris, flip, uvOf, nOf) =>
      tris.forEach(([p, q, r2]) => tri(flip ? [p, r2, q] : [p, q, r2], null, uvOf, nOf));
    fan([
      [l, t[0], t[1]], [l, t[1], t[2]], [l, t[2], t[3]], [l, t[3], r],
      [r, t[3], t[4]], [r, t[4], t[5]], [r, t[5], t[6]], [r, t[6], t[7]],
    ], E.dir > 0, planar(TOP), upN);
    fan([[ring.bl, b[0], b[1]], [ring.bl, b[1], ring.br], [ring.br, b[1], b[2]]], E.dir < 0, planar(BOT), downN);
    strip([[r, t[7], b[2]], [r, b[2], ring.br]], z, sideUV(SIDE_F));
    strip([[l, t[0], b[0]], [l, b[0], ring.bl]], z.clone().negate(), sideUV(SIDE_B));

    const poly = [...t, b[2], b[1], b[0]];
    const faces = THREE.ShapeUtils.triangulateShape(poly.map((v) => new THREE.Vector2(v.z, v.h)), []);
    const capUV = (v) => uv(cap, clamp(v.z / W + 0.5), clamp((T / 2 - v.h) / T));
    for (const f of faces) {
      const [p0, p1, p2] = f.map((i) => poly[i]);
      // turn each face in the (z, h) plane so it looks out of its end
      const turn = (p1.z - p0.z) * (p2.h - p0.h) - (p1.h - p0.h) * (p2.z - p0.z);
      const o = turn * E.dir > 0 ? [p0, p2, p1] : [p0, p1, p2];
      E.cap.push(o);
      tri(o, null, capUV);
    }
  }

  // Frayed cords: thin blunt wires, one width end to end, rooted on the torn faces.
  const WP = [], WN = [], WU = [];
  // where the point (z, h) lies on a torn face: how far along the strip
  const onFace = (E, z, h) => {
    for (const [a, b, c] of E.cap) {
      const d = (b.h - c.h) * (a.z - c.z) + (c.z - b.z) * (a.h - c.h);
      const u = ((b.h - c.h) * (z - c.z) + (c.z - b.z) * (h - c.h)) / d;
      const v = ((c.h - a.h) * (z - c.z) + (a.z - c.z) * (h - c.h)) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return u * a.s + v * b.s + (1 - u - v) * c.s;
    }
    throw new Error("cord root misses the torn face");
  };
  // z, h: root on the belt line. bend and tip: [out, sideways, up] in mm.
  const strand = (E, z, h, bend, tip) => {
    const s = onFace(E, z, h);
    const at = ([o, dz, dh]) => vert(s + E.dir * o * 0.85, h + dh, z + dz);
    const pts = [at([-1.2, 0, 0]), at(bend), at(tip)];
    const d0 = new THREE.Vector3().subVectors(pts[1].p, pts[0].p).normalize();
    const d1 = new THREE.Vector3().subVectors(pts[2].p, pts[1].p).normalize();
    const rows = [d0, d0.clone().add(d1).normalize(), d1].map((d, i) => {
      // the flat is tipped over so it shows from above and from the side
      const lean = pts[i].up.clone().add(pts[i].across).normalize();
      const o = d.clone().cross(lean).normalize().multiplyScalar(0.75);
      return [-1, 1].map((k) => ({ ...pts[i], p: pts[i].p.clone().addScaledVector(o, k) }));
    });
    for (let i = 0; i < 2; i++) {
      const [a, b] = rows[i], [c, e] = rows[i + 1];
      for (const vs of [[a, b, e], [a, e, c]]) {
        const n = new THREE.Vector3().subVectors(vs[1].p, vs[0].p)
          .cross(new THREE.Vector3().subVectors(vs[2].p, vs[0].p)).normalize();
        for (const v of vs) {
          WP.push(v.p.x, v.p.y, v.p.z);
          WN.push(n.x, n.y, n.z);
          WU.push(...uv(WIRE, clamp((v.z + W / 2) / W), clamp(0.5 - v.h / 24)));
        }
      }
    }
  };
  // (the strip runs down into the ground at its ends, so the wires lift off it)
  strand(B, -33, -2, [9, -1, 4], [17, -4, 11]);
  strand(B, -12, -1.5, [13, 1, 9], [23, 4, 12]);
  strand(B, 7, -3, [6, 0, 3], [11, -2, 8]);
  strand(B, 29, -2, [10, 2, 7], [18, 3, 15]);
  strand(A, -28, -1.5, [11, 0, 7], [20, -3, 12]);
  strand(A, 2, -2.5, [7, 2, 4], [13, 5, 11]);
  strand(A, 30, -1.5, [10, -1, 5], [16, 1, 13]);

  // Stand it on both ends, centre it, and put it in metres.
  const hold = (arr) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arr[0], 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(arr[1], 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(arr[2], 2));
    return g;
  };
  const body = hold([P, N, U]), cords = hold([WP, WN, WU]);

  // turn about Z until the lowest point of each half is level
  for (let pass = 0; pass < 6; pass++) {
    const p = body.attributes.position;
    let lo = [0, Infinity], hi = [0, Infinity];
    body.computeBoundingBox();
    const cx = (body.boundingBox.min.x + body.boundingBox.max.x) / 2;
    for (let i = 0; i < p.count; i++) {
      const side = p.getX(i) < cx ? lo : hi;
      if (p.getY(i) < side[1]) {
        side[0] = p.getX(i);
        side[1] = p.getY(i);
      }
    }
    const a = -Math.atan2(hi[1] - lo[1], hi[0] - lo[0]);
    body.rotateZ(a);
    cords.rotateZ(a);
  }
  body.computeBoundingBox();
  const bb = body.boundingBox;
  // a wire that would dip below the ground lies on it instead
  const cp = cords.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setY(i, Math.max(cp.getY(i), bb.min.y + 0.6));
  const shift = [-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2];
  for (const g of [body, cords]) {
    g.translate(...shift);
    g.scale(0.001, 0.001, 0.001);
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }

  const rubber = new THREE.MeshStandardMaterial({
    map: tex.map, normalMap: tex.normalMap, roughness: 0.8, metalness: 0,
  });
  const wire = new THREE.MeshStandardMaterial({
    map: tex.map, roughness: 0.65, metalness: 0.2, side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  group.name = "rubber scrap";
  const tread = new THREE.Mesh(body, rubber);
  tread.name = "tread";
  const fray = new THREE.Mesh(cords, wire);
  fray.name = "cords";
  group.add(tread, fray);
  return group;
}
