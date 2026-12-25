// Disc case: a DVD case standing open about 100 degrees, front cover facing +Z.
import * as THREE from "three";

const MM = 0.001, TEX = 512, S = 1.32;            // texture px per mm
const W = 135, H = 190, T = 6, SP = 14;           // panel width, height, thickness, spine width
const HALF = THREE.MathUtils.degToRad(50);
const TURN = THREE.MathUtils.degToRad(160);   // front cover to +Z, a little to one side
const SIN = Math.sin(HALF), COS = Math.cos(HALF);

// atlas regions, px
const WRAP = { x: 0, y: 0 };                      // back cover | spine | front cover
const INL = { x: 0, y: 256 }, INR = { x: 182, y: 256 };
const PW = W * S, PH = H * S;
const R_WALL = { x: 384, y: 0, w: 12, h: 256 };
const R_BREAK = { x: 402, y: 0, w: 16, h: 100 };
const R_SPIN = { x: 424, y: 0, w: 14, h: PH };
const R_HUBTOP = { x: 446, y: 4, w: 60, h: 60 };
const R_HUBSIDE = { x: 446, y: 70, w: 62, h: 14 };
const R_CLIP = { x: 446, y: 90, w: 30, h: 44 };
const R_CAP = { x: 480, y: 90, w: 28, h: 28 };
const R_FILM = { x: 404, y: 262, w: 100, h: 120 };

let seed = 71;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jit = (a) => (rnd() - 0.5) * 2 * a;

function valueNoise(cell) {
  const n = Math.ceil(TEX / cell) + 2, g = new Float32Array(n * n);
  for (let i = 0; i < g.length; i++) g[i] = rnd() * 2 - 1;
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const a = g[iy * n + ix], b = g[iy * n + ix + 1], c = g[(iy + 1) * n + ix], d = g[(iy + 1) * n + ix + 1];
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
}

function dab(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

// a hairline that thins to nothing
function crack(c, pts, w0, rgb, a) {
  const all = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    for (let k = 1; k <= 5; k++) all.push([ax + (bx - ax) * k / 5 + jit(0.35), ay + (by - ay) * k / 5 + jit(0.25)]);
  }
  c.lineCap = "round";
  for (let i = 1; i < all.length; i++) {
    const f = 1 - (i - 1) / all.length;
    c.strokeStyle = `rgba(${rgb},${a * (0.3 + 0.7 * f)})`;
    c.lineWidth = Math.max(0.3, w0 * f);
    c.beginPath(); c.moveTo(...all[i - 1]); c.lineTo(...all[i]); c.stroke();
  }
}

