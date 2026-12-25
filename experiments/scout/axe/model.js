import * as THREE from "three";

// A junk felling axe, lying on the head's cheek and the fawn's-foot end.
// Built in millimetres: X along the handle (head at +X), Z poll (-) to edge (+).

const TEX = 1024;
const YAW = THREE.MathUtils.degToRad(-15);

// ---------- atlas layout (canvas pixels) ----------
const HANDLE = { x: 0, y: 0, w: 1024, h: 232, x0: -434, x1: 430 };
const CHEEK_TOP = { x: 0, y: 240, s: 2.5, xmin: 288, zmin: -58, w: 370, h: 520 };
const CHEEK_BOT = { x: 376, y: 240, s: 2.5, xmin: 288, zmin: -58, w: 370, h: 520 };
const SIDE = { x: 0, y: 768, s: 2.5, zmin: -58, w: 520, h: 130 };
const POLL = { x: 528, y: 768, s: 2.5, xmin: 316, w: 280, h: 130 };
const BUTT = { x: 752, y: 240, s: 3.4, w: 260, h: 140 };
const EYE = { x: 752, y: 388, s: 3.4, w: 260, h: 140 };

// ---------- handle shape ----------
// [x, centre z, half width (plan), half thickness (up)]
const SHAPE = [
  [-419, 20, 34, 15.5],
  [-393, 13, 28, 15],
  [-362, 10, 17.5, 12.5],
  [-282, 11, 20, 14],
  [-150, -5, 18.5, 12.5],
  [-30, -20, 17.8, 12],
  [75, -23.5, 17.8, 12],
  [166, -16, 18.3, 12.2],
  [244, -7, 19, 12.8],
  [327, 0, 25.5, 15],
];
const TAPE0 = 166, TAPE1 = 244, TAPE_T = 2.2;
const HEAD_Y = 23, BUTT_Y = 15.5;
const axisY = (x) => THREE.MathUtils.lerp(BUTT_Y, HEAD_Y, THREE.MathUtils.clamp((x + 405) / 727, 0, 1));
const SIDES = 10;
const theta = (i) => -Math.PI / 2 + (i / SIDES) * Math.PI * 2;

// ---------- noise ----------
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.3 + 11, y * 2.3 + 5) * 0.29 + vnoise(x * 5.1 + 3, y * 5.1 + 17) * 0.16;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const STEEL = hex(0x5e5c57), PALE = hex(0x716f69), RUST = hex(0x523a2d), RUST2 = hex(0x684b37);
const RED = hex(0x6e342e), RED_FADE = hex(0x774a40), WOOD = hex(0x6c6051), WOOD_DRY = hex(0x857a69);
const GREASE = hex(0x342b22), TAPE = hex(0x60625e);

// ---------- the edge curve ----------
const edgeX = (s) => 292 + 139 * s;
const edgeZ = (s) => 146 - 18 * ((s - 0.55) / 0.55) ** 2;
const bevelAt = (s) => [edgeX(s) + (0.5 - s) * 9, edgeZ(s) - 23 + 6 * Math.abs(s - 0.5)];

