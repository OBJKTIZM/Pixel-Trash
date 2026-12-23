import * as THREE from "three";

// Baseline of experiments/scout/wicker-basket. One 1024 px texture:
//   rows   0..512  body weave, redrawn so that v runs evenly with height, with the thin cane band painted on
//   rows 512..768  cane strips for rim, handle and strands (the detailed model's bottom 256 rows)
//   rows 768..1024 the round floor, unwrapped from the detailed model's centre-to-edge mapping, and beside it the
//                  bare cane again in its own colour, for the strands
const BODY_H = 0.192;
// The detailed model gave each wall ring the same share of the texture, so height -> old row is uneven.
const RING_Y = [0, 0.008, 0.04, 0.09, 0.145, 0.192];
const lerpAt = (xs, ys, x) => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * ((x - xs[i - 1]) / (xs[i] - xs[i - 1]));
  return ys[ys.length - 1];
};

// The detailed model's own painting.
function paintSource() {
  const S = 1024;
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = "#6b5f50"; g.fillRect(0, 0, S, S);
  const stakes = 48, rows = 48, cw = S / stakes, ch = 768 / rows;
  const tones = ["#9a9084", "#8b8174", "#a79d90", "#7d7468", "#948a7c"];
  for (let r = 0; r < rows; r++) for (let s = 0; s < stakes; s++) {
    const x = s * cw, y = r * ch;
    const horiz = (((s + (r % 2) * 2) >> 1) + r) % 2 === 0;
    const t = tones[Math.floor(rnd() * tones.length)];
    g.fillStyle = t;
    g.fillRect(x, y, cw + 0.5, ch + 0.5);
    const gr = horiz ? g.createLinearGradient(0, y, 0, y + ch) : g.createLinearGradient(x, 0, x + cw, 0);
    gr.addColorStop(0, "rgba(255,250,235,0.28)"); gr.addColorStop(0.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(30,20,10,0.45)");
    g.fillStyle = gr; g.fillRect(x, y, cw + 0.5, ch + 0.5);
    g.strokeStyle = "rgba(60,50,40,0.25)"; g.lineWidth = 1;
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      if (horiz) { const yy = y + rnd() * ch; g.moveTo(x, yy); g.lineTo(x + cw, yy + rnd() * 2 - 1); }
      else { const xx = x + rnd() * cw; g.moveTo(xx, y); g.lineTo(xx + rnd() * 2 - 1, y + ch); }
      g.stroke();
    }
    g.fillStyle = "rgba(25,18,10,0.55)";
    if (horiz) { g.fillRect(x, y, cw + 0.5, 1.5); g.fillRect(x, y + ch - 1, cw + 0.5, 1.5); }
    else { g.fillRect(x, y, 1.5, ch + 0.5); g.fillRect(x + cw - 1, y, 1.5, ch + 0.5); }
  }
  const gg = g.createLinearGradient(0, 560, 0, 768);
  gg.addColorStop(0, "rgba(40,30,20,0)"); gg.addColorStop(1, "rgba(40,30,20,0.4)");
  g.fillStyle = gg; g.fillRect(0, 560, S, 208);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = "rgba(210,205,195,0.05)";
    g.beginPath(); g.ellipse(200 + rnd() * 300, 100 + rnd() * 300, 40 + rnd() * 60, 20 + rnd() * 30, 0, 0, 7); g.fill();
  }
  for (let x = -128; x < S + 128; x += 32) {
    g.save(); g.beginPath(); g.rect(0, 768, S, 128); g.clip();
    const gr = g.createLinearGradient(x, 0, x + 32, 0);
    gr.addColorStop(0, "#a69c8e"); gr.addColorStop(0.5, "#8d8374"); gr.addColorStop(1, "#5f564a");
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(x, 896); g.lineTo(x + 30, 896); g.lineTo(x + 30 + 40, 768); g.lineTo(x + 40, 768); g.fill();
    g.restore();
  }
  g.fillStyle = "#9b9183"; g.fillRect(0, 896, S, 128);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = `rgba(${50 + rnd() * 40},${40 + rnd() * 30},30,0.4)`;
    g.lineWidth = 1 + rnd() * 2;
    const y = 896 + rnd() * 128; g.beginPath(); g.moveTo(0, y); g.lineTo(S, y + rnd() * 6 - 3); g.stroke();
  }
  return c;
}

