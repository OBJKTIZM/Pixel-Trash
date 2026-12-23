// Plastic fragment: the snapped-off bottom corner of a moulded blue crate.
// Built in millimetres, scaled to metres on the way out.
import * as THREE from "three";

const MM = 0.001, SIZE = 512;
const HX = 60, HZ = 45;          // half footprint
const T = 3;                     // wall and floor thickness
const R = 14;                    // outer corner radius
const CX = HX - R, CZ = -HZ + R; // corner centre
const LA = HX + CX;              // back wall straight run
const LC = R * Math.PI / 2;      // corner
const LB = HZ - CZ;              // side wall straight run
const LEN = LA + LC + LB;

// Point on a wall's face at distance s along the outer path. inset 0 = outside, T = inside.
function path(s, inset = 0) {
  if (s <= LA) return { x: -HX + s, z: -HZ + inset, nx: 0, nz: -1 };
  if (s <= LA + LC) {
    const a = -Math.PI / 2 + (s - LA) / R, c = Math.cos(a), n = Math.sin(a), r = R - inset;
    return { x: CX + c * r, z: CZ + n * r, nx: c, nz: n };
  }
  return { x: HX - inset, z: CZ + (s - LA - LC), nx: 1, nz: 0 };
}
const sA = x => x + HX, sB = z => LA + LC + (z - CZ);

// Top edge, from the back wall's broken end round to the side wall's broken end.
// sb = where the end meets the ground; broken = the edge AFTER this station is a snap.
const ST = [
  { s: 3, sb: 0, h: 17, broken: true },
  { s: sA(-22), h: 30, broken: true },
  { s: sA(-18), h: 55 },                       // the factory rim starts here
  { s: LA, h: 55 },
  { s: LA + LC / 3, h: 55 },
  { s: LA + 2 * LC / 3, h: 55 },
  { s: LA + LC, h: 55 },
  { s: sB(-11), h: 55, broken: true },          // and is snapped off here
  { s: sB(-13.5), h: 37, broken: true },          // short undercut nick
  { s: sB(42), sb: LEN, h: 17 },
];
ST.forEach(p => { if (p.sb === undefined) p.sb = p.s; });
const LAST = ST.length - 1;

// floor snap line, between the two wall ends
const FB = [33, 31], FA = [-20, -9];

const POST = { x: 35, z: -21, r0: 6.4, r1: 5.4, h: 23, n: 6 };
const RIB = { x: 4, t: 3, d: 21, h: 37 };

// ---------------------------------------------------------------- texture atlas
const KW = 2.4;                               // px per mm on the walls
const KF = 1.8;                               // px per mm on the floor
const A = {
  outer: { x: 4, y: 4 }, inner: { x: 4, y: 148 },
  floor: { x: 4, y: 288 }, under: { x: 228, y: 288 },
  postTop: { x: 450, y: 290, w: 56, h: 56 }, postSide: { x: 450, y: 352, w: 58, h: 44 },
  rib: { x: 450, y: 402, w: 58, h: 46 },
  snap: { x: 4, y: 457, w: 504, h: 22 },
  rim: { x: 4, y: 486, w: 300, h: 20 }, ribTop: { x: 312, y: 486, w: 100, h: 20 },
};
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
const uvOuter = (s, y) => uv(A.outer.x + (LEN - s) * KW, A.outer.y + (55 - y) * KW);
const uvInner = (s, y) => uv(A.inner.x + s * KW, A.inner.y + (55 - y) * KW);
const uvFloor = (x, z) => uv(A.floor.x + (x + HX) * KF, A.floor.y + (z + HZ) * KF);
const uvUnder = (x, z) => uv(A.under.x + (x + HX) * KF, A.under.y + (HZ - z) * KF);
const uvIn = (r, a, b) => uv(r.x + 1 + a * (r.w - 2), r.y + 1 + b * (r.h - 2));

