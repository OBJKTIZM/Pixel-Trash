import * as THREE from "three";

// An old hand reel mower, found in an overgrown yard. Front (the reel) is +Z.

/* ---------- texture ---------- */

const S = 1024;
// areas of the one texture: x, y, width, height in pixels
const A = {
  face:  [4, 4, 376, 376],
  frame: [396, 4, 244, 244],
  end:   [660, 4, 120, 120],
  paint: [804, 4, 212, 112],
  iron:  [804, 136, 212, 112],
  grass: [660, 140, 120, 240],
  bar:   [396, 268, 244, 112],
  tread: [4, 400, 1016, 96],
  blade: [4, 516, 1016, 120],
  pole:  [4, 660, 1016, 112],
  roll:  [4, 800, 1016, 200],
};

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (x, y) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (a, b, t) => {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.7 + 3, y * 5.7 + 29) * 0.15;
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const GREEN = rgb(0x4f5749), STEEL = rgb(0x605f5a), BRIGHT = rgb(0x85827b), IRON = rgb(0x55544e);
const RUST = rgb(0x563f31), GROOVE = rgb(0x39382f);
const WOOD = rgb(0x7a7062), WOODD = rgb(0x4f473d), WOODP = rgb(0x978c7b);

// fine grain and slow unevenness for every plain surface
const grain = (c, x, y) => mul(c, 1 + (noise(x / 1.7, y / 1.7) - 0.5) * 0.11 + (fbm(x / 55, y / 55) - 0.5) * 0.14);
// rust film over a colour: amount 0..1, one soft dull brown with a fine grain
const rust = (c, amt, x, y) => {
  const t = Math.min(1, Math.max(0, amt));
  const r = mul(RUST, 1 + (noise(x / 2.2, y / 2.2) - 0.5) * 0.12 + (fbm(x / 40 + 9, y / 40) - 0.5) * 0.1);
  return mix(c, r, t * 0.93);
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const D = img.data;
  const fill = (name, fn) => {
    const [ax, ay, w, h] = A[name];
    // bleed 3 px past the area so no seam shows
    for (let y = ay - 3; y < ay + h + 3; y++) {
      for (let x = ax - 3; x < ax + w + 3; x++) {
        if (x < 0 || y < 0 || x >= S || y >= S) continue;
        const u = Math.min(1, Math.max(0, (x - ax) / w)), v = Math.min(1, Math.max(0, (y - ay) / h));
        const c = fn(u, v, x, y);
        const k = (y * S + x) * 4;
        D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = c.length > 3 ? c[3] : 255;
      }
    }
  };

  // wheel face: a disc 0.26 m across. rim from r 0.098 to 0.125
  fill("face", (u, v, x, y) => {
    const dx = (u - 0.5) * 0.262, dy = (v - 0.5) * 0.262, r = Math.hypot(dx, dy);
    let c = grain(GREEN, x, y);
    if (r > 0.094) {
      const n = fbm(x / 34, y / 34), n2 = fbm(x / 9 + 40, y / 9);
      const low = sm(-0.02, 0.11, dy); // v grows downwards
      const edge = sm(0.108, 0.124, r + (n - 0.5) * 0.022 + (n2 - 0.5) * 0.008);
      const inner = 1 - sm(0.099, 0.107, r - (n - 0.5) * 0.014 - (n2 - 0.5) * 0.006);
      let a = Math.max(edge, inner * 0.9) * (0.95 + 0.15 * low) + 0.34 * low;
      c = rust(c, a, x, y);
      // paint gone from the running edge: thin dull steel under the film
      c = mix(c, BRIGHT, sm(0.1216, 0.1245, r) * sm(0.35, 0.65, n2) * 0.55);
      // a painted shadow at the step inside the rim
      c = mul(c, 1 - 0.22 * (1 - sm(0.0985, 0.103, r)));
    }
    // hub: a boss ring and a square-headed pin
    if (r < 0.034) {
      c = mul(c, 1 - 0.3 * sm(0.0035, 0, Math.abs(r - 0.022)));
      c = mul(c, 1 + 0.16 * sm(0.0028, 0, Math.abs(r - 0.0265)));
      if (r < 0.0115) c = grain(mix(IRON, RUST, 0.45), x, y);
      c = mul(c, 1 - 0.35 * sm(0.0025, 0, Math.abs(r - 0.012)));
    }
    return c;
  });

  // side plates: plain paint, a painted rib along the edge and two bolt heads
  fill("frame", (u, v, x, y) => {
    let c = grain(GREEN, x, y);
    c = mul(c, 1 - 0.12 * sm(0.7, 1, v));
    for (const [bu, bv] of [[0.84, 0.28], [0.12, 0.79]]) {
      const d = Math.hypot(u - bu, v - bv);
      if (d < 0.05) c = mul(c, d < 0.03 ? 0.86 + 0.34 * sm(0.03, -0.03, u - bu + v - bv) : 0.72);
    }
    return c;
  });

  // end grain, roller ends
  fill("end", (u, v, x, y) => {
    const d = Math.hypot(u - 0.47, v - 0.54);
    let c = grain(mix(WOOD, WOODP, 0.35), x, y);
    c = mul(c, 1 - 0.2 * sm(0.3, 0.9, Math.sin(d * 75 + fbm(x / 20, y / 20) * 5)));
    const ang = Math.atan2(v - 0.54, u - 0.47);
    c = mix(c, WOODD, sm(0.07, 0, Math.abs(ang - 0.6) * (1.2 - d)) * sm(0.05, 0.3, d));
    if (d < 0.11) c = grain(mix(IRON, RUST, 0.4), x, y);
    return c;
  });

  fill("paint", (u, v, x, y) => grain(GREEN, x, y));
  fill("iron", (u, v, x, y) => rust(grain(IRON, x, y), 0.15, x, y));

  // wound dry grass: thin crossing stalks on a clear ground
  {
    const [ax, ay, w, h] = A.grass;
    const tmp = document.createElement("canvas");
    tmp.width = w; tmp.height = h;
    const t = tmp.getContext("2d");
    t.lineCap = "round";
    const tones = ["#80745b", "#6c614c", "#8e8268", "#5f5543"];
    for (let i = 0; i < 70; i++) {
      // stalks run mostly round the axle: along the area's height
      const x0 = 6 + rand() * (w - 12), y0 = rand() * h - 40, len = 70 + rand() * 120, lean = (rand() - 0.5) * 80;
      t.strokeStyle = tones[i % 4];
      t.lineWidth = 2.5 + rand() * 3.5;
      t.beginPath();
      t.moveTo(x0, y0);
      t.quadraticCurveTo(x0 + lean * 0.8, y0 + len * 0.5, x0 + lean, y0 + len);
      t.stroke();
    }
    const d = t.getImageData(0, 0, w, h).data;
    fill("grass", (u, v) => {
      const k = (Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))) * 4;
      return d[k + 3] > 90 ? [d[k], d[k + 1], d[k + 2], 255] : [120, 108, 82, 0];
    });
  }

  // wooden grip: u runs from the broken end to the sound end
  const wood = (u, v, x, y, along, across) => {
    let c = mix(WOOD, WOODD, sm(0.52, 0.82, noise(along * 7, across * 26)) * 0.55);
    c = mix(c, WOODP, sm(0.58, 0.85, noise(along * 5 + 31, across * 17 + 8)) * 0.4);
    c = mul(c, 1 + (noise(x / 14, y / 1.6) - 0.5) * 0.17);
    return grain(c, x, y);
  };
  fill("bar", (u, v, x, y) => {
    let c = wood(u, v, x, y, u * 0.7, v);
    c = mix(c, mul(WOODD, 0.95), sm(0.36, 0.5, u) * sm(0.93, 0.78, u) * (0.5 + 0.3 * fbm(x / 26, y / 26)));
    c = mix(c, WOODP, sm(0.9, 0.98, u) * 0.7);
    c = mix(c, mix(WOODP, WOOD, noise(x / 2, y / 9)), sm(0.09, 0.0, u + (noise(y / 5, 3) - 0.5) * 0.08)); // fresh-ish break
    const split = Math.abs(v - 0.3 - (noise(u * 30, 4) - 0.5) * 0.03);
    c = mix(c, mul(WOODD, 0.55), sm(0.022 * sm(0.3, 0.02, u), 0, split) * (u < 0.3 ? 1 : 0));
    return c;
  });

  // tread: cross ribs with a film of rust, one plain dark tone between them
  fill("tread", (u, v, x, y) => {
    const f = (u * 30 + (v - 0.5) * 0.5) % 1;
    const rib = sm(0.02, 0.09, f) * sm(0.56, 0.49, f);
    let top = grain(GREEN, x, y);
    top = rust(top, 0.5 + (fbm(x / 90, y / 60) - 0.5) * 0.5 + sm(0.3, 0.02, Math.min(v, 1 - v)) * 0.3, x, y);
    top = mul(top, 1 + 0.16 * sm(0.07, 0.02, Math.abs(f - 0.11)) - 0.14 * sm(0.07, 0.02, Math.abs(f - 0.47)));
    return mix(GROOVE, top, rib);
  });

  // reel and bed blades: v 0 is the root, v 1 the cutting edge
  fill("blade", (u, v, x, y) => {
    const q = 1 - v; // canvas top is the edge
    let c = grain(STEEL, x, y);
    const n = fbm(x / 110, y / 60), n2 = noise(x / 14, y / 14);
    c = rust(c, sm(0.68, 0.24, q + (n - 0.5) * 0.3 + (n2 - 0.5) * 0.08), x, y);
    c = mix(c, BRIGHT, sm(0.7, 0.86, q));
    return c;
  });

  // long handle: u from the fork to the grip
  fill("pole", (u, v, x, y) => {
    let c = wood(u, v, x, y, u * 3, v);
    c = mix(c, mul(WOODD, 0.95), sm(0.72, 0.95, u + (fbm(x / 30, y / 30) - 0.5) * 0.14) * 0.55);
    c = mix(c, WOODP, sm(0.1, 0.0, u) * 0.4);
    for (const [s0, s1, at] of [[0.02, 0.34, 0.22], [0.5, 0.74, 0.7], [0.12, 0.3, 0.55]]) {
      if (u > s0 && u < s1) {
        const w = 0.02 * Math.sin((Math.PI * (u - s0)) / (s1 - s0));
        c = mix(c, mul(WOODD, 0.6), sm(w, 0, Math.abs(v - at - (noise(u * 40, at * 9) - 0.5) * 0.025)));
      }
    }
    return c;
  });

  // roller: grain along the axle
  fill("roll", (u, v, x, y) => {
    let c = wood(u, v, x, y, u * 1.4, v * 1.8);
    c = mix(c, WOODP, (sm(0.14, 0, u) + sm(0.86, 1, u)) * 0.45);
    c = mix(c, rgb(0x5c4f42), sm(0.45, 0.75, fbm(x / 70, y / 45)) * 0.25);
    for (const [s0, s1, at] of [[0.0, 0.3, 0.16], [0.7, 1.0, 0.45], [0.0, 0.2, 0.68], [0.55, 1, 0.88]]) {
      if (u >= s0 && u <= s1) {
        const w = 0.012 * (s0 === 0 ? 1 - u / s1 : (u - s0) / (s1 - s0));
        c = mix(c, mul(WOODD, 0.6), sm(w, 0, Math.abs(v - at - (noise(u * 30, at * 9) - 0.5) * 0.02)));
      }
    }
    return c;
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */

const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Part {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // a corner: position, normal, area name, u, v (0..1 inside the area, v down)
  tri(a, b, c) {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (f.dot(a.n.clone().add(b.n).add(c.n)) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) {
      this.p.push(q.p.x, q.p.y, q.p.z);
      this.n.push(q.n.x, q.n.y, q.n.z);
      this.t.push(q.t[0], q.t[1]);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  flat(pts, uvs, out) {
    // a flat face: corners in order, with the way it faces
    let n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    if (n.dot(out) < 0) n.negate();
    const q = pts.map((p, i) => ({ p, n, t: uvs[i] }));
    for (let i = 1; i < q.length - 1; i++) this.tri(q[0], q[i], q[i + 1]);
  }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  }
}
const at = (name, u, v) => {
  const [x, y, w, h] = A[name];
  return [(x + u * w) / S, 1 - (y + v * h) / S];
};

// tube along a path, one radius per point. u runs along, v runs round.
function tube(part, path, radii, sides, area, { u0 = 0, u1 = 1, cap0, cap1, jag, phase = 0 } = {}) {
  const rings = [];
  let side = null;
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  path.forEach((c, i) => {
    const d = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    if (!side) side = Math.abs(d.x) > 0.9 ? V(0, 1, 0) : V(1, 0, 0);
    side = side.clone().sub(d.clone().multiplyScalar(side.dot(d))).normalize();
    const other = d.clone().cross(side);
    const ring = [];
    for (let k = 0; k <= sides; k++) {
      const a = phase + (k / sides) * Math.PI * 2;
      const n = side.clone().multiplyScalar(Math.cos(a)).add(other.clone().multiplyScalar(Math.sin(a)));
      const p = c.clone().addScaledVector(n, radii[i]);
      if (jag && i === 0) p.addScaledVector(d, jag[k % sides]);
      ring.push({ p, n, t: at(area, u0 + (u1 - u0) * (len[i] / len[len.length - 1]), k / sides) });
    }
    ring.dir = d;
    rings.push(ring);
  });
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < sides; k++) part.quad(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]);
  const cap = (ring, out, c) => {
    if (!c) return;
    const uv = ring.slice(0, sides).map((_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return at(c[0], c[1] + Math.cos(a) * c[3], c[2] + Math.sin(a) * c[3]);
    });
    part.flat(ring.slice(0, sides).map((q) => q.p), uv, out);
  };
  cap(rings[0], rings[0].dir.clone().negate(), cap0);
  cap(rings[rings.length - 1], rings[rings.length - 1].dir, cap1);
}

const CZ = 0.525, CY = 0.125; // wheel and reel axle

function wheel(mat, s, name) {
  const part = new Part();
  const N = 18, R = CY / Math.cos(Math.PI / N), Ri = 0.099, xo = s * 0.25, xi = s * 0.207;
  const faceUV = (y, z) => at("face", 0.5 - (s * z) / 0.262, 0.5 - y / 0.262);
  const pt = (x, r, a) => V(x, CY + r * Math.sin(a), CZ + r * Math.cos(a));
  const radial = (a) => V(0, Math.sin(a), Math.cos(a));
  for (let i = 0; i < N; i++) {
    // start under the axle, so the tyre rests on a flat
    const a = -Math.PI / 2 + ((i - 0.5) / N) * Math.PI * 2, b = a + (Math.PI * 2) / N;
    const tread = (x, q, v) => ({ p: pt(x, R, q), n: radial(q), t: at("tread", (i + (q === a ? 0 : 1)) / N, v) });
    part.quad(tread(xo, a, 0), tread(xo, b, 0), tread(xi, b, 1), tread(xi, a, 1));
    const face = (r, q) => ({ p: pt(xo, r, q), n: V(s, 0, 0), t: faceUV(r * Math.sin(q), r * Math.cos(q)) });
    part.quad(face(R, a), face(R, b), face(Ri, b), face(Ri, a));
    // dished back of the rim
    const w = Math.abs(xo - xi), h = R - Ri;
    const cone = (x, r, q) => ({
      p: pt(x, r, q),
      n: V(-s * h, 0, 0).addScaledVector(radial(q), -w).normalize(),
      t: faceUV(r * Math.sin(q), r * Math.cos(q)),
    });
    part.quad(cone(xi, R, a), cone(xi, R, b), cone(xo, Ri, b), cone(xo, Ri, a));
  }
  // five cast spokes: a flat face outside, a ridge behind
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i / 5) * Math.PI * 2 + (s > 0 ? 0 : 0.35);
    const t = V(0, Math.cos(a), -Math.sin(a));
    const end = (r, w) => {
      const c = pt(s * 0.245, r, a);
      const back = pt(s * 0.228, r, a);
      return [c.clone().addScaledVector(t, w), c.clone().addScaledVector(t, -w), back];
    };
    const p = end(0.024, 0.014), q = end(0.107, 0.0095);
    const uv = (v) => faceUV(v.y - CY, v.z - CZ);
    const mid = pt(s * 0.238, 0.065, a);
    for (const [j, k] of [[0, 1], [1, 2], [2, 0]]) {
      const pts = [p[j], p[k], q[k], q[j]];
      const out = pts.reduce((m, v) => m.add(v), V(0, 0, 0)).multiplyScalar(0.25).sub(mid);
      out.addScaledVector(radial(a), -out.dot(radial(a)));
      part.flat(pts, pts.map(uv), out);
    }
  }
  // hub, reaching in to the side plate
  const hub = [], hubN = 10;
  for (let k = 0; k <= hubN; k++) {
    const a = (k / hubN) * Math.PI * 2;
    hub.push([0.185, 0.26].map((x) => ({ p: pt(s * x, 0.03, a), n: radial(a), t: faceUV(0.03 * Math.sin(a), 0.03 * Math.cos(a)) })));
  }
  for (let k = 0; k < hubN; k++) part.quad(hub[k][0], hub[k + 1][0], hub[k + 1][1], hub[k][1]);
  const ring = hub.slice(0, hubN).map((q) => q[1].p);
  part.flat(ring, ring.map((p) => faceUV(p.y - CY, p.z - CZ)), V(s, 0, 0));
  return part.mesh(name, mat);
}

