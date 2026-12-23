// A sun-faded seaside postcard: one bowed card, one corner bent up.
import * as THREE from "three";

const W = 148, H = 105, GAP = 0.05;            // millimetres
const HW = W / 2, HH = H / 2;
const CREASE_X = 34, CREASE_Z = 26;            // where the crease meets the two edges, from the corner
const TOP = 12;                                // height of the bent corner

export default function make() {
  const map = new THREE.CanvasTexture(paint());
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0, alphaTest: 0.5 });
  mat.name = "card";
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "postcard";
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.name = "postcard";
  g.add(mesh);
  return g;
}

/* ---------- shape ---------- */

// Flat in the middle, where it rests; the two ends lift.
function rise(x) {
  const t = Math.max(Math.abs(x) - 16, 0) / (HW - 16);
  return (x < 0 ? 6.8 : 4.6) * t * t;
}

function build() {
  const xs = [-HW, -45, -16, 16, HW - CREASE_X, HW];
  const slope = i => (rise(xs[i + 1]) - rise(xs[i])) / (xs[i + 1] - xs[i]);
  const normalAt = i => {
    let s;
    if (i === 0) s = slope(0);
    else if (i === xs.length - 1) s = slope(i - 1);
    else s = (slope(i - 1) + slope(i)) / 2;
    return new THREE.Vector3(-s, 1, 0).normalize();
  };
  const at = (x, z) => new THREE.Vector3(x, rise(x), z);

  const n = xs.length - 1;
  const A = at(HW - CREASE_X, -HH), B = at(HW, -HH + CREASE_Z), C = at(HW, -HH);
  // fold the corner up about the crease
  const axis = B.clone().sub(A).normalize();
  const fold = a => C.clone().sub(A).applyAxisAngle(axis, a).add(A);
  const dir = fold(0.1).y > C.y ? 1 : -1;
  let lo = 0, hi = 1.4;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (fold(dir * m).y < TOP) lo = m; else hi = m;
  }
  const tip = fold(dir * lo);

  const pos = [], nor = [], uv = [];
  const flat = v => [v.x, v.z];                 // where a point sits on the flat card
  function tri(p, q, r) {                       // each: {p, n, f}
    for (const [list, side] of [[[p, q, r], 1], [[p, r, q], -1]]) {
      for (const v of list) {
        const off = side > 0 ? 0 : -GAP;
        pos.push((v.p.x + v.n.x * off) / 1000, (v.p.y + v.n.y * off + GAP) / 1000, (v.p.z + v.n.z * off) / 1000);
        nor.push(v.n.x * side, v.n.y * side, v.n.z * side);
        const [fx, fz] = v.f;
        const u = side > 0 ? (fx + HW) / W : (HW - fx) / W;   // the back reads the right way round
        const top = (fz + HH) / H * 0.5 + (side > 0 ? 0 : 0.5);
        uv.push(u, 1 - top);
      }
    }
  }
  const V = (i, z) => ({ p: at(xs[i], z), n: normalAt(i), f: [xs[i], z] });

  for (let i = 0; i < n; i++) {
    const last = i === n - 1;
    const a = V(i, -HH), b = V(i, HH), c = V(i + 1, HH);
    const d = last ? V(i + 1, -HH + CREASE_Z) : V(i + 1, -HH);
    tri(a, b, c);
    tri(a, c, d);
  }
  // the bent corner, with its own normal so the crease stays sharp
  const fn = tip.clone().sub(A).cross(B.clone().sub(A)).normalize();
  if (fn.y < 0) fn.negate();
  tri({ p: A, n: fn, f: flat(A) }, { p: B, n: fn, f: flat(B) }, { p: tip, n: fn, f: flat(C) });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}

