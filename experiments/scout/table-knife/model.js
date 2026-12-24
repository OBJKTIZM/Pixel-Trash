import * as THREE from "three";

// Table knife: 235 x 21 x 9 mm. Handle at -x, blade at +x, cutting edge toward +z.
// One 512 px atlas, one mesh, two materials (plastic and steel) sharing the map.

const MM = 0.001;
const TEX = 512;

// cross-section octagon (z, y), unit half-width and half-thickness
const OCT = [[1, .42], [.5, 1], [-.5, 1], [-1, .42], [-1, -.42], [-.5, -1], [.5, -1], [1, -.42]];
// handle and collar rings: s along the knife, half width, half thickness
const HANDLE = [[0, 7.3, 3.5], [4.5, 9.3, 4.45], [36, 9.3, 4.5], [92, 6.6, 3.6]];
const COLLAR = [[92, 6.6, 3.6], [93.2, 8.3, 4.45], [101, 7.1, 3.1]];
const NECK = 101;
const HZ = 1.5; // handle sits a little toward the cutting edge
// blade outline: s from the collar, z, half thickness
const BLADE = [
  [0, -5, 1.25], [121.5, -6.5, 1.15], [129, -4.9, 1.0], [133.1, -1.1, .9], [134, 3.8, .85],
  [131.8, 9, .85], [126, 12.4, .85], [116, 13.8, .85], [87, 12.2, .9], [46, 7.5, 1.05], [0, 5, 1.2],
];

// ---------- atlas layout (pixels) ----------
const BL = { x: 4, k: 500 / 134, top: 6, bot: 108, z0: -6.5 };
const HA = { x: 4, y: 204, w: 504, h: 232 };
const CO = { x: 4, y: 444, w: 376, h: 46 };
const WALL = { x: 4, y: 498, w: 504, h: 10 };
const CAP_BUTT = { cx: 420, cy: 468, k: 2.5 };
const CAP_NECK = { cx: 480, cy: 468, k: 2.9 };

// perimeter fraction of each octagon corner, seam at corner 5 (underneath)
const ORDER = [5, 6, 7, 0, 1, 2, 3, 4, 5];
const PERI = (() => {
  const acc = [0];
  for (let i = 1; i < ORDER.length; i++) {
    const a = OCT[ORDER[i - 1]], b = OCT[ORDER[i]];
    acc.push(acc[i - 1] + Math.hypot((b[0] - a[0]) * 9, (b[1] - a[1]) * 4.4));
  }
  return acc.map(v => v / acc[acc.length - 1]);
})();

