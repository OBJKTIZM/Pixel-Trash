import * as THREE from "three";

// A compact disc lying label side down. Millimetres here, metres in the mesh.
const R = 60, HOLE = 7.5, T = 1.2;
const SIZE = 512;
const TOP = { x: 200, y: 200, r: 198 };   // data side, the face that shows
const LAB = { x: 414, y: 414, r: 96 };    // label side, underneath
const NOTCH_FROM = 36, NOTCH_TO = 74;     // degrees from +X towards +Z
const BITE = [[43, 40], [61.5, 49.5]];      // the two corners of the snapped edge
const CRACK = [[43, 40], [45, 34.5], [44.6, 29], [47.5, 21], [46.8, 14], [49, 7.2]];
const FLAKE = { a: 178, r: 56, ra: 9, rt: 17 };

const rad = d => d * Math.PI / 180;
const at = (deg, r) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r];
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const turn = (a, b) => ((a - b + 540) % 360) - 180;

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
const fbm = (x, y) => noise(x, y) * 0.57 + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.29 + noise(x * 4.7 + 3, y * 4.7 + 31) * 0.14;

// How far the silver has flaked away at a point (0 to 1).
function flaked(x, z) {
  const [fx, fz] = at(FLAKE.a, FLAKE.r);
  const c = Math.cos(rad(FLAKE.a)), s = Math.sin(rad(FLAKE.a));
  const u = (x - fx) * c + (z - fz) * s, v = -(x - fx) * s + (z - fz) * c;
  const d = Math.hypot(u / FLAKE.ra, v / FLAKE.rt) + (fbm(x * 0.2, z * 0.2) - 0.5) * 1.7 + (noise(x * 0.9, z * 0.9) - 0.5) * 0.35;
  return { gone: smooth(1.03, 0.93, d), edge: Math.exp(-(((d - 1.05) / 0.09) ** 2)) };
}

// Pale stops of the sheen, across the wedge.
const BOW = [[150, 128, 176], [116, 150, 190], [122, 182, 170], [176, 188, 128], [198, 172, 128], [190, 136, 148]];
function bow(t) {
  const k = clamp(t) * (BOW.length - 1), i = Math.min(BOW.length - 2, Math.floor(k)), c = [...BOW[i]];
  mix(c, BOW[i + 1], k - i);
  return c;
}

// The brown dried drip: a pool, a run leading from it, and two small spots.
const DRIP = (() => {
  const dabs = [], rnd = random(41);
  const add = (x, z, r, a) => dabs.push([x, z, r, a]);
  const [px, pz] = at(249, 41);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 4.6;
    add(px + Math.cos(a) * d * 1.15, pz + Math.sin(a) * d * 0.9, 1.0 + rnd() * 2.4, 0.09);
  }
  for (let i = 0; i < 110; i++) {
    const t = i / 109, x = px + 2 + t * 15 + Math.sin(t * 5.1) * 1.3 * t, z = pz + 1 + t * t * 13 + t * 4;
    const w = 2.3 * (1 - t) + 0.55 + (t > 0.8 ? Math.sin((t - 0.8) / 0.2 * Math.PI) * 1.1 : 0);
    add(x + (rnd() - 0.5) * 0.5, z + (rnd() - 0.5) * 0.5, w * (0.8 + rnd() * 0.3), 0.075 * (t > 0.95 ? (1 - t) * 20 : 1));
  }
  for (const [dx, dz, r] of [[-8.5, -2.5, 1.5], [-6, 7, 0.9]]) for (let i = 0; i < 12; i++) add(px + dx + (rnd() - 0.5), pz + dz + (rnd() - 0.5), r * (0.6 + rnd() * 0.5), 0.14);
  return dabs;
})();
function dripAt(x, z) {
  const wx = x + (noise(x * 0.38, z * 0.38) - 0.5) * 2.0, wz = z + (noise(x * 0.38 + 40, z * 0.38) - 0.5) * 2.0;
  let clear = 1;
  for (const [dx, dz, r, a] of DRIP) {
    const d = Math.hypot(wx - dx, wz - dz);
    if (d < r * 1.45) clear *= 1 - a * smooth(1.45, 0.3, d / r);
  }
  return 1 - clear;
}

