import * as THREE from "three";

// Handheld car fault scanner, lying on its back. Built in millimetres in its own
// frame (u = across, v = towards the cable end, y = up), then turned and scaled.

const PX = 2.2; // face texture, pixels per mm
const FACE_Y = 31;

// ---------- outline ----------
const CORNERS = {
  tr: { c: [38, 80.5], R: 22 },
  tl: { c: [-38, 80.5], R: 22 },
  bl: { c: [-29, -76.5], R: 26 },
  br: { c: [29, -76.5], R: 26 },
};
const at = (k, deg, d) => {
  const { c, R } = CORNERS[k], a = (deg * Math.PI) / 180;
  return [c[0] + (R - d) * Math.cos(a), c[1] + (R - d) * Math.sin(a)];
};
const rightU = (v) => 55 + (5 * (v + 76.5)) / 157;

// bumper cross-section: [inset from the outline, height]
const B = 5.5; // where the plastic body sits inside the rubber
const PROFILE = [[B, 0], [0, 0], [0, 28], [5, 36], [11, FACE_Y], [B, FACE_Y]];
// ragged tear: how far each profile point is pulled along the outline at the two ends
const JAG_A = [2, -4, 7, -4.5, 2.5, 4];
const JAG_B = [-2, 5, -7, 4.5, -2, -4];

// path from the bottom torn end, round the three whole corners, to the left-hand torn end
function bumperPath() {
  const path = [];
  path.push((d, k) => [-11 + JAG_B[k], -102.5 + d]);
  for (const [key, a0] of [["br", 270], ["tr", 0], ["tl", 90]]) {
    for (let i = 0; i < 4; i++) path.push((d) => at(key, a0 + i * 30, d));
  }
  path.push((d, k) => [-rightU(-55 + JAG_A[k]) + d, -55 + JAG_A[k]]);
  return path;
}

// ---------- mesh builder ----------
const P = (u, v, y) => new THREE.Vector3(u, y, -v);
function Mesh() {
  const pos = [], nor = [], uv = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const api = {
    // out: a rough outward direction, used to wind the triangle the right way
    tri(p, t, out, n) {
      const fn = new THREE.Vector3().crossVectors(e1.subVectors(p[1], p[0]), e2.subVectors(p[2], p[0])).normalize();
      let order = [0, 1, 2];
      if (fn.dot(out) < 0) { order = [0, 2, 1]; fn.negate(); }
      for (const i of order) {
        pos.push(p[i].x, p[i].y, p[i].z);
        const nn = n ? n[i] : fn;
        nor.push(nn.x, nn.y, nn.z);
        uv.push(t[i][0] / 512, 1 - t[i][1] / 512);
      }
    },
    quad(p, t, out, n) {
      api.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, n && [n[0], n[1], n[2]]);
      api.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, n && [n[0], n[2], n[3]]);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
  return api;
}

const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
const faceUV = (u, v) => [(u + 60) * PX, (102.5 - v) * PX];

// flat polygon with holes, at height y
function plate(m, outline, holes, y, map, out) {
  const v2 = (a) => a.map(([u, v]) => new THREE.Vector2(u, v));
  const all = [...outline, ...holes.flat()];
  for (const f of THREE.ShapeUtils.triangulateShape(v2(outline), holes.map(v2))) {
    m.tri(f.map((i) => P(all[i][0], all[i][1], y)), f.map((i) => map(...all[i])), out);
  }
}

// a raised key: walls plus top. Outlines are lists of [u, v].
function key(m, base, top, y0, y1, side) {
  const c = base.reduce((a, [u, v]) => [a[0] + u / base.length, a[1] + v / base.length], [0, 0]);
  for (let i = 0; i < base.length; i++) {
    const j = (i + 1) % base.length;
    const mu = (base[i][0] + base[j][0]) / 2, mv = (base[i][1] + base[j][1]) / 2;
    // outward direction from the edge itself, so that the cross's inner corners wind right
    const du = base[j][0] - base[i][0], dv = base[j][1] - base[i][1];
    const out = P(dv, -du, 0).normalize();
    m.quad(
      [P(...base[i], y0), P(...base[j], y0), P(...top[j], y1), P(...top[i], y1)],
      [[side[0], side[1] + 14], [side[0] + 26, side[1] + 14], [side[0] + 26, side[1]], side],
      out
    );
  }
  plate(m, top, [], y1, faceUV, UP);
}

