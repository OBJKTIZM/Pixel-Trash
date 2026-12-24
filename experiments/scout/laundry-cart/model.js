import * as THREE from "three";

// Wire laundry cart on castors, junked. Metres, Y up, front +Z.
const S = 1024;
const Y0 = 0.155, Y1 = 0.6;                       // basket floor and rim
const TOP = { x: 0.3, z: 0.205, c: 0.05 };        // rim centre line
const BOT = { x: 0.278, z: 0.186, c: 0.046 };     // bottom rail centre line

// atlas strips for the rods: [y, height], all from x = 512
const STRIP = { rim: [800, 32], base: [832, 32], up: [864, 32], post: [896, 32], fork: [928, 32] };

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const R = (a, b) => a + (b - a) * rnd();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// the eight corners of a chamfered rectangle: 0..1 is front-left chamfer, 1..2 front, and so on
const ring = (s, y) => [
  V(-s.x, y, s.z - s.c), V(-s.x + s.c, y, s.z), V(s.x - s.c, y, s.z), V(s.x, y, s.z - s.c),
  V(s.x, y, -s.z + s.c), V(s.x - s.c, y, -s.z), V(-s.x + s.c, y, -s.z), V(-s.x, y, -s.z + s.c),
];
const faceLen = ring(TOP, 0).map((p, i, a) => p.distanceTo(a[(i + 1) % 8]));

// ---------- texture ----------
function dab(g, x, y, r, rgb, a) {
  g.fillStyle = `rgba(${rgb},${a})`;
  g.beginPath();
  g.ellipse(x, y, r * R(0.6, 1.4), r * R(0.6, 1.4), R(0, 3), 0, 7);
  g.fill();
}
const RUST = ["108,72,48", "94,62,44", "124,84,54", "82,58,44"];
const rust = () => RUST[(rnd() * RUST.length) | 0];