// The data side, seen from above: canvas right is +X, canvas down is +Z.
function paintTop(img) {
  const s = TOP.r / R;
  for (let py = 0; py <= TOP.y + TOP.r + 2; py++) {
    for (let px = 0; px <= TOP.x + TOP.r + 2; px++) {
      const x = (px + 0.5 - TOP.x) / s, z = (py + 0.5 - TOP.y) / s, r = Math.hypot(x, z);
      if (r > R + 0.7) continue;
      const a = Math.atan2(z, x) * 180 / Math.PI;
      const slow = (fbm(x * 0.055 + 9, z * 0.055 + 2) - 0.5);
      const grain = (hash(px, py) - 0.5) * 8 + (noise(px / 2.6, py / 2.6) - 0.5) * 7;

      // dull silver, with the recorded band a shade apart from the unrecorded rim
      let c = r < 50.5 + slow * 0.4 ? [139, 143, 144] : [155, 158, 157];
      c = [...c];
      const broad = Math.cos(rad(turn(a, 215) * 2)) * 9;     // the soft light and dark quarters of a mirror
      c[0] += broad; c[1] += broad; c[2] += broad;

      // the sheen: two low fans across the recorded band
      const band = smooth(22.5, 27, r) * smooth(58, 52, r);
      for (const [mid, half, str] of [[132, 30, 0.52], [-48, 25, 0.4]]) {
        const d = turn(a, mid) + slow * 9;
        const w = Math.exp(-((d / half) ** 2) * 1.6) * str * band;
        if (w > 0.005) mix(c, bow(0.5 + d / (half * 1.7)), w);
      }

      if (r > 20.5 && r <= 23) mix(c, [170, 173, 171], 0.7);               // mirror band
      if (r > 23 && r < 23.6) mix(c, [112, 115, 116], 0.45);
      if (r <= 20.5) {                                                     // clear hub
        c = [116, 119, 114];
        const lit = Math.max(0, Math.cos(rad(a - 225))) ** 3 + Math.max(0, Math.cos(rad(a - 45))) ** 3 * 0.6;
        mix(c, [180, 184, 180], lit * 0.45);
        const ring = r - 16.8;                                             // stacking ring
        const side = -Math.cos(rad(a - 250));
        if (Math.abs(ring) < 1.1) mix(c, ring * side > 0 ? [198, 200, 195] : [78, 82, 80], 0.6 * smooth(1.1, 0.4, Math.abs(ring)));
        if (r > 19.6) mix(c, [92, 96, 94], 0.55);
        if (r < HOLE + 1.3) mix(c, [206, 208, 202], 0.7 * smooth(HOLE + 1.3, HOLE + 0.5, r));
      }
      if (r > 57.9) { mix(c, [128, 132, 130], 0.65); if (r > 59.2) mix(c, [204, 206, 200], 0.75); }

      const t = slow * 17 + grain;
      c[0] += t; c[1] += t; c[2] += t * 0.96;

      // silver flaked to clear at the rim: see the dirty ground through it
      const f = flaked(x, z);
      if (f.edge > 0.02 && f.gone < 0.6) mix(c, [203, 203, 192], f.edge * 0.55 * (0.4 + noise(x, z) * 0.9));
      if (f.gone > 0) {
        const g = [106, 102, 90], m = (fbm(x * 0.3, z * 0.3 + 7) - 0.5) * 34 + grain * 0.8;
        g[0] += m; g[1] += m; g[2] += m;
        if (r > 59.1) mix(g, [176, 178, 170], 0.7);
        mix(c, g, f.gone * (1 - 0.7 * smooth(0.68, 0.8, fbm(x * 0.33 + 5, z * 0.33))));
      }

      // dust: a thin grey haze drifted over the back and against the rim there
      const back = smooth(0, 70, 82 - Math.abs(turn(a, 292)));
      const haze = smooth(0.22, 0.72, fbm(x * 0.075 + 30, z * 0.075 + 11)) * back * smooth(20, 55, r) * 0.82
        + smooth(46, 59, r) * smooth(0, 80, 125 - Math.abs(turn(a, 280))) * 0.55 * fbm(x * 0.13, z * 0.13);
      if (haze > 0.01) mix(c, [150, 147, 137], clamp(haze * (0.8 + hash(px + 7, py) * 0.4)));

      // the scuffed wedge under the scratches goes dull
      const [wx, wz] = [x - 8, z + 4], wa = Math.atan2(wz, wx) * 180 / Math.PI;
      const scuff = Math.exp(-((turn(wa, 17) / 13) ** 2)) * smooth(20, 28, r) * smooth(59, 52, r);
      mix(c, [184, 186, 182], scuff * (0.18 + fbm(x * 0.25, z * 0.25) * 0.3));

      // the drip, dried darker round its edge
      const d = dripAt(x, z);
      if (d > 0.01) {
        const n = fbm(x * 0.5, z * 0.5);
        mix(c, [108, 80, 52], smooth(0.02, 0.75, d) * (0.3 + n * 0.62));
        mix(c, [70, 50, 32], Math.exp(-(((d - 0.5) / 0.2) ** 2)) * 0.62 * (0.35 + n));
      }

      const i = (py * SIZE + px) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
    }
  }
}

