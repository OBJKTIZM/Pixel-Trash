import * as THREE from "three";

// Junk spice rack: a small pine wall rack, down off its nail and standing on its end boards.
// Built in millimetres, scaled to metres at the end.

const TEX = 1024;
const BOARD_IN = 153, BOARD_OUT = 165;          // inner and outer face of each end board
const BACK = -35, SHELF_FRONT = 32;
const SHELVES = [[34, 44], [158, 168]];          // bottom and top of each shelf

// ---------------------------------------------------------------- noise
function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 17, y * 2.13 + 5) * 0.3 + noise(x * 4.7 + 3, y * 4.7 + 41) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// ---------------------------------------------------------------- atlas
function makeAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#6e4232";
  ctx.fillRect(0, 0, TEX, TEX);
  const sky = new Int32Array(TEX);
  const PAD = 4;
  // a region covers wmm x hmm millimetres at s pixels per millimetre
  function region(wmm, hmm, s) {
    const w = Math.ceil(wmm * s), h = Math.ceil(hmm * s);
    const W = w + PAD * 2, H = h + PAD * 2;
    let bx = -1, by = Infinity;
    for (let x = 0; x + W <= TEX; x += 2) {
      let y = 0;
      for (let i = x; i < x + W && y < by; i++) if (sky[i] > y) y = sky[i];
      if (y < by) { by = y; bx = x; }
    }
    if (bx < 0 || by + H > TEX) throw new Error("atlas full");
    sky.fill(by + H, bx, bx + W);
    return { x: bx + PAD, y: by + PAD, w, h, s, wmm, hmm, pad: PAD };
  }
  // colour every pixel (and the padding) from millimetre coordinates
  function fill(r, fn) {
    const p = r.pad, img = ctx.createImageData(r.w + p * 2, r.h + p * 2), d = img.data;
    for (let j = 0; j < img.height; j++) for (let i = 0; i < img.width; i++) {
      const c = fn(clamp((i - p + 0.5) / r.s, 0, r.wmm), clamp((j - p + 0.5) / r.s, 0, r.hmm));
      const g = 1 + (hash(i + r.x * 7, j + r.y * 13) - 0.5) * 0.075;
      const k = (j * img.width + i) * 4;
      d[k] = c[0] * g; d[k + 1] = c[1] * g; d[k + 2] = c[2] * g; d[k + 3] = 255;
    }
    ctx.putImageData(img, r.x - p, r.y - p);
  }
  // uv of a point given in region millimetres
  const uv = (r, u, v) => [(r.x + u * r.s) / TEX, 1 - (r.y + v * r.s) / TEX];
  return { canvas, ctx, region, fill, uv };
}

// ---------------------------------------------------------------- materials of paint
const PINE = [112, 63, 46];
const PALE = [160, 130, 106];
const DUST = [140, 130, 112];

// stained pine: `along` runs with the grain, `across` over it, both in mm
function pine(along, across, seed) {
  let k = 1 + (fbm(along * 0.018 + seed, across * 0.045) - 0.5) * 0.24;
  const wander = noise(along * 0.012 + seed * 3, across * 0.03) * 7;
  const line = noise((across + wander) * 0.33 + seed * 11, along * 0.004);
  k *= 1 - smooth(0.6, 0.85, line) * 0.13;
  k *= 1 + (noise((across + wander) * 1.3 + seed, along * 0.05) - 0.5) * 0.08;
  const c = shade(PINE, k);
  return mix(c, [104, 74, 58], smooth(0.45, 0.75, fbm(along * 0.011 + 9, across * 0.02 + seed)) * 0.35);
}
// sun bleach: `d` is how far inside the bleached strip this point is, in mm
function bleach(c, d, a, b) {
  const t = smooth(-7, 7, d + (fbm(a * 0.07, b * 0.07) - 0.5) * 20 + (noise(a * 0.3, b * 0.3) - 0.5) * 5);
  if (t <= 0) return c;
  const grey = (c[0] + c[1] + c[2]) / 3;
  const faded = mix(PALE, shade(PALE, grey / 82), 0.75);
  return mix(c, faded, t * (0.62 + 0.25 * fbm(a * 0.05 + 31, b * 0.02)));
}

