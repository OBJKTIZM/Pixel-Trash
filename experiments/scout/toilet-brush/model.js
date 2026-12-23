import * as THREE from "three";

// Toilet brush in its holder, found as junk. Metres, Y up, front +Z.

let seed = 71;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

// ---------- holder shape ----------
const TOP = 0.176, FLOOR = 0.012;
const OUT = [[0.058, 0], [0.065, 0.112], [0.0545, 0.156], [0.0572, TOP]]; // r, y
const inR = (y) => 0.0535 - 0.003 * clamp((y - FLOOR) / (TOP - FLOOR), 0, 1);
const outR = (y) => {
  for (let i = 1; i < OUT.length; i++) {
    const [r0, y0] = OUT[i - 1], [r1, y1] = OUT[i];
    if (y <= y1 + 1e-9) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return OUT[OUT.length - 1][0];
};
// columns: degrees from +Z towards +X, and how far the rim has broken away
const COLS = [
  [-173, 0], [-139, 0], [-105, 0], [-71, 0],
  [-38, 0], [-20, 0.056], [3, 0.098], [20, 0.056], [36, 0.076], [52, 0],
  [85, 0], [119, 0], [153, 0],
];
const SEAM = COLS[0][0];

// ---------- atlas regions, canvas pixels ----------
const S = 512;
const R = {
  outer: [0, 0, 512, 240], inner: [0, 244, 512, 100],
  bristle: [0, 348, 288, 92], stick: [292, 348, 220, 92],
  bottom: [0, 444, 68, 68], floor: [72, 444, 68, 68],
  tuft: [144, 444, 68, 68], rim: [216, 446, 296, 24],
};
const uv = (reg, u, v) => { // u 0..1 rightwards, v 0..1 upwards, inside a region
  const [x, y, w, h] = R[reg];
  return [(x + 0.5 + u * (w - 1)) / S, 1 - (y + 0.5 + (1 - v) * (h - 1)) / S];
};

// ---------- mesh builder ----------
function builder() {
  const p = [], n = [], t = [];
  const vert = (v) => { p.push(...v.p); n.push(...v.n); t.push(...v.t); };
  return {
    tri(a, b, c) { vert(a); vert(b); vert(c); },
    quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); },
    flat(pts, uvs) {
      const [a, b, c] = pts.map((q) => new THREE.Vector3(...q));
      const nn = b.sub(a).cross(c.sub(a)).normalize().toArray();
      const v = pts.map((q, i) => ({ p: q, n: nn, t: uvs[i] }));
      for (let i = 1; i < v.length - 1; i++) this.tri(v[0], v[i], v[i + 1]);
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2));
      return g;
    },
  };
}

function holderGeo() {
  const b = builder();
  const at = (deg, r, y) => [r * Math.sin(deg * DEG), y, r * Math.cos(deg * DEG)];
  // smooth profile normal (nr, ny) at each outer ring
  const segN = OUT.slice(1).map(([r1, y1], i) => {
    const dr = r1 - OUT[i][0], dy = y1 - OUT[i][1], l = Math.hypot(dr, dy);
    return [dy / l, -dr / l];
  });
  const ringN = OUT.map((_, i) => {
    const a = segN[Math.max(0, i - 1)], c = segN[Math.min(segN.length - 1, i)];
    const l = Math.hypot(a[0] + c[0], a[1] + c[1]);
    return [(a[0] + c[0]) / l, (a[1] + c[1]) / l];
  });
  const cols = [...COLS, [SEAM + 360, COLS[0][1]]].map(([deg, drop]) => {
    const top = TOP - drop;
    const ys = [0, Math.min(0.112, top * 0.72), Math.min(0.156, top * 0.88), top];
    const u = (deg - SEAM) / 360;
    const outer = ys.map((y, i) => ({
      p: at(deg, outR(y), y),
      n: [ringN[i][0] * Math.sin(deg * DEG), ringN[i][1], ringN[i][0] * Math.cos(deg * DEG)],
      t: uv("outer", u, y / TOP),
    }));
    const inner = [FLOOR, top].map((y) => ({
      p: at(deg, inR(y), y),
      n: [-Math.sin(deg * DEG), 0, -Math.cos(deg * DEG)],
      t: uv("inner", u, (y - FLOOR) / (TOP - FLOOR)),
    }));
    return { deg, drop, top, u, outer, inner };
  });
  for (let i = 0; i < cols.length - 1; i++) {
    const L = cols[i], Q = cols[i + 1];
    for (let k = 0; k < 3; k++) b.quad(L.outer[k], Q.outer[k], Q.outer[k + 1], L.outer[k + 1]);
    b.quad(Q.inner[0], L.inner[0], L.inner[1], Q.inner[1]);
    // rim lip, or the broken face where the piece came out
    const broke = L.drop || Q.drop;
    const v0 = broke ? 0 : 0.55, v1 = broke ? 0.45 : 1;
    b.flat([L.outer[3].p, Q.outer[3].p, Q.inner[1].p, L.inner[1].p],
      [uv("rim", L.u, v0), uv("rim", Q.u, v0), uv("rim", Q.u, v1), uv("rim", L.u, v1)]);
  }
  const disc = (reg, r, y, up) => {
    const list = COLS.map(([deg]) => deg);
    if (!up) list.reverse();
    b.flat(list.map((d) => at(d, r, y)),
      list.map((d) => uv(reg, 0.5 + 0.5 * Math.sin(d * DEG), 0.5 - 0.5 * Math.cos(d * DEG))));
  };
  disc("bottom", OUT[0][0], 0, false);
  disc("floor", inR(FLOOR), FLOOR, true);
  return b.geo();
}