function frame(mat) {
  const part = new Part();
  // side plates, drawn in (z, y): nose, shoulder, arm back to the roller
  const out = [[0.578, 0.016], [0.56, 0.158], [0.49, 0.175], [0.287, 0.07], [0.283, 0.02]];
  const uv = ([z, y]) => at("frame", (z - 0.27) / 0.32, 1 - y / 0.185);
  const cz = 0.45, cy = 0.075;
  for (const s of [-1, 1]) {
    const x0 = s * 0.172, x1 = s * 0.186;
    for (const [x, d] of [[x0, -s], [x1, s]]) part.flat(out.map(([z, y]) => V(x, y, z)), out.map(uv), V(d, 0, 0));
    out.forEach((a, i) => {
      const b = out[(i + 1) % out.length];
      const n = V(0, -(b[0] - a[0]), b[1] - a[1]);
      if (n.y * ((a[1] + b[1]) / 2 - cy) + n.z * ((a[0] + b[0]) / 2 - cz) < 0) n.negate();
      part.flat([V(x0, a[1], a[0]), V(x1, a[1], a[0]), V(x1, b[1], b[0]), V(x0, b[1], b[0])],
        [uv(a), uv(a), uv(b), uv(b)], n);
    });
  }
  // fixed bottom blade, a flat bar with its edge to the back
  const sec = [[0.562, 0.018], [0.566, 0.03], [0.496, 0.033], [0.492, 0.027]]; // z, y
  const vs = [0.75, 0.55, 0.05, 0.15];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = sec[i], b = sec[j];
    const n = V(0, (a[1] + b[1]) / 2 - 0.027, ((a[0] + b[0]) / 2 - 0.53) * 0.12);
    part.flat([V(-0.174, a[1], a[0]), V(0.174, a[1], a[0]), V(0.174, b[1], b[0]), V(-0.174, b[1], b[0])],
      [at("blade", 0.05, 1 - vs[i]), at("blade", 0.6, 1 - vs[i]), at("blade", 0.6, 1 - vs[j]), at("blade", 0.05, 1 - vs[j])], n);
  }
  return part.mesh("frame", mat);
}

