import * as THREE from "three";

// A handwritten letter half pulled from its torn envelope. Sizes below are in mm.
// One 512 px atlas: envelope front, letter page, flap lining and plain backs.

const MM = 0.001;
const S = 512;

// atlas regions, px
const R_ENV = { x: 0, y: 0, w: 512, h: 256 };
const R_LET = { x: 0, y: 256, w: 512, h: 160 };
const R_FLAP = { x: 0, y: 416, w: 384, h: 64 };
const R_FBACK = { x: 0, y: 480, w: 384, h: 32 };
const R_LBACK = { x: 384, y: 416, w: 128, h: 48 };
const R_EBACK = { x: 384, y: 464, w: 128, h: 48 };

// envelope, 220 x 110
const X0 = -122, X1 = 98, Z0 = -40, Z1 = 70;
const EPX = 512 / 220;
// the rip along the top: [x, z]
const TEAR = [[-122, -29], [-104, -23], [-20, -17], [80, -24], [98, -17]];

// the page: far edge is its top, turned a little against the envelope
const FL = [-103, -70], FR = [110, -35];
const PLEN = Math.hypot(FR[0] - FL[0], FR[1] - FL[1]);
const PU = [(FR[0] - FL[0]) / PLEN, (FR[1] - FL[1]) / PLEN];
const PV = [-PU[1], PU[0]];
const LPX = 2.3, LU0 = -10;
const pageUV = (x, z) => [(x - FL[0]) * PU[0] + (z - FL[1]) * PU[1], (x - FL[0]) * PV[0] + (z - FL[1]) * PV[1]];
const pagePx = (x, z) => { const [u, s] = pageUV(x, z); return [R_LET.x + (u - LU0) * LPX, R_LET.y + 2 + s * LPX]; };

// rows: far edge, sprung crease, tucked inside the envelope. [x, y, z]
const PAGE = [
  [[-103, 15.9, -70], [3.5, 13.4, -52.5], [110, 10, -35]],
  [[-108, 4.4, -46], [-2, 3.9, -34], [108, 3.2, -24.5]],
  [[-108, 1.5, -17], [-8, 1.8, -8], [89, 0.7, -14]],
];

// one stain over the top left corner of both
const STAIN = { x: -108, z: -37, r: 41 };

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 7, y * 2.3 + 3) * 0.3 + noise(x * 5.1 + 1, y * 5.1 + 9) * 0.15;
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// how wet a world point got: [body, rim]
function stainAt(x, z) {
  const d = Math.hypot(x - STAIN.x, z - STAIN.z) + (fbm(x * 0.07 + 3, z * 0.07 + 5) - 0.5) * 26 + (noise(x * 0.4, z * 0.4) - 0.5) * 3;
  const body = 1 - smooth(STAIN.r - 2, STAIN.r + 0.8, d);
  const rim = smooth(STAIN.r - 7, STAIN.r - 0.6, d) * (1 - smooth(STAIN.r - 0.2, STAIN.r + 1.8, d));
  return [body, rim];
}

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}

// paper: fine grain, slow unevenness, yellowing from the edges, the stain
function paper(g, r, base, world, edge) {
  const img = g.createImageData(r.w, r.h), d = img.data;
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    const px = r.x + i, py = r.y + j;
    const slow = (fbm(px * 0.018, py * 0.018) - 0.5) * 17;
    const grain = (noise(px * 0.7, py * 0.7) - 0.5) * 11 + (hash(px, py) - 0.5) * 7;
    let c = [base[0] + slow + grain, base[1] + slow * 1.05 + grain, base[2] + slow * 1.2 + grain];
    const mix = (to, k) => { c = c.map((v, n) => v + (to[n] - v) * k); };
    if (edge) {
      const e = edge(px, py) + (fbm(px * 0.06, py * 0.06) - 0.5) * 9;
      mix([156, 116, 64], (1 - smooth(-1, 13, e)) * 0.6);
    }
    if (world) {
      const [x, z] = world(px, py);
      const [body, rim] = stainAt(x, z);
      const blot = 0.75 + fbm(x * 0.12, z * 0.12) * 0.5;
      mix([124, 84, 42], body * 0.5 * blot);
      mix([86, 54, 26], rim * 0.72 * blot);
    }
    const k = (j * r.w + i) * 4;
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  g.putImageData(img, r.x, r.y);
}