// ---------------------------------------------------------------- geometry
class Mesher {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // one triangle; wound so that it faces `out`
  tri(a, b, c, ua, ub, uc, out, normals) {
    const e1 = new THREE.Vector3().subVectors(b, a), e2 = new THREE.Vector3().subVectors(c, a);
    const face = e1.cross(e2).normalize();
    if (face.dot(out) < 0) {
      [b, c] = [c, b]; [ub, uc] = [uc, ub]; face.negate();
      if (normals) normals = [normals[0], normals[2], normals[1]];
    }
    [[a, ua, 0], [b, ub, 1], [c, uc, 2]].forEach(([v, u, i]) => {
      this.p.push(v.x, v.y, v.z);
      const m = normals ? normals[i] : face;
      this.n.push(m.x, m.y, m.z);
      this.t.push(u[0], u[1]);
    });
  }
  quad(a, b, c, d, ua, ub, uc, ud, out, na) {
    this.tri(a, b, c, ua, ub, uc, out, na && [na[0], na[1], na[2]]);
    this.tri(a, c, d, ua, uc, ud, out, na && [na[0], na[2], na[3]]);
  }
  mesh(material, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((v) => v / 1000), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default function make() {
  const A = makeAtlas();
  const { ctx } = A;

  // ------------------------------------------------ regions (large first)
  const S = 1.8;
  const jarSpec = [
    // name, body height, contents colour, how full
    { name: "CUMIN", h: 58, stuff: [128, 94, 54], fill: 0.42 },
    { name: "THYME", h: 52, stuff: [98, 100, 68], fill: 0.62 },
    { name: "PAPRIKA", h: 62, stuff: [134, 62, 40], fill: 0.3 },
    { name: "NUTMEG", h: 52, stuff: [110, 78, 56], fill: 0.2 },
    { name: "BAY LEAF", h: 58, stuff: [112, 112, 74], fill: 0.5 },
  ];
  const R = 25, LID_R = 19.5, SHOULDER = 9, LID_H = 13, PERI = R * 6;
  const shelfTop = [A.region(306, 67, 1.9), A.region(306, 67, 1.9)];
  const shelfFront = [A.region(306, 10, 2), A.region(306, 10, 2)];
  const railReg = [A.region(306, 10, 2), A.region(306, 10, 2)];
  const jarBody = jarSpec.map((j) => A.region(PERI, j.h + SHOULDER, 2.2));
  const endOut = [A.region(70, 282, S), A.region(70, 282, S)];   // left, right
  const endIn = [A.region(70, 282, 1.3), A.region(70, 282, 1.3)];
  const shelfUnder = A.region(306, 67, 1);
  const lidSide = jarSpec.map(() => A.region(LID_R * 2 * Math.PI, LID_H, 2.2));
  const lidTop = jarSpec.map(() => A.region(LID_R * 2, LID_R * 2, 2.2));
  const shelfBack = A.region(306, 10, 1.3);
  const edgeReg = [A.region(100, 12, 2), A.region(100, 12, 2)];
  const jarFoot = A.region(50, 50, 1.2);
  const rawWood = A.region(16, 14, 2);

  // ------------------------------------------------ paint: end boards (u = z + 35, v = 282 - y)
  const nails = [[-12, 39], [16, 39], [-12, 163], [16, 163], [29, 64], [29, 188], [-22, 212]];
  function paintEnd(r, side, inner) {
    A.fill(r, (u, v) => {
      const z = u - 35, y = 282 - v;
      let c = pine(y, z, side * 4 + (inner ? 2 : 0) + 1);
      if (inner) {
        // dust and shade where the shelves meet the board
        for (const [, top] of SHELVES) {
          const d = y - top;
          if (d >= 0) c = mix(c, DUST, clamp(1 - d / (3 + 7 * fbm(z * 0.12, top))) * 0.55);
        }
      }
      if (side === 0) c = bleach(c, inner ? z - 16 : z - 6 - (y > 205 ? (y - 205) * -0.45 : 0), y, z);
      return c;
    });
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    const X = (z) => r.x + (z + 35) * r.s, Y = (y) => r.y + (282 - y) * r.s;
    if (!inner) for (const [z, y] of nails) {
      const x = X(z), yy = Y(y), k = r.s;
      let g = ctx.createRadialGradient(x, yy + k, 0, x, yy + k, 4.5 * k);
      g.addColorStop(0, "rgba(54,32,22,0.45)"); g.addColorStop(1, "rgba(54,32,22,0)");
      ctx.fillStyle = g; ctx.fillRect(x - 6 * k, yy - 6 * k, 12 * k, 12 * k);
      ctx.fillStyle = "#4e423a"; ctx.beginPath(); ctx.arc(x, yy, 2.1 * k, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(168,154,138,0.6)"; ctx.beginPath(); ctx.arc(x - 0.5 * k, yy - 0.6 * k, 1.1 * k, 0, 7); ctx.fill();
    }
    if (side === 1) {
      // the sprung lip keeps a dark edge all the way down to where the wood still holds
      for (let q = 0; q <= 1; q += 0.008) {
        const z = -14.5 + (-22.2 + 14.5) * q + 0.7, y = 272 + (214 - 272) * q;
        ctx.fillStyle = `rgba(40,20,14,${0.45 + 0.45 * q})`;
        ctx.fillRect(X(z) - r.s * 0.7, Y(y), r.s * 1.5, 2);
      }
      // the split runs on from the open notch, through the nail, thinning to nothing
      const path = [[-22.2, 216], [-23.4, 206], [-21.8, 194], [-23, 180], [-21.6, 164], [-22, 146]];
      for (let i = 0; i < path.length - 1; i++) for (let q = 0; q < 1; q += 0.04) {
        const t = (i + q) / (path.length - 1);
        const z = path[i][0] + (path[i + 1][0] - path[i][0]) * q + (noise(t * 40, 3) - 0.5) * 0.7;
        const y = path[i][1] + (path[i + 1][1] - path[i][1]) * q;
        const w = (1 - t) * 2.2 * r.s + 0.3;
        ctx.fillStyle = `rgba(40,20,14,${0.9 - t * 0.5})`;
        ctx.fillRect(X(z) - w / 2, Y(y), w, 2);
        ctx.fillStyle = `rgba(206,150,108,${0.55 * (1 - t)})`;
        ctx.fillRect(X(z) + w / 2, Y(y), 1.4, 2);
      }
    }
    ctx.restore();
  }
  for (const side of [0, 1]) { paintEnd(endOut[side], side, false); paintEnd(endIn[side], side, true); }

  A.fill(edgeReg[0], (u, v) => bleach(shade(pine(u, v, 21), 1.04), 12, u, v));
  A.fill(edgeReg[1], (u, v) => shade(pine(u, v, 23), 1.04));

  // ------------------------------------------------ paint: shelves (u = x + 153)
  // where jars stand now, and one clean round where a jar stood for years
  const jarPlace = [
    { shelf: 1, x: -108, z: -7, yaw: 0.16 },
    { shelf: 0, x: -102, z: -6, yaw: -0.22 },
    { shelf: 1, x: -50, z: -9, yaw: -0.1 },
    { shelf: 0, x: -12, z: -7, lying: true },
    { shelf: 1, x: 84, z: -5, yaw: -0.34 },
  ];
  const ghosts = [[{ x: 100, z: -6, r: 22 }], [{ x: 24, z: -5, r: 22 }]];
  shelfTop.forEach((r, i) => {
    A.fill(r, (u, v) => {
      const x = u - 153, z = v - 35;
      let c = pine(x, z, 31 + i * 5);
      c = bleach(c, -101 - x, x, z);
      let d = 0.5 + (fbm(x * 0.035 + i * 9, z * 0.06) - 0.5) * 0.4 + (noise(x * 0.4, z * 0.4) - 0.5) * 0.12;
      d += clamp(1 - (z + 35) / 20) * 0.34 + clamp(1 - (153 - Math.abs(x)) / 24) * 0.3;
      d -= clamp((z - 22) / 10) * 0.3;
      for (const g of ghosts[i]) d -= (1 - smooth(-2, 2, Math.hypot(x - g.x, z - g.z) - g.r + (fbm(x * 0.15, z * 0.15) - 0.5) * 5)) * 0.27;
      for (const j of jarPlace) if (j.shelf === i && !j.lying)
        d -= (1 - smooth(-2, 3, Math.hypot(x - j.x, z - j.z) - 22)) * 0.25;
      return mix(c, DUST, clamp(d) * 0.86);
    });
  });
  A.fill(shelfUnder, (u, v) => shade(pine(u - 153, v, 47), 0.9));
  shelfFront.forEach((r, i) => A.fill(r, (u, v) => {
    const x = u - 153;
    let c = bleach(shade(pine(x, v, 51 + i), 1.05), -103 - x, x, v);
    // a soft rounded arris, and dust just caught on top of it
    c = shade(c, 1 + clamp(1 - v / 2) * 0.16 - clamp((v - 8) / 2) * 0.22);
    return mix(c, DUST, clamp(1 - v / (1 + 2.2 * fbm(x * 0.1, i))) * 0.55);
  }));
  A.fill(shelfBack, (u, v) => shade(pine(u, v, 57), 0.95));
  railReg.forEach((r, i) => A.fill(r, (u, v) => {
    const x = u - 153;
    let c = bleach(shade(pine(x, v, 61 + i * 3), 1.08), -104 - x, x, v);
    c = shade(c, 1 + clamp(1 - v / 2) * 0.17 - clamp((v - 8) / 2) * 0.2);
    if (i === 0) {
      // where it broke: fibres torn back from each end (long half ends near x = 58, stub near x = 92)
      const tooth = noise(v * 0.7, 5) * 13 - v * 0.9;
      const torn = Math.max(1 - smooth(-1, 2, Math.abs(x - 62) - 8 - tooth), 1 - smooth(-1, 2, Math.abs(x - 93) - 3 - tooth));
      c = mix(c, shade([172, 128, 92], 0.85 + 0.3 * noise(x * 0.12, v * 1.2)), torn * 0.9);
    }
    return c;
  }));
  A.fill(rawWood, (u, v) => {
    const k = 0.9 + noise(v * 0.9, u * 0.15) * 0.3;
    return shade([152, 110, 80], k);
  });

  // ------------------------------------------------ paint: jars
  const GLASS = [140, 142, 126];
  jarSpec.forEach((spec, n) => {
    const r = jarBody[n], H = spec.h + SHOULDER, lying = jarPlace[n].lying;
    A.fill(r, (u, v) => {
      const y = H - v;
      // cloudy glass, each facet catching a little differently
      const face = Math.floor((u / PERI) * 6) % 6;
      let c = shade(GLASS, 1 + (fbm(u * 0.06 + n * 13, y * 0.06) - 0.5) * 0.2 + [-0.04, -0.01, 0.05, 0.02, -0.06, -0.02][face]);
      // what is left inside, seen dimly
      let level = spec.h * spec.fill + (fbm(u * 0.07 + n, 4) - 0.5) * 9, over = y - level;
      if (lying) {
        const down = Math.cos((u / PERI) * Math.PI * 2 - (Math.PI * 7) / 6 - (Math.PI * 2) / 3) * 21.6;
        over = 21.6 * (1 - 2 * spec.fill) - down + (fbm(y * 0.09, u * 0.02) - 0.5) * 7;
        level = y - over;
      }
      const inside = 1 - smooth(-1.5, 1.5, over);
      c = mix(c, shade(spec.stuff, 0.85 + 0.3 * fbm(u * 0.2, y * 0.2 + n)), inside * smooth(2, 4.5, y) * (1 - smooth(spec.h - 4, spec.h, y)) * 0.76);
      // one faint stain line above it
      const line = level + 6 + (fbm(u * 0.05, n * 7) - 0.5) * 6;
      c = mix(c, [124, 112, 86], clamp(1 - Math.abs(y - line) / 2.2) * 0.3 * fbm(u * 0.1, 2));
      // thick foot and shoulder, soft highlights on the corners
      c = mix(c, [96, 108, 94], clamp(1 - y / 5) * 0.6);
      const corner = (0.5 - Math.abs((((u / PERI) * 6) % 1) - 0.5)) * 25;
      c = mix(c, [190, 190, 174], clamp(1 - corner / 2.2) * (y < spec.h ? 0.34 : 0.15));
      c = mix(c, [194, 194, 178], clamp(1 - Math.abs(y - spec.h) / 1.7) * 0.5);
      c = mix(c, [150, 138, 116], smooth(spec.h - 3, H, y) * 0.35 * (0.5 + fbm(u * 0.1, y * 0.1)));
      return c;
    });
    // the paper label
    const s = r.s, cx = r.x + PERI * (7 / 12) * s, lw = 52, lh = 29;
    const ly = Math.min(spec.h - lh - 3, 25);              // bottom of label above the jar's foot
    const top = r.y + (H - ly - lh) * s, left = cx - (lw / 2) * s;
    const tmp = document.createElement("canvas");
    tmp.width = Math.round(lw * s); tmp.height = Math.round(lh * s);
    const t = tmp.getContext("2d", { willReadFrequently: true });
    const w = tmp.width, h = tmp.height;
    t.fillStyle = "#cfc0a0"; t.fillRect(0, 0, w, h);
    t.strokeStyle = "rgba(128,62,46,0.75)";
    t.lineWidth = 1.2 * s; t.strokeRect(2.4 * s, 2.4 * s, w - 4.8 * s, h - 4.8 * s);
    t.lineWidth = 0.4 * s; t.strokeRect(4.2 * s, 4.2 * s, w - 8.4 * s, h - 8.4 * s);
    t.fillStyle = "rgba(68,44,32,0.94)"; t.textAlign = "center"; t.textBaseline = "middle";
    const words = spec.name.split(" ");
    const size = words.length > 1 ? 7.8 : 8.4;
    t.font = `bold ${size * s}px "Times New Roman", Georgia, serif`;
    words.forEach((word, i) => t.fillText(word, w / 2, h * (words.length > 1 ? 0.35 + i * 0.3 : 0.45), 26 * s));
    if (words.length === 1) {
      t.fillStyle = "rgba(128,62,46,0.8)";
      t.fillRect(w / 2 - 9 * s, h * 0.66, 18 * s, 0.6 * s);
      t.font = `italic ${3.8 * s}px "Times New Roman", Georgia, serif`;
      t.fillText("dried & ground", w / 2, h * 0.76, 24 * s);
    }
    // fading, foxing, a rubbed patch and ragged edges
    const img = t.getImageData(0, 0, w, h), d = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4, x = i / s, y = j / s;
      let c = [d[k], d[k + 1], d[k + 2]];
      c = mix(c, [190, 174, 140], smooth(0.5, 0.85, fbm(x * 0.09 + n * 5, y * 0.09)) * 0.62);
      const stain = fbm(x * 0.11 + n * 31, y * 0.11 + 8) + (noise(x * 0.6, y * 0.6) - 0.5) * 0.14 + clamp((y - lh * 0.55) / lh) * 0.22;
      c = mix(c, [138, 104, 66], smooth(0.56, 0.78, stain) * 0.65);
      c = shade(c, 1 + (hash(i, j + n * 99) - 0.5) * 0.08);
      const edge = Math.min(x, lw - x, y, lh - y);
      c = mix(c, [150, 130, 98], clamp(1 - edge / 2.4) * 0.45);
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2];
      let a = smooth(-0.2, 0.5, edge - fbm(x * 0.35 + n, y * 0.35) * 1.6);
      // one corner torn away
      const corner = [[lw, 0], [0, lh], [lw, lh], [0, 0], [lw, 0]][n];
      const torn = [11, 8, 14, 7, 6][n];
      a *= smooth(-0.5, 0.5, Math.hypot(x - corner[0], (y - corner[1]) * 1.3) - torn + (fbm(x * 0.25, y * 0.25 + n) - 0.5) * 9);
      d[k + 3] = a * 255;
    }
    t.putImageData(img, 0, 0);
    ctx.drawImage(tmp, left, top);

    // lid side: dull tin, a knurled grip, rust risen from the lower edge
    A.fill(lidSide[n], (u, v) => {
      const y = LID_H - v;
      let c = shade([136, 130, 118], 1 + (fbm(u * 0.08 + n * 3, y * 0.1) - 0.5) * 0.22);
      if (y > 3 && y < 10) c = shade(c, 1 + Math.sin(u * Math.PI * 2 / 3.6) * 0.09);
      c = shade(c, 1 + clamp(1 - Math.abs(y - 11.3) / 1) * 0.18 - clamp(1 - Math.abs(y - 10.2) / 1) * 0.2);
      const reach = 1.5 + fbm(u * 0.11 + n * 17, 1) * 10 + (noise(u * 0.6, y * 0.6) - 0.5) * 2.5;
      const rust = shade([102, 70, 50], 0.8 + 0.4 * fbm(u * 0.3 + n, y * 0.3));
      c = mix(c, rust, (1 - smooth(-1.5, 2, y - reach)) * 0.92);
      c = mix(c, [122, 90, 62], smooth(0.5, 0.8, fbm(u * 0.07 + n * 5, y * 0.07 + 9)) * 0.55);
      return mix(c, [80, 52, 36], clamp(1 - y / 1.4) * 0.7);
    });
    A.fill(lidTop[n], (u, v) => {
      const x = u - LID_R, y = v - LID_R, d = Math.hypot(x, y);
      let c = shade([142, 136, 123], 1 + (fbm(u * 0.1 + n * 7, v * 0.1) - 0.5) * 0.2);
      // pressed step, lit from the back left
      const lit = -(x * 0.55 + y * 0.83) / (d || 1);
      c = shade(c, 1 + clamp(1 - Math.abs(d - 13.5) / 1.4) * -0.2 * lit + clamp(1 - Math.abs(d - 18) / 1.4) * 0.16 * lit);
      const rust = shade([104, 72, 50], 0.8 + 0.4 * fbm(u * 0.35, v * 0.35 + n));
      const reach = 17.5 - 8 * smooth(0.35, 0.8, fbm(u * 0.07 + n * 9, v * 0.07)) + (noise(u * 0.5, v * 0.5) - 0.5) * 3 + (noise(u * 1.3, v * 1.3) - 0.5) * 1.5;
      c = mix(c, rust, smooth(-2, 2, d - reach) * 0.9);
      return mix(c, [128, 96, 68], smooth(0.52, 0.8, fbm(u * 0.09 + n * 11, v * 0.09)) * 0.5);
    });
  });
  A.fill(jarFoot, (u, v) => {
    const d = Math.hypot(u - 25, v - 25);
    let c = mix([112, 122, 108], [150, 156, 144], smooth(12, 17, d));
    c = mix(c, [190, 194, 182], clamp(1 - Math.abs(d - 18) / 2) * 0.4);
    return shade(c, 0.9 + 0.2 * fbm(u * 0.1, v * 0.1));
  });

  // ------------------------------------------------ materials
  const map = new THREE.CanvasTexture(A.canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0 });
  const tin = new THREE.MeshStandardMaterial({ map, roughness: 0.52, metalness: 0.35 });
  wood.name = "stained pine"; glass.name = "cloudy glass"; tin.name = "rusty tin";

