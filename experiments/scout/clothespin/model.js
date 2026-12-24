import * as THREE from "three";

// Wooden spring clothespin lying on its side. Drawn in millimetres, built in metres.
// u runs from the tail end (0) to the jaw tip (73); x = u - 36.5. Y is up, legs sit at +Z and -Z.
const H = 4.9;                 // half the width of the wood (up, as it lies)
const PIVOT = 42;              // where the legs rock, under the coil
const OPEN = 2.6 * Math.PI / 180;
const PX = 256 / 73;           // texture pixels per mm along the pin

// Rows of the atlas, in pixels: [top, height]
const ROW = { top: [0, 56], bottom: [56, 56], outerA: [112, 36], outerB: [148, 36], inner: [184, 36] };
const COIL = [1, 221, 34, 34], WIRE = [40, 222, 64, 32], END = [110, 222, 46, 32], SPLIT = [162, 222, 92, 32];

// closed-leg outlines [u, z]; the tag names the side face that starts at that point
const NOSE = [
  [PIVOT, 0, "inner"], [54.5, 0, "inner"], [56.8, 2.3, "inner"], [61.2, 2.3, "inner"], [63.5, 0, "inner"],
  [73, 0, "end"], [73, 2.4, "outer"], [56, 5.8, "outer"],
];
const LEG_A = [[0, 3.6, "inner"], ...NOSE, [4, 7.0, "outer"], [0, 5.9, "end"]];
const LEG_B = [[20, 3.6 * (1 - 20 / PIVOT), "inner"], ...NOSE, [5, 6.97, "split"], [11.5, 4.4, "split"]];

function rock(u, z) {
  const c = Math.cos(OPEN), s = Math.sin(OPEN), d = u - PIVOT;
  return [PIVOT + d * c - z * s, d * s + z * c];
}
// outer face of leg A after opening, z at a given u
function outerZ(u) {
  const a = rock(4, 7.0), b = rock(56, 5.8);
  return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]);
}

const X = (u) => u - 36.5;
const flatUV = (row, u, z) => [u * PX, ROW[row][0] + ROW[row][1] / 2 + z * PX * (row === "bottom" ? -1 : 1)];
const sideUV = (row, u, y) => [u * PX, ROW[row][0] + ROW[row][1] / 2 - y * PX];
const inRect = (r, a, b) => [r[0] + a * r[2], r[1] + b * r[3]];

function builder() {
  const pos = [], uv = [], nor = [];
  // push a triangle, wound so its normal agrees with `out`
  function tri(p, t, out, n) {
    const a = new THREE.Vector3(...p[0]), b = new THREE.Vector3(...p[1]), c = new THREE.Vector3(...p[2]);
    const f = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    let order = [0, 1, 2];
    if (f.dot(new THREE.Vector3(...out)) < 0) { order = [0, 2, 1]; f.negate(); }
    for (const i of order) {
      pos.push(p[i][0] * 0.001, p[i][1] * 0.001, p[i][2] * 0.001);
      uv.push(t[i][0] / 256, 1 - t[i][1] / 256);
      const v = n ? new THREE.Vector3(...n[i]).normalize() : f;
      nor.push(v.x, v.y, v.z);
    }
  }
  function geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, geo };
}

function leg(b, outline, sign) {
  const pts = outline.map(([u, z, tag]) => { const [ru, rz] = rock(u, z); return { u: ru, z: rz * sign, tag }; });
  const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p.u, p.z)), []);
  for (const f of faces) {
    for (const [y, row, out] of [[H, "top", [0, 1, 0]], [-H, "bottom", [0, -1, 0]]]) {
      b.tri(f.map((i) => [X(pts[i].u), y, pts[i].z]), f.map((i) => flatUV(row, pts[i].u, pts[i].z)), out);
    }
  }
  let area = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p.u * q.z - q.u * p.z; });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length];
    const w = Math.sign(area);
    const out = [(q.z - p.z) * w, 0, -(q.u - p.u) * w];
    const corner = [[p, H], [q, H], [q, -H], [p, -H]];
    const xyz = corner.map(([c, y]) => [X(c.u), y, c.z]);
    let t;
    if (p.tag === "end" || p.tag === "split") {
      const r = p.tag === "end" ? END : SPLIT;
      // the split face is one run of fibres over both of its quads
      const s = (c) => p.tag === "end" ? (c === p ? 0 : 1) : Math.min(1, Math.max(0, (c.u - 4) / 17));
      t = corner.map(([c, y]) => inRect(r, s(c), 0.5 - y / (2 * H)));
    } else {
      const row = p.tag === "inner" ? "inner" : sign > 0 ? "outerA" : "outerB";
      t = corner.map(([c, y]) => sideUV(row, c.u, y));
    }
    b.tri([xyz[0], xyz[1], xyz[2]], [t[0], t[1], t[2]], out);
    b.tri([xyz[0], xyz[2], xyz[3]], [t[0], t[2], t[3]], out);
  });
}

