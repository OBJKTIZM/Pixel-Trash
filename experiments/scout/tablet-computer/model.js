// Tablet computer, lying face up on its back. Junk from an empty office.
// Long side along X (245 mm), short side along Z (175 mm), 9 mm thick.
// Button on the +X border, dried mud on the -X end, broken and dented at the +X +Z corner.
import * as THREE from "three";

const MM = 0.001;
const HW = 122.5, HD = 87.5, R = 15; // half width, half depth, corner radius (mm)
const TEX = 512, TOP_H = 366;        // top face fills 512 x 366 of the sheet

// ---------- outline ----------
// Goes from +X round to +Z, -X, -Z. t = corner number + 0..0.5 round the corner,
// and 0.5..1 is the straight run after it.
// third number: how far that point of the rim is pushed down
const DENT = [[122.5, 52], [121.6, 66.5], [114.2, 71.4, 1.7], [109.8, 76.2, 1.9], [107.4, 84.6, 0.3], [95, 87.5]];
const CENTRES = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * (HW - R), b * (HD - R)]);

function outline(segs) {
  const pts = [];
  for (let k = 0; k < 4; k++) {
    if (k === 0) {
      DENT.forEach((p, i) => pts.push({ x: p[0], z: p[1], t: (0.5 * i) / (DENT.length - 1), dent: i, drop: p[2] || 0 }));
    } else {
      for (let i = 0; i <= segs; i++) {
        const a = ((k + i / segs) * Math.PI) / 2;
        const nx = Math.cos(a), nz = Math.sin(a);
        pts.push({
          x: CENTRES[k][0] + R * nx, z: CENTRES[k][1] + R * nz,
          nx, nz, m: 1, t: k + (0.5 * i) / segs,
        });
      }
    }
  }
  // normals and mitre for the dented corner, from its neighbouring edges
  const n = pts.length;
  for (let i = 0; i < DENT.length; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const e = (u, v) => { const l = Math.hypot(v.x - u.x, v.z - u.z); return [(v.z - u.z) / l, -(v.x - u.x) / l]; };
    const n1 = e(a, p), n2 = e(p, b);
    let nx = n1[0] + n2[0], nz = n1[1] + n2[1];
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    p.nx = nx; p.nz = nz;
    p.m = 1 / (nx * n1[0] + nz * n1[1]);
  }
  // the hidden foot ring needs fewer points in the dent
  return segs < 3 ? pts.filter((p) => p.dent === undefined || [0, 2, 5].includes(p.dent)) : pts;
}
const at = (p, inset) => [p.x - p.nx * p.m * inset, p.z - p.nz * p.m * inset];

// ---------- paint helpers ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, s) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => (noise(x, y, s) * 4 + noise(x * 2.1, y * 2.1, s + 1) * 2 + noise(x * 4.3, y * 4.3, s + 2)) / 7;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, to, a) => { for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * a; };

function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
function poly(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
}

// ---------- the sheet ----------
const PX = TEX / (HW * 2);
const P = (x, z) => [(x + HW) * PX, (z + HD) * PX]; // top face, mm -> pixel

// jagged edge of the missing piece of glass, from the front edge to the right edge
const BREAK = [[34, 90], [39, 84.5], [52, 76], [53.5, 70], [57, 71], [73, 55], [79, 56.5],
  [83, 53], [85, 46], [97, 39], [99, 34.5], [112, 30], [114, 25], [125, 17]];

