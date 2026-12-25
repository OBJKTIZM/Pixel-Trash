import * as THREE from "three";

// Toy xylophone, found as junk. Built in millimetres, returned in metres.
// X: long axis (big end at -X), Y: up, Z: front.

const BAR_W = 30, BAR_T = 5, PITCH = 36.5, DECK = 32;
const barX = (i) => -127.75 + i * PITCH;
const barL = (i) => 150 - 8 * i;
const pinZ = (i) => barL(i) / 2 - 15;
const railZ = (x) => pinZ((x - barX(0)) / PITCH); // rails run under the pins
const GONE = 5, LOOSE = 6;
const BARS = [0, 1, 2, 3, 4, 6, 7];
const PAINT = [[143, 78, 69], [166, 144, 94], [116, 130, 108], [102, 120, 138], [118, 104, 122], null, [166, 144, 94], [116, 130, 108]];
// depth of the worn band at each end (-Z, +Z), in mm: heavy in a few places only
const WEAR = [[10, 19], [3.5, 8], [7, 2.5], [4, 16], [8, 3], null, [4, 13], [12, 4]];

/* ---------- texture ---------- */

function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s = 0) { // -1..1
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return (a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy) * 2 - 1;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.6 + noise(x * 2.3, y * 2.3, s + 1) * 0.28 + noise(x * 5.1, y * 5.1, s + 2) * 0.16;
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const DUST = [164, 161, 154], DIRT = [66, 58, 50], STEEL = [112, 109, 103], RUST = [99, 72, 53], RUST_D = [74, 56, 44];
const WOOD = [118, 103, 88], WOOD_PALE = [145, 128, 105], BEATER = [151, 131, 108];

// atlas layout, pixels
const BAR_PX = 2.2, BAR_X0 = 5, BAR_ROW = 73;
const RT = { front: 342, back: 374, w: 28 };
const RS = { x: 406, w: 40 };
const RAIL_PY = 504 / 298;
const EB = { x: 453, w: 58, y: 4, k: 1.65 };
const ST = { x: 454, w: 24, y: 282, h: 226 };
const BL = { x: 482, w: 28, y: 282, h: 96 };
const PN = { x: 497, y: 420, r: 12 };

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const img = g.createImageData(512, 512);
  const D = img.data;
  const fill = (x0, y0, w, h, fn) => {
    for (let y = Math.max(0, y0); y < Math.min(512, y0 + h); y++)
      for (let x = Math.max(0, x0); x < Math.min(512, x0 + w); x++) {
        const grain = 1 + 0.035 * noise(x * 0.75, y * 0.75, 91) + 0.022 * (hash(x, y, 17) - 0.5) * 2;
        const col = mul(fn(x + 0.5, y + 0.5), grain);
        const o = (y * 512 + x) * 4;
        D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255;
      }
  };
  fill(0, 0, 512, 512, () => WOOD);

  // enamel bars
  BARS.forEach((i, k) => {
    const L = barL(i), y0 = k * BAR_ROW;
    fill(0, y0, 340, BAR_ROW, (px, py) => {
      const z = Math.min(L, Math.max(0, (px - BAR_X0) / BAR_PX));   // along the bar
      const t = Math.min(BAR_W, Math.max(0, (py - y0 - 3.5) / BAR_PX)); // across it
      const s = 100 + i * 7;
      let col = mul(PAINT[i], 0.82); // the stage lights flat tops up to about the named tone
      // slow sun fade: chalkier toward the front end and the crown
      const fade = 0.02 + 0.05 * (z / L) + 0.08 * fbm(z / 45, t / 24, s);
      col = mix(col, [122, 118, 111], Math.max(0, fade));
      col = mix(col, [112, 109, 103], 0.14 + 0.07 * fbm(z / 30, t / 18, s + 2)); // thin grey haze
      col = mix(col, DIRT, 0.07 + 0.05 * fbm(z / 22, t / 15, s + 5));
      col = mul(col, 1 + 0.045 * fbm(z / 17, t / 13, s + 3));
      const edge = Math.min(t, BAR_W - t);
      col = mix(col, DUST, (1 - step(0, 5, edge)) * (0.2 + 0.08 * noise(z / 9, t, s + 4)));
      col = mix(col, mul(col, 1.1), (1 - step(0.3, 1.5, Math.abs(edge - 1.3))) * 0.45); // eased edge
      // pin holes: soft shade under each head
      for (const pz of [15, L - 15]) {
        const r = Math.hypot(z - pz, t - BAR_W / 2);
        col = mix(col, DIRT, (1 - step(2.8, 6.2, r)) * 0.5);
      }
      if (i === LOOSE) col = mix(col, [48, 42, 37], 1 - step(1.5, 2.3, Math.hypot(z - (L - 15), t - BAR_W / 2)));
      // ends: enamel chipped to steel, brown rust from the edge inward
      const end = z < L / 2 ? 0 : 1;
      const d = end ? L - z : z;
      const q = s + 10 + end * 5;
      const w = WEAR[i][end];
      const corner = 1 + 0.45 * (1 - step(0, 9, edge));
      const chip = Math.max(2.4, w * corner * (0.85 + 0.55 * fbm(t / 7.5, d / 11, q))) + 1.5 * noise(t / 2.2, d / 2.2, q + 3);
      col = mix(col, [118, 90, 68], (1 - step(chip, chip + 6, d)) * 0.3);         // stain creeping in
      col = mix(col, mul(PAINT[i], 0.56), (1 - step(chip + 0.2, chip + 1.8, d)) * 0.4); // lip of the chip
      const steel = mul(STEEL, 1 + 0.08 * fbm(t / 4, d / 4, q + 4));
      col = mix(col, steel, 1 - step(chip - 0.9, chip + 0.9, d));
      const rl = chip * (0.6 + 0.02 * Math.min(12, w) + 0.25 * fbm(t / 5, d / 5, q + 6)) + 1.1 * noise(t / 1.6, d / 1.6, q + 7);
      let rust = mix(RUST_D, RUST, step(-0.6, 0.6, fbm(t / 4.5, d / 4.5, q + 8)));
      rust = mix(rust, [110, 85, 66], step(0.15, 0.8, noise(t / 2.5, d / 2.5, q + 9)) * 0.45);
      rust = mix(rust, [72, 54, 43], step(0.45, 0.8, noise(t / 0.9, d / 0.9, q + 11)) * 0.35);
      col = mix(col, rust, (1 - step(rl - 2.4, rl + 2, d)) * 0.93);
      return col;
    });
  });

  const woodAt = (px, py, base, s) => {
    let col = mul(base, 1 + 0.075 * noise(px * 0.42, py * 0.022, s) + 0.04 * noise(px * 0.9, py * 0.07, s + 1));
    col = mul(col, 1 + 0.07 * fbm(px / 26, py / 60, s + 2));
    return mix(col, [128, 124, 118], 0.1 + 0.08 * noise(px / 19, py / 41, s + 3)); // weathered grey
  };

  // rail tops: dust between the bars, paler wood where enamel once covered it
  for (const [name, x0, amt] of [["front", RT.front, 0.2], ["back", RT.back, 0.3]]) {
    fill(x0 - 2, 0, RT.w + 4, 512, (px, py) => {
      const x = (py - 4) / RAIL_PY - 149;
      const across = (px - x0) / RT.w;
      let col = woodAt(px, py, WOOD, name === "front" ? 30 : 40);
      let near = 99;
      for (let i = 0; i < 8; i++) near = Math.min(near, Math.abs(x - barX(i)) - BAR_W / 2);
      col = mix(col, DUST, step(-1, 2, near) * amt * (1 + 0.25 * noise(px / 7, py / 9, 33)));
      for (const i of [GONE, LOOSE]) {
        const out = Math.abs(x - barX(i)) - BAR_W / 2 + 0.6 * noise(px / 4, py / 4, 35);
        const pale = mul(woodAt(px, py, WOOD_PALE, 30), 1.02);
        col = mix(col, pale, 1 - step(-0.6, 0.6, out));
        col = mix(col, DIRT, (1 - step(0, 2.6, Math.abs(out - 1.2))) * 0.42);
      }
      return mix(col, DIRT, (1 - step(0, 0.14, Math.min(across, 1 - across))) * 0.12);
    });
  }

  // rail sides, undersides and the edges of the end boards
  fill(RS.x - 2, 0, RS.w + 5, 512, (px, py) => {
    const v = (px - RS.x) / RS.w;
    let col = woodAt(px, py, WOOD, 50);
    col = mix(col, DIRT, step(0.55, 1.05, v + 0.18 * fbm(px / 8, py / 14, 52)) * 0.38);
    col = mix(col, DIRT, (1 - step(2, 26, Math.min(py - 4, 508 - py) + 6 * fbm(px / 7, py / 7, 53))) * 0.4);
    return mix(col, mul(col, 1.14), (1 - step(0.02, 0.09, v)) * 0.6);
  });

  // end board faces: px runs top -> foot, py runs along Z
  fill(450, 0, 62, 278, (px, py) => {
    const y = 36 - (px - EB.x) / 1.6;
    const z = (py - EB.y) / EB.k - 80;
    let col = woodAt(px, py, WOOD, 60);
    col = mix(col, DIRT, (1 - step(1, 12, y + 4 * fbm(z / 11, y / 7, 62))) * 0.5);
    col = mix(col, DUST, step(31, 36, y) * 0.16);
    return mix(col, mul(col, 1.16), (1 - step(0.2, 1.6, Math.abs(y - 34.6))) * 0.55);
  });

  // beater: stick (py along it) and round head
  fill(450, 278, 30, 234, (px, py) => {
    const t = (py - ST.y) / ST.h;
    let col = woodAt(px, py, BEATER, 70);
    return mix(col, DIRT, step(0.62, 1, t + 0.15 * fbm(px / 7, py / 18, 71)) * 0.22); // hand grime
  });
  fill(480, 278, 32, 102, (px, py) => {
    const v = (px - BL.x) / BL.w; // 0 at the neck, 1 at the far pole
    let col = woodAt(px, py, BEATER, 75);
    col = mix(col, DIRT, (1 - step(0.02, 0.24, v)) * 0.4);
    return mix(col, DIRT, step(0.5, 1, v + 0.3 * fbm(px / 8, py / 13, 76)) * 0.2);
  });

  // pin heads: dull steel, brown round the rim
  fill(482, 405, 30, 30, (px, py) => {
    const r = Math.hypot(px - PN.x, py - PN.y) / PN.r;
    let col = mix([150, 147, 139], STEEL, step(0, 0.6, r));
    return mix(col, RUST, step(0.5, 1.0, r + 0.25 * noise(px / 3, py / 3, 80)) * 0.75);
  });

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; }
  // v: [pos(Vector3), [px,py], normal?]; `out` points away from the solid
  tri(a, b, c, out) {
    const fn = new THREE.Vector3().subVectors(b[0], a[0]).cross(new THREE.Vector3().subVectors(c[0], a[0]));
    if (fn.dot(out) < 0) { [b, c] = [c, b]; fn.negate(); }
    fn.normalize();
    for (const v of [a, b, c]) {
      const n = v[2] || fn;
      this.p.push(v[0].x / 1000, v[0].y / 1000, v[0].z / 1000);
      this.n.push(n.x, n.y, n.z);
      this.uv.push(v[1][0] / 512, 1 - v[1][1] / 512);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// one flat bar; `place` maps bar-local points (x across, y up, z along) to the model
function addBar(b, i, place, dirOf) {
  const k = BARS.indexOf(i), L = barL(i), y0 = k * BAR_ROW + 3.5;
  const P = (x, y, z) => place(V(x, y, z));
  const u = (z) => BAR_X0 + (z + L / 2) * BAR_PX;
  const w = (x) => y0 + (x + BAR_W / 2) * BAR_PX;
  const h = BAR_W / 2, l = L / 2;
  const face = (y, out) => b.quad(
    [P(-h, y, -l), [u(-l), w(-h)]], [P(h, y, -l), [u(-l), w(h)]],
    [P(h, y, l), [u(l), w(h)]], [P(-h, y, l), [u(l), w(-h)]], dirOf(V(0, out, 0)));
  face(BAR_T, 1);
  face(0, -1);
  for (const s of [-1, 1]) { // long sides
    const top = w(s * h), low = w(s * (h - BAR_T));
    b.quad([P(s * h, BAR_T, -l), [u(-l), top]], [P(s * h, BAR_T, l), [u(l), top]],
      [P(s * h, 0, l), [u(l), low]], [P(s * h, 0, -l), [u(-l), low]], dirOf(V(s, 0, 0)));
  }
  for (const s of [-1, 1]) { // ends, in the rust
    const top = u(s * (l - 0.5)), low = u(s * (l - 0.5 - BAR_T));
    b.quad([P(-h, BAR_T, s * l), [top, w(-h)]], [P(h, BAR_T, s * l), [top, w(h)]],
      [P(h, 0, s * l), [low, w(h)]], [P(-h, 0, s * l), [low, w(-h)]], dirOf(V(0, 0, s)));
  }
}

// low domed pin head, smooth shaded
function addHead(b, c, up, r = 3.6, h = 2.4) {
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up);
  const at = (x, y, z) => V(x, y, z).applyQuaternion(q).add(c);
  const nr = (x, y, z) => V(x, y, z).normalize().applyQuaternion(q);
  for (let k = 0; k < 6; k++) {
    const a0 = (k / 6) * Math.PI * 2, a1 = ((k + 1) / 6) * Math.PI * 2;
    const rim = (a) => [at(Math.cos(a) * r, 0, Math.sin(a) * r), [PN.x + Math.cos(a) * PN.r, PN.y + Math.sin(a) * PN.r], nr(Math.cos(a) * 0.75, 0.66, Math.sin(a) * 0.75)];
    b.tri(rim(a0), rim(a1), [at(0, h, 0), [PN.x, PN.y], up.clone()], nr(Math.cos((a0 + a1) / 2), 1, Math.sin((a0 + a1) / 2)));
  }
}

// a pin left standing: shank and head
function addBarePin(b, x, z) {
  const top = DECK + 6;
  const uv = [PN.x + 7, PN.y];
  for (let k = 0; k < 3; k++) {
    const a0 = (k / 3) * Math.PI * 2, a1 = ((k + 1) / 3) * Math.PI * 2;
    const P = (a, y) => [V(x + Math.cos(a) * 1.8, y, z + Math.sin(a) * 1.8), uv, V(Math.cos(a), 0, Math.sin(a))];
    b.quad(P(a0, DECK), P(a1, DECK), P(a1, top), P(a0, top), V(Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)));
  }
  addHead(b, V(x, top, z), V(0, 1, 0));
  const rim = (k) => [V(x + Math.cos((k / 6) * Math.PI * 2) * 3.6, top, z + Math.sin((k / 6) * Math.PI * 2) * 3.6), uv];
  for (let k = 1; k < 5; k++) b.tri(rim(0), rim(k), rim(k + 1), V(0, -1, 0));
}