function paintRegion(g, r, fn) {
  const img = g.createImageData(r.w, r.h);
  for (let j = 0; j < r.h; j++) {
    for (let i = 0; i < r.w; i++) {
      const c = fn(i + 0.5, j + 0.5);
      // fine grain and slow unevenness everywhere
      const k = 1 + (vnoise((r.x + i) / 1.7, (r.y + j) / 1.7) - 0.5) * 0.11 + (fbm((r.x + i) / 70, (r.y + j) / 70) - 0.5) * 0.13;
      const o = (j * r.w + i) * 4;
      img.data[o] = c[0] * k;
      img.data[o + 1] = c[1] * k;
      img.data[o + 2] = c[2] * k;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, r.x, r.y);
}

function rustOver(c, amount, x, z) {
  const tone = mix(RUST, RUST2, smooth(0.35, 0.7, fbm(x / 14 + 40, z / 14)));
  let out = mix(c, tone, amount);
  const pit = smooth(0.72, 0.86, vnoise(x / 1.6 + 9, z / 1.6)) * amount;
  return mix(out, [62, 44, 34], pit * 0.45);
}

// paint on a cheek: a ragged patch between the eye and the bevel
function cheekColour(x, z, seed) {
  const n = fbm(x / 22 + seed, z / 22) - 0.5;
  const fine = fbm(x / 5.5, z / 5.5 + seed) - 0.5;
  const dab = fbm(x / 2.6 + seed, z / 2.6) - 0.5;
  let c = STEEL;
  // distance back from the bevel line
  const s = Math.min(1, Math.max(0, (x - 294) / 137));
  const bz = bevelAt(s)[1];
  // red remains
  const front = smooth(-6, 10, bz - 9 - z + n * 34 + fine * 18 + dab * 9);
  const back = smooth(-14, 18, z - 4 + n * 60 + fine * 24 + dab * 12);
  const scuff = smooth(0.57, 0.77, fbm(x / 30 + seed + 7, z / 17) + fine * 0.22 + dab * 0.14);
  const paint = front * back * (1 - scuff * 0.92);
  const red = mix(RED, RED_FADE, smooth(0.35, 0.75, fbm(x / 34 + seed, z / 34 + 3)));
  c = mix(c, red, paint * 0.96);
  // thin darker lip where the paint ends
  c = mix(c, [58, 50, 46], paint * (1 - paint) * 0.7);
  // brown rust film on the poll half
  const rust = smooth(-6, 44, 16 - z + n * 46 + fine * 16);
  c = rustOver(c, rust * (0.82 - 0.3 * paint * smooth(-30, 10, z)), x, z);
  // rubbed bevel
  const bev = smooth(-2.5, 2.5, z - bz + fine * 3);
  const rub = mix(PALE, STEEL, 0.25 * smooth(0.4, 0.7, fbm(x / 9, z / 30)));
  c = mix(c, rub, bev);
  c = mix(c, [66, 62, 56], (1 - bev) * smooth(-7, 0, z - bz) * 0.3);
  // the very edge catches a little more
  const ez = edgeZ((x - 292) / 139);
  c = mix(c, [128, 126, 119], smooth(-5, -1, z - ez) * 0.45);
  // shade inside the nick
  c = mix(c, [58, 55, 50], (1 - smooth(5, 14, Math.hypot((x - edgeX(0.675)) * 0.8, (z - (edgeZ(0.675) - 10)) * 1.6))) * 0.32);
  return c;
}

function woodColour(x, a) {
  // a is mm round the handle
  const g1 = vnoise(x / 75 + 3, a / 2.1) - 0.5;
  const g2 = vnoise(x / 28, a / 1.15 + 40) - 0.5;
  let c = WOOD;
  const dry = Math.max(smooth(-398, -430, x), smooth(295, 325, x), smooth(419, 424, x));
  c = mix(c, WOOD_DRY, dry * 0.8);
  c = c.map((v) => v * (1 + g1 * 0.24 + g2 * 0.13));
  const line = smooth(0.68, 0.8, vnoise(x / 120 + 17, a / 2.6 + 9));
  c = mix(c, [66, 56, 44], line * 0.42);
  // old hand grease where held
  const n = (fbm(x / 34, a / 20) - 0.5) * 70;
  const grip = smooth(-392, -352, x + n * 0.5) * (1 - smooth(-250, -160, x + n));
  const upper = smooth(20, 85, x + n) * (1 - smooth(105, 165, x + n));
  c = mix(c, GREASE, Math.min(1, grip * 0.95 + upper * 0.6) * (0.88 + g2 * 0.45));
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#5e5c57";
  g.fillRect(0, 0, TEX, TEX);

  const hx = (px) => HANDLE.x0 + (px / HANDLE.w) * (HANDLE.x1 - HANDLE.x0);
  const PX = (x) => ((x - HANDLE.x0) / (HANDLE.x1 - HANDLE.x0)) * HANDLE.w;
  const PY = (deg) => ((deg + 90) / 360) * HANDLE.h;

  paintRegion(g, HANDLE, (i, j) => {
    const x = hx(i);
    const a = (j / HANDLE.h) * 130;
    if (x > TAPE0 - 0.5 && x < TAPE1 + 0.5) {
      // tape: four turns wound on a slant
      const turn = (x - TAPE0 - (j / HANDLE.h) * 17 + 34) / 17;
      const f = turn - Math.floor(turn);
      let c = TAPE;
      c = c.map((v) => v * (1 + (hash(Math.floor(turn), 7) - 0.5) * 0.1));
      c = mix(c, [52, 52, 49], (1 - smooth(0, 0.16, f)) * 0.7);
      c = mix(c, [130, 131, 124], smooth(0.78, 0.97, f) * 0.45);
      const dirt = smooth(0.45, 0.75, fbm(x / 16, a / 12 + 8));
      c = mix(c, [78, 70, 58], dirt * 0.45);
      const end = Math.min(x - TAPE0, TAPE1 - x);
      return mix(c, [70, 64, 54], (1 - smooth(0, 5, end)) * 0.6);
    }
    let c = woodColour(x, a);
    // a faint dirty ring beside the tape
    const d = x < TAPE0 ? TAPE0 - x : x - TAPE1;
    return mix(c, GREASE, (1 - smooth(0, 8, d)) * 0.3);
  });

  // the split: a hairline along the grain, from under the head, thinning away
  const split = (x0, x1, deg0, drift, width, phase) => {
    const N = 90;
    for (let k = 0; k < N; k++) {
      const t = k / N;
      const x = x0 + (x1 - x0) * t;
      if (x > TAPE0 && x < TAPE1) continue;
      const deg = deg0 + drift * t + (vnoise(t * 5 + phase, phase) - 0.5) * 4;
      const t2 = (k + 1.4) / N;
      const deg2 = deg0 + drift * t2 + (vnoise(t2 * 5 + phase, phase) - 0.5) * 4;
      const w = width * Math.pow(1 - t, 0.75) + 0.4;
      const line = (dy, lw, style) => {
        g.strokeStyle = style;
        g.lineWidth = lw;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(PX(x), PY(deg) + dy);
        g.lineTo(PX(x0 + (x1 - x0) * t2), PY(deg2) + dy);
        g.stroke();
      };
      line(w * 0.7, w * 0.45, `rgba(168,152,128,${0.38 * (1 - t)})`);
      line(0, w, `rgba(34,25,17,${0.95 - t * 0.45})`);
    }
  };
  split(324, 18, 74, -20, 5.4, 2);

  // loose tape tail
  g.fillStyle = "rgba(100,102,97,0.97)";
  g.beginPath();
  g.moveTo(PX(TAPE0 + 2), PY(34));
  g.lineTo(PX(TAPE0 - 17), PY(42));
  g.lineTo(PX(TAPE0 - 14), PY(52));
  g.lineTo(PX(TAPE0 - 18), PY(64));
  g.lineTo(PX(TAPE0 + 2), PY(68));
  g.fill();

  // cheeks
  for (const [r, seed] of [[CHEEK_TOP, 0], [CHEEK_BOT, 31]]) {
    paintRegion(g, r, (i, j) => cheekColour(r.xmin + i / r.s, r.zmin + j / r.s, seed));
  }

  // stamp on the upper cheek, reading along the handle
  const stamp = (text, x, z, mm, spacing) => {
    const px = CHEEK_TOP.x + (x - CHEEK_TOP.xmin) * CHEEK_TOP.s;
    const py = CHEEK_TOP.y + (z - CHEEK_TOP.zmin) * CHEEK_TOP.s;
    g.font = `bold ${Math.round(mm * CHEEK_TOP.s)}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
    g.fillStyle = "rgba(190,172,160,0.5)";
    g.fillText(text, px + 1, py + 2);
    g.fillStyle = "rgba(33,27,24,0.85)";
    g.fillText(text, px, py);
    if ("letterSpacing" in g) g.letterSpacing = "0px";
  };
  stamp("3\u00bd LB", 372, 40, 19, 2);
  stamp("FORGED", 372, 59, 10, 3);

  // side faces and poll
  paintRegion(g, SIDE, (i, j) => {
    const z = SIDE.zmin + i / SIDE.s;
    const y = j / SIDE.s;
    const n = fbm(z / 20, y / 14) - 0.5;
    let c = rustOver(STEEL, smooth(-6, 40, 14 - z + n * 50) * 0.8, z + 200, y);
    c = mix(c, PALE, smooth(108, 130, z));
    return c;
  });
  paintRegion(g, POLL, (i, j) => {
    const x = POLL.xmin + i / POLL.s;
    const y = j / POLL.s;
    let c = rustOver(STEEL, 0.72 + (fbm(x / 18, y / 14) - 0.5) * 0.7, x, y + 90);
    // struck face, a touch worn in the middle
    const m = 1 - smooth(0.35, 1.1, Math.hypot((x - 372) / 40, (y - 22) / 18) + (fbm(x / 7, y / 7) - 0.5) * 0.8);
    return mix(c, PALE, m * 0.22);
  });

  // handle ends: end grain
  const endGrain = (r, wedge) => {
    paintRegion(g, r, (i, j) => {
      const u = (i - r.w / 2) / r.s;
      const v = (j - r.h / 2) / r.s;
      const d = Math.hypot(u * 0.55 + 9, v + 14) + (fbm(u / 9, v / 9) - 0.5) * 8;
      let c = mix(WOOD_DRY, [70, 59, 45], wedge ? 0.45 : 0.4);
      c = c.map((q) => q * (1 + (vnoise(d / 1.5, 3.5) - 0.5) * 0.24));
      if (wedge) {
        // wooden wedge in its kerf, along the eye
        const half = 3.6 - (u + 24) * 0.025;
        const inside = smooth(-0.8, 0.8, half - Math.abs(v)) * smooth(-1, 1, 22 - Math.abs(u));
        c = mix(c, [102, 80, 58], inside);
        const kerf = smooth(1.4, 0.2, Math.abs(Math.abs(v) - half)) * smooth(-1, 1, 23 - Math.abs(u));
        c = mix(c, [40, 31, 23], kerf * 0.85);
        // one small steel pin across the wedge
        const pin = smooth(4.8, 3.6, Math.hypot(u + 4, v));
        c = mix(c, [80, 70, 62], pin);
      }
      return c;
    });
  };
  endGrain(BUTT, false);
  endGrain(EYE, true);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const uvAt = (px, py) => [px / TEX, 1 - py / TEX];

// ---------- geometry helpers ----------
function makeGeo() {
  const pos = [], uv = [], idx = [];
  return {
    pos, uv, idx,
    v(p, t) {
      pos.push(p[0], p[1], p[2]);
      uv.push(t[0], t[1]);
      return pos.length / 3 - 1;
    },
    // triangle wound so that its normal agrees with `out`
    tri(a, b, c, out) {
      const P = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const n = P(b).sub(P(a)).cross(P(c).sub(P(a)));
      if (n.dot(new THREE.Vector3(...out)) >= 0) idx.push(a, b, c);
      else idx.push(a, c, b);
    },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    },
  };
}

// a smooth tube through rings; returns geometry with the seam normals joined
function tube(rings) {
  const b = makeGeo();
  const ids = rings.map((r) =>
    Array.from({ length: SIDES + 1 }, (_, i) => {
      const x = r.pts[i % SIDES][0];
      const u = HANDLE.x + ((x + (r.du || 0) - HANDLE.x0) / (HANDLE.x1 - HANDLE.x0)) * HANDLE.w;
      return b.v(r.pts[i % SIDES], uvAt(u, HANDLE.y + (i / SIDES) * HANDLE.h));
    })
  );
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < SIDES; i++) {
      const a = ids[k][i], c = ids[k][i + 1], d = ids[k + 1][i + 1], e = ids[k + 1][i];
      // wound ring to ring, outward
      b.idx.push(a, d, c, a, e, d);
    }
  }
  const g = b.build();
  const n = g.attributes.normal;
  for (const row of ids) {
    const a = row[0], c = row[SIDES];
    const m = new THREE.Vector3().fromBufferAttribute(n, a).add(new THREE.Vector3().fromBufferAttribute(n, c)).normalize();
    n.setXYZ(a, m.x, m.y, m.z);
    n.setXYZ(c, m.x, m.y, m.z);
  }
  return g;
}

function ring(x, cz, wz, wy, slope = 0, skew = 0) {
  // plane square to the curving centre line
  const len = Math.hypot(1, slope);
  const nx = -slope / len, nz = 1 / len;
  return {
    pts: Array.from({ length: SIDES }, (_, i) => {
      const c = Math.cos(theta(i)), s = Math.sin(theta(i));
      return [x + nx * c * wz - skew * c, axisY(x) + s * wy, cz + nz * c * wz];
    }),
  };
}

function cap(ringPts, region, cz, cy, out) {
  const b = makeGeo();
  const ids = ringPts.map((p) =>
    b.v(p, uvAt(region.x + region.w / 2 - out[0] * (p[2] - cz) * region.s, region.y + region.h / 2 - (p[1] - cy) * region.s))
  );
  // flat face, no centre point
  for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [0, 3, 7], [3, 4, 5], [3, 5, 6], [3, 6, 7], [0, 7, 8], [0, 8, 9]]) {
    b.tri(ids[p], ids[q], ids[r], out);
  }
  return b.build();
}

function merge(list) {
  const pos = [], nor = [], uv = [], idx = [];
  let base = 0;
  for (const g of list) {
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

function handleGeometry() {
  const slopeAt = (k) => {
    const a = SHAPE[Math.max(0, k - 1)], b = SHAPE[Math.min(SHAPE.length - 1, k + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  // the fawn's foot: the end is cut on a slant, its point towards the edge side
  const skews = [13, 5];
  const R = SHAPE.map(([x, cz, wz, wy], k) => ring(x, cz, wz, wy, k < 2 ? 0 : slopeAt(k), skews[k] || 0));
  const fat = (x, du) => {
    const k = SHAPE.findIndex((s) => s[0] === x);
    const [, cz, wz, wy] = SHAPE[k];
    return { ...ring(x, cz, wz + TAPE_T, wy + TAPE_T, slopeAt(k)), du };
  };
  const i0 = SHAPE.findIndex((s) => s[0] === TAPE0);
  const i1 = SHAPE.findIndex((s) => s[0] === TAPE1);

  const parts = [
    tube([...R.slice(0, i0), { ...R[i0], du: -1.5 }]),
    tube([{ ...R[i0], du: -1.5 }, fat(TAPE0, 1.5)]), // tape step up
    tube([fat(TAPE0, 1.5), fat(TAPE1, -1.5)]),
    tube([fat(TAPE1, -1.5), { ...R[i1], du: 1.5 }]), // tape step down
    tube([{ ...R[i1], du: 1.5 }, ...R.slice(i1 + 1)]),
    cap(R[0].pts, BUTT, SHAPE[0][1], axisY(SHAPE[0][0]), [-1, 0, 0]),
  ];

  // the end standing proud of the eye, with its wedge
  const s0 = ring(420.5, 0, 26.5, 12.5), s1 = ring(429, 0, 25, 11.5);
  parts.push(tube([s0, s1]));
  parts.push(cap(s1.pts, EYE, 0, HEAD_Y, [1, 0, 0]));
  return merge(parts);
}

function headGeometry() {
  // [z, heel x, toe x, thickness]
  const rows = [
    [-55, 326, 418, 39],
    [-47, 322, 422, 46],
    [28, 326, 421, 46],
    [66, 323, 420.5, 33],
    [96, 311, 423.5, 22],
  ];
  const bevelS = [0, 0.17, 0.34, 0.5, 0.67, 0.84, 1];
  const BT = 12.5; // thickness at the bevel line
  const edge = [
    [0, 0], [0.17, 0], [0.34, 0], [0.5, 0], [0.585, 0], [0.635, 9], [0.71, 10], [0.785, 0], [0.88, 0], [1, 0],
  ].map(([s, cut]) => [edgeX(s), edgeZ(s) - cut]);
  const bevel = bevelS.map(bevelAt);

  const parts = [];
  for (const side of [1, -1]) {
    const r = side > 0 ? CHEEK_TOP : CHEEK_BOT;
    const uvc = (x, z) => uvAt(r.x + (x - r.xmin) * r.s, r.y + (z - r.zmin) * r.s);
    const y = (t) => HEAD_Y + (side * t) / 2;
    const out = [0, side, 0];
    const put = (b, x, z, t) => b.v([x, y(t), z], uvc(x, z));

    // chamfer at the poll
    let b = makeGeo();
    let a = [put(b, rows[0][1], rows[0][0], rows[0][3]), put(b, rows[0][2], rows[0][0], rows[0][3])];
    let c = [put(b, rows[1][1], rows[1][0], rows[1][3]), put(b, rows[1][2], rows[1][0], rows[1][3])];
    b.tri(a[0], a[1], c[1], out);
    b.tri(a[0], c[1], c[0], out);
    parts.push(b.build());

    // cheek
    b = makeGeo();
    const ids = rows.slice(1).map(([z, x0, x1, t]) => [put(b, x0, z, t), put(b, x1, z, t)]);
    for (let k = 0; k < ids.length - 1; k++) {
      b.tri(ids[k][0], ids[k][1], ids[k + 1][1], out);
      b.tri(ids[k][0], ids[k + 1][1], ids[k + 1][0], out);
    }
    const last = ids[ids.length - 1];
    const bl = bevel.map(([x, z]) => put(b, x, z, BT));
    for (let i = 0; i < bl.length - 1; i++) b.tri(i < 3 ? last[0] : last[1], bl[i], bl[i + 1], out);
    b.tri(last[0], last[1], bl[3], out);
    parts.push(b.build());

    // bevel down to the edge
    b = makeGeo();
    const u = bevel.map(([x, z]) => put(b, x, z, BT));
    const e = edge.map(([x, z]) => put(b, x, z, 0));
    const su = bevelS, se = [0, 0.17, 0.34, 0.5, 0.585, 0.635, 0.71, 0.785, 0.88, 1];
    let i = 0, j = 0;
    while (i < u.length - 1 || j < e.length - 1) {
      if (j < e.length - 1 && (i >= u.length - 1 || se[j + 1] <= su[i + 1])) {
        b.tri(u[i], e[j], e[j + 1], out);
        j++;
      } else {
        b.tri(u[i], e[j], u[i + 1], out);
        i++;
      }
    }
    parts.push(b.build());
  }

  // heel and toe faces
  const uvs = (z, y) => uvAt(SIDE.x + (z - SIDE.zmin) * SIDE.s, SIDE.y + (48 - y) * SIDE.s);
  for (const [col, bs, es, dir] of [[1, 0, 0, -1], [2, bevel.length - 1, edge.length - 1, 1]]) {
    const out = [dir, 0, 0];
    const line = [...rows.map((r) => [r[col], r[0], r[3]]), [bevel[bs][0], bevel[bs][1], BT]];
    for (const span of [[0, 1], [1, 2], [2, 3, 4, 5]]) {
      const b = makeGeo();
      const ids = span.map((k) => {
        const [x, z, t] = line[k];
        return [1, -1].map((s) => b.v([x, HEAD_Y + (s * t) / 2, z], uvs(z, HEAD_Y + (s * t) / 2)));
      });
      for (let k = 0; k < ids.length - 1; k++) {
        b.tri(ids[k][0], ids[k][1], ids[k + 1][1], out);
        b.tri(ids[k][0], ids[k + 1][1], ids[k + 1][0], out);
      }
      parts.push(b.build());
    }
    // the point of the blade
    const b = makeGeo();
    const [x, z] = edge[es];
    const [bx, bz] = bevel[bs];
    const p = [1, -1].map((s) => b.v([bx, HEAD_Y + (s * BT) / 2, bz], uvs(bz, HEAD_Y + (s * BT) / 2)));
    b.tri(p[0], p[1], b.v([x, HEAD_Y, z], uvs(z, HEAD_Y)), out);
    parts.push(b.build());
  }

  // flat poll
  {
    const b = makeGeo();
    const [z, x0, x1, t] = rows[0];
    const P = (x, y) => b.v([x, y, z], uvAt(POLL.x + (x - POLL.xmin) * POLL.s, POLL.y + (46 - y) * POLL.s));
    const a = P(x0, HEAD_Y - t / 2), c = P(x1, HEAD_Y - t / 2), d = P(x1, HEAD_Y + t / 2), e = P(x0, HEAD_Y + t / 2);
    b.tri(a, c, d, [0, 0, -1]);
    b.tri(a, d, e, [0, 0, -1]);
    parts.push(b.build());
  }
  return merge(parts);
}

export default function make() {
  const map = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 });

  const head = new THREE.Mesh(headGeometry(), steel);
  head.name = "head";
  const handle = new THREE.Mesh(handleGeometry(), wood);
  handle.name = "handle";

  // millimetres to metres, turned so the working end comes forward, centred on the ground
  const box = new THREE.Box3();
  for (const m of [head, handle]) {
    m.geometry.rotateY(YAW);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "axe";
  for (const m of [head, handle]) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