// lay ink on, letting it bleed and run where the paper got wet
function inkOn(g, ink, r, world) {
  const [mask, mg] = canvas(S, S);
  const img = mg.createImageData(r.w, r.h);
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
    const [x, z] = world(r.x + i, r.y + j);
    img.data[(j * r.w + i) * 4 + 3] = stainAt(x, z)[0] * 255;
  }
  mg.putImageData(img, r.x, r.y);
  const [run, rg] = canvas(S, S);
  for (let n = 0; n < 6; n++) {
    rg.filter = `blur(${1 + n * 0.45}px)`;
    rg.globalAlpha = 0.3 - n * 0.038;
    rg.drawImage(ink, -n * 0.5, n * 2.1);
  }
  rg.filter = "none"; rg.globalAlpha = 1;
  rg.globalCompositeOperation = "destination-in";
  rg.drawImage(mask, 0, 0);
  const ig = ink.getContext("2d");
  ig.globalCompositeOperation = "destination-out";
  ig.globalAlpha = 0.38;
  ig.drawImage(mask, 0, 0);
  g.save();
  g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  g.drawImage(run, 0, 0);
  g.globalAlpha = 0.93;
  g.drawImage(ink, 0, 0);
  g.restore();
}

const HAND = "'Snell Roundhand','Apple Chancery','Segoe Script','URW Chancery L',cursive";
const INK = "#232c4a";

// a line of handwriting, each word sitting a touch differently
function write(g, text, x, y, size, maxW) {
  g.font = `600 ${size}px ${HAND}`;
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = size * 0.022;
  const full = g.measureText(text).width;
  const sx = maxW && full > maxW ? maxW / full : 1;
  let cx = 0;
  for (const word of text.split(" ")) {
    g.save();
    g.translate(x + cx * sx, y + (rnd() - 0.5) * size * 0.1);
    g.rotate((rnd() - 0.5) * 0.02);
    g.scale(sx, 1);
    g.globalAlpha = 0.86 + rnd() * 0.14;
    g.fillText(word, 0, 0); g.strokeText(word, 0, 0);
    g.restore();
    cx += g.measureText(word + " ").width;
  }
  g.globalAlpha = 1;
}

function drawStamp(g) {
  const w = 52, h = 62, x = (69 - X0) * EPX, y = (-17 - Z0) * EPX;
  const [c, s] = canvas(w, h);
  s.fillStyle = "#e6dcbd"; s.fillRect(0, 0, w, h);
  s.globalCompositeOperation = "destination-out";
  for (let i = 0; i <= w; i += 6.5) for (const yy of [0, h]) { s.beginPath(); s.arc(i, yy, 2.4, 0, 7); s.fill(); }
  for (let j = 0; j <= h; j += 6.2) for (const xx of [0, w]) { s.beginPath(); s.arc(xx, j, 2.4, 0, 7); s.fill(); }
  s.globalCompositeOperation = "source-over";
  // a lighthouse on a headland, engraved in faded brick red
  s.fillStyle = "#a4625a"; s.fillRect(5, 5, w - 10, h - 10);
  s.fillStyle = "#d9c3a2";
  s.beginPath(); s.arc(39, 17, 6, 0, 7); s.fill();
  s.fillStyle = "#6f3a3a";
  s.beginPath(); s.moveTo(5, 45); s.quadraticCurveTo(18, 33, 31, 41); s.quadraticCurveTo(40, 46, 47, 43); s.lineTo(47, 47); s.lineTo(5, 47); s.fill();
  s.fillStyle = "#e6dcbd";
  s.beginPath(); s.moveTo(13, 40); s.lineTo(17, 19); s.lineTo(27, 19); s.lineTo(31, 40); s.fill();
  s.fillStyle = "#6f3a3a";
  s.fillRect(16, 26, 12, 5); s.fillRect(18, 14, 8, 5);
  s.beginPath(); s.moveTo(16, 14); s.lineTo(22, 8); s.lineTo(28, 14); s.fill();
  s.fillStyle = "#e6dcbd"; s.fillRect(5, 46, w - 10, 11);
  s.fillStyle = "#6f3a3a";
  s.font = "bold 9px Georgia,serif"; s.textAlign = "left"; s.fillText("POST", 7, 55);
  s.textAlign = "right"; s.font = "bold 11px Georgia,serif"; s.fillText("6d", w - 6, 55.5);
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(0.035);
  g.shadowColor = "rgba(70,50,20,0.45)"; g.shadowBlur = 2; g.shadowOffsetY = 1;
  g.drawImage(c, -w / 2, -h / 2);
  g.restore();
}