// ragged soft patch made of small dabs
function patch(g, x, y, rx, ry, n, a = 0.32, size = 3.5) {
  for (let i = 0; i < n; i++) {
    const t = R(0, 6.283), d = Math.pow(rnd(), 0.7);
    dab(g, x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, R(1, size), rust(), a * R(0.5, 1.4));
  }
  for (let i = 0; i < n * 0.08; i++) dab(g, x + R(-rx, rx) * 0.6, y + R(-ry, ry) * 0.6, R(0.6, 1.3), "62,44,34", 0.45);
}
function unevenness(g, x, y, w, h, n) {
  for (let i = 0; i < n; i++) {
    const cx = x + R(0, w), cy = y + R(0, h), r = R(14, 50);
    const c = rnd() < 0.5 ? "60,62,60" : "196,198,196";
    const grad = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, `rgba(${c},0.16)`);
    grad.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grad;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
}
function wire(g, x0, y0, x1, y1, w) {
  const line = (dx, dy, lw, col) => {
    g.strokeStyle = col; g.lineWidth = lw;
    g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.lineTo(x1 + dx, y1 + dy); g.stroke();
  };
  const v = Math.abs(x1 - x0) < Math.abs(y1 - y0);
  line(0, 0, w, "rgb(136,139,138)");
  line(v ? -w * 0.22 : 0, v ? 0 : -w * 0.22, w * 0.3, "rgb(174,177,175)");
  line(v ? w * 0.3 : 0, v ? 0 : w * 0.3, w * 0.28, "rgb(94,96,95)");
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");

  // two wall strips of cut-out wire grid
  for (let k = 0; k < 2; k++) {
    const top = k * 400, H = 400;
    const lens = faceLen.slice(k * 4, k * 4 + 4);
    const L = lens.reduce((a, b) => a + b);
    g.save();
    g.beginPath(); g.rect(0, top, S, H); g.clip();
    let acc = 0;
    const xs = [];
    lens.forEach((l) => {
      const n = Math.max(1, Math.round(l / 0.05));
      for (let i = 0; i < n; i++) xs.push(((acc + (l * (i + 0.5)) / n) / L) * S);
      acc += l;
    });
    const ys = [0.2, 0.4, 0.6, 0.8].map((f) => top + f * H);
    xs.forEach((x) => wire(g, x, top, x, top + H, 8));
    ys.forEach((y) => wire(g, 0, y, S, y, 9));
    wire(g, 0, top + 4, S, top + 4, 9);
    wire(g, 0, top + H - 5, S, top + H - 5, 12);

    g.globalCompositeOperation = "source-atop";
    unevenness(g, 0, top, S, H, 110);
    // lower rail: one continuous ragged band, creeping up the uprights
    for (let x = 0; x < S; x += 5) {
      const h = 16 + 14 * Math.sin(x * 0.013 + k * 2) + 9 * Math.sin(x * 0.047) + R(0, 10);
      patch(g, x, top + H - 4, 9, Math.max(9, h), 16, 0.45);
    }
    xs.forEach((x) => {
      patch(g, x, top + H - R(20, 36), 6, R(14, 46), 26, 0.36);   // weld at the bottom rail
      patch(g, x, top + 8, R(6, 10), R(8, 20), 16, 0.38);          // weld at the rim
      ys.forEach((y) => rnd() < 0.55 && patch(g, x, y + 2, R(6, 9), R(5, 10), 11, 0.34, 2.6));
    });
    g.globalCompositeOperation = "source-over";
    g.restore();
  }

  // floor of the basket
  g.save();
  g.beginPath(); g.rect(0, 800, 512, 224); g.clip();
  const fx = [], fy = [];
  for (let i = 0; i <= 10; i++) fx.push(3 + i * 50.6);
  for (let i = 0; i <= 5; i++) fy.push(803 + i * 43.6);
  fx.forEach((x) => wire(g, x, 800, x, 1024, 7));
  fy.forEach((y) => wire(g, 0, y, 512, y, 7));
  g.globalCompositeOperation = "source-atop";
  unevenness(g, 0, 800, 512, 224, 30);
  fx.forEach((x) => fy.forEach((y) => rnd() < 0.5 && patch(g, x, y, 9, 9, 16, 0.35, 2.6)));
  patch(g, 40, 990, 90, 50, 150, 0.35);
  g.globalCompositeOperation = "source-over";
  g.restore();

  // rod strips
  for (const [y, h] of Object.values(STRIP)) {
    g.save();
    g.beginPath(); g.rect(512, y, 512, h); g.clip();
    g.fillStyle = "rgb(138,141,140)";
    g.fillRect(512, y, 512, h);
    unevenness(g, 512, y, 512, h, 18);
    g.restore();
  }
  const joint = (name, u, ru, a = 0.4) => {
    const [y, h] = STRIP[name];
    g.save();
    g.beginPath(); g.rect(512, y, 512, h); g.clip();
    for (let i = 0; i < ru * 3; i++) dab(g, 512 + u * 512 + R(-0.55, 0.55) * ru, y + R(0, h), R(2, 4.5), rust(), a * 0.7);
    patch(g, 512 + u * 512, y + h / 2, ru, h * 0.7, Math.round(ru * 7), a * 0.8, 3);
    g.restore();
  };
  // rim: every corner, upright and fold
  const per = faceLen.reduce((a, b) => a + b);
  let acc = 0;
  faceLen.forEach((l, i) => {
    joint("rim", acc / per, R(9, 15));
    if (i % 2 === 0) joint("rim", (acc + l / 2) / per, R(12, 20), 0.45);
    acc += l;
  });
  joint("rim", 1, 12);
  [0.17, 0.22, 0.27, 0.66].forEach((u) => joint("rim", u, R(7, 11)));
  // bottom rail: rusted all along
  for (let u = 0; u <= 1; u += 0.018) joint("base", u, R(9, 16), R(0.3, 0.6));
  joint("up", 0.04, 90, 0.5); joint("up", 0.2, 36, 0.3); joint("up", 0.97, 44, 0.5);
  // post and bar: feet, rim crossing, bends
  joint("post", 0.01, 46, 0.7);
  joint("post", 0.99, 42, 0.7);
  const pl = postPath();
  let total = 0;
  const at = [0];
  for (let i = 1; i < pl.length; i++) at.push((total += pl[i].distanceTo(pl[i - 1])));
  [1, 2, 3, 4, 5, 6, 7].forEach((i) => joint("post", at[i] / total, i === 1 || i === 7 ? 26 : i === 2 ? 22 : 12, i < 3 || i === 7 ? 0.65 : 0.45));
  joint("fork", 0.1, 60, 0.35); joint("fork", 0.55, 40, 0.3); joint("fork", 0.95, 60, 0.4);

  // wheel face: 64 px disc, tyre ring and hub
  const disc = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(544, 992, r, 0, 7); g.fill(); };
  g.fillStyle = "rgb(62,60,58)"; g.fillRect(512, 960, 64, 64);
  disc(27, "rgb(74,72,69)"); disc(18, "rgb(48,46,45)"); disc(16, "rgb(130,132,130)");
  disc(7, "rgb(84,70,58)"); disc(3, "rgb(160,160,156)");
  patch(g, 544, 992, 14, 14, 30, 0.25, 2.5);
  // tyre tread strip
  g.fillStyle = "rgb(66,64,61)"; g.fillRect(576, 960, 224, 64);
  g.save(); g.beginPath(); g.rect(576, 960, 224, 64); g.clip();
  unevenness(g, 576, 960, 224, 64, 14);
  for (let i = 0; i < 260; i++) dab(g, R(576, 800), rnd() < 0.5 ? R(960, 978) : R(1006, 1024), R(1, 4), "122,108,90", 0.2);
  g.restore();

  // lint: matted grey felt with darker fibres; a ragged wad beside it
  g.save(); g.beginPath(); g.rect(800, 960, 224, 64); g.clip();
  const LINT = ["136,131,135", "152,145,142", "102,98,106", "128,116,108", "166,160,154"];
  const tuft = (x, y, rx, ry, n) => {
    for (let i = 0; i < n; i++) {
      const t = R(0, 6.283), d = Math.sqrt(rnd());
      dab(g, x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, R(2, 5), LINT[(rnd() * LINT.length) | 0], 0.75);
    }
  };
  const fibres = (x, y, rx, ry, n, reach) => {
    for (let i = 0; i < n; i++) {
      const t = R(0, 6.283), e = R(1, reach);
      g.strokeStyle = `rgb(${LINT[(rnd() * 4) | 0]})`; g.lineWidth = R(1.4, 2.6);
      g.beginPath();
      g.moveTo(x + Math.cos(t) * rx * 0.7, y + Math.sin(t) * ry * 0.7);
      g.quadraticCurveTo(x + Math.cos(t + 0.35) * rx, y + Math.sin(t + 0.35) * ry, x + Math.cos(t) * rx * e, y + Math.sin(t) * ry * e);
      g.stroke();
    }
  };
  g.fillStyle = "rgb(132,126,128)"; g.fillRect(800, 960, 112, 64);
  tuft(856, 992, 58, 34, 260);
  fibres(856, 992, 44, 24, 40, 1.1);
  tuft(952, 1000, 26, 17, 110); tuft(981, 990, 22, 19, 90); tuft(996, 1006, 16, 11, 50); tuft(967, 979, 13, 10, 30);
  fibres(966, 995, 34, 19, 80, 1.4);
  g.restore();

  // fine grain everywhere
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let y = 0; y < S; y += 2)
    for (let x = 0; x < S; x += 2) {
      const n = R(-9, 9);
      for (const o of [0, 4, S * 4, S * 4 + 4]) {
        const i = (y * S + x) * 4 + o;
        d[i] += n; d[i + 1] += n; d[i + 2] += n;
      }
    }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [], idx = [];
  const vert = (p, n, px, py) => {
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(px / S, 1 - py / S);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => idx.push(a, b, c);
  const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
  // flat polygon (fan), corners given counter-clockwise seen from the front
  const flat = (pts, uvs) => {
    const n = V(0, 0, 0).subVectors(pts[1], pts[0]).cross(V(0, 0, 0).subVectors(pts[2], pts[0])).normalize();
    const ids = pts.map((p, i) => vert(p, n, uvs[i][0], uvs[i][1]));
    for (let i = 1; i < ids.length - 1; i++) tri(ids[0], ids[i], ids[i + 1]);
  };
  // rod along a path, mitred at the corners
  function rod(path, r, sides, strip, { closed = false, caps = false } = {}) {
    const n = path.length, [sy, sh] = STRIP[strip];
    const pts = closed ? [...path, path[0]] : path;
    const lens = [0];
    for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const total = lens[lens.length - 1];
    const dir = (a, b) => V(0, 0, 0).subVectors(b, a).normalize();
    let prevN = null;
    const rings = [];
    const tangents = [];
    for (let i = 0; i < n; i++) {
      const a = closed || i > 0 ? dir(path[(i - 1 + n) % n], path[i]) : null;
      const b = closed || i < n - 1 ? dir(path[i], path[(i + 1) % n]) : null;
      const t = a && b ? a.clone().add(b).normalize() : (a || b).clone();
      let u = prevN ? prevN.clone() : Math.abs(t.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
      u.addScaledVector(t, -u.dot(t)).normalize();
      prevN = u;
      const w = t.clone().cross(u);
      const stretch = a && b ? Math.min(1.5, 1 / Math.max(0.3, t.dot(a))) : 1;
      const bend = a && b ? b.clone().sub(a).normalize() : null;
      const ringv = [];
      for (let k = 0; k < sides; k++) {
        const ang = (k / sides) * Math.PI * 2;
        const rad = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(w, Math.sin(ang));
        const off = rad.clone().multiplyScalar(r);
        if (bend && bend.lengthSq() > 0.5) off.addScaledVector(bend, off.dot(bend) * (stretch - 1));
        ringv.push({ p: path[i].clone().add(off), n: rad });
      }
      rings.push(ringv);
      tangents.push(t);
    }
    const count = closed ? n + 1 : n;
    const ids = [];
    for (let i = 0; i < count; i++) {
      const rg = rings[i % n];
      const px = 512 + 2 + (lens[i] / total) * 508;
      const row = [];
      for (let k = 0; k <= sides; k++)
        row.push(vert(rg[k % sides].p, rg[k % sides].n, px, sy + 1 + (k / sides) * (sh - 2)));
      ids.push(row);
    }
    for (let i = 0; i < count - 1; i++)
      for (let k = 0; k < sides; k++) quad(ids[i][k], ids[i][k + 1], ids[i + 1][k + 1], ids[i + 1][k]);
    if (caps)
      for (const [i, s] of [[0, -1], [n - 1, 1]]) {
        const px = i ? 1018 : 518;
        const list = rings[i].map((v) => vert(v.p, tangents[i].clone().multiplyScalar(s), px, sy + sh / 2));
        for (let k = 1; k < sides - 1; k++) s > 0 ? tri(list[0], list[k], list[k + 1]) : tri(list[0], list[k + 1], list[k]);
      }
  }
  // grid of points [row][col] with smooth normals
  function sheet(rows, uvs) {
    const nr = rows.length, nc = rows[0].length;
    const acc = rows.map((r) => r.map(() => V(0, 0, 0)));
    for (let j = 0; j < nr - 1; j++)
      for (let i = 0; i < nc - 1; i++) {
        const c = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]];
        const n = V(0, 0, 0).subVectors(rows[j + 1][i + 1], rows[j][i]).cross(V(0, 0, 0).subVectors(rows[j + 1][i], rows[j][i + 1])).normalize();
        c.forEach(([a, b]) => acc[a][b].add(n));
      }
    const ids = rows.map((r, j) => r.map((p, i) => vert(p, acc[j][i].normalize(), uvs[j][i][0], uvs[j][i][1])));
    for (let j = 0; j < nr - 1; j++)
      for (let i = 0; i < nc - 1; i++) quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  }
  const build = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    return geo;
  };
  return { flat, rod, sheet, build };
}

