import * as THREE from "three";

// A car suspension coil spring, lying on its side along X, one end turn snapped short.
const BAR = 0.0075;            // corner radius of the square section: 13.5 mm wide on average
const SIDES = 4;
const COIL = 0.065 - BAR;      // centre-line radius: 130 mm across
const JOINTS = 12;             // joints a turn
const NOMINAL = 6.4;           // turns as it left the factory
const TURNS = 6;               // turns left after the snap
const SEGS = Math.round(TURNS * JOINTS);
const CLOSED = 0.0152;         // pitch of the flat end turns: the bars just touch
const PHASE = Math.PI / 6;     // turns the tips to the front, a joint still on the ground
const LENGTH = 0.330;

const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// distance along the axis at every joint, open turns even, end turns closed up
function axial() {
  const n = Math.round(NOMINAL * JOINTS), sub = 20;
  const run = (open) => {
    const xs = [0]; let x = 0;
    for (let i = 0; i < n * sub; i++) {
      const s = (i + 0.5) / (JOINTS * sub);
      x += (CLOSED + (open - CLOSED) * ease(0.85, 1.3, Math.min(s, NOMINAL - s))) / (JOINTS * sub);
      if ((i + 1) % sub === 0) xs.push(x);
    }
    return xs;
  };
  const a = run(0.05)[n], b = run(0.07)[n];
  const open = 0.05 + (LENGTH - BAR * 2 - a) / (b - a) * 0.02;
  return run(open);
}

// small value noise in space, so wear is continuous across the bar
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = ease(0, 1, x - i), v = ease(0, 1, y - j), w = ease(0, 1, z - k);
  const l = (a, b, t) => a + (b - a) * t;
  const face = (kk) => l(l(hash(i, j, kk), hash(i + 1, j, kk), u), l(hash(i, j + 1, kk), hash(i + 1, j + 1, kk), u), v);
  return l(face(k), face(k + 1), w);
}
function fbm(p, freq, oct = 4, seed = 0) {
  let sum = 0, amp = 1, norm = 0;
  for (let o = 0; o < oct; o++) {
    // the grid is turned a little each octave so no patch comes out square
    const x = 0.80 * p.x + 0.36 * p.y - 0.48 * p.z, y = -0.60 * p.x + 0.48 * p.y - 0.64 * p.z, z = 0.80 * p.y + 0.60 * p.z;
    p = { x, y, z };
    sum += amp * noise(x * freq + seed + o * 17.3, y * freq + seed * 1.7, z * freq - seed);
    norm += amp; amp *= 0.55; freq *= 2.1;
  }
  return sum / norm;
}

