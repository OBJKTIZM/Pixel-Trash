// Food storage container: cloudy plastic tub, stepped rim, warped teal snap lid
// still caught along the back, the front right corner melted and slumped.
import * as THREE from "three";

const MM = 0.001;
const TEX = 512;
const H = 60; // rim height of the tub, mm

// ---------------------------------------------------------------- noise
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ragged line height, periodic in the fraction t round the tub
function stainLine(t) {
  const w = Math.PI * 2 * t;
  return 40.5
    + 1.9 * Math.sin(w * 2 + 1.3) + 1.2 * Math.sin(w * 5 + 0.4)
    + 0.8 * Math.sin(w * 11 + 2.2) + 0.55 * Math.sin(w * 23 + 4.1)
    + 0.35 * Math.sin(w * 47 + 1.0)
    + 1.7 * (jag(t, 41) - 0.5) + 1.3 * (jag(t, 97) - 0.5);
}

// smooth value noise that closes on itself
function jag(t, n) {
  const at = (((t % 1) + 1) % 1) * n;
  const i = Math.floor(at), f = at - i;
  const h = (k) => { const v = Math.sin((k % n) * 127.1 + n) * 43758.5453; return v - Math.floor(v); };
  return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f);
}

// ---------------------------------------------------------------- outline
// Points run from +x toward +z. phi is the outward direction of each.
function outline(a, b, r, mids) {
  const pts = [];
  const add = (cx, cz, deg) => {
    const p = (deg * Math.PI) / 180;
    pts.push({ x: cx + r * Math.cos(p), z: cz + r * Math.sin(p), phi: p });
  };
  const ix = a - r, iz = b - r;
  add(ix, iz, 0); add(ix, iz, 45); add(ix, iz, 90);
  for (const x of mids.front) pts.push({ x, z: b, phi: Math.PI / 2 });
  add(-ix, iz, 90); add(-ix, iz, 135); add(-ix, iz, 180);
  add(-ix, -iz, 180); add(-ix, -iz, 225); add(-ix, -iz, 270);
  for (const x of mids.back) pts.push({ x, z: -b, phi: -Math.PI / 2 });
  add(ix, -iz, 270); add(ix, -iz, 315); add(ix, -iz, 360);
  return pts;
}

// fraction round the outline, and the two half strips the walls unwrap into
function unwrap(pts, cut) {
  const n = pts.length;
  const len = pts.map((p, i) => Math.hypot(pts[(i + 1) % n].x - p.x, pts[(i + 1) % n].z - p.z));
  const total = len.reduce((s, l) => s + l, 0);
  // half A: right side and front (segments n-1, 0 .. cut-1); half B: the rest
  const seg = [];
  for (const [half, list] of [
    [0, [n - 1, ...Array.from({ length: cut }, (_, i) => i)]],
    [1, Array.from({ length: n - 1 - cut }, (_, i) => cut + i)],
  ]) {
    const sum = list.reduce((s, i) => s + len[i], 0);
    let at = 0;
    for (const i of list) {
      seg[i] = { half, u0: at / sum, u1: (at + len[i]) / sum };
      at += len[i];
    }
  }
  // fraction t (0 at the start of half A) of a place in a half strip
  const sumA = [n - 1, ...Array.from({ length: cut }, (_, i) => i)].reduce((s, i) => s + len[i], 0);
  const tOf = (half, u) => (half === 0 ? (u * sumA) / total : (sumA + u * (total - sumA)) / total);
  return { seg, tOf, lenA: sumA, lenB: total - sumA };
}

// ---------------------------------------------------------------- atlas (px rectangles)
const AT = {
  lidTop: [2, 2, 278, 194],
  floor: [286, 2, 200, 132],
  bottom: [286, 140, 90, 58],
  outer: [[2, 200, 508, 82], [2, 286, 508, 82]],
  rim: [[2, 372, 508, 28], [2, 404, 508, 28]],
  inner: [[2, 436, 252, 60], [258, 436, 252, 60]],
  skirt: [[2, 499, 252, 11], [258, 499, 252, 11]],
};
const uvAt = ([x, y, w, h], u, v) => [(x + u * w) / TEX, 1 - (y + v * h) / TEX];

