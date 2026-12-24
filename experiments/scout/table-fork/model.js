import * as THREE from "three";

// A dinner fork lying on its back: the curve of the head and the handle's end
// touch the ground, tine tips up. Shape is laid out in mm with the tines toward +x,
// then turned end for end so the hero camera looks into the face of the tines.
const MM = 0.001;
const TW = 512, TH = 256, PX = 2.56;            // texture size, pixels per mm
const BAND = { top: 45, bot: 135, outF: 191, outB: 214, inner: 241 }; // band middles (canvas y)

// plate, handle end to shoulders: x, centre height, thickness, half width
const BODY = [
  [-97.5, 1.50, 3.0, 4.6],
  [-95.0, 1.65, 3.1, 7.5],
  [-89.5, 2.30, 3.1, 9.0],
  [-68.0, 5.60, 3.0, 8.2],
  [-45.0, 9.40, 3.1, 5.9],
  [-22.0, 11.7, 3.4, 4.0],
  [ -2.0, 11.0, 3.6, 3.8],
  [  9.0, 9.00, 3.4, 5.2],
  [ 20.0, 5.80, 3.0, 9.6],
  [ 30.0, 3.20, 2.7, 12.6],
];
const ROOT = [46.5, 1.2, 2.4];                   // tine roots: x, height, thickness (touches ground)
const DIP = 45.35;                               // bottom of the rounded slot roots
const TC = [-10.85, -3.62, 3.62, 10.85];         // tine middles at the roots
const TH0 = 2.17;                                // tine half width at the roots

// tine rings beyond the root: x, height, thickness, half width, spread, sideways bend
const STRAIGHT = [[61, 2.5, 2.3, 2.1, 0.995, 0], [74, 5.2, 2.1, 1.92, 0.98, 0]];
const BENT = [[61, 2.5, 2.3, 2.1, 0.995, 0], [70, 4.3, 2.2, 1.98, 0.985, 0], [76, 7.4, 2.0, 1.82, 0.975, -0.8]];
const TIP = [97.5, 12.0, 0, 0.85, 0.94, 0];
const BENT_TIP = [91.8, 21.6, 0, 0.85, 0.94, -4.2];