function addFrame(b) {
  // end boards: feet of the whole thing, shoulders rounded
  for (const [x0, x1, W] of [[-165, -149, 80], [149, 165, 52]]) {
    const prof = [[-W, 0], [W, 0], [W, 27], [W - 3, 33.5], [W - 10, 36], [-W + 10, 36], [-W + 3, 33.5], [-W, 27]];
    const face = (x, out) => {
      const v = prof.map(([z, y]) => [V(x, y, z), [EB.x + (36 - y) * 1.6, EB.y + (z + 80) * EB.k]]);
      for (let k = 1; k < v.length - 1; k++) b.tri(v[0], v[k], v[k + 1], V(out, 0, 0));
    };
    face(x0, -1);
    face(x1, 1);
    let s = 20;
    for (let k = 0; k < prof.length; k++) {
      const [z0, y0] = prof[k], [z1, y1] = prof[(k + 1) % prof.length];
      const len = Math.hypot(z1 - z0, y1 - y0);
      let s0 = s, s1 = s + len * RAIL_PY;
      if (s1 > 508) { s0 = 20; s1 = 20 + len * RAIL_PY; }
      s = s1;
      const u0 = RS.x + 2, u1 = RS.x + 30;
      const out = V(0, (y0 + y1) / 2 - 18, ((z0 + z1) / 2) * (18 / W));
      if (Math.abs(y1 - y0) < 0.01) out.set(0, y0 - 18, 0);
      if (Math.abs(z1 - z0) < 0.01) out.set(0, 0, z0);
      b.quad([V(x0, y0, z0), [u0, s0]], [V(x1, y0, z0), [u1, s0]], [V(x1, y1, z1), [u1, s1]], [V(x0, y1, z1), [u0, s1]], out);
    }
  }
  // two tapering rails, ends housed against the boards
  const Y0 = 9, xa = -149, xb = 149, hw = 8;
  const py = (x) => 4 + (x - xa) * RAIL_PY;
  for (const s of [-1, 1]) {
    const tx = s > 0 ? RT.front : RT.back;
    const za = s * railZ(xa), zb = s * railZ(xb);
    const at = (x, y, o) => V(x, y, (x === xa ? za : zb) + o * s * hw); // o: +1 outer, -1 inner
    b.quad([at(xa, DECK, -1), [tx, py(xa)]], [at(xa, DECK, 1), [tx + RT.w, py(xa)]],
      [at(xb, DECK, 1), [tx + RT.w, py(xb)]], [at(xb, DECK, -1), [tx, py(xb)]], V(0, 1, 0));
    const lowU = RS.x + 16 * 1.7;
    b.quad([at(xa, Y0, -1), [RS.x + 8, py(xa)]], [at(xa, Y0, 1), [lowU, py(xa)]],
      [at(xb, Y0, 1), [lowU, py(xb)]], [at(xb, Y0, -1), [RS.x + 8, py(xb)]], V(0, -1, 0));
    for (const o of [-1, 1]) {
      b.quad([at(xa, DECK, o), [RS.x, py(xa)]], [at(xb, DECK, o), [RS.x, py(xb)]],
        [at(xb, Y0, o), [RS.x + RS.w, py(xb)]], [at(xa, Y0, o), [RS.x + RS.w, py(xa)]], V(0, 0, o * s));
    }
  }
}

