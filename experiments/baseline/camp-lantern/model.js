import * as THREE from "three";

// A one-burner petrol camp lantern, built lean. Working units are millimetres; the group is scaled to metres.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

// ---------- noise ----------
const hash = (x, y, s) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// value noise that wraps every `wrap` mm in x
function noise(x, y, cell, s, wrap) {
  const n = Math.max(1, Math.round(wrap / cell)), fx = (x / wrap) * n, fy = y / cell;
  const ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const h = (i, j) => hash(((i % n) + n) % n, j, s);
  return (h(ix, iy) * (1 - tx) + h(ix + 1, iy) * tx) * (1 - ty) + (h(ix, iy + 1) * (1 - tx) + h(ix + 1, iy + 1) * tx) * ty;
}
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------- textures ----------
// every solid part is painted into one atlas; [x, y, w, h] in canvas pixels
const AW = 1024, AH = 768;
const R = {
  tank: [0, 0, 1024, 256], cap: [0, 256, 1024, 256], neck: [0, 512, 512, 128], collar: [512, 512, 512, 128],
  knob: [0, 640, 256, 128], black: [256, 640, 256, 128], mantle: [512, 640, 256, 128], wire: [768, 640, 128, 128], pipe: [896, 640, 128, 128],
};
// roughness and metal of each region
const RM = { tank: [0.48, 0.1], cap: [0.48, 0.1], neck: [0.48, 0.1], collar: [0.46, 0.45], knob: [0.46, 0.45], black: [0.42, 0.1],
  mantle: [0.95, 0], wire: [0.5, 0.5], pipe: [0.46, 0.45] };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
