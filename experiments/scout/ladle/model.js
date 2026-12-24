// A white enamel soup ladle, lying as it fell. Built in millimetres, settled, then scaled to metres.
// Local frame before it falls: rim of the bowl in the XZ plane at y = 0, handle rising towards +X.
import * as THREE from "three";

const SIDES = 18, R_OUT = 45, R_IN = 42.6, THICK = 3;
const TEX = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rad = THREE.MathUtils.degToRad;

/* ---------- geometry ---------- */
function build() {
  const tris = []; // {v:[{p,n,uv,s,w,hw}], region, mass}
  const tri = (region, mass, a, b, c) => {
    const face = V(0, 0, 0).subVectors(b.p, a.p).cross(V(0, 0, 0).subVectors(c.p, a.p));
    const want = V(0, 0, 0).add(a.n).add(b.n).add(c.n);
    tris.push({ region, mass, v: face.dot(want) < 0 ? [a, c, b] : [a, b, c] });
  };
  const quad = (region, mass, a, b, c, d) => { tri(region, mass, a, b, c); tri(region, mass, a, c, d); };

  // Bowl: half a sphere outside and inside, and the flat lip between them.
  const bowlVert = (r, beta, i, inner) => {
    const a = (i / SIDES) * Math.PI * 2, b = rad(beta);
    const dir = V(Math.sin(b) * Math.cos(a), -Math.cos(b), Math.sin(b) * Math.sin(a));
    const k = (beta / 90) * 124;
    return {
      p: dir.clone().multiplyScalar(r),
      n: inner ? dir.clone().negate() : dir.clone(),
      uv: [(inner ? 384 : 128) + k * Math.cos(a), 128 + k * Math.sin(a)],
    };
  };
  // two rings outside, where the profile is the outline; one is enough inside
  for (const [r, inner, rings] of [[R_OUT, false, [90, 61, 31]], [R_IN, true, [90, 50]]]) {
    const region = inner ? "in" : "out", mass = 0.6;
    for (let i = 0; i < SIDES; i++) {
      for (let j = 0; j < rings.length - 1; j++) {
        quad(region, mass,
          bowlVert(r, rings[j], i, inner), bowlVert(r, rings[j], i + 1, inner),
          bowlVert(r, rings[j + 1], i + 1, inner), bowlVert(r, rings[j + 1], i, inner));
      }
      const low = rings[rings.length - 1];
      tri(region, mass, bowlVert(r, low, i, inner), bowlVert(r, low, i + 1, inner), bowlVert(r, 0, 0, inner));
    }
  }
  const lip = (r, i, v) => {
    const a = (i / SIDES) * Math.PI * 2;
    return { p: V(r * Math.cos(a), 0, r * Math.sin(a)), n: V(0, 1, 0), uv: [4 + (i / SIDES) * 504, v] };
  };
  for (let i = 0; i < SIDES; i++) {
    quad("rim", 0.6, lip(R_OUT, i, 402), lip(R_OUT, i + 1, 402), lip(R_IN, i + 1, 418), lip(R_IN, i, 418));
  }

  // Handle: a flat strip along a path. Riveted foot on the wall, neck, straight, tired bend, straight, hook.
  const path = []; // {p, hw}
  const dir = (pitch, yaw) =>
    V(Math.cos(rad(pitch)) * Math.cos(rad(yaw)), Math.sin(rad(pitch)), Math.cos(rad(pitch)) * Math.sin(rad(yaw)));
  const yaws = []; // one for every segment
  const add = (p, hw, yaw = 0, th = THICK) => { if (path.length) yaws.push(yaw); path.push({ p, hw, th }); };
  // The foot lies on the wall's own slope, drawn in at its edges as the wall curves away.
  const foot = (y, hw, out = 0.8) => {
    const slope = V(R_OUT * (1 - Math.sin(rad(61))), R_OUT * Math.cos(rad(61)), 0).normalize();
    const wall = V(R_OUT + (y * slope.x) / slope.y, y, 0);
    return wall.addScaledVector(V(slope.y, -slope.x, 0), out).add(V(-hw * Math.tan(rad(180 / SIDES)), 0, 0));
  };
  add(foot(-13.5, 5, 0.2), 5, 0, 1.8); // the end all but flush
  add(foot(0, 7.6), 7.6, 0, 2.6);
  const P2 = V(53.5, 13, 0);
  add(P2, 8.8);
  let at = P2.clone().addScaledVector(dir(42, 0), 86);
  add(at, 7.9);
  const BEND = { pitch: -18, yaw: 10 }; // about 20 degrees in all
  for (let i = 1; i <= 3; i++) {
    const yaw = (BEND.yaw * i) / 4;
    at = at.clone().addScaledVector(dir(42 + (BEND.pitch * i) / 4, yaw), 7);
    add(at, 7.9 - i * 0.12, yaw);
  }
  const END_PITCH = 42 + BEND.pitch;
  const H = at.clone().addScaledVector(dir(END_PITCH, BEND.yaw), 80); // where the hook starts
  add(H, 6.7, BEND.yaw);
  const hookIndex = path.length - 1;
  // Hook: curls over and down, away from the bowl.
  const fwd = dir(0, BEND.yaw);
  const HOOK_R = 14, a0 = 90 + END_PITCH, sweep = 208, N = 6;
  const centre = H.clone().addScaledVector(fwd, -HOOK_R * Math.cos(rad(a0))).add(V(0, -HOOK_R * Math.sin(rad(a0)), 0));
  for (let i = 1; i <= N; i++) {
    const a = rad(a0 - (sweep * i) / N);
    const p = centre.clone().addScaledVector(fwd, HOOK_R * Math.cos(a)).add(V(0, HOOK_R * Math.sin(a), 0));
    add(p, [6.6, 6.5, 6.4, 6.3, 6, 5.5][i - 1], BEND.yaw);
  }

  // A frame for every segment, then one ring of four corners at every path point.
  const seg = [];
  let s = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const t = V(0, 0, 0).subVectors(path[i + 1].p, path[i].p);
    const len = t.length(); t.normalize();
    const yaw = rad(yaws[i]);
    const w = V(-Math.sin(yaw), 0, Math.cos(yaw));        // across the strip
    w.addScaledVector(t, -w.dot(t)).normalize();
    const n = V(0, 0, 0).crossVectors(w, t).normalize();   // out of the top face
    seg.push({ t, w, n, s0: s, s1: s + len });
    s += len;
  }
  path.forEach((q, i) => {
    const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)];
    q.w = a.w.clone().add(b.w).normalize();
    q.n = a.n.clone().add(b.n).normalize();
    q.miter = 1 / Math.max(0.6, q.n.dot(a.n));
    q.s = i === 0 ? 0 : a.s1;
  });
  const total = s;
  const corner = (i, side, up, faceN, region) => {
    const q = path[i];
    const p = q.p.clone().addScaledVector(q.w, side * q.hw).addScaledVector(q.n, (up * q.th * q.miter) / 2);
    const u = 4 + (q.s / total) * 504;
    let v;
    if (region === "htop") v = 286 + side * q.hw * 2.2;
    else if (region === "hbot") v = 338 + side * q.hw * 2.2;
    else v = (side > 0 ? 370 : 384) + (up > 0 ? 0 : 9);
    return { p, n: faceN, uv: [u, v], s: q.s, w: side * q.hw, hw: q.hw, mid: q.p };
  };
  for (let i = 0; i < seg.length; i++) {
    const g = seg[i];
    for (const [region, up] of [["htop", 1], ["hbot", -1]]) {
      const n0 = path[i].n.clone().multiplyScalar(up), n1 = path[i + 1].n.clone().multiplyScalar(up);
      quad(region, 1.5,
        corner(i, -1, up, n0, region), corner(i, 1, up, n0, region),
        corner(i + 1, 1, up, n1, region), corner(i + 1, -1, up, n1, region));
    }
    for (const side of [1, -1]) {
      const n = g.w.clone().multiplyScalar(side);
      quad("hside", 0,
        corner(i, side, 1, n, "hside"), corner(i, side, -1, n, "hside"),
        corner(i + 1, side, -1, n, "hside"), corner(i + 1, side, 1, n, "hside"));
    }
  }
  for (const [i, n] of [[0, seg[0].t.clone().negate()], [path.length - 1, seg[seg.length - 1].t.clone()]]) {
    quad("hside", 0,
      corner(i, -1, 1, n, "hside"), corner(i, 1, 1, n, "hside"),
      corner(i, 1, -1, n, "hside"), corner(i, -1, -1, n, "hside"));
  }
  const bend = (path[hookIndex - 4].s + path[hookIndex - 1].s) / 2;
  return { tris, path, total, hookIndex, bend };
}