/* ---------- paint ---------- */

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PX = 512, HALF = 256;
const SERIF = 'Georgia, "Times New Roman", serif';
const BLOCK = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
const SCRIPT = '"Snell Roundhand", "Segoe Script", "Brush Script MT", cursive';
const HAND = '"Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = PX;
  const c = cv.getContext("2d");
  const toMm = y0 => c.setTransform(PX / W, 0, 0, HALF / H, 0, y0);
  c.save(); toMm(0); c.beginPath(); c.rect(0, 0, W, H); c.clip(); front(c, random(11)); c.restore();
  c.save(); toMm(HALF); c.beginPath(); c.rect(0, 0, W, H); c.clip(); back(c, random(29)); c.restore();
  grain(c, random(5));
  // soft rounded corners
  for (const y0 of [0, HALF]) {
    c.save(); toMm(y0);
    c.beginPath(); c.rect(0, 0, W, H); c.clip();   // keep each face to its own half
    c.globalCompositeOperation = "destination-out";
    const r = 3.6;
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) {
      c.beginPath();
      c.moveTo(x - sx, y - sy);
      c.lineTo(x + sx * r, y - sy);
      c.lineTo(x + sx * r, y);
      c.quadraticCurveTo(x, y, x, y + sy * r);
      c.lineTo(x - sx, y + sy * r);
      c.fill();
    }
    c.restore();
  }
  return cv;
}

function poly(c, pts, fill) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

