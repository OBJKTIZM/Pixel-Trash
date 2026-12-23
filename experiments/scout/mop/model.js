import * as THREE from "three";

// A cotton string mop, dropped on the ground. Head at -X, handle end at +X.

const S = 1024;                      // texture size
const XC = -0.240;                   // middle of the clamp's cross bar
const HANDLE_END = 0.66;
const HANDLE_R = 0.0128;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- texture

// Regions of the sheet, in pixels: [x, y, width, height]
const R = {
  yarn: [0, 1, 2, 3, 4].map((i) => [0, i * 112, 1024, 112]),
  wood: [0, 560, 1024, 80],
  bar: [0, 648, 512, 160],          // outside of the cross bar: along the arch x across
  barEnd: [520, 648, 320, 120],     // the two faces of the cross bar
  socket: [0, 816, 512, 96],        // along the socket x around it
  core: [520, 776, 384, 136],
  tuft: [0, 1, 2, 3].map((i) => [i * 128, 896 + 24, 128, 104]),
  grainEnd: [520 + 328, 648, 96, 96],
};

function paintSheet() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(11);
  const between = (a, b) => a + (b - a) * r();

  const fill = (rect, color) => { g.fillStyle = color; g.fillRect(...rect); };
  const clip = (rect, fn) => {
    g.save(); g.beginPath(); g.rect(...rect); g.clip(); fn(); g.restore();
  };
  // one soft dab: full in the middle, nothing at the rim
  const dab = (x, y, rx, ry, rgb, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  // a soft-ended stroke
  const stroke = (x0, y0, x1, y1, w, rgb, a) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(${rgb},0)`);
    gr.addColorStop(0.25, `rgba(${rgb},${a})`);
    gr.addColorStop(0.75, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.strokeStyle = gr; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };

  // ---- yarn: twisted cotton, the last third stiff with dirty water
  R.yarn.forEach((rect, n) => {
    const [x, y, w, h] = rect;
    clip(rect, () => {
      fill(rect, ["#8f8c83", "#89867d", "#949188", "#8d8a81", "#85827a"][n]);
      // the twist: long slanted fibre bundles, faint and uneven
      for (let px = x - 280; px < x + w + 20; px += between(34, 95)) {
        const lean = between(170, 290), wd = between(5, 11);
        stroke(px, y - 4, px + lean, y + 78, wd, "84,79,68", between(0.08, 0.24));
        stroke(px + wd * 2, y - 4, px + lean + wd * 2, y + 78, wd, "190,187,176", between(0.08, 0.2));
      }
      for (let i = 0; i < 130; i++) {          // loose fibres
        const px = x + r() * w, py = y + r() * h;
        stroke(px, py, px + between(18, 60), py + between(-2, 7), between(1.5, 3),
          r() < 0.55 ? "88,83,72" : "194,190,178", between(0.14, 0.3));
      }
      // grooves between the plies, wandering
      for (const gy of [y + between(17, 24), y + between(47, 57), y + between(90, 98)]) {
        let py = gy;
        for (let px = x - 20; px < x + w; px += 110) {
          const ny = gy + between(-8, 8);
          stroke(px, py, px + 145, ny, between(4, 7), "70,65,55", between(0.3, 0.46));
          stroke(px, py + 7, px + 145, ny + 7, 4, "190,187,176", 0.22);
          py = ny;
        }
      }
      // under the clamp the strands shade each other a little
      const sh = g.createLinearGradient(x, 0, x + 120, 0);
      sh.addColorStop(0, "rgba(62,56,46,0.28)"); sh.addColorStop(1, "rgba(62,56,46,0)");
      g.fillStyle = sh; g.fillRect(x, y, 120, h);

      // old dirty water: a ragged soft tide, then brown-grey to the end
      const start = x + w * [0.63, 0.57, 0.68, 0.60, 0.54][n];
      const gr = g.createLinearGradient(start - 40, 0, x + w, 0);
      gr.addColorStop(0, "rgba(116,104,86,0)");
      gr.addColorStop(0.18, "rgba(106,91,71,0.72)");
      gr.addColorStop(0.6, "rgba(82,71,57,0.89)");
      gr.addColorStop(1, "rgba(60,53,44,0.95)");
      g.fillStyle = gr; g.fillRect(start - 40, y, x + w - start + 40, h);
      for (let i = 0; i < 150; i++) {          // the soft, uneven front of it
        const py = y + r() * h;
        const reach = 45 * Math.sin(py * 0.071 + n * 2.1) + 25 * Math.sin(py * 0.19 + n);
        dab(start + reach * 0.7 + between(-38, 34), py, between(8, 30), between(4, 11), "102,87,66", between(0.14, 0.34));
      }
      for (let i = 0; i < 24; i++) {           // a few faint runs ahead of it
        const py = y + r() * h, px = start - between(10, 110);
        dab(px, py, between(18, 44), between(2.5, 5), "122,110,90", between(0.12, 0.24));
      }
      for (let i = 0; i < 75; i++) {           // matted, stiffened fibres
        const px = between(start + 30, x + w), py = y + r() * h;
        stroke(px, py, px + between(30, 80), py + between(-7, 7), between(2, 4.5),
          r() < 0.62 ? "50,44,36" : "150,140,122", between(0.25, 0.45));
      }
    });
  });

  // ---- handle: bare wood gone grey
  clip(R.wood, () => {
    const [x, y, w, h] = R.wood;
    fill(R.wood, "#746f66");
    for (let i = 0; i < 90; i++) dab(x + r() * w, y + r() * h, between(30, 120), between(5, 16),
      r() < 0.5 ? "92,86,77" : "134,130,120", between(0.14, 0.3));
    for (let i = 0; i < 150; i++) {            // long open grain
      const px = x + r() * w, py = y + r() * h, len = between(60, 260);
      stroke(px, py, px + len, py + between(-3, 3), between(1, 2.4), "66,58,49", between(0.16, 0.4));
      if (r() < 0.4) stroke(px, py + 2.2, px + len, py + 2.2 + between(-2, 2), 1.4, "186,180,168", 0.22);
    }
  });

  // ---- dull steel, rust from the edges inward
  const steel = (rect) => {
    const [x, y, w, h] = rect;
    fill(rect, "#686d70");
    for (let i = 0; i < (w * h) / 900; i++) dab(x + r() * w, y + r() * h, between(14, 50), between(8, 26),
      r() < 0.5 ? "76,79,80" : "134,137,135", between(0.14, 0.28));
  };
  const rustTones = ["96,72,54", "110,84,62", "80,60,48", "120,96,72"];
  // a ragged continuous band along one side of a rect, running inward
  const rustBand = (rect, side, depth, phase) => {
    const [x, y, w, h] = rect;
    const horiz = side === "top" || side === "bottom";
    const len = horiz ? w : h;
    for (let t = 0; t <= len; t += 3) {
      const d = depth * Math.max(0.28, 0.75 + 0.4 * Math.sin(t * 0.045 + phase) + 0.3 * Math.sin(t * 0.117 + phase * 3));
      for (let k = 0; k < 4; k++) {
        const in_ = Math.pow(r(), 1.3) * d;
        const px = side === "left" ? x + in_ : side === "right" ? x + w - in_ : x + t + between(-3, 3);
        const py = side === "top" ? y + in_ : side === "bottom" ? y + h - in_ : y + t + between(-3, 3);
        dab(px, py, between(4, 10), between(4, 10), rustTones[(r() * 4) | 0], between(0.3, 0.6));
      }
      if (r() < 0.07) {                        // a run coming off the band
        const l = d + between(8, 26);
        const dir = side === "top" ? [0, 1] : side === "bottom" ? [0, -1] : side === "left" ? [1, 0] : [-1, 0];
        const sx = side === "left" ? x : side === "right" ? x + w : x + t;
        const sy = side === "top" ? y : side === "bottom" ? y + h : y + t;
        stroke(sx, sy, sx + dir[0] * l * 1.3, sy + dir[1] * l * 1.3, between(4, 8), "118,86,58", 0.38);
      }
    }
    for (let i = 0; i < len / 7; i++) {        // tiny quiet pits inside it
      const t = r() * len, in_ = r() * depth * 0.6;
      const px = side === "left" ? x + in_ : side === "right" ? x + w - in_ : x + t;
      const py = side === "top" ? y + in_ : side === "bottom" ? y + h - in_ : y + t;
      dab(px, py, 2.2, 2.2, "62,45,35", 0.5);
    }
  };
  clip(R.bar, () => {
    steel(R.bar);
    rustBand(R.bar, "left", 165, 0.4);
    rustBand(R.bar, "right", 135, 2.2);
    rustBand(R.bar, "top", 40, 1.1);
    rustBand(R.bar, "bottom", 22, 4.0);
    // a pressed rib along the strap, and two rivets
    const [x, y, w, h] = R.bar;
    g.fillStyle = "rgba(178,180,176,0.34)"; g.fillRect(x + 92, y + h * 0.43, w - 184, 7);
    g.fillStyle = "rgba(40,38,34,0.4)"; g.fillRect(x + 92, y + h * 0.43 + 9, w - 184, 8);
    for (const u of [0.3, 0.7]) {
      dab(x + w * u + 3, y + h * 0.45 + 5, 22, 26, "36,32,28", 0.7);
      dab(x + w * u, y + h * 0.45, 15, 19, "122,122,118", 0.95);
      dab(x + w * u - 4, y + h * 0.45 - 6, 7, 9, "168,168,162", 0.7);
    }
  });
  clip(R.barEnd, () => {
    steel(R.barEnd);
    rustBand(R.barEnd, "bottom", 54, 0.9);
    rustBand(R.barEnd, "left", 62, 2.9);
    rustBand(R.barEnd, "right", 48, 5.1);
    rustBand(R.barEnd, "top", 16, 3.3);
  });
  clip(R.socket, () => {
    steel(R.socket);
    rustBand(R.socket, "left", 120, 1.7);
    rustBand(R.socket, "right", 135, 3.8);
    const [x, y, , h] = R.socket;
    g.fillStyle = "rgba(38,34,30,0.45)"; g.fillRect(x, y + h * 0.5, 440, 3);     // rolled seam
    g.fillStyle = "rgba(220,222,218,0.3)"; g.fillRect(x, y + h * 0.5 + 3, 440, 3);
  });

  // ---- the gathered middle of the head
  clip(R.core, () => {
    const [x, y, w, h] = R.core;
    fill(R.core, "#88857c");
    for (let py = y; py < y + h; py += between(9, 17)) {
      const slant = between(-9, 9);
      stroke(x - 30, py, x + w + 30, py + slant, between(3, 5.5), "76,70,58", between(0.18, 0.32));
      stroke(x - 30, py + 5, x + w + 30, py + 5 + slant, 4, "188,185,174", between(0.12, 0.24));
    }
  });

  // ---- end grain of the handle
  clip(R.grainEnd, () => {
    const [x, y, w, h] = R.grainEnd;
    fill(R.grainEnd, "#766d62");
    for (let rad = 8; rad < 60; rad += between(7, 12)) {
      g.strokeStyle = "rgba(58,50,42,0.4)"; g.lineWidth = between(2, 3.5);
      g.beginPath(); g.ellipse(x + w * 0.4, y + h * 0.56, rad, rad * 0.9, 0.3, 0, Math.PI * 2); g.stroke();
    }
    stroke(x + w * 0.42, y + h * 0.54, x + w * 0.9, y + h * 0.3, 3, "48,40,33", 0.7);
  });

  // ---- grain and slow unevenness over every solid part
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lattice = (cell, seed) => {
    const n = Math.ceil(S / cell) + 2, q = rng(seed);
    const v = Float32Array.from({ length: n * n }, () => q() * 2 - 1);
    return (px, py) => {
      const fx = px / cell, fy = py / cell, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = v[iy * n + ix], b = v[iy * n + ix + 1], cc = v[(iy + 1) * n + ix], e = v[(iy + 1) * n + ix + 1];
      return (a + (b - a) * tx) * (1 - ty) + (cc + (e - cc) * tx) * ty;
    };
  };
  const fine = lattice(2, 5), slow = lattice(38, 6), mid = lattice(13, 8);
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
    const i = (py * S + px) * 4;
    if (!d[i + 3]) continue;
    const m = 1 + fine(px, py) * 0.055 + slow(px, py) * 0.055 + mid(px, py) * 0.025;
    d[i] *= m; d[i + 1] *= m; d[i + 2] *= m;
  }
  g.putImageData(img, 0, 0);

  // ---- frayed ends, cut out: fibres run from the left edge to the right
  R.tuft.forEach((rect) => {
    const [x, y, w, h] = rect;
    clip(rect, () => {
      const fibres = 6;
      for (let i = 0; i < fibres; i++) {
        const y0 = y + h * (0.2 + (0.6 * i) / (fibres - 1)) + between(-4, 4);
        const len = w * between(0.55, 0.92);
        const y1 = y0 + (y0 - y - h / 2) * between(0.05, 0.4) + between(-9, 9);
        const half = between(8, 11);
        g.fillStyle = ["#564d41", "#665b4c", "#4a433a", "#6e6354"][(r() * 4) | 0];
        g.beginPath();
        g.moveTo(x, y0 - half);
        g.quadraticCurveTo(x + len * 0.55, (y0 + y1) / 2 - half + between(-9, 9), x + len, y1);
        g.quadraticCurveTo(x + len * 0.55, (y0 + y1) / 2 + half, x, y0 + half);
        g.fill();
      }
      g.fillStyle = "#5a5043";                 // solid where it leaves the strand
      g.fillRect(x, y + h * 0.18, w * 0.16, h * 0.64);
    });
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- geometry

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

// a place in a region (u, v from 0 to 1; v downward on the canvas)
const uv = (rect, u, v) => {
  const pad = 2;
  return [(rect[0] + pad + u * (rect[2] - pad * 2)) / S, 1 - (rect[1] + pad + v * (rect[3] - pad * 2)) / S];
};

// Collects triangles. Vertices shared within one patch() are shaded smooth;
// separate patches meet at a hard edge.
function builder() {
  const pos = [], tex = [], idx = [];
  return {
    patch(verts, tris) {
      const base = pos.length / 3;
      for (const [p, t] of verts) { pos.push(p.x, p.y, p.z); tex.push(t[0], t[1]); }
      for (const tri of tris) idx.push(...tri.map((i) => i + base));
    },
    // a strip between two rows of [point, uv]; rows run the same way
    grid(rows) {
      const n = rows[0].length, tris = [];
      for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = j * n + i, b = a + 1, c = a + n + 1, e = a + n;
        tris.push([a, b, c], [a, c, e]);
      }
      this.patch(rows.flat(), tris);
    },
    fan(verts) { this.patch(verts, verts.slice(2).map((_, i) => [0, i + 1, i + 2])); },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
}

// ---- the strands: where each leaves the clamp (z), how long it is, which way it
// heads on each stretch (degrees, + toward +Z) and how high its underside lies.
const X0 = XC - 0.022;
const LONG = [
  // lying underneath, spread wide
  [0.046, 0.33, [36, 28, 8, -8], [0.004, 0, 0, 0, 0]],
  [0.028, 0.365, [8, 29, 1], [0.002, 0, 0, 0]],
  [0.006, 0.378, [-12, 1, 25], [0.002, 0, 0, 0]],
  [-0.018, 0.362, [-13, -24, -7], [0.002, 0, 0, 0]],
  [-0.042, 0.33, [-31, -32, -15, 3], [0.004, 0, 0, 0, 0]],
  // flopped over the top of them
  [0.036, 0.338, [22, 27, -2, -27], [0.022, 0.024, 0.018, 0.009, 0]],
  [0.014, 0.35, [-10, 4, 19, 13], [0.025, 0.023, 0.017, 0.018, 0.001]],
  [-0.008, 0.372, [17, 5, -13, -21], [0.027, 0.030, 0.022, 0.016, 0.008]],
  [-0.028, 0.348, [-25, -8, 14, 31], [0.022, 0.022, 0.019, 0.009, 0.001]],
  [-0.048, 0.312, [-24, -27, 1, 33], [0.016, 0.014, 0.016, 0.013, 0]],
  // the outer one, curled back in
  [0.052, 0.285, [50, 29, 0, -30], [0.012, 0.006, 0.001, 0.001, 0.007]],
];
const TORN = [
  [-0.012, 0.165, [-20, 19], [0.036, 0.040, 0.030]],
  [0.044, 0.115, [46, 24], [0.028, 0.030, 0.008]],
  [-0.044, 0.108, [-50, -26], [0.028, 0.024, 0.004]],
];

function strand(solid, cut, [z0, length, headings, heights], strip, tuft, roll, torn) {
  const n = headings.length + 1, e = n - 1, step = length / e;
  const pts = [V(X0, heights[0], z0)];
  headings.forEach((deg, i) => {
    const a = THREE.MathUtils.degToRad(deg), from = pts[i];
    pts.push(V(from.x - Math.cos(a) * step, heights[i + 1], from.z + Math.sin(a) * step));
  });
  const L = [], T = [], Rr = [];
  const sec = pts.map((p, i) => {
    const t = pts[Math.min(i + 1, e)].clone().sub(pts[Math.max(i - 1, 0)]).setY(0).normalize();
    const side = UP.clone().cross(t).normalize();
    const f = i / e;
    let w = i === 0 ? 0.028 : 0.038, h = i === 0 ? 0.019 : 0.023 - 0.006 * f;
    if (i === e && !torn) { w = 0.032; h = 0.010; }           // the cut end lies flat
    if (i === e && torn) { w = 0.034; h = 0.015; }
    const k = Math.sin(f * Math.PI) * roll;                   // the strand turns a little on itself
    const centre = p.clone(); centre.y += h * 0.3;
    L.push(centre.clone().addScaledVector(side, w / 2).setY(p.y + Math.max(0, k)));
    Rr.push(centre.clone().addScaledVector(side, -w / 2).setY(p.y + Math.max(0, -k)));
    T.push(centre.clone().addScaledVector(side, k * 1.4).setY(p.y + h));
    return { t, side, w, h, p };
  });
  const rect = R.yarn[strip], u = (i) => i / e;
  const top = (i) => [[L[i], uv(rect, u(i), 0.02)], [T[i], uv(rect, u(i), 0.33)], [Rr[i], uv(rect, u(i), 0.66)]];
  const under = (i) => [[Rr[i], uv(rect, u(i), 0.67)], [L[i], uv(rect, u(i), 0.99)]];
  const rows = torn ? n : e;
  solid.grid(Array.from({ length: rows }, (_, i) => top(i)));
  solid.grid(Array.from({ length: n }, (_, i) => under(i)));
  if (torn) {
    solid.fan([[L[e], uv(rect, 0.97, 0.1)], [T[e], uv(rect, 0.99, 0.35)], [Rr[e], uv(rect, 0.97, 0.6)]]);
  } else {
    // the top ridge comes down to the flat end
    const [l, t, r] = top(e - 1), end = [[L[e], uv(rect, 1, 0.1)], [Rr[e], uv(rect, 1, 0.58)]];
    solid.patch([l, t, r, ...end], [[0, 1, 3], [1, 4, 3], [1, 2, 4]]);
  }

  if (tuft >= 0) {
    const { t, side, w, h, p } = sec[e];
    const len = torn ? 0.050 : 0.032, half = w * (torn ? 0.64 : 0.56);
    const a = p.clone().addScaledVector(t, -0.009); a.y = p.y + h * 0.55;
    const b = p.clone().addScaledVector(t, len); b.y = Math.max(0.0015, p.y - 0.006);
    const q = R.tuft[tuft];
    cut.grid([
      [[a.clone().addScaledVector(side, half * 0.85), uv(q, 0, 0.1)], [b.clone().addScaledVector(side, half), uv(q, 1, 0)]],
      [[a.clone().addScaledVector(side, -half * 0.85), uv(q, 0, 0.9)], [b.clone().addScaledVector(side, -half), uv(q, 1, 1)]],
    ]);
  }
}

function headGeometry() {
  const solid = builder(), cut = builder();
  const rolls = [0.003, -0.004, 0.005, -0.003, 0.004, -0.005, 0.006, -0.006, 0.004, -0.004, 0.006];
  const tufts = [0, -1, 1, -1, -1, -1, -1, 2, -1, -1, -1];
  LONG.forEach((path, i) => strand(solid, cut, path, (i * 2) % 5, tufts[i], rolls[i], false));
  TORN.forEach((path, i) => strand(solid, cut, path, (i + 1) % 5, i, [0.004, -0.005, 0.004][i], true));

  // the gathered middle, where the clamp bites
  const secs = [
    { x: XC + 0.052, w: 0.052, h: 0.030 },
    { x: XC + 0.004, w: 0.074, h: 0.052 },
    { x: XC - 0.044, w: 0.060, h: 0.034 },
  ];
  const ring = ({ x, w, h }) => [V(x, 0.001, w), V(x, h * 0.7, w * 0.88), V(x, h, 0), V(x, h * 0.7, -w * 0.88), V(x, 0.001, -w)];
  const rs = secs.map(ring);
  const vAt = [0.02, 0.27, 0.5, 0.73, 0.98];
  solid.grid(rs.map((row, j) => row.map((p, i) => [p, uv(R.core, j / 2, vAt[i])])));
  solid.grid([0, 1, 2].map((j) => [[rs[j][4], uv(R.core, j / 2, 0.1)], [rs[j][0], uv(R.core, j / 2, 0.9)]]));
  solid.fan(rs[0].map((p, i) => [p, uv(R.core, 0.5 + p.y * 1.5, 0.5 - p.z * 4)]).reverse());
  return [solid.geometry(), cut.geometry()];
}

// ---- handle and its socket: hexagonal, a flat face downward
const END = V(HANDLE_END, HANDLE_R * 0.866, 0);
const NECK = V(XC + 0.008, 0.040, 0);
const AXIS = END.clone().sub(NECK).normalize();
const LEN = END.distanceTo(NECK);
const AZ = V(0, 0, 1);
const AY = AZ.clone().cross(AXIS).normalize();       // "up" across the pole

// (a = 0 is half a face round from straight up)
const around = (s, rad, a) => NECK.clone().addScaledVector(AXIS, s)
  .addScaledVector(AY, Math.cos(a + Math.PI / 6) * rad).addScaledVector(AZ, Math.sin(a + Math.PI / 6) * rad);

// a turned piece: rings of [distance along the pole, radius]
function turned(b, rings, rect, us, smoothAll = true) {
  const rows = rings.map(([s, rad], j) => Array.from({ length: 7 }, (_, i) =>
    [around(s, rad, (i / 6) * Math.PI * 2), uv(rect, us[j], i / 6)]));
  if (smoothAll) b.grid(rows);
  else for (let j = 0; j < rows.length - 1; j++) b.grid([rows[j], rows[j + 1]]);
}

function handleGeometry() {
  const b = builder();
  turned(b, [[0.099, HANDLE_R], [LEN, HANDLE_R]], R.wood, [0, 1]);
  b.fan(Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return [around(LEN, HANDLE_R, a), uv(R.grainEnd, 0.5 + Math.sin(a + Math.PI / 6) * 0.45, 0.5 - Math.cos(a + Math.PI / 6) * 0.45)];
  }));
  return b.geometry();
}

function clampGeometry() {
  const b = builder();
  turned(b, [[0.002, 0.0198], [0.092, 0.0182]], R.socket, [0, 0.93]);
  turned(b, [[0.092, 0.0182], [0.103, HANDLE_R - 0.0002]], R.socket, [0.93, 1]);

  // the cross bar: a bent strap over the head
  const arch = [[0.085, 0.002], [0.066, 0.057], [-0.066, 0.057], [-0.085, 0.002]];
  const inner = [[0.071, 0.002], [0.056, 0.044], [-0.056, 0.044], [-0.071, 0.002]];
  const x0 = XC - 0.031, x1 = XC + 0.027;
  const run = [0];
  for (let i = 1; i < arch.length; i++) run.push(run[i - 1] + Math.hypot(arch[i][0] - arch[i - 1][0], arch[i][1] - arch[i - 1][1]));
  const total = run[run.length - 1];
  // hard at the flat top's two corners, soft at the shoulders
  const top = (from, to) => b.grid([x1, x0].map((x, j) =>
    arch.slice(from, to + 1).map(([z, y], i) => [V(x, y, z), uv(R.bar, run[i + from] / total, j)])));
  top(0, 1); top(1, 2); top(2, 3);
  const at = ([z, y]) => uv(R.barEnd, 0.5 + z / 0.176, 1 - y / 0.060);
  for (const [x, flip] of [[x0, false], [x1, true]]) {
    const rows = [arch, inner].map((line) => line.map(([z, y]) => [V(x, y, z), at([z, y])]));
    b.grid(flip ? rows.reverse() : rows);
  }

  // two braces from the socket to the ends of the bar, three-sided rods
  for (const zs of [1, -1]) {
    const from = around(0.080, 0.014, zs * Math.PI / 2 - Math.PI / 6);
    const to = V(XC + 0.016, 0.050, zs * 0.064);
    const d = to.clone().sub(from).normalize();
    const p = UP.clone().addScaledVector(d, -d.y).normalize();
    const q = d.clone().cross(p);
    const corner = (c, i) => c.clone().addScaledVector(p, Math.cos((i / 3) * Math.PI * 2) * 0.0078)
      .addScaledVector(q, Math.sin((i / 3) * Math.PI * 2) * 0.0078);
    for (let i = 0; i < 3; i++) {
      b.grid([
        [[corner(from, i), uv(R.socket, 0.3, i / 3)], [corner(from, i + 1), uv(R.socket, 0.3, (i + 1) / 3)]],
        [[corner(to, i), uv(R.socket, 0.98, i / 3)], [corner(to, i + 1), uv(R.socket, 0.98, (i + 1) / 3)]],
      ]);
    }
  }
  return b.geometry();
}

export default function make() {
  const map = paintSheet();
  const cotton = new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 });
  const fray = new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0, alphaTest: 0.45, side: THREE.DoubleSide });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.4 });

  const mop = new THREE.Group();
  mop.name = "mop";
  const add = (name, geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    mop.add(m);
  };
  const [strands, tufts] = headGeometry();
  add("head", strands, cotton);
  add("frayed ends", tufts, fray);
  add("clamp", clampGeometry(), steel);
  add("handle", handleGeometry(), wood);
  return mop;
}