/* ---------- how it lies: lower the centre of weight until it rests ---------- */
function settle(tris) {
  const c = V(0, 0, 0);
  let m = 0;
  const pts = [];
  for (const t of tris) {
    const [a, b, d] = t.v;
    const area = V(0, 0, 0).subVectors(b.p, a.p).cross(V(0, 0, 0).subVectors(d.p, a.p)).length() / 2;
    const w = area * t.mass;
    c.addScaledVector(V(0, 0, 0).add(a.p).add(b.p).add(d.p), w / 3);
    m += w;
    for (const q of t.v) pts.push(q.p);
  }
  c.divideScalar(m);
  const height = (d) => { let h = -Infinity; for (const p of pts) h = Math.max(h, (p.x - c.x) * d.x + (p.y - c.y) * d.y + (p.z - c.z) * d.z); return h; };
  let down = V(0, -1, 0), best = height(down), stepSize = 0.12;
  while (stepSize > 0.0002) {
    const e1 = V(0, 0, 1).cross(down).normalize(), e2 = down.clone().cross(e1);
    let next = null;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const d = down.clone().addScaledVector(e1, Math.cos(a) * stepSize).addScaledVector(e2, Math.sin(a) * stepSize).normalize();
      const h = height(d);
      if (h < best - 1e-6) { best = h; next = d; }
    }
    if (next) down = next; else stepSize /= 2;
  }
  return down;
}