function roller(mat) {
  const part = new Part();
  const r = 0.042, sides = 10, phase = Math.PI / sides;
  const y = r * Math.cos(Math.PI / sides);
  tube(part, [V(-0.172, y, 0.305), V(0.172, y, 0.305)], [r, r], sides, "roll",
    { phase, cap0: ["end", 0.5, 0.5, 0.48], cap1: ["end", 0.5, 0.5, 0.48] });
  return part.mesh("roller", mat);
}

function reel(mat) {
  const part = new Part();
  const X = 0.166, R = 0.093, depth = 0.025, twist = 1.75, seg = 6;
  const phi = (k, u) => 0.12 + (k / 5) * Math.PI * 2 + twist * (u - 0.5);
  for (let k = 0; k < 5; k++) {
    const sect = [];
    for (let i = 0; i <= seg; i++) {
      const u = i / seg;
      let r = R, a = phi(k, u), x = -X + 2 * X * u;
      if (k === 0) {
        // this one caught a stone: its right end is torn out and curled forward
        const w = Math.max(0, (u - 0.32) / 0.68);
        r += 0.098 * Math.pow(w, 1.6);
        a += 0.3 * w * w;
        x -= 0.022 * w * w;
      }
      const er = V(0, Math.sin(a), Math.cos(a)), et = V(0, Math.cos(a), -Math.sin(a));
      const c = V(x, CY, CZ);
      sect.push([
        c.clone().addScaledVector(er, r - depth).addScaledVector(et, -0.0045),
        c.clone().addScaledVector(er, r),
        c.clone().addScaledVector(er, r - depth).addScaledVector(et, 0.0045),
      ]);
    }
    const u0 = k * 0.09;
    const mid = (i) => sect[i][0].clone().add(sect[i][1]).add(sect[i][2]).divideScalar(3);
    for (const [j, l, v0, v1] of [[0, 1, 0, 1], [1, 2, 1, 0], [2, 0, 0.3, 0.4]]) {
      const nrm = sect.map((s, i) => {
        const along = sect[Math.min(i + 1, seg)][j].clone().sub(sect[Math.max(i - 1, 0)][j]);
        const n = s[l].clone().sub(s[j]).cross(along).normalize();
        if (n.dot(s[j].clone().add(s[l]).multiplyScalar(0.5).sub(mid(i))) < 0) n.negate();
        return n;
      });
      for (let i = 0; i < seg; i++) {
        const q = (ii, c, v) => ({ p: sect[ii][c], n: nrm[ii], t: at("blade", u0 + (ii / seg) * 0.6, 1 - v) });
        part.quad(q(i, j, v0), q(i, l, v1), q(i + 1, l, v1), q(i + 1, j, v0));
      }
    }
    for (const i of [0, seg])
      part.flat(sect[i], [at("blade", u0, 0.9), at("blade", u0 + 0.02, 0.1), at("blade", u0 + 0.04, 0.9)], V(i ? 1 : -1, 0, 0));
    // the arms that carry the blade at each end
    for (const x of [-0.156, 0.156]) {
      const u = (x + X) / (2 * X), a = phi(k, u);
      // the torn end has left its arm short
      const r = k === 0 && x > 0 ? R - 0.034 : R - depth + 0.004;
      const er = V(0, Math.sin(a), Math.cos(a)), et = V(0, Math.cos(a), -Math.sin(a));
      const end = (rr, w) => {
        const c = V(x, CY, CZ).addScaledVector(er, rr);
        return [c.clone().addScaledVector(et, -w), c.clone().addScaledVector(et, w), c.clone().add(V(Math.sign(x) * 0.008, 0, 0))];
      };
      const p = end(0.006, 0.01), q = end(r, 0.0065);
      for (const [j, l] of [[0, 1], [1, 2], [2, 0]]) {
        const pts = [p[j], p[l], q[l], q[j]];
        const out = pts.reduce((m, v) => m.add(v), V(0, 0, 0)).multiplyScalar(0.25)
          .sub(V(x + Math.sign(x) * 0.003, CY, CZ).addScaledVector(er, r / 2));
        out.addScaledVector(er, -out.dot(er));
        part.flat(pts, [at("iron", 0.1, 0.2), at("iron", 0.1, 0.5), at("iron", 0.9, 0.5), at("iron", 0.9, 0.2)], out);
      }
    }
  }
  tube(part, [V(-0.174, CY, CZ), V(0.174, CY, CZ)], [0.012, 0.012], 4, "iron", { phase: Math.PI / 4 });
  return part.mesh("reel", mat);
}