function build() {
  const tris = [];
  // a vertex: position in mm, uv in canvas pixels, smoothing group
  const V = (x, y, z, px, py, g) => ({ p: [x, y, z], uv: [px / TW, 1 - py / TH], g });
  const U = (x) => (x + 100) * PX;

  function tri(a, b, c, out) {
    const e1 = b.p.map((v, i) => v - a.p[i]), e2 = c.p.map((v, i) => v - a.p[i]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { [b, c] = [c, b]; n.forEach((v, i) => n[i] = -v); }
    tris.push({ v: [a, b, c], n });
  }
  const quad = (a, b, c, d, out) => { tri(a, b, c, out); tri(a, c, d, out); };

  // o is the sideways bend, left out of the uv so paint follows the tine
  const top = (x, y, z, o = 0) => V(x, y, z, U(x), BAND.top + (z - o) * PX, "top");
  const bot = (x, y, z, o = 0) => V(x, y, z, U(x), BAND.bot + (z - o) * PX, "bot");
  const edge = (x, y, z, dy, band, g) => V(x, y, z, U(x), band - dy * PX * 1.6, g);

  const ring = (x, y, t, zl, zr, o = 0) => ({ x, y, t, zl, zr, o });
  function sides(a, b, key, s, band, g) {
    const za = a[key], zb = b[key];
    const A = edge(a.x, a.y + a.t / 2, za, a.t / 2, band, g), D = edge(a.x, a.y - a.t / 2, za, -a.t / 2, band, g);
    const B = edge(b.x, b.y + b.t / 2, zb, b.t / 2, band, g), C = edge(b.x, b.y - b.t / 2, zb, -b.t / 2, band, g);
    if (b.t === 0) tri(A, B, D, [0, 0, s]);        // the point of a tine
    else quad(A, B, C, D, [0, 0, s]);
  }
  function faces(a, b) {
    quad(top(a.x, a.y + a.t / 2, a.zl, a.o), top(b.x, b.y + b.t / 2, b.zl, b.o),
         top(b.x, b.y + b.t / 2, b.zr, b.o), top(a.x, a.y + a.t / 2, a.zr, a.o), [0, 1, 0]);
    quad(bot(a.x, a.y - a.t / 2, a.zl, a.o), bot(b.x, b.y - b.t / 2, b.zl, b.o),
         bot(b.x, b.y - b.t / 2, b.zr, b.o), bot(a.x, a.y - a.t / 2, a.zr, a.o), [0, -1, 0]);
  }

  const body = BODY.map(([x, y, t, w]) => ring(x, y, t, -w, w));
  for (let i = 0; i < body.length - 1; i++) {
    faces(body[i], body[i + 1]);
    sides(body[i], body[i + 1], "zr", 1, BAND.outF, "F");
    sides(body[i], body[i + 1], "zl", -1, BAND.outB, "B");
  }
  // rounded handle end
  const e = body[0];
  quad(edge(e.x, e.y + e.t / 2, e.zl, e.t / 2, BAND.outB, "B"), edge(e.x, e.y + e.t / 2, e.zr, e.t / 2, BAND.outF, "F"),
       edge(e.x, e.y - e.t / 2, e.zr, -e.t / 2, BAND.outF, "F"), edge(e.x, e.y - e.t / 2, e.zl, -e.t / 2, BAND.outB, "B"),
       [-1, 0, 0]);

  // the piece that splits into four tines, with three rounded slot roots
  const a = body[body.length - 1];
  const [rx, ry, rt] = ROOT;
  const yAt = (x) => a.y + (ry - a.y) * (x - a.x) / (rx - a.x);
  const tAt = (x) => a.t + (rt - a.t) * (x - a.x) / (rx - a.x);
  const far = [];                                  // far outline, front to back order in z
  for (let i = 0; i < 4; i++) {
    far.push([rx, TC[i] - TH0], [rx, TC[i] + TH0]);
    if (i < 3) {
      const c = (TC[i] + TC[i + 1]) / 2;
      far.push([DIP, c - 0.82], [DIP, c + 0.82]);
    }
  }
  for (const [f, s] of [[top, 1], [bot, -1]]) {
    const at = (x, z) => f(x, yAt(x) + s * tAt(x) / 2, z);
    const al = at(a.x, a.zl), ar = at(a.x, a.zr), P = far.map(([x, z]) => at(x, z));
    for (let k = 0; k < P.length - 1; k++) tri(k < 6 ? al : ar, P[k], P[k + 1], [0, s, 0]);
    tri(al, P[6], ar, [0, s, 0]);
  }
  const rootL = ring(rx, ry, rt, TC[0] - TH0, 0), rootR = ring(rx, ry, rt, 0, TC[3] + TH0);
  sides(a, rootL, "zl", -1, BAND.outB, "B");
  sides(a, rootR, "zr", 1, BAND.outF, "F");
  for (let i = 0; i < 3; i++) {                    // the walls round each slot root
    const c = (TC[i] + TC[i + 1]) / 2, w = far.slice(4 * i + 1, 4 * i + 5);
    for (let k = 0; k < 3; k++) {
      const [x0, z0] = w[k], [x1, z1] = w[k + 1];
      const h0 = tAt(x0) / 2, h1 = tAt(x1) / 2, g = "s" + i;
      quad(edge(x0, yAt(x0) + h0, z0, h0, BAND.inner, g), edge(x1, yAt(x1) + h1, z1, h1, BAND.inner, g),
           edge(x1, yAt(x1) - h1, z1, -h1, BAND.inner, g), edge(x0, yAt(x0) - h0, z0, -h0, BAND.inner, g),
           [49 - (x0 + x1) / 2, 0, c - (z0 + z1) / 2]);
    }
  }

  for (let i = 0; i < 4; i++) {
    const bent = i === 0;                          // the back outer tine
    const rings = [[...ROOT, TH0, 1, 0], ...(bent ? [...BENT, BENT_TIP] : [...STRAIGHT, TIP])]
      .map(([x, y, t, h, spread, o]) => ring(x, y, t, TC[i] * spread + o - h, TC[i] * spread + o + h, o));
    const bandR = i === 3 ? BAND.outF : BAND.inner, gR = i === 3 ? "F" : "s" + i;
    const bandL = i === 0 ? BAND.outB : BAND.inner, gL = i === 0 ? "B" : "s" + (i - 1);
    for (let k = 0; k < rings.length - 1; k++) {
      faces(rings[k], rings[k + 1]);
      sides(rings[k], rings[k + 1], "zr", 1, bandR, gR);
      sides(rings[k], rings[k + 1], "zl", -1, bandL, gL);
    }
  }

  // smooth along each surface, hard between surfaces
  const key = (v) => v.g + "|" + v.p.map((c) => c.toFixed(3)).join(",");
  const sum = new Map();
  for (const t of tris) for (const v of t.v) {
    const k = key(v), s = sum.get(k) || [0, 0, 0];
    const l = Math.hypot(...t.n) || 1;
    // weight by corner angle so triangle splits do not skew the shading
    const [o, p] = t.v.filter((w) => w !== v);
    const d1 = o.p.map((c, i) => c - v.p[i]), d2 = p.p.map((c, i) => c - v.p[i]);
    const ang = Math.acos(Math.max(-1, Math.min(1,
      (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / (Math.hypot(...d1) * Math.hypot(...d2)))));
    sum.set(k, s.map((c, i) => c + t.n[i] / l * ang));
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) for (const v of [t.v[0], t.v[2], t.v[1]]) { // turned end for end: winding swaps
    const n = sum.get(key(v)), l = Math.hypot(...n);
    pos.push(-v.p[0] * MM, v.p[1] * MM, v.p[2] * MM);
    nor.push(-n[0] / l, n[1] / l, n[2] / l);
    uv.push(...v.uv);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function noise2(seed) {
  const h = (i, j) => {
    let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (h(i, j) * (1 - sx) + h(i + 1, j) * sx) * (1 - sy) + (h(i, j + 1) * (1 - sx) + h(i + 1, j + 1) * sx) * sy;
  };
}
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function halfWidth(x) {
  for (let i = 0; i < BODY.length - 1; i++) {
    const p = BODY[i], q = BODY[i + 1];
    if (x <= q[0]) return p[3] + (q[3] - p[3]) * clamp01((x - p[0]) / (q[0] - p[0]));
  }
  return 12.8;
}

// mm of metal between a point on the face and the nearest edge of the outline
function rim(x, z) {
  if (x <= DIP) return halfWidth(x) - Math.abs(z);
  const f = clamp01((x - ROOT[0]) / (TIP[0] - ROOT[0]));
  let d = -9;
  for (const c of TC) d = Math.max(d, TH0 - Math.max(0, f - 0.25) * 1.7 - Math.abs(z - c * (1 - 0.07 * f)));
  return d;
}

function paint() {
  const c = document.createElement("canvas");
  c.width = TW; c.height = TH;
  const ctx = c.getContext("2d");
  const img = ctx.createImageData(TW, TH);
  const grain = noise2(3), brush = noise2(11), slow = noise2(5), rag = noise2(17), fine = noise2(23), tone = noise2(29);
  const TEA = [112, 82, 48], TEA_DARK = [82, 58, 34];
  const slots = [-7.23, 0, 7.23];

  for (let py = 0; py < TH; py++) for (let px = 0; px < TW; px++) {
    const x = px / PX - 100;
    const band = py < 90 ? "top" : py < 180 ? "bot" : py < 202 ? "outF" : py < 228 ? "outB" : "inner";
    const z = (py - BAND[band]) / PX;
    const face = band === "top" || band === "bot";

    // plain cool stainless: soft unevenness, fine brushed grain
    const un = slow(px / 46, py / 26) * 0.65 + slow(px / 17 + 40, py / 13) * 0.35 - 0.5;
    const gr = (grain(px / 1.6, py / 1.6) - 0.5) * 0.05 + (brush(px / 11, py / 1.3) - 0.5) * 0.045;
    let col = [169, 171, 171].map((v) => v * (1 + un * 0.14 + gr));
    col = mix(col, [146, 148, 146], smooth(0.52, 0.82, slow(px / 60 + 9, py / 40 + 3)) * 0.45);
    // edges a shade darker, so the thickness shows
    const shade = face ? (1 - smooth(0.25, 1.2, rim(x, z))) * 0.55 : 1;
    col = mix(col, [96, 100, 102].map((v) => v * (1 + un * 0.2 + gr)), shade * (face ? 1 : 0.92));

    // tea film: in the slots and round their roots
    const wob = (rag(x / 4, z / 2.2 + (band === "bot" ? 30 : 0)) - 0.5) * 1.6 + (fine(x / 1.5, z / 1.1) - 0.5) * 0.8;
    const blot = 0.55 * tone((px + py * 0.6) / 17, (py - px * 0.6) / 10) + 0.3 * tone((px * 0.5 - py) / 7 + 31, (py * 0.5 + px) / 6) +
      0.15 * grain(px / 3.1 + 60, py / 2.7);
    let film = 0;
    if (face) {
      let d = 99;
      for (const g of slots) d = Math.min(d, Math.abs(z - g));
      // a thin lining down each slot, fading out half way
      const lining = (1 - smooth(1.9, 3.1, d + wob * 0.7)) * smooth(42, 46, x) * (1 - smooth(56, 72, x + wob * 4));
      // and a small tongue running back from each root
      const root = 1 - smooth(0.55, 1.15, Math.hypot((x - 44) / 6.5, d / 3.2) + wob * 0.28);
      film = Math.max(lining, root);
    } else if (band === "inner") {
      film = 1 - smooth(54, 74, x + wob * 4);
      if (x < 40) film = 0;
    }
    // one faint patch on the handle, about 30 mm long, along the front side
    let patch = 0;
    if (face || band === "outF") {
      const zc = face ? halfWidth(x) - 2.6 : 0;
      const r = Math.hypot((x + 56) / 16, face ? (z - zc) / 3.6 : 0.4);
      const n = (rag(x / 6 + 11, z / 3.5) - 0.5) * 0.75 + (fine(x / 2.2, z / 1.7) - 0.5) * 0.35;
      patch = 1 - smooth(0.6, 1.12, r + n);
    }
    const tea = mix(TEA, TEA_DARK, smooth(0.35, 0.72, blot));
    col = mix(col, tea.map((v) => v * (1 + gr)), Math.max(film * (0.62 + blot * 0.35), patch * (0.34 + blot * 0.3)));

    const o = (py * TW + px) * 4;
    img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "table fork";
  const mat = new THREE.MeshStandardMaterial({ map: paint(), metalness: 0.6, roughness: 0.4 });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "fork";
  group.add(mesh);
  return group;
}