// lathe along an axis; rings are [distance, radius, normal-along, normal-out, v]
function addLathe(b, origin, axis, sides, rings, uvOf, flat = false) {
  const e1 = V(0, 1, 0).cross(axis).normalize(), e2 = axis.clone().cross(e1).normalize();
  const radial = (a) => e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
  const vert = (r, k) => {
    const d = radial((k / sides) * Math.PI * 2);
    const pos = origin.clone().addScaledVector(axis, r[0]).addScaledVector(d, r[1]);
    const n = flat ? undefined : d.clone().multiplyScalar(r[3]).addScaledVector(axis, r[2]).normalize();
    return [pos, uvOf(k / sides, r[4]), n];
  };
  for (let j = 0; j < rings.length - 1; j++) {
    const A = rings[j], B = rings[j + 1];
    for (let k = 0; k < sides; k++) {
      const out = radial(((k + 0.5) / sides) * Math.PI * 2).multiplyScalar(A[3] + B[3]).addScaledVector(axis, A[2] + B[2]);
      if (B[1] === 0) b.tri(vert(A, k), vert(A, k + 1), vert(B, k), out);
      else b.quad(vert(A, k), vert(A, k + 1), vert(B, k + 1), vert(B, k), out);
    }
  }
}

function addBeater(b) {
  const R = 11.5, SR = 4.3;
  const head = V(-99, DECK + BAR_T + R, 19);
  const tail = V(-11, DECK + BAR_T + SR - 0.2, -23);
  const axis = tail.clone().sub(head).normalize(); // head -> handle end
  const len = head.distanceTo(tail);
  const stickUV = (u, v) => [ST.x + u * ST.w, ST.y + v * ST.h];
  const ring = (d, r, na, no) => [d, r, na, no, d / len];
  addLathe(b, head, axis, 5, [ring(9, 3.9, 0, 1), ring(len - 2.5, SR, 0, 1)], stickUV);
  addLathe(b, head, axis, 5, [ring(len - 2.5, SR, 0.45, 0.9), ring(len, 2.7, 0.85, 0.5)], stickUV);
  const v = [0, 1, 2, 3, 4].map((k) => {
    const e1 = V(0, 1, 0).cross(axis).normalize(), e2 = axis.clone().cross(e1).normalize();
    const a = (k / 5) * Math.PI * 2;
    return [head.clone().addScaledVector(axis, len).addScaledVector(e1, Math.cos(a) * 2.7).addScaledVector(e2, Math.sin(a) * 2.7),
      [ST.x + 12 + Math.cos(a) * 6, ST.y + ST.h - 8 + Math.sin(a) * 6], axis];
  });
  for (let k = 1; k < 4; k++) b.tri(v[0], v[k], v[k + 1], axis);
  // round head; polar angle measured from the neck
  const rings = [15, 40, 65, 92, 120, 150, 180].map((deg) => {
    const t = (deg * Math.PI) / 180;
    const c = Math.cos(t), s = deg === 180 ? 0 : Math.sin(t);
    return [R * c, R * s, c, s, (deg - 15) / 165];
  });
  addLathe(b, head, axis, 14, rings, (u, w) => [BL.x + w * BL.w, BL.y + u * BL.h]);
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.66, metalness: 0.06 });
  mat.name = "xylophone";
  const group = new THREE.Group();
  group.name = "toy_xylophone";

  const frame = new Builder();
  addFrame(frame);
  const bars = new Builder();
  const up = V(0, 1, 0);
  for (const i of BARS) {
    if (i === LOOSE) continue;
    const x = barX(i);
    addBar(bars, i, (p) => p.add(V(x, DECK, 0)), (d) => d);
    for (const s of [-1, 1]) addHead(bars, V(x, DECK + BAR_T, s * pinZ(i)), up);
  }
  for (const s of [-1, 1]) addBarePin(frame, barX(GONE), s * pinZ(GONE));
  addBarePin(frame, barX(LOOSE), pinZ(LOOSE));

  // the loose bar: swung on its back pin, tilted so it rides on the neighbour's edge
  const loose = new Builder();
  {
    const x = barX(LOOSE), pz = -pinZ(LOOSE), tilt = 0.2, swing = 0.36;
    const rot = new THREE.Euler(-tilt, swing, 0, "YXZ");
    const pivot = V(x, DECK + 8 * Math.sin(tilt), pz);
    const place = (p) => p.sub(V(0, 0, pz)).applyEuler(rot).add(pivot);
    const dirOf = (d) => d.applyEuler(rot);
    addBar(loose, LOOSE, place, dirOf);
    addHead(loose, place(V(0, BAR_T, pz)), dirOf(V(0, 1, 0)));
  }

  const beater = new Builder();
  addBeater(beater);

  group.add(frame.mesh("frame", mat), bars.mesh("bars", mat), loose.mesh("loose_bar", mat), beater.mesh("beater", mat));
  return group;
}