function makeTexture() {
  const S = 1024, src = paintSource();
  const c = document.createElement("canvas");
  c.width = S; c.height = S;
  const g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  // body weave
  const oldRow = (y) => lerpAt(RING_Y, RING_Y.map((_, j) => (j * 768) / 5), y);
  for (let d = 0; d < 512; d++) {
    const a = oldRow((d / 512) * BODY_H), b = oldRow(((d + 1) / 512) * BODY_H);
    g.drawImage(src, 0, a, S, b - a, 0, d, S, 1);
  }
  // the thin cane band under the rim: ten repeats round, a dark line below it, a lit top
  const row = (y) => (y / BODY_H) * 512;
  const top = row(0.183), bottom = row(0.165);   // rows run upward in height
  for (let i = 0; i < 10; i++) g.drawImage(src, 0, 778, S, 113, (i * S) / 10, bottom, S / 10 + 0.5, top - bottom);
  g.fillStyle = "rgba(25,18,10,0.55)"; g.fillRect(0, row(0.1615), S, bottom - row(0.1615));
  g.fillStyle = "rgba(255,250,235,0.16)"; g.fillRect(0, row(0.173), S, row(0.178) - row(0.173));
  // cane strips, 1:1
  g.drawImage(src, 0, 768, S, 256, 0, 512, S, 256);
  // floor: centre of the disc is old row 717, edge is old row 512, once round the width
  const sd = src.getContext("2d").getImageData(0, 512, S, 208).data;
  const disc = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    let r = 0, gr = 0, b = 0;
    for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
      const dx = x + ox - 128, dy = y + oy - 128;
      const u = (Math.atan2(dx, dy) / (Math.PI * 2) + 1) % 1, vv = Math.min(1, Math.hypot(dx, dy) / 127);
      const k = (Math.round((1 - vv) * 204.8) * S + Math.min(S - 1, Math.floor(u * S))) * 4;
      r += sd[k]; gr += sd[k + 1]; b += sd[k + 2];
    }
    disc.data.set([r / 4, gr / 4, b / 4, 255], (y * 256 + x) * 4);
  }
  g.putImageData(disc, 0, 768);
  // an untouched copy of the bare cane for the strands
  g.drawImage(src, 0, 896, S, 128, 256, 768, S - 256, 128);
  // The bare patch on the handle: toned down to what the detailed model shows (its tube is inside out, so it shows
  // the far side, in shade). Multiplied in linear light, red a little more than the rest so it doesn't turn pink.
  const bare = g.getImageData(0, 640, S, 128), tone = [0.56, 0.57, 0.53];
  const toLinear = (c) => ((c / 255 + 0.055) / 1.055) ** 2.4, fromLinear = (l) => 255 * (1.055 * l ** (1 / 2.4) - 0.055);
  for (let i = 0; i < bare.data.length; i += 4) for (let k = 0; k < 3; k++) bare.data[i + k] = fromLinear(toLinear(bare.data[i + k]) * tone[k]);
  g.putImageData(bare, 0, 640);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const bodyV = (y) => 1 - ((y / BODY_H) * 512 + 0.5) / 1024;
const caneV = (v) => v + 0.25;   // a v on the detailed model's strips, on this texture
// The same for the strands' copy of the bare cane; `along` 0..1 runs along the fibres.
const strandUv = (along, v) => [0.27 + 0.71 * along, v + 0.125];

