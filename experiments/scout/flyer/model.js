import * as THREE from "three";

// A photocopied MISSING DOG flyer, rain-warped, lying where it fell.
// Page coordinates are millimetres: u left to right, v top to bottom.
const W = 215, H = 280;
const TEX = 512, FRONT = 352, BACK = TEX - FRONT;   // one atlas: front left, back right
const TAB_TOP = 220, TAB_W = W / 8, GONE = [1, 4, 5];
const FOLD = 37;                                     // size of the folded corner

// ---------- noise ----------
const hash = (x, y) => {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
  return (hash(xi, yi) * (1 - a) + hash(xi + 1, yi) * a) * (1 - b) +
    (hash(xi, yi + 1) * (1 - a) + hash(xi + 1, yi + 1) * a) * b;
};
const fbm = (x, y) => (noise(x, y) + noise(x * 2.1 + 17, y * 2.1 + 5) * 0.5 + noise(x * 4.3 + 3, y * 4.3 + 29) * 0.25) / 1.75;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

// ---------- the coarse photocopied dog ----------
function dogPhoto() {
  const pw = 144, ph = 92, k = 1.5;                  // mm, pixels per mm
  const c = canvas(pw * k, ph * k), g = c.getContext("2d");
  g.scale(k, k);
  const grey = v => `rgb(${v},${v},${v})`;
  const oval = (x, y, rx, ry, v, rot = 0) => {
    g.fillStyle = grey(v); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill();
  };
  const shape = (v, pts) => {
    g.fillStyle = grey(v); g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
    g.fill();
  };
  // background: a fence and grass, washed out by the copier
  g.fillStyle = grey(208); g.fillRect(0, 0, pw, ph);
  for (let x = 4; x < pw; x += 19 + (x % 7)) { g.fillStyle = grey(176); g.fillRect(x, 0, 5 + (x % 3), 58); }
  g.fillStyle = grey(154); g.fillRect(0, 58, pw, 34);
  // chest and shoulders
  shape(105, [34, 92, 38, 62, 56, 54, 72, 50, 90, 54, 108, 64, 112, 92]);
  shape(236, [52, 92, 56, 68, 64, 60, 73, 66, 82, 60, 90, 70, 94, 92]);
  // ears behind the head, hanging
  shape(46, [62, 10, 40, 6, 39, 32, 34, 56, 44, 62, 55, 64, 55, 44, 64, 24, 62, 10]);
  shape(46, [84, 10, 106, 6, 107, 32, 113, 56, 102, 62, 91, 64, 91, 44, 82, 24, 84, 10]);
  // head
  shape(112, [73, 7, 97, 8, 97, 33, 98, 50, 86, 60, 73, 70, 60, 60, 48, 50, 49, 33, 49, 8, 73, 7]);
  // white blaze and muzzle
  shape(240, [70, 8, 78, 8, 77, 24, 77, 34, 87, 44, 93, 57, 73, 65, 53, 57, 59, 44, 69, 34, 69, 24, 70, 8]);
  // brows, eyes
  oval(61, 26, 5, 2.6, 160, -0.2); oval(85, 26, 5, 2.6, 160, 0.2);
  oval(62, 32, 4.2, 3.6, 18); oval(84, 32, 4.2, 3.6, 18);
  oval(63.4, 30.6, 1.3, 1.3, 250); oval(85.4, 30.6, 1.3, 1.3, 250);
  // nose, mouth, tongue
  shape(20, [65, 44, 73, 40, 81, 44, 80, 50, 73, 53, 66, 50, 65, 44]);
  oval(70, 44.5, 2.4, 1.1, 130);
  oval(73, 62, 5, 6.5, 135);
  g.strokeStyle = grey(30); g.lineWidth = 1.8; g.lineCap = "round"; g.beginPath();
  g.moveTo(73, 52); g.lineTo(73, 56); g.moveTo(61, 55); g.quadraticCurveTo(68, 60, 73, 56); g.quadraticCurveTo(78, 60, 85, 55); g.stroke();
  // collar and tag
  g.strokeStyle = grey(30); g.lineWidth = 5; g.beginPath(); g.moveTo(54, 66); g.quadraticCurveTo(73, 80, 92, 66); g.stroke();
  oval(74, 79, 4.5, 4.5, 215);

  // photocopy it: hard contrast, coarse grain, few tones
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const i = (y * c.width + x) * 4;
    let v = (d[i] - 135) * 1.3 + 135 + (noise(x / 1.8, y / 1.8) - 0.5) * 95 + (hash(x, y) - 0.5) * 30;
    const dark = Math.round(clamp(1 - v / 235) * 4) / 4;
    d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = dark * 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------- the printed black, on its own layer ----------
function inkLayer() {
  const c = canvas(FRONT, TEX), g = c.getContext("2d");
  g.setTransform(FRONT / W, 0, 0, TEX / H, 0, 0);
  g.fillStyle = g.strokeStyle = "#000"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  const heavy = s => `900 ${s}px "Arial Black", "Helvetica Neue", Arial, sans-serif`;
  const bold = s => `bold ${s}px Arial, Helvetica, sans-serif`;
  const fit = (t, x, y, w) => {                       // stretch a word to an exact measure
    const m = g.measureText(t).width;
    g.save(); g.translate(x, y); g.scale(w / m, 1); g.fillText(t, 0, 0); g.restore();
  };

  g.font = heavy(43); fit("MISSING", 101, 45, 151);
  g.fillRect(20, 50, 175, 25);
  g.globalCompositeOperation = "destination-out";
  g.font = heavy(24); fit("D  O  G", W / 2, 71.5, 118);
  g.globalCompositeOperation = "source-over";

  g.drawImage(dogPhoto(), 35.5, 80, 144, 92);
  g.lineWidth = 1.2; g.strokeRect(35.5, 80, 144, 92);

  g.font = heavy(14); fit("“BISCUIT”", W / 2, 187, 100);
  // small print: fine uneven lines of words
  [[192.5, 160], [198, 146]].forEach(([y, w], row) => {
    let x = (W - w) / 2;
    for (let i = 0; x < (W + w) / 2 - 3; i++) {
      const len = Math.min(3 + hash(i, row) * 9, (W + w) / 2 - x);
      g.globalAlpha = 0.62;
      for (let l = 0; l < len - 1; l += 2) {             // letter by letter, some with ascenders
        const tall = hash(x * 7 + l, row) > 0.72 ? 1.3 : 0;
        g.fillRect(x + l, y - tall, 1.6, 2.7 + tall);
      }
      x += len + 2.4;
    }
  });
  g.globalAlpha = 1;
  g.font = bold(12.5); fit("CALL  555-0147", W / 2, 214, 138);

  // tear-off tabs: a dashed rule, slits, the number up each one
  for (let x = 2; x < W; x += 6.5) g.fillRect(x, TAB_TOP - 0.6, 3.8, 1.2);
  for (let i = 1; i < 8; i++) g.fillRect(i * TAB_W - 0.55, TAB_TOP, 1.1, H - TAB_TOP);
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate((i + 0.5) * TAB_W, (TAB_TOP + H) / 2); g.rotate(-Math.PI / 2);
    g.font = bold(8.6); fit("555-0147", 0, -0.6, 45);
    g.font = bold(6.4); fit("LOST DOG", 0, 8, 36);
    g.restore();
  }
  return g.getImageData(0, 0, FRONT, TEX).data;
}