/* ---------- paint ---------- */
const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 1440662683) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const fade = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// -1..1, with a few octaves; size in mm
const fbm = (p, size, o = 0) =>
  ((noise(p.x / size + o, p.y / size, p.z / size) - 0.5) * 1.2 +
   (noise(p.x / size * 2.3, p.y / size * 2.3 + o, p.z / size * 2.3) - 0.5) * 0.7 +
   (noise(p.x / size * 5.1, p.y / size * 5.1, p.z / size * 5.1 + o) - 0.5) * 0.45);
const smooth = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];

const WHITE = [212, 207, 193], BLACK = [40, 39, 37];
const RUST = [102, 74, 54], DEEP = [52, 38, 31], STAIN = [160, 134, 102];
const SCALE = [150, 147, 136], CRUST = [181, 178, 166], TIDE = [120, 114, 99];

// Enamel gone at a chip: m is how far inside it we are (> 0 inside, in mm).
function chip(col, m, p) {
  col = mix(col, STAIN, smooth(-3.2, -0.2, m + fbm(p, 2.5, 7) * 2) * 0.6);
  if (m <= -0.7) return col;
  let steel = mix(RUST, DEEP, smooth(-0.15, 0.3, fbm(p, 3.2, 3) + (m - 1.6) * 0.12));
  steel = mix(steel, [122, 91, 64], smooth(0.2, 0.55, fbm(p, 1.8, 11)) * 0.55);
  return mix(col, steel, smooth(-0.6, 0.5, m));
}

// Chips on the lip: angle (deg), how far round (mm), how far down (mm). +Z is 90.
const LIP = [
  [76, 10.5, 9], [93, 8, 3.5], [61, 6, 2.6],
  [214, 5.5, 4.2],
  [318, 3.5, 2.2],
];
function lipChips(col, p) {
  const ang = Math.atan2(p.z, p.x), depth = -p.y;
  let m = -99, run = 0;
  for (const [deg, along, deep] of LIP) {
    let d = ang - rad(deg);
    d = Math.atan2(Math.sin(d), Math.cos(d)) * R_OUT;
    const e = Math.hypot(d / along, depth / deep);
    m = Math.max(m, (1 - e) * Math.min(along, deep * 1.4) + fbm(p, 4, 1) * 3.2);
    // a dried rusty run below the bigger chips, soft at the end
    if (deep > 3) run = Math.max(run, smooth(3.6, 0.4, Math.abs(d + fbm(p, 9, 5) * 4 + 1)) * smooth(deep + 20, deep, depth) * smooth(0, deep, depth));
  }
  col = mix(col, STAIN, run * (0.55 + fbm(p, 3, 9) * 0.5));
  return chip(col, m, p);
}