class Shape {
  constructor() { this.p = []; this.n = []; this.t = []; this.i = []; }
  v(p, n, t) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.t.push(t[0], t[1]); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  make(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ringPoint = (n, i, r, y) => { const a = (i / n) * Math.PI * 2; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
const ringNormal = (n, i, nr, ny) => { const a = (i / n) * Math.PI * 2; return V(Math.sin(a) * nr, ny, Math.cos(a) * nr).normalize(); };

// Fewer sides: a hair wider, so the average width stays what it was.
const widen = (n) => (1 + Math.cos(Math.PI / 22)) / (1 + Math.cos(Math.PI / n));
// One band between two points of the profile. Going up the outside faces out; going down the inside faces in.
// Each end is { r, y, n: [out, up], v }; u runs `rep` times round.
function band(m, sides, a, b, rep) {
  for (let i = 0; i < sides; i++) {
    const q = [a, b].flatMap((e) => [i, i + 1].map((k) => m.v(ringPoint(sides, k, e.r * widen(sides), e.y), ringNormal(sides, k, e.n[0], e.n[1]), [(k / sides) * rep, e.v])));
    m.tri(q[0], q[1], q[2]); m.tri(q[1], q[3], q[2]);
  }
}
// The same between two rings with different side counts: n + m triangles, stitched by angle.
function stitch(m, na, a, nb, b, rep) {
  const ring = (n, e) => Array.from({ length: n + 1 }, (_, k) => m.v(ringPoint(n, k, e.r * widen(n), e.y), ringNormal(n, k, e.n[0], e.n[1]), [(k / n) * rep, e.v]));
  const A = ring(na, a), B = ring(nb, b);
  for (let i = 0, j = 0; i < na || j < nb;) {
    if (j >= nb || (i < na && (i + 1) / na <= (j + 1) / nb + 1e-9)) { m.tri(A[i], A[i + 1], B[j]); i++; }
    else { m.tri(A[i], B[j + 1], B[j]); j++; }
  }
}
// A flat n-cornered face on the floor disc of the texture, corners zigzagged, no centre point.
function disc(m, sides, r, y, up) {
  const ids = [];
  for (let k = 0; k < sides; k++) {
    const a = (k / sides) * Math.PI * 2;
    ids.push(m.v(ringPoint(sides, k, r * widen(sides), y), V(0, up ? 1 : -1, 0), [(128 + Math.sin(a) * 126) / 1024, 1 - (896 + Math.cos(a) * 126) / 1024]));
  }
  const order = [0];
  for (let a = 1, b = sides - 1; a <= b; a++, b--) { order.push(a); if (a !== b) order.push(b); }
  for (let k = 0; k + 2 < sides; k++) {
    const t = [order[k], order[k + 1], order[k + 2]].sort((x, y) => x - y);   // ring order faces up
    if (up) m.tri(ids[t[0]], ids[t[1]], ids[t[2]]); else m.tri(ids[t[0]], ids[t[2]], ids[t[1]]);
  }
}

// A thin round thing along points: `sides` flat faces, one corner turned `turn` from the first frame axis.
// Normals lean from round back to the flat face by `lean`. tip: the last point is a sharp end.
function tube(m, pts, { sides = 3, turn = 0, radius, uv, lean = 0.35, tip = false, frameZ = V(0, 0, 1) }) {
  const frames = pts.map((p, i) => {
    const t = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize();
    const n = frameZ.clone().addScaledVector(t, -frameZ.dot(t)).normalize();
    return { n, b: new THREE.Vector3().crossVectors(t, n) };
  });
  const dir = (i, a) => frames[i].n.clone().multiplyScalar(Math.cos(a)).addScaledVector(frames[i].b, Math.sin(a));
  const step = (Math.PI * 2) / sides;
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
    const a0 = turn + k * step, a1 = a0 + step, sharp = tip && i === pts.length - 2;
    const corner = (j, a, frac) => {
      const d = dir(j, a), normal = d.clone().lerp(dir(j, a0 + step / 2), lean).normalize();
      return m.v(pts[j].clone().addScaledVector(d, radius(j)), normal, uv(j, frac));
    };
    const f0 = (turn + k * step) / (Math.PI * 2), f1 = f0 + 1 / sides;
    const p = corner(i, a0, f0), q = corner(i, a1, f1);
    if (sharp) {
      const d = dir(i + 1, a0 + step / 2);
      m.tri(p, q, m.v(pts[i + 1], d, uv(i + 1, (f0 + f1) / 2)));
    } else {
      const r = corner(i + 1, a0, f0), s = corner(i + 1, a1, f1);
      m.tri(p, q, r); m.tri(q, s, r);
    }
  }
}

export default function make(step) {
  const under = step === "under";
  // Sides of the lower bowl and floor, and of the rim (the edge looked at most). One step too far: two fewer below.
  const N = under ? 12 : 14, M = 20;
  const group = new THREE.Group();
  const tex = makeTexture();
  const outer = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 });
  const inner = new THREE.MeshStandardMaterial({ map: tex, color: 0x6e6256, roughness: 1, metalness: 0 });
  const add = (m, mat, name) => group.add(m.make(mat, name));