// ---------------------------------------------------------------- noise
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const fade = t => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = fade(x - i), v = fade(y - j), w = fade(z - k);
  const p = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(
    lerp(lerp(p(0, 0, 0), p(1, 0, 0), u), lerp(p(0, 1, 0), p(1, 1, 0), u), v),
    lerp(lerp(p(0, 0, 1), p(1, 0, 1), u), lerp(p(0, 1, 1), p(1, 1, 1), u), v), w);
}
const n3 = (p, size, o = 0) => noise(p[0] / size + o, p[1] / size + o * 1.7, p[2] / size + o * 2.3);
const fbm = (p, size, o = 0) => n3(p, size, o) * .55 + n3(p, size / 2.3, o + 9) * .3 + n3(p, size / 5.5, o + 23) * .15;
const sm = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const FADED = [101, 114, 127], CHALK = [164, 172, 176];
const DEEP = [54, 74, 99], SNAP = [106, 123, 140], STRESS = [176, 188, 198];
const DIRT = [57, 49, 38], DUST = [101, 90, 71], FILM = [112, 102, 86], GRIME = [66, 60, 50];

// old plain plastic: soft slow unevenness plus a fine grain
function plain(c, p, px, py) {
  const slow = (fbm(p, 26, 3) - .5) * .17;
  const grain = (hash(px, py, 7) - .5) * .06 + (hash(px >> 1, py >> 1, 11) - .5) * .05;
  return mul(c, 1 + slow + grain);
}

// dirt packed into the inside corner: p is in model space
const IC = [CX + (R - T) * .707, T, CZ - (R - T) * .707];
function dirty(c, p, px, py) {
  const [x, y, z] = p;
  const corner = Math.hypot(x - IC[0], (y - T) * 1.15, z - IC[2]);
  // a narrow fillet running out from the corner along both walls
  const wall = Math.min(Math.abs(z - (-HZ + T)), Math.abs(x - (HX - T)));
  const fillet = Math.hypot(wall, (y - T) * 1.2);
  const reach = 1 - sm(26, 86, corner);
  const warp = (fbm(p, 9, 41) - .5) * 15 + (n3(p, 2.6, 5) - .5) * 5;
  let a = Math.max(1 - sm(13, 34, corner + warp), (1 - sm(3, 13, fillet + warp * .5)) * reach);
  a *= .86 + .22 * n3(p, 3.5, 77);
  if (a <= 0.01) return c;
  let d = mix(DIRT, DUST, sm(.45, .75, fbm(p, 6, 13)) * .7 + sm(6, 22, corner) * .3);
  d = mul(d, 1 + (hash(px, py, 31) - .5) * .28);
  return mix(c, d, Math.min(.96, a));
}

// thin grey-brown film, thickest by the packed corner, gone by the far end
function film(c, p, px, py) {
  const d = Math.hypot(p[0] - IC[0], p[2] - IC[2]) + (fbm(p, 19, 67) - .5) * 30;
  const a = (1 - sm(8, 86, d)) * (.3 + .5 * fbm(p, 7, 71)) + .05 * sm(.35, .7, fbm(p, 14, 73));
  return mix(c, mul(FILM, 1 + (hash(px, py, 43) - .5) * .18), Math.min(.62, Math.max(0, a)));
}

// soft broken grime: `near` runs from 1 at the seam or foot to 0
function grime(c, p, near, gain) {
  if (near <= 0) return c;
  const a = near * sm(.28, .72, fbm(p, 5, 83)) * (.6 + .8 * n3(p, 1.8, 89));
  return mix(c, GRIME, Math.min(.7, a * gain));
}

// distance from (a,b) to a polyline, with the position along it
function near(a, b, line) {
  let best = 1e9, along = 0, run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [x0, y0] = line[i], [x1, y1] = line[i + 1];
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    const t = Math.min(1, Math.max(0, ((a - x0) * dx + (b - y0) * dy) / (l * l)));
    const d = Math.hypot(a - x0 - dx * t, b - y0 - dy * t);
    if (d < best) { best = d; along = run + t * l; }
    run += l;
  }
  return { d: best, along, len: run };
}

