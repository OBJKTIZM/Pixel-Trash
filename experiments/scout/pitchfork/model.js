import * as THREE from "three";

// A garden pitchfork left lying: tine tips and grip crossbar on the ground.
// Built along +X (grip to tips), then turned 15 degrees.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- texture: one 512 atlas ---------- */

const S = 512;
// areas in pixels: [x, y, w, h], kept apart by a few px
const R = {
  tine: [0, 1, 2, 3].map(i => [0, i * 42 + 2, 512, 36]),
  socket: [0, 174, 512, 80],
  strap: [0, 262, 512, 32],
  shaft: [0, 302, 512, 72],
  arm: [[0, 382, 250, 40], [0, 430, 250, 40]],
  bar: [262, 382, 250, 72],
  end: [264, 464, 40, 40],
  crack: [314, 464, 40, 40],
  brk: [364, 464, 40, 40],
};
// which stretch of the tool each area covers, along its length
const TINE_X = [0.37, 0.68], SOCK_X = [0.07, 0.39], SHAFT_X = [-0.55, 0.19], BAR_Z = [-0.072, 0.072];

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 7, y * 2.3 + 3) * 0.3 + noise(x * 5.1 + 1, y * 5.1 + 9) * 0.15;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const STEEL = [84, 82, 78], RUST_A = [88, 63, 47], RUST_B = [105, 78, 58], WOOD = [111, 102, 91];

