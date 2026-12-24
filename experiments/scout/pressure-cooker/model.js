import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const S = 1024, TAU = Math.PI * 2;
const SIDES = 14, T0 = Math.PI / 2 - Math.PI / SIDES; // a flat facet under each handle
const SHIFT = -0.06; // puts the origin under the middle of the whole length

/* ---------- atlas regions (canvas pixels) ---------- */
const SIDE = { y: 0, h: 200, top: 0.134 };
const INNER = { y: 212, h: 86, lo: 0.01, hi: 0.127 };
const LID = { cx: 220, cy: 530, k: 216 / 0.122 };
const POTIN = { cx: 600, cy: 460, k: 146 / 0.122 };
const BASE = { cx: 890, cy: 440, k: 124 / 0.106 };
const HTOP = { x0: 8, x: 0.1, k: 2400, cy: 832 };  // long handle, top face
const HSIDE = { x0: 450, x: 0.1, k: 2400, y: 760, h: 72, lo: 0.102, hi: 0.147 };
const STUB = { x0: 8, x: 0.1, k: 2400, cy: 966 };
const GRIP = { cx: 500, cy: 940, x: -0.13, k: 2000 };
const BREAK = { cx: 650, cy: 940, k: 2200 };
const WSIDE = { x: 700, y: 590, w: 310, h: 70 };
const WTOP = { cx: 640, cy: 700 };
const PIPE = { x: 840, y: 690, w: 80, h: 60 };

/* ---------- noise ---------- */
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const a = f(x - xi), b = f(y - yi), c = f(z - zi);
  const l = (p, q, t) => p + (q - p) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), a), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), a), b),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), a), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), a), b), c);
}
const fbm = (p, f) => noise(p[0] * f, p[1] * f, p[2] * f) * 0.55 + noise(p[0] * f * 2.3 + 7, p[1] * f * 2.3, p[2] * f * 2.3) * 0.3
  + noise(p[0] * f * 5.1, p[1] * f * 5.1 + 3, p[2] * f * 5.1) * 0.15;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

/* ---------- materials of the paint ---------- */
const ALU = [137, 139, 135], PLASTIC = [50, 38, 31], CHALK = [197, 198, 190];

function grain(base, p, px, py, amp = 1) {
  const g = (hash(px >> 1, py >> 1, 11) - 0.5) * 7 + (hash(px, py, 5) - 0.5) * 4;
  const u = (fbm(p, 22) - 0.5) * 24 + (fbm(p, 70) - 0.5) * 7;
  const v = (g + u) * amp;
  return [base[0] + v, base[1] + v, base[2] + v];
}
// dark film from the flame: ragged upper edge, thin brown at the edge, near black low down
function burnt(c, p, y) {
  const edge = 0.063 + (fbm(p, 24) - 0.5) * 0.05 + (fbm(p, 80) - 0.5) * 0.016;
  const halo = (1 - sm(edge - 0.004, edge + 0.02, y)) * sm(0.3, 0.7, fbm(p, 55));
  c = mix(c, [112, 90, 62], halo * 0.55);
  const a = 1 - sm(edge - 0.02, edge + 0.006, y);
  const deep = 1 - sm(0.012, edge - 0.006, y);
  let dark = mix([80, 58, 40], [37, 30, 25], sm(0.0, 0.8, deep + (fbm(p, 60) - 0.5) * 0.7));
  dark = mix(dark, [58, 46, 37], sm(0.55, 0.75, fbm(p, 38)) * 0.6);
  return mix(c, dark, a * (0.86 + 0.12 * fbm(p, 120)));
}
function chalk(c, p, amount) {
  const t = amount * sm(0.3, 0.68, fbm(p, 95)) + amount * amount * 0.35;
  const pit = hash(Math.floor(p[0] * 900), Math.floor(p[1] * 900), Math.floor(p[2] * 900)) > 0.84 ? 0.22 * amount : 0;
  return mix(mix(c, CHALK, Math.min(0.92, t)), [112, 112, 106], pit);
}