function dab(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function edgeAge(c, depth, a) {
  const sides = [[0, 0, depth, 0, 0, 0, depth, H], [W, 0, W - depth, 0, W - depth, 0, depth, H],
                 [0, 0, 0, depth, 0, 0, W, depth], [0, H, 0, H - depth, 0, H - depth, W, depth]];
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of sides) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(150,116,54,${a})`);
    g.addColorStop(1, "rgba(150,116,54,0)");
    c.fillStyle = g;
    c.fillRect(rx, ry, rw, rh);
  }
}

function front(c, R) {
  c.fillStyle = "#e4ddc4";
  c.fillRect(0, 0, W, H);

  c.save();
  c.beginPath(); c.rect(5.5, 5.5, W - 11, H - 11); c.clip();

  // sky
  let g = c.createLinearGradient(0, 5, 0, 61);
  g.addColorStop(0, "#6f98ad");
  g.addColorStop(0.55, "#9dbac0");
  g.addColorStop(1, "#dcd8b4");
  c.fillStyle = g;
  c.fillRect(0, 0, W, 62);
  for (const [cx, cy, s] of [[97, 14, 1], [20, 49, 0.8], [80, 52, 0.55]])
    for (let i = 0; i < 26; i++)
      dab(c, cx + (R() - 0.5) * 30 * s, cy + (R() - 0.5) * 5 * s, (3 + R() * 4) * s, "232,229,206", 0.28);

  // sea
  g = c.createLinearGradient(0, 61, 0, 82);
  g.addColorStop(0, "#557f93");
  g.addColorStop(1, "#8fb0ae");
  c.fillStyle = g;
  c.fillRect(0, 61, W, 30);
  c.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const x = R() * W, y = 63 + R() * 16, l = 2 + R() * 6;
    c.strokeStyle = R() < 0.6 ? "rgba(222,226,204,0.55)" : "rgba(52,88,108,0.45)";
    c.lineWidth = 0.45 + R() * 0.3;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke();
  }

  // headland and lighthouse
  poly(c, [[92, 66], [101, 63.5], [108, 61], [117, 60.5], [124, 59], [134, 60], [146, 56], [146, 72], [118, 71], [104, 68]], "#66776a");
  poly(c, [[92, 66], [104, 65.5], [112, 64], [121, 67], [134, 64.5], [146, 66], [146, 73], [118, 71], [104, 68]], "#9c9270");
  c.save();
  c.translate(123.3, 60.5); c.scale(0.86, 0.82); c.translate(-123.3, -54);
  poly(c, [[118.6, 54], [120.4, 40], [126.2, 40], [128, 54]], "#e9e4ca");
  poly(c, [[119.5, 47], [120.1, 43], [126.5, 43], [127.1, 47]], "#a8765a");
  poly(c, [[123.6, 54], [123.4, 40], [126.2, 40], [128, 54]], "rgba(60,80,96,0.22)");
  c.fillStyle = "#3f5563"; c.fillRect(119.6, 38.8, 7.4, 1.4);
  c.fillStyle = "#e8d58a"; c.fillRect(121.3, 35.6, 4, 3.2);
  poly(c, [[120.4, 35.8], [123.3, 32.6], [126.2, 35.8]], "#3f5563");
  c.fillStyle = "#3f5563"; c.fillRect(122.3, 50, 2, 4);
  c.restore();

  // sailing boat
  poly(c, [[75, 55], [75, 68.5], [66.5, 68.5]], "#ece6c8");
  poly(c, [[76.4, 58.5], [82.5, 68.5], [76.4, 68.5]], "#d8c27c");
  poly(c, [[64.5, 69.5], [85, 69.5], [81.5, 73], [68, 73]], "#355268");

  // sand, with a pale line of surf
  c.beginPath();
  c.moveTo(0, 77);
  c.bezierCurveTo(32, 73, 58, 86, 92, 82);
  c.bezierCurveTo(112, 79.5, 128, 76, W, 79);
  c.lineTo(W, H); c.lineTo(0, H); c.closePath();
  g = c.createLinearGradient(0, 75, 0, 100);
  g.addColorStop(0, "#d3c080");
  g.addColorStop(1, "#e0cd8d");
  c.fillStyle = g;
  c.fill();
  c.save(); c.clip();
  for (let i = 0; i <= 150; i++) {
    const x = i;
    const y = x < 92 ? 77 + Math.sin((x / 92) * Math.PI * 1.7 - 0.9) * 3.2 + 2.4 + (x / 92) * 2 : 82 - Math.sin(((x - 92) / 56) * Math.PI) * 3.5 - (x - 92) * 0.05;
    dab(c, x, y - 0.6 + R(), 1.4 + R() * 1.6, "238,234,212", 0.5);
  }
  c.restore();

  // beach huts
  const hut = (x, y, w, h, body) => {
    c.fillStyle = "rgba(92,84,70,0.28)"; c.fillRect(x + 2, y + h - 0.6, w + 2, 1.8);
    c.fillStyle = body; c.fillRect(x, y, w, h);
    c.fillStyle = "rgba(235,231,208,0.8)";
    for (let i = 1.6; i < w - 1; i += 3.4) c.fillRect(x + i, y, 1.5, h);
    poly(c, [[x - 1.4, y + 0.4], [x + w / 2, y - 5.5], [x + w + 1.4, y + 0.4]], "#46606e");
    c.fillStyle = "#3f5563"; c.fillRect(x + w / 2 - 1.6, y + h - 7, 3.2, 7);
  };
  hut(13, 73, 12, 13, "#5f8798");
  hut(28.5, 74.5, 11.5, 12, "#c3a455");
  hut(43.5, 76, 11, 11, "#6c928f");

  // umbrella and a deck chair
  c.fillStyle = "rgba(92,84,70,0.25)";
  c.beginPath(); c.ellipse(116, 93.5, 10, 2, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = "#4b5a60"; c.lineWidth = 0.8;
  c.beginPath(); c.moveTo(112, 80); c.lineTo(114.5, 94); c.stroke();
  const spokes = [[101, 85], [106.5, 83.6], [112, 83.2], [117.5, 83.6], [123, 85]];
  for (let i = 0; i < 4; i++)
    poly(c, [[112, 76.5], spokes[i], spokes[i + 1]], i % 2 ? "#e9e2c0" : "#4f7f95");
  poly(c, [[124, 89], [130, 87], [134, 94], [128, 95]], "#b98f5c");

  // gulls
  c.strokeStyle = "#47606e"; c.lineWidth = 0.6;
  for (const [x, y, s] of [[57, 52, 1], [64, 49, 0.7], [105, 47, 0.8]]) {
    c.beginPath();
    c.moveTo(x - 3 * s, y); c.quadraticCurveTo(x - 1.4 * s, y - 2 * s, x, y);
    c.quadraticCurveTo(x + 1.4 * s, y - 2 * s, x + 3 * s, y);
    c.stroke();
  }

  // greeting
  c.textBaseline = "alphabetic";
  c.textAlign = "left";
  c.font = `italic 700 12px ${SCRIPT}`;
  c.fillStyle = c.strokeStyle = "#213a4e"; c.lineWidth = 0.35;
  c.strokeText("Greetings from", 11, 17.8); c.fillText("Greetings from", 11, 17.8);
  bigLetters(c, "PELLIVER BAY", W / 2, 37, 128);

  // years of sun: colour drifts to pale blue and yellow
  c.globalCompositeOperation = "screen";
  c.fillStyle = "rgba(70,74,66,0.13)";
  c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(118, 88, 4, 112, 80, 88);
  g.addColorStop(0, "rgba(150,132,58,0.34)");
  g.addColorStop(0.55, "rgba(120,108,52,0.2)");
  g.addColorStop(1, "rgba(120,108,52,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "source-over";
  c.restore();

  // old card stock and print, a shade darker and greyer
  c.globalCompositeOperation = "multiply";
  c.fillStyle = "#dedbd2";
  c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = "source-over";

  // small caption in the lower border
  c.fillStyle = "rgba(78,86,88,0.85)";
  c.font = `italic 2.9px ${SERIF}`;
  c.textAlign = "right";
  c.fillText("The Harbour Sands, Pelliver Bay", W - 7, H - 1.6);

  edgeAge(c, 10, 0.2);
  ringStain(c, R);
  crease(c, R);
}

// Painted letters on a gentle arch, each with a deep blue block shadow.
function bigLetters(c, text, mid, base, width) {
  c.save();
  c.font = `900 17px ${BLOCK}`;
  const tall = 1.18;
  const adv = [...text].map(ch => c.measureText(ch).width + 0.9);
  const total = adv.reduce((a, b) => a + b, 0);
  const sx = width / total;
  let x = 0;
  c.textAlign = "center";
  c.lineJoin = "round";
  [...text].forEach((ch, i) => {
    const t = (x + adv[i] / 2) / total * 2 - 1;
    c.save();
    c.translate(mid + t * width / 2, base + t * t * 4.5);
    c.rotate(t * 0.07);
    c.scale(sx, tall);
    c.fillStyle = c.strokeStyle = "#25435a";
    c.lineWidth = 1.5;
    for (let d = 2.2; d >= 0; d -= 0.4) { c.strokeText(ch, d * 0.7, d); c.fillText(ch, d * 0.7, d); }
    const g = c.createLinearGradient(0, -12.5, 0, 0);
    g.addColorStop(0, "#f0e6b4");
    g.addColorStop(0.55, "#e3c96d");
    g.addColorStop(1, "#c7a14f");
    c.fillStyle = g;
    c.fillText(ch, 0, 0);
    c.restore();
    x += adv[i];
  });
  c.restore();
}

// One cup ring: many faint dabs, a darker rim that swells, thins and breaks off.
function ringStain(c, R) {
  const cx = 44, cy = 83, r = 26;
  const wob = a => 1.1 * Math.sin(a * 2 + 0.5) + 0.6 * Math.sin(a * 3 + 2) + 0.3 * Math.sin(a * 7);
  const weigh = a => Math.max(0, Math.min(1, 0.45 + 0.55 * Math.sin(a - 2.5) + 0.3 * Math.sin(a * 3 + 1.2) + 0.12 * Math.sin(a * 11)));
  c.save();
  c.globalCompositeOperation = "multiply";
  // the faint tide inside the rim
  for (let i = 0; i < 260; i++) {
    const a = R() * Math.PI * 2, d = r * Math.sqrt(R()) * 0.93;
    dab(c, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3 + R() * 5, "162,130,84", 0.015 + 0.04 * Math.pow(d / r, 3));
  }
  for (let i = 0; i < 2600; i++) {
    const a = R() * Math.PI * 2;
    const weight = weigh(a);
    const rim = r + wob(a) - Math.pow(R(), 2) * (1.2 + 4.5 * weight) + (R() - 0.5) * 0.9;
    dab(c, cx + Math.cos(a) * rim, cy + Math.sin(a) * rim, 0.5 + R() * 1.2, "132,100,62", 0.02 + 0.095 * weight);
  }
  c.restore();
}

// The fold: cracked print, widest where it leaves each edge and thinning inward.
function crease(c, R) {
  const x0 = W - CREASE_X, y0 = 0, x1 = W, y1 = CREASE_Z;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const nx = -(y1 - y0) / len, ny = (x1 - x0) / len;   // points away from the corner
  c.save();
  c.lineCap = "round";
  // soft shade on the body side and light on the flap side
  for (const [off, col] of [[1.5, "rgba(30,44,56,0.09)"], [-1.3, "rgba(246,242,222,0.13)"]]) {
    for (const lw of [3, 1.8, 0.8]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.beginPath(); c.moveTo(x0 + nx * off, y0 + ny * off); c.lineTo(x1 + nx * off, y1 + ny * off); c.stroke();
    }
  }
  const steps = 60;
  let j = 0, px = x0, py = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    j = j * 0.7 + (R() - 0.5) * 0.32;
    const x = x0 + (x1 - x0) * t + nx * j, y = y0 + (y1 - y0) * t + ny * j;
    const end = Math.abs(t * 2 - 1);
    c.strokeStyle = `rgba(244,240,222,${0.4 + 0.6 * end})`;
    c.lineWidth = 0.25 + 1.05 * Math.pow(end, 2) + R() * 0.25;
    c.beginPath(); c.moveTo(px, py); c.lineTo(x, y); c.stroke();
    if (R() < 0.2) dab(c, x + nx * (R() - 0.5) * 2, y + ny * (R() - 0.5) * 2, 0.5 + R() * 0.7, "240,236,216", 0.75);
    px = x; py = y;
  }
  c.restore();
}

function handLine(c, text, x, y, size, tilt, max) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.font = `${size}px ${HAND}`;
  c.fillText(text, 0, 0, max);
  c.restore();
}

function back(c, R) {
  c.fillStyle = "#cdc3a8";
  c.fillRect(0, 0, W, H);
  edgeAge(c, 14, 0.24);
  c.textBaseline = "alphabetic";

  const ink = "rgba(84,74,58,0.85)";
  c.fillStyle = ink;
  c.textAlign = "center";
  c.font = `700 6px ${SERIF}`;
  c.fillText("P O S T   C A R D", W / 2, 11);
  c.fillRect(W / 2 - 24, 13.2, 48, 0.4);
  c.fillRect(W / 2 - 0.25, 18, 0.5, H - 27);

  c.textAlign = "left";
  c.font = `italic 2.6px ${SERIF}`;
  c.fillText("Pelliver Bay. The harbour sands and light.", 13, 19);
  c.font = `2px ${SERIF}`;
  c.fillText("Printed on the coast by Marram & Daughter", 7, H - 4.5);
  c.save();
  c.translate(W / 2 - 1.6, H - 11);
  c.rotate(-Math.PI / 2);
  c.fillText("THIS SPACE FOR THE MESSAGE", 0, 0);
  c.restore();

  // message
  c.fillStyle = "rgba(47,66,96,0.88)";
  ["Dear Nan,", "Sun at last! We walked", "right out to the light", "and had chips on the",
   "sand. The tide came in", "quicker than Dad could", "run. Home on Friday.", "      Love, Junie  x"]
    .forEach((s, i) => handLine(c, s, 8 + R(), 30 + i * 7.8, 5.6, (R() - 0.5) * 0.02, 60));

  // address on ruled lines
  c.fillStyle = "rgba(96,86,66,0.55)";
  for (let i = 0; i < 4; i++) c.fillRect(81, 58 + i * 10, 60, 0.35);
  c.fillStyle = "rgba(47,66,96,0.9)";
  ["Mrs. R. Penhallow", "7 Tansy Lane", "Nether Wendle", "Oxmoorshire"]
    .forEach((s, i) => handLine(c, s, 83 + i * 1.2, 56.8 + i * 10, 6.2, -0.012, 57));

  // stamp: perforated, with a gull over the sea
  const sx = 119, sy = 7, sw = 22, sh = 27;
  c.fillStyle = "#ece5cb";
  c.fillRect(sx, sy, sw, sh);
  c.fillStyle = "#cdc3a8";
  const bite = (x, y) => { c.beginPath(); c.arc(x, y, 0.9, 0, Math.PI * 2); c.fill(); };
  for (let x = sx; x <= sx + sw + 0.1; x += sw / 9) { bite(x, sy); bite(x, sy + sh); }
  for (let y = sy; y <= sy + sh + 0.1; y += sh / 11) { bite(sx, y); bite(sx + sw, y); }
  c.fillStyle = "#7699a6"; c.fillRect(sx + 2, sy + 2, sw - 4, sh - 4);
  c.fillStyle = "#4d7286"; c.fillRect(sx + 2, sy + 15, sw - 4, 5);
  poly(c, [[sx + 3.5, sy + 9], [sx + 8, sy + 7], [sx + 11, sy + 10.5], [sx + 14, sy + 7], [sx + 18.5, sy + 9],
           [sx + 14.2, sy + 9.4], [sx + 11, sy + 13], [sx + 7.8, sy + 9.4]], "#ece5cb");
  c.fillStyle = "#ece5cb";
  c.textAlign = "center";
  c.font = `700 3px ${SERIF}`;
  c.fillText("COAST POST", sx + sw / 2, sy + 5.6, sw - 5);
  c.font = `700 4.6px ${SERIF}`;
  c.fillText("4d", sx + sw / 2, sy + 23.6);

  // postmark over the stamp's corner
  const mx = 110, my = 28;
  c.strokeStyle = c.fillStyle = "rgba(58,54,52,0.6)";
  c.lineWidth = 0.55;
  c.beginPath(); c.arc(mx, my, 10.5, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 0.35;
  c.beginPath(); c.arc(mx, my, 7, 0, Math.PI * 2); c.stroke();
  c.font = `700 2.5px ${SERIF}`;
  const ring = "PELLIVER BAY";
  [...ring].forEach((ch, i) => {
    c.save();
    c.translate(mx, my);
    c.rotate((i - (ring.length - 1) / 2) * 0.24);
    c.fillText(ch, 0, -7.8);
    c.restore();
  });
  c.font = `700 3px ${SERIF}`;
  c.fillText("14 AUG", mx, my + 1);
  c.lineWidth = 0.55;
  for (let k = 0; k < 4; k++) {
    c.beginPath();
    for (let x = 0; x <= 24; x += 1) {
      const y = my - 5 + k * 3 + Math.sin(x * 0.7) * 0.8;
      x ? c.lineTo(mx + 11 + x, y) : c.moveTo(mx + 11, y);
    }
    c.stroke();
  }

  // the same fold seen from behind: a soft ridge, no print to crack
  c.lineCap = "round";
  for (const [off, col] of [[0, "rgba(120,100,66,0.3)"], [1.1, "rgba(248,243,224,0.4)"]]) {
    c.strokeStyle = col; c.lineWidth = 0.9;
    c.beginPath(); c.moveTo(CREASE_X - off, 0); c.lineTo(0, CREASE_Z - off); c.stroke();
  }
}

// Fine grain and a slow unevenness over both faces.
function grain(c, R) {
  const img = c.getImageData(0, 0, PX, PX), d = img.data;
  const G = 17, lat = Array.from({ length: G * G }, () => R() - 0.5);
  const slow = (x, y) => {
    const gx = x / PX * (G - 1), gy = y / PX * (G - 1);
    const i = Math.min(G - 2, gx | 0), j = Math.min(G - 2, gy | 0);
    let u = gx - i, v = gy - j;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = lat[j * G + i], b = lat[j * G + i + 1], e = lat[(j + 1) * G + i], f = lat[(j + 1) * G + i + 1];
    return a + (b - a) * u + (e - a) * v + (a - b - e + f) * u * v;
  };
  const cell = PX / 2, fine = Array.from({ length: cell * cell }, () => R() - 0.5);
  for (let y = 0; y < PX; y++)
    for (let x = 0; x < PX; x++) {
      const k = (y * PX + x) * 4;
      const n = fine[(y >> 1) * cell + (x >> 1)] * 9 + (R() - 0.5) * 6 + slow(x, y) * 12;
      d[k] += n; d[k + 1] += n; d[k + 2] += n * 0.9;
    }
  c.putImageData(img, 0, 0);
}
