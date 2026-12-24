import * as THREE from "three";

// Balloon whisk lying on its side. Built along +X (butt of the handle at 0,
// tip of the balloon at 0.29), then tipped to rest on the butt and the balloon.

const MM = 0.001;
const TEX = 512;
const HANDLE_LEN = 120;                    // mm
const HANDLE_SIDES = 10;
const HANDLE_RINGS = [[0, 9.5], [8, 15.2], [42, 15.8], [HANDLE_LEN, 11.8]]; // x, radius
const WIRE_R = 1.45;                       // mm
// one leg of a loop: x past the handle face, distance from the axis
const LEG = [[-4, 7.4], [124, 34.8], [151.5, 28.8], [167, 11.2]];
// where each of the eight loop points sits on the painted strip (mm of wire)
const STATION = [0, 131, 158, 181, 203, 226, 253, 384];
const WIRE_LEN = 384;
const STRIP_Y = 356, STRIP_H = 19;

// ---------------------------------------------------------------- paint
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed, cell) {
  const r = rng(seed), n = 64, g = [];
  for (let i = 0; i < n * n; i++) g.push(r() * 2 - 1);
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = x / cell, fy = y / cell;
    const ix = Math.floor(fx), iy = Math.floor(fy);
    const tx = s(fx - ix), ty = s(fy - iy);
    const v = (i, j) => g[(((j % n) + n) % n) * n + (((i % n) + n) % n)];
    const a = v(ix, iy) + (v(ix + 1, iy) - v(ix, iy)) * tx;
    const b = v(ix, iy + 1) + (v(ix + 1, iy + 1) - v(ix, iy + 1)) * tx;
    return a + (b - a) * ty;
  };
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const r = rng(17);
  const lerp = (a, b, t) => a + (b - a) * t;

  const dab = (x, y, rad, col, alpha) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${alpha})`);
    gr.addColorStop(0.55, `rgba(${col},${alpha * 0.7})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const clip = (x, y, w, h, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn();
    g.restore();
  };

  // base colours: wood, end faces, wire
  g.fillStyle = "#412b1d";
  g.fillRect(0, 0, TEX, STRIP_Y);
  g.fillStyle = "#767772";
  g.fillRect(0, STRIP_Y - 2, TEX, TEX - STRIP_Y + 2);

  // wood grain: fine straight streaks along the handle, uneven lengths
  for (let i = 0; i < 620; i++) {
    const y = r() * 256, x = r() * 560 - 80, len = 30 + r() * 170;
    const dark = r() < 0.6;
    const col = dark ? "34,21,13" : "122,91,66";
    const a = dark ? 0.12 + r() * 0.2 : 0.08 + r() * 0.14;
    const gr = g.createLinearGradient(x, 0, x + len, 0);
    gr.addColorStop(0, `rgba(${col},0)`);
    gr.addColorStop(0.3, `rgba(${col},${a})`);
    gr.addColorStop(0.7, `rgba(${col},${a})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x, y, len, r() < 0.75 ? 1 : 2);
  }

  // ferrule: a plain steel band at the front of the handle
  const FX = Math.round((1 - 19 / HANDLE_LEN) * TEX);
  g.fillStyle = "#6b6c66";
  g.fillRect(FX, 0, TEX - FX, 256);

  // fine grain and slow unevenness over everything
  const img = g.getImageData(0, 0, TEX, TEX);
  const slow = valueNoise(3, 46), mid = valueNoise(5, 15), fine = valueNoise(9, 1.6);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      // the handle rows blend into themselves so no seam shows round the grip
      const at = (f) => (y < 256 ? f(x, y) * (1 - y / 256) + f(x, y - 256) * (y / 256) : f(x, y));
      const k = 1 + at(slow) * 0.09 + at(mid) * 0.045 + fine(x, y) * 0.07;
      img.data[i] *= k;
      img.data[i + 1] *= k;
      img.data[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);

  // ferrule edges: a soft shadow on the wood, a light lip on the metal
  g.fillStyle = "rgba(22,13,8,0.55)";
  g.fillRect(FX - 4, 0, 4, 256);
  g.fillStyle = "rgba(172,172,162,0.5)";
  g.fillRect(FX, 0, 3, 256);
  g.fillStyle = "rgba(40,36,32,0.35)";
  g.fillRect(FX + 9, 0, 3, 256);
  g.fillStyle = "rgba(160,160,152,0.3)";
  g.fillRect(FX + 12, 0, 2, 256);

  // rust on the ferrule: one ragged band from the front edge, a little at the seam
  const edge = valueNoise(21, 21), edge2 = valueNoise(22, 6);
  const rustCols = ["96,63,40", "80,53,36", "112,76,47", "67,46,34"];
  const pick = (a) => a[(r() * a.length) | 0];
  const wrapDab = (x, y, ...rest) => {
    for (const o of [-256, 0, 256]) dab(x, y + o, ...rest);
  };
  clip(0, 0, TEX, 256, () => {
    for (let y = 0; y < 256; y += 3) {
      // wraps cleanly round the handle
      const w = (f) => lerp(f(7, y), f(7, y - 256), y / 256);
      const depth = 36 + w(edge) * 26 + w(edge2) * 9;
      for (let n = 0; n < 9; n++) {
        const t = r();
        wrapDab(TEX - t * depth, y + r() * 5 - 2, 3 + r() * 6, pick(rustCols), 0.62 - t * 0.2);
      }
      // thinner stain creeping back over the metal and onto the wood
      if (w(edge) > 0.05) {
        for (let n = 0; n < 5; n++) {
          const t = r();
          wrapDab(TEX - depth - t * t * 62 * (0.4 + w(edge)), y + r() * 4 - 2, 3 + r() * 5, "112,70,40", 0.3 * (1 - t));
        }
      }
      wrapDab(FX + 1 + r() * 7, y + r() * 4, 2 + r() * 5, pick(rustCols), 0.25 + Math.max(0, w(edge)) * 0.6);
    }
    for (let n = 0; n < 500; n++) wrapDab(TEX - r() * 30, r() * 256, 0.9 + r() * 0.8, "58,37,26", 0.3);
    for (let n = 0; n < 220; n++) wrapDab(TEX - r() * 34, r() * 256, 0.9 + r(), "148,104,66", 0.3);
  });

  // butt end: end grain, plain
  clip(0, 258, 96, 94, () => {
    g.strokeStyle = "rgba(30,18,11,0.22)";
    g.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.ellipse(58, 318, i * 11, i * 9.5, 0.3, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 40; i++) dab(r() * 96, 258 + r() * 94, 6 + r() * 10, "30,19,12", 0.07);
  });

  // front face of the ferrule: the heart of the rust
  clip(100, 258, 96, 94, () => {
    g.fillStyle = "#5c4232";
    g.fillRect(100, 258, 96, 94);
    for (let i = 0; i < 260; i++) dab(100 + r() * 96, 258 + r() * 94, 3 + r() * 8, pick(rustCols), 0.4);
    for (let i = 0; i < 150; i++) dab(100 + r() * 96, 258 + r() * 94, 1 + r(), "46,30,22", 0.45);
    dab(148, 305, 24, "48,32,23", 0.7);
  });

  // wire strips, one for each loop
  for (let k = 0; k < 7; k++) {
    const y0 = STRIP_Y + k * STRIP_H;
    const px = (s) => (s / WIRE_LEN) * TEX;
    clip(0, y0, TEX, STRIP_H, () => {
      // a light edge along one side of the wire keeps it reading as round
      g.fillStyle = "rgba(190,191,182,0.2)";
      g.fillRect(0, y0 + 2, TEX, 4);

      // rust: thick at the handle, ragged and thinning along the wire
      for (const end of [0, 1]) {
        const reach = px(30 + r() * 20);
        const at = (d) => (end ? TEX - d : d);
        for (let n = 0; n < 190; n++) {
          const t = r();
          const d = t * reach;
          dab(at(d), y0 + r() * STRIP_H, 2.5 + r() * 5, pick(rustCols), 0.75 * (1 - t * t * 0.8));
        }
        for (let n = 0; n < 40; n++) {
          const t = r();
          dab(at(reach * (0.8 + t * 0.8)), y0 + r() * STRIP_H, 2 + r() * 4, "112,76,48", 0.3 * (1 - t));
        }
      }

      // dried batter at the tip: a thin dull crust, soft ragged ends
      const mid = px(WIRE_LEN / 2) + (r() - 0.5) * 10;
      const half = px(30 + r() * 11);
      const batter = ["136,110,74", "118,93,62", "150,127,92", "102,78,51"];
      for (let n = 0; n < 420; n++) {
        const t = r() * 2 - 1;
        const x = mid + t * half;
        const solid = Math.abs(t) < 0.68;
        dab(x, y0 + r() * STRIP_H, solid ? 3 + r() * 5 : 1.5 + r() * 3, pick(batter), solid ? 0.8 : 0.5);
      }
      for (let n = 0; n < 34; n++) {
        const side = r() < 0.5 ? -1 : 1;
        dab(mid + side * half * (1 + r() * 0.4), y0 + r() * STRIP_H, 1.5 + r() * 2.5, "120,96,64", 0.5);
      }
      for (let n = 0; n < 60; n++) {
        dab(mid + (r() * 2 - 1) * half * 0.9, y0 + r() * STRIP_H, 1 + r() * 1.5, "80,59,37", 0.45);
      }
    });
  }

  // a dried film of batter caught between two wires: ragged, with a hole
  g.clearRect(216, 258, 104, 94);
  g.beginPath();
  g.moveTo(218, 305);
  for (const [x, y] of [[316, 262], [307, 275], [314, 288], [302, 301], [312, 318], [305, 332], [316, 348]]) g.lineTo(x, y);
  const bite = [[304, 338], [297, 327], [287, 325], [281, 314], [270, 318], [262, 312], [251, 318], [243, 313], [232, 312]];
  for (const [x, y] of bite) g.lineTo(x + r() * 4 - 2, y + r() * 4 - 2);
  g.closePath();
  g.fillStyle = "#806742";
  g.fill();
  g.globalCompositeOperation = "source-atop";
  for (let n = 0; n < 260; n++) {
    dab(218 + r() * 98, 262 + r() * 86, 2 + r() * 7, r() < 0.5 ? "146,122,86" : "90,69,43", 0.45);
  }
  g.globalCompositeOperation = "destination-out";
  for (let n = 0; n < 12; n++) dab(280 + r() * 14, 288 + r() * 8, 3 + r() * 4, "0,0,0", 0.95);
  g.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- shape
const uv = (px, py) => [px / TEX, 1 - py / TEX];

function builder() {
  const pos = [], nor = [], tex = [], idx = [];
  return {
    idx,
    v(p, n, t) {
      pos.push(p.x * MM, p.y * MM, p.z * MM);
      nor.push(n.x, n.y, n.z);
      tex.push(t[0], t[1]);
      return pos.length / 3 - 1;
    },
    geometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(tex, 2));
      geo.setIndex(idx);
      return geo;
    },
  };
}

// a point by distance along the handle, distance from the axis, and angle
// round the axis (0 = up, 90 = towards the front)
const polar = (x, rad, deg) => {
  const a = THREE.MathUtils.degToRad(deg);
  return new THREE.Vector3(x, rad * Math.cos(a), rad * Math.sin(a));
};

// three-sided wire tube along a list of points, with mitred bends
function tube(b, pts, radii, stations, strip, capStart = false, capEnd = false) {
  const dirs = [];
  for (let i = 0; i < pts.length - 1; i++) dirs.push(pts[i + 1].clone().sub(pts[i]).normalize());
  let N = new THREE.Vector3(0, 0, 1);
  if (Math.abs(N.dot(dirs[0])) > 0.9) N.set(0, 1, 0);
  let prevT = null;
  const rings = [];
  pts.forEach((p, i) => {
    const din = dirs[Math.max(0, i - 1)], dout = dirs[Math.min(dirs.length - 1, i)];
    const T = din.clone().add(dout).normalize();
    if (prevT) N.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prevT, T));
    N.addScaledVector(T, -N.dot(T)).normalize();
    prevT = T;
    const B = T.clone().cross(N);
    const bend = dout.clone().sub(din);
    const hasBend = bend.lengthSq() > 1e-8;
    if (hasBend) bend.normalize();
    const stretch = 1 / Math.max(0.6, T.dot(dout)) - 1;
    const ring = [];
    for (let j = 0; j <= 3; j++) {
      const a = (j / 3) * Math.PI * 2;
      const n = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const off = n.clone().multiplyScalar(radii[i]);
      if (hasBend) off.addScaledVector(bend, off.dot(bend) * stretch);
      const u = (stations[i] / WIRE_LEN) * TEX;
      ring.push(b.v(p.clone().add(off), n, uv(u, STRIP_Y + strip * STRIP_H + 1.5 + (j / 3) * (STRIP_H - 3))));
    }
    rings.push(ring);
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], C = rings[i + 1];
    for (let j = 0; j < 3; j++) {
      b.idx.push(A[j], A[j + 1], C[j], A[j + 1], C[j + 1], C[j]);
    }
  }
  // broken ends are closed with one triangle
  const cap = (ring, flip) => (flip ? b.idx.push(ring[0], ring[2], ring[1]) : b.idx.push(ring[0], ring[1], ring[2]));
  if (capStart) cap(rings[0], true);
  if (capEnd) cap(rings[rings.length - 1], false);
}

function wires() {
  const b = builder();
  const X0 = HANDLE_LEN;
  // fourteen legs; the two lowest straddle the bottom so it rests steadily
  const angle = (leg) => 180 - 180 / 14 - leg * (360 / 14);
  const legPts = (deg, reach) => LEG.map(([x, rad], i) => polar(X0 + x - (i === 3 ? reach : i === 2 ? reach * 0.5 : 0), rad, deg));
  const radii = [1, 1, 1.15, 1.9, 1.9, 1.15, 1, 1].map((m) => m * WIRE_R);
  // loops nest inside one another where they cross at the tip
  const nest = [0, 3.6, 1.2, 4.8, 2.4, 6.0, 0.6];

  for (let k = 0; k < 7; k++) {
    const a = legPts(angle(k), nest[k]);
    const c = legPts(angle(k + 7), nest[k]);
    const pts = [...a, ...c.reverse()];

    if (k === 6) {
      // bent loop: the upper side knocked in to a sharp dent
      pts[1] = polar(X0 + 104, 9, angle(6) - 20);
      pts[2] = polar(X0 + 143, 31, angle(6) - 5);
    }
    if (k === 2) {
      // bent loop: a front wire kinked outwards and twisted sideways
      pts[1] = polar(X0 + 94, 46, angle(2) - 24);
      pts[2] = polar(X0 + 150, 27, angle(2) - 8);
    }
    if (k === 5) {
      // snapped at the handle: the leg at angle(5) springs free
      const d = angle(5);
      const free = [
        polar(X0 + 3, 69, d + 14),
        polar(X0 + 66, 57, d + 8),
        polar(X0 + 133, 39, d + 2),
        pts[3],
      ];
      const rest = [free[0], free[1], free[2], ...pts.slice(3)];
      tube(b, rest, radii, STATION, k, true, false);
      // the stub left behind in the ferrule
      const s0 = a[0], s1 = a[0].clone().lerp(a[1], 0.14);
      tube(b, [s0, s1], [WIRE_R, WIRE_R], [0, 16], k, false, true);
      continue;
    }
    tube(b, pts, radii, STATION, k);
  }
  // batter webbed between neighbouring wires near the tip
  for (const [leg, next] of [[4, 3], [1, 2]]) {
    const at = (l, i) => {
      const [x, rad] = LEG[i];
      return polar(X0 + x - nest[l % 7] * (i === 3 ? 1 : 0.5), rad, angle(l));
    };
    // every corner sits on a wire
    const tri = [at(leg, 2), at(leg, 3), at(next, 2).lerp(at(next, 3), 0.3)];
    const uvs = [uv(218, 305), uv(316, 262), uv(316, 348)];
    const n = tri[1].clone().sub(tri[0]).cross(tri[2].clone().sub(tri[0])).normalize();
    let order = [0, 1, 2];
    if (n.y * tri[0].y + n.z * tri[0].z < 0) {
      n.negate();
      order = [0, 2, 1];
    }
    const ids = order.map((i) => b.v(tri[i], n, uvs[i]));
    b.idx.push(...ids);
  }
  return b.geometry();
}

function handle() {
  const b = builder();
  const n = HANDLE_SIDES;
  const deg = (i) => 18 + i * (360 / n);
  // smooth normals along the profile
  const slope = HANDLE_RINGS.map((_, i) => {
    const A = HANDLE_RINGS[Math.max(0, i - 1)], C = HANDLE_RINGS[Math.min(HANDLE_RINGS.length - 1, i + 1)];
    return (C[1] - A[1]) / (C[0] - A[0]);
  });
  const rings = HANDLE_RINGS.map(([x, rad], i) => {
    const ring = [];
    for (let j = 0; j <= n; j++) {
      const radial = polar(0, 1, deg(j));
      const nor = new THREE.Vector3(-slope[i], radial.y, radial.z).normalize();
      ring.push(b.v(polar(x, rad, deg(j)), nor, uv((x / HANDLE_LEN) * TEX, (j / n) * 256)));
    }
    return ring;
  });
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], C = rings[i + 1];
    for (let j = 0; j < n; j++) b.idx.push(A[j], A[j + 1], C[j], A[j + 1], C[j + 1], C[j]);
  }
  const face = (x, rad, dir, cx) => {
    const ids = [];
    for (let j = 0; j < n; j++) {
      const p = polar(x, rad, deg(j));
      ids.push(b.v(p, new THREE.Vector3(dir, 0, 0), uv(cx + (p.z / rad) * 45, 305 - (p.y / rad) * 45)));
    }
    for (let j = 1; j < n - 1; j++) {
      if (dir > 0) b.idx.push(ids[0], ids[j], ids[j + 1]);
      else b.idx.push(ids[0], ids[j + 1], ids[j]);
    }
  };
  face(HANDLE_RINGS[0][0], HANDLE_RINGS[0][1], -1, 48);
  face(HANDLE_LEN, HANDLE_RINGS[HANDLE_RINGS.length - 1][1], 1, 148);
  return b.geometry();
}

export default function make() {
  const map = paint();
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.05 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0.4, alphaTest: 0.5, side: THREE.DoubleSide });

  const hg = handle(), wg = wires();

  // tip the whisk until the handle and the balloon both touch the ground
  const low = (geo, phi) => {
    const p = geo.attributes.position, s = Math.sin(phi), c = Math.cos(phi);
    let m = Infinity;
    for (let i = 0; i < p.count; i++) m = Math.min(m, p.getX(i) * s + p.getY(i) * c);
    return m;
  };
  let lo = 0, hi = 0.3;
  for (let i = 0; i < 40; i++) {
    const phi = (lo + hi) / 2;
    if (low(hg, phi) > low(wg, phi)) lo = phi;
    else hi = phi;
  }
  hg.rotateZ(lo);
  wg.rotateZ(lo);

  const box = new THREE.Box3();
  for (const g of [hg, wg]) {
    g.computeBoundingBox();
    box.union(g.boundingBox);
  }
  const mid = box.getCenter(new THREE.Vector3());
  for (const g of [hg, wg]) {
    g.translate(-mid.x, -box.min.y, -mid.z);
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }

  const group = new THREE.Group();
  group.name = "whisk";
  const h = new THREE.Mesh(hg, wood);
  h.name = "handle";
  const w = new THREE.Mesh(wg, steel);
  w.name = "wires";
  for (const m of [h, w]) {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