/* ---------- texture ---------- */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(137,139,135)";
  g.fillRect(0, 0, S, S);
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const fill = (x0, y0, w, h, fn) => {
    for (let py = y0; py < y0 + h; py++) for (let px = x0; px < x0 + w; px++) {
      if (px < 0 || py < 0 || px >= S || py >= S) continue;
      const c = fn(px, py), i = (py * S + px) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
  };

  // outer wall and the two rims
  fill(0, SIDE.y, S, SIDE.h, (px, py) => {
    const th = T0 + (px + 0.5) / S * TAU, y = (SIDE.y + SIDE.h - py) / SIDE.h * SIDE.top;
    const p = [Math.sin(th) * 0.115, y, Math.cos(th) * 0.115];
    let c = grain(ALU, p, px, py);
    c = burnt(c, p, y);
    // white bloom gathered on the lid seam, creeping down in soft tongues
    const where = 0.35 + 0.65 * sm(0.34, 0.62, fbm(p, 17));
    const reach = 0.006 + 0.03 * sm(0.45, 0.8, noise(p[0] * 45, 0.3, p[2] * 45));
    const dy = y - 0.127;
    const am = (dy > 0 ? 1 - sm(0.001, 0.009, dy) : 1 - sm(0.002, reach, -dy)) * where;
    return chalk(c, p, am);
  });

  // inside wall
  fill(0, INNER.y - 4, S, INNER.h + 8, (px, py) => {
    const th = T0 + px / S * TAU, y = INNER.lo + (INNER.y + INNER.h - py) / INNER.h * (INNER.hi - INNER.lo);
    const p = [Math.sin(th) * 0.11, y, Math.cos(th) * 0.11];
    let c = grain([122, 123, 118], p, px, py);
    c = mix(c, [99, 86, 67], (1 - sm(0.026, 0.05, y + (fbm(p, 30) - 0.5) * 0.03)) * 0.55);
    return c;
  });

  // lid dome, seen from above (+Z is down on the canvas)
  fill(0, 310, 440, 440, (px, py) => {
    const x = (px - LID.cx) / LID.k, z = (py - LID.cy) / LID.k, r = Math.hypot(x, z);
    const p = [x, 0.15, z];
    let c = grain(ALU, p, px, py);
    const n = (fbm(p, 42) - 0.5) * 0.045;
    const valve = Math.max(1 - sm(0.014, 0.056, r + n), (1 - sm(0.0, 0.05, Math.hypot(x + 0.028, z - 0.012) + n)) * 0.8);
    c = chalk(c, p, valve);
    const rim = sm(0.103, 0.121, r + (fbm(p, 55) - 0.5) * 0.024) * (0.3 + 0.7 * sm(0.36, 0.64, fbm(p, 17)));
    return chalk(c, p, rim * 0.9);
  });

  // inside of the pot: floor and rim top
  fill(450, 310, 300, 300, (px, py) => {
    const x = (px - POTIN.cx) / POTIN.k, z = (py - POTIN.cy) / POTIN.k, r = Math.hypot(x, z);
    const p = [x, 0.01, z];
    let c = grain(r > 0.11 ? [156, 158, 153] : [120, 120, 113], p, px, py);
    if (r <= 0.11) c = mix(c, [96, 80, 58], (1 - sm(0.03, 0.085, Math.hypot(x - 0.02, z + 0.015) + (fbm(p, 35) - 0.5) * 0.06)) * 0.6);
    return c;
  });

  // underside: burnt hardest, a little paler where the ring of flame scoured it
  fill(760, 310, 262, 262, (px, py) => {
    const x = (px - BASE.cx) / BASE.k, z = (py - BASE.cy) / BASE.k, r = Math.hypot(x, z);
    const p = [x, 0, z];
    let c = burnt(grain(ALU, p, px, py), p, 0.004);
    return mix(c, [88, 76, 62], (1 - sm(0.006, 0.026, Math.abs(r - 0.062) + (fbm(p, 40) - 0.5) * 0.03)) * 0.5);
  });

  // brown-black plastic everywhere the handles map
  fill(0, 756, 900, 268, (px, py) => {
    const p = [px / 2200, py / 2200, 0.2];
    let c = grain(PLASTIC, p, px, py, 0.55);
    return mix(c, [103, 92, 78], sm(0.52, 0.8, fbm(p, 34)) * 0.28); // faded, a little dusty
  });
  // break face: paler, grainy phenolic
  fill(BREAK.cx - 50, BREAK.cy - 50, 100, 100, (px, py) => {
    const p = [px / 900, py / 900, 0.7];
    const c = grain([108, 92, 78], p, px, py, 1.3);
    return mix(c, [62, 46, 36], sm(0.45, 0.68, fbm(p, 55)));
  });

  // valve weight and pipe
  fill(WSIDE.x - 4, WSIDE.y - 4, WSIDE.w + 8, WSIDE.h + 8, (px, py) => {
    const a = (px - WSIDE.x) / WSIDE.w * TAU, h = (WSIDE.y + WSIDE.h - py) / WSIDE.h;
    const p = [Math.sin(a) * 0.019, h * 0.022, Math.cos(a) * 0.019];
    let c = grain([116, 117, 113], p, px, py);
    return chalk(c, p, (1 - sm(0.1, 0.6, h + (fbm(p, 90) - 0.5) * 0.7)) * 0.9);
  });
  fill(WTOP.cx - 54, WTOP.cy - 54, 108, 108, (px, py) => {
    const x = (px - WTOP.cx) / 2600, z = (py - WTOP.cy) / 2600, p = [x, 0.02, z];
    let c = grain([130, 131, 126], p, px, py);
    return chalk(c, p, sm(0.009, 0.019, Math.hypot(x, z) + (fbm(p, 110) - 0.5) * 0.014) * 0.6);
  });
  fill(PIPE.x - 4, PIPE.y - 4, PIPE.w + 8, PIPE.h + 8, (px, py) => {
    const p = [px / 2000, py / 2000, 0.4];
    return chalk(grain([124, 125, 119], p, px, py), p, sm(0.35, 0.95, (py - PIPE.y) / PIPE.h));
  });
  g.putImageData(img, 0, 0);

  /* painted details, each with a soft dark and light edge */
  const line = (col, w, path) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); path(); g.stroke(); };
  const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const sy = y => SIDE.y + SIDE.h - y / SIDE.top * SIDE.h;

  // seam between lid and pot, the lid's rolled edge, and the clamp lugs under it
  line("rgba(28,28,26,0.8)", 3, () => { g.moveTo(0, sy(0.127)); g.lineTo(S, sy(0.127)); });
  line("rgba(225,226,218,0.45)", 2, () => { g.moveTo(0, sy(0.127) - 3); g.lineTo(S, sy(0.127) - 3); });
  line("rgba(40,40,36,0.35)", 2, () => { g.moveTo(0, sy(0.119)); g.lineTo(S, sy(0.119)); });
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.63) / 6 * S, y = sy(0.127);
    g.fillStyle = "rgba(35,34,30,0.55)"; g.fillRect(x - 30, y + 1, 60, 8);
    g.fillStyle = "rgba(215,216,208,0.4)"; g.fillRect(x - 30, y + 9, 60, 2);
  }

  // lid: a pressed step, the overpressure plug, a worn stamp
  const L = LID, ring = (r, col, w, o) => line(col, w, () => g.arc(L.cx, L.cy + o, r * L.k, 0, TAU));
  ring(0.079, "rgba(45,46,43,0.45)", 3, 0);
  ring(0.079, "rgba(220,222,214,0.4)", 2, 3);
  ring(0.1205, "rgba(45,46,43,0.35)", 3, 0);
  const plx = L.cx - 0.05 * L.k, ply = L.cy + 0.042 * L.k;
  disc(plx, ply + 2, 19, "rgba(226,227,219,0.55)");
  disc(plx, ply, 17, "rgba(46,46,42,0.9)");
  disc(plx, ply, 11, "rgb(57,45,38)");
  disc(plx - 3, ply - 3, 4, "rgba(140,126,112,0.55)");
  g.textAlign = "center"; g.textBaseline = "middle";
  const stamp = (t, x, y, size) => {
    g.font = `bold ${size}px Arial, sans-serif`;
    g.fillStyle = "rgba(226,228,220,0.45)"; g.fillText(t, x + 1, y + 1.5);
    g.fillStyle = "rgba(48,49,45,0.72)"; g.fillText(t, x, y);
  };
  stamp("HOLLOWAY", L.cx + 0.008 * L.k, L.cy + 0.062 * L.k, 21);
  stamp("6 QT", L.cx + 0.008 * L.k, L.cy + 0.075 * L.k, 14);

  // long handle, top: the bare mating face the upper half sat on
  const hx = x => HTOP.x0 + (x - HTOP.x) * HTOP.k, hy = z => HTOP.cy + z * HTOP.k;
  const slot = (x0, x1, w, col) => {
    g.fillStyle = col; g.beginPath(); g.roundRect(hx(x0), hy(-w), hx(x1) - hx(x0), 2 * w * HTOP.k, w * HTOP.k); g.fill();
  };
  slot(0.158, 0.232, 0.0085, "rgba(150,130,112,0.45)");
  slot(0.159, 0.232, 0.0072, "rgba(17,12,10,0.8)");
  slot(0.164, 0.226, 0.003, "rgba(128,110,91,0.55)"); // dust in the channel
  disc(hx(0.249), hy(0), 16, "rgba(160,142,122,0.55)");
  disc(hx(0.249), hy(0) - 1, 13, "rgb(12,9,8)");
  const screw = (x, y, a) => {
    disc(x, y + 2, 14, "rgba(10,7,6,0.8)");
    disc(x, y, 11, "rgb(128,126,116)");
    line("rgba(45,40,34,0.9)", 3, () => { g.moveTo(x - 7 * Math.cos(a), y - 7 * Math.sin(a)); g.lineTo(x + 7 * Math.cos(a), y + 7 * Math.sin(a)); });
  };
  screw(STUB.x0 + 0.033 * STUB.k, STUB.cy, 0.7);

  // long handle, side: parting line of the mould and a worn top edge
  const vy = y => HSIDE.y + HSIDE.h - (y - HSIDE.lo) / (HSIDE.hi - HSIDE.lo) * HSIDE.h;
  line("rgba(12,8,7,0.7)", 3, () => { g.moveTo(450, vy(0.1262)); g.lineTo(890, vy(0.1262)); });
  line("rgba(145,126,108,0.35)", 2, () => { g.moveTo(450, vy(0.1245)); g.lineTo(890, vy(0.1245)); });
  line("rgba(140,122,104,0.22)", 2, () => { g.moveTo(450, vy(0.1145)); g.lineTo(890, vy(0.1145)); });

  // helper handle: a raised lip and one screw
  const gx = x => GRIP.cx + (x - GRIP.x) * GRIP.k, gy = z => GRIP.cy + z * GRIP.k;
  line("rgba(150,132,114,0.4)", 3, () => {
    g.moveTo(gx(-0.122), gy(-0.031)); g.lineTo(gx(-0.137), gy(-0.027)); g.lineTo(gx(-0.145), gy(-0.014));
    g.lineTo(gx(-0.145), gy(0.014)); g.lineTo(gx(-0.137), gy(0.027)); g.lineTo(gx(-0.122), gy(0.031));
  });
  screw(gx(-0.129), gy(0), -0.5);

  // weight: vent holes round the side, the figure on top
  for (const u of [0.06, 0.39, 0.72]) {
    const x = WSIDE.x + u * WSIDE.w, y = WSIDE.y + 40;
    disc(x, y + 2, 10, "rgba(218,220,212,0.5)");
    disc(x, y, 9, "rgba(26,25,22,0.92)");
  }
  line("rgba(40,40,36,0.5)", 3, () => g.arc(WTOP.cx, WTOP.cy, 36, 0, TAU));
  line("rgba(222,224,216,0.45)", 2, () => g.arc(WTOP.cx, WTOP.cy + 2, 33, 0, TAU));
  stamp("15", WTOP.cx, WTOP.cy + 1, 30);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- mesh building ---------- */