  // ---- wall and rim, one shell
  const wall = new Shape();
  const W = (y, r, n) => ({ r, y, n, v: bodyV(y) });
  const base = W(0, 0.117, [0.5, -0.85]), foot = W(0.011, 0.138, [0.82, -0.57]), belly = W(0.075, 0.1625, [0.98, -0.19]);
  band(wall, N, base, foot, 1);
  band(wall, N, foot, belly, 1);
  // rim: cane, ten repeats round
  const R = (y, r, n, v) => ({ r, y, n, v: caneV(v) });
  const lip = R(0.2, 0.1895, [1, 0], 0.21), crown = R(0.2125, 0.176, [0, 1], 0.183), within = R(0.199, 0.1635, [-1, 0.05], 0.155);
  // the thin band under the rim is paint; this ring is the undercut where the rim rolls out from the wall
  stitch(wall, N, belly, M, W(0.185, 0.1745, [1, 0]), 1);
  band(wall, M, R(0.185, 0.1745, [0.55, -0.83], 0.232), lip, 10);
  band(wall, M, lip, crown, 10);
  band(wall, M, crown, within, 10);
  add(wall, outer, "wall");

  // ---- inside: one straight band down to the floor
  const inside = new Shape();
  stitch(inside, M, { r: within.r, y: within.y, n: [-1, 0.1], v: bodyV(0.19) }, N, { r: 0.115, y: 0.005, n: [-0.8, 0.6], v: bodyV(0.002) }, 1);
  add(inside, inner, "inner wall");
  const floor = new Shape(); disc(floor, N, 0.115, 0.005, true); add(floor, inner, "floor");
  const bottom = new Shape(); disc(bottom, N, 0.117, 0, false); add(bottom, outer, "base");

