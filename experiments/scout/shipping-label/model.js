import * as THREE from "three";

// A peeled shipping label, 150 x 100 mm, one end curled, a torn skin of box paper on its back.
// Everything is drawn and built in sheet millimetres: u runs along the label, v down the print.

const HALF_U = 77, HALF_V = 52;            // sheet plus the margin the torn edges live in
const CURL_ANGLE = THREE.MathUtils.degToRad(12); // the curl runs a little on the skew
const CURL_FROM = 49, CURL_R = 16, CURL_STEPS = 6;

const W = 512, H = 512, FRONT_H = 341, BACK_H = H - FRONT_H;

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ragged line: midpoint displacement between the given points
function ragged(points, rough, R, depth = 5) {
  const out = [];
  const split = (a, b, d) => {
    if (d === 0) { out.push(a); return; }
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const k = (R() - 0.5) * l * rough;
    const m = [(a[0] + b[0]) / 2 - (dy / l) * k, (a[1] + b[1]) / 2 + (dx / l) * k];
    split(a, m, d - 1); split(m, b, d - 1);
  };
  for (let i = 0; i < points.length - 1; i++) split(points[i], points[i + 1], depth);
  out.push(points[points.length - 1]);
  return out;
}

function outlines() {
  const R = rng(11);
  const tear = ragged(
    [[-52, 50], [-59, 34], [-54.5, 19], [-65, 1], [-61.5, -17], [-66, -30], [-70.5, -50]],
    0.3, R);
  const label = [...tear];
  const corner = (cx, cy, a0, r) => {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i / 5) * Math.PI / 2;
      label.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  corner(70.5, -45.5, -Math.PI / 2, 4.5);
  corner(69.5, 44.5, 0, 5.5);
  // the box paper it took with it: one skin, out past the tear and across to the curl
  const patch = ragged(
    [[-75.5, -9], [-69, -22], [-57, -19], [-43, -27], [-20, -14], [8, -17], [27, -3],
     [50, -7], [73, 3], [69, 17], [76, 33], [68, 43], [70, 51], [50, 47], [33, 51],
     [15, 33], [-12, 28], [-33, 17], [-52, 21], [-61, 14], [-73, 17], [-70, 4], [-75.5, -9]],
    0.34, R, 4);
  return { label, patch };
}

function path(g, pts) {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
}

function dab(g, x, y, r, rgb, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// slow, soft unevenness over old paper
function mottle(g, R, n, dark, light) {
  for (let i = 0; i < n; i++) {
    const x = (R() - 0.5) * 2 * HALF_U, y = (R() - 0.5) * 2 * HALF_V;
    dab(g, x, y, 8 + R() * 18, R() < 0.55 ? dark : light, 0.05 + R() * 0.07);
  }
}

// points walked along a closed outline, with the inward side
function walk(pts, step, fn) {
  let area = 0;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; });
  const side = area > 0 ? 1 : -1;
  let along = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    if (l < 1e-6) continue;
    for (let t = 0; t < l; t += step) {
      fn(a[0] + (dx * t) / l, a[1] + (dy * t) / l, (-dy / l) * side, (dx / l) * side, along + t);
    }
    along += l;
  }
}

// glue picked up lint: a black, hairy rim, heavy in some stretches and nearly gone in others
function lint(g, R, pts, width, strength) {
  const heavy = (s) => Math.max(0, Math.min(1,
    0.35 + 0.5 * Math.sin(s * 0.047 + 1.3) + 0.35 * Math.sin(s * 0.131 + 4) + 0.15 * Math.sin(s * 0.41)));
  g.save();
  path(g, pts); g.clip();
  walk(pts, 0.55, (x, y, nx, ny, s) => {
    const h = heavy(s);
    const d = R() * R() * width * (0.25 + h);
    dab(g, x + nx * d + (R() - 0.5) * 0.8, y + ny * d + (R() - 0.5) * 0.8, 0.5 + R() * 1.3 * (0.5 + h),
      "36,35,32", Math.min(0.85, strength * (0.08 + h * 0.6) * (0.4 + R())));
  });
  g.restore();
  // hairs and crumbs of fluff caught along the edge
  g.lineCap = "round";
  walk(pts, 0.8, (x, y, nx, ny, s) => {
    if (R() > (0.06 + heavy(s) * 0.7) * strength) return;
    const d = R() * R() * width * 1.6 - 0.3, a = R() * 6.28, l = 0.8 + R() * R() * 4.5;
    const px = x + nx * d, py = y + ny * d;
    g.strokeStyle = `rgba(34,33,30,${0.4 + R() * 0.45})`;
    g.lineWidth = 0.25 + R() * 0.25;
    g.beginPath();
    g.moveTo(px, py);
    g.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (R() - 0.5) * 2.4, py + Math.sin(a) * l * 0.5 + (R() - 0.5) * 2.4,
      px + Math.cos(a) * l, py + Math.sin(a) * l);
    g.stroke();
  });
}

