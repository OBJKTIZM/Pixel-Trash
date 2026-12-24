import * as THREE from "three";

// A tumbler: 75 mm across, 130 mm tall, 16 sides, heavy base, a bite out of the lip.
// Sizes below are in millimetres; positions are written out in metres.
const SIDES = 16;
const H = 130;          // height
const FOOT = 3.5;       // top of the rounded foot
const R_SOLE = 30.2;    // radius where it stands
const R_FOOT = 32.6;    // radius above the foot
const R_TOP = 37.5;     // radius at the lip
const LIP = 2.8;        // thickness of the glass at the lip and the break
const FLOOR_Y = 15;     // inner floor, so the base is heavy
const FLOOR_R = 28.6;
const JOIN_Y = 21;      // where the curve of the floor meets the wall

// The bite: [degrees from its middle, depth below the lip]
const BITE_AT = 16;
const BITE = [[-47, 0], [-42, 8], [-32, 12], [-26, 18], [-22, 29], [-15, 40], [-6, 48], [3, 45],
  [8, 35], [14, 29], [24, 26], [31, 17], [35, 7], [40, 0]];

const SIZE = 512;
const WALL_H = 352;                              // wall: full width, this many rows
const LIP_ROW = 360, LIP_H = 20;                 // lip and break edge
const DISC = 120;                                // two planar discs
const FLOOR_AT = [4, 386], SOLE_AT = [132, 386];
const DISC_R = 34;                               // mm covered by half a disc

const wallR = y => y <= FOOT
  ? R_SOLE + (R_FOOT - R_SOLE) * (y / FOOT)
  : R_FOOT + (R_TOP - R_FOOT) * ((y - FOOT) / (H - FOOT));

function biteDepth(deg) {
  let d = ((deg - BITE_AT + 540) % 360) - 180;
  if (d <= BITE[0][0] || d >= BITE[BITE.length - 1][0]) return 0;
  for (let i = 1; i < BITE.length; i++) {
    if (d <= BITE[i][0]) {
      const [a0, h0] = BITE[i - 1], [a1, h1] = BITE[i];
      return h0 + (h1 - h0) * (d - a0) / (a1 - a0);
    }
  }
  return 0;
}

// ---------- paint ----------

