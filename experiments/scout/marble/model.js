import * as THREE from "three";

// One large glass marble, 25 mm, from a set of old toys. Units here are mm until the end.
const R = 12.5;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const dirAt = (az, el) => V(
  Math.sin(az * Math.PI / 180) * Math.cos(el * Math.PI / 180),
  Math.sin(el * Math.PI / 180),
  Math.cos(az * Math.PI / 180) * Math.cos(el * Math.PI / 180));

function frame(c) {
  const e1 = V(0, 1, 0).cross(c).normalize(); // to the right, seen from outside
  return { c, e1, e2: c.clone().cross(e1).normalize() }; // e2 is up
}
// a direction as mm in the tangent plane of a frame
function local(f, d) {
  const k = d.dot(f.c);
  if (k < 0.35) return null;
  return [d.dot(f.e1) / k * R, d.dot(f.e2) / k * R];
}
const fromLocal = (f, x, y) =>
  f.c.clone().multiplyScalar(R).addScaledVector(f.e1, x).addScaledVector(f.e2, y).normalize();

// The chip: a shell-shaped flake, struck at the upper right, fanning out down and left.
const CHIP = frame(dirAt(43, 9));
const RIM = [[4.1, 3.5], [1.9, 3.7], [-0.4, 3.4], [-2.5, 2.4], [-3.9, 0.8], [-4.3, -1.2],
  [-3.5, -2.9], [-1.8, -3.9], [0.4, -4.0], [2.3, -3.0], [3.5, -1.2], [4.0, 1.1]];
// inner points: x, y, depth below the ball's surface
const INNER = [[1.7, 1.4, 2.8], [-1.3, 0.7, 2.3], [-1.1, -1.9, 1.9], [1.3, -1.2, 2.3]];
// signed distance to the rim polygon, positive inside
function inRim(x, y) {
  let best = 1e9, inside = false;
  for (let i = 0, j = RIM.length - 1; i < RIM.length; j = i++) {
    const [ax, ay] = RIM[i], [bx, by] = RIM[j];
    const ex = bx - ax, ey = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
    best = Math.min(best, Math.hypot(x - ax - ex * t, y - ay - ey * t));
    if ((ay > y) !== (by > y) && x < ax + ex * (y - ay) / ey) inside = !inside;
  }
  return inside ? best : -best;
}

// ---------- shape ----------
function shape() {
  const pts = []; // { d: direction, r: radius, chip }
  const push = (d, r = R, chip = false) => pts.push({ d, r, chip });
  const counts = [6, 11, 15, 18, 18, 18, 15, 11, 6];
  push(V(0, -1, 0));
  counts.forEach((n, i) => {
    const el = -90 + 18 * (i + 1);
    for (let k = 0; k < n; k++) {
      const d = dirAt(90 + 360 * (k + (i % 2 && n !== 18 ? 0.5 : 0)) / n, el);
      const p = local(CHIP, d);
      if (p && inRim(p[0], p[1]) > -1.7) continue; // cleared for the chip
      push(d);
    }
  });
  push(V(0, 1, 0));
  for (const [x, y] of RIM) push(fromLocal(CHIP, x, y), R, true);
  for (const [x, y, depth] of INNER) push(fromLocal(CHIP, x, y), R - depth, true);

  // Delaunay on the sphere is the convex hull of the directions
  const q = pts.map((p, i) => p.d.clone().add(V(Math.sin(i * 12.9), Math.sin(i * 78.2), Math.sin(i * 37.7)).multiplyScalar(2e-5)));
  const tris = [], n = q.length, e1 = V(), e2 = V(), nn = V();
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    nn.crossVectors(e1.subVectors(q[b], q[a]), e2.subVectors(q[c], q[a]));
    const off = nn.dot(q[a]);
    let pos = false, neg = false;
    for (let k = 0; k < n; k++) {
      if (k === a || k === b || k === c) continue;
      const s = nn.dot(q[k]) - off;
      if (s > 0) pos = true; else neg = true;
      if (pos && neg) break;
    }
    if (pos && neg) continue;
    const outward = neg; // everything else behind the face
    tris.push(outward ? [a, b, c] : [a, c, b]);
  }
  return { pts, tris };
}

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t;
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v),
    L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, to, t) => { for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * t; };

function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