  const rack = new Mesher();

  // ------------------------------------------------ end boards: profile as [z, y]
  const profile = [
    [-35, 0], [22, 0], [35, 18], [35, 86], [25, 101], [25, 131], [35, 146], [35, 206],
    [28, 225], [9, 237], [-7, 250], [-12, 268], [-23, 280], [-35, 272],
  ];
  for (const side of [0, 1]) {
    const dir = side ? 1 : -1;
    let pts = profile.map((p) => [p[0], p[1], 0]);       // z, y, how far sprung outwards
    if (side === 1) {
      // split at the nail: an open notch from the top edge, the front part sprung out
      pts[9][2] = 1; pts[10][2] = 3; pts[11][2] = 6;
      pts.splice(12, 1, [-14.5, 272, 7], [-22.2, 214, 0], [-26.5, 280, 0]);
    }
    const inner = pts.map((p) => V(dir * (BOARD_IN + p[2]), p[1], p[0]));
    const outer = pts.map((p) => V(dir * (BOARD_OUT + p[2]), p[1], p[0]));
    const tris = (ids) => THREE.ShapeUtils.triangulateShape(ids.map((i) => new THREE.Vector2(pts[i][0], pts[i][1])), [])
      .map((f) => f.map((i) => ids[i]));
    const all = pts.map((p, i) => i);
    // the split board is cut across below the notch, so only the sprung part bends
    const faces = side ? [...tris([...all.slice(0, 8), 13, 14, 15]), ...tris(all.slice(7, 14))] : tris(all);
    const uvOf = (r, i) => A.uv(r, pts[i][0] + 35, 282 - pts[i][1]);
    for (const [a, b, c] of faces) {
      rack.tri(outer[a], outer[b], outer[c], uvOf(endOut[side], a), uvOf(endOut[side], b), uvOf(endOut[side], c), V(dir, 0, 0));
      rack.tri(inner[a], inner[b], inner[c], uvOf(endIn[side], a), uvOf(endIn[side], b), uvOf(endIn[side], c), V(-dir, 0, 0));
    }
    let area = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; });
    pts.forEach((p, i) => {
      const k = (i + 1) % pts.length, q = pts[k];
      const dz = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dz, dy);
      const sign = area > 0 ? 1 : -1;
      const out = V(0, (-dz * sign) / len, (dy * sign) / len);
      const L = Math.min(100, len), o = hash(i, side) * (100 - L), r = edgeReg[side];
      if (side === 1 && (i === 12 || i === 13)) {
        // the two torn faces of the split
        rack.quad(inner[i], inner[k], outer[k], outer[i], A.uv(rawWood, 2, 13), A.uv(rawWood, 14, 13), A.uv(rawWood, 14, 1), A.uv(rawWood, 2, 1), out);
        return;
      }
      rack.quad(inner[i], inner[k], outer[k], outer[i], A.uv(r, o, 12), A.uv(r, o + L, 12), A.uv(r, o + L, 0), A.uv(r, o, 0), out);
    });
  }

  // ------------------------------------------------ shelves (their ends are housed in the boards)
  SHELVES.forEach(([y0, y1], i) => {
    const a = -BOARD_IN, b = BOARD_IN, f = SHELF_FRONT;
    const face = (p, r, vmm, out) => rack.quad(p[0], p[1], p[2], p[3],
      A.uv(r, 0, 0), A.uv(r, 306, 0), A.uv(r, 306, vmm), A.uv(r, 0, vmm), out);
    face([V(a, y1, BACK), V(b, y1, BACK), V(b, y1, f), V(a, y1, f)], shelfTop[i], 67, V(0, 1, 0));
    face([V(a, y0, BACK), V(b, y0, BACK), V(b, y0, f), V(a, y0, f)], shelfUnder, 67, V(0, -1, 0));
    face([V(a, y1, f), V(b, y1, f), V(b, y0, f), V(a, y0, f)], shelfFront[i], 10, V(0, 0, 1));
    face([V(a, y1, BACK), V(b, y1, BACK), V(b, y0, BACK), V(a, y0, BACK)], shelfBack, 10, V(0, 0, -1));
  });

  // ------------------------------------------------ rails: thin slats, the lower one snapped
  // corners in order: front top, front bottom, back bottom, back top
  const section = (x, y, z) => [V(x, y + 5, z + 3), V(x, y - 5, z + 3), V(x, y - 5, z - 3), V(x, y + 5, z - 3)];
  function slat(r, from, to) {
    const x0 = from.map((p) => p.x + 153), x1 = to.map((p) => p.x + 153);
    const outs = [V(0, 0, 1), V(0, -1, 0), V(0, 0, -1), V(0, 1, 0)];
    for (let i = 0; i < 4; i++) {
      const k = (i + 1) % 4;
      const va = 0, vb = 10;
      rack.quad(from[i], to[i], to[k], from[k],
        A.uv(r, x0[i], va), A.uv(r, x1[i], va), A.uv(r, x1[k], vb), A.uv(r, x0[k], vb), outs[i]);
    }
  }
  const Z = 29;
  slat(railReg[1], section(-BOARD_IN, 188, Z), section(BOARD_IN, 188, Z));
  const splinter = (end, out) => rack.quad(end[0], end[1], end[2], end[3],
    A.uv(rawWood, 1, 1), A.uv(rawWood, 3, 13), A.uv(rawWood, 13, 12), A.uv(rawWood, 15, 2), out);
  // long half, hanging from the left board and sagging
  const sag = section(50, 50, Z + 1.5);
  sag[0].x = 70; sag[0].y -= 1.5; sag[1].x = 47; sag[2].x = 37; sag[3].x = 45;
  slat(railReg[0], section(-BOARD_IN, 64, Z), sag);
  splinter(sag, V(1, 0, 0));
  // short stub left in the right board, sprung a little forward
  const stub = section(100, 63, Z + 2);
  stub[0].x = 96; stub[1].x = 88; stub[2].x = 82; stub[3].x = 114;
  slat(railReg[0], stub, section(BOARD_IN, 64, Z));
  splinter(stub, V(-1, 0, 0));

  const group = new THREE.Group();
  group.name = "spice rack";
  group.add(rack.mesh(wood, "rack"));

  // ------------------------------------------------ jars
  jarSpec.forEach((spec, n) => {
    const body = new Mesher(), lid = new Mesher();
    const at = (a, r, y) => V(Math.sin(a) * r, y, Math.cos(a) * r);
    const H = spec.h + SHOULDER, top = H + LID_H;
    // six sides, a flat one to the front; the unwrap starts at the first corner
    const hex = [...Array(7)].map((_, i) => -Math.PI - Math.PI / 6 + (i * Math.PI) / 3);
    const uAt = (a) => ((a + (Math.PI * 7) / 6) / (Math.PI * 2)) * PERI;
    const r = jarBody[n];
    for (let i = 0; i < 6; i++) {
      const a = hex[i], b = hex[i + 1], mid = (a + b) / 2;
      body.quad(at(a, R, 0), at(b, R, 0), at(b, R, spec.h), at(a, R, spec.h),
        A.uv(r, uAt(a), H), A.uv(r, uAt(b), H), A.uv(r, uAt(b), SHOULDER), A.uv(r, uAt(a), SHOULDER), at(mid, 1, 0));
    }
    // shoulder: six corners below, ten round the neck
    const ten = [...Array(11)].map((_, i) => -Math.PI - Math.PI / 6 + (i * Math.PI) / 5);
    const neck = (a) => at(a, 1, 0.85).normalize();
    let i = 0, k = 0;
    while (i < 6 || k < 10) {
      const stepSix = i < 6 && (k >= 10 || hex[i + 1] <= ten[k + 1] + 1e-6);
      const a = at(hex[i], R, spec.h), c = at(ten[k], LID_R, H);
      const ua = A.uv(r, uAt(hex[i]), SHOULDER), uc = A.uv(r, uAt(ten[k]), 0);
      const out = at(stepSix ? (hex[i] + hex[i + 1]) / 2 : (ten[k] + ten[k + 1]) / 2, 1, 0.8);
      if (stepSix) {
        body.tri(a, at(hex[i + 1], R, spec.h), c, ua, A.uv(r, uAt(hex[i + 1]), SHOULDER), uc, out,
          [neck(hex[i]), neck(hex[i + 1]), neck(ten[k])]); i++;
      } else {
        body.tri(a, at(ten[k + 1], LID_R, H), c, ua, A.uv(r, uAt(ten[k + 1]), 0), uc, out,
          [neck(hex[i]), neck(ten[k + 1]), neck(ten[k])]); k++;
      }
    }
    for (let q = 1; q < 5; q++) {
      const p = [hex[0], hex[q], hex[q + 1]].map((a) => at(a, R, 0));
      body.tri(p[0], p[1], p[2], ...p.map((v) => A.uv(jarFoot, 25 + v.x, 25 + v.z)), V(0, -1, 0));
    }
    const lr = lidSide[n], C = LID_R * 2 * Math.PI;
    for (let q = 0; q < 10; q++) {
      const a = ten[q], b = ten[q + 1];
      lid.quad(at(a, LID_R, H), at(b, LID_R, H), at(b, LID_R, top), at(a, LID_R, top),
        A.uv(lr, (q / 10) * C, LID_H), A.uv(lr, ((q + 1) / 10) * C, LID_H), A.uv(lr, ((q + 1) / 10) * C, 0), A.uv(lr, (q / 10) * C, 0),
        at((a + b) / 2, 1, 0), [at(a, 1, 0), at(b, 1, 0), at(b, 1, 0), at(a, 1, 0)]);
    }
    for (let q = 1; q < 9; q++) {
      const p = [ten[0], ten[q], ten[q + 1]].map((a) => at(a, LID_R, top));
      lid.tri(p[0], p[1], p[2], ...p.map((v) => A.uv(lidTop[n], LID_R + v.x, LID_R + v.z)), V(0, 1, 0));
    }

    const jar = new THREE.Group();
    jar.name = "jar " + spec.name.toLowerCase();
    const spin = new THREE.Group();
    spin.add(body.mesh(glass, "jar"), lid.mesh(tin, "lid"));
    jar.add(spin);
    const p = jarPlace[n], floor = SHELVES[p.shelf][1];
    if (p.lying) {
      // rests on one flat of the glass, label turned up and forward, lid to the right
      spin.rotation.y = -Math.PI / 6;
      const tip = new THREE.Group();
      tip.rotation.z = -Math.PI / 2;
      tip.position.x = (-top / 2) / 1000;
      tip.add(spin);
      jar.add(tip);
      jar.rotation.y = -0.13;
      jar.position.set(p.x / 1000, (floor + R * Math.cos(Math.PI / 6)) / 1000, p.z / 1000);
    } else {
      spin.rotation.y = p.yaw;
      jar.position.set(p.x / 1000, floor / 1000, p.z / 1000);
    }
    group.add(jar);
  });

  return group;
}