// the coil's end, seen on each side: a low eight-sided boss
function coil(b, side) {
  const R = 3.5, c = [X(PIVOT), side * (H + 0.65), 0];
  const rim = (i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; return [c[0] + R * Math.cos(a), side * H, R * Math.sin(a)]; };
  const uvOf = (p) => inRect(COIL, 0.5 + (p[0] - c[0]) / (2 * R), 0.5 + side * p[2] / (2 * R));
  const nOf = (p) => [(p[0] - c[0]) * 0.11, side, p[2] * 0.11];
  for (let i = 0; i < 8; i++) {
    const p = [c, rim(i), rim(i + 1)];
    b.tri(p, p.map(uvOf), [0, side, 0], p.map(nOf));
  }
}

// one spring arm: off the coil, across the side of its leg, over the edge into the groove.
// The section is a two-faced ridge, so nothing is buried against the wood.
function arm(b, side) {
  const W = 0.9, T = 0.85, u1 = 51.5, z1 = outerZ(u1);
  const P0 = [X(PIVOT - 0.4), side * H, side * 2.7];
  const P1 = [X(u1), side * H, side * z1];
  const P2 = [X(u1 + 0.3), side * -0.6, side * outerZ(u1 + 0.3)];
  const d = [P1[0] - P0[0], P1[2] - P0[2]], len = Math.hypot(...d);
  const ax = [-d[1] / len * W, d[0] / len * W];
  const rings = [
    { base: [[P0[0] + ax[0], P0[1], P0[2] + ax[1]], [P0[0] - ax[0], P0[1], P0[2] - ax[1]]],
      crest: [P0[0], P0[1] + side * T, P0[2]], n: [0, side, 0], v: 0 },
    { base: [[P1[0] - W, P1[1], P1[2]], [P1[0] + W, P1[1], P1[2]]],
      crest: [P1[0], P1[1] + side * T * 0.75, P1[2] + side * T * 0.75], n: [0, side, side], v: 0.75 },
    { base: [[P2[0] - W, P2[1], P2[2]], [P2[0] + W, P2[1], P2[2]]],
      crest: [P2[0], P2[1], P2[2] + side * T], n: [0, 0, side], v: 1 },
  ];
  // keep the two base edges on the same hand all along the wire
  if ((rings[0].base[0][0] - rings[0].base[1][0]) > 0) rings[0].base.reverse();
  for (let s = 0; s < 2; s++) {
    const r = rings[s], q = rings[s + 1];
    for (let k = 0; k < 2; k++) {
      const hand = k ? 1 : -1;
      const p = [r.base[k], q.base[k], q.crest, r.crest];
      const t = [inRect(WIRE, r.v, k ? 1 : 0), inRect(WIRE, q.v, k ? 1 : 0), inRect(WIRE, q.v, 0.5), inRect(WIRE, r.v, 0.5)];
      const lean = (ring) => [ring.n[0] + hand, ring.n[1], ring.n[2]];
      const n = [lean(r), lean(q), q.n, r.n];
      const out = [r.n[0] + q.n[0] + hand * 1.2, r.n[1] + q.n[1], r.n[2] + q.n[2]];
      b.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, [n[0], n[1], n[2]]);
      b.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, [n[0], n[2], n[3]]);
    }
  }
  const h = rings[0];
  b.tri([h.base[0], h.base[1], h.crest], [inRect(WIRE, 0, 0), inRect(WIRE, 0, 1), inRect(WIRE, 0.1, 0.5)], [-d[0], 0, -d[1]]);
  const e = rings[2];
  b.tri([e.base[0], e.base[1], e.crest], [inRect(WIRE, 1, 0), inRect(WIRE, 1, 1), inRect(WIRE, 0.9, 0.5)], [0, -side, 0]);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };

  // silver-grey wood: soft unevenness, then fine grain along the pin
  g.fillStyle = "rgb(134,131,123)";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 170; i++) {
    dab(rnd() * 256, rnd() * 220, 6 + rnd() * 14, rnd() < 0.5 ? "152,150,143" : "110,105,96", 0.14);
  }
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = rnd() < 0.5 ? "rgba(178,176,168,0.2)" : "rgba(82,77,68,0.2)";
    g.fillRect(rnd() * 270 - 14, Math.floor(rnd() * 222), 5 + rnd() * 20, 1);
  }

  // rust soaking out of the spring: a ragged patch that creeps further along the grain
  const soak = (cx, cy, rx, ry, n) => {
    for (let i = 0; i < n / 4; i++) {
      const k = rnd() * 2 - 1;
      dab(cx + k * rx * 0.6, cy + (rnd() - 0.5) * ry * 0.9, 5 + rnd() * 5 * (1 - Math.abs(k)), "106,71,45", 0.2);
    }
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.7);
      const x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry;
      dab(x, y, 2 + rnd() * 5 * (1.15 - d * 0.6), rnd() < 0.6 ? "96,62,37" : "118,79,45", 0.18 + 0.22 * (1 - d));
    }
    // fingers of stain wicking down the grain
    for (let i = 0; i < n / 7; i++) {
      const dir = rnd() < 0.5 ? -1 : 1;
      const y = cy + (rnd() - 0.5) * ry * 1.7;
      let x = cx + dir * rx * (0.45 + rnd() * 0.3);
      const L = rx * (0.2 + rnd() * 0.8);
      for (let k = 0; k < L; k += 2) dab(x + dir * k, y + (rnd() - 0.5), 2.4 * (1 - k / L) + 0.8, "100,67,42", 0.3 * (1 - k / L) + 0.08);
    }
    for (let i = 0; i < n / 3; i++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.55;
      dab(cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, 1.5 + rnd() * 3, "68,43,29", 0.34);
    }
  };
  const su = PIVOT * PX;
  for (const [row, flip] of [["top", 1], ["bottom", -1]]) {
    const [y0, h] = ROW[row], mid = y0 + h / 2;
    clip(0, y0, 256, h, () => {
      soak(su, mid, 54, 27, 300);
      // under the wire, out to the groove it hooks into
      const side = row === "top" ? 1 : -1;
      for (let k = 0; k <= 1; k += 0.04) {
        const u = PIVOT + (51.5 - PIVOT) * k, z = side * (2.7 + (outerZ(51.5) - 2.7) * k);
        for (let j = 0; j < 2; j++) dab(u * PX + (rnd() - 0.5) * 7, mid + z * PX * flip + (rnd() - 0.5) * 5, 2.5 + rnd() * 3.5, "80,50,31", 0.36);
      }
    });
  }
  // the outer faces, from the groove downwards; the inner faces, by the coil
  for (const row of ["outerA", "outerB"]) {
    const [y0, h] = ROW[row];
    clip(0, y0, 256, h, () => {
      soak(51.6 * PX, y0 + h / 2 + (row === "outerA" ? -3 : 3), 32, 20, 150);
      // the groove: a dark floor with a soft light lip
      g.fillStyle = "rgba(52,34,24,0.6)"; g.fillRect(51.7 * PX - 4, y0, 8, h);
      g.fillStyle = "rgba(205,196,180,0.35)"; g.fillRect(51.7 * PX + 4, y0, 2, h);
      g.fillStyle = "rgba(45,30,22,0.35)"; g.fillRect(51.7 * PX - 6, y0, 2, h);
    });
  }
  clip(0, ROW.inner[0], 256, ROW.inner[1], () => {
    soak(su, ROW.inner[0] + 18, 40, 20, 140);
    for (let i = 0; i < 40; i++) dab(su + (rnd() - 0.5) * 22, ROW.inner[0] + rnd() * 36, 3 + rnd() * 5, "66,42,30", 0.3);
  });

  // end grain: a few soft rings
  clip(...END, () => {
    g.fillStyle = "rgb(124,118,108)"; g.fillRect(...END);
    g.lineWidth = 1.5;
    for (let r = 8; r < 56; r += 5 + rnd() * 3) {
      g.strokeStyle = "rgba(74,66,56,0.4)";
      g.beginPath(); g.arc(END[0] + 6, END[1] + END[3] + 8, r, 0, Math.PI * 2); g.stroke();
    }
  });
  // the split: torn fibres, a little paler and browner than the weathered skin
  clip(...SPLIT, () => {
    g.fillStyle = "rgb(136,124,106)"; g.fillRect(...SPLIT);
    for (let i = 0; i < 150; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(170,158,137,0.4)" : "rgba(78,63,47,0.45)";
      g.fillRect(SPLIT[0] - 10 + rnd() * SPLIT[2], SPLIT[1] + Math.floor(rnd() * SPLIT[3]), 8 + rnd() * 30, 1 + (rnd() < 0.25));
    }
    for (let i = 0; i < 26; i++) dab(SPLIT[0] + rnd() * SPLIT[2], SPLIT[1] + rnd() * SPLIT[3], 4 + rnd() * 7, "124,112,96", 0.22);
  });

  // coil end: turns of rusty wire round a dark eye
  const cx = COIL[0] + COIL[2] / 2, cy = COIL[1] + COIL[3] / 2;
  clip(COIL[0] - 1, COIL[1] - 1, COIL[2] + 2, COIL[3] + 2, () => {
    g.fillStyle = "rgb(58,40,31)"; g.fillRect(COIL[0] - 1, COIL[1] - 1, COIL[2] + 2, COIL[3] + 2);
    g.strokeStyle = "rgb(112,84,65)"; g.lineWidth = 7;
    g.beginPath(); g.arc(cx, cy, 11, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "rgba(176,156,138,0.75)"; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, 11.5, Math.PI * 0.75, Math.PI * 1.85); g.stroke();
    for (let i = 0; i < 60; i++) {
      const a = rnd() * Math.PI * 2, r = 8 + rnd() * 7;
      dab(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1.5 + rnd() * 2.5, rnd() < 0.7 ? "96,60,40" : "68,45,33", 0.4);
    }
    g.strokeStyle = "rgba(38,25,18,0.75)"; g.lineWidth = 1.8;
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2.4; a += 0.2) g.lineTo(cx + Math.cos(a) * (7.5 + a * 0.75), cy + Math.sin(a) * (7.5 + a * 0.75));
    g.stroke();
    dab(cx, cy, 7.5, "24,17,13", 1);
  });
  // wire: dull rusted steel, lighter along the ridge
  clip(WIRE[0] - 2, WIRE[1] - 2, WIRE[2] + 4, WIRE[3] + 4, () => {
    g.fillStyle = "rgb(90,68,54)"; g.fillRect(WIRE[0] - 2, WIRE[1] - 2, WIRE[2] + 4, WIRE[3] + 4);
    const gr = g.createLinearGradient(0, WIRE[1], 0, WIRE[1] + WIRE[3]);
    gr.addColorStop(0, "rgba(40,26,19,0.65)"); gr.addColorStop(0.5, "rgba(164,146,130,0.5)"); gr.addColorStop(1, "rgba(40,26,19,0.65)");
    g.fillStyle = gr; g.fillRect(...WIRE);
    for (let i = 0; i < 70; i++) dab(WIRE[0] + rnd() * WIRE[2], WIRE[1] + rnd() * WIRE[3], 2 + rnd() * 4, rnd() < 0.65 ? "104,66,42" : "70,50,40", 0.35);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.45 });

  const front = builder(), back = builder(), spring = builder();
  leg(front, LEG_A, 1);
  leg(back, LEG_B, -1);
  for (const side of [1, -1]) { coil(spring, side); arm(spring, side); }

  const pin = new THREE.Group();
  for (const [name, b, m] of [["leg_front", front, wood], ["leg_back", back, wood], ["spring", spring, steel]]) {
    const mesh = new THREE.Mesh(b.geo(), m);
    mesh.name = name;
    pin.add(mesh);
  }

  // It rests on the spring underneath and on its tail: tip it until both touch.
  const low = (angle, from, to) => {
    let y = Infinity;
    const c = Math.cos(angle), s = Math.sin(angle);
    for (const mesh of pin.children) {
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        if (x >= from && x < to) y = Math.min(y, x * s + p.getY(i) * c);
      }
    }
    return y;
  };
  let lo = -0.1, hi = 0.1;
  for (let i = 0; i < 40; i++) {
    const a = (lo + hi) / 2;
    if (low(a, -1, -0.015) > low(a, -0.015, 1)) lo = a; else hi = a;
  }
  for (const mesh of pin.children) mesh.geometry.rotateZ(lo);
  const floor = low(0, -1, 1);
  for (const mesh of pin.children) mesh.geometry.translate(0, -floor, 0);

  const group = new THREE.Group();
  group.name = "clothespin";
  group.add(pin);
  return group;
}
