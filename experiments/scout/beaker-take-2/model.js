// A 600 ml glass beaker that sat for years in a shut, dusty classroom.
// One surface, one material, one 512 px canvas. Lengths below are in millimetres.
import * as THREE from "three";

const MM = 0.001;
const RAD = Math.PI / 180;

// Profile from the middle of the base to the inner edge of the rolled lip:
// radius, height, outward normal (radial, up) and how far the spout pushes out.
const PROFILE = {
  B:  { r: 37.5, y: 0.4,   n: [0.25, -0.97], spout: 0 },
  T1: { r: 42.8, y: 2.4,   n: [0.7, -0.71],  spout: 0 },
  T2: { r: 45.0, y: 8.0,   n: [1, 0],        spout: 0 },
  W:  { r: 45.0, y: 108,   n: [1, 0],        spout: 0 },
  R1: { r: 45.0, y: 118.8, n: [1, 0],        spout: 2.2 },
  L1: { r: 47.1, y: 122.2, n: [1, 0.05],     spout: 5.6 },
  L2: { r: 46.5, y: 125.0, n: [0.45, 0.9],   spout: 7.2 },
  L3: { r: 44.2, y: 124.3, n: [-0.6, 0.8],   spout: 7.0 },
};
const ROWS = Object.values(PROFILE);
// distance along the profile, for the texture
const S = [0];
for (let i = 1; i < ROWS.length; i++) S[i] = S[i - 1] + Math.hypot(ROWS[i].r - ROWS[i - 1].r, ROWS[i].y - ROWS[i - 1].y);
const SMAX = S[S.length - 1];

const SPOUT_AT = -90, SPOUT_HALF = 24;          // degrees from the front, on the left
// The chip: [angle, depth below the rim]. Steep ends and an uneven floor.
const CHIP = [[33.6, 0], [34.4, 2.7], [37.0, 5.1], [40.2, 5.6], [44.2, 2.6], [46.4, 0]];

// ---- texture layout: the wall on top, base disc and chip edge in a strip below
const TEX = 512, WALL_H = 438;
const FRONT = 54;                               // the front +-54 degrees get half the width
function uOf(deg) {
  const back = TEX * 0.25 / (180 - FRONT);      // px per degree behind
  if (deg < -FRONT) return (deg + 180) * back;
  if (deg > FRONT) return TEX * 0.75 + (deg - FRONT) * back;
  return TEX * 0.25 + (deg + FRONT) * (TEX * 0.5 / (2 * FRONT));
}
function degOf(px) {
  const back = TEX * 0.25 / (180 - FRONT);
  if (px < TEX * 0.25) return px / back - 180;
  if (px > TEX * 0.75) return (px - TEX * 0.75) / back + FRONT;
  return (px - TEX * 0.25) / (TEX * 0.5 / (2 * FRONT)) - FRONT;
}
const pyOfS = (s) => 1 + (1 - s / SMAX) * (WALL_H - 2);
const BASE_C = [36, 476], BASE_R = 33;          // px
const EDGE = [96, 460, 120, 32];                // x, y, w, h of the chip-edge swatch

// ---- soft value noise, sampled around the cylinder so it has no seam
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
           L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const around = (deg, y, size, seed = 0) =>
  noise(45 * Math.sin(deg * RAD) / size + seed, y / size, 45 * Math.cos(deg * RAD) / size + seed * 1.7);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// white volume marks, drawn in millimetres on their own canvas