// ---------- paper, stain and the outline, by physical place on the sheet ----------
const PAPER = [204, 187, 130], EDGE = [174, 146, 90], STAIN = [142, 108, 62], TONER = [40, 35, 30];

function stainAt(u, v) {                              // one big rain stain, low on the right
  const dx = (u - 176) / 66, dy = (v - 160) / 76;
  const d = Math.hypot(dx, dy) + (fbm(u / 26, v / 26) - 0.5) * 0.75 + (noise(u / 5, v / 5) - 0.5) * 0.07;
  const inside = 1 - smooth(0.97, 1.01, d);
  const rim = Math.exp(-(((d - 0.95) / (d < 0.95 ? 0.075 : 0.028)) ** 2));
  return [inside, rim * (0.45 + 0.75 * noise(u / 30 + 9, v / 30))];
}

function paperAt(u, v, px, py) {
  let c = PAPER;
  const edge = Math.min(u, W - u, v, H - v) + (fbm(u / 16, v / 16) - 0.5) * 16;
  c = mix(c, EDGE, (1 - smooth(-2, 18, edge)) * 0.6);
  const [inside, rim] = stainAt(u, v);
  c = mix(c, STAIN, clamp(inside * (0.24 + 0.22 * fbm(u / 20 + 4, v / 20)) + rim * 0.66));
  // slow cockling from the rain, then a fine grain
  const shade = 1 + (fbm(u / 34 + 11, v / 24) - 0.5) * 0.13 + (noise(px / 2, py / 2) - 0.5) * 0.055 + (hash(px, py) - 0.5) * 0.045;
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

function onSheet(u, v) {                              // what is left of the page
  if (u + v + (fbm(u / 4 + 40, v / 4) - 0.5) * 13 < 38) return false;   // top left corner torn away
  for (const [cx, cy] of [[W, 0], [0, H], [W, H]]) {  // the others worn round
    const ax = Math.abs(u - cx), ay = Math.abs(v - cy), r = 6;
    if (ax < r && ay < r && Math.hypot(r - ax, r - ay) > r) return false;
  }
  const i = Math.floor(u / TAB_W);
  if (GONE.includes(i)) {
    const t = u / TAB_W - i;
    const tear = TAB_TOP + 2 + (fbm(u / 4.5, i * 7) - 0.5) * 11 + (i === 4 ? t * 9 : i === 1 ? (1 - t) * 4 : 0);
    if (v > tear) return false;
  }
  return true;
}

// masking tape with ragged torn ends
function tapeAt(u, v, cu, cv, ang, len, wide) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const a = (u - cu) * c + (v - cv) * s, b = -(u - cu) * s + (v - cv) * c;
  const end = len / 2 + (fbm(b / 3.5 + cu, a > 0 ? 3 : 8) - 0.5) * 9;
  if (Math.abs(a) > end || Math.abs(b) > wide / 2 + (noise(a / 7, cu) - 0.5) * 0.6) return null;
  return { a, b, side: smooth(wide / 2 - 2.5, wide / 2, Math.abs(b)) };
}

