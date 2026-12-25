import * as THREE from "three";

// Junk jack stand: 200 mm square foot, 330 mm tall, ratchet post raised.
// One front-right foot is bent up, so the stand settles onto three feet and leans.

const MM = 0.001;
const TEX = 512;

/* ---------- geometry ---------- */

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    let fn = null;
    if (!na) fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [v, t, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z);
      const m = n || fn;
      this.n.push(m.x, m.y, m.z);
      this.u.push(t[0] / TEX, 1 - t[1] / TEX);
    }
  }
  // a-b-c-d counter-clockwise seen from outside
  quad(a, b, c, d, uv, ns) {
    const [ua, ub, uc, ud] = uv;
    const [na, nb, nc, nd] = ns || [];
    this.tri(a, b, c, ua, ub, uc, na, nb, nc);
    this.tri(a, c, d, ua, uc, ud, na, nc, nd);
  }
  poly(pts, uvs, flat2d) {
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat2d, [])) {
      // keep the winding of the contour
      const a = flat2d[i], b = flat2d[j], c = flat2d[k];
      const ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
      const [x, y, z] = ccw ? [i, j, k] : [i, k, j];
      this.tri(pts[x], pts[y], pts[z], uvs[x], uvs[y], uvs[z]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- texture ---------- */

function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(hash(xi, yi, s), hash(xi + 1, yi, s), sx),
    lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), sx), sy);
}
const fbm = (x, y, s = 0) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const RED = [111, 58, 51];
const RED_FADE = [117, 69, 61];
const STEEL = [108, 106, 102];
const STEEL_WORN = [112, 104, 95];
const RUST_A = [86, 66, 46];
const RUST_B = [108, 82, 61];
const DARK_STEEL = [86, 83, 78];

// plain surface: slow soft unevenness and a fine grain
function paint(px, py) {
  let c = mix(RED, RED_FADE, smooth(0.38, 0.75, fbm(px / 42, py / 42, 11)));
  const k = 1 + (fbm(px / 26, py / 26, 17) - 0.5) * 0.13 + (noise(px / 1.6, py / 1.6, 23) - 0.5) * 0.085;
  return [c[0] * k, c[1] * k, c[2] * k];
}
function steel(px, py, base = STEEL) {
  const k = 1 + (fbm(px / 24, py / 30, 31) - 0.5) * 0.16 + (noise(px / 1.5, py / 2.2, 37) - 0.5) * 0.09;
  const warm = smooth(0.5, 0.8, fbm(px / 35, py / 35, 41)) * 0.18;
  const c = mix(base, [104, 92, 80], warm);
  return [c[0] * k, c[1] * k, c[2] * k];
}
function rustColour(px, py) {
  let c = mix(RUST_A, RUST_B, smooth(0.3, 0.72, fbm(px / 7, py / 9, 51)));
  const k = 1 + (noise(px / 1.7, py / 1.7, 53) - 0.5) * 0.2 - smooth(0.72, 0.9, noise(px / 2.6, py / 2.6, 57)) * 0.13;
  return [c[0] * k, c[1] * k, c[2] * k];
}
// ragged soft band: d = mm from the seam, w = mm width
function band(d, w, px, py, seed) {
  const j = (fbm(px / 9, py / 9, seed) - 0.5) * w * 1.3 + (noise(px / 2.5, py / 2.5, seed + 5) - 0.5) * 2.4;
  return smooth(-2.2, 2.2, w + j - d);
}
function film(d, w, px, py, seed) {
  const j = (fbm(px / 13, py / 17, seed) - 0.5) * w * 0.5 + (noise(px / 2.4, py / 2.4, seed + 5) - 0.5) * 2.2;
  return (1 - smooth(0, w, d + j)) * (0.86 + 0.14 * noise(px / 3.5, py / 5, seed + 9));
}
function rusted(base, a, px, py) { return mix(base, rustColour(px, py), a * 0.96); }
function rubbed(base, a, px, py) {
  if (a <= 0) return base;
  const halo = smooth(0.02, 0.4, a) * (1 - smooth(0.4, 0.8, a));
  let c = mix(base, [112, 80, 64], halo * 0.7);
  return mix(c, steel(px, py, STEEL_WORN), smooth(0.3, 0.95, a) * 0.9);
}

