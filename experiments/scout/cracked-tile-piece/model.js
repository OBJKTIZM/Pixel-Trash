import * as THREE from "three";

// A broken piece of glazed floor tile, 145 x 110 x 9 mm, with mortar still stuck
// under its right end and a crack right across. All sizes below are in mm.

const S = 512;
const TOP = { x: 0, y: 0, w: 448, h: 340 };      // glaze face, seen from above
const UNDER = { x: 0, y: 344, w: 170, h: 129 };  // unglazed back
const CLAY = { x: 176, y: 344, w: 336, h: 40 };  // broken edge
const CLAY2 = { x: 176, y: 388, w: 336, h: 40 }; // broken edge, second run
const GROUT = { x: 176, y: 432, w: 336, h: 40 }; // finished edge
const MORTAR = { x: 0, y: 476, w: 512, h: 36 };
const PPM = TOP.w / 145;

// Outline on plan, [x, z]. +z is the front.
const C = [-72.5, 55];     // the one true square corner
const A = [-55, 55];       // chip, on the front edge
const B = [-72.5, 41];     // chip, on the left edge
const D = [-61.5, 46];     // chip, the bend of its lip
const CF = [4, 55];        // crack, front end
const CM = [-6, 5];        // crack, middle
const CB = [1, -47];       // crack, back end
const FEND = [49, 55];     // front finished edge ends
const R1 = [56, -3];
const R2 = [72.5, -23];
const K2 = [35, -55];
const K1 = [-36, -54];
const LEND = [-72.5, -35]; // left finished edge ends
const MI = [19, 9];        // inner tip of the mortar