// ---------- paint ----------
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function valueNoise(seed, cell) {
  const r = rng(seed), n = Math.ceil(TEX / cell) + 2;
  const g = Array.from({ length: n * n }, () => r() * 2 - 1);
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
    let u = fx - ix, v = fy - iy;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = g[iy * n + ix], b = g[iy * n + ix + 1], c = g[(iy + 1) * n + ix], d = g[(iy + 1) * n + ix + 1];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const c = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(41);
  const between = (a, b) => a + (b - a) * R();

  const dab = (x, y, r, rgb, a) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(.55, `rgba(${rgb},${a * .75})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (x, y, w, h, fn) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); fn(); c.restore();
  };

  // base colours
  const STEEL = "#8c8f8d", IVORY = "#bba980";
  c.fillStyle = STEEL; c.fillRect(0, 0, TEX, TEX);
  c.fillStyle = IVORY; c.fillRect(0, HA.y - 4, TEX, HA.h + 8);
  c.fillStyle = IVORY; c.fillRect(CAP_BUTT.cx - 27, CAP_BUTT.cy - 27, 54, 54);

  const HX = s => HA.x + s / 92 * HA.w;          // handle: s to px
  const HY = f => HA.y + f * HA.h;               // perimeter fraction to py
  const corner = k => PERI[ORDER.indexOf(k)];    // octagon corner to fraction

  // ---- handle: slow yellowing, darker toward the collar and underneath ----
  clip(0, HA.y - 4, TEX, HA.h + 8, () => {
    for (let i = 0; i < 26; i++)
      dab(between(0, TEX), between(HA.y, HA.y + HA.h), between(30, 75), R() < .55 ? "146,114,62" : "214,203,166", between(.07, .16));
    // hand-darkened lower sides
    for (let i = 0; i < 60; i++) {
      const low = R() < .5 ? between(0, .14) : between(.86, 1);
      dab(between(HA.x, HA.x + HA.w), HY(low), between(12, 30), "118,92,54", .09);
    }
    // grime packed against the collar, a brown bleed of rust from the joint
    for (let i = 0; i < 520; i++) {
      const d = Math.pow(R(), 2.2) * 9;
      dab(HX(92 - d), between(HA.y - 4, HA.y + HA.h + 4), between(3, 9), R() < .6 ? "104,72,40" : "128,86,46", .13 * (1 - d / 11));
    }
  });

  // ---- collar and blade neck: one ragged rust band ----
  const rag = valueNoise(7, 17), rag2 = valueNoise(8, 6);
  const rust = (x, y, strength) => {
    const t = R();
    const col = t < .5 ? "104,66,42" : t < .82 ? "124,80,48" : "78,52,38";
    dab(x, y, between(1.6, 4.6), col, strength * between(.25, .6));
  };
  clip(CO.x - 3, CO.y - 3, CO.w + 6, CO.h + 6, () => {
    for (let i = 0; i < 80; i++) dab(between(CO.x, CO.x + CO.w), between(CO.y, CO.y + CO.h), between(8, 18), "92,80,66", .1);
    for (let x = CO.x - 2; x < CO.x + CO.w + 2; x += 2.2) {
      const depth = CO.h * (.78 + .24 * rag(x, 3) + .14 * rag2(x, 9));
      for (let j = 0; j < 14; j++) rust(x + between(-2, 2), CO.y + R() * depth, 1);
      for (let j = 0; j < 2; j++) rust(x + between(-3, 3), CO.y + depth + between(0, 11), .7);
    }
    // tiny pits, only slightly darker
    for (let i = 0; i < 90; i++) dab(between(CO.x, CO.x + CO.w), CO.y + R() * CO.h * .6, between(1, 1.8), "62,40,30", .45);
  });
  CAP_NECK_PAINT: {
    const { cx, cy } = CAP_NECK;
    clip(cx - 27, cy - 27, 54, 54, () => {
      for (let i = 0; i < 300; i++) rust(cx + between(-24, 24), cy + between(-14, 14), .9);
    });
  }

  // ---- blade faces ----
  const bx = s => BL.x + s * BL.k;
  const by = (z, top) => top + (z - BL.z0) * BL.k;
  for (const [top, isTop] of [[BL.top, true], [BL.bot, false]]) {
    clip(0, top - 6, TEX, 21 * BL.k + 12, () => {
      for (let i = 0; i < 22; i++)
        dab(between(0, TEX), between(top, top + 78), between(22, 60), R() < .5 ? "104,104,100" : "170,174,172", between(.08, .18));

      // ground bevel along the cutting edge: a soft light strip with a soft shade above it
      const edge = BLADE.slice(3, 10).map(p => [bx(p[0]), by(p[1], top)]);
      const fade = (rgb, a) => {
        const g = c.createLinearGradient(bx(30), 0, bx(95), 0);
        g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},${a})`);
        return g;
      };
      c.lineCap = "round"; c.lineJoin = "round";
      const stroke = (off, w, style) => {
        c.strokeStyle = style; c.lineWidth = w; c.beginPath();
        edge.forEach(([x, y], i) => i ? c.lineTo(x - (i < 3 ? 4 : 0), y - off) : c.moveTo(x - off, y - off * .3));
        c.stroke();
      };
      stroke(3, 9, fade("192,196,194", .36));
      stroke(2, 4, fade("202,206,204", .28));
      stroke(9.5, 4, fade("66,68,68", .2));
      stroke(9.5, 1.8, fade("66,68,68", .2));

      // rust running out of the collar onto the neck, ragged
      for (let y = top - 4; y < top + 84; y += 2) {
        const reach = Math.max(7, 30 + 22 * rag(y * 2.3, 40) + 12 * rag2(y * 2, 60));
        for (let j = 0; j < 3; j++) dab(BL.x + R() * reach * .75, y + between(-2, 2), between(4, 8), "108,70,44", .22);
        for (let j = 0; j < 13; j++) rust(BL.x + Math.pow(R(), 1.3) * reach, y + between(-2, 2), isTop ? .95 : .85);
        for (let j = 0; j < 2; j++) rust(BL.x + reach + Math.pow(R(), 2) * 20, y + between(-3, 3), .7);
      }
      for (let i = 0; i < 40; i++) dab(BL.x + R() * 22, top + between(0, 78), between(1, 1.8), "62,40,30", .45);
    });
  }

  // ---- brown water stain on the blade: a dried puddle with a soft darker tide line ----
  const stain = (top, cs, cz, rx, rz, strength, seed) => {
    const n1 = valueNoise(seed, 19), n2 = valueNoise(seed + 1, 7);
    const h = 90, y0 = Math.max(0, top - 4);
    const img = c.getImageData(0, y0, TEX, h);
    const ox = bx(cs), oy = by(cz, top);
    for (let j = 0; j < h; j++) for (let i = 0; i < TEX; i++) {
      const x = i, y = j + y0;
      const d = Math.hypot((x - ox) / (rx * BL.k), (y - oy) / (rz * BL.k))
        + .34 * n1(x, y) + .13 * n2(x, y);
      if (d > 1.12) continue;
      const soft = Math.min(1, Math.max(0, (1.1 - d) / .14));
      const tide = Math.exp(-Math.pow((d - .9) / .11, 2)) * (.75 + .5 * n2(x + 90, y));
      const a = Math.max(0, Math.min(.85, (soft * (.36 + .14 * n1(x + 50, y)) + tide * .3) * strength));
      const k = (j * TEX + i) * 4;
      const col = [108 - tide * 18, 76 - tide * 16, 42 - tide * 10];
      for (let q = 0; q < 3; q++) img.data[k + q] = img.data[k + q] * (1 - a) + col[q] * a;
    }
    c.putImageData(img, 0, y0);
  };
  stain(BL.top, 68, 0, 21, 8.2, 1.05, 101);
  stain(BL.top, 88, 5.5, 9, 6, .8, 131);
  stain(BL.bot, 80, 5, 13, 7, .5, 151);

  // ---- walls (blade thickness) ----
  c.fillStyle = "#7d807e"; c.fillRect(0, WALL.y - 3, TEX, WALL.h + 6);
  clip(0, WALL.y - 3, TEX, WALL.h + 6, () => {
    for (let i = 0; i < 120; i++) rust(between(WALL.x, WALL.x + 30), between(WALL.y, WALL.y + WALL.h), .9);
    for (let i = 0; i < 20; i++) dab(between(150, 300), WALL.y + 5, between(8, 16), "104,76,44", .2);
  });

  // ---- broken face where the sliver came away, and the crack running from it ----
  const f0 = corner(7) + (corner(0) - corner(7)) * .05;
  const f1 = corner(1) + (corner(2) - corner(1)) * .42;
  const n3 = valueNoise(201, 11), n4 = valueNoise(202, 4);
  const TIP = 34;
  const tipF = corner(1) + .012;
  const broken = [];
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const s = TIP * i / steps, u = 1 - i / steps;
    const w = Math.pow(u, .7);
    broken.push([HX(s), HY(tipF + (f1 - tipF) * w) + (i < steps ? 4 * n3(s * 9, 5) + 2 * n4(s * 9, 9) : 0),
      HY(tipF + (f0 - tipF) * w) + (i < steps ? 5 * n3(s * 9, 80) + 2 * n4(s * 9, 40) : 0)]);
  }
  c.beginPath();
  broken.forEach(([x, , a], i) => i ? c.lineTo(x, a) : c.moveTo(x - 6, a));
  for (let i = broken.length - 1; i >= 0; i--) c.lineTo(broken[i][0] - (i ? 0 : 6), broken[i][1]);
  c.closePath();
  c.save(); c.fillStyle = "#967e52"; c.fill(); c.clip();
  for (let i = 0; i < 260; i++) {
    const [x, hi, lo] = broken[Math.floor(R() * broken.length)];
    dab(x + between(-5, 5), between(Math.min(lo, hi), Math.max(lo, hi)), between(2, 7), R() < .55 ? "100,76,46" : "188,170,126", between(.18, .42));
  }
  c.restore();
  // the broken lips: a dirty shade on one side, a worn pale one on the other
  for (const [idx, rgb] of [[1, "96,70,40"], [2, "232,218,174"]]) {
    for (let i = 0; i < broken.length - 1; i++) for (let t = 0; t < 1; t += .25) {
      const x = broken[i][0] + (broken[i + 1][0] - broken[i][0]) * t;
      const y = broken[i][idx] + (broken[i + 1][idx] - broken[i][idx]) * t;
      dab(x, y, 3, rgb, .3 * (1 - i / broken.length * .5));
    }
  }
  // chip on the butt cap
  clip(CAP_BUTT.cx - 27, CAP_BUTT.cy - 27, 54, 54, () => {
    for (let i = 0; i < 24; i++) dab(CAP_BUTT.cx + between(-20, 20), CAP_BUTT.cy + between(-12, 12), between(6, 12), "138,108,62", .14);
  });

  // hairline crack: from the end of the break along the handle, thinning to nothing
  const pts = [[HX(TIP - 3), HY(tipF)]];
  let drift = 0;
  const END = 78;
  for (let s = TIP + 2.5, i = 0; s <= END; s += 2.5, i++) {
    const u = (s - TIP) / (END - TIP);
    drift += between(-.006, .0062);
    pts.push([HX(s), HY(tipF + drift + .045 * u + (i % 2 ? .004 : -.003) * R())]);
  }
  c.lineCap = "round";
  for (let i = 0; i < pts.length - 1; i++) {
    const u = i / (pts.length - 1);
    const [ax, ay] = pts[i], [zx, zy] = pts[i + 1];
    c.strokeStyle = `rgba(235,222,180,${.55 * (1 - u)})`;
    c.lineWidth = 2.2 * (1 - u) + .3;
    c.beginPath(); c.moveTo(ax, ay + 2.6 * (1 - u) + .8); c.lineTo(zx, zy + 2.6 * (1 - u) + .8); c.stroke();
    c.strokeStyle = `rgba(74,50,26,${.95 - .5 * u})`;
    c.lineWidth = 3.8 * Math.pow(1 - u, .8) + .5;
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(zx, zy); c.stroke();
  }
  // dirt drawn into the crack
  for (let i = 0; i < 40; i++) {
    const p = pts[Math.floor(Math.pow(R(), 2) * pts.length * .6)];
    dab(p[0] + between(-4, 4), p[1] + between(-3, 3), between(3, 8), "110,78,40", .14);
  }

  // ---- fine grain over everything, a slow unevenness under it ----
  const img = c.getImageData(0, 0, TEX, TEX);
  const slow = valueNoise(301, 46), mid = valueNoise(302, 14), fine = valueNoise(303, 2.2);
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const k = (y * TEX + x) * 4;
    const m = 1 + .045 * slow(x, y) + .025 * mid(x, y) + .065 * fine(x, y) + .02 * (R() - .5);
    for (let q = 0; q < 3; q++) img.data[k + q] = Math.min(255, img.data[k + q] * m);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// ---------- mesh ----------