function colour(region, a, down, info) {
  const p = a.p;
  // old enamel: slow unevenness, then a very fine grain
  let col = WHITE.map((v) => v * (1 + fbm(p, 24, 2) * 0.05));
  col = mix(col, [196, 188, 166], smooth(-0.05, 0.5, fbm(p, 34, 4)) * 0.45);

  if (region === "in") {
    // scale where the last water stood: level, in the way it lies
    const level = p.clone().normalize().dot(down) + fbm(p, 15, 8) * 0.085 + fbm(p, 5, 6) * 0.025;
    const inside = smooth(0.655, 0.70, level);
    let scale = mix(SCALE, CRUST, smooth(-0.1, 0.4, fbm(p, 9, 12)));
    scale = mix(scale, [128, 123, 110], smooth(0.05, 0.5, fbm(p, 4, 13)) * 0.6);
    col = mix(col, scale, inside * (0.86 + fbm(p, 6, 14) * 0.25));
    const tide = smooth(0.07, 0.0, Math.abs(level - 0.70 + fbm(p, 3, 16) * 0.04));
    col = mix(col, TIDE, tide * Math.min(0.8, Math.max(0, 0.35 + fbm(p, 13, 15) * 1.2)));
    col = mix(col, SCALE, smooth(0.54, 0.67, level) * (1 - inside) * 0.28);
    // two rivet heads where the handle is fixed
    for (const y of [-13, -5]) {
      if (p.x < 20) continue;
      const d = Math.hypot(p.z, p.y - y);
      col = mix(col, [146, 140, 126], smooth(1.3, 0, Math.abs(d - 3)) * 0.75);
      col = mix(col, [236, 232, 220], smooth(2.4, 0, Math.hypot(p.z, p.y - y - 1)) * 0.6);
    }
    col = lipChips(col, p);
  } else if (region === "out" || region === "rim") {
    col = lipChips(col, p);
  } else {
    const face = region === "htop" || region === "hbot";
    // dull black edge, wrapping a little onto both faces
    const edge = face ? smooth(-2.5, -1.7, Math.abs(a.w) - a.hw + fbm(p, 7, 21) * 0.5) : 1;
    const black = BLACK.map((v) => v * (1 + fbm(p, 12, 22) * 0.2));
    col = mix(col, black, edge * smooth(9, 15, a.s + fbm(p, 3, 26) * 3));
    if (region === "hbot") { // on the tab this is the outward face
      for (const s of [4, 11]) {
        const d = Math.hypot(a.w, a.s - s);
        col = mix(col, [128, 122, 108], smooth(1.4, 0, Math.abs(d - 3.1)) * 0.85);
        col = mix(col, [240, 236, 224], smooth(2.6, 0, Math.hypot(a.w + 0.9, a.s - s - 0.9)) * 0.7);
      }
    }
    // hook: enamel gone at the tip, and on the crown where it has knocked about
    const rough = fbm(p, 6, 23) * 5 + fbm(p, 2.2, 24) * 2.5;
    const tip = a.s - (info.total - 11) + rough;
    const crown = (1 - Math.hypot((a.s - info.crown - 2) / 11, (a.w - 5) / 8.5)) * 7 + rough * 0.7;
    const back = (1 - Math.hypot((a.s - info.crown + 17) / 7, (a.w + a.hw) / 4)) * 4 + rough * 0.4;
    // short runs from the crown chip down towards the straight part
    const run = smooth(info.crown - 34, info.crown - 6, a.s) * smooth(info.crown + 2, info.crown - 8, a.s) * smooth(3.2, 0.5, Math.abs(a.w - 3.5 + fbm(p, 8, 25) * 4));
    col = mix(col, STAIN, run * 0.6);
    // the outside of the bend is the top face: enamel cracked from the edge, a little of it gone
    let knock = -99;
    if (region !== "hbot") {
      const ds = a.s - info.bend, in_ = a.hw - a.w; // distance in from the front edge
      knock = (1 - Math.hypot(ds / 8, in_ / 7.5)) * 4.5 + fbm(p, 4, 31) * 4.5 + fbm(p, 1.8, 32) * 1.6;
      col = mix(col, STAIN, smooth(13, 3, Math.hypot(ds * 0.8, in_) + fbm(p, 4, 33) * 6) * 0.45);
      if (region === "htop") {
        for (const [from, lean, len] of [[-7, -0.45, 13], [1.5, 0.2, 15.5], [8, 0.55, 9]]) {
          const t = in_ / len;
          if (t < 0 || t > 1) continue;
          const d = Math.abs(ds - from - lean * in_ - (noise(in_ / 2.6, from, 0) - 0.5) * 2);
          col = mix(col, [92, 76, 60], smooth(0.75 * (1 - t) + 0.15, 0.1, d) * smooth(1, 0.75, t) * 0.9);
        }
      }
    }
    col = chip(col, Math.max(tip, crown, back, knock), p);
  }
  const grain = 1 + (noise(p.x / 0.9, p.y / 0.9, p.z / 0.9) - 0.5) * 0.07 + (noise(p.x / 1.7 + 31, p.y / 1.7, p.z / 1.7) - 0.5) * 0.045;
  return col.map((v) => v * grain);
}

