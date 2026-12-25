import * as THREE from "three";

const S = 800;            // texture pixels per metre
const HT = 1.218;         // underside of the top board

// ---------- front rails and back legs: centre lines ----------
const lerp = (a, b, t) => a + (b - a) * t;
const railX = y => lerp(0.225, 0.155, y / HT);
const railZ = y => lerp(0.356, 0.046, y / HT);
const railD = y => lerp(0.088, 0.068, y / HT);
const legX = y => lerp(0.210, 0.152, y / HT);
const legZ = y => lerp(-0.376, -0.043, y / HT);
const RT = 0.030, LT = 0.028, LD = 0.048;

// ---------- atlas ----------
const R = {
  outL: [0, 0, 1024, 80], outR: [0, 80, 1024, 80], inner: [0, 160, 1024, 80],
  frontL: [0, 240, 1024, 40], frontR: [0, 280, 1024, 40], rear: [0, 320, 1024, 40],
  legL: [0, 360, 1024, 50], legR: [0, 410, 1024, 50],
  t1: [0, 464, 330, 88], t3: [340, 464, 330, 88], t4: [680, 464, 330, 88],
  t2: [0, 560, 330, 88], top: [340, 560, 340, 164], edge: [684, 560, 340, 44],
  nose: [0, 732, 1024, 32], under: [0, 768, 1024, 48], cross: [0, 820, 1024, 52],
  split: [0, 876, 1024, 40], endWet: [0, 920, 100, 100], endDry: [104, 920, 100, 100],
  steel: [220, 920, 800, 100],
};

function rand(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), sx), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), sx), sy);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 9, y * 2.3 + 4) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 7) * 0.15;
const sat = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, a) => { c[0] += (d[0] - c[0]) * a; c[1] += (d[1] - c[1]) * a; c[2] += (d[2] - c[2]) * a; };

