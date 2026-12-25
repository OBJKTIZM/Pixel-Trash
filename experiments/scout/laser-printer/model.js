// Junked office laser printer: 400 wide, 430 deep, 300 tall before the damage.
// Front door hangs open on its right hinge, the paper cassette is pulled halfway out and empty.
import * as THREE from "three";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
const neg = (v) => v.clone().negate();

// body
const HW = 0.2, CH = 0.008, IW = HW - CH;
const zF = 0.215, zB = -0.215, zBase = 0.193, yLedge = 0.086;
const yTop = (z) => (z < -0.125 ? 0.3 : 0.3 - ((z + 0.125) / 0.323) * 0.012);
// output well
const WL = -0.155, WR = 0.085, WF = 0.15, WB = -0.1;
const WELL = [[WF, yTop(WF)], [0.122, 0.267], [0.08, 0.249], [0.022, 0.236], [-0.045, 0.231], [WB, 0.232]];
// front door opening, door, and the toner bay behind it
const OP = { l: -0.17, r: 0.105, b: 0.112, t: 0.246, z: 0.108 };
const DR = { l: -0.168, r: 0.103, b: 0.114, t: 0.243, zb: 0.201 };
const PULL = 0.18, DOOR_OPEN = THREE.MathUtils.degToRad(80), DOOR_SAG = THREE.MathUtils.degToRad(13);
const TRAY = { hw: 0.184, t: 0.004, zf: zBase, zb: zBase - 0.35, y0: 0.008, yf: 0.012, yt: 0.07 };
const PAN = { l: 0.102, r: 0.183, b: 0.048, f: 0.182 };
const WINDOW_SIDE = 1; // +1: the right side faced the window

/* ---------- atlas ---------- */
const SIZE = 1024, PAD = 4;
const R = {};
function region(name, w, h, O, U, V, kind, d = 1) { R[name] = { name, w, h, O, U, V, kind, d }; }
region("top", 0.4, 0.43, V3(-HW, 0.3, zB), X, Z, "top", 1.05);
region("right", 0.43, 0.3, V3(HW, 0.3, zF), neg(Z), neg(Y), "right", 1.05);
region("left", 0.43, 0.3, V3(-HW, 0.3, zB), Z, neg(Y), "left", 0.9);
region("front", 0.4, 0.3, V3(-HW, 0.3, zF), X, neg(Y), "front", 1.15);
region("back", 0.4, 0.3, V3(HW, 0.3, zB), neg(X), neg(Y), "back", 0.7);
region("wellL", 0.27, 0.08, V3(WL, 0.3, 0.16), neg(Z), neg(Y), "well", 0.8);
region("wellR", 0.27, 0.08, V3(WR, 0.3, -0.11), Z, neg(Y), "well", 0.8);
region("wellB", 0.24, 0.08, V3(WL, 0.3, WB), X, neg(Y), "well", 1);
region("doorOut", DR.r - DR.l, DR.t - DR.b, V3(DR.l, DR.t, zF), X, neg(Y), "front", 1.15);
region("doorIn", DR.r - DR.l, DR.t - DR.b, V3(DR.l, DR.b, DR.zb), X, Y, "inner", 1.15);
region("drawer", 0.4, 0.084, V3(-HW, 0.084, zF), X, neg(Y), "grey", 1.15);
region("tray", 0.37, 0.35, V3(-0.185, TRAY.yf, TRAY.zb), X, Z, "tray", 0.9);
region("wall", 0.35, 0.075, V3(0, 0.075, TRAY.zb), Z, neg(Y), "grey", 0.8);
region("guide", 0.1, 0.06, V3(0, 0, 0), X, Y, "guide", 0.8);
region("cart", 0.23, 0.11, V3(-0.147, 0.2, 0.19), X, neg(Y), "cart", 1.1);
region("cartTop", 0.23, 0.09, V3(-0.147, 0.19, 0.108), X, Z, "cart", 0.9);
region("cav", 0.14, 0.1, V3(0, 0, 0), X, Y, "cav", 0.7);
region("bottom", 0.4, 0.41, V3(-HW, 0, zB), X, Z, "back", 0.3);
region("under", 0.37, 0.35, V3(-0.185, TRAY.y0, TRAY.zb), X, Z, "grey", 0.3);
region("panel", PAN.r - PAN.l, PAN.f - PAN.b, V3(PAN.l, 0.3, PAN.b), X, Z, "panel", 2.0);

function pack(S) {
  const list = Object.values(R).map((r) => {
    r.s = S * r.d; r.pw = Math.ceil(r.w * r.s); r.ph = Math.ceil(r.h * r.s); return r;
  }).sort((a, b) => b.ph - a.ph || b.pw - a.pw);
  // skyline packing
  const sky = new Array(SIZE).fill(0);
  for (const r of list) {
    const w = r.pw + PAD * 2, h = r.ph + PAD * 2;
    if (w > SIZE) return false;
    let best = null;
    for (let x = 0; x + w <= SIZE; x += 2) {
      let y = 0;
      for (let i = x; i < x + w; i++) if (sky[i] > y) y = sky[i];
      if (!best || y < best.y) best = { x, y };
    }
    if (best.y + h > SIZE) return false;
    r.px = best.x + PAD; r.py = best.y + PAD;
    sky.fill(best.y + h, best.x, best.x + w);
  }
  return true;
}

/* ---------- noise ---------- */
function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w);
}
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/* ---------- paint ---------- */
const OFFWHITE = [188, 188, 180], YELLOW = [178, 163, 125], GREY = [118, 121, 121];