// ---------- brush ----------
const LEAN = 12.5 * DEG;
const P0 = new THREE.Vector3(-0.012, 0.0185, 0.006);
const AX = new THREE.Vector3(Math.sin(LEAN), Math.cos(LEAN), 0);
const E1 = new THREE.Vector3(Math.cos(LEAN), -Math.sin(LEAN), 0);
const E2 = new THREE.Vector3(0, 0, 1);
const radial = (phi) => E2.clone().multiplyScalar(Math.cos(phi)).addScaledVector(E1, Math.sin(phi));
const along = (t, r, phi) => P0.clone().addScaledVector(AX, t).addScaledVector(radial(phi), r);

// a lathe along the leaning axis; rings are [t, r, v, jitter]
function lathe(b, rings, sides, reg, u0, u1, phi0 = 0) {
  const segN = rings.slice(1).map((q, i) => {
    const dt = q[0] - rings[i][0], dr = q[1] - rings[i][1], l = Math.hypot(dt, dr);
    return [dt / l, -dr / l]; // radial, axial
  });
  const grid = rings.map((q, k) => {
    const a = segN[Math.max(0, k - 1)], c = segN[Math.min(segN.length - 1, k)];
    const nr = a[0] + c[0], na = a[1] + c[1], l = Math.hypot(nr, na);
    const row = [];
    for (let i = 0; i < sides; i++) {
      const phi = phi0 + (i / sides) * Math.PI * 2;
      const r = q[1] + (q[3] ? rr(-q[3], q[3]) : 0);
      row.push({
        p: along(q[0], r, phi).toArray(),
        n: radial(phi).multiplyScalar(nr / l).addScaledVector(AX, na / l).toArray(),
      });
    }
    row.push({ ...row[0] });
    row.forEach((v, i) => (v.t = uv(reg, u0 + (u1 - u0) * (i / sides), q[2])));
    return row;
  });
  for (let k = 0; k < grid.length - 1; k++)
    for (let i = 0; i < sides; i++) {
      const A = grid[k][i], B = grid[k][i + 1], C = grid[k + 1][i + 1], D = grid[k + 1][i];
      if (rings[k + 1][1] === 0) b.tri(A, B, D);
      else b.quad(A, B, C, D);
    }
  return grid;
}

const BALL_R = 0.019;
const BALL_T = (0.4 - BALL_R - P0.y) / Math.cos(LEAN);