function drawMarks() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const kx = (TEX * 0.5 / (2 * FRONT)) / (45 * RAD);   // px per mm, across
  const ky = (WALL_H - 2) / SMAX;                      // px per mm, up
  const sW = S[2], yW = PROFILE.T2.y;                  // on the straight wall, s = sW + (y - yW)
  // x in mm from the front centre line, y in mm above the ground
  g.setTransform(kx, 0, 0, ky, TEX / 2, pyOfS(sW - yW));
  g.fillStyle = "#fff";
  const bar = (x, y, w, h) => g.fillRect(x, -y - h / 2, w, h);
  const heightOf = (ml) => 2.2 + ml * 0.172;           // 86 mm inside
  for (let ml = 100; ml <= 500; ml += 50) {
    const major = ml % 100 === 0;
    bar(-14, heightOf(ml), major ? 15 : 8.5, major ? 1.25 : 1.0);
  }
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.font = "bold 7px Helvetica, Arial, sans-serif";
  for (let ml = 100; ml <= 500; ml += 100) g.fillText(String(ml), 3, -heightOf(ml));
  g.textAlign = "center";
  g.font = "bold 8px Helvetica, Arial, sans-serif";
  g.fillText("600 ml", -1, -108.5);
  g.font = "bold 4.2px Helvetica, Arial, sans-serif";
  g.fillText("ORDMOOR", -1, -100.5);
  return g.getImageData(0, 0, TEX, TEX).data;
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const marks = drawMarks();

  const GLASS = [206, 216, 214], HAZE = [178, 180, 175], THICK = [128, 150, 137];
  const CHALK = [232, 227, 208], DUST = [146, 139, 124], WHITE = [232, 235, 228];

  const put = (x, y, col, a) => {
    const i = (y * TEX + x) * 4;
    img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2];
    img.data[i + 3] = Math.round(a * 255);
  };

  // wall, turn and lip
  for (let py = 0; py < WALL_H + 2; py++) {
    const s = Math.min(SMAX, Math.max(0, (1 - (py + 0.5 - 1) / (WALL_H - 2)) * SMAX));
    let i = 1;
    while (i < ROWS.length - 1 && s > S[i]) i++;
    const t = (s - S[i - 1]) / (S[i] - S[i - 1]);
    const y = ROWS[i - 1].y + (ROWS[i].y - ROWS[i - 1].y) * t;
    const onLip = i >= 5;                                // above R1
    for (let px = 0; px < TEX; px++) {
      const deg = degOf(px + 0.5);
      // thin grey haze: two slow layers
      const h = 0.65 * around(deg, y * 0.7, 30, 3) + 0.35 * around(deg, y, 13, 11);
      let col = mix(GLASS, HAZE, smooth(0.25, 0.8, h));
      let a = 0.12 + 0.085 * smooth(0.2, 0.85, h);
      // a little dust settled low down
      const low = 1 - smooth(6, 38, y);
      col = mix(col, DUST, 0.35 * low);
      a += 0.025 * low;

      // thick glass: the turn into the base, and the rolled lip
      const foot = 1 - smooth(3.5, 12, y);
      col = mix(col, THICK, foot);
      a += (0.42 - a) * foot;
      const lip = smooth(117.6, 121.4, y);
      col = mix(col, THICK, lip);
      a += (0.46 - a) * lip;
      if (onLip && i === ROWS.length - 1) a -= 0.08 * t;   // inner edge of the roll is thinner
      // the glint along the top of the roll
      if (onLip) {
        const glint = Math.exp(-(((s - S[6]) / 0.8) ** 2));
        col = mix(col, [214, 224, 218], 0.6 * glint);
        a += 0.06 * glint;
      }

      // the tide mark: faint, broken chalk with a crisper top edge and a soft tail
      const level = 21 + 4.2 * (around(deg, 0, 30, 21) - 0.5) + 1.8 * (around(deg, 0, 7, 5) - 0.5);
      const d = y - level;
      const line = d > 0 ? Math.exp(-((d / 0.6) ** 2)) : 0.75 * Math.exp(-((d / 1.0) ** 2)) + 0.25 * Math.exp(-((d / 4.5) ** 2));
      const strength = 0.28 + 0.72 * smooth(0.28, 0.72, around(deg, 0, 17, 8));
      const grain = 0.45 + 1.1 * smooth(0.25, 0.75, around(deg, y, 2.4, 2));
      const tide = Math.min(1, line * strength * grain);
      col = mix(col, CHALK, 0.95 * tide);
      a += 0.22 * tide;
      if (d < 0) a += 0.02 * smooth(4, 10, y);            // the faint film the water left

      // volume marks, blended and a little worn
      const m = marks[(py * TEX + px) * 4 + 3] / 255;
      if (m > 0) {
        const worn = 0.38 + 0.62 * smooth(0.25, 0.65, around(deg, y, 9, 31));
        const k = m * worn;
        col = mix(col, WHITE, k);
        a += (0.76 - a) * k;
      }
      put(px, py, col, a);
    }
  }

  // the base: dust lying inside, thickest a little off centre
  for (let py = WALL_H + 2; py < TEX; py++) {
    for (let px = 0; px < BASE_C[0] + BASE_R + 5; px++) {
      const x = (px + 0.5 - BASE_C[0]) / BASE_R, z = (py + 0.5 - BASE_C[1]) / BASE_R;
      const q = Math.hypot(x, z);
      const soft = noise(x * 2.2 + 9, z * 2.2 + 4, 1.5);
      const dust = smooth(0.25, 0.8, soft) * (1 - 0.5 * smooth(0.5, 0.9, Math.hypot(x + 0.25, z - 0.15)));
      const drift = smooth(0.4, 0.85, q) * smooth(0.25, 0.7, noise(x * 1.3 + 2, z * 1.3 + 7, 4.5));
      const lie = Math.min(1, 0.7 * dust + 0.6 * drift);
      let col = mix(THICK, [160, 147, 122], 0.35 + 0.65 * lie);
      let a = 0.35 + 0.19 * lie;
      const rim = smooth(0.86, 1.0, q);
      col = mix(col, THICK, rim);
      a += (0.42 - a) * rim;
      put(px, py, col, a);
    }
  }

  // the broken edge of the chip: pale grey-green
  const [ex, ey, ew, eh] = EDGE;
  for (let py = ey - 6; py < ey + eh + 6; py++) {
    for (let px = ex - 6; px < ex + ew + 6; px++) {
      const k = noise(px / 9, py / 9, 7.5);
      put(px, py, mix([140, 162, 149], [168, 184, 172], k), 0.5 + 0.12 * k);
    }
  }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---- geometry