// The label side: a plain pale print with a little small type.
function labelCanvas() {
  const c = document.createElement("canvas"), n = LAB.r * 2 + 4;
  c.width = c.height = n;
  const g = c.getContext("2d"), s = LAB.r / R, m = n / 2;
  const disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(m, m, r * s, 0, 7); g.fill(); };
  g.fillStyle = "#9a9d9b"; g.fillRect(0, 0, n, n);
  disc(58, "#b7b4a8");
  g.save(); g.beginPath(); g.arc(m, m, 58 * s, 0, 7); g.clip();
  g.fillStyle = "#5d6b72"; g.fillRect(0, m + 27 * s, n, 14 * s);
  g.restore();
  disc(22, "#a2a5a3"); disc(20, "#7d817d"); disc(17, "#9da19c"); disc(16, "#7d817d");
  g.textAlign = "center"; g.textBaseline = "middle";
  const say = (t, y, size, colour = "#3b4247") => { g.fillStyle = colour; g.font = `bold ${size}px Helvetica, Arial, sans-serif`; g.fillText(t, m, m + y * s); };
  say("HALVERN", -40, 17);
  say("SLOW WEATHER", -29, 11);
  say("VOLUME 2", 23, 9);
  say("12 TRACKS  51:08", 34, 8, "#c3c1b5");
  say("STEREO", 48, 8);
  return c;
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#9da09f"; g.fillRect(0, 0, SIZE, SIZE);
  const label = labelCanvas();
  g.drawImage(label, LAB.x - label.width / 2, LAB.y - label.height / 2);

  const img = g.getImageData(0, 0, SIZE, SIZE);
  paintTop(img);
  // age on the label side: flaked patch, dust and the same grain
  const s = LAB.r / R;
  for (let py = LAB.y - LAB.r - 2; py < LAB.y + LAB.r + 2; py++) for (let px = LAB.x - LAB.r - 2; px < LAB.x + LAB.r + 2; px++) {
    const x = -(px + 0.5 - LAB.x) / s, z = (py + 0.5 - LAB.y) / s;
    if (Math.hypot(x, z) > R + 1) continue;
    const i = (py * SIZE + px) * 4, c = [img.data[i], img.data[i + 1], img.data[i + 2]];
    mix(c, [146, 138, 118], smooth(0.45, 0.85, fbm(x * 0.05 + 60, z * 0.05)) * smooth(15, 55, Math.hypot(x, z)) * 0.6);
    mix(c, [96, 91, 80], flaked(x, z).gone);
    const t = (hash(px, py) - 0.5) * 10 + (fbm(x * 0.09, z * 0.09) - 0.5) * 16;
    img.data[i] = c[0] + t; img.data[i + 1] = c[1] + t; img.data[i + 2] = c[2] + t;
  }
  g.putImageData(img, 0, 0);

  const stroke = (pts, width, colour) => {
    g.strokeStyle = colour; g.lineWidth = width; g.lineCap = "round";
    g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.stroke();
  };
  const top = ([x, z]) => [TOP.x + x * TOP.r / R, TOP.y + z * TOP.r / R];
  const under = ([x, z]) => [LAB.x - x * LAB.r / R, LAB.y + z * LAB.r / R];

  // a wedge of fine curved scratches, all swept about one point off the disc's middle
  const rnd = random(12), [cx, cz] = at(8, -4);
  for (let k = 0; k < 46; k++) {
    const rr = 25 + (k + rnd() * 2.4) * 0.75 + (rnd() - 0.5) * 3, mid = 17 + (rnd() - 0.5) * 17;
    const span = (9 + rnd() * 21) * 34 / rr;
    const light = rnd() < 0.7, strong = 0.25 + rnd() * rnd() * 0.65;
    const ox = cx + (rnd() - 0.5) * 3, oz = cz + (rnd() - 0.5) * 3;
    const n = 14;
    let last = null;
    for (let i = 0; i <= n; i++) {
      const a = rad(mid + (i / n - 0.5) * span);
      const x = ox + Math.cos(a) * rr, z = oz + Math.sin(a) * rr;
      if (last && Math.hypot(x, z) < 57.8 && Math.hypot(x, z) > 23.5) {
        const w = Math.sin((i - 0.5) / n * Math.PI);
        stroke([top(last), top([x, z])], 0.4 + w * 0.55, light ? `rgba(236,240,238,${strong * (0.3 + w * 0.7)})` : `rgba(58,62,64,${strong * (0.3 + w * 0.7)})`);
      }
      last = [x, z];
    }
  }

  // one crack, from the broken edge to the hole, thinning as it goes
  const crack = CRACK.map(([a, r]) => at(a, r));
  for (const [map, k] of [[top, 1], [under, 0.55]]) {
    for (let i = 1; i < crack.length; i++) {
      for (let j = 0; j < 5; j++) {
        const t = (i - 1 + j / 5) / (crack.length - 1);
        const p = m => { const u = m / 5; return map([crack[i - 1][0] + (crack[i][0] - crack[i - 1][0]) * u, crack[i - 1][1] + (crack[i][1] - crack[i - 1][1]) * u]); };
        const a = p(j), b = p(j + 1), w = (1.9 * (1 - t) + 0.45) * k;
        stroke([[a[0] - w * 0.75, a[1] + w * 0.35], [b[0] - w * 0.75, b[1] + w * 0.35]], w * 0.7, `rgba(236,238,230,${0.85 - t * 0.45})`);
        stroke([a, b], w, `rgba(46,44,40,${0.92 - t * 0.35})`);
      }
    }
  }

  // the maker's etched number in the mirror band
  g.save();
  g.translate(TOP.x, TOP.y); g.rotate(rad(62));
  g.fillStyle = "rgba(70,74,76,0.7)"; g.font = "bold 7px Helvetica, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const code = "HV 40718-2  A1";
  [...code].forEach((ch, i) => { g.save(); g.rotate(rad((i - code.length / 2) * 4.3)); g.fillText(ch, 0, -21.7 * TOP.r / R); g.restore(); });
  g.restore();

  // the edge of the disc: two short strips, moulded and snapped
  const strip = (y, base, line) => {
    g.fillStyle = base; g.fillRect(400, y, 112, 16);
    g.fillStyle = line; g.fillRect(400, y + 3, 112, 4);
    const rr = random(y + 3);
    for (let i = 0; i < 420; i++) { g.fillStyle = rr() < 0.5 ? "rgba(255,255,250,0.13)" : "rgba(30,30,25,0.13)"; g.fillRect(400 + rr() * 110, y + rr() * 15, 2, 2); }
  };
  strip(2, "#959a98", "#c6cac6");
  strip(24, "#bfc2b6", "#dcded2");

  // cut the centre hole out of both faces
  g.globalCompositeOperation = "destination-out";
  for (const f of [TOP, LAB]) { g.beginPath(); g.arc(f.x, f.y, HOLE * f.r / R, 0, 7); g.fillStyle = "#000"; g.fill(); }
  return canvas;
}