function brushGeos() {
  const b = builder(), tf = builder();
  // bristle head: a solid tapered block, outline roughened
  const head = lathe(b, [
    [0, 0.027, 0, 0.001], [0.025, 0.0395, 0.25, 0.0022], [0.083, 0.037, 0.8, 0.0024], [0.108, 0.008, 1, 0],
  ], 8, "bristle", 0, 1, 0.2);
  const foot = head[0].slice(0, 8).reverse();
  b.flat(foot.map((v) => v.p), foot.map((_, i) =>
    uv("bristle", 0.5 + 0.08 * Math.sin(i * 0.8), 0.15 + 0.12 * Math.cos(i * 0.8))));
  // stick
  lathe(b, [[0.1, 0.009, 0], [BALL_T - 0.012, 0.008, 1]], 6, "stick", 0, 0.45);
  // ball grip, open where the stick enters
  const ball = [-64, -8, 36, 69].map((lat) => [
    BALL_T + BALL_R * Math.sin(lat * DEG), BALL_R * Math.cos(lat * DEG), (lat + 64) / 154,
  ]);
  const crown = lathe(b, ball, 10, "stick", 0.5, 1)[3].slice(0, 10);
  b.flat(crown.map((v) => v.p), crown.map((_, i) =>
    uv("stick", 0.75 + 0.06 * Math.sin(i * 0.628), 0.93 + 0.06 * Math.cos(i * 0.628))));
  // a few cut-out tufts breaking the outline
  for (const [t, phi, lift, len] of [
    [0.068, 0.12, 0.1, 0.025], [0.09, 0.75, 0.55, 0.023], [0.092, -1.25, 0.8, 0.021], [0.082, -0.45, 0.3, 0.024],
  ]) {
    const out = radial(phi).addScaledVector(AX, lift).normalize();
    const side = new THREE.Vector3().crossVectors(AX, radial(phi)).normalize().multiplyScalar(0.016);
    const root = along(t, 0.031, phi), tip = root.clone().addScaledVector(out, len);
    tf.flat([
      root.clone().sub(side).toArray(), root.clone().add(side).toArray(),
      tip.clone().add(side).toArray(), tip.clone().sub(side).toArray(),
    ], [uv("tuft", 0, 0), uv("tuft", 1, 0), uv("tuft", 1, 1), uv("tuft", 0, 1)]);
  }
  return [b.geo(), tf.geo()];
}

// ---------- texture ----------
function noiseField(cell) {
  const g = new Map();
  const h = (i, j) => {
    const k = i + "," + j;
    if (!g.has(k)) g.set(k, rnd());
    return g.get(k);
  };
  return (x, y, wrap) => {
    const nx = wrap ? Math.max(1, Math.round(wrap / cell)) : 0;
    const fx = nx ? x / (wrap / nx) : x / cell, fy = y / cell;
    const i = Math.floor(fx), j = Math.floor(fy);
    const a = smooth(0, 1, fx - i), c = smooth(0, 1, fy - j);
    const w = (q) => (nx ? ((q % nx) + nx) % nx : q);
    return (h(w(i), j) * (1 - a) + h(w(i + 1), j) * a) * (1 - c) +
      (h(w(i), j + 1) * (1 - a) + h(w(i + 1), j + 1) * a) * c;
  };
}