const rect = (u, v, w, h) => [[u - w / 2, v - h / 2], [u + w / 2, v - h / 2], [u + w / 2, v + h / 2], [u - w / 2, v + h / 2]];
const BUTTONS = [];
for (const [row, v] of [[0, -54], [1, -72]]) {
  for (const [col, u] of [[0, -27], [1, 0], [2, 27]]) {
    BUTTONS.push({ u, v, gone: (row === 0 && col === 2) || (row === 1 && col === 1), label: [["READ", "LIVE", "CLEAR"], ["ESC", "MENU", "I/O"]][row][col] });
  }
}
const BW = 20, BH = 11;
const PAD = { u: 0, v: -22, r: 19, w: 6.5 };

// ---------- texture ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SW = {
  back: [278, 296, 100, 214],
  plug: [384, 296, 62, 60],
  cable: [384, 362, 124, 40],
  end: [452, 296, 40, 40],
  side: [384, 410, 26, 14], // key walls
  well: [418, 410, 26, 14],
  torn: [452, 410, 56, 56],
  wall: [384, 470, 124, 40], // bare body under the torn corner
};
const STRIP = { x: 270, w: 240, h: 66, step: 72 };

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  const r = rng(7311);

  const fill = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const soft = (x, y, rad, rgb, a, sx = 1, sy = 1) => {
    g.save(); g.translate(x, y); g.scale(sx, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
    g.restore();
  };
  const rr = (x, y, w, h, rad) => { g.beginPath(); g.roundRect(x, y, w, h, rad); };
  const X = (u) => (u + 60) * PX, Y = (v) => (102.5 - v) * PX;

  const PLASTIC = "#484846", RUBBER = "#6f3a33";
  fill(0, 0, 512, 512, PLASTIC);

  // bumper strips
  for (let i = 0; i < 4; i++) {
    const y = i * STRIP.step;
    fill(STRIP.x - 2, y, STRIP.w + 4, STRIP.step, RUBBER);
    // v runs from the ground (bottom of strip) to the inner lip (top)
    fill(STRIP.x - 2, y + 3, STRIP.w + 4, 9, "rgba(20,8,6,0.16)"); // inner slope in shade
    fill(STRIP.x - 2, y + 17, STRIP.w + 4, 2, "rgba(255,215,195,0.13)"); // crest
    // parting groove along the side
    fill(STRIP.x - 2, y + 44, STRIP.w + 4, 2, "rgba(25,8,6,0.45)");
    fill(STRIP.x - 2, y + 46, STRIP.w + 4, 1.5, "rgba(255,210,190,0.13)");
    for (let k = 0; k < 14; k++) soft(STRIP.x + r() * STRIP.w, y + 10 + r() * 50, 10 + r() * 22, r() < 0.5 ? "205,155,135" : "55,30,25", 0.1);
    // ground dirt at the foot, soft and uneven
    for (let k = 0; k < 90; k++) soft(STRIP.x + r() * STRIP.w, y + 66 - r() * 5, 3 + r() * 7, "58,45,35", 0.14);
  }

  // face plate
  g.save(); g.beginPath(); g.rect(0, 0, 264, 452); g.clip();
  fill(0, 0, 264, 452, PLASTIC);
  for (let k = 0; k < 46; k++) soft(r() * 264, r() * 452, 24 + r() * 50, r() < 0.5 ? "150,148,138" : "10,10,10", 0.07);

  // screen: sunk bezel, then the glass
  const sx = X(-40), sy = Y(83), sw = 80 * PX, sh = 66 * PX;
  g.fillStyle = "#292a29"; rr(sx - 9, sy - 9, sw + 18, sh + 18, 9); g.fill();
  fill(sx - 7, sy + sh + 8, sw + 14, 2, "rgba(220,220,205,0.22)");
  fill(sx - 7, sy - 10, sw + 14, 2, "rgba(0,0,0,0.45)");
  const gr = g.createLinearGradient(sx, sy, sx + sw * 0.5, sy + sh);
  gr.addColorStop(0, "#727d6d"); gr.addColorStop(1, "#6a7565");
  fill(sx, sy, sw, sh, gr);
  g.save(); g.beginPath(); g.rect(sx, sy, sw, sh); g.clip();
  fill(sx, sy, sw, 3, "rgba(0,0,0,0.3)"); fill(sx, sy, 3, sh, "rgba(0,0,0,0.22)");
  for (let k = 0; k < 16; k++) soft(sx + r() * sw, sy + r() * sh, 20 + r() * 34, r() < 0.5 ? "170,180,150" : "30,38,28", 0.07);
  // dust gathered in the corners
  for (const [cx, cy, s] of [[sx, sy, 0.8], [sx + sw, sy, 1], [sx, sy + sh, 1.25], [sx + sw, sy + sh, 1.1]]) {
    soft(cx, cy, 36 * s, "158,150,126", 0.5);
    for (let k = 0; k < 110; k++) {
      const a = r(), b = r();
      const dx = a * a * 40 * s, dy = b * b * 30 * s * (1 - a * 0.7);
      soft(cx + (cx > sx + 5 ? -dx : dx), cy + (cy > sy + 5 ? -dy : dy), 2 + r() * 4, "158,150,126", 0.17);
    }
  }
  // crack from the upper left corner
  const crack = (pts, w0, a) => {
    const fine = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      for (let j = 0; j < 6; j++) {
        const t = j / 6, wob = j ? (r() - 0.5) * 2.2 : 0;
        fine.push([x0 + (x1 - x0) * t + wob, y0 + (y1 - y0) * t - wob]);
      }
    }
    fine.push(pts[pts.length - 1]);
    g.lineCap = "round";
    for (let i = 0; i < fine.length - 1; i++) {
      const k = 1 - i / (fine.length - 1);
      for (const [off, col, wm] of [[1.3, `rgba(212,218,196,${a * (0.3 + 0.6 * k)})`, 0.7], [0, `rgba(20,24,18,${a * (0.45 + 0.55 * k)})`, 1]]) {
        g.strokeStyle = col; g.lineWidth = Math.max(0.35, w0 * k * wm);
        g.beginPath(); g.moveTo(fine[i][0] + off, fine[i][1]); g.lineTo(fine[i + 1][0] + off, fine[i + 1][1]); g.stroke();
      }
    }
  };
  const o = [sx + 1, sy + 1];
  crack([o, [sx + 24, sy + 17], [sx + 41, sy + 40], [sx + 70, sy + 53], [sx + 92, sy + 80], [sx + 122, sy + 93], [sx + 139, sy + 112]], 3.2, 0.95);
  crack([[sx + 41, sy + 40], [sx + 75, sy + 33], [sx + 104, sy + 37], [sx + 134, sy + 29]], 2, 0.85);
  crack([o, [sx + 13, sy + 33], [sx + 14, sy + 62], [sx + 27, sy + 92]], 2.1, 0.85);
  g.restore();

  // print
  const word = (t, x, y, size, a = 0.75, space = 1) => {
    g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
    g.letterSpacing = `${space}px`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = `rgba(186,180,160,${a})`;
    g.fillText(t, x, y);
    g.letterSpacing = "0px";
  };
  word("KV-40", X(-28), Y(7.5), 17, 0.82);
  word("FAULT", X(29), Y(9.5), 10, 0.72);
  word("READER", X(29), Y(4.5), 10, 0.72);

  // round dish under the four-way pad
  const px = X(PAD.u), py = Y(PAD.v);
  g.beginPath(); g.arc(px, py, 49, 0, 7); g.fillStyle = "#383837"; g.fill();
  g.lineWidth = 2;
  g.strokeStyle = "rgba(0,0,0,0.4)"; g.beginPath(); g.arc(px, py, 49, Math.PI, 1.8 * Math.PI); g.stroke();
  g.strokeStyle = "rgba(220,218,200,0.2)"; g.beginPath(); g.arc(px, py, 49, 0, 0.8 * Math.PI); g.stroke();

  // greasy film round the keys: one soft dull darkening
  const grease = (cx, cy, rx, ry, n) => {
    soft(cx, cy, rx * 1.15, "22,16,8", 0.42, 1, ry / rx);
    for (let k = 0; k < n; k++) {
      const a = r() * 7, d = 0.45 + r() * 0.65;
      soft(cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, 4 + r() * 9, r() < 0.76 ? "22,15,6" : "116,94,56", 0.23);
    }
  };
  grease(px - 4, py + 6, 64, 56, 120);
  for (const b of BUTTONS) grease(X(b.u), Y(b.v), 29, 19, 34);
  grease(X(2), Y(-63), 95, 40, 90);

  // the keys themselves
  g.fillStyle = "#5b5a55";
  g.save(); g.translate(px, py);
  const a = PAD.w * PX, e = PAD.r * PX;
  g.fillRect(-a, -e, 2 * a, 2 * e); g.fillRect(-e, -a, 2 * e, 2 * a);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = "rgba(190,184,164,0.8)";
    g.beginPath(); g.moveTo(0, -e + 6); g.lineTo(6, -e + 14); g.lineTo(-6, -e + 14); g.fill();
    g.rotate(Math.PI / 2);
  }
  g.fillStyle = "#6a685f"; g.beginPath(); g.arc(0, 0, 8 * PX, 0, 7); g.fill();
  word("OK", 0, 1, 12, 0.9, 0.5);
  g.restore();

  for (const b of BUTTONS) {
    const x = X(b.u), y = Y(b.v);
    if (b.gone) {
      // empty well: dim floor, the dome contact left behind
      fill(x - 24, y - 14, 48, 28, "#232321");
      fill(x - 24, y - 14, 48, 6, "rgba(0,0,0,0.4)");
      g.beginPath(); g.arc(x + 1, y + 1, 7, 0, 7); g.fillStyle = "#5c5a4e"; g.fill();
      g.beginPath(); g.arc(x + 1, y + 1, 3, 0, 7); g.fillStyle = "#35332c"; g.fill();
    } else {
      fill(x - 23, y - 13, 46, 26, "#5d5c57");
      fill(x - 19, y - 9, 38, 1.5, "rgba(225,220,200,0.2)");
      word(b.label, x, y + 1, 11, 0.85, 0.8);
      soft(x + (r() - 0.5) * 20, y + 6, 14, "28,22,12", 0.22);
    }
  }
  // speaker slots near the foot
  for (let i = -1; i <= 1; i++) {
    g.fillStyle = "#222221"; rr(X(-13), Y(-83 - i * 3.6), 26 * PX, 3.4, 1.7); g.fill();
    fill(X(-12), Y(-83 - i * 3.6) + 3.6, 24 * PX, 1.2, "rgba(220,218,200,0.18)");
  }
  g.restore();

  // back and plug
  const [bx, by, bw, bh] = SW.back;
  for (let k = 0; k < 16; k++) soft(bx + r() * bw, by + r() * bh, 12 + r() * 24, r() < 0.5 ? "140,135,122" : "10,10,10", 0.08);
  const [qx, qy, qw, qh] = SW.plug;
  fill(qx, qy, qw, qh, "#3f3f3d");
  for (let i = 0; i < 4; i++) { // grip ribs on the strain relief
    fill(qx, qy + 8 + i * 6, qw, 2.5, "rgba(0,0,0,0.4)");
    fill(qx, qy + 10.5 + i * 6, qw, 1.2, "rgba(220,215,200,0.14)");
  }
  fill(...SW.cable, "#31302e");
  for (let k = 0; k < 12; k++) soft(SW.cable[0] + r() * 124, SW.cable[1] + r() * 40, 8 + r() * 14, r() < 0.5 ? "130,120,105" : "0,0,0", 0.13);
  // cut end: sheath with its wires
  fill(...SW.end, "#31302e");
  for (const [dx, dy, c] of [[-6, -5, "#8a5a3c"], [7, -3, "#7a7a62"], [-2, 7, "#87473f"], [7, 8, "#8d8674"]]) soft(SW.end[0] + 20 + dx, SW.end[1] + 20 + dy, 7, "0,0,0", 0.3), g.fillStyle = c, g.beginPath(), g.arc(SW.end[0] + 20 + dx, SW.end[1] + 20 + dy, 4, 0, 7), g.fill();
  fill(...SW.side, "#41413e");
  fill(SW.side[0], SW.side[1], 26, 2.5, "rgba(230,225,205,0.2)");
  fill(SW.well[0], SW.well[1], 26, 14, "#2b2b29");
  fill(...SW.torn, "#80493f");
  for (let k = 0; k < 60; k++) soft(SW.torn[0] + r() * 56, SW.torn[1] + r() * 56, 2 + r() * 5, r() < 0.5 ? "175,125,110" : "60,30,24", 0.25);
  // bare case under the torn corner: split line and a screw boss, a little dirt
  const [wx, wy, ww, wh] = SW.wall;
  fill(wx, wy, ww, wh, "#42423f");
  fill(wx, wy, ww, 2, "rgba(230,225,205,0.2)");
  fill(wx, wy + 18, ww, 2, "rgba(0,0,0,0.55)");
  fill(wx, wy + 20, ww, 1.2, "rgba(220,215,200,0.22)");
  for (let k = 0; k < 90; k++) soft(wx + r() * ww, wy + wh - r() * r() * 22, 2 + r() * 6, "112,96,74", 0.14);

  // fine grain and slow unevenness everywhere
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  const lattice = (s, seed) => {
    const q = rng(seed), n = Math.ceil(512 / s) + 2;
    const t = Array.from({ length: n * n }, () => q() - 0.5);
    return (x, y) => {
      const i = Math.floor(x / s), j = Math.floor(y / s), fx = x / s - i, fy = y / s - j;
      const a = t[j * n + i], b = t[j * n + i + 1], c = t[(j + 1) * n + i], e = t[(j + 1) * n + i + 1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
    };
  };
  const fine = lattice(2, 5), slow = lattice(34, 11);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      const k = 1 + fine(x, y) * 0.13 + slow(x, y) * 0.11;
      d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- parts ----------
function swatchUV([x, y, w, h], fu, fv) {
  return [x + 2 + (w - 4) * fu, y + 2 + (h - 4) * fv];
}

function bumper() {
  const m = Mesh(), path = bumperPath(), n = path.length;
  const lens = [0];
  for (let i = 1; i < n; i++) {
    const a = path[i - 1](0, 1), b = path[i](0, 1);
    lens.push(lens[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const SCALE = 1.35; // strip pixels per mm; only whole spans go into each strip
  const slot = [];
  let row = 0, x = 0;
  for (let i = 0; i < n - 1; i++) {
    const w = (lens[i + 1] - lens[i]) * SCALE;
    if (x + w > STRIP.w) { row++; x = 0; }
    slot.push([STRIP.x + x, STRIP.x + x + w, row * STRIP.step]);
    x += w;
  }
  const PV = [64, 46, 18, 2]; // strip rows for profile points 1..4
  for (let band = 1; band <= 3; band++) {
    const ring = (i, k) => P(...path[i](PROFILE[k][0], k), PROFILE[k][1]);
    // one normal per span, then averaged at each path point for a smooth sweep
    const span = [];
    for (let i = 0; i < n - 1; i++) {
      const a = ring(i, band), b = ring(i + 1, band), c = ring(i + 1, band + 1), d = ring(i, band + 1);
      const nn = new THREE.Vector3().crossVectors(c.clone().sub(a), d.clone().sub(b)).normalize();
      const tang = b.clone().sub(a).normalize();
      const outward = new THREE.Vector3().crossVectors(tang, UP).normalize(); // path is anticlockwise seen from above
      const ref = band === 3 ? UP : band === 2 ? outward.clone().add(UP) : outward;
      if (nn.dot(ref) < 0) nn.negate();
      span.push(nn);
    }
    const vn = (i) => new THREE.Vector3().add(span[Math.max(0, i - 1)]).add(span[Math.min(n - 2, i)]).normalize();
    for (let i = 0; i < n - 1; i++) {
      const [x0, x1, y0] = slot[i];
      m.quad(
        [ring(i, band), ring(i + 1, band), ring(i + 1, band + 1), ring(i, band + 1)],
        [[x0, y0 + PV[band - 1]], [x1, y0 + PV[band - 1]], [x1, y0 + PV[band]], [x0, y0 + PV[band]]],
        span[i],
        [vn(i), vn(i + 1), vn(i + 1), vn(i)]
      );
    }
  }
  // torn ends, showing the thickness of the rubber
  for (const [i, j] of [[0, 1], [n - 1, n - 2]]) {
    const pts = PROFILE.map(([d, y], k) => P(...path[i](d, k), y));
    const uvs = PROFILE.map(([d, y]) => swatchUV(SW.torn, d / 11, 1 - y / 36));
    const out = P(...path[i](5, 1), 0).sub(P(...path[j](5, 1), 0)).normalize();
    const flat = PROFILE.map(([d, y]) => new THREE.Vector2(d, y));
    for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) m.tri(f.map((k) => pts[k]), f.map((k) => uvs[k]), out);
  }
  return m.geometry();
}

function body() {
  const m = Mesh(), path = bumperPath(), last = path.length - 1;
  const endA = path[last](B, 5), endB = path[0](B, 5);
  const arc = [at("bl", 205, B), at("bl", 250, B)];
  const floorA = path[last](B, 0), floorB = path[0](B, 0);

  const holes = BUTTONS.filter((b) => b.gone).map((b) => rect(b.u, b.v, BW + 1, BH + 1));
  const face = [...path.map((f) => f(11, 4)), endA, ...arc, endB];
  plate(m, face, holes, FACE_Y, faceUV, UP);

  // back, on the ground
  const back = [...path.map((f) => f(0, 1)), floorA, ...arc, floorB];
  plate(m, back, [], 0, (u, v) => swatchUV(SW.back, (u + 60) / 120, (102.5 - v) / 205), DOWN);

  // bare case side at the torn corner
  const low = [floorA, ...arc, floorB], high = [endA, ...arc, endB];
  const nrm = (p) => P(p[0] + 29, p[1] + 76.5, 0).normalize();
  const nn = [new THREE.Vector3(-1, 0, 0), nrm(arc[0]), nrm(arc[1]), new THREE.Vector3(0, 0, 1)];
  for (let i = 0; i < 3; i++) {
    m.quad(
      [P(...low[i], 0), P(...low[i + 1], 0), P(...high[i + 1], FACE_Y), P(...high[i], FACE_Y)],
      [swatchUV(SW.wall, i / 3, 1), swatchUV(SW.wall, (i + 1) / 3, 1), swatchUV(SW.wall, (i + 1) / 3, 0), swatchUV(SW.wall, i / 3, 0)],
      nrm(arc[Math.min(1, i)]),
      [nn[i], nn[i + 1], nn[i + 1], nn[i]]
    );
  }

  // wells left by the two lost buttons
  for (const h of holes) {
    const c = [(h[0][0] + h[2][0]) / 2, (h[0][1] + h[2][1]) / 2];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const inward = P(c[0] - (h[i][0] + h[j][0]) / 2, c[1] - (h[i][1] + h[j][1]) / 2, 0).normalize();
      m.quad(
        [P(...h[i], FACE_Y), P(...h[j], FACE_Y), P(...h[j], FACE_Y - 4.5), P(...h[i], FACE_Y - 4.5)],
        [swatchUV(SW.well, 0, 0), swatchUV(SW.well, 1, 0), swatchUV(SW.well, 1, 1), swatchUV(SW.well, 0, 1)],
        inward
      );
    }
    plate(m, h, [], FACE_Y - 4.5, faceUV, UP);
  }
  return m.geometry();
}

function buttons() {
  const m = Mesh(), side = [SW.side[0], SW.side[1]];
  for (const b of BUTTONS) if (!b.gone) key(m, rect(b.u, b.v, BW, BH), rect(b.u, b.v, BW - 3, BH - 3), FACE_Y, 35, side);
  return m.geometry();
}

function fourWayPad() {
  const m = Mesh(), side = [SW.side[0], SW.side[1]];
  const cross = (r, w) => [
    [-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w],
    [w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w],
  ].map(([u, v]) => [PAD.u + u, PAD.v + v]);
  key(m, cross(PAD.r, PAD.w), cross(PAD.r - 1.5, PAD.w - 1), FACE_Y, 34.5, side);
  const hex = (r) => Array.from({ length: 6 }, (_, i) => [PAD.u + r * Math.cos((i * Math.PI) / 3), PAD.v + r * Math.sin((i * Math.PI) / 3)]);
  key(m, hex(8), hex(6.3), 34.5, 37, side);
  return m.geometry();
}

function cable() {
  const m = Mesh();
  const R = 4.6; // circle round the cable's three-sided section (8 mm thick)
  const loop = (c, across, up, hw, hh) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) =>
    c.clone().addScaledVector(across, a * hw).addScaledVector(up, b * hh));
  // flat side down, ridge on top
  const tri = (c, across, up) => [210, 330, 90].map((deg) => c.clone()
    .addScaledVector(across, R * Math.cos((deg * Math.PI) / 180)).addScaledVector(up, R * Math.sin((deg * Math.PI) / 180)));
  const across = new THREE.Vector3(1, 0, 0);

  // plug in the socket and its strain relief
  const c0 = P(0, 102.5, 15), c1 = P(0, 120, 15), c2 = P(0, 134, 13);
  const r0 = loop(c0, across, UP, 14, 8.5), r1 = loop(c1, across, UP, 11, 7), start = tri(c2, across, UP);
  const q = (fu, fv) => swatchUV(SW.plug, fu, fv);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const out = r0[i].clone().add(r0[j]).multiplyScalar(0.5).sub(c0);
    m.quad([r0[i], r0[j], r1[j], r1[i]], [q(0, 1), q(1, 1), q(1, 0.75), q(0, 0.75)], out);
  }
  // the four-sided relief closes onto the three-sided cable
  const [a, b, t] = start;
  for (const [tris, fu] of [
    [[r1[0], r1[1], b], 0], [[r1[0], b, a], 0], // under
    [[r1[1], r1[2], b], 1], [[r1[2], t, b], 1], // one side
    [[r1[2], r1[3], t], 0], // top
    [[r1[3], a, t], 1], [[r1[3], r1[0], a], 1], // other side
  ]) {
    const out = tris[0].clone().add(tris[1]).add(tris[2]).multiplyScalar(1 / 3).sub(c1.clone().lerp(c2, 0.5));
    out.addScaledVector(dirOf(c1, c2), -out.dot(dirOf(c1, c2)));
    m.tri(tris, tris.map((p) => q(p === a || p === b || p === t ? fu : 1 - fu, p === a || p === b || p === t ? 0 : 0.75)), out);
  }

  // the stub: drops straight off the relief, then lies and curls round the right side
  const ss = [0, 9, 18, 28, 38, 48, 58, 68, 78, 89, 99, 110, 120];
  const smooth = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const heading = (s) => 2.75 * Math.max(0, s - 14 + 10 * (1 - smooth(4, 34, s))) / 106 * smooth(4, 24, s);
  const low = R / 2; // centre height with the flat side on the ground
  const height = (s) => low + (13 - low) * (1 - smooth(-6, 36, s));
  let u = 0, v = 134, done = 0;
  const centres = [], dirs = [];
  for (const s of ss) {
    while (done < s - 1e-6) { u += Math.sin(heading(done + 0.5)); v += Math.cos(heading(done + 0.5)); done++; }
    centres.push(P(u, v, height(s)));
    const dy = height(s + 0.5) - height(s - 0.5);
    dirs.push(P(Math.sin(heading(s)), Math.cos(heading(s)), dy).normalize());
  }
  let prev = start;
  for (let k = 1; k < ss.length; k++) {
    const side = new THREE.Vector3().crossVectors(dirs[k], UP).normalize();
    const up = new THREE.Vector3().crossVectors(side, dirs[k]).normalize();
    const ring = tri(centres[k], side, up);
    const c0 = centres[k - 1], c1 = centres[k], f0 = ss[k - 1] / 120, f1 = ss[k] / 120;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      const out = prev[i].clone().add(prev[j]).multiplyScalar(0.5).sub(c0);
      const nn = [prev[i].clone().sub(c0), prev[j].clone().sub(c0), ring[j].clone().sub(c1), ring[i].clone().sub(c1)].map((n) => n.normalize());
      m.quad([prev[i], prev[j], ring[j], ring[i]],
        [swatchUV(SW.cable, f0, i / 3), swatchUV(SW.cable, f0, (i + 1) / 3), swatchUV(SW.cable, f1, (i + 1) / 3), swatchUV(SW.cable, f1, i / 3)], out, nn);
    }
    prev = ring;
  }
  m.tri(prev, [swatchUV(SW.end, 0, 1), swatchUV(SW.end, 1, 1), swatchUV(SW.end, 0.5, 0)], dirs[dirs.length - 1]);
  return m.geometry();
}

const dirOf = (a, b) => b.clone().sub(a).normalize();

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.82, metalness: 0 });
  const inner = new THREE.Group();
  for (const [name, geo] of [["body", body()], ["bumper", bumper()], ["buttons", buttons()], ["pad", fourWayPad()], ["cable", cable()]]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    inner.add(mesh);
  }
  inner.scale.setScalar(0.001);
  inner.rotation.y = (14 * Math.PI) / 180; // buttons to the front, cable end at the back

  // bake the turn and scale into the meshes, and centre it on the origin
  inner.updateMatrix();
  const box = new THREE.Box3();
  for (const mesh of inner.children) {
    mesh.geometry.applyMatrix4(inner.matrix);
    mesh.geometry.computeBoundingBox();
    box.union(mesh.geometry.boundingBox);
  }
  const c = box.getCenter(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = "diagnostic_scanner";
  for (const mesh of [...inner.children]) {
    mesh.geometry.translate(-c.x, -box.min.y, -c.z);
    group.add(mesh);
  }
  return group;
}