// ---------- paint: one function of the direction, so no seam can show ----------
function painter() {
  const axis = V(-0.55, 0.8, 0.24).normalize();
  const u1 = V(0, 0, 1).addScaledVector(axis, -axis.z).normalize(); // toward the front
  const u2 = axis.clone().cross(u1);

  const SCUFF = frame(dirAt(50, 45));
  const rnd = rng(7);
  const strokes = [];
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 4.6;
    const x = Math.cos(a) * r * 1.15, y = Math.sin(a) * r * 0.85;
    const t = 0.5 + (rnd() - 0.5) * (i % 4 ? 1.1 : 3.1), len = 0.5 + rnd() * 1.3;
    strokes.push([x, y, Math.cos(t) * len, Math.sin(t) * len, 0.2 + rnd() * 0.35]);
  }
  const seg = (px, py, ax, ay, ex, ey) => {
    const t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey)));
    return [Math.hypot(px - ax - ex * t, py - ay - ey * t), t];
  };
  // hairline: from the chip's lower left edge, thinning to nothing
  const CRACK = [[0.4, -3.9], [0.75, -5.2], [1.45, -6.35], [2.0, -7.7], [2.85, -8.9], [3.3, -10.1]];

  return d => {
    const px = d.x * R, py = d.y * R, pz = d.z * R;
    const n = (f, o = 0) => noise(px * f + o, py * f + o * 2, pz * f + o * 3);

    // body: dull greenish glass, a slow unevenness, slight depth clouds
    const c = [76, 96, 80];
    const slow = n(0.17) * 0.65 + n(0.4, 11) * 0.35;
    mix(c, [52, 70, 58], smooth(0.5, 0.82, slow) * 0.8);
    mix(c, [96, 114, 94], smooth(0.5, 0.2, slow) * 0.75);

    // the twisted ribbon inside, pole to pole (seen on two opposite sides)
    const lat = Math.asin(Math.max(-1, Math.min(1, d.dot(axis))));
    const lon = Math.atan2(d.dot(u2), d.dot(u1));
    const warp = (n(0.22, 5) - 0.5) * 0.45 + (n(0.55, 9) - 0.5) * 0.16;
    for (let side = 0; side < 2; side++) {
      let a = lon - (-0.12 + side * Math.PI + lat * 1.5) + warp;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      const along = smooth(1.45, 0.75, Math.abs(lat)); // pinches out at the poles
      if (along <= 0) continue;
      const half = (side ? 0.5 : 0.62) * (0.35 + 0.65 * along) * (0.85 + 0.3 * n(0.2, 20 + side));
      const u = a * Math.cos(lat) / (half * Math.max(0.2, Math.cos(lat)));
      const sh = Math.max(0, 1 - Math.abs(u - 0.45) / 1.25); // shadow it throws into the glass
      mix(c, [38, 50, 40], sh * along * 0.4);
      const body = smooth(1.08, 0.7, Math.abs(u)) * smooth(0, 0.35, along);
      if (body <= 0) continue;
      const amber = [128, 102, 66];
      mix(amber, [106, 80, 48], smooth(0.1, 0.9, u + (n(0.5, 31) - 0.5)));
      mix(amber, [150, 126, 82], smooth(0.62, 0.85, n(0.7, 41)) * 0.6);
      // the white: one broad strand and one thin one, both swelling and thinning
      const w1 = 0.18 + 0.22 * n(0.24, 51 + side);
      mix(amber, [154, 151, 132], smooth(w1 + 0.13, w1 - 0.08, Math.abs(u + 0.22 + (n(0.3, 61) - 0.5) * 0.35)));
      const w2 = 0.02 + 0.14 * n(0.3, 71 + side);
      mix(amber, [142, 140, 122], smooth(w2 + 0.1, w2 - 0.04, Math.abs(u - 0.57)) * 0.8);
      mix(c, amber, body * (side ? 0.8 : 0.96));
    }

    // fine grain
    const g = 1 + (n(3.6, 3) - 0.5) * 0.085 + (n(1.7, 8) - 0.5) * 0.035;
    for (let i = 0; i < 3; i++) c[i] *= g;

    // cloudy scuffed patch
    const s = local(SCUFF, d);
    if (s) {
      const edge = Math.hypot(s[0] / 1.2, s[1] / 0.9) + (n(0.5, 80) - 0.5) * 3.2 + (n(1.4, 81) - 0.5) * 1.3;
      const cloud = smooth(5.6, 1.4, edge);
      mix(c, [112, 122, 110], cloud * (0.55 + 0.3 * n(1.1, 82)));
      let line = 0;
      for (const [x, y, ex, ey, al] of strokes) {
        const [dist, t] = seg(s[0], s[1], x, y, ex, ey);
        if (dist < 0.16) line = Math.max(line, al * smooth(0.16, 0.03, dist) * Math.sin(Math.PI * (0.08 + 0.84 * t)));
      }
      mix(c, [146, 154, 140], line * 0.8 * smooth(6.2, 3, edge));
    }

    // a little dirt, round the foot and higher on one side
    const low = d.y + (n(0.3, 90) - 0.5) * 0.75 + (n(0.9, 91) - 0.5) * 0.3 - d.x * -0.12;
    const speck = 0.5 + 0.55 * n(1.9, 92) + 0.45 * n(0.7, 93);
    mix(c, [110, 96, 74], Math.min(1, smooth(0.32, -0.55, low) * speck) * 0.9);

    // the chip: a dull, smooth, shell-shaped face
    const k = local(CHIP, d);
    if (k) {
      const sd = inRim(k[0], k[1]);
      if (sd > 0) {
        const face = [96, 112, 96];
        mix(face, c, 0.25); // the ribbon shows faintly through
        const r = Math.hypot(k[0] - 4.1, k[1] - 3.5) + (n(0.6, 95) - 0.5) * 0.9;
        // shell ripples, spreading from where it was struck, uneven spacing
        for (const [at, str] of [[3.0, 1], [5.3, 0.75], [7.2, 0.5]]) {
          mix(face, [62, 78, 66], smooth(0.9, 0, Math.abs(r - at)) * str * 0.45);
          mix(face, [126, 140, 122], smooth(0.8, 0, Math.abs(r - at - 0.85)) * str * 0.4);
        }
        // the upper lip shades it, the far wall catches the light
        const up = k[1] + k[0] * 0.3;
        mix(face, [34, 44, 36], smooth(-0.6, 3.6, up) * smooth(2.8, 0.2, sd) * 0.7);
        mix(face, [112, 126, 108], smooth(-0.6, -3.4, up) * smooth(1.8, 0.3, sd) * 0.4);
        mix(face, [96, 84, 64], smooth(1.8, 0.1, sd) * smooth(0.6, -3.2, k[1]) * (0.25 + 0.9 * n(1.3, 96)));
        const fg = 1 + (n(3.6, 97) - 0.5) * 0.07;
        for (let i = 0; i < 3; i++) c[i] = face[i] * fg;
              }
      // thin broken edge, barely paler, painted across the rim so it cannot stair-step
      mix(c, [116, 130, 112], smooth(0.45, 0.05, Math.abs(sd - 0.05)) * (0.1 + 0.55 * n(0.9, 98)));
      // nearest point of the whole line first, so the joints leave no gaps
      let near = 1e9, run = 0, lit = false;
      for (let i = 1; i < CRACK.length; i++) {
        const [ax, ay] = CRACK[i - 1], [bx, by] = CRACK[i];
        const [dist, t] = seg(k[0], k[1], ax, ay, bx - ax, by - ay);
        if (dist < near) { near = dist; run = (i - 1 + t) / (CRACK.length - 1); lit = k[0] < ax + (bx - ax) * t; }
      }
      const w = 0.14 * (1 - run);
      if (lit) mix(c, [150, 162, 142], smooth(0.24, 0.03, Math.abs(near - w - 0.14)) * (1 - run) * 0.55);
      mix(c, [34, 44, 36], smooth(w + 0.11, w * 0.3, near) * (0.88 - 0.6 * run));
    }
    return c;
  };
}