// white stress blush beside a snap: patchy, feathered, streaked away from the edge
function stress(c, p, line, a, b, gain = 1) {
  const e = near(a, b, line);
  if (e.d > 10) return c;
  // uneven along the snap: strong in places, barely there in others
  const patch = sm(.34, .72, noise(e.along / 16 + 4.2, .5, 2.5));
  const w = (1.2 + 5 * patch) * (.45 + 1.1 * fbm(p, 4.5, 55));
  const dabs = .35 + 1.3 * sm(.3, .75, fbm(p, 2.4, 8));
  const al = Math.pow(1 - sm(0, w, e.d), 1.3) * (.12 + .62 * patch) * dabs * gain;
  return mix(c, STRESS, Math.min(.7, al));
}

const SNAP_A = [[ST[0].sb, 0], [ST[0].s, ST[0].h], [ST[1].s, ST[1].h], [ST[2].s, ST[2].h]];
const SNAP_B = [[ST[7].s, ST[7].h], [ST[8].s, ST[8].h], [ST[9].s, ST[9].h], [ST[9].sb, 0]];
// the crack: in from the long snap on the side wall (s, y)
const CRACK = [[sB(19), 28], [sB(16), 23], [sB(17.5), 19.5], [sB(12), 14], [sB(11), 10.5], [sB(7), 7]];

function crack(c, s, y, p) {
  const e = near(s + (n3(p, 3, 61) - .5) * 1.6, y, CRACK);
  if (e.d > 4) return c;
  const t = e.along / e.len;
  const w = lerp(1.05, .25, t);
  // blush round the crack, then a dark slit with one pale lip
  c = mix(c, STRESS, (1 - sm(w, w + 2.6, e.d)) * .42 * sm(.3, .7, n3(p, 4, 19)));
  const lip = near(s - 1.1, y - .5, CRACK).d;
  c = mix(c, STRESS, (1 - sm(w * .4, w * 1.3, lip)) * .55 * (1 - t * .7));
  return mix(c, [22, 33, 48], (1 - sm(w * .55, w * 1.15, e.d)) * .92);
}

function outerColour(s, y, px, py) {
  const q = path(s), p = [q.x, y, q.z];
  let c = plain(FADED, p, px, py);
  // chalky sun bleaching along the top, heaviest round the corner
  const hot = 1 - sm(14, 75, Math.abs(s - (LA + LC * .4)));
  const front = 41 - hot * 13 + (fbm(p, 17, 2) - .5) * 30 + (n3(p, 4.5, 15) - .5) * 9;
  let b = sm(front - 7, front + 10, y);
  b *= .58 + .55 * fbm(p, 7, 29) + (n3(p, 1.7, 33) - .5) * .35;
  c = mix(c, mul(CHALK, 1 + (hash(px, py, 3) - .5) * .09), Math.min(.95, Math.max(0, b)));
  // moulded stiffening lip under the factory rim
  if (s > ST[2].s - 1 && s < ST[7].s + 2) {
    const d = y - 46.5;
    if (d > -2.6 && d <= 0) c = mul(c, 1 - .34 * (1 - sm(0, 2.6, -d)));
    else if (d > 0 && d < 2.2) c = mix(c, [205, 216, 222], .45 * (1 - sm(.4, 2.2, d)));
    if (y > 53.6) c = mix(c, [205, 216, 222], .12);
    if (y < 46.5) {
      const run = 3 + 11 * sm(.4, .85, noise(s / 4.5, 1.5, 6.5));
      c = grime(c, p, 1 - sm(0, run, 46.5 - y), 1.05);
    }
  }
  c = stress(c, p, SNAP_A, s, y);
  c = stress(c, p, SNAP_B, s, y);
  return crack(c, s, y, p);
}

function innerColour(s, y, px, py) {
  const q = path(s, T), p = [q.x, y, q.z];
  let c = plain(DEEP, p, px, py);
  if (s > ST[2].s - 1 && s < ST[7].s + 2 && y > 52.5) c = mix(c, FADED, .7 * sm(52.5, 54, y));
  if (s > ST[2].s - 1 && s < ST[7].s + 2 && y <= 53)
    c = grime(c, p, 1 - sm(0, 8, 53 - y), .7);
  c = stress(c, p, SNAP_A, s, y, .85);
  c = stress(c, p, SNAP_B, s, y, .85);
  c = crack(c, s, y, p);
  // soft shade where wall meets floor
  c = mul(c, 1 - .2 * (1 - sm(T, T + 7, y)));
  return dirty(c, p, px, py);
}