// fn(x mm, y mm) -> [r,g,b,a]; x runs round, y runs up
function paint(c, [left, topRow, w, h], wmm, hmm, fn) {
  const g = c.getContext("2d"), img = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = ((i + 0.5) / w) * wmm, y = (1 - (j + 0.5) / h) * hmm, p = fn(x, y), k = (j * w + i) * 4;
    img.data[k] = p[0]; img.data[k + 1] = p[1]; img.data[k + 2] = p[2]; img.data[k + 3] = p[3] ?? 255;
  }
  g.putImageData(img, left, topRow);
}
const texture = (c, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// a colour multiplied by a tint, in linear light
const tint = (col, hex) => {
  const c = new THREE.Color().setRGB(col[0] / 255, col[1] / 255, col[2] / 255, THREE.SRGBColorSpace).multiply(new THREE.Color(hex));
  const o = c.getRGB({}, THREE.SRGBColorSpace);
  return [o.r * 255, o.g * 255, o.b * 255];
};
const GREEN = [76, 93, 72], FADED = [101, 114, 90], RUST = [93, 67, 47], DEEP = [65, 45, 33], OCHRE = [115, 84, 55];

// plain faded enamel: slow unevenness and fine grain
function enamel(x, y, W) {
  let col = mix(GREEN, FADED, smooth(0.3, 0.8, noise(x, y, 70, 3, W)) * 0.8);
  const g = (noise(x, y, 1.4, 7, W) - 0.5) * 7 + (noise(x, y, 22, 8, W) - 0.5) * 8;
  return [col[0] + g, col[1] + g, col[2] + g];
}
// enamel chipped to rust: `d` is how far (mm) the point is inside the ragged rust edge
function chip(col, d, x, y, W) {
  const stain = smooth(-9, 0, d) * (0.2 + 0.5 * noise(x, y, 5, 14, W));
  col = mix(col, [103, 83, 55], stain);
  if (d <= -0.8) return col;
  let r = mix(RUST, DEEP, smooth(0.35, 0.75, noise(x, y, 7, 11, W)));
  r = mix(r, OCHRE, smooth(0.55, 0.9, noise(x, y, 4.5, 12, W)) * 0.5);
  const g = (noise(x, y, 1.3, 13, W) - 0.5) * 26;
  r = [r[0] + g, r[1] + g, r[2] + g];
  // the broken lip of the enamel: a pale edge and a dark one
  if (d < 1.6) r = mix(r, [44, 34, 26], 0.55);
  return mix(col, r, smooth(-0.8, 0.5, d));
}
const ragged = (x, y, W) => (noise(x, y, 13, 21, W) - 0.5) * 17 + (noise(x, y, 5, 22, W) - 0.5) * 8 + (noise(x, y, 2, 23, W) - 0.5) * 3;
// a soft bump round the circle, centred at u (0..1)
const at = (x, W, u, half) => { let d = Math.abs(x / W - u); d = Math.min(d, 1 - d); return 1 - smooth(0, half, d); };

// ---------- geometry ----------
class Mesh {
  constructor() { this.p = []; this.n = []; this.t = []; this.rect = null; }
  tri(a, b, c) {
    const [x, y, w, h] = this.rect;
    for (const v of [a, b, c]) {
      this.p.push(v.p.x, v.p.y, v.p.z); this.n.push(v.n.x, v.n.y, v.n.z);
      this.t.push((x + 1 + clamp(v.t[0]) * (w - 2)) / AW, 1 - (y + h - 1 - clamp(v.t[1]) * (h - 2)) / AH);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  build(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}
// profile [[y, r], ...] turned round the Y axis, `sides` one number or one per ring (1 = a point).
// Folds over 40 degrees stay hard. v follows the true length.
function lathe(m, prof, sides, vr = [0, 1]) {
  const count = (j) => (Array.isArray(sides) ? sides[j] : sides);
  const seg = [], len = [0];
  for (let i = 0; i + 1 < prof.length; i++) {
    const dy = prof[i + 1][0] - prof[i][0], dr = prof[i + 1][1] - prof[i][1], l = Math.hypot(dy, dr);
    seg.push([dy / l, -dr / l]); len.push(len[i] + l);
  }
  const total = len[len.length - 1];
  const nrm = (i, j) => { // normal of segment i at ring j
    const o = j === i ? i - 1 : i + 1, a = seg[i], b = seg[o];
    if (!b || a[0] * b[0] + a[1] * b[1] < 0.76) return a;
    const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
    return [x / l, y / l];
  };
  const vert = (u, i, j) => {
    const th = -Math.PI + u * TAU, [y, r] = prof[j], [nr, ny] = nrm(i, j);
    return { p: V(r * Math.sin(th), y, r * Math.cos(th)), n: V(nr * Math.sin(th), ny, nr * Math.cos(th)),
      t: [u, vr[0] + (vr[1] - vr[0]) * (len[j] / total)] };
  };
  for (let i = 0; i < seg.length; i++) {
    const na = count(i), nb = count(i + 1);
    let a = 0, b = 0;
    while (a < na || (nb > 1 && b < nb)) { // zip two rings of any size
      if (a < na && (nb === 1 || b >= nb || (a + 1) / na <= (b + 1) / nb + 1e-9)) {
        m.tri(vert(a / na, i, i), vert((a + 1) / na, i, i), vert(nb === 1 ? (a + 0.5) / na : b / nb, i, i + 1)); a++;
      } else {
        m.tri(vert(a / na, i, i), vert((b + 1) / nb, i, i + 1), vert(b / nb, i, i + 1)); b++;
      }
    }
  }
}
// flat n-gon closing a ring, uv laid flat round (cu, cv)
function disc(m, y, r, sides, up, cu, cv, su, sv) {
  const v = (k) => {
    const th = -Math.PI + (k / sides) * TAU, x = r * Math.sin(th), z = r * Math.cos(th);
    return { p: V(x, y, z), n: V(0, up, 0), t: [cu + x * su, cv - z * sv * up] };
  };
  for (let k = 1; k + 1 < sides; k++) up > 0 ? m.tri(v(0), v(k), v(k + 1)) : m.tri(v(0), v(k + 1), v(k));
}
// short round part on any axis. Sides use v 0..0.5, ends v 0.5..1
function cylinder(m, from, axis, r, h, sides, ends = [0, 1], turn = 0) {
  const a = axis.clone().normalize();
  const e1 = V(0, 1, 0).cross(a); if (e1.lengthSq() < 0.01) e1.set(1, 0, 0); e1.normalize();
  const e2 = a.clone().cross(e1);
  const rad = (k) => e1.clone().multiplyScalar(Math.cos(turn + (k / sides) * TAU)).addScaledVector(e2, Math.sin(turn + (k / sides) * TAU));
  const side = (k, t) => ({ p: from.clone().addScaledVector(rad(k), r).addScaledVector(a, t * h), n: rad(k), t: [k / sides, t * 0.5] });
  for (let k = 0; k < sides; k++) m.quad(side(k, 0), side(k + 1, 0), side(k + 1, 1), side(k, 1));
  for (const end of [0, 1]) {
    if (!ends.includes(end)) continue;
    const v = (k) => ({ p: side(k, end).p, n: a.clone().multiplyScalar(end ? 1 : -1),
      t: [0.5 + 0.45 * Math.cos((k / sides) * TAU), 0.75 + 0.22 * Math.sin((k / sides) * TAU)] });
    for (let k = 1; k + 1 < sides; k++) end ? m.tri(v(0), v(k), v(k + 1)) : m.tri(v(0), v(k + 1), v(k));
  }
}
// three-sided wire or pipe along a path, joints mitred
function tube(m, pts, r, turn = 0, lean = 0.35) {
  const d = pts.slice(1).map((p, i) => p.clone().sub(pts[i]).normalize());
  const e1 = V(0, 0, 1).cross(d[0]); if (e1.lengthSq() < 0.01) e1.set(1, 0, 0); e1.normalize();
  const e2 = d[0].clone().cross(e1);
  const rings = [[0, 1, 2].map((k) => pts[0].clone().addScaledVector(e1, r * Math.cos(turn + (k * TAU) / 3)).addScaledVector(e2, r * Math.sin(turn + (k * TAU) / 3)))];
  for (let i = 1; i < pts.length; i++) {
    const pn = i < pts.length - 1 ? d[i - 1].clone().add(d[i]).normalize() : d[i - 1];
    rings.push(rings[i - 1].map((q) => q.clone().addScaledVector(d[i - 1], pts[i].clone().sub(q).dot(pn) / d[i - 1].dot(pn))));
  }
  for (let i = 0; i < d.length; i++) {
    const radial = (j, k) => { const q = rings[j][k % 3].clone().sub(pts[j]); return q.addScaledVector(d[i], -q.dot(d[i])).normalize(); };
    for (let k = 0; k < 3; k++) {
      const face = radial(i, k).add(radial(i, k + 1)).normalize();
      const v = (j, kk) => ({ p: rings[j][kk % 3], n: radial(j, kk).lerp(face, lean).normalize(), t: [kk / 3, j / d.length] });
      m.quad(v(i, k), v(i, k + 1), v(i + 1, k + 1), v(i + 1, k));
    }
  }
}

export default function make(step) {
  if (step === "under") return null;
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const group = new THREE.Group();
  group.name = "camp lantern";

  const atlas = canvas(AW, AH);
  const body = new Mesh();

  // ---------- tank: 12 sides, closed over by a low cone that the collar hides ----------
  const TANK = [[0, 77.5], [12, 85.5], [52, 85.5], [72, 72.5], [105.6, 0]];
  const TW = TAU * 85, TL = 14.4 + 40 + 23.9 + 79.4;
  paint(atlas, R.tank, TW, TL, (x, y) => {
    let col = enamel(x, y, TW);
    // grime settled on the shoulder round the fittings
    col = mix(col, [62, 62, 44], smooth(56, 100, y + ragged(x, y, TW)) * 0.45);
    // the pressed seam of the two halves
    const sm = y - 38;
    if (Math.abs(sm) < 2.4) col = mix(col, sm > 0 ? [142, 154, 128] : [34, 43, 32], (1 - Math.abs(Math.abs(sm) - 1) / 1.4) * 0.55);
    // rust round the foot, climbing high in two places
    const h = 8 + 25 * at(x, TW, 0.57, 0.13) + 17 * at(x, TW, 0.27, 0.09) + 22 * at(x, TW, 0.93, 0.1);
    return chip(col, h + ragged(x, y, TW) - y, x, y, TW);
  });
  body.rect = R.tank;
  lathe(body, TANK, [12, 12, 12, 12, 1]);
  disc(body, 0, 77.5, 12, -1, 0.57, 0.07, 1 / TW, 0.0005);

  // ---------- nickel: collar, knobs, burner, nut ----------
  const nickel = (x, y, W) => {
    let col = mix([146, 143, 132], [119, 112, 95], smooth(0.35, 0.8, noise(x, y, 26, 31, W)));
    const g = (noise(x, y, 1.2, 32, W) - 0.5) * 9;
    return [col[0] + g, col[1] + g, col[2] + g];
  };
  const NW = TAU * 48;
  paint(atlas, R.collar, NW, 80, (x, y) => {
    let col = nickel(x, y, NW);
    col = mix(col, [88, 72, 50], smooth(-5, 5, 9 + ragged(x, y, NW) * 0.7 - y) * 0.7); // grime at the foot
    for (const [yy, c] of [[27, [66, 62, 52]], [29, [196, 193, 178]]]) col = mix(col, c, 0.65 * (1 - smooth(0.3, 1.6, Math.abs(y - yy))));
    return col;
  });
  body.rect = R.collar;
  lathe(body, [[82, 40.5], [126, 40.5]], 8, [0, 0.6]);
  lathe(body, [[124, 58], [137, 58]], 10, [0.75, 0.95]);
  disc(body, 137, 58, 10, 1, 0.5, 0.7, 1 / NW, 1 / 220);

  // knobs: ridged sides below, plain ends above; nickel and black
  const KW = 90;
  const knob = (x, y) => {
    let col = nickel(x, y, KW);
    if (y < 20) { const s = Math.sin((x / KW) * TAU * 20); col = mix(col, s > 0 ? [188, 184, 170] : [62, 58, 48], Math.abs(s) * 0.55); }
    else { const d = Math.hypot(x - 45, (y - 30) * 1.0); col = mix(col, [80, 74, 60], 0.5 * (1 - smooth(0.5, 3.5, Math.abs(d - 5)))); }
    return col;
  };
  paint(atlas, R.knob, KW, 40, knob);
  paint(atlas, R.black, KW, 40, (x, y) => tint(knob(x, y), 0x55524e));
  const ca = V(Math.sin(0.2), 0, Math.cos(0.2));
  body.rect = R.black;
  cylinder(body, V(0, 104, 0).addScaledVector(ca, 36), ca, 13.5, 25, 6, [1], Math.PI / 6);
  const onShoulder = (th, r, y) => V(r * Math.sin(th), y, r * Math.cos(th));
  const tilt = (th, o, u) => V(o * Math.sin(th), u, o * Math.cos(th)).normalize();
  body.rect = R.knob;
  cylinder(body, onShoulder(-0.82, 62, 73), tilt(-0.82, 0.42, 0.91), 17.5, 15, 6, [1]);
  body.rect = R.black;
  const pa = tilt(0.9, 0.62, 0.78), p0 = onShoulder(0.9, 66, 69);
  tube(body, [p0, p0.clone().addScaledVector(pa, 22)], 7, 0);
  cylinder(body, p0.clone().addScaledVector(pa, 20), pa, 14.5, 12, 6, [1]);

  paint(atlas, R.pipe, 40, 40, (x, y) => tint(nickel(x, y, 40), 0x9a8f80));
  body.rect = R.pipe;
  tube(body, [V(-22, 136, -12), V(-22, 228, -12), V(0, 209, 0)], 4.2, 0.4);

  // ---------- mantle: a small torn pouch ----------
  const MW = TAU * 21;
  paint(atlas, R.mantle, MW, 70, (x, y) => {
    let col = mix([222, 216, 196], [196, 186, 160], noise(x, y, 14, 41, MW));
    const g = (noise(x, y, 1.3, 42, MW) - 0.5) * 22;
    col = [col[0] + g + 4, col[1] + g + 4, col[2] + g + 3];
    col = mix(col, [122, 100, 72], smooth(56, 68, y + ragged(x, y, MW) * 0.5) * 0.85); // scorched at the tie
    const fold = Math.sin((x / MW) * TAU * 9 + noise(x, y, 11, 45, MW) * 3) * smooth(20, 62, y);
    col = [col[0] + fold * 16, col[1] + fold * 16, col[2] + fold * 14];
    // a tear opening from the bottom, and a small hole
    const u = x / MW;
    const off = Math.abs(u - 0.58 - (noise(x, y, 6, 43, MW) - 0.5) * 0.09) - 0.19 * clamp((56 - y) / 40);
    const tear = y < 56 && off < 0;
    if (y < 60) col = mix(col, [104, 88, 64], 0.8 * (1 - smooth(0, 0.07, off))); // browned, frayed edge
    const hole = Math.hypot(x - MW * 0.33, (y - 36) * 0.8) < 4 + (noise(x, y, 3, 44, MW) - 0.5) * 4;
    return [...col, tear || hole ? 0 : 255];
  });
  body.rect = R.mantle;
  lathe(body, [[154, 15.5], [187, 23], [210, 0]], [6, 6, 1]);

  // ---------- vent neck and globe seat ----------
  const VW = TAU * 56, NL = 46;
  paint(atlas, R.neck, VW, NL, (x, y) => {
    let col = enamel(x, y, VW);
    // pressed vent slots
    const sx = (((x / VW) * 10) % 1) * (VW / 10) - VW / 20, sy = y - (NL - 8);
    const d = Math.hypot(sx, Math.max(0, Math.abs(sy) - 4.5));
    if (d < 6) {
      col = mix(col, sx + sy < 0 ? [36, 44, 32] : [140, 152, 126], 0.55 * (1 - smooth(4, 6, d)));
      col = mix(col, [20, 22, 18], 1 - smooth(2.6, 4, d));
    }
    return mix(col, [44, 40, 30], smooth(0.4, 0.9, noise(x, y, 17, 51, VW)) * 0.45 * smooth(12, 30, y)); // heat tarnish
  });
  body.rect = R.neck;
  lathe(body, [[244, 58], [253, 58]], 10, [0.19, 0.4]);
  disc(body, 253, 58, 10, 1, 0.5, 0.25, 1 / VW, 0.002);
  lathe(body, [[252, 47], [271, 47]], 8, [0.6, 1]);

  // ---------- vent cap: 12 sides at the edge, one flat face under it ----------
  const CW = TAU * 85;
  const s1 = 42, s2 = s1 + 8, s3 = s2 + Math.hypot(22, 17), CL = s3 + Math.hypot(18, 35);
  paint(atlas, R.cap, CW, CL - s1, (x, up0) => {
    const y = up0 + s1;
    let col = enamel(x, y, CW);
    for (const [yy, c] of [[s3 - 7, [36, 45, 33]], [s3 - 4.8, [138, 150, 124]]]) col = mix(col, c, 0.6 * (1 - smooth(0.4, 1.7, Math.abs(y - yy))));
    // rust round the edge, running up the dome in a few places
    const mid = (s1 + s2) / 2;
    const up = 4 + 21 * at(x, CW, 0.41, 0.11) + 13 * at(x, CW, 0.66, 0.07) + 20 * at(x, CW, 0.08, 0.12);
    const half = y > mid ? up : 5 + 8 * at(x, CW, 0.41, 0.13);
    return chip(col, half + ragged(x, y, CW) * 0.85 - Math.abs(y - mid), x, y, CW);
  });
  body.rect = R.cap;
  lathe(body, [[270, 85.5], [278, 85.5], [300, 68.5], [318, 34]], [12, 12, 12, 6]);
  disc(body, 318, 34, 6, 1, 0.75, 0.9, 1 / CW, 0.001);
  disc(body, 270, 85.5, 12, -1, 0.25, 0.6, 1 / CW, 0.002); // dull underside

  body.rect = R.collar;
  cylinder(body, V(0, 317, 0), V(0, 1, 0), 9.5, 9, 3, []);
  cylinder(body, V(0, 325, 0), V(0, 1, 0), 14, 15, 6, [1]);

  // ---------- handle: a wire bail fallen to the right and a little back, bent ----------
  const A = V(Math.sin(0.55), 0, Math.cos(0.55));          // pivot line
  const D = V(Math.cos(0.55), 0, -Math.sin(0.55));         // where it fell
  const phi = 0.62;
  const B = D.clone().multiplyScalar(Math.cos(phi)).add(V(0, -Math.sin(phi), 0));
  const N = A.clone().cross(B).normalize();
  const h = (a, b, c = 0) => V(0, 274, 0).addScaledVector(A, a).addScaledVector(B, b).addScaledVector(N, c);
  paint(atlas, R.wire, 40, 40, () => [119, 115, 106]);
  const handle = new Mesh();
  handle.rect = R.wire;
  tube(handle, [h(82, 0), h(96, 44), h(76, 93), h(28, 95, 7), h(0, 112), h(-60, 105), h(-91, 62), h(-82, 0)], 3.4, 0.3, 0.45);

  // one material for all that is solid: two-sided, so open backs never show as slits, and the mantle is cut out
  const rm = canvas(AW / 8, AH / 8);
  const rg = rm.getContext("2d");
  for (const [k, [x, y, w, h2]] of Object.entries(R)) {
    rg.fillStyle = `rgb(0,${Math.round(RM[k][0] * 255)},${Math.round(RM[k][1] * 255)})`;
    rg.fillRect(x / 8, y / 8, w / 8, h2 / 8);
  }
  const rmTex = texture(rm, false);
  const solid = std({ map: texture(atlas), roughness: 1, metalness: 1, roughnessMap: rmTex, metalnessMap: rmTex,
    alphaTest: 0.5, side: THREE.DoubleSide });
  group.add(body.build(solid, "tank"), handle.build(solid, "handle"));

  // ---------- globe: one clear skin, soot, crack and missing piece painted ----------
  const GW = TAU * 50, GB = 137, GT = 247, GH = GT - GB;
  const gc = canvas(1024, 384);
  paint(gc, [0, 0, 1024, 384], GW, GH, (x, y) => {
    const top = GH - y; // below the upper edge
    let col = [196, 214, 208], a = 0.09 + 0.05 * smooth(0.4, 0.8, noise(x, y, 40, 61, GW));
    a += 0.16 * at(x, GW, 0.34, 0.035) + 0.1 * at(x, GW, 0.66, 0.02); // shine down the glass
    a += 0.12 * smooth(14, 0, y + ragged(x, y, GW) * 0.6);             // dust at the foot
    // soot at the top, deepest towards one side
    const depth = 19 + 33 * at(x, GW, 0.52, 0.36) + (noise(x, y, 24, 62, GW) - 0.5) * 20 + ragged(x, y, GW) * 0.5;
    const s = smooth(depth + 10, depth - 17, top) * (0.8 + 0.2 * noise(x, y, 6, 63, GW));
    col = mix(col, [30, 25, 21], clamp(s * 1.2));
    a = a + (0.9 - a) * s;
    return [...col, a * 255];
  });
  const g = gc.getContext("2d");
  const P = (u, top) => [u * gc.width, (top / GH) * gc.height]; // u round, mm below the top
  const path = (pts) => { g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...P(...p))); };
  // the missing piece: front left of the upper edge
  const hole = [[0.370, -4], [0.385, 19], [0.415, 31], [0.440, 57], [0.480, 46], [0.520, 55], [0.545, 33], [0.580, 24], [0.595, -4]];
  g.globalCompositeOperation = "destination-out";
  path(hole); g.closePath(); g.fillStyle = "#000"; g.fill();
  g.globalCompositeOperation = "source-over";
  g.lineCap = "round"; g.lineJoin = "round";
  path(hole.slice(0, -1).concat([[0.592, 3]])); g.strokeStyle = "rgba(206,226,220,0.95)"; g.lineWidth = 6; g.stroke();
  const crack = (pts, w) => {
    path(pts); g.strokeStyle = "rgba(30,36,34,0.55)"; g.lineWidth = w + 3; g.stroke();
    path(pts); g.strokeStyle = "rgba(236,246,242,0.92)"; g.lineWidth = w; g.stroke();
  };
  crack([[0.440, 57], [0.459, 65], [0.453, 72], [0.476, 83], [0.473, 94], [0.487, 113]], 3.4);
  crack([[0.476, 83], [0.507, 88], [0.525, 99]], 2.4);
  crack([[0.580, 24], [0.605, 36], [0.611, 49], [0.638, 57]], 2.6);
  const gt = texture(gc);
  const globe = new Mesh();
  globe.rect = [-1, -1, AW + 2, AH + 2]; // the whole of its own canvas
  lathe(globe, [[GB, 51], [GT, 51]], 8);
  const gm = globe.build(std({ map: gt, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.07, metalness: 0 }), "globe");
  gm.castShadow = false;
  group.add(gm);

  group.traverse((o) => { if (o.isMesh) o.geometry.scale(0.001, 0.001, 0.001); });
  return group;
}