// ---------------------------------------------------------------- texture
function paint(tubMap, lidMap) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const rand = rng(7);

  const TUB = "#c2c6c1"; // milky white
  const TEAL = "#5f8481";

  const fill = ([x, y, w, h], c) => { g.fillStyle = c; g.fillRect(x - 2, y - 2, w + 4, h + 4); };
  const clip = ([x, y, w, h], fn) => {
    g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip(); fn(); g.restore();
  };
  const dab = (x, y, r, rgb, a) => {
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(${rgb},${a})`);
    grd.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  fill(AT.floor, TUB);
  fill(AT.bottom, TUB);
  for (const r of [...AT.outer, ...AT.rim, ...AT.inner]) fill(r, TUB);
  fill(AT.lidTop, TEAL);
  for (const r of AT.skirt) fill(r, TEAL);

  // slow soft unevenness
  const uneven = (rect, n, rad, dark, light, a) => clip(rect, () => {
    const [x, y, w, h] = rect;
    for (let i = 0; i < n; i++) {
      dab(x + rand() * w, y + rand() * h, rad * (0.5 + rand()), rand() < 0.5 ? dark : light, a * (0.5 + rand()));
    }
  });
  for (const r of AT.outer) uneven(r, 60, 34, "156,160,152", "240,243,238", 0.11);
  for (const r of AT.inner) uneven(r, 34, 24, "156,160,152", "240,243,238", 0.11);
  for (const r of AT.rim) uneven(r, 36, 18, "156,160,152", "240,243,238", 0.1);
  uneven(AT.bottom, 24, 22, "156,160,152", "240,243,238", 0.12);
  uneven(AT.lidTop, 90, 42, "42,62,62", "146,168,160", 0.12);
  for (const r of AT.skirt) uneven(r, 26, 14, "42,62,62", "146,168,160", 0.14);

  // ---- sauce stain inside: the plastic only tinted, up to one ragged line
  const TAN = "196,128,62";
  AT.inner.forEach((rect, half) => {
    const [x, y, w, h] = rect;
    const top = H, bottom = 2.5;
    const vOf = (ymm) => (top - ymm) / (top - bottom);
    clip(rect, () => {
      for (let px = -2; px <= w + 2; px++) {
        const t = tubMap.tOf(half, px / w);
        const ly = y + vOf(stainLine(t) + (rand() - 0.5) * 0.8) * h;
        const grd = g.createLinearGradient(0, ly, 0, y + h);
        grd.addColorStop(0, `rgba(142,76,30,${0.66 + 0.24 * jag(t, 29)})`);
        grd.addColorStop(0.11 + 0.1 * jag(t, 67), `rgba(${TAN},0.28)`);
        grd.addColorStop(0.82, `rgba(${TAN},0.29)`);
        grd.addColorStop(1, "rgba(160,96,46,0.42)");
        g.fillStyle = grd;
        g.fillRect(x + px, ly, 1, y + h + 2 - ly);
      }
      for (let i = 0; i < 40; i++) {
        const px = rand() * w;
        const low = stainLine(tubMap.tOf(half, px / w));
        dab(x + px, y + vOf(rand() * (low - 8) + 3) * h, 4 + rand() * 9, TAN, 0.08);
      }
      // gathered in the upright corners
      for (const u of tubMap.corners[half]) {
        for (let i = 0; i < 26; i++) {
          const ymm = 3 + rand() * rand() * 34;
          dab(x + u * w + (rand() - 0.5) * 6, y + vOf(ymm) * h, 3 + rand() * 5, "160,96,44", 0.09);
        }
      }
    });
  });

  // floor: the same thin tint, flat and even, darker only round its edge
  clip(AT.floor, () => {
    const [x, y, w, h] = AT.floor;
    g.fillStyle = `rgba(${TAN},0.24)`;
    g.fillRect(x - 2, y - 2, w + 4, h + 4);
    for (let i = 0; i < 50; i++) {
      dab(x + rand() * w, y + rand() * h, 14 + rand() * 22, rand() < 0.5 ? TAN : "240,240,232", 0.08);
    }
    for (const [inset, lw, a] of [[2, 14, 0.1], [3, 9, 0.12], [3, 4, 0.2]]) {
      g.strokeStyle = `rgba(150,90,42,${a})`; g.lineWidth = lw;
      g.beginPath(); g.roundRect(x + inset, y + inset, w - inset * 2, h - inset * 2, 27 - inset); g.stroke();
    }
  });

  // ---- outside: the stain only ghosts through as a faint warm tint
  AT.outer.forEach((rect, half) => {
    const [x, y, w, h] = rect;
    const top = H - 11;
    const vOf = (ymm) => (top - ymm) / top;
    clip(rect, () => {
      for (let px = -2; px <= w + 2; px++) {
        const t = tubMap.tOf(half, px / w);
        const ly = y + vOf(36 + (stainLine(t) - 40.5) * 0.5) * h;
        const grd = g.createLinearGradient(0, ly - 9, 0, y + h);
        grd.addColorStop(0, "rgba(198,142,86,0)");
        grd.addColorStop(0.34, "rgba(194,136,80,0.15)");
        grd.addColorStop(0.85, "rgba(194,136,80,0.16)");
        grd.addColorStop(1, "rgba(198,142,86,0.06)");
        g.fillStyle = grd;
        g.fillRect(x + px, ly - 9, 1, y + h + 11 - ly);
      }
      for (let i = 0; i < 30; i++) {
        dab(x + rand() * w, y + vOf(rand() * 24 + 3) * h, 8 + rand() * 16, "192,134,80", 0.06);
      }
    });
  });

  // ---- moulded details
  const line = (x0, y0, x1, y1, c, lw) => {
    g.strokeStyle = c; g.lineWidth = lw;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  for (const [x, y, w, h] of AT.outer) {
    // shade under the step, and the rounded turn into the base
    const grd = g.createLinearGradient(0, y - 2, 0, y + 11);
    grd.addColorStop(0, "rgba(58,52,38,0.42)");
    grd.addColorStop(1, "rgba(58,52,38,0)");
    g.fillStyle = grd; g.fillRect(x - 2, y - 2, w + 4, 13);
    line(x - 2, y + h - 8, x + w + 2, y + h - 8, "rgba(240,240,230,0.3)", 2);
    line(x - 2, y + h - 5.5, x + w + 2, y + h - 5.5, "rgba(70,64,48,0.22)", 2);
  }
  // rim band from the top of the strip down: ledge, outer face, top edge
  for (const [x, y, w] of AT.rim) {
    const band = (v0, v1, c) => { g.fillStyle = c; g.fillRect(x - 2, y + v0, w + 4, v1 - v0); };
    band(-2, 5, "rgba(70,62,44,0.20)");      // under the ledge
    band(6, 8, "rgba(244,244,232,0.4)");     // lower lip catches light
    band(12, 14, "rgba(68,60,42,0.34)");      // snap groove
    band(14, 16, "rgba(250,250,240,0.45)");
    band(21, 30, "rgba(240,240,228,0.16)");   // top of the rim
  }
  for (const [x, y, w, h] of AT.skirt) {
    g.fillStyle = "rgba(196,214,206,0.36)"; g.fillRect(x - 2, y - 2, w + 4, 4);
    g.fillStyle = "rgba(18,36,36,0.26)"; g.fillRect(x - 2, y + h - 4, w + 4, 3);
  }

  // lid: a raised middle panel with soft lit and shaded edges
  {
    const [x, y, w, h] = AT.lidTop;
    const rr = (inset, dx, dy, c, lw) => {
      g.strokeStyle = c; g.lineWidth = lw;
      g.beginPath();
      g.roundRect(x + inset + dx, y + inset + dy, w - inset * 2, h - inset * 2, 40 - inset * 0.7);
      g.stroke();
    };
    clip(AT.lidTop, () => {
      rr(22, 1.4, 2.2, "rgba(16,36,36,0.34)", 3.5);
      rr(22, -1.0, -1.4, "rgba(186,210,202,0.55)", 2.4);
      rr(7, 0.6, 1.0, "rgba(16,36,36,0.20)", 2);
      rr(7, -0.6, -1.0, "rgba(186,210,202,0.34)", 1.6);
    });

    // chalky scuffs: front left corner, a rubbed stretch of the front edge,
    // and one patch toward the back right; the rest stays plain
    clip(AT.lidTop, () => {
      const scuff = (cx, cy, rx, ry, ang, n, strokes) => {
        const c = Math.cos(ang), s = Math.sin(ang);
        const spot = (k) => {
          const q = rand() * Math.PI * 2, d = Math.pow(rand(), k);
          const lx = Math.cos(q) * d * rx, ly = Math.sin(q) * d * ry;
          return [x + cx + lx * c - ly * s, y + cy + lx * s + ly * c];
        };
        for (let i = 0; i < n; i++) {
          const [px, py] = spot(0.7);
          dab(px, py, 3 + rand() * 9, "200,208,194", 0.09 + rand() * 0.09);
        }
        g.lineCap = "round";
        for (let i = 0; i < strokes; i++) {
          const [sx, sy] = spot(0.75);
          const L = 4 + rand() * rand() * 24, a = ang + (rand() - 0.5) * 0.7;
          const ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L;
          const grd = g.createLinearGradient(sx, sy, ex, ey);
          grd.addColorStop(0, "rgba(216,221,206,0)");
          grd.addColorStop(0.4, `rgba(216,221,206,${0.22 + rand() * 0.34})`);
          grd.addColorStop(1, "rgba(216,221,206,0)");
          line(sx, sy, ex, ey, grd, 0.8 + rand() * 1.1);
        }
      };
      scuff(54, 144, 58, 32, -0.55, 150, 150);
      scuff(128, 178, 42, 11, 0.06, 50, 44);
      scuff(182, 181, 22, 8, -0.1, 18, 16);
      scuff(214, 56, 36, 20, 0.7, 60, 70);
    });
  }

  // the melted corner: the lip a shade warmer where the heat reached it
  clip(AT.rim[0], () => {
    const [x, y, w, h] = AT.rim[0];
    for (let i = 0; i < 60; i++) {
      const du = (rand() - 0.5) + (rand() - 0.5);
      dab(x + tubMap.corners[0][0] * w + du * 56, y + rand() * h, 5 + rand() * 8, "164,128,76", 0.08);
    }
  });

  // bottom: a plain moulded ring
  {
    const [x, y, w, h] = AT.bottom;
    g.strokeStyle = "rgba(70,62,44,0.22)"; g.lineWidth = 2;
    g.beginPath(); g.roundRect(x + 8, y + 7, w - 16, h - 14, 9); g.stroke();
  }

  // fine grain everywhere
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const grain = rng(99);
  const coarse = new Float32Array(257 * 257).map(() => grain() - 0.5);
  for (let py = 0; py < TEX; py++) {
    for (let px = 0; px < TEX; px++) {
      const k = (py * TEX + px) * 4;
      const n = coarse[(py >> 1) * 257 + (px >> 1)] * 7 + (grain() - 0.5) * 6;
      d[k] += n; d[k + 1] += n; d[k + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry
function builder() {
  const pos = [], nor = [], uv = [];
  const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
  return {
    // A band of faces sharing smooth normals. Each face is a list of corners
    // {p:[x,y,z], uv:[u,v], key, n?}, wound to face outward.
    band(faces) {
      const tris = [];
      for (const f of faces) for (let i = 1; i < f.length - 1; i++) tris.push([f[0], f[i], f[i + 1]]);
      const sum = new Map();
      for (const t of tris) {
        const [a, b, c] = t.map((q) => V(q.p));
        const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        t.forEach((q, i) => {
          const o = V(t[i].p), e1 = V(t[(i + 1) % 3].p).sub(o), e2 = V(t[(i + 2) % 3].p).sub(o);
          const acc = sum.get(q.key) || new THREE.Vector3();
          sum.set(q.key, acc.addScaledVector(n, e1.angleTo(e2)));
        });
      }
      for (const t of tris) {
        for (const q of t) {
          pos.push(q.p[0] * MM, q.p[1] * MM, q.p[2] * MM);
          const n = q.n ? V(q.n).normalize() : sum.get(q.key).clone().normalize();
          nor.push(n.x, n.y, n.z);
          uv.push(q.uv[0], q.uv[1]);
        }
      }
    },
    geometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    },
  };
}

// zigzag a convex ring into triangles, no centre point
function zigzag(ids, start) {
  const n = ids.length, out = [];
  let lo = start, hi = (start + n - 1) % n, turn = 0;
  for (let k = 0; k < n - 2; k++) {
    if (turn === 0) { const nx = (lo + 1) % n; out.push([ids[lo], ids[nx], ids[hi]]); lo = nx; }
    else { const pv = (hi + n - 1) % n; out.push([ids[lo], ids[pv], ids[hi]]); hi = pv; }
    turn ^= 1;
  }
  return out;
}

// faces between a lower and an upper chain of corners, both ordered along u
function stitch(lo, hi) {
  const out = [];
  let i = 0, j = 0;
  while (i < lo.length - 1 || j < hi.length - 1) {
    const up = j < hi.length - 1 && (i === lo.length - 1 || hi[j + 1].u <= lo[i + 1].u);
    const f = up ? [lo[i], hi[j], hi[++j]] : [lo[i], hi[j], lo[++i]];
    if (new Set(f.map((q) => q.key)).size === 3) out.push(f);
  }
  return out;
}

// The tub outline. Extra points (base: false) exist only on the upper rings,
// where the melted corner needs a smooth curve. sag is 0..1 at each point.
function tubRing(a, b, r, y) {
  const ix = a - r, iz = b - r, pts = [];
  const add = (x, z, phi, base, far) => pts.push({ x, z, y, phi, base, far });
  const arc = (cx, cz, deg, base, far) => {
    const p = (deg * Math.PI) / 180;
    add(cx + r * Math.cos(p), cz + r * Math.sin(p), p, base, far);
  };
  // far: [distance along the edge from the corner's middle, reach on that side]
  arc(ix, iz, 0, true, [23, 96]);
  arc(ix, iz, 22.5, false, [11.6, 96]);
  arc(ix, iz, 45, true, [0, 96]);
  arc(ix, iz, 67.5, false, [11.6, 92]);
  arc(ix, iz, 90, true, [23, 92]);
  for (const [x, d] of [[48, 38.5], [28, 58.5], [6, 80.5]]) add(x, b, Math.PI / 2, false, [d, 92]);
  arc(-ix, iz, 90, true); arc(-ix, iz, 135, true); arc(-ix, iz, 180, true);
  arc(-ix, -iz, 180, true); arc(-ix, -iz, 225, true); arc(-ix, -iz, 270, true);
  arc(ix, -iz, 270, true); arc(ix, -iz, 315, true); arc(ix, -iz, 360, true, [98, 110]);
  add(a, 8, 0, false, [52.5, 96]);
  for (const p of pts) p.sag = p.far ? 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, p.far[0] / p.far[1])) : 0;
  return pts;
}

function makeTub() {
  // outside bottom edge up to the rim, over it, and down inside
  const R = [
    tubRing(88, 58, 24, 0),
    tubRing(93, 63, 27, H - 11),
    tubRing(96.6, 66.6, 29, H - 11),
    tubRing(97.2, 67.2, 29.5, H),
    tubRing(93.6, 63.6, 26.5, H),
    tubRing(86, 56, 22, 2.5),
  ];
  const belly = tubRing(90.5, 60.5, 25.5, 0);
  const n = R[0].length;
  const move = (p, dr, dy) => {
    p.x += Math.cos(p.phi) * dr;
    p.z += Math.sin(p.phi) * dr;
    p.y -= dy;
  };

  // u along the two half strips the walls unwrap into
  const ref = tubRing(95, 65, 28, 0);
  const halves = [
    [n - 2, n - 1, ...Array.from({ length: 11 }, (_, i) => i)], // right side, front
    Array.from({ length: n - 11 }, (_, i) => 10 + i),           // left side, back
  ];
  const lens = halves.map((list) => list.slice(1).map((i, k) => Math.hypot(ref[i].x - ref[list[k]].x, ref[i].z - ref[list[k]].z)));
  const sums = lens.map((l) => l.reduce((s, v) => s + v, 0));
  const us = halves.map((list, h) => {
    let at = 0;
    return list.map((_, k) => (k === 0 ? 0 : (at += lens[h][k - 1]) / sums[h]));
  });
  const total = sums[0] + sums[1];
  const uOf = (h, idx) => us[h][halves[h].indexOf(idx)];
  const map = {
    tOf: (h, u) => (h === 0 ? (u * sums[0]) / total : (sums[0] + u * sums[1]) / total),
    corners: [[uOf(0, 2), 0.02], [uOf(1, 11), uOf(1, 14)]], // melted one first
  };

  // the melted corner: the rim sags in one smooth curve, the wall below bellies out
  const DROP = 25;
  const share = [0, 0.82, 0.82, 1, 0.96, 0];
  const pull = [1.5, 1.5, 2.5, 2.5, 0, 0.5];
  R.forEach((rg, j) => rg.forEach((p) => move(p, pull[j] * p.sag, DROP * share[j] * p.sag)));
  belly.forEach((p, i) => {
    p.y = R[1][i].y * 0.5;
    move(p, 7 * p.sag * p.sag, 0);
  });
  const BELLY = [0, 1, 2, 3, 4, 5];

  const B = builder();
  const P = (p) => [p.x, p.y, p.z];

  // a wall band from ring j to ring j+1; v0 at ring j, v1 at ring j+1
  const wall = (j, rects, v0, v1, slope) => {
    const faces = [];
    halves.forEach((list, h) => {
      const at = (p, idx, u, v, tag) => {
        const q = { p: P(p), uv: uvAt(rects[h], u, v), key: `${tag}${idx}`, u };
        if (slope !== null && p.sag < 0.03) {
          q.n = [Math.cos(p.phi) * Math.cos(slope), Math.sin(slope), Math.sin(p.phi) * Math.cos(slope)];
        }
        return q;
      };
      const chain = (rg, v, tag, baseOnly) => list
        .map((idx, k) => (baseOnly && !rg[idx].base ? null : at(rg[idx], idx, us[h][k], v, tag)))
        .filter(Boolean);
      // the lowest rings carry only the base points
      const lo = chain(R[j], v0, "a", j === 0);
      const hi = chain(R[j + 1], v1, "b", j + 1 === 5);
      if (j === 0 && h === 0) {
        // one more ring round the melted corner for the belly
        const mid = [];
        list.forEach((idx, k) => {
          if (BELLY.includes(idx)) mid.push(at(belly[idx], idx, us[h][k], (v0 + v1) / 2, "m"));
          else if (R[0][idx].base && (idx === n - 2 || idx > 7 && idx < 11)) {
            mid.push(at(R[0][idx], idx, us[h][k], v0, "a"));
          }
        });
        faces.push(...stitch(lo, mid), ...stitch(mid, hi));
      } else faces.push(...stitch(lo, hi));
    });
    B.band(faces);
  };

  const lean = (dr, dy) => Math.atan2(-dr, dy);
  wall(0, AT.outer, 1, 0, lean(5, 49));
  // ledge, outer rim face, rim top share one strip
  wall(1, AT.rim, 0, 5 / 28, null);
  wall(2, AT.rim, 21 / 28, 6 / 28, lean(0.6, 11));
  wall(3, AT.rim, 21 / 28, 1, null);
  wall(4, AT.inner, 0, 1, Math.PI - Math.atan2(7.6, 57.5));

  // floor inside and the underside
  const flat = (rg, rect, a, b, up) => {
    const ids = rg.filter((p) => p.base).map((p, i) => ({
      p: P(p),
      uv: uvAt(rect, (p.x + a) / (2 * a), up ? (p.z + b) / (2 * b) : (b - p.z) / (2 * b)),
      key: `f${i}`,
      n: [0, up ? 1 : -1, 0],
    }));
    B.band(zigzag(ids, 2).map((t) => (up ? [t[0], t[2], t[1]] : t)));
  };
  flat(R[5], AT.floor, 88, 58, true);
  flat(R[0], AT.bottom, 93, 63, false);

  return { geo: B.geometry(), map };
}

function makeLid() {
  const mids = { front: [0], back: [0] };
  const top = outline(98.6, 68.6, 30, mids).map((p) => ({ ...p, y: H + 2.6 }));
  const low = outline(100, 70, 31, mids).map((p) => ({ ...p, y: H - 5.6 }));
  const zh = -67; // the edge it still hangs on

  // tilt about the back rim, more on the left than the right, plus the warp
  const bend = (p) => {
    const t = (p.z - zh) / 137;
    const liftAt = 15.8 - 4.5 * (p.x / 100);
    const sin = (liftAt / 137);
    const cos = Math.sqrt(1 - sin * sin);
    const dy = p.y - H, dz = p.z - zh;
    let y = H + dy * cos + dz * sin;
    const z = zh + dz * cos - dy * sin;
    const front = Math.max(0, t);
    if (Math.abs(p.x) < 1) y += 4.0 * front;                  // middle bows up
    if (p.x < -60 && p.z > 0) y += 2.0 * front * front;        // corner curls
    return [p.x, y, z];
  };

  const map = unwrap(outline(99, 69, 30, mids), 7);
  const n = top.length;
  const B = builder();
  const [lx, lz] = [100, 70];

  const ids = top.map((p, i) => ({
    p: bend(p),
    uv: uvAt(AT.lidTop, (p.x + lx) / (2 * lx), (p.z + lz) / (2 * lz)),
    key: `t${i}`,
  }));
  B.band(zigzag(ids, 2).map((t) => [t[0], t[2], t[1]]));

  const faces = [];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    const s = map.seg[i];
    const rect = AT.skirt[s.half];
    const at = (rg, idx, u, v, tag) => {
      const p = rg[idx];
      const base = bend(p);
      const out = bend({ ...p, x: p.x, y: p.y + 0.12, z: p.z + Math.sin(p.phi) });
      const dir = [Math.cos(p.phi), out[1] - base[1], out[2] - base[2]];
      return { p: base, uv: uvAt(rect, u, v), key: `${tag}${idx}`, n: dir };
    };
    faces.push([
      at(low, i, s.u0, 1, "l"), at(top, i, s.u0, 0, "u"),
      at(top, k, s.u1, 0, "u"), at(low, k, s.u1, 1, "l"),
    ]);
  }
  B.band(faces);
  return B.geometry();
}

export default function make() {
  const tub = makeTub();
  const lidGeo = makeLid();
  const lidMap = unwrap(outline(99, 69, 30, { front: [0], back: [0] }), 7);
  const map = paint(tub.map, lidMap);

  // a little of its own colour given back, as light comes through cloudy plastic
  const plastic = new THREE.MeshStandardMaterial({
    map, roughness: 0.38, metalness: 0,
    emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.04,
  });
  plastic.name = "cloudy plastic";
  const teal = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0, side: THREE.DoubleSide });
  teal.name = "teal lid";

  const group = new THREE.Group();
  group.name = "food storage container";
  const body = new THREE.Mesh(tub.geo, plastic);
  body.name = "tub";
  const lid = new THREE.Mesh(lidGeo, teal);
  lid.name = "lid";
  body.castShadow = body.receiveShadow = true;
  lid.castShadow = lid.receiveShadow = true;
  group.add(body, lid);
  return group;
}