function geometry() {
  // outline: the round rim from one side of the bite to the other, then the bite
  const pts = [], rim = 25;
  for (let i = 0; i <= rim; i++) pts.push(at(NOTCH_TO + (360 - (NOTCH_TO - NOTCH_FROM)) * i / rim, R));
  for (const [a, r] of BITE) pts.push(at(a, r));
  const n = pts.length;
  const pos = [], nor = [], uv = [];
  const vert = (x, y, z, nx, ny, nz, px, py) => {
    pos.push(x / 1000, y / 1000, z / 1000); nor.push(nx, ny, nz); uv.push(px / SIZE, 1 - py / SIZE);
  };

  const faces = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []);
  for (const f of faces) {
    let [a, b, c] = f.map(i => pts[i]);
    // +Y needs clockwise order in the (x, z) plane
    if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) [b, c] = [c, b];
    for (const [x, z] of [a, b, c]) vert(x, T, z, 0, 1, 0, TOP.x + x * TOP.r / R, TOP.y + z * TOP.r / R);
    for (const [x, z] of [a, c, b]) vert(x, 0, z, 0, -1, 0, LAB.x - x * LAB.r / R, LAB.y + z * LAB.r / R);
  }

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = pts[i], q = pts[j], broken = i >= rim;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const flat = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
    const np = broken ? flat : [p[0] / R, p[1] / R], nq = broken ? flat : [q[0] / R, q[1] / R];
    const y = broken ? 24 : 2;
    const u0 = 402 + (i % 4) * 26, u1 = u0 + 26;
    const A = [p[0], T, p[1], np[0], 0, np[1], u0, y + 2], B = [q[0], T, q[1], nq[0], 0, nq[1], u1, y + 2];
    const C = [q[0], 0, q[1], nq[0], 0, nq[1], u1, y + 14], D = [p[0], 0, p[1], np[0], 0, np[1], u0, y + 14];
    for (const v of [A, B, C, A, C, D]) vert(...v);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.35, alphaTest: 0.5 });
  const disc = new THREE.Mesh(geometry(), material);
  disc.name = "disc";
  const group = new THREE.Group();
  group.name = "compact disc";
  group.add(disc);
  return group;
}