const WOOD = [117, 105, 89], DAMP = [50, 48, 45], GRIME = [62, 52, 41], PALE = [156, 141, 118];
const CREAM = "160,152,129", BLUE = "76,95,114";

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(117,105,89)";
  g.fillRect(0, 0, 1024, 1024);
  const img = g.getImageData(0, 0, 1024, 1024), D = img.data;

  const fill = (r, shade) => {
    const [x0, y0, w, h] = r;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w && x < 1024; x++) {
      const c = shade(x - x0, y - y0, x, y, w, h), i = (y * 1024 + x) * 4;
      D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = 255;
    }
  };
  // plain old wood: fine straight grain along u, slow unevenness
  const wood = (x, y) => {
    const grain = (noise(x / 90, y / 1.7) - 0.5) * 0.15 + (noise(x / 28 + 40, y / 3.4) - 0.5) * 0.07;
    const slow = (fbm(x / 120, y / 45) - 0.5) * 0.20;
    const fine = (hash(x, y) - 0.5) * 0.045;
    const k = 1 + grain + slow + fine;
    const c = [WOOD[0] * k, WOOD[1] * k, WOOD[2] * k];
    mix(c, [122, 117, 107], smooth(0.45, 0.8, fbm(x / 200 + 7, y / 60 + 2)) * 0.35); // silvering
    return c;
  };
  // u = height above the floor: damp climbs the feet
  const long = (x, y, X, Y) => {
    const c = wood(X, Y);
    const h = x / S;
    const top = 0.05 + 0.18 * fbm(Y / 13, x / 70 + Y / 90) + (fbm(x / 11, Y / 6) - 0.5) * 0.09;
    mix(c, [84, 76, 65], (1 - smooth(top - 0.01, top + 0.09, h)) * 0.55);
    mix(c, [66, 60, 52], sat(1 - Math.abs(h - top - 0.012) / 0.022) * fbm(x / 9, Y / 7) * 0.6);   // broken tide edge
    mix(c, DAMP, (1 - smooth(top - 0.075, top + 0.012, h)) * (0.62 + 0.3 * fbm(x / 22, Y / 9)));
    mix(c, [34, 33, 31], (1 - smooth(0.0, 0.055, h)) * 0.55);
    return c;
  };
  for (const k of ["outL", "outR", "inner", "frontL", "frontR", "rear", "legL", "legR"]) fill(R[k], long);

  // treads: paler where feet fell, dark toward the ends and edges
  for (const k of ["t1", "t2", "t3", "t4"]) fill(R[k], (x, y, X, Y, w, h) => {
    const c = wood(X, Y);
    const n = fbm(X / 22, Y / 14) - 0.5;
    const dx = Math.abs(x - w / 2) / 150, dz = Math.abs(y - h / 2) / 40;
    mix(c, PALE, (1 - smooth(0.2, 0.85, Math.hypot(dx * 1.25, dz * 0.65) + n * 0.5)) * 0.62);
    mix(c, GRIME, smooth(0.52, 0.98, dx + n * 0.45) * 0.76);
    mix(c, GRIME, smooth(0.66, 1.08, dz + n * 0.6) * 0.45);
    return c;
  });
  fill(R.top, (x, y, X, Y, w, h) => {
    const c = wood(X, Y);
    const n = fbm(X / 26, Y / 20) - 0.5;
    mix(c, GRIME, smooth(0.62, 1.05, Math.max(Math.abs(x - w / 2) / 160, Math.abs(y - h / 2) / 74) + n * 0.5) * 0.5);
    return c;
  });
  fill(R.edge, (x, y, X, Y) => { const c = wood(X, Y); mix(c, GRIME, 0.18); return c; });
  fill(R.nose, (x, y, X, Y) => {
    const c = wood(X, Y);
    mix(c, PALE, smooth(0.45, 0.75, fbm(X / 40, Y / 9)) * 0.35);
    return c;
  });
  fill(R.under, (x, y, X, Y) => { const c = wood(X, Y); mix(c, GRIME, 0.22); return c; });
  fill(R.cross, (x, y, X, Y) => wood(X, Y));
  fill(R.split, (x, y, X, Y) => {
    const k = 1.04 + (noise(x / 50, Y / 1.5) - 0.5) * 0.42 + (hash(X, Y) - 0.5) * 0.08;
    return [134 * k, 114 * k, 88 * k];
  });
  for (const [key, base] of [["endWet", [52, 49, 45]], ["endDry", [112, 97, 77]]]) fill(R[key], (x, y, X, Y) => {
    const ring = Math.sin(Math.hypot(x + 30, y - 120) / 3.2 + fbm(x / 20, y / 20) * 3);
    const k = 1 + ring * 0.07 + (fbm(X / 9, Y / 9) - 0.5) * 0.25;
    return [base[0] * k, base[1] * k, base[2] * k];
  });
  // steel: u = distance from the joint, where the rust film gathers
  fill(R.steel, (x, y, X, Y) => {
    const k = 1 + (fbm(X / 30, Y / 10) - 0.5) * 0.2 + (hash(X, Y) - 0.5) * 0.06;
    const c = [106 * k, 104 * k, 99 * k];
    const a = 1 - smooth(10, 62, x + (fbm(X / 11, Y / 11) - 0.5) * 55);
    mix(c, [95 * k, 71 * k, 53 * k], a * 0.92);
    mix(c, [98, 76, 58], smooth(0.55, 0.82, fbm(X / 17 + 5, Y / 13)) * 0.45);
    return c;
  });
  g.putImageData(img, 0, 0);

  // ---------- marks ----------
  const rnd = rand(41);
  const clip = (r, f) => { g.save(); g.beginPath(); g.rect(...r); g.clip(); f(...r); g.restore(); };
  const dab = (x, y, r, col, a, sy = 1) => {
    g.fillStyle = `rgba(${col},${a})`;
    g.beginPath(); g.ellipse(x, y, r, r * sy, 0, 0, Math.PI * 2); g.fill();
  };
  // a splash of paint: a ragged body built from dabs, then flung droplets
  const splat = (x, y, r, col, sx = 1) => {
    // uneven lobes, so no splash comes out as a disc
    const lobes = [[0, 0, 0.74]];
    for (let i = 0; i < 4; i++) {
      const a = rnd() * 6.283, d = r * (0.45 + rnd() * 0.55);
      lobes.push([Math.cos(a) * d * sx, Math.sin(a) * d * 0.8, 0.18 + rnd() * 0.3]);
    }
    for (const [lx, ly, k] of lobes) for (let i = 0; i < 24; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r * k;
      dab(x + lx + Math.cos(a) * d * sx, y + ly + Math.sin(a) * d, r * k * (0.22 + rnd() * 0.34), col, 0.55 + rnd() * 0.3);
    }
    for (let i = 0; i < 15; i++) {
      const a = rnd() * 6.283, d = r * (1.1 + rnd() * rnd() * 2.6), size = 1.0 + rnd() * rnd() * 3.4;
      const dx = Math.cos(a) * sx * 1.2, dy = Math.sin(a);
      for (let t = 0; t < 3; t++) dab(x + dx * (d - t * size * 0.9), y + dy * (d - t * size * 0.9), size * (1 - t * 0.28), col, 0.8 - t * 0.18);
    }
  };
  const drops = (x, y, w, h, n, col) => {
    for (let i = 0; i < n; i++) dab(x + (rnd() - 0.5) * w, y + (rnd() - 0.5) * h, 1.4 + rnd() * rnd() * 5, col, 0.82);
  };
  // a run of paint along u (down a rail is toward smaller u), soft at both ends
  const run = (x, y, len, w, col) => {
    for (let i = 0; i < len; i += 2) {
      const t = i / len;
      dab(x - i, y + (noise(i / 23, x) - 0.5) * 3, w * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(0.95, t * 0.8 + 0.1))) * (0.8 + 0.4 * rnd()), col, 0.42 * (1 - t * 0.6));
    }
    dab(x - len, y, w * 0.85, col, 0.75);
  };

  clip(R.top, (x, y) => {
    splat(x + 102, y + 66, 34, CREAM, 1.3);
    splat(x + 137, y + 95, 15, CREAM);
    splat(x + 236, y + 108, 27, BLUE, 1.2);
    drops(x + 225, y + 75, 130, 90, 24, BLUE);
    drops(x + 110, y + 90, 150, 100, 18, CREAM);
  });
  clip(R.edge, (x, y) => {
    for (const [dx, len, w] of [[96, 26, 5], [112, 17, 3.5], [126, 33, 4]]) {
      for (let i = 0; i < len; i += 2) dab(x + dx + (rnd() - 0.5) * 2, y + i, w * (1 - i / len * 0.45), CREAM, 0.6);
      dab(x + dx, y + len, w * 0.8, CREAM, 0.7);
    }
    splat(x + 112, y + 1, 12, CREAM, 2);
    drops(x + 230, y + 16, 60, 24, 7, BLUE);
  });
  clip(R.t4, (x, y) => { splat(x + 222, y + 40, 19, BLUE, 1.25); drops(x + 170, y + 45, 190, 70, 20, BLUE); splat(x + 92, y + 60, 9, CREAM); });
  clip(R.t3, (x, y) => { splat(x + 108, y + 52, 15, CREAM, 1.4); drops(x + 140, y + 40, 150, 60, 14, CREAM); });
  clip(R.t2, (x, y) => drops(x + 90, y + 45, 110, 60, 9, BLUE));
  clip(R.nose, () => { drops(300, 746, 130, 26, 12, CREAM); drops(150, 748, 90, 24, 7, BLUE); splat(212, 735, 8, BLUE, 1.6); });

  // rails: paint gathered high on the right, a little lower on the left
  clip(R.outR, (x, y) => {
    splat(820, y + 30, 25, BLUE, 1.5); run(806, y + 34, 135, 6, BLUE); run(826, y + 52, 62, 4, BLUE);
    drops(760, y + 40, 250, 66, 30, BLUE); drops(900, y + 40, 90, 60, 10, CREAM);
  });
  clip(R.outL, (x, y) => {
    splat(610, y + 46, 21, CREAM, 1.5); run(596, y + 49, 95, 5, CREAM);
    drops(640, y + 40, 240, 64, 26, CREAM); drops(900, y + 36, 110, 60, 9, BLUE);
  });
  clip(R.frontR, (x, y) => { splat(826, y + 18, 13, BLUE, 2.2); run(814, y + 20, 90, 4.5, BLUE); drops(760, y + 20, 220, 32, 14, BLUE); });
  clip(R.frontL, (x, y) => { splat(612, y + 22, 12, CREAM, 2); drops(660, y + 20, 230, 32, 15, CREAM); drops(930, y + 20, 60, 30, 5, CREAM); });
  clip(R.legR, (x, y) => drops(700, y + 25, 220, 40, 12, CREAM));
  clip(R.cross, (x, y) => { drops(150, y + 26, 130, 44, 10, BLUE); splat(118, y + 20, 7, BLUE, 1.5); });

  // nails that pin the housed treads and stays, with the joint line under each
  const nail = (x, y) => {
    dab(x - 3, y + 1, 9, "92,68,50", 0.22, 0.7);
    dab(x + 0.8, y + 0.8, 4.2, "178,166,146", 0.5);
    dab(x, y, 3.6, "58,52,46", 0.95);
  };
  for (const [key, side] of [["outL", 1], ["outR", 1]]) clip(R[key], (x, y) => {
    for (const ty of [0.25, 0.50, 0.75, 1.00]) {
      const u = (ty - 0.012) * S;
      for (let i = 4; i < 76; i += 2) {
        dab(u - 11 + (rnd() - 0.5), y + i, 1.3, "62,50,40", 0.28);
        dab(u + 11 + (rnd() - 0.5), y + i, 1.3, "62,50,40", 0.28);
      }
      nail(u, y + 24); nail(u + 1, y + 57);
    }
    nail(0.66 * S, y + 58);
  });
  clip(R.cross, (x, y) => { for (const px of [13, 26]) { nail(512 - 0.165 * S + px - 16, y + 26); } });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// join two rings of points into a closed solid; uv functions take a local point and give pixels