export default function make() {
  const tris = [[], []];   // 0 plastic, 1 steel; each {p, uv, g}
  let flat = 1000;
  const tri = (mat, a, b, cc, group) => tris[mat].push({ v: [a, b, cc], g: group ?? flat++ });
  const V = (s, y, z, px, py) => ({ p: [s, y, z], uv: [px / TEX, 1 - py / TEX] });

  // ring corners, with the sliver gone from the front top corner at the butt
  const CHIP = {
    0: { 7: [2.9, -1.8], 0: [.2, -.5], 1: [-2, 1.4] },
    1: { 7: [7, -2], 0: [3.6, -.3], 1: [.4, 2.1] },
  };
  const corner = (rings, i, k, chipped) => {
    const [s, w, t] = rings[i];
    const c = chipped && CHIP[i]?.[k];
    return c ? [s, c[1], c[0] + HZ] : [s, OCT[k][1] * t, OCT[k][0] * w + HZ];
  };

  // handle
  const hv = (i, j) => { // ring i, seam-ordered corner j
    const p = corner(HANDLE, i, ORDER[j], true);
    return V(p[0], p[1], p[2], HA.x + p[0] / 92 * HA.w, HA.y + PERI[j] * HA.h);
  };
  for (let i = 0; i < HANDLE.length - 1; i++) for (let j = 0; j < 8; j++) {
    const k = ORDER[j];
    const cut = i < 2 && (k === 6 || k === 7 || k === 0 || k === 1);
    const a = hv(i, j), b = hv(i + 1, j), d = hv(i + 1, j + 1), e = hv(i, j + 1);
    tri(0, a, b, d, cut ? undefined : "h");
    tri(0, a, d, e, cut ? undefined : "h");
  }
  // butt end
  const capV = (rings, i, k, cap, chipped) => {
    const p = corner(rings, i, k, chipped);
    return V(p[0], p[1], p[2], cap.cx + (p[2] - HZ) * cap.k, cap.cy - p[1] * cap.k);
  };
  for (let j = 1; j < 7; j++) {
    const k = i => (4 + i) % 8;
    tri(0, capV(HANDLE, 0, k(0), CAP_BUTT, true), capV(HANDLE, 0, k(j), CAP_BUTT, true), capV(HANDLE, 0, k(j + 1), CAP_BUTT, true), "h");
  }

  // collar
  const cl = [0, 2.2, 9];
  const cv = (i, j) => {
    const p = corner(COLLAR, i, ORDER[j]);
    return V(p[0], p[1], p[2], CO.x + PERI[j] * CO.w, CO.y + cl[i] / 9 * CO.h);
  };
  for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) {
    const a = cv(i, j), b = cv(i + 1, j), d = cv(i + 1, j + 1), e = cv(i, j + 1);
    tri(1, a, b, d, "c" + i);
    tri(1, a, d, e, "c" + i);
  }
  for (let k = 1; k < 7; k++)
    tri(1, capV(COLLAR, 2, 0, CAP_NECK), capV(COLLAR, 2, k + 1, CAP_NECK), capV(COLLAR, 2, k, CAP_NECK));

  // blade
  const face = (i, up) => {
    const [s, z, t] = BLADE[i];
    return V(NECK + s, up ? t : -t, z, BL.x + s * BL.k, (up ? BL.top : BL.bot) + (z - BL.z0) * BL.k);
  };
  const faces = THREE.ShapeUtils.triangulateShape(BLADE.map(p => new THREE.Vector2(p[0], p[1])), []);
  for (const f of faces) for (const up of [true, false]) {
    const [a, b, d] = f.map(i => BLADE[i]);
    // signed area in (s, z); a face looking up is negative
    const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const g = (area < 0) === up ? f : [f[0], f[2], f[1]];
    tri(1, face(g[0], up), face(g[1], up), face(g[2], up), up ? "top" : "bot");
  }
  const run = [0];
  for (let i = 1; i < BLADE.length; i++)
    run.push(run[i - 1] + Math.hypot(BLADE[i][0] - BLADE[i - 1][0], BLADE[i][1] - BLADE[i - 1][1]));
  const wv = (i, up) => {
    const [s, z, t] = BLADE[i];
    return V(NECK + s, up ? t : -t, z, WALL.x + run[i] / run[run.length - 1] * WALL.w, WALL.y + (up ? 1 : WALL.h - 1));
  };
  for (let i = 0; i < BLADE.length - 1; i++) {
    // spine is one smoothing run, the rounded tip and edge another
    const g = i === 0 ? "spine" : "edge";
    tri(1, wv(i, true), wv(i + 1, true), wv(i + 1, false), g);
    tri(1, wv(i, true), wv(i + 1, false), wv(i, false), g);
  }

  // rest it: tilt until the handle belly and the blade tip both touch the ground
  const all = tris.flat().flatMap(t => t.v);
  const low = (a, want) => Math.min(...all.filter(v => want(v.p[0])).map(v => v.p[1] * Math.cos(a) + v.p[0] * Math.sin(a)));
  let lo = -.1, hi = .1;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (low(a, s => s > 150) > low(a, s => s <= 92)) hi = a; else lo = a;
  }
  const a = (lo + hi) / 2, co = Math.cos(a), si = Math.sin(a);
  const turn = ([x, y, z]) => [x * co - y * si, x * si + y * co, z];
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  const done = new Set();
  for (const v of all) {
    if (!done.has(v)) { v.p = turn(v.p); done.add(v); }
    for (let q = 0; q < 3; q++) { min[q] = Math.min(min[q], v.p[q]); max[q] = Math.max(max[q], v.p[q]); }
  }
  const off = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];

  // normals, shared within a smoothing group
  const pos = [], uv = [], nor = [];
  const acc = new Map();
  const key = (p, g) => g + ":" + p.map(n => n.toFixed(3)).join(",");
  const list = tris.flat();
  for (const t of list) {
    const [A, B, C] = t.v.map(v => new THREE.Vector3(...v.p));
    t.n = B.sub(A).cross(C.sub(A));
    for (const v of t.v) {
      const k = key(v.p, t.g);
      if (!acc.has(k)) acc.set(k, new THREE.Vector3());
      acc.get(k).add(t.n);
    }
  }
  for (const t of list) for (const v of t.v) {
    pos.push((v.p[0] - off[0]) * MM, (v.p[1] - off[1]) * MM, (v.p[2] - off[2]) * MM);
    uv.push(...v.uv);
    const n = acc.get(key(v.p, t.g)).clone().normalize();
    nor.push(n.x, n.y, n.z);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.addGroup(0, tris[0].length * 3, 0);
  geo.addGroup(tris[0].length * 3, tris[1].length * 3, 1);

  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: .46, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: .46, metalness: .55 });
  plastic.name = "ivory plastic"; steel.name = "dull steel";

  const mesh = new THREE.Mesh(geo, [plastic, steel]);
  mesh.name = "knife";
  const group = new THREE.Group();
  group.name = "table knife";
  group.add(mesh);
  return group;
}