// The corner half has sunk toward the crack. The mortar half climbs to the right.
const leftTop = (p) => 9 - 1.6 * (p[0] + 72.5) / 75;
const lift = (p) => 8 * (p[0] + 6) / 78.5;
const rightTop = (p) => 9 + lift(p);

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(20261223);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const dab = (x, y, r, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(c, a));
    gr.addColorStop(0.55, rgba(c, a * 0.65));
    gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const inRect = (r, fn) => {
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    fn();
    g.restore();
  };
  const fill = (r, c) => { g.fillStyle = rgba(c, 1); g.fillRect(r.x, r.y, r.w, r.h); };

  const SAGE = [111, 125, 100];
  const BRICK = [132, 71, 54];
  const GREY = [126, 123, 113];
  const DIRT = [66, 55, 40];

  // ---- glaze face ----
  const tp = (p) => [(p[0] + 72.5) * PPM, (p[1] + 55) * PPM];
  inRect(TOP, () => {
    fill(TOP, SAGE);
    for (let i = 0; i < 70; i++) {
      const c = R() < 0.5 ? [99, 113, 91] : [124, 135, 110];
      dab(R() * TOP.w, R() * TOP.h, 30 + R() * 60, c, 0.14 + R() * 0.12);
    }

    // Old grout and trodden-in dirt along the two finished edges.
    const edge = (from, to, inward, seed) => {
      const r = rng(seed);
      const [x0, y0] = tp(from), [x1, y1] = tp(to);
      const len = Math.hypot(x1 - x0, y1 - y0);
      const at = (t, d) => [x0 + (x1 - x0) * t + inward[0] * d, y0 + (y1 - y0) * t + inward[1] * d];
      // wide faint stain, patchy
      for (let i = 0; i < 26; i++) {
        const [x, y] = at(r(), 4 + r() * 24);
        dab(x, y, 8 + r() * 20, [92, 82, 56], 0.1 + r() * 0.16);
      }
      // the grout itself: a continuous crust whose width swells and thins
      const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6;
      const width = (u) => Math.max(3, 10 + 6 * Math.sin(u * 9 + p1) + 4.5 * Math.sin(u * 23 + p2) + 3 * Math.sin(u * 57 + p3));
      for (let i = 0; i < len * 4; i++) {
        const u = r();
        const [x, y] = at(u, Math.pow(r(), 1.4) * width(u));
        const k = r();
        const c = k < 0.45 ? [116, 108, 89] : k < 0.8 ? [88, 77, 58] : [136, 128, 108];
        dab(x, y, 1.2 + r() * 3.6, c, 0.2 + r() * 0.4);
      }
      // two or three places where it spread further in
      for (const [u, n] of [[0.22 + r() * 0.1, 70], [0.6 + r() * 0.2, 45]]) {
        for (let i = 0; i < n; i++) {
          const [x, y] = at(u + (r() - 0.5) * 0.16, Math.pow(r(), 1.3) * 30);
          dab(x, y, 2 + r() * 7, r() < 0.5 ? [96, 83, 56] : [112, 102, 80], 0.08 + r() * 0.2);
        }
      }
      for (let i = 0; i < 220; i++) {
        const [x, y] = at(r(), Math.pow(r(), 2) * 7);
        dab(x, y, 1.5 + r() * 3, DIRT, 0.25 + r() * 0.35);
      }
    };
    edge(C, FEND, [0, -1], 11);
    edge(C, LEND, [1, 0], 29);
    // dirt heaped in the corner
    for (let i = 0; i < 90; i++) {
      const [x, y] = tp([-72.5 + Math.pow(R(), 1.6) * 24, 55 - Math.pow(R(), 1.6) * 24]);
      dab(x, y, 2 + R() * 7, R() < 0.5 ? DIRT : [98, 84, 58], 0.12 + R() * 0.22);
    }

    // The crack: a soft soaked halo, then a thin ragged dark line of changing width.
    const path = [CB, [-1.5, -33], [-1, -22], [-5.5, -10], CM, [-3, 13], [-2.5, 27], [1.5, 39], CF].map(tp);
    const walk = (step, fn) => {
      for (let i = 0; i < path.length - 1; i++) {
        const [x0, y0] = path[i], [x1, y1] = path[i + 1];
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step);
        for (let j = 0; j <= n; j++) fn(x0 + (x1 - x0) * j / n, y0 + (y1 - y0) * j / n);
      }
    };
    walk(3.5, (x, y) => {
      const wide = 0.5 + 0.5 * Math.sin(y * 0.031 + 1.3) * Math.sin(y * 0.083);
      dab(x + (R() - 0.5) * 16, y + (R() - 0.5) * 8, 5 + wide * 13 + R() * 6, [82, 70, 45], 0.09 + R() * 0.11);
    });
    walk(1.1, (x, y) => {
      const w = 1.6 + 1.4 * Math.abs(Math.sin(y * 0.047) + 0.5 * Math.sin(y * 0.19));
      dab(x + (R() - 0.5) * 2.4, y + (R() - 0.5) * 1.5, w + R() * 1.2, [40, 32, 24], 0.55 + R() * 0.35);
    });
    // where dirty water pooled at the low ends of the crack
    for (const [p, n] of [[CF, 55], [CM, 30]]) {
      const [x, y] = tp(p);
      for (let i = 0; i < n; i++) {
        dab(x - R() * 26 + 6, y + (R() - 0.6) * 34, 3 + R() * 10, [72, 58, 37], 0.08 + R() * 0.18);
      }
    }
    // hairline running off the crack
    g.strokeStyle = "rgba(52,44,32,0.55)";
    let [hx, hy] = tp(CM);
    for (let i = 0; i < 11; i++) {
      const nx = hx - 4 - R() * 4, ny = hy + (R() - 0.3) * 8;
      g.lineWidth = 1.8 * (1 - i / 13);
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(nx, ny); g.stroke();
      hx = nx; hy = ny;
    }

    // Ragged lip of the corner chip, where the glaze flaked a little further.
    for (const [from, to] of [[B, D], [D, A]]) {
      const [x0, y0] = tp(from), [x1, y1] = tp(to);
      for (let i = 0; i < 55; i++) {
        const t = R(), d = Math.pow(R(), 1.6) * 5;
        dab(x0 + (x1 - x0) * t + d * 0.62, y0 + (y1 - y0) * t - d * 0.78, 1 + R() * 2.4,
          R() < 0.7 ? [128, 72, 53] : [100, 62, 46], 0.75);
      }
    }
    // grime settled back over the chip's lip
    const [cx, cy] = tp(D);
    for (let i = 0; i < 40; i++) {
      dab(cx - 14 + R() * 26, cy - 12 + R() * 26, 2 + R() * 5, DIRT, 0.1 + R() * 0.2);
    }
  });

  // ---- broken edges: brick-red body under a thin skin of glaze ----
  for (const [rect, seed] of [[CLAY, 5], [CLAY2, 71]]) {
    const r = rng(seed);
    inRect(rect, () => {
      fill(rect, BRICK);
      for (let i = 0; i < 90; i++) {
        dab(rect.x + r() * rect.w, rect.y + r() * rect.h, 5 + r() * 14,
          r() < 0.5 ? [108, 55, 42] : [150, 86, 66], 0.3 + r() * 0.3);
      }
      for (let i = 0; i < 420; i++) {
        dab(rect.x + r() * rect.w, rect.y + 8 + r() * (rect.h - 8), 0.8 + r() * 1.6,
          r() < 0.6 ? [76, 38, 30] : [166, 115, 93], 0.55 + r() * 0.3);
      }
      // dirt low down
      for (let i = 0; i < 90; i++) {
        dab(rect.x + r() * rect.w, rect.y + 30 + r() * 10, 3 + r() * 8, DIRT, 0.12 + r() * 0.22);
      }
      // glaze skin, its lower side uneven
      for (let x = 0; x < rect.w; x += 2) {
        const d = 5.5 + Math.sin(x * 0.07 + seed) * 1 + (r() - 0.5) * 2.4;
        g.fillStyle = "rgb(122,135,108)";
        g.fillRect(rect.x + x, rect.y, 2, d);
        g.fillStyle = "rgba(196,184,154,0.55)";
        g.fillRect(rect.x + x, rect.y + d, 2, 1.6);
      }
    });
  }

  // the chip face looks up at the sky, so its patch is painted darker and dirtied
  inRect({ x: CLAY2.x + 244, y: CLAY2.y + 2, w: 74, h: 38 }, () => {
    const r = rng(211);
    fill({ x: CLAY2.x + 244, y: CLAY2.y + 2, w: 74, h: 38 }, [112, 63, 49]);
    for (let i = 0; i < 90; i++) {
      dab(CLAY2.x + 244 + r() * 74, CLAY2.y + r() * 40, 1 + r() * 3, r() < 0.5 ? [72, 38, 30] : [142, 92, 72], 0.5);
    }
    for (let i = 0; i < 50; i++) {
      dab(CLAY2.x + 244 + r() * 74, CLAY2.y + 22 + r() * 18, 3 + r() * 8, DIRT, 0.15 + r() * 0.25);
    }
  });

  // ---- finished edges: straight tile side, crusted with old grout ----
  inRect(GROUT, () => {
    const r = rng(97);
    fill(GROUT, [128, 104, 84]);
    for (let i = 0; i < 1100; i++) {
      const x = GROUT.x + r() * GROUT.w;
      const low = 9 + 7 * Math.sin(x * 0.043) * Math.sin(x * 0.017 + 2);
      const y = GROUT.y + low + Math.pow(r(), 0.8) * (GROUT.h - low);
      const k = r();
      dab(x, y, 2 + r() * 5, k < 0.45 ? [120, 111, 93] : k < 0.8 ? [88, 78, 61] : [144, 135, 115], 0.4 + r() * 0.45);
    }
    for (let i = 0; i < 120; i++) {
      dab(GROUT.x + r() * GROUT.w, GROUT.y + r() * GROUT.h, 2 + r() * 7, DIRT, 0.12 + r() * 0.25);
    }
    fill({ x: GROUT.x, y: GROUT.y, w: GROUT.w, h: 6 }, [112, 124, 99]);
    for (let i = 0; i < 130; i++) {
      dab(GROUT.x + r() * GROUT.w, GROUT.y + 3 + r() * 5, 1.5 + r() * 4, [100, 89, 66], 0.3 + r() * 0.4);
    }
  });

  // ---- mortar: sandy grey ----
  inRect(MORTAR, () => {
    const r = rng(131);
    fill(MORTAR, GREY);
    for (let i = 0; i < 110; i++) {
      dab(MORTAR.x + r() * MORTAR.w, MORTAR.y + r() * MORTAR.h, 6 + r() * 14,
        r() < 0.5 ? [105, 101, 92] : [144, 140, 129], 0.3 + r() * 0.3);
    }
    for (let i = 0; i < 700; i++) {
      dab(MORTAR.x + r() * MORTAR.w, MORTAR.y + r() * MORTAR.h, 0.8 + r() * 2,
        r() < 0.6 ? [82, 77, 68] : [156, 151, 138], 0.45 + r() * 0.3);
    }
    for (let i = 0; i < 140; i++) {
      dab(MORTAR.x + r() * MORTAR.w, MORTAR.y + 24 + r() * 14, 3 + r() * 9, DIRT, 0.12 + r() * 0.24);
    }
  });

  // ---- back of the tile ----
  inRect(UNDER, () => {
    const r = rng(151);
    fill(UNDER, [142, 92, 68]);
    for (let y = 8; y < UNDER.h; y += 17) {
      for (let x = 8; x < UNDER.w; x += 17) {
        g.fillStyle = "rgba(92,52,38,0.5)";
        g.fillRect(UNDER.x + x, UNDER.y + y, 9, 9);
        g.fillStyle = "rgba(186,132,104,0.45)";
        g.fillRect(UNDER.x + x, UNDER.y + y + 9, 9, 1.5);
      }
    }
    for (let i = 0; i < 260; i++) {
      dab(UNDER.x + r() * UNDER.w * 0.7, UNDER.y + Math.pow(r(), 0.7) * UNDER.h, 2 + r() * 8,
        r() < 0.6 ? GREY : DIRT, 0.15 + r() * 0.3);
    }
  });

  // Fine grain and a slow unevenness over everything.
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  const lattice = (cell, seed) => {
    const n = Math.ceil(S / cell) + 2, r = rng(seed);
    const v = Array.from({ length: n * n }, () => r() * 2 - 1);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy;
      tx *= tx * (3 - 2 * tx); ty *= ty * (3 - 2 * ty);
      const at = (i, j) => v[j * n + i];
      return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) +
        (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
    };
  };
  const fine = lattice(1.7, 3), mid = lattice(4, 9), slow = lattice(70, 17);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const k = 1 + fine(x, y) * 0.06 + mid(x, y) * 0.028 + slow(x, y) * 0.05;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const parts = { glaze: { pos: [], uv: [] }, body: { pos: [], uv: [] } };

  // Each corner is {p: [x, y, z] in mm, t: [px, py] on the canvas}.
  const tri = (part, a, b, c, out) => {
    const u = [0, 1, 2].map((i) => b.p[i] - a.p[i]);
    const v = [0, 1, 2].map((i) => c.p[i] - a.p[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const flip = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0;
    for (const q of flip ? [a, c, b] : [a, b, c]) {
      parts[part].pos.push(q.p[0] / 1000, q.p[1] / 1000, q.p[2] / 1000);
      parts[part].uv.push(q.t[0] / S, 1 - q.t[1] / S);
    }
  };
  const flat = (part, pts, height, rect, up) => {
    const shape = pts.map((p) => new THREE.Vector2(p[0], p[1]));
    const verts = pts.map((p) => ({
      p: [p[0], height(p), p[1]],
      t: [rect.x + (p[0] + 72.5) / 145 * rect.w, rect.y + (p[1] + 55) / 110 * rect.h],
    }));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(shape, [])) {
      tri(part, verts[i], verts[j], verts[k], [0, up, 0]);
    }
  };

  // Glaze face, one half each side of the crack.
  flat("glaze", [A, CF, CM, CB, K1, LEND, B, D], leftTop, TOP, 1);
  flat("glaze", [CF, FEND, R1, R2, K2, CB, CM], rightTop, TOP, 1);

  // The step where the corner half has sunk.
  const stepV = (p, y) => ({ p: [p[0], y, p[1]], t: [CLAY.x + 40 + (p[1] + 55) * PPM, CLAY.y + 7 + (rightTop(p) - y) * 3.5] });
  for (const [a, b] of [[CF, CM], [CM, CB]]) {
    tri("body", stepV(a, leftTop(a)), stepV(b, leftTop(b)), stepV(b, rightTop(b)), [-1, 0, 0]);
    tri("body", stepV(a, leftTop(a)), stepV(b, rightTop(b)), stepV(a, rightTop(a)), [-1, 0, 0]);
  }

  // Side walls. Broken faces lean a little, so the foot of each point is shifted.
  const foot = new Map([[K1, [-35, -51.5]], [K2, [34, -52]], [R2, [69.5, -22]], [R1, [58.5, -2]]]);
  const bot = (p, y) => [(foot.get(p) || p)[0], y, (foot.get(p) || p)[1]];
  const wall = (a, b, rect, off, topA, topB, loop) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const out = [-dz, 0, dx];
    const v = loop.map(([end, p, y]) => {
      const top = end ? topB : topA;
      return { p, t: [rect.x + off + (end ? len : 0) * PPM, rect.y + 1 + Math.max(0, top - y) * 3.5] };
    });
    return { v, out };
  };
  const quad = (a, b, rect, off, height, yA = 0, yB = 0) => {
    const ta = height(a), tb = height(b);
    const { v, out } = wall(a, b, rect, off, ta, tb, [
      [0, bot(a, yA), yA], [1, bot(b, yB), yB],
      [1, [b[0], tb, b[1]], tb], [0, [a[0], ta, a[1]], ta],
    ]);
    tri("body", v[0], v[1], v[2], out);
    tri("body", v[0], v[2], v[3], out);
  };

  // Front, corner half, with the chip taken out of the corner.
  const chipY = 2.6;
  {
    const { v, out } = wall(C, CF, GROUT, 4, 9, leftTop(CF), [
      [0, [C[0], 0, C[1]], 0], [1, [CF[0], 0, CF[1]], 0],
      [1, [CF[0], leftTop(CF), CF[1]], leftTop(CF)],
      [0, [A[0], leftTop(A), A[1]], leftTop(A)], [0, [C[0], chipY, C[1]], chipY],
    ]);
    v[3].t[0] += (A[0] - C[0]) * PPM;
    tri("body", v[0], v[1], v[4], out);
    tri("body", v[4], v[1], v[3], out);
    tri("body", v[3], v[1], v[2], out);
  }
  // Left finished edge.
  {
    const { v, out } = wall(LEND, C, GROUT, 40, leftTop(LEND), 9, [
      [0, [LEND[0], 0, LEND[1]], 0], [1, [C[0], 0, C[1]], 0],
      [1, [C[0], chipY, C[1]], chipY],
      [1, [B[0], 9, B[1]], 9], [0, [LEND[0], 9, LEND[1]], 9],
    ]);
    v[3].t[0] -= (C[1] - B[1]) * PPM;
    tri("body", v[0], v[1], v[2], out);
    tri("body", v[0], v[2], v[3], out);
    tri("body", v[0], v[3], v[4], out);
  }
  // The chip face itself.
  {
    const q = (p, y, tx, ty) => ({ p: [p[0], y, p[1]], t: [CLAY2.x + tx, CLAY2.y + ty] });
    tri("body", q(A, leftTop(A), 250, 7), q(D, leftTop(D), 286, 5), q(C, chipY, 278, 36), [-1, 1, 1]);
    tri("body", q(D, leftTop(D), 286, 5), q(B, leftTop(B), 312, 8), q(C, chipY, 278, 36), [-1, 1, 1]);
  }

  // Broken edges of the corner half.
  quad(K1, LEND, CLAY, 6, leftTop);
  quad(CB, K1, CLAY, 160, leftTop);

  // Crack ends on the mortar half: the taller wall takes the other half's corner too.
  const endWall = (a, b, rect, off, crackIsA) => {
    const c = crackIsA ? a : b, o = crackIsA ? b : a;
    const e = crackIsA ? 0 : 1, f = 1 - e;
    const yo = o === FEND || o === K2 ? lift(o) : 0;
    const { v, out } = wall(a, b, rect, off, rightTop(a), rightTop(b), [
      [e, [c[0], 0, c[1]], 0], [f, bot(o, yo), yo],
      [f, [o[0], rightTop(o), o[1]], rightTop(o)],
      [e, [c[0], rightTop(c), c[1]], rightTop(c)],
      [e, [c[0], leftTop(c), c[1]], leftTop(c)],
    ]);
    tri("body", v[0], v[1], v[4], out);
    tri("body", v[4], v[1], v[2], out);
    tri("body", v[4], v[2], v[3], out);
  };
  endWall(CF, FEND, GROUT, 170, true);
  endWall(K2, CB, CLAY, 20, false);

  // Broken edges of the mortar half: 9 mm of clay above the mortar.
  quad(FEND, R1, CLAY2, 10, rightTop, lift(FEND), lift(R1));
  quad(R1, R2, CLAY2, 220, rightTop, lift(R1), lift(R2));
  quad(R2, K2, CLAY, 130, rightTop, lift(R2), lift(K2));

  // Backs of both halves (the part under the mortar is left out).
  const zero = () => 0;
  const under = (p) => (p === CF || p === CM || p === CB ? 0 : lift(p));
  const backPts = (pts, height) => {
    const moved = pts.map((p) => {
      const q = foot.get(p) || p;
      return { p: [q[0], height(p), q[1]], t: [UNDER.x + (q[0] + 72.5) / 145 * UNDER.w, UNDER.y + (q[1] + 55) / 110 * UNDER.h], s: new THREE.Vector2(q[0], q[1]) };
    });
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(moved.map((m) => m.s), [])) {
      tri("body", moved[i], moved[j], moved[k], [0, -1, 0]);
    }
  };
  backPts([C, CF, CM, CB, K1, LEND], zero);
  backPts([CF, FEND, MI, K2, CB, CM], under);

  // The mortar slab: walls down to the ground, drawn in a little at the foot.
  const ring = [FEND, R1, R2, K2, MI];
  const base = [[49, 53], [63.5, -4], [71.5, -24], [34, -52], [22, 8]];
  let off = 6;
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const a = ring[i], b = ring[j];
    const qa = foot.get(a) || a, qb = foot.get(b) || b;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * PPM;
    const u = off + len > MORTAR.w ? 30 : off;
    off = u + len + 4;
    const m = (p, y, tx, depth) => ({ p: [p[0], y, p[1]], t: [MORTAR.x + tx, MORTAR.y + 2 + depth * 3.8] });
    const t0 = m(qa, lift(a), u, 0), t1 = m(qb, lift(b), u + len, 0);
    const b0 = m(base[i], 0, u, lift(a)), b1 = m(base[j], 0, u + len, lift(b));
    const out = [-(b[1] - a[1]), 0, b[0] - a[0]];
    tri("body", b0, b1, t1, out);
    tri("body", b0, t1, t0, out);
  }
  {
    const verts = base.map((p) => ({ p: [p[0], 0, p[1]], t: [MORTAR.x + 40 + (p[0] - 20) * 4, MORTAR.y + 2 + (p[1] + 50) * 0.3] }));
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(base.map((p) => new THREE.Vector2(p[0], p[1])), [])) {
      tri("body", verts[i], verts[j], verts[k], [0, -1, 0]);
    }
  }

  const group = new THREE.Group();
  group.name = "cracked tile piece";
  for (const [name, roughness] of [["glaze", 0.42], ["body", 0.95]]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(parts[name].pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(parts[name].uv, 2));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness, metalness: 0 }));
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