export default function make() {
  const xs = axial();
  const mid = (xs[0] + xs[SEGS]) / 2;
  const axisX = (seg) => {
    const i = Math.min(SEGS - 1, Math.max(0, Math.floor(seg)));
    return xs[i] + (xs[i + 1] - xs[i]) * (seg - i) - mid;
  };

  // joints of the bar
  const rings = [];
  for (let i = 0; i <= SEGS; i++) {
    const th = (i / JOINTS) * Math.PI * 2 + PHASE;
    const c = new THREE.Vector3(axisX(i), COIL * Math.cos(th), COIL * Math.sin(th));
    const slope = (xs[Math.min(i + 1, xs.length - 1)] - xs[Math.max(i - 1, 0)]) / (i === 0 ? 1 : 2) / (Math.PI * 2 / JOINTS);
    const t = new THREE.Vector3(slope, -COIL * Math.sin(th), COIL * Math.cos(th)).normalize();
    const n = new THREE.Vector3(0, Math.cos(th), Math.sin(th));
    const b = new THREE.Vector3().crossVectors(t, n).normalize();
    rings.push({ c, t, n, b, th });
  }
  const dirAt = (r, a) => {
    const ph = a * Math.PI * 2 / SIDES;
    return r.n.clone().multiplyScalar(Math.cos(ph)).addScaledVector(r.b, Math.sin(ph));
  };
  const corner = (i, a) => rings[i].c.clone().addScaledVector(dirAt(rings[i], a), BAR);

  // the two ends: a sawn, ground tip and a clean slanted snap
  const endRing = (i, slant) => [0, 1, 2, 3].map((a) => {
    const d = dirAt(rings[i], a);
    const lean = d.dot(slant.dir) * BAR * slant.amount;
    return corner(i, a).addScaledVector(rings[i].t, lean);
  });
  const tipA = endRing(0, { dir: rings[0].n, amount: 0.15 });
  const snapDir = rings[SEGS].n.clone();
  const tipB = endRing(SEGS, { dir: snapDir, amount: -1.7 });

  const pos = [], nor = [], uv = [];
  const SIZE = 1024, ROW = 148, PAD = 8, PER = 12, SEGW = (SIZE - PAD * 2) / PER, BARH = ROW - PAD * 2;
  const uvOf = (x, y) => [x / SIZE, 1 - y / SIZE];
  const tri = (p, n, t) => {
    const face = new THREE.Vector3().subVectors(p[1], p[0]).cross(new THREE.Vector3().subVectors(p[2], p[0]));
    const order = face.dot(n[0].clone().add(n[1]).add(n[2])) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const k of order) { pos.push(...p[k].toArray()); nor.push(...n[k].toArray()); uv.push(...t[k]); }
  };
  for (let i = 0; i < SEGS; i++) {
    const row = Math.floor(i / PER), x0 = PAD + (i % PER) * SEGW, x1 = x0 + SEGW;
    for (let a = 0; a < SIDES; a++) {
      const y0 = row * ROW + PAD + (a / SIDES) * BARH, y1 = row * ROW + PAD + ((a + 1) / SIDES) * BARH;
      const at = (j, k) => (j === 0 ? tipA[k % SIDES] : j === SEGS ? tipB[k % SIDES] : corner(j, k));
      const P = [at(i, a), at(i + 1, a), at(i + 1, a + 1), at(i, a + 1)];
      const N = [dirAt(rings[i], a), dirAt(rings[i + 1], a), dirAt(rings[i + 1], a + 1), dirAt(rings[i], a + 1)];
      const T = [uvOf(x0, y0), uvOf(x1, y0), uvOf(x1, y1), uvOf(x0, y1)];
      for (const q of [[0, 1, 2], [0, 2, 3]]) tri(q.map((k) => P[k]), q.map((k) => N[k]), q.map((k) => T[k]));
    }
  }
  const CAPY = 6 * ROW, CAP = SIZE - CAPY;
  // each end face is laid out flat in its tile at its true shape
  const cap = (verts, out, ox) => {
    const n = new THREE.Vector3().subVectors(verts[2], verts[0]).cross(new THREE.Vector3().subVectors(verts[3], verts[1])).normalize();
    if (n.dot(out) < 0) n.negate();
    const mid = verts.reduce((m, v) => m.add(v), new THREE.Vector3()).divideScalar(4);
    const e1 = verts[0].clone().sub(mid).normalize(), e2 = new THREE.Vector3().crossVectors(n, e1);
    const flat = verts.map((v) => [v.clone().sub(mid).dot(e1), v.clone().sub(mid).dot(e2)]);
    const k = (CAP / 2 - 8) / Math.max(...flat.flat().map(Math.abs));
    const t = flat.map(([x, y]) => uvOf(ox + CAP / 2 + x * k, CAPY + CAP / 2 + y * k));
    for (const q of [[0, 1, 2], [0, 2, 3]]) tri(q.map((i) => verts[i]), [n, n, n], q.map((i) => t[i]));
  };
  cap(tipA, rings[0].t.clone().negate(), CAP);
  cap(tipB, rings[SEGS].t, 0);

  // rest it on the ground
  let low = Infinity;
  for (let i = 1; i < pos.length; i += 3) low = Math.min(low, pos[i]);
  for (let i = 1; i < pos.length; i += 3) pos[i] -= low;

  // ---- paint ----
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const put = (x, y, c) => {
    const o = (y * SIZE + x) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };

  const rustColour = (p, fine) => {
    let c = mix([64, 43, 31], [96, 64, 43], ease(0.35, 0.65, fbm(p, 70, 3, 5)));
    c = mix(c, [118, 82, 54], ease(0.56, 0.72, fbm(p, 150, 3, 11)) * 0.8);
    c = mix(c, [92, 79, 68], ease(0.55, 0.72, fbm(p, 55, 3, 23)) * 0.8);
    const k = 1 + (fine - 0.5) * 0.3 + (noise(p.x * 420, p.y * 420, p.z * 420) - 0.5) * 0.22;
    return c.map((v) => v * k);
  };

  for (let y = 0; y < CAPY; y++) {
    const row = Math.floor(y / ROW);
    const a = ((y + 0.5 - row * ROW - PAD) / BARH) * SIDES;
    for (let x = 0; x < SIZE; x++) {
      const seg = Math.min(SEGS, Math.max(0, row * PER + (x + 0.5 - PAD) / SEGW));
      const i = Math.min(SEGS - 1, Math.floor(seg)), f = seg - i;
      // the point on the flat face, and the smooth direction it faces
      const k = Math.floor(a), h = a - k;
      const P = corner(i, k).lerp(corner(i, k + 1), h).lerp(corner(i + 1, k).lerp(corner(i + 1, k + 1), h), f);
      const th = (seg / JOINTS) * Math.PI * 2 + PHASE;
      const out = Math.cos(a * Math.PI * 2 / SIDES);        // 1 outside of the coil, -1 inside
      const down = -Math.cos(th);                        // 1 where the turn lies on the ground
      const lay = ease(0.2, 0.9, down) * ease(-0.55, 0.45, out);
      const fromA = seg / JOINTS, fromB = (SEGS - seg) / JOINTS;
      const ends = Math.max(1 - ease(0.2, 1.15, fromA), 1 - ease(0.15, 1.0, fromB)) * 0.94 * (0.72 + 0.28 * ease(-0.8, 0.3, out));
      const place = Math.max(lay, ends);

      const fine = hash(x >> 1, y >> 1, 3), finer = hash(x, y, 9);
      const slow = fbm(P, 22, 3, 2);
      // faded black paint: fine grain, slow unevenness, a little pale dust on what faces the sky
      let c = mix([33, 35, 38], [49, 48, 47], ease(0.3, 0.72, slow));
      const up = Math.max(0, Math.cos(th) * out);
      c = mix(c, [78, 73, 65], up * ease(0.35, 0.75, fbm(P, 38, 3, 41)) * 0.4);
      const grain = 1 + (fine - 0.5) * 0.14 + (finer - 0.5) * 0.08;
      c = c.map((v) => v * grain);

      const height = P.y + COIL + BAR;
      const wander = (fbm(P, 34, 4, 57) - 0.5) * 0.06;
      const climb = 1 - ease(0.006, 0.066, height + wander);
      const creep = (1 - ease(0.5, 1.6, Math.min(fromA, fromB) + wander * 9)) * 0.6;
      const stain = Math.max(climb, creep) * (0.6 + 0.4 * ease(-0.8, 0.4, out)) * (0.55 + 0.9 * fbm(P, 110, 4, 63));
      const dull = mix([66, 49, 38], [84, 63, 47], fbm(P, 80, 3, 71)).map((v) => v * grain);
      c = mix(c, dull, Math.min(0.75, stain * 0.9));

      if (place > 0.02) {
        const n = fbm(P, 62, 5, 7);
        const d = place * 0.82 + (n - 0.5) * 1.9 - 0.42;
        const on = ease(0.02, 0.16, place);
        // brown bloom under the paint around each chip
        c = mix(c, [68, 48, 36], ease(-0.2, 0.0, d) * on * 0.6 * (0.6 + 0.8 * (fine - 0.5)));
        const rust = ease(-0.018, 0.022, d) * on;
        if (rust > 0) {
          let r = rustColour(P, fine);
          // bare steel rubbed grey where the coil grinds on the ground
          const rub = ease(0.82, 1, down) * ease(0.55, 1, out) * ease(0.48, 0.7, fbm(P, 130, 5, 31));
          r = mix(r, [120, 112, 102], rub * 0.75 * (0.7 + 0.6 * finer));
          c = mix(c, r, rust);
        }
      }
      put(x, y, c);
    }
  }
  // cap tiles: the snap (grainy grey steel, rust creeping in) and the old tip (rusted over)
  for (let y = CAPY; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const fine = hash(x >> 1, y >> 1, 13), finer = hash(x, y, 19);
      const P = new THREE.Vector3((x % CAP) * 0.00012, (y - CAPY) * 0.00012, x < CAP ? 0.3 : 0.7);
      let c;
      if (x < CAP) {
        c = mix([92, 90, 87], [128, 124, 118], ease(0.3, 0.7, fbm(P, 260, 3, 3)));
        const k = 1 + (fine - 0.5) * 0.28 + (finer - 0.5) * 0.14;
        c = c.map((v) => v * k);
        const bloom = ease(0.5, 0.72, fbm(P, 210, 4, 8));
        c = mix(c, rustColour(P, fine), bloom * 0.45);
      } else c = rustColour(P, finer);
      put(x, y, c);
    }
  }
  g.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const spring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.2 }));
  spring.name = "spring";
  const group = new THREE.Group();
  group.name = "spring";
  group.add(spring);
  return group;
}