function paintTop(g, rim) {
  const rand = rng(11);
  g.save();
  g.beginPath(); g.rect(0, 0, TEX, TOP_H); g.clip();

  // silver lip, then the black glass inside it
  g.fillStyle = "#94979a"; g.fillRect(0, 0, TEX, TOP_H);
  const lip = rim.map((p) => P(...at(p, 1.4 + 1.7)));
  g.fillStyle = "#060708"; poly(g, lip); g.fill();
  g.save(); poly(g, lip); g.clip();

  // the screen, switched off
  const [sx, sy] = P(-98, -73), [ex, ey] = P(98, 73);
  g.fillStyle = "#11181a"; g.fillRect(sx, sy, ex - sx, ey - sy);
  g.strokeStyle = "rgba(0,0,0,0.7)"; g.lineWidth = 1.4; g.strokeRect(sx, sy, ex - sx, ey - sy);

  // the one round button
  const [bx, by] = P(109.5, 0), br = 7.6 * PX;
  g.fillStyle = "#1a1c1e"; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill();
  const ring = g.createLinearGradient(bx, by - br, bx, by + br);
  ring.addColorStop(0, "#a3a7a8"); ring.addColorStop(1, "#54585a");
  g.strokeStyle = ring; g.lineWidth = 2.6; g.beginPath(); g.arc(bx, by, br - 1, 0, 7); g.stroke();
  g.strokeStyle = "rgba(0,0,0,0.8)"; g.lineWidth = 1.2; g.beginPath(); g.arc(bx, by, br - 3, 0, 7); g.stroke();
  g.strokeStyle = "rgba(120,126,128,0.55)"; g.lineWidth = 1.6; g.beginPath(); g.arc(bx, by, br * 0.3, 0, 7); g.stroke();
  dab(g, bx + 1, by + 6, br * 0.9, "132,126,112", 0.22);

  // camera
  const [cx, cy] = P(-110.5, 0);
  g.fillStyle = "#2b3034"; g.beginPath(); g.arc(cx, cy, 4.6, 0, 7); g.fill();
  g.fillStyle = "#07080a"; g.beginPath(); g.arc(cx, cy, 2.8, 0, 7); g.fill();

  // missing glass: the dull grey layer underneath
  const edge = BREAK.map((p) => P(...p));
  const hole = [...edge, P(140, 17), P(140, 100), P(34, 100)];
  g.save(); poly(g, hole); g.clip();
  g.fillStyle = "#6d6f6b"; g.fillRect(0, 0, TEX, TOP_H);
  g.fillStyle = "#626769"; g.fillRect(sx, sy, ex - sx, ey - sy);
  g.strokeStyle = "rgba(44,46,44,0.22)"; g.lineWidth = 3; g.strokeRect(sx, sy, ex - sx, ey - sy);
  g.strokeStyle = "rgba(170,172,162,0.08)"; g.lineWidth = 1; g.strokeRect(sx + 1.5, sy + 1.5, ex - sx - 3, ey - sy - 3);
  for (let i = 0; i < 260; i++) {
    const x = P(34, 0)[0] + rand() * 190, y = P(0, 17)[1] + rand() * 150;
    dab(g, x, y, 3 + rand() * 11, rand() < 0.6 ? "66,62,52" : "160,160,150", 0.07 + rand() * 0.07);
  }
  // shadow cast under the broken edge
  g.lineJoin = "round";
  for (const [w, a] of [[14, 0.1], [8, 0.16], [4, 0.3]]) {
    g.strokeStyle = `rgba(20,22,22,${a})`; g.lineWidth = w;
    g.beginPath(); edge.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
  }
  g.restore();

  // thickness of the broken glass catching the light, uneven along the break
  for (let i = 0; i < edge.length - 1; i++) {
    g.strokeStyle = `rgba(132,152,148,${0.25 + rand() * 0.45})`;
    g.lineWidth = 0.9 + rand() * 1.3;
    g.beginPath(); g.moveTo(edge[i][0], edge[i][1]); g.lineTo(edge[i + 1][0], edge[i + 1][1]); g.stroke();
  }

  // hairline cracks running away from the broken corner, thinning to nothing
  const crack = (pts, w, a) => {
    const q = [];
    for (let i = 0; i < pts.length - 1; i++) {
      for (let j = 0; j < 8; j++) {
        const f = j / 8;
        q.push(P(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f + (rand() - 0.5) * 0.7,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + (rand() - 0.5) * 0.7));
      }
    }
    for (let i = 0; i < q.length - 1; i++) {
      const k = 1 - i / q.length;
      g.strokeStyle = `rgba(150,166,167,${a * Math.pow(k, 0.55)})`;
      g.lineWidth = 0.35 + w * k;
      g.beginPath(); g.moveTo(q[i][0], q[i][1]); g.lineTo(q[i + 1][0], q[i + 1][1]); g.stroke();
    }
  };
  crack([[52, 76], [31, 70], [14, 68], [-9, 59], [-34, 56]], 1.7, 0.85);
  crack([[73, 55], [58, 40], [51, 25], [34, 9], [27, -10]], 1.6, 0.85);
  crack([[97, 39], [92, 17], [93, 2], [84, -22], [83, -46]], 1.5, 0.8);
  crack([[51, 25], [33, 24], [16, 17]], 0.8, 0.6);
  crack([[14, 68], [4, 74], [-10, 77]], 0.6, 0.5);
  g.restore(); // lip clip
  g.restore();

  // unevenness, grain, dust haze and dried mud, pixel by pixel
  const img = g.getImageData(0, 0, TEX, TOP_H), d = img.data;
  for (let y = 0; y < TOP_H; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      const c = [d[i], d[i + 1], d[i + 2]];
      const X = x / PX - HW, Z = y / PX - HD;
      const uneven = (fbm(X / 34, Z / 34, 3) - 0.5) * 8;
      const grain = (noise(x / 1.6, y / 1.6, 7) - 0.5) * 6 + (hash(x, y, 9) - 0.5) * 3;
      for (let k = 0; k < 3; k++) c[k] += uneven + grain;

      // dust: heaviest along the near edge, a little in the far-left corner
      const wob = (fbm(X / 19, Z / 19, 21) - 0.5) * 34;
      let dust = smooth(38, 88, Z + wob) * 0.27;
      dust = Math.max(dust, smooth(70, 135, -X * 0.55 - Z + wob) * 0.14);
      dust *= 0.65 + fbm(X / 6, Z / 6, 25) * 0.7;
      mix(c, [128, 131, 128], dust);

      // mud film along the -X end, soft ragged reach, a darker dried tide at its limit
      const from = X + HW;
      const reach = 16 + fbm(Z / 31, 0.3, 41) * 46 + (fbm(X / 11, Z / 11, 43) - 0.5) * 30;
      const s = reach - from;
      if (s > -7) {
        const body = smooth(-6, 10, s);
        const thick = smooth(2, 38, s);
        const blot = fbm(X / 7, Z / 7, 47);
        const tone = fbm(X / 15, Z / 15, 49);
        const mud = [84 + tone * 52, 73 + tone * 47, 58 + tone * 40];
        const gm = (noise(x / 2, y / 2, 51) - 0.5) * 20;
        for (let k = 0; k < 3; k++) mud[k] += gm;
        mix(c, mud, body * Math.min(0.96, 0.46 + thick * 0.46 + (blot - 0.5) * (0.95 - thick * 0.5)));
        const tide = Math.exp(-((s - 3) * (s - 3)) / 14) * smooth(0.35, 0.7, fbm(Z / 13, X / 13, 53));
        mix(c, [58, 49, 38], tide * 0.55);
      }
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2];
    }
  }
  g.putImageData(img, 0, 0);

  // a few dried splashes just past the mud
  for (let i = 0; i < 90; i++) {
    const z = (rand() - 0.5) * 165;
    const reach = 16 + fbm(z / 31, 0.3, 41) * 46;
    const [x, y] = P(-HW + reach + rand() * rand() * 14 - 3, z);
    dab(g, x, y, 1.5 + rand() * 3.5, "104,92,74", 0.18 + rand() * 0.22);
  }
}