// box paper: dull brown fibre, faint flute shadows, paler where the layers split at the edge
function kraft(g, pts, seed) {
  const R = rng(seed);
  g.save();
  path(g, pts);
  g.fillStyle = "#8b7152"; g.fill();
  g.clip();
  mottle(g, R, 24, "110,88,60", "170,146,108");
  // the flutes showing through where the skin came away, a little uneven
  g.lineCap = "round";
  for (let x = -HALF_U - 10; x < HALF_U + 10; x += 5 + R() * 0.8) {
    for (const [dx, w, style] of [[0, 1.8, "rgba(66,48,30,0.2)"], [2.6, 1.4, "rgba(188,166,128,0.17)"]]) {
      g.strokeStyle = style; g.lineWidth = w + R() * 0.5;
      g.beginPath(); g.moveTo(x + dx - 3, -HALF_V); g.lineTo(x + dx + 3, HALF_V); g.stroke();
    }
  }
  for (let i = 0; i < 1500; i++) {
    const x = (R() - 0.5) * 2 * HALF_U, y = (R() - 0.5) * 2 * HALF_V, a = (R() - 0.5) * 1.1, l = 0.8 + R() * 2.6;
    g.strokeStyle = R() < 0.5 ? "rgba(70,48,28,0.28)" : "rgba(196,168,124,0.3)";
    g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  walk(pts, 1.1, (x, y, nx, ny) => {
    dab(g, x + nx * R() * 1.6, y + ny * R() * 1.6, 0.8 + R() * 2, "184,166,134", 0.2 + R() * 0.45);
  });
  g.restore();
}

function text(g, str, x, y, size, { weight = 700, width, color = "#262522", align = "left" } = {}) {
  g.save();
  g.translate(x, y);
  g.scale(size / 100, size / 100);
  g.font = `${weight} 100px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillText(str, 0, 0, width ? (width * 100) / size : undefined);
  g.restore();
}

// small grey type read as fine uneven lines
function fine(g, R, x, y, w, h = 1.2) {
  let px = x;
  g.fillStyle = "rgba(70,68,62,0.72)";
  while (px < x + w - 1) {
    const l = Math.min(1.5 + R() * 5, x + w - px);
    g.fillRect(px, y, l, h);
    px += l + 0.9;
  }
}

function print(g) {
  const R = rng(5), ink = "#262522";
  g.fillStyle = ink;
  // service letter
  g.fillRect(-57, -46, 29, 29);
  text(g, "E", -42.5, -21.2, 32, { color: "#c6c6c0", align: "center" });
  // carrier and service
  text(g, "EXPRESS", -24, -35.5, 10.5, { weight: 800, width: 55 });
  text(g, "NORTHGATE PARCEL CO.", -24, -29, 4.2, { width: 55 });
  fine(g, R, -24, -25.6, 52); fine(g, R, -24, -22.4, 37); fine(g, R, -24, -19.2, 44);
  // postage box
  g.strokeStyle = ink; g.lineWidth = 0.8;
  g.strokeRect(36, -45, 32, 26);
  text(g, "PAID", 52, -36.5, 8, { align: "center", width: 27 });
  g.fillRect(36, -34, 32, 0.8);
  text(g, "2.4 KG", 39, -28, 5.2);
  fine(g, R, 39, -25.5, 25); fine(g, R, 39, -22.5, 17);
  g.fillRect(-68, -16.4, 141, 1.5);
  // address
  text(g, "SHIP", -54, -8, 4.6);
  text(g, "TO:", -54, -2.6, 4.6);
  text(g, "R. ALDERTON", -41, -6.6, 8.2, { width: 70 });
  text(g, "418 ORCHARD ROW", -41, 2.4, 7, { weight: 600, width: 70 });
  text(g, "VELLMAR  OR 90412", -41, 11.2, 7.6, { width: 71 });
  fine(g, R, -54, 4, 9); fine(g, R, -54, 7, 7); fine(g, R, -54, 10, 10);
  // arrow mark
  g.lineWidth = 0.9;
  g.strokeRect(35, -11.5, 17, 23);
  path(g, [[43.5, -8.5], [49.5, -1], [45.8, -1], [45.8, 6], [41.2, 6], [41.2, -1], [37.5, -1]]);
  g.fillStyle = ink; g.fill();
  g.fillRect(38, 7.6, 11, 1.8);
  g.fillRect(-68, 15, 141, 1.5);
  // barcode
  const B = rng(29);
  let x = -48;
  while (x < 46) {
    const bar = [0.75, 0.75, 1.5, 2.25, 3][Math.floor(B() * 5)];
    g.fillRect(x, 19.5, Math.min(bar, 46 - x), 21.5);
    x += bar + [0.8, 0.8, 1.5, 2.2][Math.floor(B() * 4)];
  }
  text(g, "4021  9938  1170  552", -1, 46.8, 5.4, { align: "center", width: 84 });
  fine(g, R, 52, 22, 17); fine(g, R, 52, 25.5, 12); fine(g, R, 52, 29, 15);
}

// scraped and grimed: a soft slanting swipe over the barcode
function scuff(g) {
  const R = rng(41);
  const band = () => {
    const t = R(), off = (R() + R() + R() - 1.5);
    return [-34 + t * 66 + off * 4, 43 - t * 22 + off * 13 + Math.sin(t * 7) * 2];
  };
  for (let i = 0; i < 480; i++) {
    const [x, y] = band();
    dab(g, x, y, 1.2 + R() * R() * 6, R() < 0.6 ? "84,76,62" : "54,51,45", 0.05 + R() * 0.13);
  }
  // the heaviest of it, in one place
  for (let i = 0; i < 130; i++) {
    dab(g, -12 + (R() + R() - 1) * 15, 34 + (R() + R() - 1) * 9, 1 + R() * 4, "52,46,37", 0.08 + R() * 0.16);
  }
  // the paper's face dragged away: soft pale patches
  for (let i = 0; i < 55; i++) {
    dab(g, 2 + (R() + R() - 1) * 17, 29 + (R() + R() - 1) * 6, 1 + R() * 3.5, "190,188,176", 0.12 + R() * 0.3);
  }
  // ink rubbed off: short strokes all dragged one way, soft at both ends
  g.lineCap = "round";
  for (let i = 0; i < 95; i++) {
    const t = R();
    const x = -10 + t * 46 + (R() - 0.5) * 9, y = 36 - t * 13 + (R() + R() - 1) * 8;
    const l = 2 + R() * 7, a = -0.34 + (R() - 0.5) * 0.14;
    const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
    const gr = g.createLinearGradient(x, y, x2, y2);
    gr.addColorStop(0, "rgba(194,192,180,0)");
    gr.addColorStop(0.45, `rgba(194,192,180,${0.2 + R() * 0.5})`);
    gr.addColorStop(1, "rgba(194,192,180,0)");
    g.strokeStyle = gr;
    g.lineWidth = 0.35 + R() * 1.1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
  }
  // dirt left in the scrape
  for (let i = 0; i < 260; i++) {
    const [x, y] = band();
    g.fillStyle = `rgba(48,40,30,${0.1 + R() * 0.3})`;
    g.fillRect(x, y, 0.4 + R() * 0.8, 0.4 + R() * 0.5);
  }
}

function yellowing(g, R, pts) {
  g.save(); path(g, pts); g.clip();
  walk(pts, 2.2, (x, y, nx, ny) => {
    dab(g, x + nx * R() * 3, y + ny * R() * 3, 2.5 + R() * 6, "140,126,88", 0.03 + R() * 0.07);
  });
  g.restore();
}

function drawFront(g, { label, patch }) {
  const R = rng(3);
  // where it shows past the label, the box paper's glued face
  kraft(g, patch, 71);
  g.save();
  path(g, label); g.clip();
  g.fillStyle = "#c6c6c0";
  g.fillRect(-HALF_U, -HALF_V, HALF_U * 2, HALF_V * 2);
  mottle(g, R, 110, "112,112,104", "226,227,222");
  print(g);
  // faded ink: a thin veil of paper colour, uneven
  for (let i = 0; i < 60; i++) {
    dab(g, (R() - 0.5) * 150, (R() - 0.5) * 100, 8 + R() * 16, "198,198,191", 0.08 + R() * 0.12);
  }
  scuff(g);
  g.restore();
  yellowing(g, R, label);
  // fuzz where the paper parted
  const R2 = rng(19);
  g.save(); path(g, label); g.clip();
  walk(label, 0.8, (x, y, nx, ny) => {
    if (x < -48 && Math.abs(y) < 49) dab(g, x + nx * R2() * 1.4, y + ny * R2() * 1.4, 0.6 + R2() * 1.5, "226,222,208", 0.25 + R2() * 0.5);
  });
  g.restore();
  lint(g, rng(23), label, 2.7, 1.15);
}

function drawBack(g, { label, patch }) {
  const R = rng(9);
  g.save();
  path(g, label); g.clip();
  g.fillStyle = "#bab4a0";               // old glue over the paper, turned tan
  g.fillRect(-HALF_U, -HALF_V, HALF_U * 2, HALF_V * 2);
  mottle(g, R, 130, "130,116,86", "210,208,194");
  g.restore();
  yellowing(g, R, label);
  lint(g, rng(31), label, 4.5, 1.0);
  kraft(g, patch, 72);
  // a little lint on the box paper's own ragged edge
  lint(g, rng(37), patch, 1.6, 0.35);
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  const shapes = outlines();
  const sx = W / (HALF_U * 2);
  for (const [top, h, draw] of [[0, FRONT_H, drawFront], [FRONT_H, BACK_H, drawBack]]) {
    g.save();
    g.beginPath(); g.rect(0, top, W, h); g.clip();
    g.setTransform(sx, 0, 0, h / (HALF_V * 2), W / 2, top + h / 2);
    draw(g, shapes);
    g.restore();
    // fine grain, 1 to 2 px, only on what is there
    const img = g.getImageData(0, top, W, h), d = img.data, R = rng(top + 101);
    const coarse = new Float32Array((W / 2 + 1) * (Math.ceil(h / 2) + 1)).map(() => R() - 0.5);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (!d[i + 3]) continue;
        const n = 1 + coarse[(y >> 1) * (W / 2 + 1) + (x >> 1)] * 0.07 + (R() - 0.5) * 0.045;
        d[i] *= n; d[i + 1] *= n; d[i + 2] *= n;
      }
    }
    g.putImageData(img, 0, top);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// keep the part of a polygon where f(p) >= 0
function clip(poly, f) {
  const out = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa > 0 && fb < 0) || (fa < 0 && fb > 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

function makeGeometry() {
  const cs = Math.cos(CURL_ANGLE), sn = Math.sin(CURL_ANGLE);
  const past = (p) => p[0] * cs + p[1] * sn - CURL_FROM;
  const sMax = past([HALF_U, HALF_V]);

  // roll the sheet about a skewed line; nothing stretches
  const bend = ([u, v]) => {
    const s = past([u, v]);
    if (s <= 1e-6) return { p: [u, 0, v], n: [0, 1, 0] };
    const a = s / CURL_R;
    const shift = CURL_R * Math.sin(a) - s;
    return {
      p: [u + shift * cs, CURL_R * (1 - Math.cos(a)), v + shift * sn],
      n: [-Math.sin(a) * cs, Math.cos(a), -Math.sin(a) * sn],
    };
  };

  const rect = [[-HALF_U, -HALF_V], [-HALF_U, HALF_V], [HALF_U, HALF_V], [HALF_U, -HALF_V]];
  const cuts = [-1e4];
  for (let i = 0; i <= CURL_STEPS; i++) cuts.push((sMax * i) / CURL_STEPS);

  const pos = [], nor = [], uv = [];
  const HAIR = 0.03;
  for (let k = 0; k < cuts.length - 1; k++) {
    const poly = clip(clip(rect, (p) => past(p) - cuts[k]), (p) => cuts[k + 1] - past(p));
    const clean = poly.filter((p, i) => {
      const q = poly[(i + 1) % poly.length];
      return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05;
    });
    for (let i = 1; i < clean.length - 1; i++) {
      const tri = [clean[0], clean[i], clean[i + 1]]; // counter-clockwise seen from above
      for (const side of [1, -1]) {
        const order = side > 0 ? tri : [tri[0], tri[2], tri[1]];
        for (const q of order) {
          const { p, n } = bend(q);
          pos.push(p[0] + n[0] * HAIR * side, p[1] + n[1] * HAIR * side, p[2] + n[2] * HAIR * side);
          nor.push(n[0] * side, n[1] * side, n[2] * side);
          const x = ((q[0] + HALF_U) / (HALF_U * 2)) * W;
          const t = (q[1] + HALF_V) / (HALF_V * 2);
          const y = side > 0 ? t * FRONT_H : FRONT_H + t * BACK_H;
          uv.push(x / W, 1 - y / H);
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((c) => c / 1000), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.computeBoundingBox();
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.82, metalness: 0, alphaTest: 0.5,
  });
  const label = new THREE.Mesh(makeGeometry(), mat);
  label.name = "shipping-label";
  label.castShadow = label.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "shipping label";
  group.add(label);
  return group;
}