  // ---- handle: 3 sides, rings where the arch turns and where the wrapping stops
  const arch = (t) => V(-Math.cos(t * Math.PI) * 0.176, 0.2 + Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.8) * 0.147, 0);
  // the handle starts inside one square foot and ends inside the other: what would run below is never seen
  // joints spaced by how much the arch turns: about 12 to 15 degrees each
  const ts = [0.05, 0.095, 0.145, 0.203, 0.27, 0.345, 0.44, 0.55, 0.6, 0.7, 0.75, 0.805, 0.87, 0.95];
  const bare = (i) => ts[i] > 0.58 && ts[i] < 0.72;
  const handle = new Shape();
  tube(handle, ts.map(arch), {
    turn: Math.PI / 12, radius: (i) => 0.0114 * (bare(i) ? 0.77 : 1),
    uv: (i, f) => { const [a, b] = bare(i) ? [0.02, 0.1] : [0.14, 0.23]; return [ts[i] * 6, caneV(a + (b - a) * f)]; },
  });
  add(handle, outer, "handle");

  // ---- the handle's bindings: slim, about the handle's width, out of the wall, over the rim and up the handle.
  // Levels are [height, inner x, outer x]. Below the rim the inner face stays inside the wall: nothing reaches into the bowl.
  const levels = [[0.172, 0.165, 0.187], [0.2015, 0.166, 0.1915], [0.237, 0.163, 0.1855]], h = 0.0112;
  for (const s of [-1, 1]) {
    const m = new Shape();
    const at = ([y, i, o], j) => V(s * (j < 2 === s > 0 ? o : i), y, (j === 0 || j === 3 ? 1 : -1) * h);   // round the block, seen from above
    const normals = [V(s, 0, 0), V(0, 0, -1), V(-s, 0, 0), V(0, 0, 1)];
    const sides = s > 0 ? [0, 1, 2, 3] : [2, 1, 0, 3];
    for (let n = 0; n < levels.length - 1; n++) for (let j = 0; j < 4; j++) {
      const l = (j + 1) % 4, normal = normals[sides[j]];
      if (n === 0 && normal.x === -s) continue;   // the inner face down in the rim is never seen
      const v0 = caneV(0.14 + 0.0225 * j), v1 = v0 + 0.0225, u0 = n * 0.8, u1 = u0 + 0.8;
      const q = [m.v(at(levels[n], j), normal, [u0, v0]), m.v(at(levels[n], l), normal, [u0, v1]), m.v(at(levels[n + 1], j), normal, [u1, v0]), m.v(at(levels[n + 1], l), normal, [u1, v1])];
      m.tri(q[0], q[1], q[2]); m.tri(q[1], q[3], q[2]);
    }
    const q = [0, 1, 2, 3].map((j) => m.v(at(levels[levels.length - 1], j), V(0, 1, 0), [j < 2 ? 0.02 : 0, caneV(j % 3 ? 0.16 : 0.19)]));
    m.tri(q[0], q[1], q[2]); m.tri(q[0], q[2], q[3]);
    const under = [0, 1, 2, 3].map((j) => m.v(at(levels[0], j), V(0, -1, 0), [j < 2 ? 0.02 : 0, caneV(j % 3 ? 0.16 : 0.19)]));
    m.tri(under[0], under[2], under[1]); m.tri(under[0], under[3], under[2]);
    add(m, outer, s < 0 ? "handle foot left" : "handle foot right");
  }

  // ---- the loose strand hanging from the bare patch
  const from = arch(0.65);
  const hang = [0, 2.6, 5.4].map((i) => V(from.x + i * 0.01, from.y - 0.003 - i * 0.012 - i * i * 0.0015, 0.008 + i * 0.006));
  const loose = new Shape();
  tube(loose, hang, { radius: (i) => [0.0031, 0.0023, 0][i], tip: true, uv: (i, f) => strandUv([0, 0.52, 1][i], 0.02 + 0.08 * f) });
  add(loose, outer, "loose strand");

  // ---- broken strands: three-sided spikes, their open ends buried in the wall
  const sticks = [[0.9, 0.17, 0.175, 0.9, 0.5, 0.035], [2.4, 0.2, 0.185, 0.5, 0.9, 0.04], [3.9, 0.11, 0.168, 1.0, -0.2, 0.032], [5.2, 0.19, 0.18, 0.8, 0.6, 0.038], [5.9, 0.06, 0.155, 1.1, -0.3, 0.03]];
  sticks.forEach(([a, y, r, out, up, len], n) => {
    const at = V(Math.sin(a) * r, y, Math.cos(a) * r), d = V(Math.sin(a) * out, up, Math.cos(a) * out).normalize();
    const m = new Shape();
    tube(m, [at.clone().addScaledVector(d, -0.01), at.clone().addScaledVector(d, len * 1.08)], { radius: (i) => [0.0047, 0][i], tip: true, frameZ: V(0, 1, 0.01), uv: (i, f) => strandUv(i * 0.3 * f, 0.02 + 0.08 * (i ? 0.5 : f)) });
    add(m, outer, `broken strand ${n + 1}`);
  });

  group.scale.set(0.93, 0.985, 0.93);
  return group;
}