function drawPostmark(g) {
  const cx = (60 - X0) * EPX, cy = (3 - Z0) * EPX;
  const [c, p] = canvas(S, R_ENV.h);
  p.strokeStyle = "#35323a"; p.fillStyle = "#35323a"; p.lineWidth = 2;
  for (const r of [30, 19]) { p.beginPath(); p.arc(cx, cy, r, 0, 7); p.stroke(); p.lineWidth = 1.2; }
  p.font = "bold 9.5px Arial,sans-serif"; p.textAlign = "center"; p.textBaseline = "middle";
  const ring = (text, mid, step, flip) => {
    [...text].forEach((ch, i) => {
      const a = mid + (i - (text.length - 1) / 2) * step * (flip ? -1 : 1);
      p.save(); p.translate(cx + Math.cos(a) * 24.5, cy + Math.sin(a) * 24.5);
      p.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); p.fillText(ch, 0, 0); p.restore();
    });
  };
  ring("FENWICK VALE", -Math.PI / 2, 0.275, false);
  ring("· 3 ·", Math.PI / 2, 0.3, true);
  p.font = "bold 10px Arial,sans-serif";
  p.fillText("14 MAY", cx, cy - 5); p.fillText("4 PM", cx, cy + 7);
  p.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    p.lineWidth = 2.6 - i * 0.25;
    p.beginPath(); p.moveTo(cx + 34 + i * 2, cy - 24 + i * 9.5); p.lineTo(cx + 92 - i * 4, cy - 27 + i * 9.8); p.stroke();
  }
  // the hand stamp took unevenly
  p.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1500; i++) {
    const x = cx - 32 + rnd() * 128, y = cy - 32 + rnd() * 64;
    p.globalAlpha = noise(x * 0.07, y * 0.07) * 0.75;
    p.beginPath(); p.arc(x, y, 0.8 + rnd() * 1.8, 0, 7); p.fill();
  }
  g.globalAlpha = 0.95; g.drawImage(c, 0, 0); g.globalAlpha = 1;
}