function handle(mat) {
  const group = new THREE.Group();
  group.name = "handle";
  const P = V(0, 0.15, 0.462), G = V(0, 0.977, -0.628);
  const on = (t, x) => P.clone().lerp(G, t).setX(x);
  const fork = new Part();
  const axis = G.clone().sub(P).normalize();
  for (const s of [-1, 1]) {
    const a = on(-0.012, s * 0.194), knee = on(0.17, s * 0.194), b = on(0.385, s * 0.013);
    const from = knee.clone().lerp(a, 0.4), to = knee.clone().lerp(b, 0.32);
    const bend = new THREE.QuadraticBezierCurve3(from, knee, to).getPoints(4);
    const path = [a, ...bend, b];
    tube(fork, path, path.map(() => 0.0098), 4, "paint", { cap0: ["paint", 0.5, 0.5, 0.3] });
  }
  // socket that takes the two iron arms and the pole
  const J = on(0.385, 0);
  tube(fork, [J.clone().addScaledVector(axis, -0.04), J.clone().addScaledVector(axis, 0.065)], [0.03, 0.024], 6, "iron",
    { cap0: ["iron", 0.5, 0.5, 0.4], cap1: ["iron", 0.5, 0.5, 0.4] });
  group.add(fork.mesh("fork", mat));

  const pole = new Part();
  tube(pole, [J.clone().addScaledVector(axis, 0.05), G.clone()], [0.021, 0.0185], 8, "pole");
  group.add(pole.mesh("pole", mat));

  // crossbar: the left side has snapped off short
  const bar = new Part();
  const x = [-0.066, 0.004, 0.234, 0.248];
  tube(bar, x.map((v) => V(v, G.y, G.z)), [0.0195, 0.027, 0.0215, 0.0135], 8, "bar", {
    jag: [0.012, -0.018, 0.004, -0.008, 0.02, -0.004, 0.008, -0.016],
    cap0: ["bar", 0.04, 0.5, 0.03],
    cap1: ["bar", 0.96, 0.5, 0.035],
  });
  group.add(bar.mesh("grip", mat));
  return group;
}

