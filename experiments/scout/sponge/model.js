// A dried two-layer kitchen sponge, found as junk: yellow foam, thin green scouring pad.
// Built in millimetres, scaled to metres at the end.
import * as THREE from "three";

const FOAM = 17.8, PAD = 6.4, TOP = FOAM + PAD;

// ---------------------------------------------------------------- shape
// n(x, z, rise, pad lift, pad thickness)
const n = (x, z, y = 0, lift = 0, th = PAD) => ({ x, z, y, lift, th });
// front row (+Z), with one corner curled up (left) and one torn away (right)
const F = [n(-52.8, 34.2, 11, 0, 6.2), n(-39, 33.8, 3.4), n(-15, 33, 0, 6.8), n(10, 33.4, 0, 3.8, 6), n(31, 35, 0, 0, 6)];
// the tear: ragged, its face leaning one way and then the other
const T1 = { ...n(34.5, 17.5, 0, 0, 5.6), tear: [-1.6, 1, 3] }, T2 = { ...n(46, 18.5, 0, 0, 6.4), tear: [2.8, -1.2, -0.4] };
const E = n(54, 3);
const M = [n(-52.2, 0, 2.2), n(-39, -0.5), n(-15, 0, 0, 0, 6), n(10, 2, 0, 0, 4.4), n(33, 1, 0, 0, 4.8), n(52.6, -8, 2.4)];
const B = [n(-54, -35), n(-39, -34), n(-15, -33.1), n(10, -33.3), n(37, -34, 3), n(52.8, -34.2, 10.8, 0, 5.4)];

// ---------------------------------------------------------------- texture atlas
const S = 512, TK = 3.6, BK = 1.6, SK = 3, GK = 1.9;
const topUV = (x, z) => [(x + 54) * TK + 1, (z + 35) * TK + 1];
const botUV = (x, z) => [398 + (z + 35) * BK, 2 + (x + 54) * BK];
const stripY = [258, 343, 428];
const sideUV = (strip, len, h) => [3 + len * SK, stripY[strip] + 1.5 + (TOP - h) * SK];
const GAPF = { x: 240, y: stripY[2] + 4 }, GAPP = { x: 376, y: stripY[2] + 4 };
const gapUV = (o, x, z) => [o.x + (x + 42) * GK * 0.9, o.y + z * GK];

// perimeter, anticlockwise seen from above, in groups that stay smooth
const sides = [
  { nodes: [F[0], F[1], F[2], F[3], F[4]], strip: 0, kind: "side" },
  { nodes: [F[4], T1, T2, E], strip: 0, kind: "torn" },
  { nodes: [E, M[5], B[5]], strip: 1, kind: "side" },
  { nodes: [B[5], B[4], B[3], B[2], B[1], B[0]], strip: 1, kind: "side" },
  { nodes: [B[0], M[0], F[0]], strip: 2, kind: "side" },
];
{
  const at = [0, 0, 0];
  for (const s of sides) {
    s.len = [at[s.strip]];
    for (let i = 1; i < s.nodes.length; i++) {
      at[s.strip] += Math.hypot(s.nodes[i].x - s.nodes[i - 1].x, s.nodes[i].z - s.nodes[i - 1].z);
      s.len.push(at[s.strip]);
    }
  }
}

