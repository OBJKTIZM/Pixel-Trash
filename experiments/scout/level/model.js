// Spirit level, 600 mm, I-section, found as junk. Built in millimetres, output in metres.
import * as THREE from "three";

const S = 1024;
const MM = 0.001;
const KX = S / 600;                    // px per mm along the length
const HOLE_X = 210, HOLE_Y = 29, HOLE_R = 13, HOLE_N = 10;
const WEB = 5;                         // half thickness of the web
const CUT = 34, FLOOR = 39.5;          // middle cutout: half length, floor height
const VIAL_X = [-34, -12, 12, 34], VIAL_Y = [46, 48.2, 48.2, 46], VIAL_R = [5.6, 6.8, 6.8, 5.6];
const END_R = 4.8, END_H = 12.6;

// ---------------------------------------------------------------- texture layout
// each region maps a 3D point (mm) to a pixel
const UV = {
  front:  p => [(p[0] + 300) * KX, (60 - p[1]) * 3],
  back:   p => [(300 - p[0]) * KX, 190 + (60 - p[1]) * 3],
  top:    p => [(p[0] + 300) * KX, 380 + (p[2] + 14) * 3],
  bottom: p => [(p[0] + 300) * KX, 468 + (p[2] + 14) * 3],
  ledge:  p => [(p[0] + 300) * KX, 556 + (p[2] + 14) * 3],
  end:    p => [(14 - p[2]) * 4, 660 + (60 - p[1]) * 4],
  capEnd: p => [130 + (p[2] + 14) * 4, 660 + (60 - p[1]) * 4],
  capIn:  p => [260 + (14 - p[2]) * 4, 660 + (60 - p[1]) * 4],
};
const PIT = { x: 390, y: 660, w: 56, h: 56 };
const HOLE_A = { x: 460, y: 660, w: 280, h: 40 };   // left window wall
const HOLE_B = { x: 460, y: 704, w: 280, h: 40 };   // right window wall (vial gone)
const MIDV = { x: 460, y: 750, w: 480, h: 132 };
const ENDV = { x: 950, y: 660, w: 66, h: 130 };

