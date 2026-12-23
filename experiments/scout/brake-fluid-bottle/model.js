// Brake fluid bottle, 12 fl oz, found as junk. 65 mm across, 175 mm tall with its cap.
import * as THREE from "three";

const MM = 0.001;
const R = 32.5, BODY_TOP = 98, NECK_Y = 135, NECK_R = 15, CAP_Y = 149, TOP = 175;
const PROFILE = [[30, 0], [R, 3.5], [R, BODY_TOP], [NECK_R, NECK_Y], [NECK_R, CAP_Y]];
const SIZE = 512, WRAP_H = 360;
const LABEL_LO = 29, LABEL_HI = 89;
const DENT_I = 8;                       // body column at +60 degrees (front right)
const LEAN = 1.8 * Math.PI / 180;
const RUN_A = 0.82;                     // the run, front right (radians from +Z)

/* ---------- noise ---------- */
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.15;
function rng(seed) { return () => hash(seed++, 91, 17); }
const clamp = t => Math.max(0, Math.min(1, t));
const smooth = (a, b, t) => { const k = clamp((t - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

/* ---------- label, drawn flat at 5 px per mm ---------- */
function drawLabel() {
  const K = 5, circ = 2 * Math.PI * R, hmm = LABEL_HI - LABEL_LO;
  const c = document.createElement("canvas");
  c.width = Math.round(circ * K); c.height = hmm * K;
  const g = c.getContext("2d");
  const white = "#d9d5c6", yellow = "#c9a53c", ink = "#22282c", red = "#8c4436";
  g.fillStyle = white; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = yellow; g.fillRect(0, 37 * K, c.width, 23 * K);
  g.fillStyle = ink; g.fillRect(0, 36 * K, c.width, 1.4 * K);
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const cx = c.width / 2;
  const text = (s, x, y, mm, wmm, col, weight = 900) => {
    g.fillStyle = col; g.font = `${weight} ${mm * K}px "Arial Narrow", Arial, Helvetica, sans-serif`;
    g.fillText(s, x, y * K, wmm * K);
  };
  // front
  text("VARNOL", cx, 8.5, 7, 34, red);
  text("BRAKE", cx, 21.5, 14.5, 42, ink);
  text("FLUID", cx, 34, 14.5, 42, ink);
  text("DOT 4", cx, 50.5, 14, 42, ink);
  text("12 FL OZ  355 mL", cx, 57.5, 5, 42, ink, 700);
  // sides and back: warning panel, fine print, barcode
  const lines = (x0, y0, w, n, seed) => {
    const r = rng(seed);
    g.fillStyle = "#565a58";
    for (let i = 0; i < n; i++) {
      let x = x0;
      while (x < x0 + w - 3) { const l = 2 + r() * 5; g.fillRect(x * K, (y0 + i * 3.4) * K, Math.min(l, x0 + w - x) * K, 1.5 * K); x += l + 1.1; }
    }
  };
  const bx = c.width / K;
  text("DANGER", 36 * K, 9, 6.5, 30, red);
  lines(20, 13, 32, 6, 40);
  lines(20, 42, 32, 4, 300);
  lines(bx - 54, 6, 32, 8, 900);
  g.fillStyle = "#e4e0d2"; g.fillRect((bx - 52) * K, 40 * K, 28 * K, 16 * K);
  const r = rng(77); g.fillStyle = ink;
  for (let x = bx - 50; x < bx - 27;) { const w = 0.4 + r() * 0.9; g.fillRect(x * K, 42 * K, w * K, 12 * K); x += w + 0.4 + r() * 0.7; }
  return g.getImageData(0, 0, c.width, c.height);
}

/* ---------- where the fluid ran ---------- */
// one soft streak, a little wider the further down it goes, ending in a drip
function runMask(th, y, r) {
  const wob = (noise(y * 0.045, 2.5, 0) - 0.5) * 4;
  const d = (th - RUN_A) * r - wob;
  const w = 4.2 + 3.8 * smooth(CAP_Y, 45, y) - 4.2 * smooth(34, 24, y);
  const soft = (noise(d * 0.25, y / 7, 5) - 0.5) * 3.2;
  let m = smooth(w + 3.8, w - 3, Math.abs(d) + soft) * smooth(20, 25, y);
  // the bead where it stopped
  const bead = Math.hypot((d + 0.3) / 3.4, (y - 23) / 4.6);
  m = Math.max(m, smooth(1.35, 0.6, bead));
  return { m, d, w, bead };
}

/* ---------- textures ---------- */
function makeTextures() {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = SIZE; return c; };
  const colour = mk(), normal = mk();
  const img = new ImageData(SIZE, SIZE), H = new Float32Array(SIZE * SIZE);
  const put = (x, y, c) => { const i = (y * SIZE + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
  const label = drawLabel();

  const segs = [];
  let len = 0;
  for (let i = 1; i < PROFILE.length; i++) {
    const a = PROFILE[i - 1], b = PROFILE[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, s: len, l }); len += l;
  }
  const at = s => {
    const g = segs.find(q => s <= q.s + q.l) || segs[segs.length - 1], t = (s - g.s) / g.l;
    return [g.a[0] + (g.b[0] - g.a[0]) * t, g.a[1] + (g.b[1] - g.a[1]) * t];
  };
  const surf = (th, y) => {
    let r = R;
    if (y > BODY_TOP) r = y < NECK_Y ? R + (NECK_R - R) * (y - BODY_TOP) / (NECK_Y - BODY_TOP) : NECK_R;
    return [r * Math.sin(th), y, r * Math.cos(th)];
  };

  const circ = 2 * Math.PI * R;
  for (let py = 0; py < WRAP_H; py++) {
    const [r, y] = at((1 - (py + 0.5) / WRAP_H) * len);
    for (let px = 0; px < SIZE; px++) {
      const u = (px + 0.5) / SIZE, th = (u - 0.5) * 2 * Math.PI;
      const p = [r * Math.sin(th), y, r * Math.cos(th)];
      const slow = fbm(p[0] / 24, p[1] / 30, p[2] / 24) - 0.5;
      const grain = (noise(p[0] / 1.1, p[1] / 1.1, p[2] / 1.1) - 0.5) * 0.09 + (noise(p[0] / 2.6 + 9, p[1] / 2.6, p[2] / 2.6) - 0.5) * 0.05;
      const blue = [78, 101, 119];
      mix(blue, [110, 126, 136], clamp(slow * 1.6 + 0.15));
      const c = blue.slice();
      const run = runMask(th, y, r);
      let h = 0;

      // label, with soft painted edges
      const onLabel = y >= LABEL_LO && y <= LABEL_HI && r > R - 0.1;
      if (onLabel) {
        // at the edges of the run the ink is dragged downward
        const edge = smooth(0.02, 0.22, run.m) * smooth(1.0, 0.72, run.m);
        const lx = Math.max(0, Math.min(label.width - 1, Math.floor(u * circ * 5)));
        const read = drop => {
          const ly = Math.max(0, Math.min(label.height - 1, Math.floor((LABEL_HI - y - drop) * 5)));
          const k = (ly * label.width + lx) * 4;
          return [label.data[k], label.data[k + 1], label.data[k + 2]];
        };
        const lc = read(0);
        if (edge > 0.01) {
          const reach = 4 + 14 * noise(run.d * 1.1, y * 0.02, 4);
          for (let n = 1; n <= 8; n++) {
            const up = read(reach * n / 8);
            if (up[0] + up[1] + up[2] < lc[0] + lc[1] + lc[2] - 60) mix(lc, up, edge * (1 - n / 13));
          }
        }
        mix(lc, [176, 163, 132], clamp(0.12 + slow * 0.5));
        mix(c, lc, 1);
        h = 0.25;
        // bleached to pale grey-blue, the print nearly gone
        const gone = smooth(0.35, 1.05, run.m + (fbm(p[0] / 3, p[1] / 6, p[2] / 3) - 0.5) * 0.45);
        mix(c, [146, 163, 172], gone * 0.86);
        // and wrinkled: short soft puckers, no two alike
        const pucker = yy => noise(run.d / 4.6 + noise(run.d / 3, yy / 4, 2) * 1.5, yy / 2.1 + noise(run.d / 5, yy / 7, 1) * 2.5, 9);
        const slope = pucker(y - 0.6) - pucker(y + 0.6);
        const patch = run.m * smooth(0.25, 0.75, noise(run.d / 5, y / 8, 7));
        h += (pucker(y) - 0.5) * patch * 0.75;
        if (slope > 0) mix(c, [204, 212, 212], clamp(slope * 1.7) * patch);
        else mix(c, [92, 100, 104], clamp(-slope * 1.5) * patch);
        if (y > LABEL_HI - 0.9) { mix(c, [240, 236, 220], 0.25 * (1 - gone)); }
        if (y < LABEL_LO + 0.9) { mix(c, [50, 42, 30], 0.35 * (1 - gone)); }
      } else {
        // moulded shadow just outside the label
        if (y < LABEL_LO && y > LABEL_LO - 1.4) mix(c, [150, 180, 200], 0.18);
        if (y > LABEL_HI && y < LABEL_HI + 1.4) mix(c, [24, 40, 56], 0.3);
      }
      // a thin sticky film of dust along the run
      const film = fbm(p[0] / 3.2, p[1] / 8, p[2] / 3.2), grit = noise(p[0] / 0.9, p[1] / 0.9, p[2] / 0.9);
      const held = run.m * (onLabel ? 0.48 : 0.52) * (0.3 + smooth(0.28, 0.72, film) * 1.15) * (0.82 + grit * 0.36);
      mix(c, [154, 126, 88], clamp(held));
      // thicker and darker only under the cap and in the drip
      const ends = Math.max(smooth(132, 148, y), smooth(1.6, 0.2, run.bead + (film - 0.5) * 0.5), 0.75 * smooth(52, 24, y));
      mix(c, [92, 68, 44], clamp(run.m * ends * (0.55 + film * 0.5)));
      // dust settled on the shoulder, thickest in the neck's corner
      if (y > BODY_TOP - 3 && y < NECK_Y + 3) {
        const up = (y - BODY_TOP) / (NECK_Y - BODY_TOP);
        const cloud = fbm(p[0] / 14 + 3, p[1] / 14, p[2] / 14);
        const fine = fbm(p[0] / 2.6, p[1] / 2.6, p[2] / 2.6);
        let dust = smooth(-0.12, 0.45, up + (cloud - 0.5) * 0.7 + (fine - 0.5) * 0.5) * (0.6 + (cloud - 0.5) * 0.55 + 0.25 * smooth(0.6, 1, up));
        if (y > NECK_Y) dust *= smooth(NECK_Y + 4, NECK_Y, y);
        dust *= 1 - run.m * 0.6;
        const speck = noise(p[0] / 0.9, p[1] / 0.9, p[2] / 0.9);
        mix(c, [164, 149, 118], clamp(dust * (0.7 + speck * 0.6)));
      }
      // grime thrown up round the foot, soft and uneven
      if (y < 30) {
        const cloud = fbm(p[0] / 8 + 11, p[1] / 6, p[2] / 8), fine = fbm(p[0] / 2.2, p[1] / 2.2, p[2] / 2.2);
        const top = 9 + (cloud - 0.5) * 26 + (fine - 0.5) * 8;
        const soil = smooth(top + 7, top - 6, y) * (0.6 + 0.3 * smooth(9, 0, y) + (fine - 0.5) * 0.5);
        mix(c, [106, 86, 60], clamp(soil));
        mix(c, [78, 62, 44], smooth(6, 0, y) * clamp(0.2 + (cloud - 0.5) * 0.8));
      }
      // plastic gone pale where the dent folded it
      if (y < 36) {
        const a = Math.atan2(p[0], p[2]) - (-Math.PI + DENT_I * Math.PI / 6);
        const k = Math.hypot(a * R / 13, (y - 27 - a * a * 14) / 1.8) + (noise(p[0] / 2, p[1] / 2, p[2] / 2) - 0.5) * 0.9;
        mix(c, [184, 198, 204], smooth(1.1, 0.2, k) * 0.45);
      }
      // shade tucked under the cap and in the folds
      if (y > CAP_Y - 3) mix(c, [20, 26, 30], smooth(CAP_Y - 3, CAP_Y, y) * 0.35);
      if (Math.abs(y - BODY_TOP) < 1) mix(c, [190, 205, 208], 0.2);
      if (y < 3.5) mix(c, [40, 36, 30], 0.12);

      const g = 1 + grain;
      put(px, py, [c[0] * g, c[1] * g, c[2] * g]);
      H[py * SIZE + px] = h + grain * 0.25;
    }
  }

  // flat patches: cap wall, then bottom, cap top, mouth, cap underside, tamper ring
  const yellow = (x, y, s) => {
    const c = [170, 142, 68];
    mix(c, [176, 160, 112], clamp((fbm(x / 60, y / 40, s) - 0.45) * 2));
    mix(c, [138, 112, 60], clamp((fbm(x / 34 + 5, y / 34, s) - 0.5) * 1.6));
    return c;
  };
  const grainAt = (x, y) => 1 + (noise(x / 3, y / 3, 8) - 0.5) * 0.1 + (noise(x / 9, y / 9, 3) - 0.5) * 0.05;
  const paint = (x0, y0, w, h, fn) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const [c, hh] = fn(x, y), g = grainAt(x + x0, y + y0);
      put(x0 + x, y0 + y, [c[0] * g, c[1] * g, c[2] * g]);
      H[(y0 + y) * SIZE + x0 + x] = hh;
    }
  };
  // cap wall: 80 px = 26 mm, 30 ribs round
  paint(0, 360, SIZE, 80, (x, y) => {
    const c = yellow(x, y, 1);
    let h = 0;
    if (y > 13 && y < 74) {
      const t = (x / SIZE * 30) % 1, ridge = smooth(0.08, 0.3, t) * smooth(0.72, 0.5, t);
      const ends = smooth(13, 17, y) * smooth(74, 71, y);
      h = ridge * 0.7 * ends;
      if (t < 0.3) mix(c, [236, 214, 140], ridge * (1 - ridge) * 1.6 * ends);
      mix(c, [78, 60, 30], (1 - ridge) * 0.46 * ends);
    }
    if (y < 4) mix(c, [236, 218, 150], 0.4);
    if (y >= 74 && y < 77) mix(c, [70, 54, 26], 0.5);
    if (y >= 77) mix(c, [230, 206, 130], 0.25);
    return [c, h];
  });
  const disc = (x0, y0, n, fn) => paint(x0, y0, n, n, (x, y) => fn(Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2), x, y));
  disc(0, 440, 72, (d, x, y) => {                         // base
    const c = [74, 93, 110];
    mix(c, [118, 112, 96], smooth(0.62, 1, d) * fbm(x / 9, y / 9, 2) * 0.9);
    if (d > 0.68 && d < 0.76) mix(c, [24, 38, 52], 0.4);
    if (d > 0.76 && d < 0.83) mix(c, [150, 176, 192], 0.3);
    return [c, d > 0.68 && d < 0.83 ? 0.5 : 0];
  });
  disc(74, 440, 72, (d, x, y) => {                        // cap top
    const c = yellow(x, y, 4);
    if (d > 0.86) mix(c, [240, 222, 155], 0.3);
    if (d > 0.66 && d < 0.74) mix(c, [90, 70, 32], 0.45);
    if (d > 0.59 && d < 0.66) mix(c, [238, 220, 150], 0.35);
    return [c, d < 0.66 ? 0.5 : 0];
  });
  disc(148, 440, 72, (d) => {                             // open mouth, under the cap
    const c = d < 0.74 ? [20, 22, 22] : [110, 130, 144];
    return [c, 0];
  });
  paint(222, 440, 72, 72, (x, y) => { const c = yellow(x, y, 6); mix(c, [80, 62, 30], 0.3); return [c, 0]; });
  paint(0 + 296, 440, 216, 32, (x, y) => {                // tamper ring
    const c = yellow(x, y * 2, 9);
    if (y < 7) mix(c, [240, 224, 158], 0.35);
    if (y > 24) mix(c, [84, 66, 30], 0.4);
    return [c, 0];
  });

  colour.getContext("2d").putImageData(img, 0, 0);

  // normal map from the height field (heights and pixel sizes in mm)
  const nimg = new ImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const h = (a, b) => H[Math.max(0, Math.min(SIZE - 1, b)) * SIZE + ((a + SIZE) % SIZE)];
    const step = y >= 360 && y < 440 ? 0.23 : 0.4;
    let nx = -(h(x + 1, y) - h(x - 1, y)) / (2 * step), ny = (h(x, y + 1) - h(x, y - 1)) / (2 * step);
    if (y === WRAP_H - 1 || y === WRAP_H) ny = 0;
    const l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    nimg.data[i] = (nx / l * 0.5 + 0.5) * 255; nimg.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
    nimg.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; nimg.data[i + 3] = 255;
  }
  normal.getContext("2d").putImageData(nimg, 0, 0);

  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.wrapS = THREE.RepeatWrapping;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8; normalMap.wrapS = THREE.RepeatWrapping;
  return { map, normalMap, len, segs };
}