// the dent: front side pushed in, right of the middle
const DENT_X = [-0.075, 0.07, 0.17];
const rimDent = [V(DENT_X[0], Y1, TOP.z), V(DENT_X[1], Y1 - 0.035, TOP.z - 0.075), V(DENT_X[2], Y1 - 0.002, TOP.z - 0.004)];
const MID = 0.41;
const midZ = THREE.MathUtils.lerp(BOT.z, TOP.z, (MID - Y0) / (Y1 - Y0));
const midDent = [V(DENT_X[0], MID, midZ - 0.022), V(DENT_X[1], MID - 0.008, midZ - 0.092), V(DENT_X[2], MID, midZ - 0.014)];

// hanging bar on its two posts; the left post is bent back and in
function postPath() {
  return [
    V(-BOT.x - 0.006, Y0 - 0.008, 0), V(-TOP.x - 0.002, Y1, 0),
    V(-0.31, 0.655, 0), V(-0.212, 0.716, 0.028), V(-0.17, 0.737, 0.03),
    V(0.264, 0.838, 0), V(0.302, 0.8, 0),
    V(TOP.x + 0.002, Y1, 0), V(BOT.x + 0.006, Y0 - 0.008, 0),
  ];
}

export default function make() {
  seed = 7;
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.52, metalness: 0.35, alphaTest: 0.4, side: THREE.DoubleSide,
  });
  const B = builder();
  const bot = ring(BOT, Y0), top = ring(TOP, Y1);

  // rails
  B.rod([top[0], top[1], ...rimDent, ...top.slice(2)], 0.0105, 4, "rim", { closed: true });
  B.rod(bot, 0.0095, 3, "base", { closed: true });
  // corner uprights, one in each chamfer
  for (const i of [0, 2, 4, 6])
    B.rod([bot[i].clone().lerp(bot[i + 1], 0.5), top[i].clone().lerp(top[(i + 1) % 8], 0.5)], 0.0075, 3, "up");
  // middle uprights, front one follows the dent
  B.rod([V(DENT_X[1], Y0, BOT.z), midDent[1], rimDent[1]], 0.0065, 3, "up");
  B.rod([V(-0.02, Y0, -BOT.z), V(-0.02, Y1, -TOP.z)], 0.0065, 3, "up");
  // posts and bar
  B.rod(postPath(), 0.0122, 6, "post", { caps: true });

  // walls
  const per = [faceLen.slice(0, 4), faceLen.slice(4)].map((a) => a.reduce((x, y) => x + y));
  for (let f = 0; f < 8; f++) {
    const k = f < 4 ? 0 : 1;
    const before = faceLen.slice(k * 4, f).reduce((a, b) => a + b, 0);
    const px = (t) => ((before + t * faceLen[f]) / per[k]) * S;
    const vt = k * 400 + 1, vb = k * 400 + 399;
    const a = f, b = (f + 1) % 8;
    if (f === 1) {
      const x0 = top[1].x, x1 = top[2].x;
      const tu = (x) => px((x - x0) / (x1 - x0));
      const rows = [
        [bot[1], ...DENT_X.map((x) => V(x, Y0, BOT.z)), bot[2]],
        [bot[1].clone().lerp(top[1], (MID - Y0) / (Y1 - Y0)), ...midDent, bot[2].clone().lerp(top[2], (MID - Y0) / (Y1 - Y0))],
        [top[1], ...rimDent, top[2]],
      ];
      const xs = [x0, ...DENT_X, x1];
      const vm = vb + ((vt - vb) * (MID - Y0)) / (Y1 - Y0);
      B.sheet(rows, [vb, vm, vt].map((v) => xs.map((x) => [tu(x), v])));
    } else {
      B.sheet([[bot[a], bot[b]], [top[a], top[b]]], [[[px(0), vb], [px(1), vb]], [[px(0), vt], [px(1), vt]]]);
    }
  }
  // floor
  const floor = ring(BOT, Y0);
  B.flat(floor, floor.map((p) => [6 + ((p.x + BOT.x) / (2 * BOT.x)) * 500, 804 + ((p.z + BOT.z) / (2 * BOT.z)) * 216]));

  // lint packed into the front right bottom corner
  const y = Y0 + 0.003;
  const a = V(0.09, y, BOT.z - 0.006), b = V(BOT.x - BOT.c, y, BOT.z - 0.004);
  const c = V(BOT.x - 0.004, y, BOT.z - BOT.c), d = V(BOT.x - 0.012, y, 0.045), e = V(0.162, y, 0.09);
  const p = V(0.218, Y0 + 0.064, 0.137);
  const lu = (...l) => l.map(([x, z]) => [800 + x, 960 + z]);
  B.flat([a, b, p], lu([8, 56], [70, 60], [50, 8]));
  B.flat([b, c, p], lu([30, 58], [80, 56], [60, 10]));
  B.flat([c, d, p], lu([20, 60], [104, 56], [44, 12]));
  B.flat([d, e, p], lu([10, 50], [70, 62], [50, 6]));
  B.flat([e, a, p], lu([40, 62], [104, 50], [56, 8]));
  // loose wads of it caught on the wires, front and end
  const lean = (v, a0, a1) => THREE.MathUtils.lerp(a0, a1, (v - Y0) / (Y1 - Y0)) + 0.007;
  const uvw = [[916, 1023], [1023, 1023], [1023, 963], [916, 963]];
  const f = (x, yy) => V(x, yy, lean(yy, BOT.z, TOP.z));
  B.flat([f(0.11, 0.148), f(0.258, 0.144), f(0.264, 0.268), f(0.118, 0.234)], uvw);
  const s = (z, yy) => V(lean(yy, BOT.x, TOP.x), yy, z);
  B.flat([s(0.158, 0.146), s(0.046, 0.15), s(0.052, 0.214), s(0.16, 0.25)], uvw);

  const body = new THREE.Mesh(B.build(), mat);
  body.name = "cart";
  const group = new THREE.Group();
  group.name = "laundry cart";
  group.add(body);

  // castors, each swung its own way
  const yaw = [0.5, -0.35, 2.6, 3.5];
  const spots = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  spots.forEach(([sx, sz], n) => {
    const C = builder();
    const r = 0.05, hw = 0.019, trail = -0.022, N = 10;
    const circle = (x) => [...Array(N)].map((_, i) => {
      const t = -Math.PI / 2 + (i / N) * Math.PI * 2;
      return V(x, r + Math.sin(t) * r, trail + Math.cos(t) * r);
    });
    const L = circle(-hw), Rr = circle(hw);
    // tread, smooth round
    const u = [...Array(N + 1)].map((_, i) => 576 + (i / N) * 224);
    C.sheet([[...Rr, Rr[0]], [...L, L[0]]], [u.map((x) => [x, 962]), u.map((x) => [x, 1022])]);
    const face = (p) => [544 + ((p.z - trail) / r) * 29, 992 - ((p.y - r) / r) * 29];
    C.flat([...Rr].reverse(), [...Rr].reverse().map(face));
    C.flat(L, L.map(face));
    // fork: two cheeks and a bridge
    const top = 0.114;
    for (const x of [-hw - 0.001, hw + 0.001])
      C.flat([V(x, r - 0.012, trail - 0.014), V(x, r - 0.012, trail + 0.012), V(x, top, 0.022), V(x, top, -0.034)],
        [[520, 958], [590, 958], [640, 930], [520, 930]]);
    C.flat([V(-hw - 0.001, top, 0.022), V(hw + 0.001, top, 0.022), V(hw + 0.001, top, -0.034), V(-hw - 0.001, top, -0.034)],
      [[700, 930], [760, 930], [760, 958], [700, 958]]);
    C.rod([V(0, top, 0), V(0, Y0, 0)], 0.012, 3, "fork");
    const m = new THREE.Mesh(C.build(), mat);
    m.name = `castor_${n + 1}`;
    m.position.set(sx * (BOT.x - BOT.c / 2), 0, sz * (BOT.z - BOT.c / 2));
    m.rotation.y = yaw[n];
    group.add(m);
  });
  return group;
}