function texture() {
  const ink = inkLayer();
  const c = canvas(TEX, TEX), g = c.getContext("2d");
  const img = g.createImageData(TEX, TEX), d = img.data;
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const front = x < FRONT;
    const u = front ? (x + 0.5) / FRONT * W : W - (x - FRONT + 0.5) / BACK * W;
    const v = (y + 0.5) / TEX * H;
    let col = paperAt(u, v, x, y);
    let solid = onSheet(u, v);
    const [inside] = stainAt(u, v);
    if (front) {
      // toner: greyed and patchy towards the top, a little washed in the stain
      const fade = 1 - (1 - smooth(18, 105, v + (fbm(u / 30, v / 22) - 0.5) * 55)) * 0.46;
      const patchy = 0.94 - smooth(0.42, 0.8, fbm(u / 17 + 70, v / 13)) * (v < 85 ? 0.17 : 0.07);
      col = mix(col, TONER, ink[(y * FRONT + x) * 4 + 3] / 255 * fade * patchy * (1 - inside * 0.12));
    } else {
      // a ghost of the big print showing through
      const fx = Math.min(FRONT - 1, Math.floor(u / W * FRONT));
      col = mix(col, TONER, ink[(y * FRONT + fx) * 4 + 3] / 255 * 0.07);
    }
    // the fold at the top right, rubbed pale
    const fold = Math.abs(u - v - (W - FOLD)) / Math.SQRT2;
    if (u > W - FOLD - 3 && v < FOLD + 3) col = mix(col, [236, 226, 184], (1 - smooth(0.2, 2.6, fold)) * (0.25 + 0.45 * noise(u / 3, v / 3)));

    const strip = (onFront, du = 0, dv = 0) => onFront ?
      tapeAt(u - du, v - dv, 22, 22, -0.82, 52, 18) : tapeAt(u - du, v - dv, 202, 14, 0.74, 34, 14);
    let tape = strip(front);
    // where the paper is gone, the tape shows from both sides
    if (!tape && !solid) tape = strip(!front);
    if (!tape && strip(front, 1.4, 1.8)) col = [col[0] * 0.8, col[1] * 0.78, col[2] * 0.75];
    if (tape) {
      const wr = (noise(tape.a / 2.2, tape.b / 9) - 0.5) * 0.2 + (hash(x + 7, y) - 0.5) * 0.04;
      const t = mix(solid ? col : [160, 145, 108], [163, 147, 108], 0.8);
      const k = 1 + wr + tape.side * 0.14;
      col = [t[0] * k, t[1] * k, t[2] * k];
      solid = true;
    }
    const i = (y * TEX + x) * 4;
    d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = solid ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- the sheet ----------
function sheet() {
  const us = [0, 26, 66, W - FOLD, W], vs = [0, FOLD, 134, TAB_TOP, H];
  // height in mm at each grid point: a wave down the page, the left side curled up
  const hs = [
    [27, 17, 15, 16, 0],          // the top end kicks up, so the headline faces out
    [31, 13, 6, 6, 9],
    [35, 12, 5, 9, 8],
    [23, 7, 0, 0, 2],
    [11, 0, 5, 8, 3],
  ];
  // how far the curl draws the left edge inward, mm
  const pull = [[9, 2], [13, 3], [16, 3], [12, 2], [5, 1]];
  const P = vs.map((v, j) => us.map((u, i) => new THREE.Vector3(
    u - W / 2 + (i < 2 ? pull[j][i] : 0), hs[j][i], v - H / 2)));

  // fold the top right corner over, not quite closed
  const a = P[0][3], b = P[1][4];
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const axis = b.clone().sub(a).normalize();
  const out = new THREE.Vector3(1, 0, -1).normalize();
  out.addScaledVector(axis, -out.dot(axis)).normalize();
  const up = new THREE.Vector3().crossVectors(out, axis).normalize();
  if (up.y < 0) up.negate();
  const th = THREE.MathUtils.degToRad(153), reach = FOLD / Math.SQRT2;
  const tip = mid.clone().addScaledVector(out, reach * Math.cos(th)).addScaledVector(up, reach * Math.sin(th));

  const pts = [], page = [], tris = [];
  P.forEach((row, j) => row.forEach((p, i) => { pts.push(p); page.push([us[i], vs[j]]); }));
  const id = (i, j) => j * 5 + i;
  const tipId = pts.push(tip) - 1; page.push([W, 0]);
  // which diagonal each cell takes: 1 = top left to bottom right
  const diag = ["0101", "0011", "1100", "1010"];
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const p = id(i, j), q = id(i + 1, j), r = id(i + 1, j + 1), s = id(i, j + 1);
    if (i === 3 && j === 0) {
      tris.push({ v: [p, s, r] });
      tris.push({ v: [p, r, tipId], flap: true });
    } else if (diag[j][i] === "1") tris.push({ v: [p, s, r] }, { v: [p, r, q] });
    else tris.push({ v: [p, s, q] }, { v: [q, s, r] });
  }

  // smooth normals over the sheet, a hard edge at the fold
  const smoothN = pts.map(() => new THREE.Vector3());
  for (const t of tris) {
    const [x, y, z] = t.v.map(k => pts[k]);
    t.n = y.clone().sub(x).cross(z.clone().sub(x));
    // the flap is turned over: its winding follows the page, so its printed side faces down
    if (!t.flap) t.v.forEach(k => smoothN[k].add(t.n));
    t.n.normalize();
  }
  smoothN.forEach(n => n.normalize());

  const pos = [], nor = [], uv = [];
  const HAIR = 0.04;                                  // mm between the two faces
  for (const back of [false, true]) for (const t of tris) {
    const order = back ? [0, 2, 1] : [0, 1, 2];
    for (const o of order) {
      const k = t.v[o], n = t.flap ? t.n : smoothN[k], p = pts[k], [u, v] = page[k];
      const q = back ? p.clone().addScaledVector(n, -HAIR) : p;
      pos.push(q.x / 1000, (q.y + HAIR) / 1000, q.z / 1000);
      const s = back ? -1 : 1;
      nor.push(n.x * s, n.y * s, n.z * s);
      uv.push(back ? (FRONT + (W - u) / W * BACK) / TEX : u / W * FRONT / TEX, 1 - v / H);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.93, metalness: 0, alphaTest: 0.5 });
  const mesh = new THREE.Mesh(sheet(), mat);
  mesh.name = "flyer";
  const group = new THREE.Group();
  group.name = "flyer";
  group.add(mesh);
  return group;
}