// jagged torn line through control points
function jag(pts, amp, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      out.push([x + (rnd() - 0.5) * step * 0.6, y + (noise(x * 0.09, y * 0.09) - 0.5) * amp * 1.6 + (rnd() - 0.5) * amp * 0.7]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// pale torn fibres, soft and uneven, along a ripped edge
function fibres(g, line, into, strength = 1) {
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    for (let k = 0; k < 7; k++) {
      const t = rnd(), x = ax + (bx - ax) * t, y = ay + (by - ay) * t + into * rnd() * (2 + 7 * noise(ax * 0.05, ay * 0.05));
      g.fillStyle = `rgba(242,232,202,${(0.16 + rnd() * 0.3) * strength})`;
      g.beginPath(); g.ellipse(x, y, 1 + rnd() * 2.2, 0.8 + rnd(), rnd() * 3, 0, 7); g.fill();
    }
  }
}

function texture() {
  seed = 11;
  const [c, g] = canvas(S, S);
  const [m, mg] = canvas(S, S); // cut-out mask
  mg.fillStyle = "#fff";

  // --- envelope front ---
  const envWorld = (px, py) => [X0 + px / EPX, Z0 + py / EPX];
  const tearPx = jag(TEAR.map(([x, z]) => [(x - X0) * EPX, (z - Z0) * EPX]), 8, 9);
  const tearY = (px) => {
    let i = 0; while (i < TEAR.length - 2 && X0 + px / EPX > TEAR[i + 1][0]) i++;
    const [ax, az] = TEAR[i], [bx, bz] = TEAR[i + 1];
    return (az + (bz - az) * ((X0 + px / EPX - ax) / (bx - ax)) - Z0) * EPX;
  };
  paper(g, R_ENV, [184, 163, 121], envWorld, (px, py) => Math.min(px, 512 - px, 256 - py, (py - tearY(px)) * 1.4));
  fibres(g, tearPx, 1);
  const [ink, ig] = canvas(S, S);
  write(ig, "J. Marlow, Hollis Farm", 17, 76, 19, 170);
  write(ig, "Low Reach", 23, 95, 19);
  write(ig, "Mrs. Ada Penrose", 140, 140, 37, 236);
  write(ig, "14 Alder Row", 166, 176, 34, 210);
  write(ig, "Fenwick Vale", 190, 213, 34, 210);
  inkOn(g, ink, R_ENV, envWorld);
  drawStamp(g);
  drawPostmark(g);
  mg.beginPath();
  tearPx.forEach(([x, y], i) => (i ? mg.lineTo(x, y) : mg.moveTo(x, y)));
  mg.lineTo(512, 250); mg.arcTo(512, 256, 506, 256, 6); mg.lineTo(6, 256); mg.arcTo(0, 256, 0, 250, 6);
  mg.fill();

  // --- the letter page ---
  const letWorld = (px, py) => {
    const u = (px - R_LET.x) / LPX + LU0, s = (py - R_LET.y - 2) / LPX;
    return [FL[0] + PU[0] * u + PV[0] * s, FL[1] + PU[1] * u + PV[1] * s];
  };
  const left = pagePx(FL[0], FL[1])[0], right = pagePx(FR[0], FR[1])[0];
  paper(g, R_LET, [205, 195, 161], letWorld, (px, py) => Math.min(px - left, right - px, py - R_LET.y - 2));
  // the fold, rubbed pale with a soft shade beside it
  const crease = PAGE[1].map(([x, , z]) => pagePx(x, z));
  for (const [off, col, wid] of [[-2.2, "rgba(122,94,54,0.30)", 3], [0.4, "rgba(242,233,204,0.46)", 2.2]]) {
    for (let i = 0; i < 420; i++) {
      const t = rnd() * 2, k = Math.min(1, Math.floor(t)), f = t - k;
      const x = crease[k][0] + (crease[k + 1][0] - crease[k][0]) * f, y = crease[k][1] + (crease[k + 1][1] - crease[k][1]) * f;
      g.fillStyle = col; g.globalAlpha = 0.25 + rnd() * 0.45;
      g.beginPath(); g.ellipse(x, y + off + (rnd() - 0.5) * 1.2, 2 + rnd() * 4, wid * (0.3 + rnd() * 0.4), 0, 0, 7); g.fill();
    }
  }
  g.globalAlpha = 1;
  const [ink2, i2] = canvas(S, S);
  const lx = left + 22, top = R_LET.y + 2;
  const tilt = (text, x, y, size, w) => write(i2, text, x, top + y, size, w);
  tilt("Dear Ada,", lx, 25, 25);
  tilt("The river is up again, so we are staying on at the", lx + 26, 48, 21, right - lx - 46);
  tilt("farm until the bridge is mended. Tom has the old stove", lx, 68, 21, right - lx - 22);
  tilt("going and there is flour enough to see us to June.", lx, 88, 21, right - lx - 40);
  tilt("Keep the blue tin safe for me, and do not let anyone", lx, 108, 21, right - lx - 26);
  tilt("tell you the north road is open. We will come when", lx, 128, 21, right - lx - 30);
  tilt("the water drops.  All my love, Jess", lx, 148, 21);
  inkOn(g, ink2, R_LET, letWorld);
  mg.beginPath(); mg.roundRect(left, R_LET.y + 2, right - left, R_LET.h - 2, 7); mg.fill();

  // --- flap, seen from inside: hinge at the bottom, ripped point at the top ---
  const F = R_FLAP;
  const flapWorld = (px, py) => [X0 + 3 + ((px - F.x) / F.w) * 214, -69 + ((py - F.y) / F.h) * 30];
  paper(g, F, [184, 163, 121], flapWorld, (px, py) => Math.min(px - F.x, F.x + F.w - px) * 0.8 + 3);
  // the printed lining of a private envelope: fine blue-grey weave
  g.save();
  g.beginPath(); g.moveTo(F.x + 16, F.y + F.h); g.lineTo(F.x + 50, F.y + 17); g.lineTo(F.x + 334, F.y + 17); g.lineTo(F.x + 368, F.y + F.h); g.clip();
  g.fillStyle = "rgba(94,108,120,0.66)"; g.fillRect(F.x, F.y, F.w, F.h);
  g.strokeStyle = "rgba(200,190,160,0.34)"; g.lineWidth = 1.6;
  for (let x = -100; x < F.w + 100; x += 7) for (const k of [1, -1]) {
    g.beginPath(); g.moveTo(F.x + x, F.y); g.lineTo(F.x + x + k * F.h, F.y + F.h); g.stroke();
  }
  for (let i = 0; i < 220; i++) {
    const x = F.x + rnd() * F.w, y = F.y + rnd() * F.h;
    const [body] = stainAt(...flapWorld(x, y));
    g.fillStyle = body > 0.5 ? "rgba(118,80,40,0.34)" : "rgba(188,168,122,0.11)";
    g.beginPath(); g.arc(x, y, 2 + rnd() * 5, 0, 7); g.fill();
  }
  g.restore();
  // old gum along the point
  for (let i = 0; i < 600; i++) {
    const x = F.x + 26 + rnd() * 332, t = Math.abs(x - F.x - 232) / 210;
    g.fillStyle = `rgba(140,100,44,${0.08 + rnd() * 0.16})`;
    g.beginPath(); g.ellipse(x, F.y + 5 + t * 16 + rnd() * 8, 2 + rnd() * 5, 1 + rnd() * 2, 0, 0, 7); g.fill();
  }
  const flapLine = jag([[F.x + 28, F.y + 24], [F.x + 140, F.y + 8], [F.x + 196, F.y + 20], [F.x + 232, F.y + 3], [F.x + 262, F.y + 3], [F.x + 280, F.y + 19], [F.x + 304, F.y + 8], [F.x + 356, F.y + 24]], 4, 7);
  fibres(g, flapLine, 1, 0.45);
  paper(g, R_FBACK, [176, 155, 113], (px, py) => flapWorld(px, F.y + (py - R_FBACK.y) * 2), null);
  // the same outline for the inside and, half as tall, the outside
  for (const [oy, k] of [[F.y, 1], [R_FBACK.y, 0.5]]) {
    mg.save(); mg.translate(0, oy); mg.scale(1, k);
    mg.beginPath(); mg.moveTo(F.x + 3, F.h);
    mg.quadraticCurveTo(F.x + 8, 34, flapLine[0][0], flapLine[0][1] - F.y);
    flapLine.forEach(([x, y]) => mg.lineTo(x, y - F.y));
    mg.quadraticCurveTo(F.x + 376, 34, F.x + F.w - 3, F.h);
    mg.fill(); mg.restore();
  }

  // --- plain backs ---
  paper(g, R_LBACK, [204, 192, 156], null, (px, py) => Math.min(px - R_LBACK.x, 512 - px, py - R_LBACK.y, R_LBACK.y + 48 - py) * 2);
  paper(g, R_EBACK, [176, 155, 113], null, (px, py) => Math.min(px - R_EBACK.x, 512 - px, py - R_EBACK.y, 512 - py) * 2);
  // the glued seams underneath, shade and light
  for (const [dy, col] of [[0, "rgba(100,74,38,0.45)"], [1.4, "rgba(240,226,190,0.4)"]]) {
    g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath();
    g.moveTo(R_EBACK.x, R_EBACK.y + 48 + dy); g.lineTo(R_EBACK.x + 56, R_EBACK.y + 20 + dy);
    g.lineTo(R_EBACK.x + 72, R_EBACK.y + 20 + dy); g.lineTo(R_EBACK.x + 128, R_EBACK.y + 48 + dy); g.stroke();
  }
  mg.fillRect(R_LBACK.x, R_LBACK.y, 128, 96);

  // colour under the cut stays, so torn edges get no dark fringe
  const data = g.getImageData(0, 0, S, S).data, mask = mg.getImageData(0, 0, S, S).data;
  for (let k = 3; k < data.length; k += 4) data[k] = mask[k];
  const tex = new THREE.DataTexture(new Uint8Array(data.buffer), S, S, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// a sheet from rows of [x, y, z, px, py], rows running from -z to +z
function sheet(rows, down = false) {
  const pos = [], uv = [], idx = [], n = rows[0].length;
  for (const row of rows) for (const [x, y, z, px, py] of row) {
    pos.push(x * MM, y * MM, z * MM);
    uv.push(px / S, py / S);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    if (down) idx.push(a, d, c, a, b, d); else idx.push(a, c, d, a, d, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function join(list) {
  const pos = [], nor = [], uv = [];
  for (const g of list) {
    const f = g.toNonIndexed();
    pos.push(...f.attributes.position.array);
    nor.push(...f.attributes.normal.array);
    uv.push(...f.attributes.uv.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.93, metalness: 0, alphaTest: 0.5 });
  const group = new THREE.Group();
  group.name = "letter";
  const add = (name, geos) => {
    const mesh = new THREE.Mesh(join(geos), mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };

  // --- envelope ---
  const rect = (r, fx, fy) => [r.x + 1 + fx * (r.w - 2), r.y + 1 + fy * (r.h - 2)];
  const envPt = (x, y, z) => [x, y, z, (x - X0) * EPX, (z - Z0) * EPX];
  const xs = [X0, -104, -20, 80, X1];
  const topY = [0.7, 3.4, 4.6, 3.4, 0.9];
  const top = xs.map((x, i) => envPt(x, topY[i], TEAR[i][1] - 4.5));
  const mid = xs.map((x, i) => envPt(x, [0.12, 2.6, 3.4, 2.6, 0.12][i], 24));
  const bot = xs.map((x) => envPt(x, 0.12, Z1));

  // lining seen in the mouth: a patch of the flap's weave
  const line = (x, y, z) => [x, y, z, ...rect(R_FLAP, 0.14 + ((x - X0) / 220) * 0.72, 0.45 + ((z - Z0) / 70) * 0.5)];
  const inside = [top, mid].map((row) => row.map(([x, y, z]) => line(x, y - 0.06, z)));

  const back = (x, z, y = 0) => [x, y, z, ...rect(R_EBACK, (x - X0) / 220, (z - Z0) / 110)];
  add("envelope", [
    sheet([top, mid, bot]),
    sheet(inside, true),
    sheet([[line(X0, 0.06, Z0), line(X1, 0.06, Z0)], [line(X0, 0.06, 8), line(X1, 0.06, 8)]]),
    sheet([[back(X0, Z0), back(X1, Z0)], [back(X0, Z1), back(X1, Z1)]], true),
  ]);

  // --- flap, opened back and lifting ---
  const flapRows = [[13.5, -69, 0], [3.6, -55, 0.52], [0.06, Z0, 1]];
  const flapTop = flapRows.map(([y, z, f]) => [X0 + 3, X1 - 3].map((x, i) => [x, y, z, ...rect(R_FLAP, i, f)]));
  const flapUnder = flapRows.map(([y, z, f]) => [X0 + 3, X1 - 3].map((x, i) => [x, y - 0.06, z, ...rect(R_FBACK, i, f)]));
  add("flap", [sheet(flapTop), sheet(flapUnder, true)]);

  // --- the page: a flat run out of the mouth, then the sprung third ---
  const front = PAGE.map((row) => row.map(([x, y, z]) => [x, y, z, ...pagePx(x, z)]));
  const under = PAGE.map((row) => row.map(([x, y, z]) => {
    const [u, s] = pageUV(x, z);
    return [x, y - 0.07, z, ...rect(R_LBACK, Math.min(1, Math.max(0, (u + 6) / 224)), Math.min(1, Math.max(0, s / 66)))];
  }));
  add("letter", [
    sheet([front[0], front[1]]), sheet([front[1], front[2]]),
    sheet([under[0], under[1]], true), sheet([under[1], under[2]], true),
  ]);
  return group;
}