function paint(tris, down, info) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const done = new Uint8Array(TEX * TEX);
  for (let i = 0; i < TEX * TEX; i++) img.data.set([...WHITE, 255], i * 4);
  const p = V(0, 0, 0);
  for (const pad of [0, 2.5]) {
    for (const t of tris) {
      const [a, b, c] = t.v;
      const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
      const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(det) < 1e-6) continue;
      // how much each weight may go below zero: pad pixels beyond the opposite edge
      const ea = (pad * Math.hypot(cx - bx, cy - by)) / Math.abs(det) + 1e-4;
      const eb = (pad * Math.hypot(ax - cx, ay - cy)) / Math.abs(det) + 1e-4;
      const ec = (pad * Math.hypot(bx - ax, by - ay)) / Math.abs(det) + 1e-4;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy) - pad)); y <= Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + pad)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx) - pad)); x <= Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + pad)); x++) {
          const k = y * TEX + x;
          if (done[k]) continue;
          const wa = ((by - cy) * (x + 0.5 - cx) + (cx - bx) * (y + 0.5 - cy)) / det;
          const wb = ((cy - ay) * (x + 0.5 - cx) + (ax - cx) * (y + 0.5 - cy)) / det;
          const wc = 1 - wa - wb;
          if (wa < -ea || wb < -eb || wc < -ec) continue;
          p.set(0, 0, 0).addScaledVector(a.p, wa).addScaledVector(b.p, wb).addScaledVector(c.p, wc);
          const at = { p };
          if (a.s !== undefined) for (const key of ["s", "w", "hw"]) at[key] = a[key] * wa + b[key] * wb + c[key] * wc;
          const col = colour(t.region, at, down, info);
          img.data.set([col[0], col[1], col[2], 255], k * 4);
          done[k] = 1;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const { tris, path, total, hookIndex, bend } = build();
  const down = settle(tris);
  const map = paint(tris, down, { total, bend, crown: path[hookIndex + 1].s });

  const pos = [], nor = [], uv = [];
  for (const t of tris) for (const q of t.v) {
    pos.push(q.p.x, q.p.y, q.p.z);
    const n = q.n.clone().normalize();
    nor.push(n.x, n.y, n.z);
    uv.push(q.uv[0] / TEX, 1 - q.uv[1] / TEX);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  // tip it the way it lies, then run the handle along +X
  const fall = new THREE.Quaternion().setFromUnitVectors(down, V(0, -1, 0));
  geo.applyQuaternion(fall);
  const end = path[hookIndex].p.clone().applyQuaternion(fall);
  const start = V(0, 0, 0);
  geo.rotateY(Math.atan2(end.z - start.z, end.x - start.x));
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingSphere();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0 }));
  mesh.name = "ladle";
  const group = new THREE.Group();
  group.name = "ladle";
  group.add(mesh);
  return group;
}