// ---------------------------------------------------------------- noise
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(c(0,0,0), c(1,0,0), u), lerp(c(0,1,0), c(1,1,0), u), v),
              lerp(lerp(c(0,0,1), c(1,0,1), u), lerp(c(0,1,1), c(1,1,1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3 + 17, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1 + 9, z * 5.1) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const ALU = hex(0x74756f), BARE = hex(0x87857e), RED = hex(0x743b34), RED_FADE = hex(0x805249);
const BLACK = hex(0x2e2d2a), CEMENT = hex(0x928e83), DUST = hex(0x9e9a8d), GRIME = hex(0x4a463d);
const INK = hex(0xb1a891), DIM = hex(0x48463f), GLASS = hex(0x8d8f7e), LIQUID = hex(0x666f2c);

// ---------------------------------------------------------------- printed marks (a mask in front/back space)
function printMask() {
  const c = document.createElement("canvas");
  c.width = S; c.height = 380;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff"; g.strokeStyle = "#fff";
  g.textAlign = "center"; g.textBaseline = "middle";
  const word = (text, x, y, size, row) => {
    g.setTransform(KX, 0, 0, 3, (x + 300) * KX, row + (60 - y) * 3);
    g.font = `bold ${size}px "Arial Narrow", Arial, sans-serif`;
    g.fillText(text, 0, 0);
  };
  word("TRADE LEVEL", -116, 32.5, 13, 0);
  word("ALUMINIUM  ·  No. 24", -116, 21, 7.5, 0);
  word("600 mm", 112, 30, 14, 0);
  word("24 B", 118, 29, 10, 190);
  return g.getImageData(0, 0, S, 380).data;
}

// ---------------------------------------------------------------- surface colour
// cement wiped over the left end: soft, ragged, dragged on a slant
function cement(p) {
  const [x, y, z] = p;
  const along = (x + y * 0.55) * 0.045, across = (y - x * 0.55) * 0.14;
  const drag = fbm(along, across, z * 0.09 + 3);
  const lump = fbm(x / 17, y / 14 + 5, z / 17);
  const reach = -238 + (lump - 0.5) * 90 + (drag - 0.5) * 50 + (20 - y) * 0.35;
  let a = smooth(reach + 20, reach - 24, x);
  a *= 0.55 + 0.45 * smooth(0.28, 0.62, drag);
  a += 0.3 * smooth(0.62, 0.8, fbm(x / 6, y / 6, z / 6 + 7)) * smooth(reach + 45, reach, x);
  return Math.min(1, a);
}

// paint rubbed off close to an edge: d = mm from the edge
function rub(d, x, id) {
  const n = fbm(x / 26, id * 7.3, 0.5);
  const w = 0.7 + 5 * smooth(0.34, 0.75, n);
  const k = smooth(0.3, 0.58, fbm(x / 41 + 11, id * 3.1, 2.5));
  return smooth(w, w * 0.25, d + (noise(x / 2.2, d / 1.2, id) - 0.5) * 1.8) * (0.25 + 0.75 * k);
}

function surface(face, p, mask, px, py) {
  const [x, y, z] = p;
  const isCap = x < -288.001 || face === "capEnd" || face === "capIn";
  const uneven = fbm(x / 48, y / 26, z / 30) - 0.5;
  let col;

  if (isCap) {
    col = mul(BLACK, 1 + uneven * 0.16);
    const edge = Math.min(y, 59 - y, 13 - Math.abs(z));
    if (face === "capEnd" || face === "front" || face === "top")
      col = mix(col, hex(0x4a4843), smooth(2.6, 0.3, edge + (noise(y / 2, z / 2, x / 2) - 0.5) * 2) * 0.55);
    if (face === "capEnd") {                        // moulded inset on the end of the cap
      const dz = Math.abs(z) - 8, dy = Math.abs(y - 29.5) - 22;
      const d = Math.max(dz, dy);
      if (Math.abs(d) < 0.9) col = mul(col, d < 0 === (y > 29.5) ? 0.8 : 1.22);
    }
    col = mix(col, DUST, 0.1 * smooth(48, 59, y));
  } else {
    const onWeb = (face === "front" || face === "back") && y > 13 && y < 45;
    if (onWeb) {
      const fade = smooth(0.35, 0.72, fbm(x / 75, y / 30, face === "back" ? 4 : 1));
      col = mul(mix(RED, RED_FADE, fade), 1 + uneven * 0.1);
      // shadow line under the top rail, light lip on the bottom rail
      col = mul(col, 1 - 0.2 * smooth(42.5, 45, y) + 0.08 * smooth(15, 13, y));
      // dust settled along the foot of the recess, a little grime under the top rail
      col = mix(col, DUST, 0.3 * smooth(13 + 9 * fbm(x / 38, 3, face === "back" ? 2 : 0), 13, y));
      col = mix(col, GRIME, 0.22 * smooth(36, 45, y) * smooth(0.4, 0.72, fbm(x / 44, y / 12, 15)));
      // aluminium collar round each window
      for (const cx of [-HOLE_X, HOLE_X]) {
        const dx = x - cx, dy = y - HOLE_Y, r = Math.hypot(dx, dy);
        if (r < 16.4) {
          const lit = dy / (r || 1);
          if (r > 15.3) col = mul(col, 1 - 0.24 * (0.5 - lit * 0.5) - 0.06);
          else col = mul(ALU, (r > 14.2 ? 1 + 0.16 * lit : 1 - 0.14 * lit) + uneven * 0.1);
        }
        for (const s of [-21.5, 21.5]) {            // two screws beside each window
          const sx = x - cx - s, sr = Math.hypot(sx, y - HOLE_Y);
          if (sr < 3.4) {
            col = sr > 2.5 ? mul(col, y > HOLE_Y ? 0.74 : 1.14) : mul(ALU, 1.02 + (y - HOLE_Y) * 0.04);
            if (sr < 2.5 && Math.abs(sx * 0.7 - (y - HOLE_Y) * 0.7) < 0.55) col = mul(ALU, 0.55);
          }
        }
      }
      // print, faded and rubbed
      const m = mask[((py | 0) * S + (px | 0)) * 4 + 3] / 255;
      if (m) col = mix(col, INK, m * (0.6 + 0.4 * smooth(0.3, 0.6, fbm(x / 7, y / 7, 8))) * 0.95);
    } else {
      col = mul(ALU, 1 + uneven * 0.13);
      if (face === "front" || face === "back") {
        // a shallow extrusion groove along each rail
        for (const gy of [6.5, 51.5]) {
          const d = y - gy;
          if (Math.abs(d) < 1.3) col = mul(col, d > 0 ? 0.76 : 1.15);
        }
        const id = face === "back" ? 4 : 0;
        const edges = [[58 - y, 1], [y, 2], [Math.abs(y - 45), 3], [Math.abs(y - 13), 4]];
        for (const [d, e] of edges) {
          const r = rub(d, x, e + id);
          col = mix(col, GRIME, 0.3 * smooth(5.5, 1.5, d) * smooth(0.45, 0.7, fbm(x / 29, e * 4, 6)) * (1 - r));
          col = mix(col, BARE, r);
        }
        // thin grey-brown line of dirt where the paint breaks
        col = mix(col, GRIME, 0.22 * smooth(2.4, 0.3, Math.abs(y - 9.8 - fbm(x / 30, 2, id) * 2)) * smooth(0.55, 0.75, fbm(x / 55, 6, id)));
      }
      if (face === "top") col = mix(col, BARE, Math.max(rub(12 - Math.abs(z), x, z > 0 ? 9 : 10), 0.6 * rub(Math.abs(Math.abs(x) - CUT), z * 4, 11)));
      if (face === "bottom") {
        col = mix(col, BARE, 0.6 * rub(12 - Math.abs(z), x, z > 0 ? 12 : 13));
        col = mix(col, GRIME, 0.3 * smooth(0.45, 0.75, fbm(x / 40, z / 14, 3)));
      }
      if (face === "ledge") {
        col = mix(col, BARE, 0.8 * rub(12 - Math.abs(z), x, z > 0 ? 14 : 15));
        col = mix(col, DUST, 0.16 + 0.22 * smooth(9, 5, Math.abs(z)) * smooth(0.3, 0.7, fbm(x / 50, z / 9, 5)));
      }
      if (face === "top") {
        for (const sx of [-44, 44]) {               // screws of the middle vial's seat
          const r = Math.hypot(x - sx, z);
          if (r < 3.8) {
            col = r > 2.9 ? mul(col, z < 0 ? 0.72 : 1.16) : mul(ALU, 1.04);
            if (r < 2.9 && Math.abs(x - sx + z * 0.4) < 0.7) col = mul(ALU, 0.55);
          }
        }
        col = mix(col, DUST, 0.08);
      }
    }
    if (face === "end") {
      col = mul(ALU, 1.04 + uneven * 0.12);
      const inWeb = y > 13 && y < 45;
      if (inWeb) col = mul(col, 0.94);
      col = mix(col, GRIME, 0.34 * smooth(0.42, 0.72, fbm(z / 9, y / 13, 12)));
    }
  }

  // dried cement over the left end, front, top and a little round the back
  if (x < -150) {
    let a = cement(p);
    if (face === "back") a *= 0.45;
    if (face === "capIn") a *= 0.3;
    // the black cap keeps its colour: only a ragged part of the wipe lands on it
    if (isCap) a *= smooth(0.38, 0.62, fbm(y / 13 + 2, z / 9, x / 9)) * (face === "capEnd" ? 0.38 : 0.6) * (0.35 + 0.65 * smooth(8, 45, y));
    if (a > 0) {
      const crust = fbm(x / 3.4, y / 3.4, z / 3.4);
      col = mix(col, mul(CEMENT, 0.9 + crust * 0.2 + uneven * 0.1), a * 0.93);
    }
  }
  return col;
}

function paintVialMid(x, a, mask) {
  const i = x < -12 ? 0 : x < 12 ? 1 : 2;
  const t = (x - VIAL_X[i]) / (VIAL_X[i + 1] - VIAL_X[i]);
  const r = lerp(VIAL_R[i], VIAL_R[i + 1], t);
  const y = Math.sin(a) * r, z = Math.cos(a) * r;          // relative to the tube axis
  const wob = (fbm(x / 9, z / 4, 2) - 0.5) * 1.2;
  const h = lerp(VIAL_Y[i], VIAL_Y[i + 1], t) + y - 48.3;   // height above the liquid's flat surface
  let col = mul(GLASS, 0.98 + (fbm(x / 9, a, 4) - 0.5) * 0.16);
  if (h < wob * 0.3) col = mul(LIQUID, 0.94 + 0.1 * smooth(-r, 0, y));
  else {
    // dried tide marks left as the liquid went
    col = mix(col, LIQUID, 0.55 * smooth(0.8, 0, Math.abs(h - 1.8 - wob)));
    col = mix(col, LIQUID, 0.3 * smooth(0.7, 0, Math.abs(h - 3.5 - wob * 1.4)));
  }
  col = mix(col, hex(0x5d6038), smooth(0.7, 0.15, Math.abs(h - wob * 0.3)));   // meniscus
  col = mix(col, hex(0xb4b6a0), 0.5 * smooth(1.3, 0.2, Math.abs(y - r * 0.62)) * smooth(26, 8, Math.abs(x + 4)));
  if (Math.abs(Math.abs(x) - 9) < 0.55) col = mix(col, hex(0x2f2e29), 0.8);          // index lines
  // hairline crack from the left holder, thinning to nothing
  const s = (x + 27) / 35;
  if (s > 0 && s < 1 && z > -2) {
    const cy = 5.0 - s * 3.8 + (noise(x / 5, 3, 1) - 0.5) * 1.6;
    const w = 1.1 * (1 - s) + 0.12;
    const d = y - cy;
    if (Math.abs(d) < w) col = mix(col, hex(0x34332b), 0.85 * (1 - s * 0.5));
    else if (d > -w - 0.6 && d < 0) col = mix(col, hex(0xc0c0ae), 0.5 * (1 - s));
  }
  if (Math.abs(x) > 26.5) {                                  // holders
    col = mul(BLACK, Math.abs(x) < 28 ? 1.35 : 1.0);
    col = mix(col, DUST, 0.14 * smooth(0, r, y));
  }
  return col;
}

function paintVialEnd(y, a) {
  const z = Math.cos(a), x = Math.sin(a);
  const d = y - HOLE_Y;
  let col = mul(LIQUID, 0.98 + (fbm(y / 5, a, 9) - 0.5) * 0.14);
  const b = Math.hypot((x) / 0.8, (d - 3.5) / 3.6);          // the bubble, risen
  if (b < 1 && z > 0) col = b > 0.72 ? mul(LIQUID, 0.68) : mix(GLASS, hex(0xc6c6b4), 0.6);
  col = mix(col, hex(0xc3c3ab), 0.45 * smooth(0.3, 0, Math.abs(x + 0.45)) * (z > 0 ? 1 : 0));
  if (Math.abs(Math.abs(d) - 4.8) < 0.55) col = mix(col, hex(0x2f2e29), 0.85);
  if (Math.abs(d) > 8.6) col = mul(BLACK, Math.abs(d) < 9.5 ? 1.35 : 1.05);
  return col;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  const img = g.createImageData(S, S);
  const data = img.data;
  const mask = printMask();
  const put = (px, py, c) => {
    // fine grain, 2 px
    const gr = 1 + (hash(px >> 1, py >> 1, 5) - 0.5) * 0.07 + (hash(px, py, 9) - 0.5) * 0.028;
    const i = (py * S + px) * 4;
    data[i] = c[0] * gr; data[i + 1] = c[1] * gr; data[i + 2] = c[2] * gr; data[i + 3] = 255;
  };
  for (let i = 0; i < data.length; i += 4) { data[i] = ALU[0]; data[i + 1] = ALU[1]; data[i + 2] = ALU[2]; data[i + 3] = 255; }
  const region = (x0, y0, w, h, fn) => {
    for (let py = y0; py < y0 + h; py++)
      for (let px = x0; px < x0 + w; px++) put(px, py, fn(px + 0.5, py + 0.5));
  };
  region(0, 0, S, 186, (px, py) => {
    const x = px / KX - 300, y = 60 - py / 3;
    return surface("front", [x, y, x < -288 ? 13 : (y > 13 && y < 45 ? WEB : 12)], mask, px, py);
  });
  region(0, 190, S, 186, (px, py) => {
    const x = 300 - px / KX, y = 60 - (py - 190) / 3;
    return surface("back", [x, y, x < -288 ? -13 : (y > 13 && y < 45 ? -WEB : -12)], mask, px, py);
  });
  for (const [face, row, h] of [["top", 380, 58], ["bottom", 468, 0], ["ledge", 556, 45]]) {
    region(0, row, S, 84, (px, py) => {
      const x = px / KX - 300, z = (py - row) / 3 - 14;
      let y = h;
      if (face === "ledge" && Math.abs(x) < CUT && Math.abs(z) < WEB) y = FLOOR;
      else if (face === "ledge") y = 14;
      return surface(face, [x, y, z], mask, px, py);
    });
  }
  region(0, 660, 114, 246, (px, py) => surface("end", [288, 60 - (py - 660) / 4, 14 - px / 4], mask, px, py));
  region(130, 660, 114, 246, (px, py) => surface("capEnd", [-300, 60 - (py - 660) / 4, (px - 130) / 4 - 14], mask, px, py));
  region(260, 660, 114, 246, (px, py) => surface("capIn", [-288, 60 - (py - 660) / 4, 14 - (px - 260) / 4], mask, px, py));
  // inside the hollow rails: dim, darker toward the back
  region(PIT.x, PIT.y, PIT.w, PIT.h, (px, py) => {
    const t = (py - PIT.y) / PIT.h;
    return mul(DIM, 1.18 - 0.5 * t + (fbm(px / 9, py / 9, 1) - 0.5) * 0.2);
  });
  // window walls
  for (const [R, gone, cx] of [[HOLE_A, false, -HOLE_X], [HOLE_B, true, HOLE_X]]) {
    region(R.x, R.y - 2, R.w, R.h + 4, (px, py) => {
      const u = (px - R.x) / R.w, v = Math.min(1, Math.max(0, (py - R.y) / R.h));
      const a = Math.PI / 2 + u * Math.PI * 2;
      let col = mul(ALU, 0.72 + 0.2 * Math.abs(v - 0.5) * 2 + (fbm(u * 30, v * 4, cx) - 0.5) * 0.18);
      col = mix(col, GRIME, 0.3 * smooth(0, -1, Math.sin(a)));
      if (gone) {
        // the two seats that held the lost vial
        const seat = Math.min(Math.abs(u), Math.abs(u - 1), Math.abs(u - 0.5));
        col = mix(col, hex(0x6b6555), smooth(0.07, 0.045, seat + (noise(u * 60, v * 9, 2) - 0.5) * 0.02) * 0.85);
      }
      if (cx < 0) col = mix(col, CEMENT, 0.35 * cement([cx + Math.cos(a) * HOLE_R, HOLE_Y + Math.sin(a) * HOLE_R, 0]));
      return col;
    });
  }
  region(MIDV.x, MIDV.y - 3, MIDV.w, MIDV.h + 6, (px, py) =>
    paintVialMid((px - MIDV.x) / MIDV.w * 2 * CUT - CUT, ((py - MIDV.y) / MIDV.h) * Math.PI * 2, mask));
  region(ENDV.x, ENDV.y - 2, ENDV.w, ENDV.h + 4, (px, py) =>
    paintVialEnd(HOLE_Y + END_H - (py - ENDV.y) / ENDV.h * 2 * END_H, (px - ENDV.x) / ENDV.w * Math.PI * 2 - Math.PI));

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry
function builder() {
  const pos = [], nor = [], uv = [];
  const sub = (a, b) => new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // tri with a wanted outward direction; uvs in pixels; optional smooth normals
  const tri = (pts, uvs, out, ns) => {
    const n = sub(pts[1], pts[0]).cross(sub(pts[2], pts[0])).normalize();
    let order = [0, 1, 2];
    if (n.dot(new THREE.Vector3(...out)) < 0) { order = [0, 2, 1]; n.negate(); }
    for (const i of order) {
      pos.push((pts[i][0] + 6) * MM, pts[i][1] * MM, pts[i][2] * MM);
      const m = ns ? ns[i] : [n.x, n.y, n.z];
      nor.push(...m);
      uv.push(uvs[i][0] / S, 1 - uvs[i][1] / S);
    }
  };
  const flat = (pts, face, out) => tri(pts, pts.map(UV[face]), out);
  const quad = (a, b, c, d, face, out) => { flat([a, b, c], face, out); flat([a, c, d], face, out); };
  // flat polygon with holes, on a plane given by the 3D points
  const poly = (contour, holes, axes, face, out) => {
    const v2 = p => new THREE.Vector2(p[axes[0]], p[axes[1]]);
    const all = contour.concat(...holes);
    const faces = THREE.ShapeUtils.triangulateShape(contour.map(v2), holes.map(h => h.map(v2)));
    for (const f of faces) flat(f.map(i => all[i]), face, out);
  };
  const geometry = () => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  };
  return { tri, flat, quad, poly, geometry };
}

const holeRing = cx => Array.from({ length: HOLE_N }, (_, i) => {
  const a = Math.PI / 2 + i / HOLE_N * Math.PI * 2;
  return [cx + Math.cos(a) * HOLE_R, HOLE_Y + Math.sin(a) * HOLE_R];
});

function bar() {
  const B = builder();
  const L = -288, R = 288;

  // web faces, with the two windows right through
  for (const s of [1, -1]) {
    const at = ([x, y]) => [x, y, s * WEB];
    const contour = [[L, 13], [R, 13], [R, 45], [CUT, 45], [CUT, FLOOR], [-CUT, FLOOR], [-CUT, 45], [L, 45]].map(at);
    B.poly(contour, [-HOLE_X, HOLE_X].map(cx => holeRing(cx).map(at)), [0, 1], s > 0 ? "front" : "back", [0, 0, s]);
  }
  // window walls
  for (const [cx, reg] of [[-HOLE_X, HOLE_A], [HOLE_X, HOLE_B]]) {
    const ring = holeRing(cx);
    for (let i = 0; i < HOLE_N; i++) {
      const a = ring[i], b = ring[(i + 1) % HOLE_N];
      const na = [(cx - a[0]) / HOLE_R, (HOLE_Y - a[1]) / HOLE_R, 0];
      const nb = [(cx - b[0]) / HOLE_R, (HOLE_Y - b[1]) / HOLE_R, 0];
      const u0 = reg.x + i / HOLE_N * reg.w, u1 = reg.x + (i + 1) / HOLE_N * reg.w;
      const p = [[a[0], a[1], -WEB], [b[0], b[1], -WEB], [b[0], b[1], WEB], [a[0], a[1], WEB]];
      const t = [[u0, reg.y], [u1, reg.y], [u1, reg.y + reg.h], [u0, reg.y + reg.h]];
      const n = [na, nb, nb, na];
      const out = [na[0] + nb[0], na[1] + nb[1], 0];
      for (const f of [[0, 1, 2], [0, 2, 3]]) B.tri(f.map(k => p[k]), f.map(k => t[k]), out, f.map(k => n[k]));
    }
  }

  // bottom rail
  const strip = (x0, x1, z0, y0, z1, y1, face, out) =>
    B.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1], face, out);
  strip(L, R, -12, 0, 12, 0, "bottom", [0, -1, 0]);
  strip(L, R, 12, 0, 12, 13, "front", [0, 0, 1]);
  strip(L, R, -12, 0, -12, 13, "back", [0, 0, -1]);
  strip(L, R, WEB, 13, 12, 13, "ledge", [0, 1, 0]);
  strip(L, R, -12, 13, -WEB, 13, "ledge", [0, 1, 0]);

  // top rail, in two lengths either side of the middle cutout, top edges bevelled
  for (const [x0, x1] of [[L, -CUT], [CUT, R]]) {
    strip(x0, x1, -10.5, 58, 10.5, 58, "top", [0, 1, 0]);
    strip(x0, x1, 10.5, 58, 12, 56.5, "front", [0, 1, 1]);
    strip(x0, x1, -10.5, 58, -12, 56.5, "back", [0, 1, -1]);
    strip(x0, x1, 12, 45, 12, 56.5, "front", [0, 0, 1]);
    strip(x0, x1, -12, 45, -12, 56.5, "back", [0, 0, -1]);
    strip(x0, x1, WEB, 45, 12, 45, "ledge", [0, -1, 0]);
    strip(x0, x1, -12, 45, -WEB, 45, "ledge", [0, -1, 0]);
  }
  // cutout floor and end walls
  strip(-CUT, CUT, -WEB, FLOOR, WEB, FLOOR, "ledge", [0, 1, 0]);
  for (const s of [-1, 1]) {
    const pts = [[-WEB, FLOOR], [WEB, FLOOR], [WEB, 45], [12, 45], [12, 56.5], [10.5, 58], [-10.5, 58], [-12, 56.5], [-12, 45], [-WEB, 45]]
      .map(([z, y]) => [s * CUT, y, z]);
    // wall of each rail length, facing into the gap; mapped on the plain end patch
    const v2 = pts.map(p => new THREE.Vector2(p[2], p[1]));
    for (const f of THREE.ShapeUtils.triangulateShape(v2, [])) {
      const t = f.map(i => pts[i]);
      B.tri(t, t.map(UV.end), [-s, 0, 0]);
    }
  }

  // right end: cap gone, the hollow extrusion shows
  const at = ([z, y]) => [R, y, z];
  const rails = [
    [[[-WEB, 45], [WEB, 45], [12, 45], [12, 56.5], [10.5, 58], [-10.5, 58], [-12, 56.5], [-12, 45]], 47.6, 55.4],
    [[[-12, 0], [12, 0], [12, 13], [WEB, 13], [-WEB, 13], [-12, 13]], 2.6, 10.4],
  ];
  for (const [outline, y0, y1] of rails) {
    const hole = [[-9.4, y0], [9.4, y0], [9.4, y1], [-9.4, y1]];
    B.poly(outline.map(at), [hole.map(at)], [2, 1], "end", [1, 0, 0]);
    const [a, b, c, d] = hole.map(at);
    const ym = (y0 + y1) / 2, e = [R - 9, ym, -6], f = [R - 9, ym, 6];
    const T = (u, v) => [PIT.x + 3 + u * (PIT.w - 6), PIT.y + 3 + v * (PIT.h - 6)];
    const pit = (pts, uvs) => {
      const mid = pts.reduce((m, p) => [m[0] + p[0] / 3, m[1] + p[1] / 3, m[2] + p[2] / 3], [0, 0, 0]);
      B.tri(pts, uvs, [R - mid[0], ym - mid[1], -mid[2]]);    // face into the hollow
    };
    pit([a, b, f], [T(0, 0.35), T(1, 0.35), T(0.8, 0.9)]);     // floor, catches light
    pit([a, f, e], [T(0, 0.35), T(0.8, 0.9), T(0.2, 0.9)]);
    pit([d, c, f], [T(0, 0), T(1, 0), T(0.8, 0.9)]);
    pit([d, f, e], [T(0, 0), T(0.8, 0.9), T(0.2, 0.9)]);
    pit([b, c, f], [T(0, 0.3), T(0, 0), T(0.6, 1)]);
    pit([a, d, e], [T(1, 0.3), T(1, 0), T(0.4, 1)]);
  }
  B.quad([R, 13, -WEB], [R, 13, WEB], [R, 45, WEB], [R, 45, -WEB], "end", [1, 0, 0]);
  return B.geometry();
}