// raised or sunk edge: light line one side, dark the other
function bevel(c, draw, light = 0.16, dark = 0.55) {
  c.lineWidth = 1.4;
  c.save(); c.translate(0, -1); c.strokeStyle = `rgba(190,192,196,${light})`; draw(); c.stroke(); c.restore();
  c.save(); c.translate(0, 0.8); c.strokeStyle = `rgba(0,0,0,${dark})`; draw(); c.stroke(); c.restore();
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const c = cv.getContext("2d");
  const PL = "#343337";
  c.fillStyle = PL; c.fillRect(0, 0, TEX, TEX);

  // ---------- outside wrap: black rim, then the sleeve under its film ----------
  const X = (mm) => WRAP.x + mm * S, Y = (mm) => WRAP.y + mm * S;   // mm from left / from top
  const FX = W + SP;                                                // front cover starts
  const sx0 = X(4), sx1 = X(W * 2 + SP - 4), sy0 = Y(4), sy1 = Y(H - 4);
  c.save();
  c.beginPath(); c.rect(sx0, sy0, sx1 - sx0, sy1 - sy0); c.clip();
  c.fillStyle = "#7c8d98"; c.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);

  // front art: pale sky, low sun, headland, lighthouse, sea
  const sky = c.createLinearGradient(0, Y(40), 0, Y(128));
  sky.addColorStop(0, "#7c8d98"); sky.addColorStop(1, "#a9b0ac");
  c.fillStyle = sky; c.fillRect(X(FX), Y(50), PW, Y(128) - Y(50));
  c.fillStyle = "#c9c4b0"; c.beginPath(); c.arc(X(FX + 42), Y(92), 17 * S, 0, 7); c.fill();
  c.fillStyle = "#4d5f6d"; c.fillRect(X(FX), Y(122), PW, H * S);
  c.fillStyle = "#34434e";
  c.beginPath(); c.moveTo(X(FX + 52), Y(128));
  for (const [x, y] of [[66, 118], [78, 114], [92, 101], [108, 104], [120, 97], [135, 100], [135, 128]]) c.lineTo(X(FX + x), Y(y));
  c.fill();
  c.beginPath(); c.moveTo(X(FX + 95), Y(103)); c.lineTo(X(FX + 98), Y(70)); c.lineTo(X(FX + 105), Y(70)); c.lineTo(X(FX + 108), Y(103)); c.fill();
  c.fillRect(X(FX + 96), Y(64), 11 * S, 6 * S);
  c.beginPath(); c.moveTo(X(FX + 96), Y(64)); c.lineTo(X(FX + 101.5), Y(59)); c.lineTo(X(FX + 107), Y(64)); c.fill();
  c.fillStyle = "#d3ceb6"; c.fillRect(X(FX + 99), Y(65.5), 5 * S, 3.4 * S);
  c.fillStyle = "rgba(190,196,190,0.35)";
  for (let i = 0; i < 26; i++) {
    const y = 128 + rnd() * 30, x = FX + 42 + jit(6 + (y - 128) * 0.5);
    c.fillRect(X(x - 4), Y(y), (3 + rnd() * 8) * S, 1.2);
  }

  // front title
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.fillStyle = "#dcd9cb";
  c.font = `bold ${15 * S}px Georgia, serif`;
  c.fillText("NORTH OF", X(FX + W / 2), Y(27));
  c.font = `bold ${26 * S}px Georgia, serif`;
  c.fillText("AUGUST", X(FX + W / 2), Y(50), 112 * S);
  c.font = `${6.4 * S}px Helvetica, Arial, sans-serif`;
  c.fillStyle = "#c3c7c4";
  c.fillText("A FILM BY M. HALLORAN", X(FX + W / 2), Y(172));
  c.fillRect(X(FX + 30), Y(162), 75 * S, 1);

  // back cover
  c.fillStyle = "#dcd9cb"; c.font = `bold ${9.5 * S}px Georgia, serif`;
  c.fillText("NORTH OF AUGUST", X(W / 2), Y(20), 122 * S);
  c.fillStyle = "#4f616f"; c.fillRect(X(12), Y(28), 111 * S, 50 * S);
  c.fillStyle = "#9aa4a3"; c.fillRect(X(12), Y(28), 111 * S, 24 * S);
  c.fillStyle = "#36454f";
  c.beginPath(); c.moveTo(X(12), Y(58)); c.lineTo(X(44), Y(44)); c.lineTo(X(70), Y(55)); c.lineTo(X(123), Y(52)); c.lineTo(X(123), Y(62)); c.lineTo(X(12), Y(62)); c.fill();
  c.textAlign = "left"; c.fillStyle = "#25343f"; c.font = `${6.6 * S}px Helvetica, Arial, sans-serif`;
  ["One summer on a cold coast,", "a keeper waits for a boat", "that was due in spring.", "What the tide brings back", "is not what he lost."]
    .forEach((s, i) => c.fillText(s, X(13), Y(91 + i * 9.5)));
  for (let i = 0; i < 3; i++) { c.fillStyle = ["#647885", "#8b9696", "#55666f"][i]; c.fillRect(X(12 + i * 38), Y(138), 35 * S, 21 * S); c.fillStyle = "#354550"; c.fillRect(X(20 + i * 38 + i * 4), Y(146), 10 * S, 13 * S); }
  c.fillStyle = "#25343f"; c.font = `bold ${6 * S}px Helvetica, Arial, sans-serif`;
  c.fillText("96 MIN  COLOUR", X(12), Y(172));
  c.fillText("ORLO HOME VIDEO", X(12), Y(181));
  c.fillStyle = "#cfccbd"; c.fillRect(X(88), Y(163), 36 * S, 20 * S);
  c.fillStyle = "#2a3238";
  for (let x = 91; x < 121;) { const w = rnd() < 0.3 ? 1.5 : 0.8; c.fillRect(X(x), Y(165), w * S, 13 * S); x += w + 1; }
  c.font = `${4.5 * S}px Helvetica, Arial, sans-serif`; c.fillText("4 071 9962", X(92), Y(182.4));

  // spine print, reading top to bottom
  c.fillStyle = "#657784"; c.fillRect(X(W + 0.5), sy0, (SP - 1) * S, sy1 - sy0);
  c.save(); c.translate(X(W + SP / 2), Y(16)); c.rotate(Math.PI / 2);
  c.textBaseline = "middle"; c.fillStyle = "#dcd9cb"; c.textAlign = "left";
  c.font = `bold ${8.6 * S}px Georgia, serif`; c.fillText("NORTH OF AUGUST", 0, 0);
  c.font = `bold ${6 * S}px Helvetica, Arial, sans-serif`; c.fillText("ORLO", 132 * S, 0);
  c.restore();

  // sun bleach: one broad soft wash from the top, strongest over the back cover and spine
  for (let i = 0; i < 300; i++) {
    const x = rnd() * (W * 2 + SP), y = Math.pow(rnd(), 1.7) * 105;
    const k = x < FX + 10 ? 1 : 0.55 + 0.5 * Math.max(0, (x - FX - 40) / W);
    dab(c, X(x), Y(y), 16 + rnd() * 30, "196,196,184", 0.062 * k);
  }

  // water stain along the bottom: uneven lobes built from dabs, the tide edge coming and going
  const tide = valueNoise(58), mid2 = valueNoise(19), fine = valueNoise(6), fade = valueNoise(31);
  for (let px = sx0; px <= sx1; px += 1) {
    const mm = px / S;
    const edge = H - 27 - 15 * tide(px, 10) - 7 * mid2(px, 40) - 2.5 * fine(px, 70)
      - (mm > FX + 75 ? (mm - FX - 75) * 0.3 : 0);
    for (let k = 0; k < 4; k++) {
      const y = edge + 4 + rnd() * (H - edge);
      dab(c, px + jit(4), Y(y), 4 + rnd() * 7, "102,90,66", 0.085);
    }
    const strong = Math.max(0, Math.min(1, 0.45 + 1.5 * fade(px, 120)));
    dab(c, px + jit(1.5), Y(edge + 1 + jit(1.4)), 2 + rnd() * 4.5, "80,68,46", 0.22 * strong);
  }
  for (let i = 0; i < 260; i++) dab(c, X(rnd() * (W * 2 + SP)), Y(H - 3 - Math.pow(rnd(), 2) * 14), 2 + rnd() * 7, "82,70,50", 0.15);

  // bare wrinkled paper where the film has split away (outer edge of the front)
  const peel = [[135, H - 36], [122, H - 50], [118.5, H - 76], [119.5, H - 98], [135, H - 118]];
  const pp = () => { c.beginPath(); peel.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](X(FX + x), Y(y))); c.closePath(); };
  pp(); c.fillStyle = "rgba(198,193,172,0.78)"; c.fill();
  c.save(); pp(); c.clip();
  for (let i = 0; i < 22; i++) {
    const u = 120 + rnd() * 15, v = 42 + rnd() * 68, a = 0.5 + jit(0.7), len = 4 + rnd() * 9;
    for (let k = 0; k < 9; k++) {
      const t = k / 8 - 0.5, x = X(FX + u + Math.cos(a) * len * t), y = Y(H - v - Math.sin(a) * len * t);
      dab(c, x, y, 3 * (1 - Math.abs(t)), "70,76,80", 0.2);
      dab(c, x - 0.8, y - 1.8, 3 * (1 - Math.abs(t)), "230,228,214", 0.28);
    }
  }
  c.restore();
  // the split edge of the film catches light
  c.strokeStyle = "rgba(222,226,224,0.5)"; c.lineWidth = 1.1;
  c.beginPath(); peel.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](X(FX + x) + jit(1), Y(y))); c.stroke();

  // film: grey dust haze, thicker low down, and fingerprints near the edges a hand takes
  for (let i = 0; i < 170; i++) dab(c, X(rnd() * (W * 2 + SP)), Y(H - Math.pow(rnd(), 1.7) * H), 8 + rnd() * 18, "188,187,180", 0.045);
  for (const [fx, fy, rot] of [[FX + 108, 138, -0.5], [FX + 119, 121, -0.9], [28, 126, 0.6]]) {
    c.save(); c.translate(X(fx), Y(fy)); c.rotate(rot); c.scale(0.68, 1);
    for (let i = 0; i < 14; i++) dab(c, jit(5), jit(7), 4 + rnd() * 6, "214,214,204", 0.085);
    for (let r = 2.5; r < 9 * S; r += 2.2) {
      const from = jit(3), span = 2 + rnd() * 3.4;
      for (let a = from; a < from + span; a += 1.1 / r) dab(c, Math.cos(a) * r, Math.sin(a) * r + r * 0.15, 1.25, "228,228,218", 0.13);
    }
    c.restore();
  }
  // broad soft sheen of cloudy film
  const sheen = c.createLinearGradient(X(FX + 20), Y(0), X(FX + 110), Y(H));
  sheen.addColorStop(0.3, "rgba(225,230,232,0)"); sheen.addColorStop(0.45, "rgba(225,230,232,0.1)"); sheen.addColorStop(0.62, "rgba(225,230,232,0)");
  c.fillStyle = sheen; c.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
  c.restore();

  // film pocket edge on the black rim
  bevel(c, () => { c.beginPath(); c.rect(sx0 - 1, sy0 - 1, sx1 - sx0 + 2, sy1 - sy0 + 2); }, 0.3);
  // hinge folds either side of the spine
  for (const x of [W, W + SP]) {
    c.fillStyle = "rgba(20,26,32,0.45)"; c.fillRect(X(x) - 0.8, Y(0), 1.6, PH);
    c.fillStyle = "rgba(225,228,226,0.28)"; c.fillRect(X(x) + 0.9, sy0, 1, sy1 - sy0);
  }
  // cracked spine: from the top edge down, through film and paper
  const spineCrack = (x0, y0, k) => [[x0, y0], [x0 + 3.4 * k, y0 + 19], [x0 + 1.6 * k, y0 + 27], [x0 + 3 * k, y0 + 58], [x0 - 0.6 * k, y0 + 70], [x0 + 0.6 * k, y0 + 104], [x0 + 2.6 * k, y0 + 136]];
  crack(c, spineCrack(X(W + 4) + 0.9, Y(0), 1.1), 1.2, "24,30,36", 0.45);
  crack(c, spineCrack(X(W + 4), Y(0), 1.1), 1.3, "196,200,198", 0.7);

  // ---------- inside faces ----------
  const rrect = (x, y, w, h, r) => () => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  for (const r of [INL, INR]) bevel(c, rrect(r.x + 5, r.y + 5, PW - 10, PH - 10, 7), 0.28);
  // right: disc tray
  const hx = INR.x + 69 * S, hy = INR.y + (H - 95) * S;
  const ring = (r, a0 = 0, a1 = 6.2832) => () => { c.beginPath(); c.arc(hx, hy, r * S, a0, a1); };
  c.fillStyle = "rgba(0,0,0,0.2)"; ring(61)(); c.fill();
  bevel(c, ring(61), 0.34); bevel(c, ring(56.5), 0.14, 0.4);
  bevel(c, ring(19), 0.3);
  for (const a of [Math.PI / 2 - 0.0, -Math.PI / 2]) {      // finger notches
    const x = hx + Math.cos(a) * 61 * S, y = hy + Math.sin(a) * 61 * S;
    c.fillStyle = "rgba(0,0,0,0.3)"; c.beginPath(); c.arc(x, y, 11 * S, 0, 7); c.fill();
    bevel(c, () => { c.beginPath(); c.arc(x, y, 11 * S, 0, 7); });
  }
  // the hub's contact shadow
  dab(c, hx, hy + 3, 16 * S, "0,0,0", 0.55);
  // left: booklet rest
  bevel(c, rrect(INL.x + 12 * S, INL.y + 14 * S, 98 * S, 162 * S, 4), 0.14, 0.4);
  c.fillStyle = "rgba(200,200,198,0.2)"; c.font = `bold ${7 * S}px Helvetica, Arial, sans-serif`; c.textAlign = "center";
  c.fillText("ORLO", INL.x + 61 * S, INL.y + 182 * S);
  for (const v of [62, 128]) dab(c, INL.x + (135 - 122) * S, INL.y + (H - v) * S + 3, 13 * S, "0,0,0", 0.5);
  // grime settled low inside, a few places only
  for (let i = 0; i < 150; i++) {
    const r = rnd() < 0.5 ? INL : INR;
    dab(c, r.x + rnd() * PW, r.y + PH - 3 - Math.pow(rnd(), 2.4) * 24, 2 + rnd() * 6, "128,120,102", 0.13);
  }
  // a short hairline running off the broken corner of the cover
  crack(c, [[INL.x + 12 * S, INL.y + 19 * S], [INL.x + 19 * S, INL.y + 29 * S], [INL.x + 21 * S, INL.y + 40 * S], [INL.x + 28 * S, INL.y + 50 * S]], 1.1, "96,95,98", 0.9);

  // ---------- inside of the spine, cracked ----------
  crack(c, spineCrack(R_SPIN.x + 6, R_SPIN.y, 1), 1.4, "100,99,100", 0.95);

  // ---------- cut edges, hub, clips ----------
  c.fillStyle = "#3b3a3e"; c.fillRect(R_WALL.x, 0, R_WALL.w, R_WALL.h);
  c.fillStyle = "rgba(186,188,190,0.3)"; c.fillRect(R_WALL.x, 0, 2.2, R_WALL.h);
  c.fillStyle = "rgba(0,0,0,0.5)"; c.fillRect(R_WALL.x + 5.4, 0, 1.4, R_WALL.h);   // the seam where the case closes
  for (let i = 0; i < 90; i++) dab(c, R_WALL.x + rnd() * 12, rnd() * 256, 2 + rnd() * 5, "150,148,138", 0.14);
  // broken wall: one 2 mm strip of slightly paler, dull plastic along the outer face
  c.fillStyle = "#353438"; c.fillRect(R_BREAK.x, 0, R_BREAK.w, R_BREAK.h);
  c.fillStyle = "#424145"; c.fillRect(R_BREAK.x, 0, R_BREAK.w / 3, R_BREAK.h);

  const tx = R_HUBTOP.x + 30, ty = R_HUBTOP.y + 30;
  c.fillStyle = "#49484d"; c.beginPath(); c.arc(tx, ty, 30, 0, 7); c.fill();
  c.strokeStyle = "rgba(196,198,202,0.5)"; c.lineWidth = 3; c.beginPath(); c.arc(tx, ty, 27, 0, 7); c.stroke();
  c.fillStyle = "#1c1b1e"; c.beginPath(); c.arc(tx, ty, 14, 0, 7); c.fill();
  c.fillStyle = "#424146"; c.beginPath(); c.arc(tx, ty, 11, 0, 7); c.fill();
  c.strokeStyle = "#17161a"; c.lineWidth = 3;
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(tx + Math.cos(a) * 9, ty + Math.sin(a) * 9); c.lineTo(tx + Math.cos(a) * 24, ty + Math.sin(a) * 24); c.stroke(); }
  c.fillStyle = "#424146"; c.fillRect(R_HUBSIDE.x, R_HUBSIDE.y, R_HUBSIDE.w, R_HUBSIDE.h);
  c.fillStyle = "rgba(196,198,202,0.35)"; c.fillRect(R_HUBSIDE.x, R_HUBSIDE.y, R_HUBSIDE.w, 3);
  c.fillStyle = "#48474c"; c.fillRect(R_CLIP.x, R_CLIP.y, R_CLIP.w, R_CLIP.h);
  c.fillStyle = "rgba(196,198,202,0.32)"; c.fillRect(R_CLIP.x, R_CLIP.y, R_CLIP.w, 4);
  c.fillStyle = "rgba(0,0,0,0.4)"; c.fillRect(R_CLIP.x, R_CLIP.y + R_CLIP.h - 4, R_CLIP.w, 4);

  // the curled film itself: thin and clear (alpha), a few cloudy patches, a soft lip
  c.clearRect(R_FILM.x - 2, R_FILM.y - 2, R_FILM.w + 4, R_FILM.h + 4);
  c.fillStyle = "rgba(208,216,218,0.24)"; c.fillRect(R_FILM.x - 2, R_FILM.y - 2, R_FILM.w + 4, R_FILM.h + 4);
  for (let i = 0; i < 26; i++) dab(c, R_FILM.x + 12 + rnd() * 76, R_FILM.y + 12 + rnd() * 96, 5 + rnd() * 10, "226,228,222", 0.1);
  c.fillStyle = "rgba(232,236,234,0.6)"; c.fillRect(R_FILM.x + R_FILM.w - 5, R_FILM.y - 2, 7, R_FILM.h + 4);
  c.fillStyle = "rgba(232,236,234,0.45)"; c.fillRect(R_FILM.x - 2, R_FILM.y - 2, R_FILM.w + 4, 4);
  c.fillRect(R_FILM.x - 2, R_FILM.y + R_FILM.h - 2, R_FILM.w + 4, 4);

  // ---------- age of the plastic: dull grey dust on the top edge region, then grain everywhere ----------
  for (const r of [INL, INR]) for (let i = 0; i < 40; i++) dab(c, r.x + rnd() * PW, r.y + 2 + rnd() * 7, 4 + rnd() * 9, "165,163,155", 0.09);
  const img = c.getImageData(0, 0, TEX, TEX), d = img.data;
  const slow = valueNoise(70), mid = valueNoise(22);
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = (y * TEX + x) * 4;
    const n = slow(x, y) * 4.5 + mid(x, y) * 2.2 + (rnd() - 0.5) * 7;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.92;
  }
  c.putImageData(img, 0, 0);
  return cv;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  // tri of [Vector3, [px,py]]; `out` fixes the winding
  function tri(p, q, r, out, normals) {
    a.subVectors(q.p, p.p); b.subVectors(r.p, p.p); a.cross(b);
    let v = [p, q, r], n = normals;
    if (a.dot(out) < 0) { v = [p, r, q]; a.negate(); if (n) n = [n[0], n[2], n[1]]; }
    a.normalize();
    v.forEach((s, i) => {
      pos.push(s.p.x, s.p.y, s.p.z);
      const m = n ? n[i] : a; nor.push(m.x, m.y, m.z);
      uv.push(s.t[0] / TEX, 1 - s.t[1] / TEX);
    });
  }
  const quad = (p, q, r, s, out) => { tri(p, q, r, out); tri(p, r, s, out); };
  const geo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  };
  return { tri, quad, geo };
}