// ---------------------------------------------------------------- paint
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = t => t * t * (3 - 2 * t);
const step = (a, b, v) => sm(Math.min(1, Math.max(0, (v - a) / (b - a))));
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = sm(x - i), v = sm(y - j), w = sm(z - k);
  const q = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(
    lerp(lerp(q(0, 0, 0), q(1, 0, 0), u), lerp(q(0, 1, 0), q(1, 1, 0), u), v),
    lerp(lerp(q(0, 0, 1), q(1, 0, 1), u), lerp(q(0, 1, 1), q(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.29 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.14;

function foam(x, h, z) {
  let c = [176, 148, 80];
  c = mix(c, [147, 122, 74], step(0.38, 0.72, fbm(x / 19, h / 14, z / 19)));
  let k = 1 + (noise(x / 0.7, h / 0.7, z / 0.7) - 0.5) * 0.09;
  k *= 1 - 0.18 * step(0.63, 0.8, noise(x / 1.7 + 11, h / 1.4, z / 1.7));   // pores
  k *= 1 - 0.07 * step(0.68, 0.84, noise(x / 3.4, h / 2.7 + 5, z / 3.4));
  k *= 1 + 0.07 * step(0.66, 0.85, noise(x / 1.9, h / 1.9, z / 1.9 + 9));
  return mul(c, k);
}
function pad(x, h, z) {
  let c = [57, 74, 48];
  c = mix(c, [76, 83, 55], step(0.4, 0.75, fbm(x / 15 + 3, h / 9, z / 15)));
  let k = 1 + (noise(x / 0.65, h / 0.65, z / 0.65) - 0.5) * 0.26;
  k *= 1 + (noise(x / 2.6, h / 1.1, z / 0.9 + 4) - 0.5) * 0.16;
  return mul(c, k);
}
// grey-brown grime soaked in at the left end, higher up where it wicked
function grime(c, x, h, z) {
  const wob = (fbm(x / 11, h / 11, z / 11) - 0.5) * 34 + (fbm(x / 3.5, h / 3.5, z / 3.5) - 0.5) * 7;
  const d = x + wob + (h - 8) * 0.42 - z * 0.07;
  const g = step(-14, -44, d);
  const tide = Math.exp(-(((d + 23) / 3.6) ** 2));
  const dirt = mix([112, 93, 70], [82, 72, 58], step(0.35, 0.7, fbm(x / 6, h / 6 + 9, z / 6)));
  c = mix(c, mul(dirt, 0.93 + noise(x / 0.9, h / 0.9, z / 0.9) * 0.14), g * 0.78);
  return mix(c, [96, 74, 47], tide * 0.48);
}
function paintTop(x, z) {
  const h = TOP;
  let c = pad(x, h, z);
  // pad worn thin where it was scrubbed: foam ghosting through a pale, ragged patch
  const d = Math.hypot((x - 16 - z * 0.35) / 29, (z - 6) / 15) + (fbm(x / 13, 2, z / 6) - 0.5) * 1.6 + (noise(x / 2.2, 5, z / 1.2) - 0.5) * 0.4;
  c = mix(c, mul([128, 124, 84], 0.87 + noise(x / 1.6, 1, z / 0.7) * 0.26), step(1.2, 0.45, d) * 0.88);
  const thin = step(0.75, 0.15, d) * step(0.32, 0.68, fbm(x / 3, 7, z / 2.2));
  c = mix(c, mix(foam(x, h, z), [128, 118, 86], 0.6), thin * 0.92);
  // rubbed edges
  const edge = Math.min(54 - Math.abs(x), 35 - Math.abs(z));
  c = mix(c, [118, 122, 88], step(3.2, 0.2, edge + (noise(x / 3, 0, z / 3) - 0.5) * 4) * 0.5);
  return grime(c, x, h, z);
}
function paintBottom(x, z) {
  let c = mul(foam(x, 0, z), 0.93);
  c = mix(c, [128, 108, 70], step(0.45, 0.75, fbm(x / 13, 4, z / 13)) * 0.4);
  return grime(c, x, 0, z);
}
function paintSide(kind, x, h, z) {
  const torn = kind === "torn";
  const lip = torn ? (fbm(x / 5.5, h / 9, z / 5.5) - 0.5) * 7 + (noise(x / 1.3, h / 1.3, z / 1.3) - 0.5) * 1.6 : (noise(x / 1.3, 0, z / 1.3) - 0.5) * 0.8;
  const green = step(FOAM + lip - 0.3, FOAM + lip + 0.3, h);
  let f = foam(x, h, z), p = pad(x, h, z);
  if (torn) {
    // open, ripped cells, paler between them than the weathered skin
    const hole = step(0.54, 0.7, noise(x / 3.4 + 2, h / 3, z / 3.4));
    const ridge = step(0.5, 0.75, noise(x / 2.4, h / 2.4 + 8, z / 2.4));
    f = mix(mix(f, [198, 176, 112], 0.3), [214, 193, 130], ridge * 0.5);
    f = mix(f, [104, 82, 44], hole * 0.42);
    f = mul(f, 0.93 - 0.24 * Math.exp(-((x - 35) ** 2 + (z - 18) ** 2) / 120));   // shade deep in the notch
  }
  f = mul(f, 1 - 0.2 * step(FOAM - 2.6, FOAM, h));          // old glue line
  f = mix(f, [126, 104, 66], step(5, 0, h + (fbm(x / 7, 0, z / 7) - 0.5) * 8) * 0.55);
  p = mul(p, 1 + 0.2 * step(TOP - 1.8, TOP - 0.3, h));      // soft lit edge
  return grime(mix(f, p, green), x, h, z);
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const fill = (x0, y0, w, h, fn) => {
    for (let y = y0; y < Math.min(S, y0 + h); y++)
      for (let x = x0; x < Math.min(S, x0 + w); x++) {
        const c = fn(x + 0.5, y + 0.5), i = (y * S + x) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
  };
  const cx = v => Math.min(54, Math.max(-54, v)), cz = v => Math.min(35, Math.max(-35, v));
  fill(0, 0, 394, 256, (u, v) => paintTop(cx((u - 1) / TK - 54), cz((v - 1) / TK - 35)));
  fill(394, 0, 118, 180, (u, v) => paintBottom(cx((v - 2) / BK - 54), cz((u - 398) / BK - 35)));
  for (let strip = 0; strip < 3; strip++) {
    const segs = [];
    for (const s of sides) if (s.strip === strip)
      for (let i = 1; i < s.nodes.length; i++) segs.push([s.len[i - 1], s.len[i], s.nodes[i - 1], s.nodes[i], s.kind]);
    fill(0, stripY[strip], strip === 2 ? 232 : S, 85, (u, v) => {
      const len = (u - 3) / SK, h = Math.min(TOP, Math.max(0, TOP - (v - stripY[strip] - 1.5) / SK));
      const s = segs.find(q => len <= q[1]) || segs[segs.length - 1];
      const t = Math.min(1, Math.max(0, (len - s[0]) / (s[1] - s[0])));
      return paintSide(s[4], lerp(s[2].x, s[3].x, t), h, lerp(s[2].z, s[3].z, t));
    });
  }
  // inside the lifted edge: darker the deeper it goes
  for (const [o, fn, x0] of [[GAPF, foam, 232], [GAPP, pad, 372]]) {
    fill(x0, stripY[2], 140, 84, (u, v) => {
      const x = (u - o.x) / (GK * 0.9) - 42, z = (v - o.y) / GK;
      const shade = lerp(0.18, 0.52, step(12, 36, z));
      let c = fn(x, FOAM, z);
      c = mix(c, [112, 88, 52], 0.3);
      return mul(grime(c, x, FOAM, z), shade);
    });
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- mesh
export default function make() {
  const pos = [], nor = [], uv = [];
  // one smooth group: faces are [a, b, c] of {p, uv, bend?}
  function group(faces) {
    const sum = new Map(), key = p => p.map(v => v.toFixed(2)).join();
    for (const f of faces) {
      const [a, b, c] = f.map(v => new THREE.Vector3(...v.p));
      const nn = b.sub(a).cross(c.sub(a));       // area weighted
      for (const v of f) {
        const k = key(v.p);
        sum.set(k, (sum.get(k) || new THREE.Vector3()).add(nn));
      }
    }
    for (const f of faces) for (const v of f) {
      const nn = sum.get(key(v.p)).clone().normalize();
      if (v.bend) nn.add(new THREE.Vector3(...v.bend)).normalize();   // softens the block's edges
      pos.push(...v.p); nor.push(nn.x, nn.y, nn.z); uv.push(v.uv[0] / S, 1 - v.uv[1] / S);
    }
  }

  // which way is out, for each node on the edge
  const ring = sides.flatMap(s => s.nodes.slice(0, -1));
  const out = new Map();
  ring.forEach((nd, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length];
    const e = (p, q) => { const l = Math.hypot(q.x - p.x, q.z - p.z); return [-(q.z - p.z) / l, (q.x - p.x) / l]; };
    const p = e(a, nd), q = e(nd, b);
    let ox = p[0] + q[0], oz = p[1] + q[1];
    const l = Math.hypot(ox, oz);
    out.set(nd, [ox / l, oz / l]);
  });
  // pull a rim point inwards (soft top and bottom edges, a dried pinch at the glue line)
  const inset = (nd, d, y) => {
    const o = out.get(nd);
    if (!o) return [nd.x, y, nd.z];
    return [nd.x - o[0] * d, y, nd.z - o[1] * d];
  };
  const corner = new Set([F[0], F[4], E, B[5], B[0]]);
  const botP = nd => inset(nd, nd.tear ? nd.tear[0] : 0.9, nd.y);
  const midP = nd => inset(nd, nd.tear ? nd.tear[1] : corner.has(nd) ? 0.6 : 1.7, nd.y + FOAM + (nd === T1 ? -2 : nd === T2 ? 1.5 : 0));
  const padLoP = nd => nd.tear ? midP(nd) : inset(nd, (corner.has(nd) ? 0.6 : 1.7) - nd.lift * 0.3, nd.y + FOAM + nd.lift);
  const topP = nd => inset(nd, nd.tear ? nd.tear[2] : 1.1, nd.y + FOAM + nd.lift + nd.th);

  // top cells
  const tris = [
    [M[0], F[0], F[1]], [M[0], F[1], M[1]],
    [M[1], F[1], M[2]], [F[1], F[2], M[2]],
    [M[2], F[2], F[3]], [M[2], F[3], M[3]],
    [M[3], F[3], F[4]], [M[3], F[4], M[4]],
    [M[4], F[4], T1], [M[4], T1, T2], [M[4], T2, E], [M[4], E, M[5]],
    [B[0], M[0], M[1]], [B[0], M[1], B[1]],
    [B[1], M[1], M[2]], [B[1], M[2], B[2]],
    [B[2], M[2], M[3]], [B[2], M[3], B[3]],
    [B[3], M[3], M[4]], [B[3], M[4], B[4]],
    [B[4], M[4], M[5]], [B[4], M[5], B[5]],
  ];
  group(tris.map(t => t.map(nd => {
    const p = topP(nd), o = out.get(nd);
    return { p, uv: topUV(p[0], p[2]), bend: o && [o[0] * 0.3, 0, o[1] * 0.3] };
  })));

  // underside, fanned from the rim only
  const bot = [
    [M[0], F[1], F[0]], [B[0], F[1], M[0]], [B[0], B[1], F[1]], [B[1], F[2], F[1]],
    [B[1], B[2], F[2]], [B[2], F[3], F[2]], [B[2], B[3], F[3]], [B[3], F[4], F[3]],
    [B[3], B[4], F[4]], [B[4], T1, F[4]], [B[4], T2, T1], [B[4], M[5], T2], [M[5], E, T2], [B[4], B[5], M[5]],
  ];
  group(bot.map(t => t.map(nd => {
    const p = botP(nd), o = out.get(nd);
    return { p, uv: botUV(p[0], p[2]), bend: o && [o[0] * 0.3, 0, o[1] * 0.3] };
  })));

  // walls: foam band, then pad band
  for (const s of sides) {
    for (const [lo, hi, h0, h1, soft0, soft1] of [
      [botP, midP, () => 0, () => FOAM, -0.3, 0],
      [padLoP, topP, () => FOAM, nd => FOAM + nd.th, 0, 0.35],
    ]) {
      const faces = [];
      for (let i = 1; i < s.nodes.length; i++) {
        const a = s.nodes[i - 1], b = s.nodes[i];
        const v = (nd, j, fn, h, soft) => ({ p: fn(nd), uv: sideUV(s.strip, s.len[j], h(nd)), bend: [0, soft, 0] });
        const a0 = v(a, i - 1, lo, h0, soft0), b0 = v(b, i, lo, h0, soft0);
        const a1 = v(a, i - 1, hi, h1, soft1), b1 = v(b, i, hi, h1, soft1);
        faces.push([a0, b0, b1], [a0, b1, a1]);
      }
      group(faces);
    }
  }

  // the pad peeling off the front edge: foam below, pad's underside above
  const gap = [[F[1], F[2], M[2]], [F[2], F[3], M[2]], [M[2], F[3], M[3]], [M[3], F[3], F[4]]];
  const front = new Set(F);
  group(gap.map(t => t.map(nd => {
    const p = front.has(nd) ? midP(nd) : [nd.x, nd.y + FOAM, nd.z];
    return { p, uv: gapUV(GAPF, p[0], p[2]) };
  })));
  group(gap.map(t => [t[0], t[2], t[1]].map(nd => {
    const p = front.has(nd) ? padLoP(nd) : [nd.x, nd.y + FOAM, nd.z];
    return { p, uv: gapUV(GAPP, p[0], p[2]) };
  })));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map(v => v / 1000), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0 }));
  mesh.name = "sponge";
  const group3 = new THREE.Group();
  group3.name = "sponge";
  group3.add(mesh);
  return group3;
}
