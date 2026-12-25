import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Junk birdbath: cast concrete, scalloped rim, baluster pedestal, eight-sided plinth.

const TEX = 1024;
const TAU = Math.PI * 2;
const PLINTH_H = 0.084, PLINTH_R = 0.183;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const polar = (r, th, y) => V(r * Math.sin(th), y, r * Math.cos(th));

export default function make() {
  const tris = []; // { p:[3], uv:[3] (pixels), kind }
  const tri = (kind, a, b, c) => {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (n.length() < 1e-8) return; // collapsed by the break
    tris.push({ kind, p: [a.p, b.p, c.p], uv: [a.uv, b.uv, c.uv] });
  };

  // ---------- turned body: one profile from the plinth to the middle of the bowl ----------
  const post = [
    [0.150, PLINTH_H], [0.147, 0.113], [0.099, 0.133], [0.060, 0.181], [0.080, 0.206],
    [0.095, 0.242], [0.1015, 0.286], [0.096, 0.327], [0.080, 0.367], [0.050, 0.430], [0.079, 0.456], [0.079, 0.484],
    [0.052, 0.506], [0.102, 0.592],
  ];
  const B = [0.205, 0.641], C = [0.248, 0.680], D = [0.261, 0.701], E = [0.247, 0.720];
  const F = [0.227, 0.709], G = [0, 0.650]; // G: middle of the dish

  const outer = [...post, B, C, D, E];
  const arc = [0];
  for (let i = 1; i < outer.length; i++)
    arc.push(arc[i - 1] + Math.hypot(outer[i][0] - outer[i - 1][0], outer[i][1] - outer[i - 1][1]));
  const vScale = 500 / arc[arc.length - 1];
  const outerUV = (k, s) => [12 + ((k + 2) / 24) * 1000, 512 - s * vScale];

  // gentle even scallop: six round lobes, four corners each
  const notch = (ring, k) => ring * [1, 0.22, 0, 0.22][((k % 4) + 4) % 4];
  const scallop = { C: 0.014, D: 0.027, E: 0.024, F: 0.019 };
  const radius = (name, base, k) => base - notch(scallop[name] || 0, k);

  // the curved piece out of the front rim: how far down each corner is broken
  const cuts = {
    "-1": { out: [0.236, 0.670], in: [0.205, 0.689] },
    "0": { out: [0.213, 0.648], in: [0.170, 0.673] },
    "1": { out: [0.224, 0.658], in: [0.186, 0.680] },
  };
  const named = { B, C, D, E, F, G };
  // how far the middle of the broken face stands proud or sinks at each corner (out, up)
  const rough = { "-1": [0.007, -0.006], "0": [-0.006, 0.005], "1": [0.008, -0.004] };
  const n0 = post.length;
  const sOf = { B: arc[n0], C: arc[n0 + 1], D: arc[n0 + 2], E: arc[n0 + 3] };
  const innerUV = (p) => [220 + p.x * 800, 770 + p.z * 800];

  // a corner of the bowl: ring name, column k (15 degrees each)
  const bowl = (name, k, inside) => {
    const th = (k / 24) * TAU;
    let r = radius(name, named[name][0], k), y = named[name][1], s = sOf[name];
    if (name === "D" || name === "E") y -= notch(0.004, k); // the rim dips a little at each join
    const cut = cuts[String(k)];
    if (cut) {
      const [cr, cy] = inside ? cut.in : cut.out;
      if (inside ? name !== "G" : y > cy) {
        r = cr; y = cy;
        if (!inside) s = sOf.B + (sOf.C - sOf.B) * ((cy - B[1]) / (C[1] - B[1]));
      }
    }
    const p = polar(r, th, y);
    return { p, uv: inside ? innerUV(p) : outerUV(k, s) };
  };
  const postPt = (i, k) => ({ p: polar(post[i][0], (k / 24) * TAU, post[i][1]), uv: outerUV(k, arc[i]) });
  const quad = (kind, a0, a1, b0, b1) => { tri(kind, a0, a1, b1); tri(kind, a0, b1, b0); };

  // pedestal, sixteen sides
  const N = 16, col = (j) => -2 + (j * 24) / N;
  for (let i = 0; i < post.length - 1; i++)
    for (let j = 0; j < N; j++)
      quad("outer", postPt(i, col(j)), postPt(i, col(j + 1)), postPt(i + 1, col(j)), postPt(i + 1, col(j + 1)));
  // sixteen sides open out into twenty-four under the bowl
  const top = post.length - 1;
  for (let j = 0, k = -2; j < N || k < 22; ) {
    if (k >= 22 || (j < N && col(j + 1) <= k + 1)) {
      tri("outer", postPt(top, col(j)), postPt(top, col(j + 1)), bowl("B", k));
      j++;
    } else {
      tri("outer", postPt(top, col(j)), bowl("B", k + 1), bowl("B", k));
      k++;
    }
  }
  const centre = { p: V(0, G[1], 0), uv: innerUV(V(0, 0, 0)) };
  for (let k = -2; k < 22; k++) {
    for (const [lo, hi] of [["B", "C"], ["C", "D"], ["D", "E"]])
      quad("outer", bowl(lo, k), bowl(lo, k + 1), bowl(hi, k), bowl(hi, k + 1));
    // the broken face: closes the outer skin to the inner one (nothing where the rim is whole)
    const w = (q, col, v) => ({ p: q.p, uv: [455 + (col + 2) * 130, v] });
    if (k >= -2 && k < 2) {
      const w = (q, col, v) => ({ p: q.p, uv: [455 + (col + 2) * 130, v] });
      const edge = (col) => {
        const o = bowl("E", col), i = bowl("E", col, true);
        const m = { p: o.p.clone().lerp(i.p, 0.5) };
        const j = rough[String(col)];
        if (j) m.p.add(V(0, j[1], 0)).addScaledVector(V(m.p.x, 0, m.p.z).normalize(), j[0]);
        return [w(o, col, 878), w(m, col, 908), w(i, col, 938)];
      };
      const [o0, m0, i0] = edge(k), [o1, m1, i1] = edge(k + 1);
      quad("break", o0, o1, m0, m1);
      quad("break", m0, m1, i0, i1);
    }
    quad("inner", bowl("E", k, true), bowl("E", k + 1, true), bowl("F", k, true), bowl("F", k + 1, true));
    tri("inner", bowl("F", k, true), bowl("F", k + 1, true), centre);
  }

  // ---------- eight-sided plinth, one front corner knocked off ----------
  const thP = (i) => ((i + 0.5) / 8) * TAU;
  const corner = (i, y) => polar(PLINTH_R, thP(i), y);
  const topUV = (p) => ({ p, uv: [560 + p.x * 540, 730 + p.z * 540] });
  const botUV = (p) => ({ p, uv: [780 + p.x * 540, 730 - p.z * 540] });
  const chipAt = 7; // corner at -22.5 degrees
  const Vt = corner(chipAt, PLINTH_H);
  const P1 = Vt.clone().lerp(corner(chipAt - 1, PLINTH_H), 0.34);
  const P2 = Vt.clone().lerp(corner(chipAt + 1, PLINTH_H), 0.42);
  const P3 = corner(chipAt, 0.028);
  const Q = P1.clone().add(P2).add(P3).divideScalar(3);
  const inward = V(-Q.x, 0, -Q.z).normalize();
  Q.addScaledVector(inward, 0.007);
  Q.y -= 0.004;

  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const u0 = 452 + i * 69, u1 = u0 + 66;
    // side outline in order, bottom left round to top left
    const along = (p) => {
      const a = corner(i, 0), b = corner(j, 0);
      const t = p.clone().sub(a).dot(b.clone().sub(a)) / a.distanceToSquared(b);
      return { p, uv: [u0 + t * (u1 - u0), 598 - (p.y / PLINTH_H) * 37] };
    };
    let poly = [corner(i, 0), corner(j, 0), corner(j, PLINTH_H), corner(i, PLINTH_H)];
    if (j === chipAt) poly = [corner(i, 0), corner(j, 0), P3, P1, corner(i, PLINTH_H)];
    if (i === chipAt) poly = [corner(j, 0), corner(j, PLINTH_H), P2, P3, corner(i, 0)];
    const q = poly.map(along);
    for (let n = 1; n < q.length - 1; n++) tri("plinth", q[0], q[n], q[n + 1]);
  }
  const lid = [];
  for (let i = 0; i < 8; i++) {
    if (i === chipAt) lid.push(P1, P2);
    else lid.push(corner(i, PLINTH_H));
  }
  for (let n = 1; n < lid.length - 1; n++) tri("plinth", topUV(lid[0]), topUV(lid[n]), topUV(lid[n + 1]));
  for (let n = 1; n < 7; n++) tri("plinth", botUV(corner(0, 0)), botUV(corner(n + 1, 0)), botUV(corner(n, 0)));
  const tang = V(Math.cos(thP(chipAt)), 0, -Math.sin(thP(chipAt)));
  const chipUV = (p) => ({
    p,
    uv: [950 + p.clone().sub(P3).dot(tang) * 900, 730 - (p.y - 0.028) * 900 + (Math.hypot(p.x, p.z) - PLINTH_R) * 450],
  });
  tri("chip", chipUV(P1), chipUV(P3), chipUV(Q));
  tri("chip", chipUV(P3), chipUV(P2), chipUV(Q));
  tri("chip", chipUV(P2), chipUV(P1), chipUV(Q));

  // ---------- geometry ----------
  const pos = [], uv = [];
  for (const t of tris)
    for (let i = 0; i < 3; i++) {
      pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
      uv.push(t.uv[i][0] / TEX, 1 - t.uv[i][1] / TEX);
    }
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(42));

  // the crack: a hairline from the right-hand corner of the break, down the outside of the bowl
  const onOuter = (k, y) => {
    // point on the outer skin of the bowl at column k (fractional) and height y
    const at = (col) => {
      const ring = [post[post.length - 1], ...["B", "C", "D", "E"].map((n) => [radius(n, named[n][0], col), named[n][1]])];
      let r = ring[0][0];
      for (let i = 0; i < ring.length - 1; i++)
        if (y >= ring[i][1]) r = THREE.MathUtils.lerp(ring[i][0], ring[i + 1][0], Math.min(1, (y - ring[i][1]) / (ring[i + 1][1] - ring[i][1])));
      return polar(r, (col / 24) * TAU, y);
    };
    const k0 = Math.floor(k);
    return at(k0).lerp(at(k0 + 1), k - k0);
  };
  const crack = [
    bowl("E", 2).p, onOuter(2.14, 0.701), onOuter(2.40, 0.684), onOuter(2.52, 0.668),
    onOuter(2.82, 0.655), onOuter(2.98, 0.640), onOuter(3.25, 0.628),
  ];

  const mat = new THREE.MeshStandardMaterial({ map: paint(tris, crack), roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "birdbath";
  const group = new THREE.Group();
  group.name = "birdbath";
  group.add(mesh);
  group.rotation.y = THREE.MathUtils.degToRad(15);
  return group;
}

// ---------- paint: every texel is coloured from its place on the model, so grain never stretches ----------
function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z, cell) {
  x /= cell; y /= cell; z /= cell;
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let fx = x - X, fy = y - Y, fz = z - Z;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(X, Y, Z), hash(X + 1, Y, Z), fx), l(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), fx), fy),
    l(l(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), fx), l(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), fx), fy),
    fz) * 2 - 1;
}
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function paint(tris, crack) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#757168";
  g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const done = new Uint8Array(TEX * TEX);

  const BASE = [118, 113, 103], WATER = [68, 61, 48], GREEN = [90, 101, 80], BROKEN = [130, 124, 112], CHIP = [128, 123, 112], CRACK = [52, 47, 41];
  const mix = (c, to, a) => { for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * a; };
  const tintDir = [Math.sin(-1.2), Math.cos(-1.2)];

  const segs = [];
  let total = 0;
  for (let i = 0; i < crack.length - 1; i++) {
    const len = crack[i].distanceTo(crack[i + 1]);
    segs.push({ a: crack[i], ab: crack[i + 1].clone().sub(crack[i]), at: total, len });
    total += len;
  }
  const q = V(0, 0, 0);

  function colour(x, y, z, kind) {
    const c = BASE.slice();
    const r = Math.hypot(x, z);
    let lum = 1 + 0.035 * noise(x, y, z, 0.09) + 0.022 * noise(y + 3, z, x, 0.033);
    let grain = 0.075 * noise(x, y, z, 0.0032) + 0.035 * noise(z, x, y, 0.0075);

    if (kind === "break" || kind === "chip") {
      mix(c, kind === "chip" ? CHIP : BROKEN, 1);
      grain = 0.09 * noise(x, y, z, 0.0045) + 0.07 * noise(z, x, y, 0.013);
      const stone = noise(x + 7, y, z, 0.0075);
      if (stone > 0.42) mix(c, [144, 139, 128], smooth(0.42, 0.6, stone) * 0.45);
      if (stone < -0.44) mix(c, [102, 96, 86], smooth(0.44, 0.62, -stone) * 0.45);
    } else {
      // a barely there grey-green tint, one side of the foot
      const side = r > 1e-4 ? (x * tintDir[0] + z * tintDir[1]) / r : 0;
      if (y < 0.2) {
        const soft = noise(x, y, z, 0.045) * 0.6 + noise(x, y, z, 0.014) * 0.35 + noise(x, y, z, 0.005) * 0.25;
        const w = smooth(0.15, 1.0, side + soft * 0.3) * smooth(0.19, 0.07, y + soft * 0.04);
        mix(c, GREEN, w * 0.34);
      }
    }

    if (kind === "inner") {
      // one dried water line, firm on the upper side and fading down into the dish
      const wob = 0.008 * noise(x, 0, z, 0.075) + 0.004 * noise(x, 1, z, 0.026) + 0.002 * noise(x, 2, z, 0.008);
      const off = r - (0.160 + wob);
      const band = Math.exp(-Math.pow(off / (off > 0 ? 0.0065 : 0.026), 2));
      const dabs = 0.8 + 0.3 * noise(x, 5, z, 0.04) + 0.2 * noise(x, 6, z, 0.007);
      mix(c, WATER, Math.min(0.8, band * 0.68 * dabs));
      mix(c, WATER, smooth(0.165, 0.11, r) * 0.13);
      // moulded edge of the rim
      lum *= 1 + 0.05 * smooth(0.212, 0.232, r);
    }

    if (kind === "outer") {
      const th = Math.atan2(x, z);
      // soft shade in the folds, light on the raised ring
      const fold = (h, w) => Math.exp(-Math.pow((y - h) / w, 2));
      lum *= 1 - 0.11 * fold(PLINTH_H, 0.012) - 0.09 * fold(0.135, 0.009) - 0.08 * fold(0.432, 0.016)
        - 0.10 * fold(0.507, 0.012) - 0.08 * fold(0.594, 0.010) - 0.08 * fold(0.675, 0.006);
      lum *= 1 + 0.08 * fold(0.484, 0.005) + 0.06 * fold(0.112, 0.005) + 0.06 * fold(0.702, 0.008);
      // the joins between the scallops, pressed into the rolled rim
      if (y > 0.668) {
        const step = TAU / 6;
        const a = (th - Math.round(th / step) * step) * r;
        const k = smooth(0.668, 0.690, y);
        lum *= 1 - k * 0.17 * Math.exp(-Math.pow(a / 0.0042, 2)) + k * 0.06 * Math.exp(-Math.pow((Math.abs(a) - 0.009) / 0.0045, 2));
      }
      // hairline crack, thinning to nothing
      if (y > 0.59 && z > 0) {
        let best = 1, run = 0;
        const jx = x + 0.0014 * noise(x, y, z, 0.01), jy = y + 0.0016 * noise(y, z, x, 0.008);
        for (const s of segs) {
          q.set(jx, jy, z).sub(s.a);
          const t = Math.min(1, Math.max(0, q.dot(s.ab) / (s.len * s.len)));
          const dist = q.addScaledVector(s.ab, -t).length();
          if (dist < best) { best = dist; run = (s.at + t * s.len) / total; }
        }
        const half = 0.0022 * (1 - run * 0.8);
        const a = smooth(half + 0.0014, half * 0.4, best) * (1 - smooth(0.75, 1.0, run));
        mix(c, CRACK, a * 0.95);
      }
    }

    if (kind === "plinth") {
      // worn arris along the top
      const step = TAU / 8;
      const th = Math.atan2(x, z);
      const face = r * Math.cos(th - Math.round(th / step) * step);
      const flat = PLINTH_R * Math.cos(step / 2);
      if (y > PLINTH_H - 1e-4) lum *= 1 + 0.08 * smooth(flat - 0.011, flat - 0.001, face);
      else lum *= 1 + 0.06 * smooth(PLINTH_H - 0.008, PLINTH_H - 0.001, y) - 0.08 * smooth(0.02, 0.0, y);
      if (y > PLINTH_H - 1e-4) lum *= 1 - 0.09 * smooth(0.170, 0.150, r);
    }

    const k = lum + grain;
    return [c[0] * k, c[1] * k, c[2] * k];
  }

  const put = (i, col, mark) => {
    d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255;
    done[i] = mark;
  };
  const PAD = 3;
  for (const t of tris) {
    const [[ax, ay], [bx, by], [cx, cy]] = t.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    // height of each corner over the opposite edge, to turn weights into pixels
    const ha = Math.abs(den) / Math.hypot(cx - bx, cy - by);
    const hb = Math.abs(den) / Math.hypot(ax - cx, ay - cy);
    const hc = Math.abs(den) / Math.hypot(bx - ax, by - ay);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - PAD)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + PAD));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - PAD)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + PAD));
    for (let py = y0; py <= y1; py++)
      for (let px = x0; px <= x1; px++) {
        const X = px + 0.5, Y = py + 0.5;
        const wa = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / den;
        const wb = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / den;
        const wc = 1 - wa - wb;
        const near = Math.min(wa * ha, wb * hb, wc * hc);
        const i = py * TEX + px;
        const inside = near >= -0.01;
        if (near < -PAD || done[i] === 2 || (!inside && done[i] === 1)) continue;
        const [A, B, C] = t.p;
        put(i, colour(
          wa * A.x + wb * B.x + wc * C.x,
          wa * A.y + wb * B.y + wc * C.y,
          wa * A.z + wb * B.z + wc * C.z, t.kind), inside ? 2 : 1);
      }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
