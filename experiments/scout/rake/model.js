// Bow garden rake, lying with its tines up. Metres, Y up.
// Built along X (head at +X), then turned about 15 degrees and centred.
import * as THREE from "three";

const S = 512;                       // texture size
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- texture ----------
// Each area is [x, y, w, h] in pixels, with clear space between them.
const AREA = {
  handle:   [4, 4, 504, 88],
  barTop:   [4, 104, 504, 24],
  barFront: [4, 138, 504, 40],
  barBack:  [4, 188, 504, 40],
  barUnder: [4, 238, 504, 20],
  bow:      [4, 270, 504, 36],
  socket:   [4, 320, 200, 64],
  tine:     [220, 320, 288, 128],    // four variants side by side
  endgrain: [4, 400, 64, 64],
  brk:      [84, 400, 32, 32],
  barEnd:   [132, 400, 32, 40],
};

function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s = 0) =>
  noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.29 + noise(x * 5.1, y * 5.1, s + 2) * 0.16;
const clamp = (v) => Math.max(0, Math.min(1, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const STEEL = hex(0x63615c), STEEL_W = hex(0x76736c), RED = hex(0x63332b), RED_F = hex(0x6a473d),
  RUST = hex(0x55402f), RUST_D = hex(0x45342a), SOIL = hex(0x64574a), SOIL_L = hex(0x7d6e5b),
  WOOD = hex(0x766c5f), WOOD_P = hex(0x8b8173), WOOD_D = hex(0x544940), CRACK = hex(0x2f2620);

// Dull steel under faded brick paint. keep: how much paint survives (0..1).
function painted(a, b, keep, seed) {
  let c = shade(STEEL, 0.96 + 0.09 * fbm(a * 30, b * 60, seed));
  const n = fbm(a * 13, b * 30, seed + 7) + (fbm(a * 150, b * 150, seed + 9) - 0.5) * 0.34;
  const p = step(-0.11, 0.09, n - (1 - keep) + 0.02) * 0.95;
  const red = mix(RED, RED_F, step(0.35, 0.75, fbm(a * 14, b * 30, seed + 11)));
  c = mix(c, red, p);
  return c;
}
function rusted(c, amount, a, b, seed) {
  const n = fbm(a * 110, b * 110, seed);
  const k = clamp(amount + (n - 0.5) * 0.9) * step(0.02, 0.2, amount);
  return mix(c, mix(RUST, RUST_D, step(0.45, 0.8, fbm(a * 260, b * 260, seed + 3))), k * 0.94);
}
function soiled(c, amount, a, b, seed) {
  const n = fbm(a * 45, b * 90, seed);
  const k = clamp(amount * 1.15 + (n - 0.55) * 1.3) * step(0.0, 0.2, amount);
  const crumb = noise(a * 380, b * 380, seed + 5);
  const soil = shade(mix(SOIL, SOIL_L, step(0.4, 0.8, fbm(a * 120, b * 120, seed + 6))), 0.9 + 0.2 * crumb);
  return mix(c, soil, k);
}

const HANDLE_LEN = 1.238, BAR_W = 0.4;

const PAINTERS = {
  // u: socket to butt, v: round the handle (0 underneath, 0.5 on top)
  handle(u, v) {
    const s = u * HANDLE_LEN, around = v * 0.097;
    const g1 = noise(s * 9, v * 34, 21), g2 = noise(s * 28, v * 80, 22), slow = fbm(s * 5, around * 18, 23);
    let c = shade(WOOD, 0.9 + 0.2 * slow);
    c = mix(c, WOOD_D, step(0.55, 0.9, g1) * 0.55 + step(0.62, 0.92, g2) * 0.3);
    c = mix(c, WOOD_P, step(0.58, 0.9, noise(s * 7, v * 22, 24)) * 0.4);
    // paler at the ends, darker and smoother where the hands were
    const pale = Math.max(1 - step(0.02, 0.16, s), step(HANDLE_LEN - 0.14, HANDLE_LEN - 0.01, s));
    c = mix(c, WOOD_P, pale * 0.55);
    const grip = Math.max(step(0.5, 0.6, s) * (1 - step(0.72, 0.84, s)),
      step(0.92, 1.02, s) * (1 - step(1.12, 1.2, s)));
    c = mix(c, mix(WOOD_D, shade(c, 0.85), 0.5), grip * (0.55 + 0.3 * fbm(s * 22, around * 40, 25)));
    // the crack: opens at the socket, runs with the grain and thins to nothing
    const crack = (s0, len, v0, wid, seed, drift) => {
      const t = (s - s0) / len;
      if (t < 0 || t > 1) return;
      const mid = v0 + drift * t + (noise(s * 22, 0, seed) - 0.5) * 0.022 + (noise(s * 120, 0, seed + 1) - 0.5) * 0.012;
      const w = wid * Math.pow(1 - t, 0.8), d = (v - mid) * 0.097;
      c = mix(c, WOOD_P, (1 - step(w, w + 0.0035, Math.abs(d - w - 0.0012))) * 0.6 * (1 - t));
      c = mix(c, CRACK, 1 - step(w * 0.6, w + 0.0008, Math.abs(d)));
    };
    crack(0, 0.28, 0.41, 0.0033, 31, 0.07);
    crack(0.012, 0.12, 0.53, 0.0013, 35, 0.035);
    // small splits at the butt
    for (const [v0, len] of [[0.42, 0.09], [0.68, 0.055]]) {
      const t = (HANDLE_LEN - s) / len;
      if (t >= 0 && t <= 1) {
        const d = Math.abs(v - v0 - (noise(s * 60, v0 * 9, 37) - 0.5) * 0.035) * 0.097;
        c = mix(c, CRACK, (1 - step(0.0004, 0.0018 * (1 - t) + 0.0005, d)) * 0.85 * (1 - t * 0.6));
      }
    }
    return c;
  },
  // u: along the bar, v: 0 to 1 across it (handle side to outer side)
  barTop(u, v) {
    const z = u * BAR_W, y = v * 0.012;
    let c = painted(z, y, 0.6, 41);
    c = mix(c, STEEL_W, (1 - step(0.02, 0.22, Math.min(v, 1 - v))) * 0.7);
    // rust round the tine roots, one ragged band
    const root = Math.abs((((u * BAR_W - 0.007) / 0.02969) % 1 + 1) % 1 - 0.5) * 2;
    c = rusted(c, 0.45 + 0.35 * step(0.3, 1, root), z, y, 42);
    c = soiled(c, step(0.56, 0.78, fbm(z * 16, 3, 43)) * 0.75, z, y, 44);
    return c;
  },
  // v: 0 top edge, 1 on the ground
  barFront(u, v) { return barFace(u, v, 51); },
  barBack(u, v) { return barFace(u, v, 61); },
  barUnder(u, v) {
    const z = u * BAR_W, y = v * 0.012;
    return soiled(painted(z, y, 0.35, 71), 0.8, z, y, 72);
  },
  // u: bar end to socket
  bow(u, v) {
    const s = u * 0.27, a = v * 0.041;
    let c = painted(s, a, 0.55, 81);
    c = rusted(c, (1 - step(0.008, 0.055, s)) * 0.85, s, a, 82);
    c = rusted(c, step(0.215, 0.268, s) * 0.8, s, a, 83);
    c = soiled(c, (1 - step(0.0, 0.045, s)) * 0.7, s, a, 84);
    return c;
  },
  // u: front to back of the socket
  socket(u, v) {
    const s = u * 0.115, a = v * 0.11;
    let c = painted(s, a, 0.56, 91);
    c = rusted(c, (1 - step(0.004, 0.028, s)) * 0.85, s, a, 92);
    c = rusted(c, step(0.085, 0.112, s) * 0.8, s, a, 93);
    // lip seam near the back
    if (s > 0.096 && s < 0.099) c = shade(c, 0.7);
    else if (s >= 0.099 && s < 0.102) c = mix(c, STEEL_W, 0.5);
    return c;
  },
  // v: 0 point, 1 root
  tine(u, v) {
    const i = Math.floor(u * 4), f = u * 4 - i;
    const s = (1 - v) * 0.066, a = (i + f) * 0.04;
    let c = shade(STEEL, 0.95 + 0.12 * fbm(a * 90, s * 60, 101));
    c = mix(c, STEEL_W, step(0.044, 0.064, s) * 0.35);
    c = mix(c, RED, step(0.56, 0.68, fbm(a * 55, s * 45, 102)) * (1 - step(0.03, 0.05, s)) * 0.85);
    c = rusted(c, 1.05 * (1 - step(0.012, 0.04, s)), a, s, 103);
    return c;
  },
  endgrain(u, v) {
    const dx = u - 0.56, dy = v - 0.47, r = Math.hypot(dx, dy);
    let c = shade(WOOD_P, 0.86 + 0.18 * fbm(u * 9, v * 9, 111));
    c = mix(c, WOOD_D, step(0.55, 0.95, Math.sin(r * 46 + fbm(u * 5, v * 5, 112) * 5) * 0.5 + 0.5) * 0.45);
    const t = clamp(r / 0.48);
    if (dy < 0) c = mix(c, CRACK, (1 - step(0.005, 0.05 * t + 0.006, Math.abs(dx + dy * 0.18))) * 0.8);
    return c;
  },
  brk(u, v) {
    return mix(shade(STEEL_W, 0.93 + 0.1 * noise(u * 7, v * 7, 121)), RUST, 0.25 + 0.5 * fbm(u * 3, v * 3, 122));
  },
  barEnd(u, v) {
    const a = u * 0.012, b = v * 0.024;
    let c = rusted(painted(a, b, 0.5, 131), 0.4, a, b, 132);
    return soiled(c, step(0.35, 1, v), a, b, 133);
  },
};

function barFace(u, v, seed) {
  const z = u * BAR_W, y = v * 0.024;
  let c = painted(z, y, 0.65, seed);
  // paint worn off the top edge: a thin soft strip of steel
  c = mix(c, STEEL_W, (1 - step(0.04, 0.16, v + (noise(z * 90, 1, seed + 2) - 0.5) * 0.12)) * 0.85);
  c = rusted(c, (1 - step(0.1, 0.45, v)) * 0.6 * step(0.3, 0.6, fbm(z * 22, 0, seed + 3)), z, y, seed + 4);
  c = soiled(c, step(0.2, 0.9, v + (fbm(z * 20, 2, seed + 5) - 0.5) * 0.7), z, y, seed + 6);
  return c;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  g.fillStyle = "#63615c";
  g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S), d = img.data, PAD = 4;
  for (const [name, [x, y, w, h]] of Object.entries(AREA)) {
    for (let py = Math.max(0, y - PAD); py < Math.min(S, y + h + PAD); py++) {
      for (let px = Math.max(0, x - PAD); px < Math.min(S, x + w + PAD); px++) {
        const u = clamp((px + 0.5 - x) / w), v = clamp((py + 0.5 - y) / h);
        const c = PAINTERS[name](Math.min(u, 0.9999), v);
        const grain = 1 + (noise(px * 0.7, py * 0.7, 5) - 0.5) * 0.09 + (hash(px, py, 6) - 0.5) * 0.05;
        const i = (py * S + px) * 4;
        d[i] = c[0] * grain; d[i + 1] = c[1] * grain; d[i + 2] = c[2] * grain; d[i + 3] = 255;
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// pixel position inside an area, as a uv
const uv = (name, u, v) => {
  const [x, y, w, h] = AREA[name];
  return [(x + u * w) / S, 1 - (y + v * h) / S];
};

// ---------- geometry ----------
function builder() {
  const P = [], N = [], T = [];
  // corners are {p, t, n?}; "out" is a rough outward direction that fixes the winding
  function tri(a, b, c, out) {
    const f = V(0, 0, 0).subVectors(b.p, a.p).cross(V(0, 0, 0).subVectors(c.p, a.p)).normalize();
    if (f.dot(out) < 0) { [b, c] = [c, b]; f.negate(); }
    for (const q of [a, b, c]) {
      P.push(q.p.x, q.p.y, q.p.z);
      const n = q.n || f;
      N.push(n.x, n.y, n.z);
      T.push(q.t[0], q.t[1]);
    }
  }
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };
  function geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2));
    return geo;
  }
  return { tri, quad, geometry };
}

// round tube: rings of {c, tan, r, u}; every ring starts underneath
function tube(B, rings, sides, area) {
  const made = rings.map(({ c, tan, r, u }) => {
    const side = V(0, 1, 0).cross(tan).normalize();
    const up = tan.clone().cross(side).normalize();
    const out = [];
    for (let k = 0; k <= sides; k++) {
      const a = -Math.PI / 2 + (k % sides) / sides * Math.PI * 2;
      const n = up.clone().multiplyScalar(Math.sin(a)).addScaledVector(side, Math.cos(a));
      out.push({ p: c.clone().addScaledVector(n, r), n, t: uv(area, u, k / sides), c });
    }
    return out;
  });
  for (let i = 0; i + 1 < made.length; i++) {
    for (let k = 0; k < sides; k++) {
      const a = made[i][k], b = made[i][k + 1], c = made[i + 1][k + 1], d = made[i + 1][k];
      const out = a.n.clone().add(b.n).add(c.n).add(d.n);
      B.quad(a, b, c, d, out);
    }
  }
  return made;
}

// flat end on a ring, without a centre point
function cap(B, ring, out, area, box) {
  const n = ring.length - 1;
  const at = (k) => {
    const a = -Math.PI / 2 + k / n * Math.PI * 2;
    return { p: ring[k].p, t: uv(area, box[0] + box[2] * 0.5 * Math.cos(a), box[1] + box[3] * 0.5 * Math.sin(a)) };
  };
  for (let k = 1; k + 1 < n; k++) B.tri(at(0), at(k), at(k + 1), out);
}

export default function make() {
  const map = makeTexture();
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.3 });
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  steel.name = "steel";
  wood.name = "wood";
  const H = builder(), W = builder();

  // ----- the flat bar, resting on its back -----
  const X0 = 0.762, X1 = 0.775, YB = 0, YT = 0.025, Z = 0.2;
  const XM = (X0 + X1) / 2;
  const face = (pts, area, uvs, out) =>
    H.quad(...pts.map((p, i) => ({ p: V(...p), t: uv(area, ...uvs[i]) })), V(...out));
  face([[X0, YT, -Z], [X1, YT, -Z], [X1, YT, Z], [X0, YT, Z]], "barTop", [[0, 0], [0, 1], [1, 1], [1, 0]], [0, 1, 0]);
  face([[X1, YT, -Z], [X1, YB, -Z], [X1, YB, Z], [X1, YT, Z]], "barFront", [[1, 0], [1, 1], [0, 1], [0, 0]], [1, 0, 0]);
  face([[X0, YT, -Z], [X0, YB, -Z], [X0, YB, Z], [X0, YT, Z]], "barBack", [[0, 0], [0, 1], [1, 1], [1, 0]], [-1, 0, 0]);
  face([[X0, YB, -Z], [X1, YB, -Z], [X1, YB, Z], [X0, YB, Z]], "barUnder", [[0, 0], [0, 1], [1, 1], [1, 0]], [0, -1, 0]);
  for (const s of [-1, 1]) {
    face([[X0, YT, s * Z], [X0, YB, s * Z], [X1, YB, s * Z], [X1, YT, s * Z]], "barEnd",
      [[0, 0], [0, 1], [1, 1], [1, 0]], [0, 0, s]);
  }

  // ----- fourteen tines, curving back towards the handle -----
  const PITCH = 0.02969, FIRST = -PITCH * 6.5;
  const GONE = [8, 9, 10];
  const BENT = { 3: -0.034, 11: 0.03 };
  const square = (x, y, z, hx, hz) =>
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => V(x + a * hx, y, z + b * hz));
  for (let i = 0; i < 14; i++) {
    const z = FIRST + i * PITCH, slot = i % 4;
    const tu = (k) => (slot + 0.04 + 0.92 * (k / 4)) / 4;
    const band = (lo, hi, vlo, vhi) => {
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        const mid = lo[k].clone().add(lo[j]).add(hi[k]).add(hi[j]).multiplyScalar(0.25);
        const axis = lo[0].clone().add(lo[2]).add(hi[0]).add(hi[2]).multiplyScalar(0.25);
        H.quad(
          { p: lo[k], t: uv("tine", tu(k), vlo) }, { p: lo[j], t: uv("tine", tu(k + 1), vlo) },
          { p: hi[j], t: uv("tine", tu(k + 1), vhi) }, { p: hi[k], t: uv("tine", tu(k), vhi) },
          mid.sub(axis));
      }
    };
    const root = square(XM, YT, z, 0.0062, 0.0056);
    if (GONE.includes(i)) {
      // snapped just above the bar, each at its own slant
      const h = [0.008, 0.005, 0.009][GONE.indexOf(i)];
      const stump = square(XM - 0.001, YT + h, z, 0.0056, 0.005);
      stump[0].y += 0.006; stump[1].y -= 0.001; stump[2].y -= 0.003; stump[3].y += 0.001;
      band(root, stump, 1, 1 - h / 0.066);
      H.quad(...stump.map((p, k) => ({ p, t: uv("brk", [1, 0, 0, 1][k], [1, 1, 0, 0][k]) })), V(0, 1, 0));
      continue;
    }
    const bend = BENT[i] || 0;
    const mid = square(XM - 0.0045, YT + 0.036 - Math.abs(bend) * 0.12, z + bend * 0.3, 0.0044, 0.004);
    const tip = V(XM - 0.02, YT + 0.066 - Math.abs(bend) * 0.45, z + bend);
    band(root, mid, 1, 0.46);
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      const out = mid[k].clone().add(mid[j]).multiplyScalar(0.5).sub(V(XM - 0.0045, mid[k].y, z + bend * 0.3));
      H.tri(
        { p: mid[k], t: uv("tine", tu(k), 0.46) }, { p: mid[j], t: uv("tine", tu(k + 1), 0.46) },
        { p: tip, t: uv("tine", tu(k + 0.5), 0.02) }, out);
    }
  }

  // ----- two bows, from the bar's ends into the socket -----
  const SOCKET_D = 0.187;                       // distance behind the bar
  const yAxis = (x) => 0.0165 + (x + 0.768) / (0.575 + 0.768) * 0.0075;
  const path = [[0, 0.1915], [0.035, 0.19], [0.07, 0.175], [0.101, 0.145], [0.126, 0.104], [0.146, 0.062], [0.165, 0.029], [SOCKET_D, 0.0085]];
  for (const s of [-1, 1]) {
    const pts = path.map(([d, z]) => {
      const k = d / SOCKET_D;
      return V(X0 - d, 0.0125 + (yAxis(X0 - SOCKET_D) - 0.0125) * k, s * z);
    });
    let run = 0;
    const lens = pts.map((p, i) => (run += i ? p.distanceTo(pts[i - 1]) : 0));
    tube(H, pts.map((c, i) => {
      const tan = i === 0 ? V(-1, 0, 0)
        : pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[i - 1]).normalize();
      return { c, tan, r: 0.0072, u: lens[i] / run };
    }), 5, "bow");
  }

  // ----- socket -----
  const axisDir = V(-1.343, -0.0075, 0).normalize();
  const on = (x) => V(x, yAxis(x), 0);
  const xs = X0 - SOCKET_D;                     // mouth, where the bows meet
  const HR = 0.0158;                            // handle radius
  const sock = tube(H, [
    { c: on(xs), tan: axisDir, r: 0.0165, u: 0 },
    { c: on(xs - 0.028), tan: axisDir, r: 0.0205, u: 0.25 },
    { c: on(xs - 0.112), tan: axisDir, r: 0.019, u: 0.95 },
  ], 10, "socket");
  cap(H, sock[0], V(1, 0, 0), "socket", [0.1, 0.5, 0.12, 0.6]);
  // the lip round the handle
  const lipIn = tube(builder(), [{ c: on(xs - 0.112), tan: axisDir, r: HR, u: 1 }], 10, "socket")[0];
  const lipOut = sock[2];
  for (let k = 0; k < 10; k++) {
    const q = (o, u) => ({ p: o.p, t: uv("socket", u, k / 10) });
    H.quad(q(lipOut[k], 0.93), q(lipOut[k + 1], 0.93), q(lipIn[k + 1], 0.99), q(lipIn[k], 0.99), V(-1, 0, 0));
  }

  // ----- handle -----
  const xa = xs - 0.112, xb = -0.775;
  const uAt = (x) => (xa - x) / (xa - xb);
  const han = tube(W, [
    { c: on(xa), tan: axisDir, r: HR, u: 0 },
    { c: on(-0.766), tan: axisDir, r: HR + 0.0004, u: uAt(-0.766) },
    { c: V(xb, yAxis(-0.766), 0), tan: axisDir, r: 0.0122, u: 1 },
  ], 10, "handle");
  cap(W, han[2], V(-1, 0, 0), "endgrain", [0.5, 0.5, 0.96, 0.96]);

  // ----- turn, settle and centre -----
  const group = new THREE.Group();
  group.name = "rake";
  const head = new THREE.Mesh(H.geometry(), steel);
  head.name = "head";
  const handle = new THREE.Mesh(W.geometry(), wood);
  handle.name = "handle";
  const box = new THREE.Box3();
  for (const m of [head, handle]) {
    m.geometry.rotateY(-THREE.MathUtils.degToRad(15));
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const c = box.getCenter(V(0, 0, 0));
  for (const m of [head, handle]) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
  return group;
}