const spoutShape = (deg) => {
  const d = Math.abs(deg - SPOUT_AT) / SPOUT_HALF;
  return d >= 1 ? 0 : Math.pow(1 - d, 1.7);
};
function chipDepth(deg) {
  for (let i = 1; i < CHIP.length; i++) {
    const [a0, d0] = CHIP[i - 1], [a1, d1] = CHIP[i];
    if (deg >= a0 && deg <= a1) return d0 + (d1 - d0) * (deg - a0) / (a1 - a0);
  }
  return 0;
}

export default function make() {
  const pos = [], nor = [], uv = [], idx = [];
  const add = (p, n, t) => {
    pos.push(p[0] * MM, p[1] * MM, p[2] * MM);
    const l = Math.hypot(...n);
    nor.push(n[0] / l, n[1] / l, n[2] / l);
    uv.push(t[0] / TEX, 1 - t[1] / TEX);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => {                      // skip the slivers the chip flattens
    const v = (i) => new THREE.Vector3().fromArray(pos, i * 3);
    const A = v(a);
    if (v(b).sub(A).cross(v(c).sub(A)).length() > 2e-9) idx.push(a, b, c);
  };

  // one point of the glass: row of the profile at an angle
  function point(row, deg) {
    const P = ROWS[row];
    let { r, y } = P, [nr, ny] = P.n, s = S[row], k = P.spout;
    const top = PROFILE.L2.y - chipDepth(deg);
    if (chipDepth(deg) > 0 && y > top) {          // broken away down to here
      const W = PROFILE.R1, L = PROFILE.L1;
      const t = Math.min(1, Math.max(0, (top - W.y) / (L.y - W.y)));
      r = W.r + (L.r - W.r) * t; y = top; nr = 1; ny = 0;
      s = S[4] + (S[5] - S[4]) * t; k = 0;
    }
    const R = r + k * spoutShape(deg);
    const slope = k * (spoutShape(deg + 0.6) - spoutShape(deg - 0.6)) / (1.2 * RAD) / R;
    const sn = Math.sin(deg * RAD), cs = Math.cos(deg * RAD);
    // the spout also leans the glass outward going up
    const lean = row >= 3 && row <= 5 ? 0.45 * spoutShape(deg) : 0;
    return {
      p: [R * sn, y, R * cs],
      n: [nr * sn - nr * slope * cs, ny - nr * lean, nr * cs + nr * slope * sn],
      t: [uOf(deg), pyOfS(s)],
    };
  }
  const ring = (row, angles) => angles.map((deg) => {
    const v = point(row, deg);
    return { deg, i: add(v.p, v.n, v.t) };
  });
  // join two rings, which may not have the same number of points
  function stitch(lo, hi) {
    let a = 0, b = 0;
    while (a < lo.length - 1 || b < hi.length - 1) {
      const na = a < lo.length - 1 ? lo[a + 1].deg : Infinity;
      const nb = b < hi.length - 1 ? hi[b + 1].deg : Infinity;
      if (Math.abs(na - nb) < 1e-6) {
        tri(lo[a].i, lo[a + 1].i, hi[b + 1].i);
        tri(lo[a].i, hi[b + 1].i, hi[b].i);
        a++; b++;
      } else if (na < nb) { tri(lo[a].i, lo[a + 1].i, hi[b].i); a++; }
      else { tri(lo[a].i, hi[b + 1].i, hi[b].i); b++; }
    }
  }

  // twenty sides below; the lip gets extra points only at the spout and the chip
  const plain = Array.from({ length: 21 }, (_, i) => -180 + i * 18);
  const fine = [
    ...plain.filter((d) => ![-108, -90, -72, 36].includes(d)),
    -114, -102, -96, -90, -84, -78, -66,
    ...CHIP.map((c) => c[0]),
  ].sort((a, b) => a - b);

  const rings = ROWS.map((_, row) => ring(row, row < 4 ? plain : fine));

  // flat base
  const baseUV = (x, z) => [BASE_C[0] + BASE_R * x / PROFILE.B.r, BASE_C[1] + BASE_R * z / PROFILE.B.r];
  const down = [0, -1, 0];
  const centre = add([0, PROFILE.B.y, 0], down, baseUV(0, 0));
  const foot = plain.map((deg) => {
    const x = PROFILE.B.r * Math.sin(deg * RAD), z = PROFILE.B.r * Math.cos(deg * RAD);
    return add([x, PROFILE.B.y, z], down, baseUV(x, z));
  });
  for (let j = 0; j < 20; j++) idx.push(centre, foot[j + 1], foot[j]);

  for (let row = 1; row < ROWS.length; row++) stitch(rings[row - 1], rings[row]);

  // the thickness of the glass, seen along the break
  const edge = CHIP.map(([deg, depth], j) => {
    const sn = Math.sin(deg * RAD), cs = Math.cos(deg * RAD);
    const o = point(6, deg).p;                                   // the outer lip of the break
    const R = Math.hypot(o[0], o[2]) - 2.3;
    const inner = depth > 0 ? [R * sn, o[1] - 0.5, R * cs] : point(7, deg).p;
    const u = EDGE[0] + EDGE[2] * j / (CHIP.length - 1);
    const n = [0.3 * sn, 0.95, 0.3 * cs];
    return [add(o, n, [u, EDGE[1] + EDGE[3]]), add(inner, n, [u, EDGE[1]])];
  });
  for (let j = 1; j < edge.length; j++) {
    const [o0, i0] = edge[j - 1], [o1, i1] = edge[j];
    tri(o0, o1, i1);
    tri(o0, i1, i0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const glass = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    metalness: 0,
    roughness: 0.1,
  });

  const group = new THREE.Group();
  group.name = "beaker";
  const mesh = new THREE.Mesh(geo, glass);
  mesh.name = "beaker-glass";
  mesh.receiveShadow = false;                     // no hard shadow lines across clear glass
  group.add(mesh);
  return group;
}