function loft(A, B, side, capA, capB, move) {
  const n = A.length, tris = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, f = side(i);
    tris.push([[A[i], A[j], B[j]], f], [[A[i], B[j], B[i]], f]);
  }
  for (const [ring, f, forward] of [[A, capA, false], [B, capB, true]]) {
    const nm = V(0, 0, 0);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % n];
      nm.x += (p.y - q.y) * (p.z + q.z); nm.y += (p.z - q.z) * (p.x + q.x); nm.z += (p.x - q.x) * (p.y + q.y);
    });
    const ax = Math.abs(nm.x), ay = Math.abs(nm.y), az = Math.abs(nm.z);
    const flat = ring.map(p => ax >= ay && ax >= az ? new THREE.Vector2(p.y, p.z) : ay >= az ? new THREE.Vector2(p.z, p.x) : new THREE.Vector2(p.x, p.y));
    const area = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    const ringSign = Math.sign(THREE.ShapeUtils.area(flat));
    for (const t of THREE.ShapeUtils.triangulateShape(flat.slice(), [])) {
      let [i, j, k] = t;
      if ((Math.sign(area(flat[i], flat[j], flat[k])) === ringSign) !== forward) [j, k] = [k, j];
      tris.push([[ring[i], ring[j], ring[k]], f]);
    }
  }
  const o = A[0];
  let vol = 0;
  for (const [[a, b, c]] of tris) vol += a.clone().sub(o).dot(b.clone().sub(o).cross(c.clone().sub(o)));
  const pos = [], uv = [];
  for (const [t, f] of tris) {
    if (!f) continue;                       // hidden face
    const order = vol < 0 ? [t[0], t[2], t[1]] : t;
    for (const p of order) {
      const q = move ? move(p.clone()) : p, [px, py] = f(p);
      pos.push(q.x, q.y, q.z);
      uv.push(px / 1024, 1 - py / 1024);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// a turned pin or rivet lying along X
function pin(x0, x1, y, z, r, sides, u) {
  const pos = [], nor = [], uv = [];
  const [sx, sy] = R.steel;
  const P = (x, a) => [x, y + Math.cos(a) * r, z + Math.sin(a) * r];
  const put = (p, n, a, b) => { pos.push(...p); nor.push(...n); uv.push((sx + a) / 1024, 1 - (sy + b) / 1024); };
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
  for (let i = 0; i < sides; i++) {
    const a = i / sides * Math.PI * 2, b = (i + 1) / sides * Math.PI * 2;
    const na = [0, Math.cos(a), Math.sin(a)], nb = [0, Math.cos(b), Math.sin(b)];
    const va = 10 + i * 6, vb = va + 6;
    put(P(lo, a), na, u, va); put(P(lo, b), nb, u, vb); put(P(hi, b), nb, u + 14, vb);
    put(P(lo, a), na, u, va); put(P(hi, b), nb, u + 14, vb); put(P(hi, a), na, u + 14, va);
  }
  for (const [x, dir] of [[hi, 1], [lo, -1]]) for (let i = 1; i < sides - 1; i++) {
    const ids = dir > 0 ? [0, i, i + 1] : [0, i + 1, i];
    for (const k of ids) {
      const a = k / sides * Math.PI * 2;
      put(P(x, a), [dir, 0, 0], u + 16 + Math.cos(a) * 12, 50 + Math.sin(a) * 12);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

function join(geos) {
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const a = [];
    for (const g of geos) a.push(...g.getAttribute(name).array);
    out.setAttribute(name, new THREE.Float32BufferAttribute(a, name === "uv" ? 2 : 3));
  }
  return out;
}

export default function make() {
  const tex = paint();
  const wood = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.64, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "stepladder";
  const add = (name, geos, mat) => {
    const m = new THREE.Mesh(join(geos), mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  const at = (r, u, v) => [r[0] + u, r[1] + v];
  const endUV = (r, cx, cz) => p => at(r, 50 + (p.x - cx) * S, 50 + (p.z - cz) * S);

  // ----- front rails -----
  const bevelRing = (cx, y, cz, t, d, c) => {
    const a = t / 2, b = d / 2;
    return [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]]
      .map(([x, z]) => V(cx + x, y, cz + z));
  };
  const member = (s, xf, zf, dA, dB, t, uvs) => {
    const A = bevelRing(s * xf(0), 0, zf(0), t, dA, 0.0055);
    const B = bevelRing(s * xf(HT), HT, zf(HT), t, dB, 0.0055);
    const sideFace = r => p => at(r, p.y * S, r[3] / 2 + (p.z - zf(p.y)) * S);
    const edgeFace = r => p => at(r, p.y * S, r[3] / 2 + (p.x - s * xf(p.y)) * S);
    const outerEdge = s > 0 ? 2 : 6, innerEdge = s > 0 ? 6 : 2;
    return loft(A, B, i => {
      if (i === outerEdge) return sideFace(uvs.out);
      if (i === innerEdge) return sideFace(uvs.in);
      return edgeFace(i === 0 || i === 1 || i === 7 ? uvs.rear : uvs.front);
    }, endUV(R.endWet, s * xf(0), zf(0)), null);
  };
  add("front rails", [
    member(-1, railX, railZ, railD(0), railD(HT), RT, { out: R.outL, in: R.inner, front: R.frontL, rear: R.rear }),
    member(1, railX, railZ, railD(0), railD(HT), RT, { out: R.outR, in: R.inner, front: R.frontR, rear: R.rear }),
  ], wood);

  // ----- top board -----
  {
    const sec = [[-0.078, HT], [0.096, HT], [0.102, HT + 0.006], [0.102, 1.244], [0.096, 1.25], [-0.078, 1.25], [-0.084, 1.244], [-0.084, HT + 0.006]];
    const ring = x => sec.map(([z, y]) => V(x, y, z));
    const top = p => at(R.top, 170 + p.x * S, 82 + (p.z - 0.009) * S);
    const front = p => at(R.edge, 170 + p.x * S, 2 + (1.25 - p.y) * S);
    const end = p => at(R.edge, 170 + p.z * S, 6 + (1.25 - p.y) * S);
    const under = p => at(R.under, 500 + p.x * S, 24 + p.z * S * 0.25);
    add("top board", [loft(ring(-0.2), ring(0.2), i => i === 4 ? top : i === 0 ? under : front, end, end)], wood);
  }

  // ----- treads -----
  const TD = 0.096, TH = 0.026;
  const treadZ = y => railZ(y) + 0.005;
  const treadHalf = y => railX(y) - RT / 2 + 0.006;
  const sec = [[-TD / 2, -TH], [TD / 2 - 0.007, -TH], [TD / 2, -TH + 0.007], [TD / 2, -0.007], [TD / 2 - 0.007, 0], [-TD / 2, 0]];
  const tread = (name, y, reg, off) => {
    const cz = treadZ(y), h = treadHalf(y);
    const ring = x => sec.map(([z, dy]) => V(x, y + dy, cz + z));
    const top = p => at(reg, 165 + p.x * S, 44 + (p.z - cz) * S);
    const nose = p => at(R.nose, off + p.x * S, 4 + (y - p.y) * S);
    const under = p => at(R.under, off + p.x * S, 8 + (p.z - cz + TD / 2) * S * 0.4);
    add(name, [loft(ring(-h), ring(h), i => i === 4 ? top : i >= 1 && i <= 3 ? nose : under, null, null)], wood);
  };
  tread("tread 1", 0.25, R.t1, 180);
  tread("tread 3", 0.75, R.t3, 470);
  tread("tread 4", 1.00, R.t4, 250);

  // ----- the snapped second tread -----
  {
    const y = 0.50, cz = treadZ(y), h = treadHalf(y), inner = h - 0.006;
    const zs = [-TD / 2, -0.024, 0.002, 0.022, TD / 2];
    const jagTop = [0.012, -0.036, 0.048, -0.004, 0.028];
    const jagBot = [-0.004, -0.030, 0.014, -0.014, 0.006];
    for (const s of [-1, 1]) {
      const end = s * h;
      const ring = (dy, jag) => [V(end, dy, -TD / 2), ...zs.map((z, i) => V(0.012 + jag[i] + s * 0.003, dy, z)), V(end, dy, TD / 2)];
      const top = p => at(R.t2, 165 + p.x * S, 44 + p.z * S);
      const bot = p => at(R.under, 700 + p.x * S, 8 + (p.z + TD / 2) * S * 0.4);
      const front = p => at(R.nose, 700 + p.x * S, 4 - p.y * S);
      const brk = p => at(R.split, 400 + p.x * S * 1.6, 4 + (p.z + TD / 2) * S * 0.35 - p.y * S * 0.6);
      const endF = p => at(R.endDry, 50 + p.z * S, 30 - p.y * S);
      const ang = s < 0 ? -0.58 : 0.86;
      const move = p => {
        p.x -= s * inner; p.y += TH / 2;
        p.applyAxisAngle(V(1, 0, 0), s < 0 ? 0.05 : 0.42);   // twisted on its one nail
        p.applyAxisAngle(V(0, 0, 1), ang);
        p.x += s * inner; p.y += y - TH / 2; p.z += cz;
        return p;
      };
      add(s < 0 ? "tread 2 left half" : "tread 2 right half",
        [loft(ring(-TH, jagBot), ring(0, jagTop), i => i === 0 ? bot : i === 5 ? front : i === 6 ? endF : brk, bot, top, move)], wood);
    }
  }

  // ----- back frame -----
  {
    const geos = [
      member(-1, legX, legZ, LD, LD, LT, { out: R.legL, in: R.legL, front: R.legL, rear: R.legL }),
      member(1, legX, legZ, LD, LD, LT, { out: R.legR, in: R.legR, front: R.legR, rear: R.legR }),
    ];
    for (const y of [0.33, 0.86]) {
      const h = legX(y) - LT / 2 + 0.006, cz = legZ(y);
      const s = [[-0.009, -0.03], [0.009, -0.03], [0.009, 0.03], [-0.009, 0.03]];
      const ring = x => s.map(([z, dy]) => V(x, y + dy, cz + z));
      const face = p => at(R.cross, 512 + p.x * S - (y > 0.5 ? 0 : 0), 26 - (p.y - y) * S * 0.85);
      geos.push(loft(ring(-h), ring(h), () => face, null, null));
    }
    add("back frame", geos, wood);
  }

  // ----- hinges -----
  const HY = 1.172, HZ = -0.004;
  for (const s of [-1, 1]) {
    const geos = [];
    for (const [xf, t, zf, w] of [[railX, RT, railZ, 0.030], [legX, LT, legZ, 0.026]]) {
      const y1 = 1.078, z1 = zf(y1);
      const d = new THREE.Vector2(z1 - HZ, y1 - HY).normalize(), q = [-d.y * w / 2, d.x * w / 2];
      const pts = [
        [HZ + q[0] * 0.7, HY + q[1] * 0.7], [z1 + q[0], y1 + q[1]], [z1 + d.x * 0.014, y1 + d.y * 0.014],
        [z1 - q[0], y1 - q[1]], [HZ - q[0] * 0.7, HY - q[1] * 0.7],
      ];
      const ring = lift => pts.map(([z, y]) => V(s * (xf(y) + t / 2 + lift), y, z));
      const uvf = p => {
        const u = Math.hypot(p.z - HZ, p.y - HY) * S;
        const v = ((p.z - HZ) * -d.y + (p.y - HY) * d.x) * S;
        return at(R.steel, 4 + u, 50 + v + (s > 0 ? 24 : -24));
      };
      geos.push(loft(ring(-0.001), ring(0.0045), () => uvf, uvf, uvf));   // inner face shows across the gap
    }
    geos.push(pin(s * (legX(HY) + LT / 2 - 0.004), s * (railX(HY) + RT / 2 + 0.008), HY, HZ, 0.0125, 10, s > 0 ? 4 : 30));
    add(s < 0 ? "hinge left" : "hinge right", geos, steel);
  }

  // ----- stays -----
  const SY = 0.66, W = 0.017, T = 0.005;
  const link = (a, b, u0) => {
    const dir = b.clone().sub(a).normalize(), q = dir.clone().cross(V(1, 0, 0)).normalize();
    const ring = c => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) =>
      c.clone().addScaledVector(q, j * W / 2).add(V(i * T / 2, 0, 0)));
    const f = p => at(R.steel, u0 + p.clone().sub(a).dot(dir) * S, 40 + p.clone().sub(a).dot(q) * S + p.x * 200 % 3);
    return loft(ring(a), ring(b), () => f, f, f);
  };
  const front = s => V(s * (railX(SY) - RT / 2 - 0.003), SY, railZ(SY) - 0.026);
  const back = s => V(s * (legX(SY) - LT / 2 - 0.003), SY, legZ(SY) + 0.010);
  {
    // the sound one: two links, sagging a little at the middle rivet
    const a = front(1), b = back(1), m = a.clone().lerp(b, 0.5); m.y -= 0.022;
    add("stay", [
      link(a, m, 30), link(b, m, 90),
      pin(m.x - 0.007, m.x + 0.007, m.y, m.z, 0.0105, 6, 20),
      pin(a.x - 0.006, a.x + 0.006, a.y, a.z, 0.0095, 6, 40),
      pin(b.x - 0.006, b.x + 0.006, b.y, b.z, 0.0095, 6, 60),
    ], steel);
  }
  {
    // the broken one: both halves swung loose and hanging
    const a = front(-1), b = back(-1);
    const a1 = a.clone().add(V(0.006, -0.215, -0.034));
    const b1 = b.clone().add(V(0.002, -0.115, 0.022));
    add("stay broken front", [link(a, a1, 20), pin(a.x - 0.006, a.x + 0.006, a.y, a.z, 0.0095, 6, 40)], steel);
    add("stay broken back", [link(b, b1, 40), pin(b.x - 0.006, b.x + 0.006, b.y, b.z, 0.0095, 6, 60)], steel);
  }
  return group;
}