export default function make() {
  seed = 71;
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0 });
  const filmMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.22, metalness: 0, transparent: true, side: THREE.DoubleSide, depthWrite: false });

  // side: +1 hub half (right), -1 cover half (left). u from spine, v up, w inward from the outside face.
  const at = (side, u, v, w) => new THREE.Vector3(
    side * (SP / 2 + u * SIN - w * COS) * MM, v * MM, (u * COS + w * SIN) * MM);
  const inward = (side) => new THREE.Vector3(-side * COS, 0, SIN);
  const vert = (p, t) => ({ p, t });
  const body = builder();

  const low = [[0, 0], [128, 0], [133, 2], [135, 7]];
  const top = [[135, 183], [133, 188], [128, 190], [0, 190]];
  const outline = {
    [-1]: [...low, [135, 148], [124, 155], [125, 164], [110, 176], [103, 190], [0, 190]],   // broken corner
    1: [...low, ...top],
  };
  const outerT = (side, u, v) => [WRAP.x + (side > 0 ? W - u : W + SP + u) * S, WRAP.y + (H - v) * S];
  const innerT = (side, u, v) => side > 0 ? [INR.x + u * S, INR.y + (H - v) * S] : [INL.x + (W - u) * S, INL.y + (H - v) * S];

  for (const side of [-1, 1]) {
    const pts = outline[side];
    const faces = THREE.ShapeUtils.triangulateShape(pts.map(([u, v]) => new THREE.Vector2(u, v)), []);
    for (const f of faces) {
      body.tri(...f.map((i) => vert(at(side, ...pts[i], 0), outerT(side, ...pts[i]))), inward(side).negate());
      body.tri(...f.map((i) => vert(at(side, ...pts[i], T), innerT(side, ...pts[i]))), inward(side));
    }
    // edge walls; the spine side is open into the spine
    let run = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [u0, v0] = pts[i], [u1, v1] = pts[i + 1];
      const len = Math.hypot(u1 - u0, v1 - v0);
      const du = (v1 - v0) / len, dv = -(u1 - u0) / len;           // outward in (u, v)
      const out = new THREE.Vector3(side * SIN * du, dv, COS * du);
      const broken = side < 0 && i >= 4 && i <= 7;
      const R = broken ? R_BREAK : R_WALL;
      const t0 = R.y + (run % R.h), t1 = Math.min(R.y + R.h, t0 + len * (broken ? 2 : S));
      body.quad(
        vert(at(side, u0, v0, 0), [R.x + 0.5, t0]), vert(at(side, u1, v1, 0), [R.x + 0.5, t1]),
        vert(at(side, u1, v1, T), [R.x + R.w - 0.5, t1]), vert(at(side, u0, v0, T), [R.x + R.w - 0.5, t0]), out);
      run += len * (broken ? 2 : S);
      if (broken && run > 100) run = 0;
      if (i === 3) run = 0;
    }
  }

  // spine: outer face (in the wrap), inner face, two ends
  const sp = (side, v, w) => at(side, 0, v, w);
  const wx = (side) => WRAP.x + (side > 0 ? W : W + SP) * S;
  body.quad(vert(sp(1, 0, 0), [wx(1), PH]), vert(sp(-1, 0, 0), [wx(-1), PH]), vert(sp(-1, H, 0), [wx(-1), 0]), vert(sp(1, H, 0), [wx(1), 0]), new THREE.Vector3(0, 0, -1));
  const ix = (side) => side > 0 ? R_SPIN.x + R_SPIN.w : R_SPIN.x;
  body.quad(vert(sp(1, 0, T), [ix(1), PH]), vert(sp(-1, 0, T), [ix(-1), PH]), vert(sp(-1, H, T), [ix(-1), 0]), vert(sp(1, H, T), [ix(1), 0]), new THREE.Vector3(0, 0, 1));
  for (const [v, out] of [[0, -1], [H, 1]]) {
    const { x, y, w, h } = R_CAP;
    body.quad(vert(sp(1, v, 0), [x, y]), vert(sp(-1, v, 0), [x + w, y]), vert(sp(-1, v, T), [x + w * 0.7, y + h]), vert(sp(1, v, T), [x + w * 0.3, y + h]), new THREE.Vector3(0, out, 0));
  }

  // hub: 10-sided button standing out of the tray
  {
    const N = 10, cu = 69, cv = 95, r0 = 11.5, r1 = 10, h = 5.5;
    const ring = (r, w, k) => at(1, cu + Math.cos(k / N * Math.PI * 2) * r, cv + Math.sin(k / N * Math.PI * 2) * r, w);
    const radial = (k) => new THREE.Vector3(SIN * Math.cos(k / N * Math.PI * 2), Math.sin(k / N * Math.PI * 2), COS * Math.cos(k / N * Math.PI * 2));
    const sideT = (k, top) => [R_HUBSIDE.x + k / N * R_HUBSIDE.w, R_HUBSIDE.y + (top ? 1 : R_HUBSIDE.h - 1)];
    const topT = (k) => [R_HUBTOP.x + 30 + Math.cos(k / N * Math.PI * 2) * 29, R_HUBTOP.y + 30 - Math.sin(k / N * Math.PI * 2) * 29];
    for (let k = 0; k < N; k++) {
      const a = vert(ring(r0, T, k), sideT(k, false)), b = vert(ring(r0, T, k + 1), sideT(k + 1, false));
      const c = vert(ring(r1, T + h, k + 1), sideT(k + 1, true)), d = vert(ring(r1, T + h, k), sideT(k, true));
      const out = radial(k + 0.5), n0 = radial(k), n1 = radial(k + 1);
      body.tri(a, b, c, out, [n0, n1, n1]); body.tri(a, c, d, out, [n0, n1, n0]);
    }
    for (let k = 1; k < N - 1; k++)
      body.tri(...[0, k, k + 1].map((i) => vert(ring(r1, T + h, i), topT(i))), inward(1));
  }

  // two booklet clips on the inside of the cover
  for (const v of [62, 128]) {
    const base = [[131, v - 13], [131, v + 13], [115, v + 6], [115, v - 6]];
    const top = [[129, v - 11], [129, v + 11], [116.5, v + 5], [116.5, v - 5]];
    const t = (i) => [R_CLIP.x + [1, 1, 0, 0][i] * R_CLIP.w, R_CLIP.y + [1, 0, 0, 1][i] * R_CLIP.h];
    const P = base.map(([u, w]) => at(-1, u, w, T)), Q = top.map(([u, w]) => at(-1, u, w, T + 4));
    body.quad(...Q.map((p, i) => vert(p, t(i))), inward(-1));
    const mid = P.concat(Q).reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(8);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const out = P[i].clone().add(P[j]).add(Q[i]).add(Q[j]).divideScalar(4).sub(mid);
      body.quad(vert(P[i], [R_CLIP.x + 2, R_CLIP.y + 4]), vert(P[j], [R_CLIP.x + 2, R_CLIP.y + 40]),
        vert(Q[j], [R_CLIP.x + 12, R_CLIP.y + 40]), vert(Q[i], [R_CLIP.x + 12, R_CLIP.y + 4]), out);
    }
  }

  // the split film: one soft curl off the outer part of the front cover
  const film = builder();
  {
    const N = 6, R0 = 7.5, U0 = 119, END = THREE.MathUtils.degToRad(215);
    const out = inward(-1).negate(), alongU = new THREE.Vector3(-SIN, 0, COS);
    const edge = (k, top) => {
      const f = k / N, a = f * END;
      const u = U0 + R0 * Math.sin(a), lift = 0.35 + R0 * (1 - Math.cos(a));
      const v = top ? 112 - 16 * f * f : 46 + 13 * f * f;
      const n = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(alongU, -Math.sin(a));
      return { n, s: vert(at(-1, u, v, -lift), [R_FILM.x + 1 + f * (R_FILM.w - 2), R_FILM.y + (top ? 1 : R_FILM.h - 1)]) };
    };
    for (let k = 0; k < N; k++) {
      const a = edge(k, false), b = edge(k + 1, false), c = edge(k + 1, true), d = edge(k, true);
      const face = a.n.clone().add(b.n);
      film.tri(a.s, b.s, c.s, face, [a.n, b.n, c.n]);
      film.tri(a.s, c.s, d.s, face, [a.n, c.n, d.n]);
    }
  }

  const caseMesh = new THREE.Mesh(body.geo(), mat);
  caseMesh.name = "case";
  const filmMesh = new THREE.Mesh(film.geo(), filmMat);
  filmMesh.name = "film";
  const group = new THREE.Group();
  group.name = "disc case";
  group.add(caseMesh, filmMesh);
  for (const m of group.children) m.geometry.rotateY(TURN);
  const box = new THREE.Box3().setFromObject(group), mid = box.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-mid.x, -box.min.y, -mid.z);
  return group;
}