function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const BASE = [203, 190, 150];
  const big = noiseField(52), mid = noiseField(17), small = noiseField(6), grain = noiseField(1.6);
  const img = g.createImageData(S, S);
  const D = img.data;
  const mix = (c, d, a) => c.map((v, i) => v + (d[i] - v) * a);
  const LIME = [128, 91, 48], LIME_DK = [88, 62, 36], LIME_PALE = [168, 134, 82], DUST = [134, 122, 101];

  // plain yellowed plastic everywhere, then wear by region
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const inOuter = y < 242, inInner = y >= 242 && y < 346;
      const wrap = inOuter || inInner ? 512 : 0;
      const bg = big(x, y, wrap), md = mid(x, y, wrap), sm = small(x, y, wrap), gr = grain(x, y, wrap);
      const k = 1 + (bg - 0.5) * 0.11 + (md - 0.5) * 0.04 + (gr - 0.5) * 0.085;
      let c = [BASE[0] * k, BASE[1] * k, BASE[2] * (k - (mid(x + 90, y + 40, wrap) - 0.5) * 0.09)];
      const ragged = (md - 0.5) * 1.0 + (sm - 0.5) * 0.6 + (gr - 0.5) * 0.25;

      if (inOuter) {
        const h = (1 - y / 239) * TOP * 1000; // mm above the ground
        const u = x / 511;
        // lime round the foot: one ragged band, heavier to the front left
        const reach = 25 + 15 * big(x, 7, 512) + 9 * Math.exp(-(((u - 0.33) / 0.09) ** 2));
        const f = 1 - smooth(reach * 0.55, reach * 1.2, h + ragged * 17);
        c = mix(c, mix(LIME_PALE, LIME, sm), f * 0.82);
        const f2 = 1 - smooth(5, 17, h + ragged * 13);
        c = mix(c, LIME_DK, f2 * 0.8);
        // tide edge near the top of the band
        const tide = Math.exp(-(((h + ragged * 17 - reach * 0.88) / 2.4) ** 2));
        c = mix(c, LIME, tide * 0.35 * smooth(0.25, 0.7, mid(x + 31, y, 512)));
        // dust lying on the shoulder
        const low = (big(x + 200, 40, 512) - 0.5) * 22;
        const d = smooth(108, 140, h + low + ragged * 12) * (1 - smooth(156, 163, h + ragged * 3));
        c = mix(c, DUST, d * clamp(0.67 + (bg - 0.5) * 0.7 + (md - 0.5) * 0.45 + (gr - 0.5) * 0.3, 0, 1));
        // chalky fade higher up
        c = mix(c, [224, 218, 196], smooth(164, 172, h) * 0.3);
      } else if (inInner) {
        const v = 1 - (y - 244) / 99; // 0 floor, 1 rim
        const reach = 0.5 + 0.28 * big(x, 300, 512);
        const f = 1 - smooth(reach * 0.6, reach * 1.25, v + ragged * 0.3);
        c = mix(c, mix(LIME, LIME_PALE, md), f * 0.9);
        c = mix(c, LIME_DK, (1 - smooth(0.08, 0.34, v + ragged * 0.3)) * 0.85);
        c = c.map((q) => q * (0.72 + 0.28 * v)); // shade deep inside
      }
      const i = (y * S + x) * 4;
      D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);

  const dab = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (reg, fn) => {
    g.save(); g.beginPath(); g.rect(...R[reg]); g.clip(); fn(); g.restore();
  };

  // runs down the inside, from the rim
  clip("inner", () => {
    for (let k = 0; k < 17; k++) {
      let x = (k + rr(0.1, 0.9)) * (512 / 17);
      const len = rr(40, 85), w = rr(2.5, 6);
      for (let s = 0; s < len; s += 1.5) {
        x += rr(-0.35, 0.35);
        const f = s / len;
        dab(x, 244 + s, w * (1 - 0.5 * f) * rr(0.8, 1.25), "112,76,38", 0.2 * (1 - f * f));
      }
    }
  });

  // moulded details on the outside: foot groove and the lip bead
  const oy = (mm) => (1 - mm / 176) * 239;
  clip("outer", () => {
    const groove = (mm, a) => {
      g.fillStyle = `rgba(70,55,30,${a})`; g.fillRect(0, oy(mm), 512, 2);
      g.fillStyle = `rgba(255,250,225,${a * 0.9})`; g.fillRect(0, oy(mm) + 2, 512, 2);
    };
    groove(17, 0.3);
    groove(161, 0.34);
    // hairline from the bottom of the break, thinning out
    const cx = ((3 - SEAM) / 360) * 511;
    let x = cx, y = oy(78) - 2;
    const path = [[cx, y]];
    for (const [dx, dy] of [[3, 12], [-1, 9], [5, 13], [1, 10], [4, 14], [0, 9]]) path.push([(x += dx), (y += dy)]);
    for (let i = 0; i < path.length - 1; i++) {
      const [x0, y0] = path[i], [x1, y1] = path[i + 1], f = 1 - i / (path.length - 1);
      g.lineCap = "round";
      g.strokeStyle = `rgba(82,60,34,${0.35 + 0.6 * f})`;
      g.lineWidth = 0.6 + 2 * f;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
    // grime that has crept along the break and the crack
    for (let k = 0; k < 40; k++) dab(cx + rr(-6, 8), oy(78) + rr(-3, 16), rr(2, 5), "118,88,48", 0.1);
  });

  // rim lip: upper half of the strip is the whole lip, lower half the broken face
  clip("rim", () => {
    const [x, y, w, h] = R.rim;
    g.fillStyle = "rgba(255,250,228,0.28)"; g.fillRect(x, y, w, h * 0.45);
    g.fillStyle = "rgba(120,92,52,0.3)"; g.fillRect(x, y + h * 0.5, w, h * 0.5);
    for (let k = 0; k < 90; k++) dab(x + rr(0, w), y + h * rr(0.55, 1), rr(2, 5), "92,66,36", 0.16);
  });

  // bottom and floor
  clip("bottom", () => {
    const [x, y] = R.bottom;
    g.strokeStyle = "rgba(90,68,38,0.35)"; g.lineWidth = 6;
    g.beginPath(); g.arc(x + 34, y + 34, 28, 0, 7); g.stroke();
    for (let k = 0; k < 120; k++) {
      const a = rr(0, 7), r = rr(22, 34);
      dab(x + 34 + r * Math.cos(a), y + 34 + r * Math.sin(a), rr(3, 7), "100,74,42", 0.14);
    }
  });
  clip("floor", () => {
    const [x, y, w, h] = R.floor;
    g.fillStyle = "#6c5030"; g.fillRect(x, y, w, h);
    for (let k = 0; k < 140; k++)
      dab(x + rr(0, w), y + rr(0, h), rr(3, 9), rnd() < 0.5 ? "66,46,26" : "142,110,66", 0.25);
  });

  // bristles: rows of strands seen from the side, fanning from the middle on top
  clip("bristle", () => {
    const [x0, y0, w, h] = R.bristle;
    g.fillStyle = "#776a50"; g.fillRect(x0, y0, w, h);
    g.lineCap = "round";
    const strand = (x, y, ang, len, wd, col) => {
      g.strokeStyle = `rgb(${col.map((q) => q | 0)})`;
      g.lineWidth = wd;
      g.beginPath(); g.moveTo(x, y);
      g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      g.stroke();
    };
    const tone = (y) => {
      const stain = smooth(0.35, 0.95, (y - y0) / h + rr(-0.12, 0.12));
      return mix(mix([167, 160, 139], [128, 94, 55], stain * 0.85), [201, 195, 175], rnd() * 0.6 * (1 - stain));
    };
    // clumps of strands on a dark core: sideways down the flanks, outwards on top
    const clumps = (yTop, yEnd, stepX, stepY, ang, spread) => {
      for (let y = yTop, row = 0; y < yEnd; y += stepY, row++)
        for (let x = x0 - 6 + (row % 2) * stepX * 0.5; x < x0 + w + 6; x += stepX) {
          const cx = x + rr(-2.5, 2.5), cy = y + rr(-2.5, 2.5), lean = ang + rr(-0.35, 0.35);
          dab(cx + 3, cy + 4, 7, "52,40,24", 0.5);
          for (let k = 0; k < 7; k++)
            strand(cx + rr(-1.5, 1.5), cy + rr(-2, 2), lean + rr(-spread, spread), rr(7, 13), rr(1, 1.7), tone(cy));
        }
    };
    clumps(y0 + 22, y0 + h, 10, 9, 0.35, 0.35);
    clumps(y0 + 1, y0 + 22, 9, 8, Math.PI / 2, 0.4);
  });

  // stick and ball
  clip("stick", () => {
    const [x, y, w, h] = R.stick;
    // left half: stick, a faint shade where the hand does not reach
    for (let k = 0; k < 60; k++) dab(x + rr(0, w * 0.45), y + h - rr(0, 22) ** 1, rr(3, 8), "128,100,60", 0.1);
    // right half: ball, grimy round the neck, chalky on top
    for (let k = 0; k < 110; k++) dab(x + rr(w * 0.5, w), y + h - Math.abs(rr(-1, 1) * rr(0, 36)), rr(3, 8), "122,96,58", 0.11);
    const top = g.createLinearGradient(0, y, 0, y + h * 0.4);
    top.addColorStop(0, "rgba(232,228,210,0.5)"); top.addColorStop(1, "rgba(232,228,210,0)");
    g.fillStyle = top; g.fillRect(x + w / 2, y, w / 2, h * 0.4);
    // seam where the two halves of the ball meet
    g.fillStyle = "rgba(78,62,36,0.28)"; g.fillRect(x + w / 2, y + h * 0.53, w / 2, 2);
    g.fillStyle = "rgba(255,250,225,0.28)"; g.fillRect(x + w / 2, y + h * 0.53 + 2, w / 2, 2);
  });

  // cut-out tuft: separate strands on nothing
  g.clearRect(...R.tuft);
  clip("tuft", () => {
    const [x, y, w, h] = R.tuft;
    g.lineCap = "round";
    for (let s = 0; s < 17; s++) {
      const bx = x + w / 2 + rr(-14, 14);
      const ex = x + 6 + (s / 16) * (w - 12) + rr(-4, 4);
      g.strokeStyle = ["#b0a992", "#95896e", "#80694a", "#c4bea8"][s % 4];
      g.lineWidth = rr(2.6, 3.8);
      g.beginPath(); g.moveTo(bx, y + h); g.lineTo(ex, y + rr(4, 26)); g.stroke();
    }
  });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  seed = 71;
  const map = texture();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0 });
  const fibre = new THREE.MeshStandardMaterial({ map, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "toilet brush";
  const holder = new THREE.Mesh(holderGeo(), plastic);
  holder.name = "holder";
  const brush = new THREE.Group();
  brush.name = "brush";
  const [body, tufts] = brushGeos();
  const a = new THREE.Mesh(body, plastic), c = new THREE.Mesh(tufts, fibre);
  a.name = "brush_body";
  c.name = "tufts";
  brush.add(a, c);
  group.add(holder, brush);
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return group;
}