function steel(x, y, seed) {
  const k = 1 + (fbm(x / 60 + seed, y / 22) - 0.5) * 0.16 + (noise(x / 2 + seed, y / 2) - 0.5) * 0.09;
  return mul(STEEL, k);
}
// soft ragged rust film, amount 0..1
function rusted(c, x, y, amount, seed) {
  if (amount <= 0) return c;
  let col = mix(RUST_A, RUST_B, smooth(0.3, 0.7, fbm(x / 26 + seed * 3, y / 11)));
  col = mul(col, 1 + (noise(x / 2.2, y / 2.2 + seed) - 0.5) * 0.14);
  if (noise(x / 2.6 + 31, y / 2.6 + seed) > 0.77) col = mul(col, 0.87);
  return mix(c, col, clamp(amount));
}
function wood(x, y, seed) {
  // fine straight grain along u
  const g = noise(x / 90 + seed, y / 2.1 + seed * 5) - 0.5;
  const g2 = noise(x / 40 + seed * 2, y / 5.5) - 0.5;
  let k = 1 + g * 0.2 + g2 * 0.1 + (fbm(x / 110 + seed, y / 40) - 0.5) * 0.18 + (noise(x / 1.6, y / 1.6) - 0.5) * 0.07;
  if (noise(x / 55 + seed * 7, y / 1.7) > 0.83) k *= 0.82; // short splits with the grain
  return mul(WOOD, k);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const paint = (rect, fn, pad = 4) => {
    const [rx, ry, w, h] = rect;
    for (let y = -pad; y < h + pad; y++) for (let x = -pad; x < w + pad; x++) {
      const px = rx + x, py = ry + y;
      if (px < 0 || py < 0 || px >= S || py >= S) continue;
      const c = fn(clamp((x + 0.5) / w), clamp((y + 0.5) / h), px, py);
      const i = (py * S + px) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  };
  paint([0, 0, S, S], (u, v, x, y) => steel(x, y, 0), 0);

  // tines and shoulder: rust from the shoulder down, tips rubbed paler
  R.tine.forEach((r, i) => paint(r, (u, v, x, y) => {
    const edge = 0.55 + (fbm(i * 9 + v * 4, u * 3) - 0.5) * 0.34;
    const n = (fbm(x / 22 + i * 17, y / 9) - 0.5) * 0.34;
    let a = 1 - smooth(edge - 0.3, edge + 0.14, u + n);
    a *= 0.9 + 0.1 * noise(x / 7, y / 7);
    let c = rusted(steel(x, y, i), x, y, a, i);
    const tip = smooth(0.8, 0.95, u + n * 0.2);
    return mix(c, [134, 130, 122], tip * 0.65);
  }, 3));

  // socket: plain steel, rust only where it meets the shoulder
  const sx = u => SOCK_X[0] + u * (SOCK_X[1] - SOCK_X[0]);
  paint(R.socket, (u, v, x, y) => {
    const X = sx(u);
    const n = (fbm(x / 24, y / 10) - 0.5) * 0.07;
    let a = smooth(0.285, 0.37, X + n);
    let c = rusted(steel(x, y, 5), x, y, a, 5);
    // rolled seam of the socket, on one side
    const d = (v - 0.69) * R.socket[3];
    if (X < 0.34) { if (Math.abs(d) < 1.1) c = mul(c, 0.76); else if (d > 1 && d < 3) c = mul(c, 1.13); }
    // lip at the mouth
    const m = (X - 0.19) * 1600;
    if (m > 0 && m < 7) c = mul(c, 1.14); else if (m >= 7 && m < 10) c = mul(c, 0.72);
    return c;
  });
  paint(R.strap, (u, v, x, y) => {
    let c = steel(x, y, 8);
    if (v < 0.3 || v > 0.7) c = mul(c, 0.86);
    return mul(c, 1.05);
  });

  // weathered wood: darker where the hands were, paler at the ends
  const hands = X => 1 - 0.13 * Math.exp(-(((X + 0.44) / 0.07) ** 2)) - 0.11 * Math.exp(-(((X + 0.08) / 0.09) ** 2));
  paint(R.shaft, (u, v, x, y) => {
    const X = SHAFT_X[0] + u * (SHAFT_X[1] - SHAFT_X[0]);
    let c = mul(wood(x, y, 1), hands(X));
    if (X > 0.172) c = mul(c, 0.82); // shade at the socket mouth
    return c;
  });
  R.arm.forEach((r, i) => paint(r, (u, v, x, y) => mul(wood(x, y, 3 + i), 0.95 + 0.08 * smooth(0.55, 1, u))));

  // crossbar, with a split from the near end that thins to nothing
  paint(R.bar, (u, v, x, y) => {
    let c = mul(wood(x, y, 6), 1 + 0.1 * smooth(0.82, 1, Math.abs(u - 0.5) * 2) - 0.07 * Math.exp(-(((u - 0.5) / 0.2) ** 2)));
    const start = 0.2; // where the split dies out
    if (u > start) {
      const t = (u - start) / (1 - start);
      const centre = 0.5 + (noise(u * 14, 2) - 0.5) * 0.05 * (1 - t) + 0.04 * (1 - t);
      const d = (v - centre) * R.bar[3];
      const half = 0.3 + 4.6 * t * t;
      c = mix(c, [48, 40, 33], clamp(half - Math.abs(d) + 0.5) * smooth(0, 0.25, t));
      if (d > half && d < half + 2.5) c = mul(c, 1 + 0.14 * t);
    }
    return c;
  });
  paint(R.end, (u, v, x, y) => {
    const r = Math.hypot(u - 0.42, v - 0.6);
    return mul(WOOD, 1.07 + 0.09 * Math.sin(r * 34 + noise(x / 4, y / 4) * 2) + (noise(x / 1.5, y / 1.5) - 0.5) * 0.12);
  });
  paint(R.crack, (u, v, x, y) => mul([66, 55, 45], 1 + (noise(x / 8, y / 2) - 0.5) * 0.35));
  paint(R.brk, (u, v, x, y) => mul([112, 103, 94], 1 + (noise(x / 3, y / 3) - 0.5) * 0.25));
  g.putImageData(img, 0, 0);

  // rivets through the straps and socket
  const rivet = (cx, cy, rx, ry) => {
    const dot = (dx, dy, k, col) => {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(cx + dx, cy + dy, rx * k, ry * k, 0, 0, Math.PI * 2); g.fill();
    };
    dot(1, 1.5, 1.3, "rgba(35,30,27,0.75)");
    dot(0, 0, 1, "#6d6963");
    dot(-1.2, -1, 0.5, "#837e76");
  };
  const uOf = X => (X - SOCK_X[0]) / (SOCK_X[1] - SOCK_X[0]) * 512;
  rivet(uOf(0.112), R.strap[1] + 16, 7, 5);
  rivet(uOf(0.163), R.strap[1] + 16, 7, 5);
  rivet(uOf(0.224), R.socket[1] + 40, 7, 5);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}

const uvIn = (r, u, v) => [(r[0] + clamp(u) * r[2]) / S, (r[1] + clamp(v) * r[3]) / S];
const along = (range, x) => (x - range[0]) / (range[1] - range[0]);

/* ---------- geometry ---------- */

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  tri(a, b, c, flat) {
    let n;
    if (flat) n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)).normalize();
    for (const q of [a, b, c]) {
      this.p.push(q.p.x, q.p.y, q.p.z);
      const m = flat ? n : q.n;
      this.n.push(m.x, m.y, m.z);
      this.uv.push(q.uv[0], q.uv[1]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

// rings: {p, ry, rs, t?}; a ring with ry = 0 is a point. Seam underneath.
function tube(b, rings, sides, uvf) {
  const rows = rings.map((ring, i) => {
    const t = (ring.t || rings[Math.min(i + 1, rings.length - 1)].p.clone().sub(rings[Math.max(i - 1, 0)].p)).clone().normalize();
    const s = t.clone().cross(V(0, 1, 0)).normalize();
    const u = s.clone().cross(t);
    const row = [];
    for (let k = 0; k <= sides; k++) {
      const point = ring.ry === 0;
      const a = Math.PI + (k + (point ? 0.5 : 0)) / sides * Math.PI * 2;
      const p = ring.p.clone().addScaledVector(u, Math.cos(a) * ring.ry).addScaledVector(s, Math.sin(a) * ring.rs);
      const n = u.clone().multiplyScalar(Math.cos(a) / (ring.ry || 1)).addScaledVector(s, Math.sin(a) / (ring.rs || 1)).normalize();
      if (point) n.addScaledVector(t, i === 0 ? -0.35 : 0.35).normalize();
      row.push({ p, n, uv: uvf(ring, k / sides) });
    }
    return row;
  });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) {
    const A = rows[i], B = rows[i + 1];
    if (rings[i + 1].ry !== 0) b.tri(A[k], B[k + 1], B[k]);
    if (rings[i].ry !== 0) b.tri(A[k], A[k + 1], rings[i + 1].ry === 0 ? B[k] : B[k + 1]);
  }
  return rows;
}

export default function make() {
  const tex = makeTexture();
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.35 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });
  const steelB = new Builder(), woodB = new Builder(), handleSteel = new Builder();

  const X = V(1, 0, 0);
  const sh = (x, ry, rs = ry) => ({ p: V(x, 0, 0), ry, rs, t: X });

  /* shaft with the flattened throat of the D grip (handle frame, axis y = 0) */
  const shaftRows = tube(woodB, [
    sh(-0.55, 0.0162, 0.029), sh(-0.498, 0.0175), sh(0.192, 0.0175),
  ], 10, (r, v) => uvIn(R.shaft, along(SHAFT_X, r.p.x), v));
  // end of the throat, seen inside the hand hole
  const cap = shaftRows[0].slice(0, 10).map(q => ({ p: q.p, uv: uvIn(R.end, 0.5 + q.p.z / 0.07, 0.5 + q.p.y / 0.04) }));
  for (let k = 1; k < 9; k++) woodB.tri(cap[0], cap[k + 1], cap[k], true);

  /* the two arms of the grip */
  [1, -1].forEach((side, i) => {
    const pts = [[-0.538, 0.014], [-0.576, 0.04], [-0.615, 0.0545], [-0.657, 0.056]];
    tube(woodB, pts.map(([x, z]) => ({ p: V(x, 0, z * side), ry: x > -0.55 ? 0.0135 : 0.0145, rs: 0.0125 })), 6,
      (r, v) => uvIn(R.arm[i], along([-0.66, -0.54], r.p.x), v));
  });

  /* crossbar, split open at the near end */
  {
    const cx = -0.658, N = 8;
    const ring = (z, r, open) => {
      const out = [];
      for (let k = 0; k <= N; k++) {
        const a = -Math.PI / 2 + k / N * Math.PI * 2; // k=0 bottom, k=4 top
        const n = V(Math.cos(a), Math.sin(a), 0);
        const uv = uvIn(R.bar, along(BAR_Z, z), k / N);
        if (k === 4 && open) {
          // two lips and the floor of the split
          const lip = s => ({ p: V(cx + s * 0.0045, r - 0.0022, z), n: V(s * 0.2, 1, 0).normalize(), uv: uvIn(R.bar, along(BAR_Z, z), 0.5 - s * 0.09) });
          out.push({ lipA: lip(1), lipB: lip(-1), floor: V(cx, r - 0.011, z) });
        } else out.push({ p: V(cx + n.x * r, n.y * r, z), n, uv });
      }
      return out;
    };
    const a = ring(-0.073, 0.0165, false), m = ring(-0.004, 0.0178, false), c = ring(0.073, 0.0168, true);
    // angle runs from -Y through +X to +Y, so (k, k+1, next z) faces out
    const quad = (A, B, k) => { woodB.tri(A[k], A[k + 1], B[k + 1]); woodB.tri(A[k], B[k + 1], B[k]); };
    for (let k = 0; k < N; k++) quad(a, m, k);
    for (let k = 0; k < N; k++) if (k !== 3 && k !== 4) quad(m, c, k);
    const { lipA, lipB, floor } = c[4];
    // k=3 is on the +X side of the top
    woodB.tri(m[3], m[4], lipA); woodB.tri(m[3], lipA, c[3]);
    woodB.tri(m[4], m[5], c[5]); woodB.tri(m[4], c[5], lipB);
    const dark = p => ({ p, uv: uvIn(R.crack, 0.3 + (p.z + 0.004) * 4, 0.5 + (p.y - 0.01) * 20) });
    const tip = dark(m[4].p), fl = dark(floor), la = dark(lipA.p), lb = dark(lipB.p);
    woodB.tri(tip, fl, la, true); // wall on the +X side, facing -X
    woodB.tri(tip, lb, fl, true);
    // end grain
    const endUV = p => uvIn(R.end, 0.5 + (p.x - cx) / 0.04, 0.5 - p.y / 0.04);
    const E = p => ({ p, uv: endUV(p) });
    const front = [c[0].p, c[1].p, c[2].p, c[3].p, lipA.p, floor, lipB.p, c[5].p, c[6].p, c[7].p].map(E);
    // fan from the floor of the split
    for (let k = 0; k < front.length; k++) {
      if (k === 4 || k === 5) continue;
      woodB.tri(front[5], front[k], front[(k + 1) % front.length], true);
    }
    for (let k = 1; k < N - 1; k++) woodB.tri(E(a[0].p), E(a[k + 1].p), E(a[k].p), true);
  }

  /* socket and its two straps */
  const sockUV = (r, v) => uvIn(R.socket, along(SOCK_X, r.p.x), v);
  const sock = tube(handleSteel, [sh(0.19, 0.0218), sh(0.386, 0.014, 0.0155)], 10, sockUV);
  // the lip at the mouth
  for (let k = 0; k < 10; k++) {
    const inner = j => { const q = sock[0][j].p; return { p: V(0.19, q.y * 0.79, q.z * 0.79), uv: uvIn(R.socket, 0.39, j / 10) }; };
    const outer = j => ({ p: sock[0][j].p, uv: uvIn(R.socket, 0.385, j / 10) });
    handleSteel.tri(outer(k), inner(k), inner(k + 1), true);
    handleSteel.tri(outer(k), inner(k + 1), outer(k + 1), true);
  }
  for (const up of [1, -1]) {
    const prof = [[-0.0105, 0.0135], [-0.0085, 0.0208], [0.0085, 0.0208], [0.0105, 0.0135]];
    const row = (x, w, lift) => prof.map(([z, y], j) => ({
      p: V(x, (y + lift) * up, z * w * up),
      uv: uvIn(R.strap, along(SOCK_X, x), [0.04, 0.22, 0.78, 0.96][j]),
    }));
    const tipP = { p: V(0.078, 0.0182 * up, 0), uv: uvIn(R.strap, along(SOCK_X, 0.078), 0.5) };
    const a = row(0.103, 0.9, 0), b = row(0.195, 1, 0.0022);
    for (let j = 0; j < 3; j++) {
      handleSteel.tri(a[j], a[j + 1], b[j + 1], true);
      handleSteel.tri(a[j], b[j + 1], b[j], true);
    }
    handleSteel.tri(a[1], tipP, a[2], true);
    handleSteel.tri(a[0], tipP, a[1], true);
    handleSteel.tri(a[2], tipP, a[3], true);
  }

  /* lay the handle: crossbar on the ground, rising to the shoulder */
  const gripX = -0.658, gripY = 0.0174, headX = 0.385, headY = 0.081;
  const ang = Math.atan2(headY - gripY, headX - gripX);
  const tilt = new THREE.Matrix4().makeTranslation(gripX, gripY, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(ang))
    .multiply(new THREE.Matrix4().makeTranslation(-gripX, 0, 0));
  const woodGeo = woodB.geometry().applyMatrix4(tilt);
  const sockGeo = handleSteel.geometry().applyMatrix4(tilt);

  /* shoulder and tines */
  // height of the head's curve: tips down to the ground
  const h = x => { const s = (x - headX) / 0.29; return headY + 0.017 * s - 0.094 * s * s; };
  const pt = (x, z, r, rs = r, y) => ({ p: V(x, y === undefined ? h(x) : y, z), ry: r, rs });
  const tineUV = i => (r, v) => uvIn(R.tine[i], along(TINE_X, r.p.x), v);
  const centre = () => ({ ...pt(0.385, 0, 0.0145, 0.019), t: V(0, 0, -1) });

  // outer tines run out of the forged shoulder in one sweep
  const shoulder = side => [
    pt(0.387, 0.038 * side, 0.0128, 0.0162), pt(0.397, 0.069 * side, 0.0115, 0.0135), pt(0.422, 0.09 * side, 0.0102, 0.0112),
  ];
  tube(steelB, [
    pt(0.675, 0.1, 0, 0, 0), pt(0.61, 0.1, 0.0058), pt(0.535, 0.1, 0.0075), pt(0.465, 0.0985, 0.0089),
    ...shoulder(1).reverse(), centre(),
  ], 5, tineUV(0));
  // the far one is kinked and bent outward
  tube(steelB, [
    centre(), ...shoulder(-1), pt(0.47, -0.099, 0.0089),
    pt(0.522, -0.101, 0.0078), pt(0.578, -0.136, 0.0062), pt(0.648, -0.18, 0, 0, 0),
  ], 5, tineUV(3));
  // inner tines, one snapped at half its length
  tube(steelB, [
    pt(0.389, -0.033, 0.0095), pt(0.465, -0.0335, 0.0087), pt(0.535, -0.0335, 0.0075),
    pt(0.61, -0.0335, 0.0058), pt(0.675, -0.0335, 0, 0, 0),
  ], 5, tineUV(2));
  const snapped = tube(steelB, [
    pt(0.389, 0.033, 0.0095), pt(0.46, 0.0335, 0.0088), pt(0.528, 0.0335, 0.0078),
  ], 5, tineUV(1));
  const jag = [0.006, -0.004, 0.001, 0.009, -0.001];
  const end = snapped[2];
  const slope = (h(0.528) - h(0.52)) / 0.008;
  jag.forEach((d, k) => { end[k].p.x += d; end[k].p.y += d * slope; });
  end[5].p.copy(end[0].p);
  // rebuild the last segment with the ragged rim
  {
    const last = 10 * 3; // vertices in the last segment
    steelB.p.length -= last * 3; steelB.n.length -= last * 3; steelB.uv.length -= last * 2;
    const A = snapped[1], B = snapped[2];
    for (let k = 0; k < 5; k++) { steelB.tri(A[k], B[k + 1], B[k]); steelB.tri(A[k], A[k + 1], B[k + 1]); }
    const F = B.slice(0, 5).map((q, k) => ({ p: q.p, uv: uvIn(R.brk, 0.5 + 0.4 * Math.cos(k * 1.257), 0.5 + 0.4 * Math.sin(k * 1.257)) }));
    for (let k = 1; k < 4; k++) steelB.tri(F[0], F[k], F[k + 1], true);
  }

  const headGeo = steelB.geometry();

  const merge = list => {
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const size = list[0].attributes[name].itemSize;
      const data = list.flatMap(x => Array.from(x.attributes[name].array));
      g.setAttribute(name, new THREE.Float32BufferAttribute(data, size));
    }
    return g;
  };
  const handle = new THREE.Mesh(woodGeo, woodMat); handle.name = "handle";
  const head = new THREE.Mesh(merge([sockGeo, headGeo]), steelMat); head.name = "head";

  // turn the working end a little towards the viewer, then centre on the origin
  const geos = [handle.geometry, head.geometry];
  geos.forEach(g => g.rotateY(-THREE.MathUtils.degToRad(15)));
  const box = new THREE.Box3();
  geos.forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const c = box.getCenter(V(0, 0, 0));
  geos.forEach(g => g.translate(-c.x, -box.min.y, -c.z));

  const group = new THREE.Group();
  group.name = "pitchfork";
  group.add(handle, head);
  return group;
}