function hash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// value noise, repeating every `px` cells across
function noise(x, y, s, px = 1 << 20) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px;
  const a = hash(x0, yi, s), b = hash(x1, yi, s), c = hash(x0, yi + 1, s), d = hash(x1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

const clamp = v => Math.min(1, Math.max(0, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// lay a colour with its own cover over what is there
function over(px, col, a) {
  if (a <= 0) return;
  const out = a + px[3] * (1 - a);
  for (let i = 0; i < 3; i++) px[i] = (col[i] * a + px[i] * px[3] * (1 - a)) / out;
  px[3] = out;
}

const GLASS = [188, 202, 194];
const THICK = [142, 166, 151];
const PALE = [222, 232, 225];
const DUST = [166, 156, 134];
const STAIN = [112, 82, 50];
const WASH = [148, 122, 84];

function paintWall(u, y) {
  // u: 0..1 round the glass, y: mm up
  const deg = u * 360 - 180;
  const soft = noise(u * 7, y / 34, 1, 7) * 0.65 + noise(u * 17, y / 13, 2, 17) * 0.35;
  const px = [GLASS[0], GLASS[1], GLASS[2], 0.15 + (soft - 0.5) * 0.11];
  // a few soft upright clouds, as moulded glass has
  px[3] += Math.max(0, noise(u * 23, y / 90, 3, 23) - 0.55) * 0.16;

  // heavy base: thick and grey-green
  const floorWob = FLOOR_Y + (noise(u * 9, 0.5, 4, 9) - 0.5) * 0.8;
  const base = 1 - step(floorWob - 1.5, floorWob + 2.5, y);
  over(px, THICK, base * 0.34);
  // bright line of the foot's curve
  over(px, PALE, Math.exp(-(((y - 3.6) / 1.2) ** 2)) * 0.34);

  // dust on the inside: a haze that lies low and climbs higher on one side
  const side = 0.5 + 0.5 * Math.cos((deg + 120) * Math.PI / 180);
  const climb = 34 + 52 * side * side + (noise(u * 11, y / 16, 5, 11) - 0.5) * 30;
  const dust = (1 - step(climb - 26, climb + 14, y)) * step(FLOOR_Y - 3, FLOOR_Y + 5, y);
  const clump = noise(u * 44, y / 5, 6, 44) * 0.6 + noise(u * 110, y / 2, 7, 110) * 0.4;
  over(px, DUST, dust * clamp(0.1 + (clump - 0.42) * 0.55 + side * 0.07));

  // one stain line, ragged, with a faint wash under it
  const line = 39 + (noise(u * 6, 0.3, 8, 6) - 0.5) * 5.5 + (noise(u * 23, 0.7, 9, 23) - 0.5) * 2.2
    + (noise(u * 90, y / 1.6, 10, 90) - 0.5) * 1.9;
  const strength = 0.45 + noise(u * 13, 0.1, 11, 13) * 0.75;
  const width = 0.9 + noise(u * 19, 0.9, 12, 19) * 2.0;
  const d = y - line;
  const band = d > 0 ? Math.exp(-((d / 0.75) ** 2)) : Math.exp(-((d / width) ** 2));
  const grit = 0.68 + noise(u * 200, y / 0.9, 13, 200) * 0.64;
  over(px, STAIN, clamp(band * strength * grit * 0.78));
  if (d < 0) {
    const fade = Math.exp(d / 13) * step(FLOOR_Y - 4, FLOOR_Y + 3, y);
    const blot = noise(u * 28, y / 6, 14, 28) * 0.7 + noise(u * 75, y / 2.5, 15, 75) * 0.3;
    over(px, WASH, clamp(fade * (0.19 + (blot - 0.45) * 0.42)));
  }

  // the lip and the broken edge: the thickness shows pale just under them
  let edge = 99;
  for (let k = -3; k <= 3; k++) {
    const dd = k * 0.7;                                   // degrees either side
    const along = dd * Math.PI / 180 * wallR(y);
    edge = Math.min(edge, Math.hypot(along, y - (H - biteDepth(deg + dd))));
  }
  over(px, PALE, (1 - step(0.7, 2.6, edge)) * 0.38);
  over(px, THICK, Math.exp(-(((edge - 3.2) / 1.1) ** 2)) * 0.12);
  return px;
}

function paintFloor(x, z) {
  const r = Math.hypot(x, z);
  const soft = noise(x / 11 + 9, z / 11 + 9, 20);
  const px = [THICK[0], THICK[1], THICK[2], 0.2 + (soft - 0.5) * 0.08];
  const clump = noise(x / 4 + 40, z / 4 + 40, 21) * 0.6 + noise(x / 1.6 + 40, z / 1.6 + 40, 22) * 0.4;
  const drift = step(8, 30, r + (-x - z) * 0.35);          // gathered to one side
  over(px, DUST, clamp(0.16 + drift * 0.3 + (clump - 0.5) * 0.6));
  over(px, PALE, Math.exp(-(((r - FLOOR_R) / 0.9) ** 2)) * 0.26);
  return px;
}

function paintSole(x, z) {
  const r = Math.hypot(x, z);
  const soft = noise(x / 12 + 60, z / 12 + 60, 23);
  const px = [THICK[0], THICK[1], THICK[2], 0.3 + (soft - 0.5) * 0.12];
  // the ring it stood on, dulled
  const scuff = noise(x / 2 + 80, z / 2 + 80, 24);
  over(px, PALE, Math.exp(-(((r - 27.6) / 1.5) ** 2)) * (0.14 + scuff * 0.22));
  return px;
}

function paintTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const put = (i, j, px) => {
    const grain = (noise(i / 1.7, j / 1.7, 30) - 0.5) * 16;
    const k = (j * SIZE + i) * 4;
    img.data[k] = px[0] + grain;
    img.data[k + 1] = px[1] + grain;
    img.data[k + 2] = px[2] + grain;
    img.data[k + 3] = clamp(px[3] + grain / 640) * 255;
  };
  for (let j = 0; j < WALL_H + 4; j++) {
    const y = H * (1 - (j + 0.5) / WALL_H);
    for (let i = 0; i < SIZE; i++) put(i, j, paintWall((i + 0.5) / SIZE, Math.max(0, y)));
  }
  for (let j = LIP_ROW - 3; j < LIP_ROW + LIP_H + 3; j++) {
    const t = clamp((j - LIP_ROW) / LIP_H);                 // 0 outer, 1 inner
    for (let i = 0; i < SIZE; i++) {
      const soft = noise(i / 14, t * 3, 31);
      const round = Math.sin(Math.PI * (0.12 + t * 0.76));
      const px = [mix(THICK[0], PALE[0], round), mix(THICK[1], PALE[1], round), mix(THICK[2], PALE[2], round),
        0.44 + round * 0.14 + (soft - 0.5) * 0.3];
      put(i, j, px);
    }
  }
  for (const [[ox, oy], paint] of [[FLOOR_AT, paintFloor], [SOLE_AT, paintSole]]) {
    for (let j = -3; j < DISC + 3; j++) {
      for (let i = -3; i < DISC + 3; i++) {
        const x = ((i + 0.5) / DISC * 2 - 1) * DISC_R, z = ((j + 0.5) / DISC * 2 - 1) * DISC_R;
        put(ox + i, oy + j, paint(x, z));
      }
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------

export default function make() {
  const pos = [], nor = [], uv = [];
  const tri = (...vs) => {
    for (const v of vs) {
      pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000);
      nor.push(...v.n);
      uv.push(v.uv[0] / SIZE, 1 - v.uv[1] / SIZE);
    }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };

  const TAU = Math.PI * 2;
  // corner i, counted from the back so the texture's join is behind
  const ang = i => -Math.PI + i * TAU / SIDES;
  const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };

  // a point on the faceted wall: facet i, s of the way across, at height y
  function wall(i, s, y, lean) {
    const a = ang(i), b = ang(i + 1), r = wallR(y);
    const p = [r * mix(Math.sin(a), Math.sin(b), s), y, r * mix(Math.cos(a), Math.cos(b), s)];
    const n = unit([mix(Math.sin(a), Math.sin(b), s), lean, mix(Math.cos(a), Math.cos(b), s)]);
    return { p, n, uv: [(i + s) / SIDES * SIZE, (1 - y / H) * WALL_H] };
  }
  const lean = -(R_TOP - R_FOOT) / (H - FOOT);

  const flat = (i, r, y, at, n) => {
    const x = r * Math.sin(ang(i)), z = r * Math.cos(ang(i));
    return { p: [x, y, z], n, uv: [at[0] + (x / DISC_R + 1) / 2 * DISC, at[1] + (z / DISC_R + 1) / 2 * DISC] };
  };

  // underside
  for (let k = 1; k < SIDES - 1; k++) {
    const s = i => flat(i, R_SOLE, 0, SOLE_AT, [0, -1, 0]);
    tri(s(0), s(k + 1), s(k));
  }

  const rim = [];   // the top edge, all the way round: {i, s, y}
  for (let i = 0; i < SIDES; i++) {
    // foot and base
    quad(wall(i, 0, 0, -0.9), wall(i, 1, 0, -0.9), wall(i, 1, FOOT, lean), wall(i, 0, FOOT, lean));
    quad(wall(i, 0, FOOT, lean), wall(i, 1, FOOT, lean), wall(i, 1, JOIN_Y, lean), wall(i, 0, JOIN_Y, lean));

    // upper wall, cut to the lip and the bite
    const a0 = ang(i), a1 = ang(i + 1);
    const degOf = s => Math.atan2(mix(Math.sin(a0), Math.sin(a1), s), mix(Math.cos(a0), Math.cos(a1), s)) * 180 / Math.PI;
    const across = [{ s: 0, y: H - biteDepth(a0 * 180 / Math.PI) }];
    for (const [off, depth] of BITE) {
      const a = (BITE_AT + off) * Math.PI / 180;
      let lo = 0, hi = 1;
      const d0 = degOf(0), d1 = d0 + 360 / SIDES, d = BITE_AT + off;
      if (d <= d0 + 0.01 || d >= d1 - 0.01) continue;
      for (let n = 0; n < 30; n++) { const m = (lo + hi) / 2; if (degOf(m) < a * 180 / Math.PI) lo = m; else hi = m; }
      across.push({ s: lo, y: H - depth });
    }
    across.push({ s: 1, y: H - biteDepth(a1 * 180 / Math.PI) });

    const outline = [new THREE.Vector2(0, JOIN_Y), new THREE.Vector2(1, JOIN_Y),
      ...across.slice().reverse().map(q => new THREE.Vector2(q.s, q.y / 20))];
    outline[0].y = outline[1].y = JOIN_Y / 20;
    for (const f of THREE.ShapeUtils.triangulateShape(outline, [])) {
      let [p, q, r] = f.map(k => outline[k]);
      if ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) < 0) [q, r] = [r, q];
      tri(...[p, q, r].map(v => wall(i, v.x, v.y * 20, lean)));
    }
    for (let k = 0; k < across.length - 1; k++) rim.push({ i, a: across[k], b: across[k + 1] });

    // the curve inside, from the floor up to the wall
    const up = i2 => unit([-0.8 * Math.sin(ang(i2)), 0.6, -0.8 * Math.cos(ang(i2))]);
    const F = i2 => flat(i2, FLOOR_R, FLOOR_Y, FLOOR_AT, unit([-0.3 * Math.sin(ang(i2)), 1, -0.3 * Math.cos(ang(i2))]));
    const W = i2 => flat(i2, wallR(JOIN_Y), JOIN_Y, FLOOR_AT, up(i2));
    quad(F(i), W(i), W(i + 1), F(i + 1));
  }

  // inner floor
  for (let k = 1; k < SIDES - 1; k++) {
    const f = i => flat(i, FLOOR_R, FLOOR_Y, FLOOR_AT, [0, 1, 0]);
    tri(f(0), f(k), f(k + 1));
  }

  // the lip, and the broken edge, both with the glass's thickness
  let run = 0;
  for (const { i, a, b } of rim) {
    const o0 = wall(i, a.s, a.y, lean), o1 = wall(i, b.s, b.y, lean);
    const inner = o => {
      const r = Math.hypot(o.p[0], o.p[2]);
      const broken = step(0, 8, H - o.p[1]);              // uneven down in the bite only
      const thick = LIP * (1 + broken * (noise(o.uv[0] / 17, o.p[1] / 6, 32) - 0.45) * 1.1);
      const k = (r - thick) / r;
      return [o.p[0] * k, o.p[1] - 0.4, o.p[2] * k];
    };
    const i0 = inner(o0), i1 = inner(o1);
    const e1 = new THREE.Vector3(...o1.p).sub(new THREE.Vector3(...o0.p));
    const e2 = new THREE.Vector3(...i0).sub(new THREE.Vector3(...o0.p));
    const n = e1.cross(e2).normalize().toArray();
    const u0 = run, u1 = run + (o1.uv[0] - o0.uv[0]);
    run = u1;
    quad(
      { p: o0.p, n, uv: [u0, LIP_ROW] }, { p: o1.p, n, uv: [u1, LIP_ROW] },
      { p: i1, n, uv: [u1, LIP_ROW + LIP_H] }, { p: i0, n, uv: [u0, LIP_ROW + LIP_H] });
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.14,
    metalness: 0,
  });
  mat.name = "cloudy glass";

  const group = new THREE.Group();
  group.name = "drinking glass";
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "glass";
  group.add(mesh);
  return group;
}