// dull silver: base, soft unevenness, fine grain
function metal(g, x0, y0, w, h, seed) {
  const img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const v = (fbm(x / 34, y / 22, seed) - 0.5) * 30 + (noise(x / 1.6, y / 1.6, seed + 5) - 0.5) * 13;
      d[i] = 146 + v; d[i + 1] = 148 + v; d[i + 2] = 149 + v; d[i + 3] = 255;
    }
  }
  g.putImageData(img, x0, y0);
}

const BACK = { x: 0, y: 368, w: 196, h: 140, s: 0.8 };
const SIDE = { x: 198, y: 369, w: 314, h: 26, gap: 35, su: 1.25, sv: 1.9 };

function paintBack(g) {
  const rand = rng(23), { x, y, w, h, s } = BACK;
  g.save(); g.beginPath(); g.rect(x, y, w, h + 4); g.clip();
  metal(g, x, y, w, h + 4, 61);
  // seen with the tablet turned over: the +X end is on the left here
  const Q = (X, Z) => [x + (HW - X) * s, y + (Z + HD) * s];
  g.fillStyle = "rgba(60,64,68,0.4)";
  g.fillRect(x, y + 10, w, 4);
  g.fillStyle = "rgba(215,216,214,0.35)"; g.fillRect(x, y + 14, w, 1);
  const [lx, ly] = Q(98, -62);
  g.fillStyle = "#676b6e"; g.beginPath(); g.arc(lx, ly, 7, 0, 7); g.fill();
  g.fillStyle = "#121417"; g.beginPath(); g.arc(lx, ly, 4.5, 0, 7); g.fill();
  g.textAlign = "center"; g.fillStyle = "rgba(62,66,70,0.85)";
  g.font = "bold 15px sans-serif"; g.fillText("ORVANE", x + w / 2, y + 68);
  g.font = "8px sans-serif"; g.fillText("SLATE 10   32 GB", x + w / 2, y + 110);
  g.fillText("MODEL OS-104   5V 2A", x + w / 2, y + 121);
  for (let i = 0; i < 240; i++) { // mud at the -X end
    const Z = (rand() - 0.5) * 175;
    const [px, py] = Q(-HW + rand() * rand() * (14 + fbm(Z / 25, 2, 63) * 34), Z);
    dab(g, px, py, 2 + rand() * 7, "98,86,68", 0.14 + rand() * 0.16);
  }
  for (let i = 0; i < 120; i++) { // wear at the dented corner
    const [px, py] = Q(HW - rand() * rand() * 40, HD - rand() * rand() * 36);
    dab(g, px, py, 1.5 + rand() * 4, rand() < 0.6 ? "72,70,66" : "196,196,190", 0.2);
  }
  g.restore();
}