function grass(mat) {
  const part = new Part();
  for (const s of [-1, 1]) {
    // a thin wrap round the axle, just inside the arms
    const N = 6, ring = [];
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2 + (s > 0 ? 0.4 : 0);
      const n = V(0, Math.sin(a), Math.cos(a));
      const lump = [1, 1.25, 0.95, 1.15, 0.9, 1.3, 1.05, 0.9][k % N];
      ring.push([
        { p: V(s * 0.163, CY, CZ).addScaledVector(n, 0.025 * lump), n, t: at("grass", 0.02, k / N) },
        { p: V(s * 0.112, CY, CZ).addScaledVector(n, 0.019 * lump), n, t: at("grass", 0.98, k / N) },
      ]);
    }
    for (let k = 0; k < N; k++) part.quad(ring[k][0], ring[k + 1][0], ring[k + 1][1], ring[k][1]);
    // loose stalks hanging and poking out of the wrap
    const stalks = s > 0
      ? [[0.4, 0.085, 0.01], [2.4, 0.07, -0.028], [4.4, 0.08, -0.01], [5.6, 0.065, -0.035]]
      : [[1.0, 0.075, 0.02], [3.0, 0.065, 0.035], [4.8, 0.085, 0.012], [5.9, 0.06, 0.03]];
    for (const [a, len, dx] of stalks) {
      const er = V(0, Math.sin(a), Math.cos(a)), et = V(0, Math.cos(a), -Math.sin(a));
      const root = V(s * 0.142, CY, CZ).addScaledVector(er, 0.018);
      const mid = root.clone().addScaledVector(er, len * 0.45).addScaledVector(et, len * 0.3);
      mid.x += dx * 0.4;
      const tip = root.clone().addScaledVector(er, len * 0.65).addScaledVector(et, len * 0.8);
      tip.x += dx;
      tip.y = Math.max(0.012, tip.y - 0.015);
      // solid straw colour: a stalk's inside in the grass area
      const c = at("end", 0.75, 0.3);
      const n = V(s, 0.3, 0.3).normalize();
      const w = V(0, er.y, er.z).multiplyScalar(0.0032);
      const q = (p) => ({ p, n, t: c });
      part.quad(q(root.clone().add(w)), q(mid.clone().addScaledVector(w, 0.8)), q(mid.clone().addScaledVector(w, -0.8)), q(root.clone().sub(w)));
      part.tri(q(mid.clone().addScaledVector(w, 0.8)), q(tip), q(mid.clone().addScaledVector(w, -0.8)));
    }
  }
  return part.mesh("grass", mat);
}

export default function make() {
  seed = 7;
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.15, alphaTest: 0.5, side: THREE.DoubleSide });
  const mower = new THREE.Group();
  mower.name = "reel_mower";
  mower.add(
    wheel(mat, -1, "wheel_left"),
    wheel(mat, 1, "wheel_right"),
    frame(mat),
    reel(mat),
    roller(mat),
    handle(mat),
    grass(mat),
  );
  mower.rotation.y = THREE.MathUtils.degToRad(15);
  const root = new THREE.Group();
  root.add(mower);
  return root;
}