// atlas rectangles [x, y, w, h]
const R = {
  leg: [0, 1, 2, 3].map(i => [i * 64, 0, 64, 320]),
  inner: [256, 0, 64, 320],
  post: [320, 0, 72, 384],
  teeth: [392, 0, 56, 384],
  steel: [448, 0, 64, 256],
  dark: [448, 256, 64, 144],
  edge: [0, 320, 128, 80],
  cap: [128, 320, 64, 64],
  foot: [[192, 320, 64, 64], [256, 320, 64, 64]],
  collar: [0, 404, 450, 100],
};
const LEG_W = 40, LEG_Y0 = 0, LEG_Y1 = 190;       // mm
const POST_X0 = -18, POST_W = 38, POST_Y0 = 98, POST_Y1 = 308;
const COLLAR_LEN = 4 * 56 + 4 * 8.485, COLLAR_Y0 = 183, COLLAR_Y1 = 240;

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const fill = ([x0, y0, w, h], fn) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const c = fn(x, y, (x - x0 + 0.5) / w, (y - y0 + 0.5) / h);
      const i = (y * TEX + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  };

  fill([0, 0, TEX, TEX], (x, y) => paint(x, y));

  // outer flange faces: rust in the fold (u = mm from fold), heavier near the foot
  R.leg.forEach((r, i) => fill(r, (px, py, fu, fv) => {
    const d = fu * LEG_W, y = lerp(LEG_Y1, LEG_Y0, fv);
    const low = smooth(100, 8, y);
    const w = 5 + 9 * smooth(0.25, 0.78, fbm(y / 34, i * 7.3, 61)) + low * 7;
    let c = paint(px, py);
    // dense near the foot and the weld, thinning away between them
    const k = Math.min(1, 0.4 + 0.6 * Math.max(low, smooth(150, 188, y), smooth(0.4, 0.72, fbm(y / 22, i * 3.1, 65))));
    c = rusted(c, film(d, w * 1.35, px, py, 71 + i) * k, px, py);
    // where the leg meets the foot plate
    return rusted(c, film(Math.max(0, y - 6), 24 + 14 * fbm(d / 14, i, 77), px, py, 79 + i), px, py);
  }));
  fill(R.inner, (px, py, fu, fv) => {
    const d = fu * LEG_W, y = lerp(LEG_Y1, LEG_Y0, fv);
    const c = paint(px, py).map(v => v * 0.93);
    const w = 8 + 8 * smooth(0.25, 0.75, fbm(y / 30, 3.1, 83)) + smooth(100, 5, y) * 8;
    return rusted(c, film(d, w * 1.5, px, py, 87), px, py);
  });

  // collar: paint rubbed through on the corners and rims
  const corners = [60.2, 124.7, 189.2, 253.7];
  fill(R.collar, (px, py, fu, fv) => {
    const u = fu * COLLAR_LEN, y = lerp(COLLAR_Y1, COLLAR_Y0, fv);
    let dc = 999;
    for (const k of corners) dc = Math.min(dc, Math.abs(u - k), Math.abs(u - k + COLLAR_LEN), Math.abs(u - k - COLLAR_LEN));
    const strip = (d, w, seed) => (1 - smooth(w * 0.3, w + 1.6,
      d + (fbm(px / 8, py / 8, seed) - 0.5) * 2.6 + (noise(px / 2.2, py / 2.2, seed + 3) - 0.5) * 1.4)) * 0.82;
    let a = strip(dc, 0.6 + 3.2 * smooth(0.3, 0.75, fbm(y / 14, u / 40, 91)), 93);
    a = Math.max(a, strip(COLLAR_Y1 - y, 0.4 + 3.4 * smooth(0.32, 0.72, fbm(u / 21, 1.7, 95)), 97));
    a = Math.max(a, strip(y - COLLAR_Y0, 0.3 + 2.4 * smooth(0.4, 0.75, fbm(u / 17, 4.2, 99)), 101));
    // thin rubs on the left face and by the lever
    const rub = (cu, cy, ru, ry) => smooth(1.3, 0.1, Math.hypot((u - cu) / ru, (y - cy) / ry) + (fbm(px / 11, py / 11, 103) - 0.5) * 1.0);
    a = Math.max(a, rub(230, 222, 19, 15) * 0.7, rub(72, 196, 14, 11) * 0.65, rub(4, 232, 13, 10) * 0.6);
    // weld seam shadow at the foot of the sleeve
    let c = paint(px, py);
    const seam = smooth(2.2, 0, Math.abs(y - 190));
    c = c.map(v => v * (1 - seam * 0.16 + smooth(2, 0, Math.abs(y - 192.6)) * 0.08));
    return rubbed(c, a, px, py);
  });

  // feet: top faces rubbed round the rim, a rust film out from the weld
  R.foot.forEach((r, i) => fill(r, (px, py, fu, fv) => {
    const x = fu * 36, z = fv * 36;               // mm, 36 = outer edge
    let c = paint(px, py);
    const d = Math.min(36 - x, 36 - z, (64 - x - z) * 0.707);
    c = rubbed(c, band(d, 2.5 + 4 * fbm((x + z) / 13, i * 3, 111), px, py, 113 + i) * 0.85, px, py);
    // distance to the angle of the leg standing at (18, 18)
    const seg = (ax, az, bx, bz) => {
      const t = clamp01(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az));
    };
    const dl = Math.min(seg(1, 16, 16, 16), seg(16, 1, 16, 16));
    return rusted(c, film(dl, 14, px, py, 119 + i), px, py);
  }));
  // foot rims and the underside
  fill(R.edge, (px, py, fu, fv) => {
    let c = paint(px, py);
    c = rubbed(c, smooth(0.34, 0.66, fbm(px / 13, py / 9, 121)), px, py);
    return rusted(c, smooth(0.55, 0.72, fbm(px / 17, py / 17, 123)) * 0.8, px, py);
  });
  fill(R.cap, (px, py, fu, fv) => {
    const d = Math.min(fu, 1 - fu, fv, 1 - fv) * 68;
    return rubbed(paint(px, py), band(d, 2 + 7 * smooth(0.35, 0.7, fbm(px / 19, py / 19, 125)), px, py, 127), px, py);
  });

  // post faces: rust running down the toothed side
  fill(R.post, (px, py, fu, fv) => {
    const x = POST_X0 + fu * POST_W, y = lerp(POST_Y1, POST_Y0, fv);
    let c = steel(px, py);
    const d = 19 - x;                               // mm in from the tooth tips
    const w = 9 + 8 * fbm(y / 17, 2.4, 131);
    c = mix(c, [101, 84, 70], band(d, w * 1.45, px, py * 0.45, 133) * 0.55);
    c = rusted(c, band(d, w, px, py * 0.5, 135), px, py);
    // tips rubbed a little paler
    return mix(c, [134, 129, 120], smooth(2.6, 0.4, d) * smooth(0.4, 0.7, noise(y / 9, 0.5, 137)) * 0.55);
  });
  fill(R.teeth, (px, py, fu) => {
    const c = rusted(steel(px, py), 0.55 + 0.45 * smooth(0.3, 0.6, fbm(px / 11, py / 11, 141)), px, py);
    return mix(c, [128, 121, 110], smooth(0.22, 0.0, Math.abs(fu - 0.5)) * smooth(0.45, 0.7, noise(py / 13, 1.5, 143)) * 0.4);
  });
  fill(R.steel, (px, py) => steel(px, py));
  fill(R.dark, (px, py) => steel(px, py, DARK_STEEL));
  g.putImageData(img, 0, 0);

  // rating stamped on the front of the collar, a pawl slot on the right face
  const [cx, cy, cw, ch] = R.collar;
  const sx = cw / COLLAR_LEN, sy = ch / (COLLAR_Y1 - COLLAR_Y0);
  g.save();
  g.translate(cx + 22 * sx, cy + (COLLAR_Y1 - 211) * sy);
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `900 ${Math.round(19 * sy)}px Arial, Helvetica, sans-serif`;
  g.fillStyle = "rgba(214,160,140,0.5)"; g.fillText("2 T", 1.4, 1.8);
  g.fillStyle = "rgba(42,22,18,0.82)"; g.fillText("2 T", 0, 0);
  // wear breaks the stamp a little
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(134,72,62,${0.18 + hash(i, 1, 5) * 0.25})`;
    g.fillRect((hash(i, 2, 5) - 0.5) * 30 * sx, (hash(i, 3, 5) - 0.5) * 19 * sy, 1 + hash(i, 4, 5) * 2, 1 + hash(i, 5, 5) * 2);
  }
  g.restore();

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- parts ---------- */

const C_BOT = 82, C_TOP = 31.4, Y_BOT = 5, Y_TOP = 188, Y_APEX = 160;   // mm
const BENT_Y = 18.5, BEND = Math.PI / 6;                     // hinge height and angle of the bent foot
const corner = y => lerp(C_BOT, C_TOP, (y - Y_BOT) / (Y_TOP - Y_BOT));

function atlas(r, fu, fv, pad = 0.6) {
  return [lerp(r[0] + pad, r[0] + r[2] - pad, fu), lerp(r[1] + pad, r[1] + r[3] - pad, fv)];
}
const clamp01 = v => Math.min(1, Math.max(0, v));

// one folded angle leg, sx/sz pick the corner
function leg(b, sx, sz, index, yBot) {
  const T = 4, B = 5;
  const stations = [yBot, Y_APEX, Y_TOP];
  const bent = yBot !== Y_BOT;
  const rings = stations.map((y, s) => {
    const c = corner(y);
    const w = y >= Y_APEX ? c : lerp(18, corner(Y_APEX), (y - yBot) / (Y_APEX - yBot));
    // counter-clockwise from above in the (+,+) corner; [x, z, mm from fold]
    return [
      [c - w, c, w], [c - B, c, 3.5], [c, c - B, 3.5], [c, c - w, w],
      [c - T, c - w, w], [c - T, c - T, 0], [c - w, c - T, w],
    ].map(([x, z, d]) => {
      let yy = y;
      if (bent && s === 0) {
        const off = (x + z - 2 * corner(BENT_Y)) / Math.SQRT2;    // mm outward of the hinge
        yy = BENT_Y + 2.5 / Math.cos(BEND) + off * Math.tan(BEND) - 0.6;
      }
      return { p: V(sx * x * MM, yy * MM, sz * z * MM), d };
    });
  });
  const flip = sx * sz < 0;
  for (let s = 0; s < 2; s++) {
    const lo = rings[s], hi = rings[s + 1];
    for (let e = 0; e < 7; e++) {
      if (s === 1 && (e === 3 || e === 6)) continue;      // edges that butt the next leg
      const i = e, j = (e + 1) % 7;
      let r = e === 0 ? R.leg[(index * 2) % 4] : e === 2 ? R.leg[(index * 2 + 1) % 4] : e === 1 ? R.leg[index] : R.inner;
      const uvOf = (ring, k) => {
        let d = ring[k].d;
        if (e === 1) d = k === 1 ? 1 : 8;
        if (e === 3 || e === 6) d = (k === 3 || k === 6) ? 30 : 34;
        const y = ring[k].p.y / MM;
        return atlas(e === 3 || e === 6 ? R.leg[(index + 2) % 4] : r, clamp01(d / LEG_W), clamp01((LEG_Y1 - y) / (LEG_Y1 - LEG_Y0)));
      };
      const q = [lo[i].p, lo[j].p, hi[j].p, hi[i].p];
      const uv = [uvOf(lo, i), uvOf(lo, j), uvOf(hi, j), uvOf(hi, i)];
      if (flip) b.quad(q[1], q[0], q[3], q[2], [uv[1], uv[0], uv[3], uv[2]]);
      else b.quad(...q, uv);
    }
  }
}

// flat foot plate with its outer corner clipped
function foot(sx, sz, index) {
  const outline = [[64, 64], [100, 64], [100, 90], [90, 100], [64, 100]];
  let pts = outline.map(([x, z]) => [sx * x, sz * z, x - 64, z - 64]);
  const area = pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * -q[1] - q[0] * -p[1]; }, 0);
  if (area < 0) pts = pts.reverse();
  const lo = pts.map(([x, z]) => V(x * MM, 0, z * MM));
  const hi = pts.map(([x, z]) => V(x * MM, 5 * MM, z * MM));
  const b = new Builder();
  const flat = pts.map(([x, z]) => new THREE.Vector2(x, -z));
  const top = R.foot[index % 2];
  b.poly(hi, pts.map(p => atlas(top, p[2] / 36, p[3] / 36)), flat);
  const low = lo.slice().reverse();
  b.poly(low, pts.slice().reverse().map(p => atlas(R.edge, p[2] / 36, p[3] / 36)), flat.slice().reverse().map(v => new THREE.Vector2(v.x, -v.y)));
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    const len = lo[i].distanceTo(lo[j]) / MM;
    const u0 = (index * 23 + i * 17) % 80;
    const uv = (u, v) => [R.edge[0] + 1 + u0 + u, R.edge[1] + 6 + index * 17 + v];
    b.quad(lo[i], lo[j], hi[j], hi[i], [uv(0, 8), uv(len, 8), uv(len, 0), uv(0, 0)]);
  }
  return b.geometry();
}

function collar(b) {
  const h = 34, k = 28;
  const ring = [[-k, h], [k, h], [h, k], [h, -k], [k, -h], [-k, -h], [-h, -k], [-h, k]];
  const lo = ring.map(([x, z]) => V(x * MM, COLLAR_Y0 * MM, z * MM));
  const hi = ring.map(([x, z]) => V(x * MM, COLLAR_Y1 * MM, z * MM));
  let u = 0;
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const len = Math.hypot(ring[j][0] - ring[i][0], ring[j][1] - ring[i][1]);
    const a = u / COLLAR_LEN, c = (u + len) / COLLAR_LEN;
    b.quad(lo[i], lo[j], hi[j], hi[i], [atlas(R.collar, a, 1, 0), atlas(R.collar, c, 1, 0), atlas(R.collar, c, 0, 0), atlas(R.collar, a, 0, 0)]);
    u += len;
  }
  const uv = ring.map(([x, z]) => atlas(R.cap, (x + h) / (2 * h), (z + h) / (2 * h)));
  b.poly(hi, uv, ring.map(([x, z]) => new THREE.Vector2(x, -z)));
  b.poly(lo.slice().reverse(), uv.slice().reverse(), ring.map(([x, z]) => new THREE.Vector2(x, z)).reverse());

  // pawl housing on the lever side
  const x0 = 34, x1 = 41, y0 = 201, y1 = 231, z = 13;
  const P = (x, y, zz) => V(x * MM, y * MM, zz * MM);
  const cuv = (fu, fv) => atlas(R.cap, fu, fv);
  const face = (a, bb, c, d) => b.quad(a, bb, c, d, [cuv(0, 1), cuv(1, 1), cuv(1, 0), cuv(0, 0)]);
  face(P(x1, y0, z), P(x1, y0, -z), P(x1, y1, -z), P(x1, y1, z));
  face(P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z));
  face(P(x1, y0, -z), P(x0, y0, -z), P(x0, y1, -z), P(x1, y1, -z));
  face(P(x0, y1, z), P(x1, y1, z), P(x1, y1, -z), P(x0, y1, -z));
  face(P(x0, y0, -z), P(x1, y0, -z), P(x1, y0, z), P(x0, y0, z));
}

// pivot pin head, axis along z
function pin(b, cx, cy, z0, dir) {
  const N = 10, r = 7.2, z1 = z0 + dir * 6;
  const ring = z => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 * dir;
    return V((cx + r * Math.cos(a)) * MM, (cy + r * Math.sin(a)) * MM, z * MM);
  });
  const lo = ring(z0), hi = ring(z1);
  const nr = i => { const a = (i / N) * Math.PI * 2 * dir; return V(Math.cos(a), Math.sin(a), 0); };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const uv = [atlas(R.dark, i / N, 0.3), atlas(R.dark, (i + 1) / N, 0.3), atlas(R.dark, (i + 1) / N, 0.2), atlas(R.dark, i / N, 0.2)];
    b.quad(lo[i], lo[j], hi[j], hi[i], uv, [nr(i), nr(j), nr(j), nr(i)]);
  }
  for (let i = 1; i < N - 1; i++) {
    const uv = k => atlas(R.steel, 0.5 + 0.4 * Math.cos(k / N * 6.283), 0.6 + 0.1 * Math.sin(k / N * 6.283));
    b.tri(hi[0], hi[i], hi[i + 1], uv(0), uv(i), uv(i + 1));
  }
}

// toothed flat bar
function post(b) {
  const root = 7, tip = 19, pitch = 18, z = 12;
  const pts = [[-16, 100], [root, 100]];
  const teeth = (y0, n) => {
    for (let i = 0; i < n; i++) {
      const y = y0 + i * pitch;
      pts.push([root, y], [tip, y + 1.5]);
    }
    pts.push([root, y0 + n * pitch]);
  };
  teeth(108, 3);
  teeth(225, 4);
  pts.push([root, 305], [-16, 305]);
  // drop repeated points
  const P = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  const flat = P.map(([x, y]) => new THREE.Vector2(x, y));
  const uvFace = P.map(([x, y]) => atlas(R.post, clamp01((x - POST_X0) / POST_W), clamp01((POST_Y1 - y) / (POST_Y1 - POST_Y0))));
  const front = P.map(([x, y]) => V(x * MM, y * MM, z * MM));
  const back = P.map(([x, y]) => V(x * MM, y * MM, -z * MM));
  b.poly(front, uvFace, flat);
  b.poly(back.slice().reverse(), uvFace.slice().reverse(), flat.slice().reverse().map(v => new THREE.Vector2(-v.x, v.y)));
  let run = 0;
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    const len = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
    const toothed = P[i][0] > 0 && P[j][0] > 0;
    const r = toothed ? R.teeth : R.steel;
    const v0 = (run % 180) / 210, v1 = v0 + len / 210;
    b.quad(back[i], back[j], front[j], front[i], [atlas(r, 0, v0), atlas(r, 0, v1), atlas(r, 1, v1), atlas(r, 1, v0)]);
    run += len;
  }
}

// curved cradle on top of the post
function saddle(b) {
  const P = [[-23, 298], [23, 298], [37, 309], [41, 330], [32, 330], [24, 317], [11, 310.5], [-11, 310.5], [-24, 317], [-32, 330], [-41, 330], [-37, 309]];
  const z = 22;
  const flat = P.map(([x, y]) => new THREE.Vector2(x, y));
  const uvFace = P.map(([x, y]) => atlas(R.steel, (x + 42) / 84, (331 - y) / 120));
  const front = P.map(([x, y]) => V(x * MM, y * MM, z * MM));
  const back = P.map(([x, y]) => V(x * MM, y * MM, -z * MM));
  b.poly(front, uvFace, flat);
  b.poly(back.slice().reverse(), uvFace.slice().reverse(), flat.slice().reverse().map(v => new THREE.Vector2(-v.x, v.y)));
  const en = P.map((p, i) => {
    const q = P[(i + 1) % P.length];
    return V(q[1] - p[1], -(q[0] - p[0]), 0).normalize();
  });
  let run = 0;
  for (let i = 0; i < P.length; i++) {
    const j = (i + 1) % P.length;
    const len = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]);
    const vn = (edge, other) => en[edge].dot(en[other]) > 0.75 ? en[edge].clone().add(en[other]).normalize() : en[edge];
    const ni = vn(i, (i + P.length - 1) % P.length), nj = vn(i, j);
    const v0 = run / 270, v1 = (run + len) / 270;
    b.quad(back[i], back[j], front[j], front[i], [atlas(R.steel, 0, v0), atlas(R.steel, 0, v1), atlas(R.steel, 0.75, v1), atlas(R.steel, 0.75, v0)], [ni, nj, nj, ni]);
    run += len;
  }
}

// release lever, kinked, with a swelled grip
function lever(b) {
  const N = 6;
  const path = [[39, 220, 0], [66, 200, 0], [71, 198.5, 4], [82, 204, 20], [87, 207, 29], [93, 210.5, 39]].map(p => V(p[0] * MM, p[1] * MM, p[2] * MM));
  const rad = [5.2, 5.2, 5.2, 5.4, 7.6, 4.6];
  // the two close points at the kink share one bend
  const rings = [], normals = [];
  let side = V(0, 0, 1);
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], c = path[Math.min(path.length - 1, i + 1)];
    const d0 = path[i].clone().sub(a).normalize(), d1 = c.clone().sub(path[i]).normalize();
    const t = d0.add(d1).normalize();
    const s = side.clone().addScaledVector(t, -side.dot(t)).normalize();
    const u = t.clone().cross(s);
    side = s;
    const ns = Array.from({ length: N }, (_, k) => {
      const an = (k / N) * Math.PI * 2;
      return s.clone().multiplyScalar(Math.cos(an)).addScaledVector(u, Math.sin(an));
    });
    normals.push(ns);
    rings.push(ns.map(n => path[i].clone().addScaledVector(n, rad[i] * MM)));
  }
  for (let i = 0; i < path.length - 1; i++) for (let k = 0; k < N; k++) {
    const j = (k + 1) % N;
    const uv = [atlas(R.dark, k / N, i / 6), atlas(R.dark, (k + 1) / N, i / 6), atlas(R.dark, (k + 1) / N, (i + 1) / 6), atlas(R.dark, k / N, (i + 1) / 6)];
    b.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k], uv, [normals[i][k], normals[i][j], normals[i + 1][j], normals[i + 1][k]]);
  }
  const end = rings[rings.length - 1];
  for (let k = 1; k < N - 1; k++) b.tri(end[0], end[k], end[k + 1], atlas(R.steel, 0.2, 0.2), atlas(R.steel, 0.5, 0.25), atlas(R.steel, 0.4, 0.4));
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.72, metalness: 0.22 });

  // corner 0 is front right: its foot is bent up
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]];

  const feet = corners.map(([sx, sz], i) => {
    const g = foot(sx, sz, i);
    if (i === 0) {
      const c = C_BOT * MM;
      const axis = V(-1, 0, 1).normalize();              // toe of this foot goes up
      g.translate(-c, -2.5 * MM, -c);
      g.applyMatrix4(new THREE.Matrix4().makeRotationAxis(axis, BEND));
      const h = corner(BENT_Y) * MM;
      g.translate(h, BENT_Y * MM, h);
    }
    return g;
  });

  const frame = new Builder();
  corners.forEach(([sx, sz], i) => leg(frame, sx, sz, i, i === 0 ? BENT_Y : Y_BOT));
  collar(frame);
  pin(frame, 21, 216, 34, 1);
  pin(frame, 21, 216, -34, -1);
  const up = new Builder();
  post(up);
  saddle(up);
  const lv = new Builder();
  lever(lv);

  const frameGeo = frame.geometry(), postGeo = up.geometry(), leverGeo = lv.geometry();

  // settle: tip about the diagonal until the bent foot meets the ground too
  const all = [frameGeo, postGeo, leverGeo, ...feet];
  const axis = V(1, 0, -1).normalize();                  // runs through the two side feet
  const minY = (g, m) => {
    const p = g.attributes.position, v = V(0, 0, 0);
    let y = Infinity;
    for (let i = 0; i < p.count; i++) y = Math.min(y, v.fromBufferAttribute(p, i).applyMatrix4(m).y);
    return y;
  };
  const rot = new THREE.Matrix4();
  let lo = 0, hi = 0.2;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    rot.makeRotationAxis(axis, mid);
    // positive angle drops the front right corner
    const bent = minY(feet[0], rot), side = Math.min(minY(feet[1], rot), minY(feet[3], rot));
    if (bent > side) lo = mid; else hi = mid;
  }
  rot.makeRotationAxis(axis, hi);
  const ground = Math.min(...all.map(g => minY(g, rot)));
  for (const g of all) {
    g.applyMatrix4(rot);
    g.translate(0, -ground, 0);
  }

  const group = new THREE.Group();
  group.name = "jack stand";
  const add = (geo, name) => {
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };
  add(frameGeo, "frame");
  feet.forEach((g, i) => add(g, i === 0 ? "foot bent" : "foot " + i));
  add(postGeo, "post");
  add(leverGeo, "lever");
  group.userData.leanDegrees = THREE.MathUtils.radToDeg(hi);
  return group;
}