// side strips: 0 front (+Z), 1 left (-X), 2 back (-Z), 3 right (+X)
// across the strip: bottom of the profile at the bottom of the row
function paintSides(g) {
  const rand = rng(37);
  const mid = SIDE.x + SIDE.w / 2;
  for (let side = 0; side < 4; side++) {
    const y0 = SIDE.y + side * SIDE.gap - 1, h = SIDE.h + 3;
    g.save(); g.beginPath(); g.rect(SIDE.x, y0, SIDE.w, h); g.clip();
    metal(g, SIDE.x, y0, SIDE.w, h, 71 + side);
    const V = (mm) => SIDE.y + side * SIDE.gap + SIDE.h - mm * SIDE.sv; // mm up the profile
    const U = (a) => mid + a * SIDE.su;
    g.fillStyle = "rgba(40,42,44,0.28)"; g.fillRect(SIDE.x, V(7.8), SIDE.w, 1.2);   // lower bevel fold
    g.fillStyle = "rgba(228,229,226,0.5)"; g.fillRect(SIDE.x, V(11.6), SIDE.w, 2);   // bright chamfer
    const half = side % 2 ? HD : HW;
    const slot = (a, len, mm, tall) => {
      g.fillStyle = "#2a2c2e"; g.beginPath(); g.roundRect(U(a - len / 2), V(mm + tall / 2), len * SIDE.su, tall * SIDE.sv, 2); g.fill();
      g.fillStyle = "rgba(232,232,228,0.6)"; g.fillRect(U(a - len / 2) + 1, V(mm - tall / 2), len * SIDE.su - 2, 1.2);
    };
    if (side === 3) { // charging socket and speaker holes
      slot(0, 13, 8.8, 2.4);
      for (let i = 0; i < 5; i++) { slot(17 + i * 4.4, 2, 8.8, 1.6); slot(-17 - i * 4.4, 2, 8.8, 1.6); }
    }
    if (side === 2) { slot(-72, 16, 9, 1.8); slot(-52, 16, 9, 1.8); slot(88, 13, 9, 1.8); }
    // scuffs, gathered toward the ends of each run
    for (let i = 0; i < 130; i++) {
      const end = rand() < 0.5 ? -1 : 1;
      const a = end * (half - rand() * rand() * half * 0.75);
      const x = U(a), y = V(3 + rand() * rand() * 9);
      g.save(); g.translate(x, y); g.scale(2.4, 1);
      dab(g, 0, 0, 0.8 + rand() * 2.4, rand() < 0.55 ? "62,60,56" : "222,222,216", 0.2 + rand() * 0.3);
      g.restore();
    }
    // mud: all along the left end, and where front and back meet it
    for (let i = 0; i < (side === 1 ? 420 : side === 3 ? 0 : 110); i++) {
      let a;
      if (side === 1) a = (rand() - 0.5) * HD * 2;
      else a = (side === 0 ? -1 : 1) * (HW - rand() * rand() * 48); // back row runs toward -X
      dab(g, U(a), V(rand() * 12), 1.5 + rand() * 5, rand() < 0.7 ? "98,85,66" : "68,58,44", 0.18 + rand() * 0.2);
    }
    // bare scraped metal and grime where the corner is dented
    if (side === 0 || side === 3) {
      const a0 = side === 0 ? HW - 9 : -(HD - 13); // right row runs from +Z to -Z
      for (let i = 0; i < 110; i++) {
        const a = a0 + (rand() - 0.5) * (rand() * 30);
        dab(g, U(a), V(2 + rand() * 10), 1 + rand() * 3.5, rand() < 0.55 ? "52,50,46" : "226,226,218", 0.25 + rand() * 0.3);
      }
    }
    g.restore();
  }
}