const FLOOR_SNAP = [[HX - 1.5, HZ], FB, FA, [-HX, -HZ + 1.5]];

function floorColour(x, z, px, py) {
  const p = [x, T, z];
  let c = film(plain(DEEP, p, px, py), p, px, py);
  c = stress(c, p, FLOOR_SNAP, x, z, .7);
  // junction shade along walls, under the post and beside the rib
  const wall = Math.min(z - (-HZ + T), (HX - T) - x);
  c = mul(c, 1 - .2 * (1 - sm(0, 6, wall)));
  c = mul(c, 1 - .24 * (1 - sm(POST.r0, POST.r0 + 4, Math.hypot(x - POST.x, z - POST.z))));
  if (z < -HZ + T + RIB.d) c = mul(c, 1 - .2 * (1 - sm(RIB.t / 2, RIB.t / 2 + 3, Math.abs(x - RIB.x))));
  // a shallow ejector-pin ring left by the mould
  const r = Math.hypot(x - 11, z + 17), side = (x - 11 + z + 17) / (r * 1.414 || 1);
  const ring = 1 - sm(.3, 1.4, Math.abs(r - 4.6));
  c = mul(c, 1 - ring * side * .2);
  const foot = Math.hypot(x - POST.x, z - POST.z) - POST.r0;
  c = grime(c, p, 1 - sm(.5, 6, foot), 1.3);
  return dirty(c, p, px, py);
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(84,100,116)";
  g.fillRect(0, 0, SIZE, SIZE);
  const img = g.getImageData(0, 0, SIZE, SIZE);
  const fill = (x0, y0, w, h, f) => {
    for (let py = Math.max(0, y0); py < Math.min(SIZE, y0 + h); py++)
      for (let px = Math.max(0, x0); px < Math.min(SIZE, x0 + w); px++) {
        const c = f(px + .5 - x0, py + .5 - y0, px, py), i = (py * SIZE + px) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
  };
  const ww = Math.ceil(LEN * KW), wh = Math.ceil(55 * KW);
  fill(A.outer.x - 4, A.outer.y - 4, ww + 8, wh + 8, (u, v, px, py) =>
    outerColour(LEN - (u - 4) / KW, 55 - (v - 4) / KW, px, py));
  fill(A.inner.x - 4, A.inner.y - 4, ww + 8, wh + 8, (u, v, px, py) =>
    innerColour((u - 4) / KW, 55 - (v - 4) / KW, px, py));
  const fw = Math.ceil(2 * HX * KF), fh = Math.ceil(2 * HZ * KF);
  fill(A.floor.x - 4, A.floor.y - 4, fw + 8, fh + 5, (u, v, px, py) =>
    floorColour((u - 4) / KF - HX, (v - 4) / KF - HZ, px, py));
  fill(A.under.x - 4, A.under.y - 4, fw + 8, fh + 5, (u, v, px, py) => {
    const x = (u - 4) / KF - HX, z = HZ - (v - 4) / KF, p = [x, 0, z];
    return stress(plain(FADED, p, px, py), p, FLOOR_SNAP, x, z, .9);
  });
  // screw post top: pale worn face, pilot hole
  const pt = A.postTop;
  fill(pt.x, pt.y, pt.w, pt.h, (u, v, px, py) => {
    const x = (u / pt.w - .5) * 2 * POST.r1, z = (v / pt.h - .5) * 2 * POST.r1;
    const r = Math.hypot(x, z), p = [POST.x + x, POST.h, POST.z + z];
    let c = plain(mix(DEEP, SNAP, .42), p, px, py);
    const lit = (x + z) / (r * 1.414 || 1);
    c = mul(c, 1 + (1 - sm(.3, 1.1, Math.abs(r - 3))) * lit * .4);
    return mix(c, [13, 22, 36], 1 - sm(2.1, 2.8, r));
  });
  const ps = A.postSide;
  fill(ps.x, ps.y, ps.w, ps.h, (u, v, px, py) => {
    const a = u / ps.w * Math.PI * 2, y = POST.h - v / ps.h * (POST.h - T);
    const p = [POST.x + Math.cos(a) * POST.r0, y, POST.z + Math.sin(a) * POST.r0];
    let c = plain(mix(DEEP, SNAP, .08), p, px, py);
    c = mul(c, 1 - .22 * (1 - sm(T, T + 6, y)));
    c = mix(c, SNAP, .5 * sm(POST.h - 1.8, POST.h, y));
    c = grime(c, p, 1 - sm(T, T + 7, y), 1.3);
    return dirty(c, p, px, py);
  });
  const rb = A.rib;
  fill(rb.x, rb.y, rb.w, rb.h, (u, v, px, py) => {
    const z = -HZ + T + u / rb.w * RIB.d, y = T + (1 - v / rb.h) * (RIB.h - T);
    const p = [RIB.x, y, z];
    let c = plain(mix(DEEP, SNAP, .1), p, px, py);
    c = mul(c, 1 - .24 * (1 - sm(0, 4, Math.min(z + HZ - T, y - T))));
    return dirty(c, p, px, py);
  });
  // snapped faces: the material's own inside, paler, grainier, short streaks
  const sn = A.snap;
  fill(sn.x - 3, sn.y - 3, sn.w + 6, sn.h + 6, (u, v, px, py) => {
    const k = (hash(px >> 1, py >> 1, 91) - .5) * .2 + (noise(u / 2.5, v / 9, 4) - .5) * .22
      + (noise(u / 40, 3, 4) - .5) * .18;
    let c = mul(SNAP, 1 + k);
    return mix(c, STRESS, sm(.45, .9, noise(u / 13, v / 6, 12) * .7 + noise(u / 3, v / 3, 17) * .3) * .6);
  });
  const rm = A.rim;
  fill(rm.x - 3, rm.y - 3, rm.w + 6, rm.h + 4, (u, v, px, py) => {
    const p = [u * .7, 55, v * .2];
    return mix(plain(FADED, p, px, py), CHALK, .12 + .8 * sm(.3, .75, fbm(p, 12, 8)));
  });
  const rt = A.ribTop;
  fill(rt.x - 3, rt.y - 3, rt.w + 6, rt.h + 6, (u, v, px, py) =>
    plain(mix(DEEP, SNAP, .5), [u * .4, v * .2, 0], px, py));
  g.putImageData(img, 0, 0);

  // moulded part mark on the outside of the side wall: raised, same plastic
  const mx = A.outer.x + (LEN - sB(-10)) * KW, my = A.outer.y + (55 - 18) * KW;
  g.textAlign = "center"; g.textBaseline = "middle";
  g.lineJoin = "round";
  const stamp = (dx, dy, style) => {
    g.fillStyle = g.strokeStyle = style; g.lineWidth = 1.6;
    g.font = "bold 15px Arial, sans-serif";
    g.fillText("PP  K-72", mx + dx, my + dy);
    g.strokeRect(mx - 39 + dx, my - 12 + dy, 78, 24);
  };
  stamp(-1.2, -1.2, "rgba(196,212,224,.55)");
  stamp(1.3, 1.3, "rgba(22,40,60,.55)");
  stamp(0, 0, "rgb(104,117,130)");

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry
export default function make() {
  const pos = [], nor = [], uvs = [];
  const V = a => new THREE.Vector3(...a);

  // one triangle; wound to agree with `out`, flat-shaded unless normals are given
  function tri(v, t, out, n) {
    let face = V(v[1]).sub(V(v[0])).cross(V(v[2]).sub(V(v[0])));
    const flip = face.dot(V(out)) < 0;
    face.normalize();
    if (flip) face.negate();
    for (const i of flip ? [0, 2, 1] : [0, 1, 2]) {
      pos.push(v[i][0] * MM, v[i][1] * MM, v[i][2] * MM);
      nor.push(...(n ? n[i] : [face.x, face.y, face.z]));
      uvs.push(...t[i]);
    }
  }
  const quad = (v, t, out, n) => {
    for (const k of [[0, 1, 2], [0, 2, 3]])
      tri(k.map(i => v[i]), k.map(i => t[i]), out, n && k.map(i => n[i]));
  };
  // a flat polygon: `flat` gives the 2D points used to cut it up
  const poly = (v, t, flat, out, n) => {
    const pts = flat.map(f => new THREE.Vector2(f[0], f[1]));
    for (const k of THREE.ShapeUtils.triangulateShape(pts, []))
      tri(k.map(i => v[i]), k.map(i => t[i]), out, n && k.map(i => n[i]));
  };

  const wallPoint = (s, y, inset) => { const q = path(s, inset); return [q.x, y, q.z]; };

  // the two faces of the walls
  for (const inside of [false, true]) {
    const inset = inside ? T : 0, y0 = inside ? T : 0, dir = inside ? -1 : 1;
    const tuv = inside ? uvInner : uvOuter;
    const normal = s => { const q = path(s); return [q.nx * dir, 0, q.nz * dir]; };
    const run = (list, out) => {
      poly(list.map(([s, y]) => wallPoint(s, y, inset)), list.map(([s, y]) => tuv(s, y)), list, out,
        list.map(() => out));
    };
    // back wall, straight
    run([[ST[0].sb, y0], [LA, y0], [ST[3].s, ST[3].h], [ST[2].s, ST[2].h], [ST[1].s, ST[1].h], [ST[0].s, ST[0].h]],
      [0, 0, -dir]);
    // corner, smooth
    for (let i = 3; i < 6; i++) {
      const a = ST[i].s, b = ST[i + 1].s;
      const l = [[a, y0], [b, y0], [b, 55], [a, 55]];
      const mid = normal((a + b) / 2);
      quad(l.map(([s, y]) => wallPoint(s, y, inset)), l.map(([s, y]) => tuv(s, y)), mid,
        l.map(([s]) => normal(s)));
    }
    // side wall, straight
    run([[LA + LC, y0], [ST[9].sb, y0], [ST[9].s, ST[9].h], [ST[8].s, ST[8].h], [ST[7].s, ST[7].h], [ST[6].s, ST[6].h]],
      [dir, 0, 0]);
  }

  // the thickness along the top: snapped faces, and the factory rim
  let snapU = 0, rimU = 0;
  const snapStrip = len => {
    const a = snapU / 340; snapU += len; return [a, snapU / 340];
  };
  for (let i = 0; i < LAST; i++) {
    const p = ST[i], q = ST[i + 1];
    const v = [wallPoint(p.s, p.h, 0), wallPoint(q.s, q.h, 0), wallPoint(q.s, q.h, T), wallPoint(p.s, p.h, T)];
    const m = path((p.s + q.s) / 2), ds = q.s - p.s, dh = q.h - p.h;
    const out = [m.nz * dh, ds, -m.nx * dh]; // tangent is (-nz, nx)
    let t;
    if (p.broken) {
      const [a, b] = snapStrip(Math.hypot(ds, dh));
      t = [uvIn(A.snap, a, 0), uvIn(A.snap, b, 0), uvIn(A.snap, b, 1), uvIn(A.snap, a, 1)];
    } else {
      const a = rimU / 170; rimU += ds; const b = rimU / 170;
      t = [uvIn(A.rim, a, 0), uvIn(A.rim, b, 0), uvIn(A.rim, b, 1), uvIn(A.rim, a, 1)];
    }
    quad(v, t, out);
  }

  // the two snapped wall ends
  for (const [p, out] of [[ST[0], [-1, .3, 0]], [ST[LAST], [0, .3, 1]]]) {
    const [a, b] = snapStrip(p.h);
    quad([wallPoint(p.sb, 0, 0), wallPoint(p.s, p.h, 0), wallPoint(p.s, p.h, T), wallPoint(p.sb, T, T)],
      [uvIn(A.snap, a, 0), uvIn(A.snap, b, 0), uvIn(A.snap, b, 1), uvIn(A.snap, a, 1)], out);
  }

  // floor: inside face and the face it rests on
  const corner = [LA, LA + LC / 3, LA + 2 * LC / 3, LA + LC];
  for (const [inset, y, tuv, ny] of [[T, T, uvFloor, 1], [0, 0, uvUnder, -1]]) {
    const ring = [ST[0].sb, ...corner, ST[LAST].sb].map(s => wallPoint(s, y, inset));
    ring.push([FB[0], y, FB[1]], [FA[0], y, FA[1]]);
    poly(ring, ring.map(p => tuv(p[0], p[2])), ring.map(p => [p[0], p[2]]), [0, ny, 0]);
  }
  // floor's snapped edge
  const top = [wallPoint(ST[LAST].sb, T, T), [FB[0], T, FB[1]], [FA[0], T, FA[1]], wallPoint(ST[0].sb, T, T)];
  const bot = [wallPoint(ST[LAST].sb, 0, 0), [FB[0], 0, FB[1]], [FA[0], 0, FA[1]], wallPoint(ST[0].sb, 0, 0)];
  for (let i = 0; i < 3; i++) {
    const dx = top[i + 1][0] - top[i][0], dz = top[i + 1][2] - top[i][2];
    const [a, b] = snapStrip(Math.hypot(dx, dz));
    quad([bot[i], bot[i + 1], top[i + 1], top[i]],
      [uvIn(A.snap, a, 1), uvIn(A.snap, b, 1), uvIn(A.snap, b, 0), uvIn(A.snap, a, 0)], [dz, .2, -dx]);
  }

  // stiffening rib: a gusset from the back wall down to the floor
  const zw = -HZ + T, x0 = RIB.x - RIB.t / 2, x1 = RIB.x + RIB.t / 2;
  for (const [x, o] of [[x0, -1], [x1, 1]]) {
    tri([[x, T, zw], [x, RIB.h, zw], [x, T, zw + RIB.d]],
      [uvIn(A.rib, 0, 1), uvIn(A.rib, 0, 0), uvIn(A.rib, 1, 1)], [o, 0, 0]);
  }
  quad([[x0, RIB.h, zw], [x1, RIB.h, zw], [x1, T, zw + RIB.d], [x0, T, zw + RIB.d]],
    [uvIn(A.ribTop, 0, 0), uvIn(A.ribTop, 0, 1), uvIn(A.ribTop, 1, 1), uvIn(A.ribTop, 1, 0)], [0, 1, 1]);

  // screw post
  const ring = (r, y) => Array.from({ length: POST.n }, (_, i) => {
    const a = i / POST.n * Math.PI * 2;
    return { p: [POST.x + Math.cos(a) * r, y, POST.z + Math.sin(a) * r], n: [Math.cos(a), 0, Math.sin(a)] };
  });
  const lo = ring(POST.r0, T), hi = ring(POST.r1, POST.h);
  for (let i = 0; i < POST.n; i++) {
    const j = (i + 1) % POST.n, u0 = i / POST.n, u1 = (i + 1) / POST.n;
    const mid = [lo[i].n[0] + lo[j].n[0], 0, lo[i].n[2] + lo[j].n[2]];
    quad([lo[i].p, lo[j].p, hi[j].p, hi[i].p],
      [uvIn(A.postSide, u0, 1), uvIn(A.postSide, u1, 1), uvIn(A.postSide, u1, 0), uvIn(A.postSide, u0, 0)],
      mid, [lo[i].n, lo[j].n, hi[j].n, hi[i].n]);
  }
  poly(hi.map(h => h.p),
    hi.map(h => uvIn(A.postTop, .5 + h.n[0] * .5, .5 + h.n[2] * .5)),
    hi.map(h => [h.p[0], h.p[2]]), [0, 1, 0]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paint(), roughness: .72, metalness: 0 }));
  mesh.name = "crate_corner";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "plastic_fragment";
  group.add(mesh);
  return group;
}