function cap() {
  const B = builder();
  const prof = [[-288, 0], [-297, 0], [-300, 3.5], [-300, 55.5], [-297, 59], [-288, 59]];
  for (const s of [1, -1]) B.poly(prof.map(([x, y]) => [x, y, s * 13]), [], [0, 1], s > 0 ? "front" : "back", [0, 0, s]);
  const side = (i, face, out) => {
    const a = prof[i], b = prof[i + 1];
    B.quad([a[0], a[1], -13], [b[0], b[1], -13], [b[0], b[1], 13], [a[0], a[1], 13], face, out);
  };
  side(0, "bottom", [0, -1, 0]);
  side(1, "bottom", [-1, -1, 0]);
  side(2, "capEnd", [-1, 0, 0]);
  side(3, "top", [-1, 1, 0]);
  side(4, "top", [0, 1, 0]);
  B.quad([-288, 0, -13], [-288, 0, 13], [-288, 59, 13], [-288, 59, -13], "capIn", [1, 0, 0]);
  return B.geometry();
}

// the curved middle vial: a bowed six-sided tube held at both ends
function vialMiddle() {
  const B = builder(), N = 6;
  const point = (i, k) => {
    const a = k / N * Math.PI * 2;
    return {
      p: [VIAL_X[i], VIAL_Y[i] + Math.sin(a) * VIAL_R[i], Math.cos(a) * VIAL_R[i]],
      n: [0, Math.sin(a), Math.cos(a)],
      t: [MIDV.x + (VIAL_X[i] + CUT) / (2 * CUT) * MIDV.w, MIDV.y + k / N * MIDV.h],
    };
  };
  for (let i = 0; i < VIAL_X.length - 1; i++)
    for (let k = 0; k < N; k++) {
      const q = [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)];
      for (const f of [[0, 1, 2], [0, 2, 3]]) {
        const v = f.map(j => q[j]);
        B.tri(v.map(o => o.p), v.map(o => o.t), [0, q[0].n[1] + q[3].n[1], q[0].n[2] + q[3].n[2]], v.map(o => o.n));
      }
    }
  return B.geometry();
}

// the plumb vial that is still in the left window
function vialEnd() {
  const B = builder(), N = 6;
  const point = (k, top) => {
    const a = k / N * Math.PI * 2 - Math.PI;
    return {
      p: [-HOLE_X + Math.sin(a) * END_R, HOLE_Y + (top ? END_H : -END_H), Math.cos(a) * END_R],
      n: [Math.sin(a), 0, Math.cos(a)],
      t: [ENDV.x + k / N * ENDV.w, ENDV.y + (top ? 0 : ENDV.h)],
    };
  };
  for (let k = 0; k < N; k++) {
    const q = [point(k, false), point(k + 1, false), point(k + 1, true), point(k, true)];
    for (const f of [[0, 1, 2], [0, 2, 3]]) {
      const v = f.map(j => q[j]);
      B.tri(v.map(o => o.p), v.map(o => o.t), [q[0].n[0] + q[1].n[0], 0, q[0].n[2] + q[1].n[2]], v.map(o => o.n));
    }
  }
  return B.geometry();
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.64, metalness: 0.28 });
  const group = new THREE.Group();
  group.name = "level";
  for (const [name, geo] of [["body", bar()], ["cap", cap()], ["vial_middle", vialMiddle()], ["vial_end", vialEnd()]]) {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