function baseColour(r, p, u, v) {
  const slow = noise(p.x * 11 + 3, p.y * 11, p.z * 11) * 0.65 + noise(p.x * 27, p.y * 27 + 7, p.z * 27) * 0.35;
  let c, yel = 0;
  const win = r.kind === (WINDOW_SIDE > 0 ? "right" : "left");
  switch (r.kind) {
    case "top": yel = 0.8 + (slow - 0.5) * 0.9; break;
    case "right": case "left":
      yel = win ? 0.72 + (slow - 0.5) * 1.1 + (p.y - 0.17) * 1.2 : 0.14 + (slow - 0.5) * 0.3;
      break;
    case "well": yel = 0.45 + (slow - 0.5) * 0.6; break;
    case "panel": yel = 0.5; break;
    default: yel = 0.14 + (slow - 0.5) * 0.3 + smooth(0.25, 0.3, p.y) * 0.3;
  }
  c = mix(OFFWHITE, YELLOW, clamp(yel));
  if (r.kind === "grey" || r.kind === "tray") c = GREY;
  if (r.kind === "guide") c = [84, 87, 89];
  if (r.kind === "inner") c = [168, 167, 158];
  if (r.kind === "cart") c = [56, 57, 59];
  if (r.kind === "panel") c = mix([150, 150, 143], c, 0.25);
  if (r.kind === "cav") c = mix([78, 76, 71], [34, 33, 32], smooth(0.02, 0.09, v));
  const soft = 1 + (slow - 0.5) * 0.085 + (noise(p.x * 60, p.y * 60, p.z * 60) - 0.5) * 0.03;
  return [c[0] * soft, c[1] * soft, c[2] * soft];
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(SIZE, SIZE);
  for (let i = 0; i < img.data.length; i += 4) img.data.set([150, 148, 138, 255], i);
  const p = V3(0, 0, 0);
  for (const r of Object.values(R)) {
    for (let j = -PAD; j < r.ph + PAD; j++) {
      for (let i = -PAD; i < r.pw + PAD; i++) {
        const u = (i + 0.5) / r.s, v = (j + 0.5) / r.s;
        p.copy(r.O).addScaledVector(r.U, u).addScaledVector(r.V, v);
        const c = baseColour(r, p, u, v);
        const gx = r.px + i, gy = r.py + j;
        const grain = 1 + (noise(gx / 1.7, gy / 1.7, 5) - 0.5) * 0.11 + (hash(gx, gy, 9) - 0.5) * 0.035;
        const k = (gy * SIZE + gx) * 4;
        img.data[k] = c[0] * grain; img.data[k + 1] = c[1] * grain; img.data[k + 2] = c[2] * grain;
      }
    }
  }
  g.putImageData(img, 0, 0);

  const rand = rng(4127);
  // draw in millimetres inside a region
  function on(name, fn) {
    const r = R[name];
    g.save();
    g.beginPath(); g.rect(r.px - PAD, r.py - PAD, r.pw + PAD * 2, r.ph + PAD * 2); g.clip();
    g.translate(r.px, r.py); g.scale(r.s / 1000, r.s / 1000);
    fn(r.w * 1000, r.h * 1000);
    g.restore();
  }
  const rr = (x, y, w, h, rad, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, rad); g.fill(); };
  const line = (x1, y1, x2, y2, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round";
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  };
  // moulded seam: grime in the gap, lit lip under it
  const seam = (x1, y1, x2, y2, w = 2.2) => {
    const vert = Math.abs(x2 - x1) < Math.abs(y2 - y1);
    line(x1, y1, x2, y2, "rgba(66,60,48,0.62)", w);
    line(x1 + (vert ? w : 0), y1 + (vert ? 0 : w), x2 + (vert ? w : 0), y2 + (vert ? 0 : w), "rgba(245,242,228,0.45)", w * 0.7);
  };
  // soft dab
  const dab = (x, y, rad, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.5, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const cloud = (cx, cy, sx, sy, n, r0, r1, col, a) => {
    for (let i = 0; i < n; i++) dab(cx + gauss() * sx, cy + gauss() * sy, r0 + rand() * (r1 - r0), col, a * (0.4 + rand() * 0.8));
  };
  const text = (s, x, y, size, col = "rgba(58,57,52,0.82)", align = "center", weight = 700) => {
    g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`; g.textAlign = align; g.textBaseline = "middle";
    g.fillStyle = col; g.fillText(s, x, y);
  };
  // louvred vent: slots with a lit lip, grey dust felted into them in one or two places
  const vent = (x, y, w, n, pitch, slot, clogAt) => {
    rr(x - 8, y - 8, w + 16, n * pitch + 12, 6, "rgba(70,64,50,0.10)");
    const h = n * pitch;
    for (let i = 0; i < n; i++) {
      const yy = y + i * pitch;
      rr(x, yy - 1.6, w, slot, slot / 2, "rgba(245,242,228,0.55)");
      rr(x, yy, w, slot, slot / 2, "rgba(38,36,32,0.88)");
      for (let xx = x + 2; xx < x + w - 2; xx += 1.5) {
        let felt = 0;
        for (const [fx, fy, sx, sy] of clogAt) {
          const d = Math.hypot((xx - x - w * fx) / (w * sx * 2.2), (yy - y - h * fy) / (h * sy * 2.2));
          felt = Math.max(felt, 1 - smooth(0.45, 1.25, d + (noise(xx / 13, yy / 9, 4) - 0.5) * 0.9));
        }
        if (felt > 0.02) for (let k = 0; k < 2; k++) {
          dab(xx + gauss() * 2, yy + slot / 2 + gauss() * slot * 0.45, 2 + rand() * 2.6,
            rand() < 0.3 ? "170,167,156" : "134,131,122", felt * 0.75);
        }
      }
    }
    // fluff spilling over the louvres
    for (const [fx, fy, sx, sy, m] of clogAt) cloud(x + w * fx, y + h * fy, w * sx, h * sy, m, 1, 3.2, "146,142,131", 0.5);
    cloud(x + w / 2, y + h / 2, w * 0.6, h * 0.6, 90, 2, 6, "122,118,108", 0.16);
  };
  const toner = "24,23,23";

  on("front", (W, H) => {
    const sx = (x) => (x + HW) * 1000, sy = (y) => (0.3 - y) * 1000;
    const l = sx(OP.l), r = sx(OP.r), t = sy(OP.t), b = sy(OP.b);
    seam(0, sy(0.256), W, sy(0.256));
    // gap round the opening
    g.strokeStyle = "rgba(52,47,38,0.7)"; g.lineWidth = 4; g.strokeRect(l - 1, t - 1, r - l + 2, b - t + 2);
    line(l, b + 3.5, r, b + 3.5, "rgba(245,242,228,0.45)", 2);
    // name plate side
    const cx = (r + W) / 2 - 2;
    text("VELDANE", cx + 3, t + 16, 14, "rgba(60,60,58,0.85)");
    text("VX 340", cx + 3, t + 33, 10, "rgba(70,69,64,0.75)", "center", 400);
    line(cx - 30, t + 43, cx + 30, t + 43, "rgba(96,98,100,0.6)", 2);
    for (let i = 0; i < 5; i++) { // little speaker-like side vent
      rr(cx - 24, b - 42 + i * 8, 48, 3, 1.5, "rgba(245,242,228,0.5)");
      rr(cx - 24, b - 41 + i * 8, 48, 3, 1.5, "rgba(54,50,42,0.75)");
    }
    cloud(cx, b - 26, 18, 14, 60, 2, 6, "140,137,128", 0.35);
    // broken left hinge: a torn socket
    rr(l + 3, b - 1, 17, 9, 2, "rgba(30,28,25,0.85)");
    // toner smudged round the door, heaviest low down
    const ring = (n, a, sp, r0, r1) => {
      for (let i = 0; i < n; i++) {
        const k = rand() * 4 | 0, f = rand();
        let x = k < 2 ? l + f * (r - l) : k === 2 ? l : r;
        let y = k < 2 ? (k === 0 ? t : b) : t + f * (b - t);
        const heavy = smooth(t, b, y) * 0.8 + noise(x / 38, y / 38, 2) * 0.9;
        x += gauss() * sp * heavy; y += gauss() * sp * heavy;
        dab(x, y, r0 + rand() * (r1 - r0), toner, a * heavy);
      }
    };
    ring(330, 0.16, 16, 5, 17);
    ring(700, 0.3, 11, 1.5, 6);
    ring(500, 0.45, 22, 0.6, 1.8);
    cloud(l + 25, b + 5, 34, 9, 130, 3, 12, toner, 0.34);
    cloud(r - 8, b - 6, 14, 22, 80, 3, 11, toner, 0.34);
    cloud(l + 120, b + 3, 70, 5, 100, 2, 7, toner, 0.26);
    // a thumb drag, soft at both ends
    for (let i = 0; i < 26; i++) dab(r + 6 + i * 1.3, t + 74 + i * 0.6, 7, toner, 0.11 * Math.sin((i / 25) * Math.PI));
  });

  on("doorOut", (W, H) => {
    const gx = (-0.0325 - DR.l) * 1000;
    rr(gx - 48, 4, 96, 26, 12, "rgba(70,66,54,0.55)");
    rr(gx - 44, 13, 88, 18, 8, "rgba(120,114,96,0.45)");
    line(gx - 40, 33, gx + 40, 33, "rgba(245,242,228,0.6)", 2.5);
    g.strokeStyle = "rgba(70,64,50,0.4)"; g.lineWidth = 1.8; g.strokeRect(14, 40, W - 28, H - 52);
    for (let i = 0; i < 260; i++) {
      const k = rand() * 4 | 0, f = rand();
      const x = k < 2 ? f * W : k === 2 ? 0 : W, y = k < 2 ? (k === 0 ? 0 : H) : f * H;
      const heavy = 0.35 + noise(x / 30, y / 30, 8);
      dab(x + gauss() * 14, y + gauss() * 14, 3 + rand() * 12, toner, 0.2 * heavy);
    }
    cloud(gx, 8, 34, 8, 80, 2, 7, toner, 0.3);
  });

  on("doorIn", (W, H) => {
    // v runs from the hinge edge (0) to the grip edge
    for (let i = 0; i < 7; i++) {
      const x = 22 + i * (W - 44) / 6;
      line(x, 12, x, 46, "rgba(60,56,46,0.5)", 3); line(x + 3, 12, x + 3, 46, "rgba(245,242,228,0.45)", 2);
    }
    seam(12, 54, W - 12, 54);
    // instruction label
    rr(62, 66, 148, 50, 3, "rgba(203,200,186,0.92)");
    for (let i = 0; i < 3; i++) {
      const x = 68 + i * 47;
      text(String(i + 1), x + 4, 74, 11);
      g.strokeStyle = "rgba(60,60,58,0.75)"; g.lineWidth = 1.6; g.strokeRect(x + 6, 85, 30, 17);
      rr(x + 11, 89, 20, 6, 3, "rgba(60,60,58,0.7)");
      line(x + 14 + i * 3, 108, x + 28 + i * 3, 108, "rgba(60,60,58,0.75)", 2);
    }
    rr(W / 2 - 42, H - 17, 84, 12, 6, "rgba(62,58,48,0.6)");
    for (let i = 0; i < 1500; i++) {
      const x = rand() * W;
      const end = 0.55 + Math.abs(x / W - 0.5) * 1.1;
      const y = Math.abs(gauss()) * 74 * end;
      const dense = smooth(0.25, 0.85, noise(x / 34, y / 22, 6) * 0.7 + noise(x / 11, y / 9, 3) * 0.3);
      if (i % 3) dab(x, y, 0.6 + rand() * 1.6, toner, 0.65 * dense);
      else dab(x, y, 3 + rand() * 6, toner, 0.3 * dense);
    }
    cloud(W * 0.3, H - 30, 40, 20, 60, 2, 8, toner, 0.2);
  });

  const side = (name, mirror) => on(name, (W, H) => {
    // u measured from the front on the right side, from the back on the left
    const fx = (d) => (mirror ? W - d : d);
    const Yy = (y) => (0.3 - y) * 1000;
    seam(0, Yy(0.256), W, Yy(0.256));
    seam(mirror ? 0 : 24, Yy(yLedge), mirror ? W - 24 : W, Yy(yLedge));
    seam(fx(150), Yy(0.254), fx(150), Yy(0.09), 2);
    // hand hold
    const hx = fx(75) - 40;
    rr(hx, Yy(0.135), 80, 26, 8, "rgba(245,242,228,0.45)");
    rr(hx, Yy(0.135) - 2, 80, 24, 8, "rgba(66,61,49,0.66)");
    rr(hx + 4, Yy(0.135) + 8, 72, 12, 6, "rgba(130,122,100,0.6)");
    const vx = mirror ? W - 385 : 205;
    vent(vx, Yy(0.23), 175, 9, 13, 6, mirror
      ? [[0.32, 0.68, 0.3, 0.27, 160], [0.76, 0.24, 0.18, 0.17, 60]]
      : [[0.66, 0.68, 0.32, 0.28, 190], [0.2, 0.2, 0.19, 0.19, 70]]);
    // grey-brown grime settled in the lower seam
    cloud(W * 0.5, Yy(yLedge) - 1, W * 0.45, 2.5, 150, 2, 5, "96,86,68", 0.16);
  });
  side("right", false);
  side("left", true);

  on("back", (W, H) => {
    const Yy = (y) => (0.3 - y) * 1000;
    seam(0, Yy(0.256), W, Yy(0.256));
    g.strokeStyle = "rgba(66,60,48,0.6)"; g.lineWidth = 2.4; g.strokeRect(60, 60, 280, 76);
    rr(176, 64, 48, 9, 4, "rgba(56,52,42,0.7)");
    vent(45, Yy(0.14), 130, 5, 13, 6, [[0.4, 0.6, 0.25, 0.25, 80]]);
    rr(285, Yy(0.075), 46, 34, 4, "rgba(30,29,27,0.9)");
    for (const x of [295, 306, 317]) rr(x, Yy(0.075) + 12, 4, 10, 1, "rgba(150,145,128,0.9)");
    rr(232, Yy(0.065), 24, 20, 2, "rgba(30,29,27,0.9)"); rr(236, Yy(0.065) + 8, 16, 5, 1, "rgba(140,138,128,0.9)");
    rr(210, Yy(0.135), 110, 44, 2, "rgba(206,204,192,0.9)");
    text("VELDANE VX 340", 265, Yy(0.135) + 11, 9);
    text("220-240V  50Hz  4.2A", 265, Yy(0.135) + 24, 7, undefined, "center", 400);
    for (let x = 226, i = 0; x < 304; x += 3 + (i++ % 3)) rr(x, Yy(0.135) + 31, 1.4 + (i % 2), 9, 0, "rgba(40,40,38,0.8)");
  });

  on("top", (W, H) => {
    const tx = (x) => (x + HW) * 1000, tz = (z) => (z - zB) * 1000;
    // well rim: grime in the corner
    g.strokeStyle = "rgba(92,82,60,0.35)"; g.lineWidth = 4;
    g.strokeRect(tx(WL) - 3, tz(WB) - 3, (WR - WL) * 1000 + 6, (WF - WB) * 1000 + 6);
    g.strokeStyle = "rgba(245,240,220,0.4)"; g.lineWidth = 2;
    g.strokeRect(tx(WL) - 6, tz(WB) - 6, (WR - WL) * 1000 + 12, (WF - WB) * 1000 + 12);
    // ribs that the sheets slide on
    for (const x of [-0.12, -0.08, -0.035, 0.01, 0.05]) {
      line(tx(x), tz(-0.078), tx(x), tz(0.104), "rgba(250,246,228,0.55)", 4);
      line(tx(x) + 4, tz(-0.078), tx(x) + 4, tz(0.104), "rgba(80,71,50,0.42)", 3);
    }
    // shade lies in the deep end
    const gr = g.createLinearGradient(0, tz(WB), 0, tz(0.08));
    gr.addColorStop(0, "rgba(60,52,36,0.3)"); gr.addColorStop(1, "rgba(60,52,36,0)");
    g.fillStyle = gr; g.fillRect(tx(WL), tz(WB), (WR - WL) * 1000, (0.08 - WB) * 1000);
    // rear cover
    seam(0, tz(-0.135), W, tz(-0.135));
    seam(tx(-0.12), tz(-0.135), tx(-0.12), tz(-0.2), 2);
    seam(tx(0.12), tz(-0.135), tx(0.12), tz(-0.2), 2);
    seam(tx(0.096), tz(-0.1), tx(0.096), tz(0.042), 2);
    vent(tx(0.11), tz(-0.09), 66, 6, 11, 5, [[0.55, 0.55, 0.34, 0.3, 60]]);
  });

  const wellWall = (name) => on(name, (W) => {
    seam(0, 8, W, 8, 1.6);
    cloud(W / 2, 62, W / 2, 9, 130, 3, 9, "92,82,62", 0.1);
  });
  wellWall("wellL"); wellWall("wellR");
  on("wellB", (W) => {
    const top = (0.3 - yTop(WB)) * 1000;
    rr(16, top + 24, W - 32, 19, 6, "rgba(245,240,220,0.5)");
    rr(16, top + 22, W - 32, 17, 6, "rgba(30,28,24,0.92)");
    for (let i = 0; i < 5; i++) rr(34 + i * 40, top + 29, 17, 10, 4, "rgba(92,92,90,0.95)");
    for (let i = 0; i < 9; i++) line(30 + i * 22.5, top + 44, 30 + i * 22.5, top + 62, "rgba(72,64,46,0.4)", 3);
  });

  on("panel", (W, H) => {
    g.strokeStyle = "rgba(48,46,40,0.55)"; g.lineWidth = 1.6; g.strokeRect(3, 3, W - 6, H - 6);
    // display, off, with a dust haze thicker low down
    rr(8, 9, W - 16, 40, 3, "rgba(232,230,216,0.7)");
    rr(8, 8, W - 16, 39, 3, "#2f3230");
    rr(12, 12, W - 24, 31, 1, "#465249");
    const gr = g.createLinearGradient(0, 14, 0, 43);
    gr.addColorStop(0, "rgba(160,160,148,0.05)"); gr.addColorStop(1, "rgba(160,158,144,0.55)");
    g.fillStyle = gr; g.fillRect(12, 12, W - 24, 31);
    for (const [x, c, s] of [[14, "#5c7a4e", "READY"], [50, "#8a6a3a", "ERROR"]]) {
      dab(x, 58, 3.6, "30,30,26", 1); rr(x - 2, 56, 4, 4, 2, c);
      text(s, x + 6, 58.4, 6.4, undefined, "left");
    }
    const key = (x, y, rad, col = "#66696a") => {
      g.fillStyle = "rgba(48,44,36,0.8)"; g.beginPath(); g.arc(x, y + 1.3, rad + 1, 0, 7); g.fill();
      g.fillStyle = "#c9c8bc"; g.beginPath(); g.arc(x, y - 1, rad, 0, 7); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x, y, rad - 0.8, 0, 7); g.fill();
    };
    key(W / 2, 82, 9); text("OK", W / 2, 82, 7, "#d2d0c4");
    key(W / 2 - 24, 82, 6.5); key(W / 2 + 24, 82, 6.5);
    text("MENU", W / 2 - 24, 96, 6.4); text("BACK", W / 2 + 24, 96, 6.4);
    key(W / 2 - 18, 112, 7.5, "#7e5a50"); key(W / 2 + 18, 112, 7.5, "#5e6e58");
    text("STOP", W / 2 - 18, 126, 6.4); text("GO", W / 2 + 18, 126, 6.4);
    cloud(W / 2, 90, 30, 30, 50, 2, 7, "100,92,72", 0.14);
  });

  on("drawer", (W, H) => {
    const cy = 24;
    rr(W / 2 - 68, cy - 8, 136, 30, 10, "rgba(230,232,232,0.4)");
    rr(W / 2 - 68, cy - 10, 136, 29, 10, "rgba(36,38,40,0.85)");
    rr(W / 2 - 62, cy + 4, 124, 13, 6, "rgba(92,95,96,0.7)");
    seam(12, H - 13, W - 12, H - 13, 1.8);
    rr(318, 30, 56, 24, 2, "rgba(198,196,184,0.85)");
    text("TRAY 1", 346, 38, 10); text("250 SHEETS", 346, 48.5, 6.5, undefined, "center", 400);
    rr(28, 32, 16, 34, 2, "rgba(40,42,44,0.85)"); // paper level window
    rr(31, 58, 10, 5, 1, "rgba(150,110,80,0.9)");
  });

  on("tray", (W, H) => {
    const tx = (x) => (x + 0.185) * 1000, tz = (z) => (z - TRAY.zb) * 1000;
    // guide rails and size marks
    for (const z of [0.052, 0.092]) {
      line(tx(-0.14), tz(z), tx(0.14), tz(z), "rgba(34,36,38,0.6)", 6);
      line(tx(-0.14), tz(z) + 5, tx(0.14), tz(z) + 5, "rgba(212,214,214,0.4)", 2);
    }
    // steel lift plate with its cork pad
    rr(tx(-0.115), tz(0.112), 230, 70, 4, "rgba(40,42,44,0.55)");
    rr(tx(-0.112), tz(0.112) + 3, 224, 64, 3, "#8c9090");
    cloud(tx(0), tz(0.145), 70, 20, 90, 4, 14, "70,72,72", 0.14);
    rr(tx(-0.036), tz(0.138), 72, 32, 3, "#76634c");
    cloud(tx(0), tz(0.154), 22, 9, 70, 1, 3, "60,50,38", 0.4);
    for (const x of [-0.085, 0.085]) { rr(tx(x) - 5, tz(0.172), 10, 10, 5, "rgba(40,42,44,0.85)"); }
    const mark = "rgba(214,214,204,0.85)";
    text("A4", tx(-0.135), tz(0.072), 15, mark); text("LTR", tx(-0.135), tz(0.108), 13, mark);
    text("A5", tx(0.02), tz(0.024), 13, mark); text("B5", tx(0.075), tz(0.074), 13, mark);
    text("MAX", tx(0.14), tz(0.13), 11, mark);
    line(tx(0.127), tz(0.142), tx(0.153), tz(0.142), mark, 2.5);
    // shade inside the walls
    for (const [x0, x1] of [[0, 24], [W, W - 24]]) {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, "rgba(30,30,30,0.4)"); gr.addColorStop(1, "rgba(30,30,30,0)");
      g.fillStyle = gr; g.fillRect(Math.min(x0, x1), 0, 24, H);
    }
  });

  on("wall", (W) => {
    for (let x = 40; x < W; x += 52) {
      line(x, 16, x, 70, "rgba(40,42,44,0.45)", 3); line(x + 3, 16, x + 3, 70, "rgba(210,212,212,0.3)", 2);
    }
    seam(0, 14, W, 14, 1.6);
  });

  on("cart", (W, H) => {
    const cx = (x) => (x + 0.147) * 1000, cy = (y) => (0.2 - y) * 1000;
    rr(cx(-0.11), cy(0.162), 150, 30, 3, "#8f928f");
    text("TONER  VX-34", cx(-0.035), cy(0.162) + 11, 11, "#2c2d2c");
    text("BLACK  6000 PAGES", cx(-0.035), cy(0.162) + 23, 7, "#3a3b3a", "center", 400);
    for (let x = cx(0.052); x < cx(0.068); x += 5) line(x, cy(0.17), x, cy(0.128), "rgba(10,10,10,0.8)", 2.4);
    line(0, cy(0.179), W, cy(0.179), "rgba(160,162,164,0.35)", 2);
    cloud(W / 2, cy(0.117), 80, 8, 180, 1, 5, "8,8,8", 0.55);
    cloud(cx(-0.12), cy(0.14), 16, 22, 70, 2, 8, "8,8,8", 0.5);
  });
  on("cartTop", (W, H) => {
    for (let x = 18; x < W - 14; x += 24) {
      line(x, 14, x, H - 14, "rgba(10,10,10,0.7)", 3); line(x + 3, 14, x + 3, H - 14, "rgba(150,152,154,0.35)", 2);
    }
    cloud(W / 2, H / 2, W / 2, H / 3, 160, 2, 7, "130,128,120", 0.14);
  });
  on("cav", (W, H) => {
    cloud(W / 2, 12, W / 2, 10, 180, 1, 5, toner, 0.4);
    cloud(W / 2, 30, W / 2, 18, 150, 1, 3, "132,128,116", 0.25);
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */
function builder() {
  const pos = [], nor = [], uv = [];
  const uvOf = (r, p) => {
    const d = p.clone().sub(r.O);
    return [d.dot(r.U), d.dot(r.V)];
  };
  // one triangle, wound to face "out"; st are metres inside the region
  function tri(p, st, r, out, normals) {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    const order = n.dot(out) >= 0 ? [0, 1, 2] : [0, 2, 1];
    n.normalize(); if (n.dot(out) < 0) n.negate();
    for (const i of order) {
      pos.push(p[i].x, p[i].y, p[i].z);
      const nn = normals ? normals[i] : n;
      nor.push(nn.x, nn.y, nn.z);
      const u = clamp(st[i][0], -0.002, r.w + 0.002), v = clamp(st[i][1], -0.002, r.h + 0.002);
      uv.push((r.px + u * r.s) / SIZE, 1 - (r.py + v * r.s) / SIZE);
    }
  }
  return {
    // convex polygon, as a fan
    face(pts, out, name, st, normals) {
      const r = R[name], s = st || pts.map((p) => uvOf(r, p));
      for (let i = 1; i < pts.length - 1; i++) {
        tri([pts[0], pts[i], pts[i + 1]], [s[0], s[i], s[i + 1]], r, out,
          normals && [normals[0], normals[i], normals[i + 1]]);
      }
    },
    // any polygon, with holes
    poly(outer, holes, out, name, to2d) {
      const r = R[name];
      const c = outer.map(to2d), h = holes.map((q) => q.map(to2d));
      const all = outer.concat(...holes);
      for (const t of THREE.ShapeUtils.triangulateShape(c, h)) {
        const p = t.map((i) => all[i]);
        tri(p, p.map((q) => uvOf(r, q)), r, out);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      return g;
    },
  };
}
const rectXY = (l, r, b, t, z) => [V3(l, b, z), V3(r, b, z), V3(r, t, z), V3(l, t, z)];
const rectXZ = (l, r, z0, z1, y) => [V3(l, y, z0), V3(r, y, z0), V3(r, y, z1), V3(l, y, z1)];
const xy = (p) => new THREE.Vector2(p.x, p.y), xz = (p) => new THREE.Vector2(p.x, p.z), zy = (p) => new THREE.Vector2(p.z, p.y);

// five inward faces of a bay, darkening toward the back
function bay(b, l, r, y0, y1, zf, zb) {
  const d = zf - zb;
  const s = [[0, 0], [0.14, 0], [0.14, Math.min(d, 0.098)], [0, Math.min(d, 0.098)]];
  b.face([V3(l, y0, zf), V3(r, y0, zf), V3(r, y0, zb), V3(l, y0, zb)], Y, "cav", s);
  b.face([V3(l, y1, zf), V3(r, y1, zf), V3(r, y1, zb), V3(l, y1, zb)], neg(Y), "cav", s);
  b.face([V3(l, y0, zf), V3(l, y1, zf), V3(l, y1, zb), V3(l, y0, zb)], X, "cav", s);
  b.face([V3(r, y0, zf), V3(r, y1, zf), V3(r, y1, zb), V3(r, y0, zb)], neg(X), "cav", s);
  b.face(rectXY(l, r, y0, y1, zb), Z, "cav", [[0, 0.085], [0.14, 0.085], [0.14, 0.06], [0, 0.06]]);
}

function body() {
  const b = builder();
  const P = [[zB, 0], [zBase, 0], [zBase, yLedge], [zF, yLedge], [zF, 0.27], [0.198, yTop(0.198)],
    [-0.125, 0.3], [-0.2, 0.3], [zB, 0.285]];
  // inset profile for the side faces (the outline runs anticlockwise in z,y)
  const inset = P.map((p, i) => {
    const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length];
    const n = (p0, p1) => { const dz = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dz, dy); return [-dy / L, dz / L]; };
    const n1 = n(a, p), n2 = n(p, c);
    const k = CH / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
  const at = (p, x) => V3(x, p[1], p[0]);
  for (const s of [-1, 1]) {
    const name = s > 0 ? "right" : "left";
    for (let i = 0; i < P.length; i++) {
      const j = (i + 1) % P.length;
      const dz = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], L = Math.hypot(dz, dy);
      const out = V3(s, -dz / L, dy / L);
      // the top and front chamfers take the paint of the face they turn from
      const q = [at(P[i], s * IW), at(P[j], s * IW), at(inset[j], s * HW), at(inset[i], s * HW)];
      b.face(q, out, name);
    }
    b.poly(inset.map((p) => at(p, s * HW)), [], V3(s, 0, 0), name, zy);
  }
  // full-width faces
  b.face(rectXZ(-IW, IW, zB, zBase, 0), neg(Y), "bottom");
  b.poly(rectXY(-IW, IW, 0, yLedge, zBase), [rectXY(-0.187, 0.187, 0.005, 0.082, zBase)], Z, "front", xy);
  b.face(rectXZ(-IW, IW, zBase, zF, yLedge), neg(Y), "front", [[0, 0.21], [0.4, 0.21], [0.4, 0.23], [0, 0.23]]);
  b.poly(rectXY(-IW, IW, yLedge, 0.27, zF), [rectXY(OP.l, OP.r, OP.b, OP.t, zF)], Z, "front", xy);
  b.face([V3(-IW, 0.27, zF), V3(IW, 0.27, zF), V3(IW, yTop(0.198), 0.198), V3(-IW, yTop(0.198), 0.198)], V3(0, 1, 1), "front");
  const T = (x, z) => V3(x, yTop(z), z);
  b.poly([T(-IW, 0.198), T(IW, 0.198), T(IW, -0.125), T(-IW, -0.125)],
    [[T(WL, WF), T(WR, WF), T(WR, WB), T(WL, WB)]], Y, "top", xz);
  b.face([T(-IW, -0.125), T(IW, -0.125), V3(IW, 0.3, -0.2), V3(-IW, 0.3, -0.2)], Y, "top");
  b.face([V3(-IW, 0.3, -0.2), V3(IW, 0.3, -0.2), V3(IW, 0.285, zB), V3(-IW, 0.285, zB)], V3(0, 1, -1), "back");
  b.face(rectXY(-IW, IW, 0, 0.285, zB), neg(Z), "back");

  // output well: curved floor with smooth shading, end wall, side cheeks
  const nAt = (i) => {
    const a = WELL[Math.max(0, i - 1)], c = WELL[Math.min(WELL.length - 1, i + 1)];
    return V3(0, -(c[0] - a[0]), c[1] - a[1]).normalize().multiplyScalar(1);
  };
  for (let i = 0; i < WELL.length - 1; i++) {
    const [z0, y0] = WELL[i], [z1, y1] = WELL[i + 1];
    let n0 = nAt(i), n1 = nAt(i + 1);
    if (n0.y < 0) n0.negate(); if (n1.y < 0) n1.negate();
    b.face([V3(WL, y0, z0), V3(WR, y0, z0), V3(WR, y1, z1), V3(WL, y1, z1)], Y, "top", null, [n0, n0, n1, n1]);
  }
  b.face([V3(WL, 0.232, WB), V3(WR, 0.232, WB), T(WR, WB), T(WL, WB)], Z, "wellB");
  for (const [x, out, name] of [[WL, X, "wellL"], [WR, neg(X), "wellR"]]) {
    b.poly([...WELL.map(([z, y]) => V3(x, y, z)), T(x, WB)], [], out, name, zy);
  }

  // toner bay and cassette bay
  bay(b, OP.l, OP.r, OP.b, OP.t, zF, OP.z);
  bay(b, -0.187, 0.187, 0.005, 0.082, zBase, -0.165);

  // control strip, raised and tipped toward the user
  const lift = (z) => yTop(z) + 0.015 - ((z - PAN.b) / (PAN.f - PAN.b)) * 0.012;
  const lo = [T(PAN.l - 0.002, PAN.b - 0.003), T(PAN.r + 0.002, PAN.b - 0.003), T(PAN.r + 0.002, PAN.f + 0.002), T(PAN.l - 0.002, PAN.f + 0.002)];
  const hi = [[PAN.l, PAN.b], [PAN.r, PAN.b], [PAN.r, PAN.f], [PAN.l, PAN.f]].map(([x, z]) => V3(x, lift(z), z));
  b.face(hi, Y, "panel");
  const sideOut = [neg(Z), X, Z, neg(X)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const Q = [lo[i], lo[j], hi[j], hi[i]];
    b.face(Q, sideOut[i], "top", Q.map((p) => {
      const rise = p.y - yTop(p.z);
      return i % 2 ? [p.x + HW - rise, p.z - zB] : [p.x + HW, p.z - zB - rise];
    }));
  }
  return b.geometry();
}

// slab with its front edges chamfered
function slab(b, l, r, y0, y1, zb, zf, c, front, back) {
  const O = R[front].O;
  const unfold = [
    (p) => [p.x - O.x, O.y - y0 - (zf - p.z)],
    (p) => [r - O.x - (zf - p.z), O.y - p.y],
    (p) => [p.x - O.x, O.y - y1 + (zf - p.z)],
    (p) => [l - O.x + (zf - p.z), O.y - p.y],
  ];
  const A = rectXY(l + c, r - c, y0 + c, y1 - c, zf), B = rectXY(l, r, y0, y1, zf - c), C = rectXY(l, r, y0, y1, zb);
  b.face(A, Z, front);
  const outs = [neg(Y), X, Y, neg(X)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.face([B[i], B[j], A[j], A[i]], outs[i].clone().add(Z), front);
    const Q = [C[i], C[j], B[j], B[i]];
    b.face(Q, outs[i], front, Q.map(unfold[i]));
  }
  b.face(C, neg(Z), back);
}

// small box with no bottom face
function block(b, x0, x1, y0, y1, z0, z1, name) {
  const S = [[0.01, 0.01], [0.08, 0.01], [0.08, 0.05], [0.01, 0.05]];
  b.face(rectXZ(x0, x1, z0, z1, y1), Y, name, S);
  b.face(rectXY(x0, x1, y0, y1, z0), neg(Z), name, S);
  b.face(rectXY(x0, x1, y0, y1, z1), Z, name, S);
  for (const [x, o] of [[x0, neg(X)], [x1, X]]) b.face([V3(x, y0, z0), V3(x, y0, z1), V3(x, y1, z1), V3(x, y1, z0)], o, name, S);
}

function door() {
  const b = builder();
  slab(b, DR.l, DR.r, DR.b, DR.t, DR.zb, zF, 0.005, "doorOut", "doorIn");
  // finger grip: a lip that hooks over the free edge
  const gl = -0.075, gr = 0.01, y0 = DR.t - 0.013, y1 = DR.t + 0.007, z1 = zF + 0.011;
  const flat = (p) => [p.x - DR.l, 0.006 + (p.z - zF)];
  const end = (p) => [-0.0325 - DR.l + (p.z - zF), 0.01 + DR.t - p.y];
  const lip = (pts, out, map) => b.face(pts, out, "doorOut", map && pts.map(map));
  lip(rectXY(gl + 0.005, gr - 0.005, y0 + 0.006, y1, z1), Z);
  lip([V3(gl, y0, zF), V3(gr, y0, zF), V3(gr - 0.005, y0 + 0.006, z1), V3(gl + 0.005, y0 + 0.006, z1)], V3(0, -1, 1), flat);
  lip([V3(gl, y1, zF - 0.004), V3(gr, y1, zF - 0.004), V3(gr - 0.005, y1, z1), V3(gl + 0.005, y1, z1)], Y, flat);
  lip([V3(gl, y0, zF), V3(gl + 0.005, y0 + 0.006, z1), V3(gl + 0.005, y1, z1), V3(gl, y1, zF - 0.004)], neg(X), end);
  lip([V3(gr, y0, zF), V3(gr - 0.005, y0 + 0.006, z1), V3(gr - 0.005, y1, z1), V3(gr, y1, zF - 0.004)], X, end);
  b.face([V3(gl, y0, zF), V3(gr, y0, zF), V3(gr, y1, zF - 0.004), V3(gl, y1, zF - 0.004)], neg(Z), "doorIn");
  return b.geometry();
}

function drawer() {
  const b = builder();
  slab(b, -HW, HW, 0.003, 0.084, zBase, zF, 0.006, "drawer", "wall");
  const { hw, t, zf, zb, y0, yf, yt } = TRAY;
  const o = [[-hw, zf], [-hw, zb], [hw, zb], [hw, zf]];
  const i = [[-hw + t, zf], [-hw + t, zb + t], [hw - t, zb + t], [hw - t, zf]];
  const at = ([x, z], y) => V3(x, y, z);
  const outs = [neg(X), neg(Z), X];
  for (let k = 0; k < 3; k++) {
    const n = outs[k];
    const st = (pts) => pts.map((p) => [k === 1 ? p.x + hw : p.z - zb, 0.075 - p.y]);
    const Q = [at(o[k], y0), at(o[k + 1], y0), at(o[k + 1], yt), at(o[k], yt)];
    b.face(Q, n, "wall", st(Q));
    const I = [at(i[k], yf), at(i[k + 1], yf), at(i[k + 1], yt), at(i[k], yt)];
    b.face(I, neg(n), "wall", st(I));
    b.face([at(o[k], yt), at(o[k + 1], yt), at(i[k + 1], yt), at(i[k], yt)], Y, "wall",
      [[0.02, 0.002], [0.3, 0.002], [0.3, 0.006], [0.02, 0.006]]);
  }
  b.face(rectXZ(-hw + t, hw - t, zb + t, zf, yf), Y, "tray");
  b.face(rectXZ(-hw, hw, zb, zf, y0), neg(Y), "under");
  // paper guides
  block(b, -0.165, -0.155, yf, 0.052, 0.04, 0.125, "guide");
  block(b, 0.108, 0.118, yf, 0.052, 0.04, 0.125, "guide");
  block(b, -0.07, -0.015, yf, 0.046, 0.026, 0.037, "guide");
  return b.geometry();
}

function cartridge() {
  const b = builder();
  const l = -0.14, r = 0.072;
  const P = [[OP.z, OP.b], [0.182, OP.b], [0.19, 0.126], [0.19, 0.175], [0.172, 0.196], [OP.z, 0.196]];
  for (let i = 1; i < 5; i++) {
    const [z0, y0] = P[i], [z1, y1] = P[i + 1];
    const out = V3(0, -(z1 - z0), y1 - y0);
    b.face([V3(l, y0, z0), V3(r, y0, z0), V3(r, y1, z1), V3(l, y1, z1)], out, i === 4 ? "cartTop" : "cart");
  }
  for (const [x, o] of [[l, neg(X)], [r, X]]) b.face(P.map(([z, y]) => V3(x, y, z)), o, "cart",
    P.map(([z, y]) => [0.005 + (z - OP.z) * 0.3, 0.2 - y]));
  // pull handle
  block(b, -0.062, -0.006, 0.174, 0.186, 0.188, 0.208, "guide");
  return b.geometry();
}

export default function make() {
  let S = 1100;
  while (!pack(S) && S > 300) S -= 10;
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0 });
  const group = new THREE.Group();
  group.name = "laser printer";
  const add = (name, geo) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  add("body", body());
  add("toner cartridge", cartridge());

  const hinge = V3(DR.r, DR.b, zF - 0.002);
  const d = add("door", door().translate(-hinge.x, -hinge.y, -hinge.z));
  d.position.copy(hinge);
  d.quaternion.setFromAxisAngle(Z, DOOR_SAG).multiply(new THREE.Quaternion().setFromAxisAngle(X, DOOR_OPEN));

  add("paper drawer", drawer()).position.z = PULL;
  return group;
}