function builder() {
  const pos = [], uv = [];
  const tri = (a, b, c) => { for (const v of [a, b, c]) { pos.push(v[0] + SHIFT, v[1], v[2]); uv.push(v[3] / S, 1 - v[4] / S); } };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  return {
    tri, quad,
    mesh(name, mat, crease = 35) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(toCreasedNormals(geo, crease * Math.PI / 180), mat);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      return m;
    }
  };
}
const at = (i, r, y) => { const t = T0 + i / SIDES * TAU; return [Math.sin(t) * r, y, Math.cos(t) * r]; };
// one band of a turned shape; the profile runs so that the outside is on its right
function band(b, a, c, map) {
  for (let i = 0; i < SIDES; i++) {
    const v = (j, p) => { const q = at(j, p[0], p[1]); return [...q, ...map(j, q)]; };
    b.quad(v(i, a), v(i + 1, a), v(i + 1, c), v(i, c));
  }
}
// flat polygon cap without a centre point
function cap(b, r, y, up, map) {
  const v = j => { const q = at(j, r, y); return [...q, ...map(j, q)]; };
  let lo = 0, hi = SIDES - 1, turn = true;
  while (hi - lo > 1) {
    let t;
    if (turn) { t = [v(lo), v(lo + 1), v(hi)]; lo++; }
    else { t = [v(lo), v(hi - 1), v(hi)]; hi--; }
    turn = !turn;
    if (up) b.tri(t[0], t[1], t[2]); else b.tri(t[0], t[2], t[1]);
  }
}