/* ---------- geometry ---------- */
const tilt = new THREE.Quaternion().setFromAxisAngle(
  new THREE.Vector3(Math.cos(1.3), 0, -Math.sin(1.3)), LEAN);   // leans toward the dent's side

function builder() {
  const pos = [], nor = [], uv = [];
  return {
    // corners: {p: Vector3 (mm), n: Vector3, t: [px, py]}
    tri(a, b, c) {
      for (const k of [a, b, c]) {
        const p = k.p.clone(), n = k.n.clone();
        if (p.y > 0.001) { p.applyQuaternion(tilt); n.applyQuaternion(tilt); }
        pos.push(p.x * MM, p.y * MM, p.z * MM); n.normalize(); nor.push(n.x, n.y, n.z);
        uv.push(k.t[0] / SIZE, 1 - k.t[1] / SIZE);
      }
    },
    mesh(name, material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(g, material);
      m.name = name; m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const angle = (i, n) => -Math.PI + i * 2 * Math.PI / n;
const ringPoint = (r, y, th) => V(r * Math.sin(th), y, r * Math.cos(th));

export default function make() {
  const { map, normalMap, len, segs } = makeTextures();
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.56, metalness: 0 });

  // corner on the wrap: profile segment k, end e (0 low, 1 high), column i of n
  const wrap = (k, e, i, n) => {
    const s = segs[k], [r, y] = e ? s.b : s.a, th = angle(i, n);
    const dr = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
    return {
      p: ringPoint(r, y, th),
      n: V(dy * Math.sin(th), -dr, dy * Math.cos(th)).normalize(),
      t: [i / n * SIZE, (1 - (s.s + e * s.l) / len) * WRAP_H],
    };
  };
  const quad = (b, a0, a1, b1, b0) => { b.tri(a0, a1, b1); b.tri(a0, b1, b0); };

  const body = builder();
  const N = 12, M = 8;

  // the dent: pull the foot corners in, add one corner low on the side
  const dth = angle(DENT_I, N);
  const dented = (c, i, inward, up) => {
    if (i % N === DENT_I) { c.p.x -= Math.sin(dth) * inward; c.p.z -= Math.cos(dth) * inward; c.p.y += up; }
    return c;
  };
  const low = i => dented(wrap(0, 0, i, N), i, 4.5, 0);
  const foot = i => dented(wrap(1, 0, i, N), i, 6, 4);
  const footC = i => dented(wrap(0, 1, i, N), i, 6, 4);
  const dentY = 27;
  const dentPoint = () => {
    const s = segs[1];
    const c = wrap(1, 0, DENT_I, N);
    c.p = ringPoint(R - 8, dentY, dth);
    c.t = [DENT_I / N * SIZE, (1 - (s.s + dentY - s.a[1]) / len) * WRAP_H];
    return c;
  };
  const faceN = (a, b, c) => new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p)).normalize();
  // corners the dent has moved take a normal from the faces around them
  const top = i => wrap(1, 1, i, N);
  const D = DENT_I;
  const dentTris = [
    [foot(D - 1), dentPoint(), top(D - 1)], [foot(D - 1), foot(D), dentPoint()], [dentPoint(), top(D), top(D - 1)],
    [foot(D), foot(D + 1), dentPoint()], [dentPoint(), foot(D + 1), top(D + 1)], [dentPoint(), top(D + 1), top(D)],
  ];
  const dentNormal = dentTris.filter(t => t.some(c => c.p.y === dentY))
    .reduce((s, [a, b, c]) => s.add(faceN(a, b, c)), V(0, 0, 0)).normalize();
  const footNormal = dentTris.filter(t => t.some(c => Math.abs(c.p.y - 7.5) < 0.01 && Math.abs(Math.atan2(c.p.x, c.p.z) - dth) < 0.01))
    .reduce((s, [a, b, c]) => s.add(faceN(a, b, c)), V(0, 0, 0)).normalize();
  for (const t of dentTris) {
    for (const c of t) {
      if (c.p.y === dentY) c.n = dentNormal.clone();
      else if (Math.abs(c.p.y - 7.5) < 0.01) c.n = footNormal.clone();
    }
    body.tri(...t);
  }

  for (let i = 0; i < N; i++) {
    const fc = k => { const c = footC(k); if (k === D) c.n = footNormal.clone().add(V(0, -0.5, 0)); return c; };
    quad(body, low(i), low(i + 1), fc(i + 1), fc(i));                       // foot chamfer
    if (i !== D && i !== D - 1) quad(body, foot(i), foot(i + 1), top(i + 1), top(i));  // wall
  }
  // shoulder: 12 corners below, 8 above
  for (let i = 0, j = 0; i < N || j < M;) {
    const ni = i < N ? (i + 1) / N : 2, nj = j < M ? (j + 1) / M : 2;
    if (ni <= nj) { body.tri(wrap(2, 0, i, N), wrap(2, 0, i + 1, N), wrap(2, 1, j, M)); i++; }
    else { body.tri(wrap(2, 0, i, N), wrap(2, 1, j + 1, M), wrap(2, 1, j, M)); j++; }
  }
  for (let i = 0; i < M; i++) quad(body, wrap(3, 0, i, M), wrap(3, 0, i + 1, M), wrap(3, 1, i + 1, M), wrap(3, 1, i, M));

  const flat = (b, points, ny, x0, y0, size, rad) => {   // a polygon with no centre point
    const c = points.map(p => ({ p, n: V(0, ny, 0), t: [x0 + size / 2 + p.x / rad * size * 0.49, y0 + size / 2 + p.z / rad * size * 0.49 * ny] }));
    for (let i = 1; i < c.length - 1; i++) ny > 0 ? b.tri(c[0], c[i], c[i + 1]) : b.tri(c[0], c[i + 1], c[i]);
  };
  const base = [];
  for (let k = 0; k < N; k++) base.push(low(D + k).p);
  flat(body, base, -1, 0, 440, 72, 30);
  flat(body, Array.from({ length: M }, (_, i) => ringPoint(NECK_R, CAP_Y, angle(i, M))), 1, 148, 440, 72, NECK_R);

  // cap
  const cap = builder();
  const C = 10, CR0 = 18.8, CR1 = 18;
  const side = (i, e) => {
    const th = angle(i, C);
    return { p: ringPoint(e ? CR1 : CR0, e ? TOP : CAP_Y, th), n: V(Math.sin(th), 0.03, Math.cos(th)), t: [i / C * SIZE, e ? 360.5 : 439.5] };
  };
  for (let i = 0; i < C; i++) quad(cap, side(i, 0), side(i + 1, 0), side(i + 1, 1), side(i, 1));
  flat(cap, Array.from({ length: C }, (_, i) => ringPoint(CR1, TOP, angle(i, C))), 1, 74, 440, 72, CR1);
  flat(cap, Array.from({ length: C }, (_, i) => ringPoint(CR0, CAP_Y, angle(i, C))), -1, 222, 440, 72, CR0);

  // tamper ring: broken loose, dropped askew on to the shoulder
  const ring = builder();
  const slip = V(Math.sin(0.45), 0, Math.cos(0.45));     // its low side
  const RR = 18.8, mid = 133.5, fall = 7.5;
  const band = (i, e) => {
    const th = angle(i, C), out = V(Math.sin(th), 0, Math.cos(th)), along = out.dot(slip);
    const p = out.clone().multiplyScalar(RR - Math.abs(along) * 0.7).addScaledVector(slip, 1.6);
    p.y = mid - fall * along + e * 4.2;
    const n = out.clone().addScaledVector(V(0, 1, 0), fall / RR * along);
    return { p, n, t: [296 + i / C * 216, e ? 440.5 : 471.5] };
  };
  for (let i = 0; i < C; i++) quad(ring, band(i, 0), band(i + 1, 0), band(i + 1, 1), band(i, 1));

  const group = new THREE.Group();
  group.name = "brake fluid bottle";
  const ringMaterial = material.clone();
  ringMaterial.side = THREE.DoubleSide;
  group.add(body.mesh("bottle", material), cap.mesh("cap", material), ring.mesh("tamper ring", ringMaterial));
  return group;
}