// ---------- texture: six cube-face charts, each triangle rasterised in its own ----------
const W = 512, H = 512, CW = 256, CH = 170, PAD = 3;
const FACES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
function project(face, p) {
  const [ax, s] = FACES[face];
  const a = [p.x, p.y, p.z];
  return [a[(ax + 1) % 3] / (a[ax] * s), a[(ax + 2) % 3] / (a[ax] * s)];
}

function build() {
  const { pts, tris } = shape();
  const pos = pts.map(p => p.d.clone().multiplyScalar(p.r));
  const isChip = t => t.every(i => pts[i].chip);

  // normals: true sphere on the ball, smoothed over the chip alone, hard at the rim
  const chipN = pts.map(() => V());
  for (const t of tris) if (isChip(t)) {
    const [a, b, c] = t.map(i => pos[i]);
    const nn = b.clone().sub(a).cross(c.clone().sub(a));
    for (const i of t) chipN[i].add(nn);
  }

  const faceOf = tris.map(t => {
    const m = V(); for (const i of t) m.add(pts[i].d);
    const a = [m.x, m.y, m.z], k = [0, 1, 2].sort((i, j) => Math.abs(a[j]) - Math.abs(a[i]))[0];
    return k * 2 + (a[k] < 0 ? 1 : 0);
  });
  const box = FACES.map(() => [1e9, 1e9, -1e9, -1e9]);
  tris.forEach((t, j) => {
    const b = box[faceOf[j]];
    for (const i of t) {
      const [u, v] = project(faceOf[j], pos[i]);
      b[0] = Math.min(b[0], u); b[1] = Math.min(b[1], v); b[2] = Math.max(b[2], u); b[3] = Math.max(b[3], v);
    }
  });
  const toPx = (f, i) => {
    const [u, v] = project(f, pos[i]), b = box[f];
    return [(f % 2) * CW + PAD + (u - b[0]) / (b[2] - b[0]) * (CW - 2 * PAD),
      Math.floor(f / 2) * CH + PAD + (v - b[1]) / (b[3] - b[1]) * (CH - 2 * PAD)];
  };

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  g.fillStyle = "rgb(76,96,80)"; g.fillRect(0, 0, W, H);
  const img = g.getImageData(0, 0, W, H);
  const done = new Float32Array(W * H).fill(1e9); // how far outside its triangle each texel was painted
  const paint = painter();
  const P = V();
  tris.forEach((t, j) => {
    const f = faceOf[j], q = t.map(i => toPx(f, i)), [a, b, c] = q;
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const x0 = (f % 2) * CW, y0 = Math.floor(f / 2) * CH;
    const lo = k => Math.floor(Math.min(a[k], b[k], c[k])) - PAD, hi = k => Math.ceil(Math.max(a[k], b[k], c[k])) + PAD;
    const len = [[b, c], [c, a], [a, b]].map(([m, n]) => Math.hypot(m[0] - n[0], m[1] - n[1]));
    for (let y = Math.max(y0, lo(1)); y < Math.min(y0 + CH, hi(1)); y++)
      for (let x = Math.max(x0, lo(0)); x < Math.min(x0 + CW, hi(0)); x++) {
        const l0 = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / det;
        const l1 = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / det;
        const l = [l0, l1, 1 - l0 - l1];
        let out = 0;
        for (let k = 0; k < 3; k++) if (l[k] < 0) out = Math.max(out, -l[k] * Math.abs(det) / len[k]);
        const o = y * W + x;
        if (out > PAD || out >= done[o]) continue;
        done[o] = out;
        P.set(0, 0, 0);
        for (let k = 0; k < 3; k++) P.addScaledVector(pos[t[k]], l[k]);
        const col = paint(P.normalize());
        img.data.set([col[0], col[1], col[2], 255], o * 4);
      }
  });
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const position = [], normal = [], uv = [], geo = new THREE.BufferGeometry();
  let count = 0;
  for (const chip of [false, true]) {
    const start = count;
    tris.forEach((t, j) => {
      if (isChip(t) !== chip) return;
      for (const i of t) {
        position.push(pos[i].x / 1000, (pos[i].y + R) / 1000, pos[i].z / 1000);
        const nn = chip ? chipN[i].clone().normalize() : pts[i].d;
        normal.push(nn.x, nn.y, nn.z);
        const [x, y] = toPx(faceOf[j], i);
        uv.push(x / W, 1 - y / H);
        count++;
      }
    });
    geo.addGroup(start, count - start, chip ? 1 : 0);
  }
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const glass = new THREE.MeshStandardMaterial({ map, roughness: 0.2, metalness: 0 });
  const broken = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0 });
  glass.name = "glass"; broken.name = "broken glass";
  const mesh = new THREE.Mesh(geo, [glass, broken]);
  mesh.name = "marble";
  return mesh;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "marble";
  group.add(build());
  return group;
}