// ---------- geometry ----------
class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c) {
    for (const v of [a, b, c]) {
      this.p.push(v.p[0] * MM, v.p[1] * MM, v.p[2] * MM);
      this.n.push(...v.n);
      this.u.push(v.uv[0] / TEX, 1 - v.uv[1] / TEX);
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

// side of the tablet a stretch of rim belongs to
function sideOf(t) {
  const k = Math.floor(t) % 4, f = t - Math.floor(t);
  const after = [0, 1, 2, 3], before = [3, 0, 1, 2];
  return f < 0.25 ? before[k] : after[k];
}
const along = [(x) => x, (x, z) => z, (x) => -x, (x, z) => -z];

export default function make() {
  const top = outline(3), foot = outline(2);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#909294"; g.fillRect(0, 0, TEX, TEX);
  paintTop(g, top);
  paintBack(g);
  paintSides(g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  // rings of the rim: inset, height, distance up the profile (all mm)
  const RINGS = [
    { pts: foot, inset: 6, y: 0, v: 0, sink: 0 },
    { pts: top, inset: 0, y: 4.8, v: 7.7, sink: 0 },
    { pts: top, inset: 0, y: 7.6, v: 10.5, sink: 0.8 },
    { pts: top, inset: 1.4, y: 9, v: 12.5, sink: 1 },
  ];
  const body = new Builder();
  for (let r = 0; r < 3; r++) {
    const A = RINGS[r], B = RINGS[r + 1];
    // slope of this band, for the normals
    const out = B.y - A.y, up = A.inset - B.inset;
    const l = Math.hypot(out, up), co = out / l, su = up / l;
    const vert = (ring, q, side) => {
      const [x, z] = at(q, ring.inset);
      return {
        p: [x, ring.y - (q.drop || 0) * ring.sink, z],
        n: [q.nx * co, su, q.nz * co],
        uv: [SIDE.x + SIDE.w / 2 + along[side](x, z) * SIDE.su, SIDE.y + side * SIDE.gap + SIDE.h - ring.v * SIDE.sv],
      };
    };
    // zip two rings together, even when the lower one has fewer points
    const na = A.pts.length, nb = B.pts.length;
    const ta = (i) => A.pts[i % na].t + (i >= na ? 4 : 0);
    const tb = (j) => B.pts[j % nb].t + (j >= nb ? 4 : 0);
    let i = 0, j = 0;
    while (i < na || j < nb) {
      const stepA = i < na && (j >= nb || ta(i + 1) <= tb(j + 1) + 1e-6);
      const a0 = A.pts[i % na], b0 = B.pts[j % nb];
      if (stepA) {
        const s = sideOf((ta(i) + ta(i + 1)) / 2);
        body.tri(vert(A, a0, s), vert(B, b0, s), vert(A, A.pts[(i + 1) % na], s));
        i++;
      } else {
        const s = sideOf((tb(j) + tb(j + 1)) / 2);
        body.tri(vert(A, a0, s), vert(B, b0, s), vert(B, B.pts[(j + 1) % nb], s));
        j++;
      }
    }
  }

  // flat faces: the back it rests on, and the glass
  const flat = (builder, ring, ny, uvOf) => {
    const pts = ring.pts.map((q) => new THREE.Vector2(...at(q, ring.inset)));
    const drop = ring.pts.map((q) => (q.drop || 0) * ring.sink);
    for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) {
      const [a, b, c] = f.map((k) => Object.assign(pts[k], { sunk: drop[k] }));
      // counter-clockwise in (x, z) faces -Y
      const ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
      const order = ccw === ny < 0 ? [a, b, c] : [a, c, b];
      builder.tri(...order.map((v) => ({ p: [v.x, ring.y - v.sunk, v.y], n: [0, ny, 0], uv: uvOf(v.x, v.y) })));
    }
  };
  flat(body, RINGS[0], -1, (x, z) => [BACK.x + (HW - x) * BACK.s, BACK.y + (z + HD) * BACK.s]);
  const glass = new Builder();
  flat(glass, RINGS[3], 1, (x, z) => P(x, z));

  const group = new THREE.Group();
  group.name = "tablet computer";
  const shell = new THREE.Mesh(body.geometry(),
    new THREE.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0.45 }));
  shell.name = "body";
  const screen = new THREE.Mesh(glass.geometry(),
    new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.0 }));
  screen.name = "glass";
  group.add(shell, screen);
  return group;
}