export default function make() {
  const map = paint();
  const metal = new THREE.MeshStandardMaterial({ map, metalness: 0.45, roughness: 0.56 });
  const lidMetal = metal.clone(); lidMetal.side = THREE.DoubleSide; // one thin pressing
  const plastic = new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.55 });
  const group = new THREE.Group();
  group.name = "pressure cooker";

  const side = (j, q) => [j / SIDES * S, SIDE.y + SIDE.h - q[1] / SIDE.top * SIDE.h];
  const inner = (j, q) => [j / SIDES * S, INNER.y + INNER.h - (q[1] - INNER.lo) / (INNER.hi - INNER.lo) * INNER.h];
  const plan = R => (j, q) => [R.cx + q[0] * R.k, R.cy + q[2] * R.k];

  /* pot */
  const pot = builder();
  cap(pot, 0.106, 0, false, plan(BASE));
  const P = [[0.106, 0], [0.115, 0.01], [0.115, 0.117], [0.121, 0.12], [0.121, 0.127]];
  for (let i = 0; i < P.length - 1; i++) band(pot, P[i], P[i + 1], side);
  band(pot, [0.121, 0.127], [0.111, 0.127], plan(POTIN));
  band(pot, [0.111, 0.127], [0.108, 0.01], inner);
  cap(pot, 0.108, 0.01, true, plan(POTIN));
  group.add(pot.mesh("pot", metal));

  /* lid */
  const lid = builder();
  band(lid, [0.121, 0.127], [0.121, 0.134], side);
  band(lid, [0.121, 0.134], [0.1, 0.149], plan(LID));
  band(lid, [0.1, 0.149], [0.055, 0.167], plan(LID));
  cap(lid, 0.055, 0.167, true, plan(LID));
  group.add(lid.mesh("lid", lidMetal));

  /* long handle: six-sided section lofted along +X */
  const sideUV = v => [HSIDE.x0 + (v[0] - HSIDE.x) * HSIDE.k, HSIDE.y + HSIDE.h - (v[1] - HSIDE.lo) / (HSIDE.hi - HSIDE.lo) * HSIDE.h];
  const section = ([x, w, lo, hi]) => {
    const m = lo + (hi - lo) * 0.55, a = w / 2;
    return [[x, hi, a * 0.74], [x, hi, -a * 0.74], [x, m, -a], [x, lo, -a * 0.7], [x, lo, a * 0.7], [x, m, a]];
  };
  const loft = (b, rings, topMap) => {
    for (let s = 0; s < rings.length - 1; s++) for (let k = 0; k < 6; k++) {
      const q = [rings[s][k], rings[s + 1][k], rings[s + 1][(k + 1) % 6], rings[s][(k + 1) % 6]];
      const f = k === 0 ? topMap : sideUV;
      b.quad(...q.map(v => [...v, ...f(v)]));
    }
  };

  const lower = builder();
  const LR = [[0.1102, 0.06, 0.102, 0.126], [0.138, 0.035, 0.108, 0.126], [0.214, 0.031, 0.107, 0.125],
              [0.252, 0.044, 0.106, 0.125], [0.27, 0.027, 0.109, 0.122]].map(section);
  const topUV = R => v => [R.x0 + (v[0] - R.x) * R.k, R.cy + v[2] * R.k];
  loft(lower, LR, topUV(HTOP));
  const end = LR[LR.length - 1].map(v => [...v, ...sideUV(v)]);
  // closing face at the far end, facing +X
  lower.tri(end[0], end[2], end[1]); lower.tri(end[0], end[3], end[2]);
  lower.tri(end[0], end[4], end[3]); lower.tri(end[0], end[5], end[4]);
  group.add(lower.mesh("handle_lower", plastic, 50));

  const upper = builder();
  const UR = [[0.106, 0.052, 0.1265, 0.147], [0.135, 0.033, 0.1265, 0.145], [0.163, 0.031, 0.1265, 0.1425]].map(section);
  // the root leans back to sit inside the lid's sloping shoulder
  UR[0] = UR[0].map((v, k) => [[0.097, 0.097, 0.105, 0.114, 0.114, 0.105][k], v[1], v[2]]);
  // the snapped end: splinters, longer at one top corner
  const jag = [-0.014, -0.004, -0.006, 0.008, 0.002, -0.009];
  UR[2] = UR[2].map((v, k) => [v[0] + jag[k], v[1] + (k === 0 ? 0.0025 : 0), v[2]]);
  loft(upper, UR, topUV(STUB));
  const brk = UR[2].map(v => [...v, BREAK.cx + v[2] * BREAK.k, BREAK.cy - (v[1] - 0.136) * BREAK.k]);
  upper.tri(brk[0], brk[2], brk[1]); upper.tri(brk[0], brk[3], brk[2]);
  upper.tri(brk[0], brk[4], brk[3]); upper.tri(brk[0], brk[5], brk[4]);
  const lidMesh = group.getObjectByName("lid"); // its handle and valve come off with it
  lidMesh.add(upper.mesh("handle_upper", plastic, 45));

  /* short helper handle */
  const grip = builder();
  const G = [[-0.108, -0.047], [-0.14, -0.037], [-0.153, -0.019], [-0.153, 0.019], [-0.14, 0.037], [-0.108, 0.047]];
  const gv = (i, y) => [G[i][0], y, G[i][1], GRIP.cx + (G[i][0] - GRIP.x) * GRIP.k, GRIP.cy + G[i][1] * GRIP.k + (y < 0.115 ? 3 : 0)];
  const Y0 = 0.108, Y1 = 0.125;
  for (let i = 0; i < 5; i++) grip.quad(gv(i, Y0), gv(i + 1, Y0), gv(i + 1, Y1), gv(i, Y1));
  for (const [a, b, c] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) {
    grip.tri(gv(a, Y1), gv(b, Y1), gv(c, Y1));
    grip.tri(gv(a, Y0), gv(c, Y0), gv(b, Y0));
  }
  group.add(grip.mesh("handle_helper", plastic, 45));

  /* valve: vent pipe kinked over, weight still on it */
  const lean = 46 * Math.PI / 180;
  const up = new THREE.Vector3(0, 1, 0), axis = new THREE.Vector3(-Math.sin(lean), Math.cos(lean), 0.18).normalize();
  const foot = new THREE.Vector3(0, 0.1668, 0), knee = new THREE.Vector3(0, 0.1765, 0);
  const seat = knee.clone().addScaledVector(axis, 0.012);
  const ringAt = (c, n, r, count) => {
    const q = new THREE.Quaternion().setFromUnitVectors(up, n);
    return Array.from({ length: count }, (_, i) => {
      const t = i / count * TAU;
      return new THREE.Vector3(Math.sin(t) * r, 0, Math.cos(t) * r).applyQuaternion(q).add(c);
    });
  };
  const tube = (b, A, B, uvA) => {
    const n = A.length;
    for (let i = 0; i < n; i++) {
      const v = (R, j, h) => [...R[j % n].toArray(), ...uvA(j, h)];
      b.quad(v(A, i, 0), v(A, i + 1, 0), v(B, i + 1, 1), v(B, i, 1));
    }
  };
  const pipe = builder();
  const mid = up.clone().add(axis).normalize();
  const p0 = ringAt(foot, up, 0.0065, 4), p1 = ringAt(knee, mid, 0.0065, 4), p2 = ringAt(seat, axis, 0.0065, 4);
  const pu = (lo, hi) => (j, h) => [PIPE.x + j / 4 * PIPE.w, PIPE.y + PIPE.h * (1 - (h ? hi : lo))];
  tube(pipe, p0, p1, pu(0, 0.55));
  tube(pipe, p1, p2, pu(0.55, 1));
  lidMesh.add(pipe.mesh("vent_pipe", metal, 50));

  const knob = builder();
  const N = 10;
  const at0 = ringAt(seat, axis, 0.019, N);
  const at1 = ringAt(seat.clone().addScaledVector(axis, 0.017), axis, 0.019, N);
  const at2 = ringAt(seat.clone().addScaledVector(axis, 0.023), axis, 0.013, N);
  const wu = (lo, hi) => (j, h) => [WSIDE.x + j / N * WSIDE.w, WSIDE.y + WSIDE.h * (1 - (h ? hi : lo))];
  tube(knob, at0, at1, wu(0, 0.74));
  tube(knob, at1, at2, wu(0.74, 1));
  const disk = (R, rUV, flip) => {
    const v = i => { const t = i / N * TAU; return [...R[i].toArray(), WTOP.cx + Math.sin(t) * rUV, WTOP.cy + Math.cos(t) * rUV]; };
    let lo = 0, hi = N - 1, turn = true;
    while (hi - lo > 1) {
      let t;
      if (turn) { t = [v(lo), v(lo + 1), v(hi)]; lo++; } else { t = [v(lo), v(hi - 1), v(hi)]; hi--; }
      turn = !turn;
      if (flip) knob.tri(t[0], t[2], t[1]); else knob.tri(...t);
    }
  };
  disk(at2, 46, false);
  disk(at0, 48, true);
  lidMesh.add(knob.mesh("valve_weight", metal, 42));

  return group;
}
