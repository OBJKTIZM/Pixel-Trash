import * as THREE from "three";

// Pocket cassette player lying on its back. All numbers below are millimetres;
// geometry is written out in metres. Parts are built with the keys end at -Z,
// then the whole player is turned half round so the keys face the front (+Z).

const MM = 0.001;
const TEX = 512;

// body case (before the clip tilts it)
const HX = 43.5, Z0 = -52, Z1 = 60, H = 31, R = 8, C = 3;
const ZC = (Z0 + Z1) / 2;
// cassette well and door
const WELL = { x0: -33, x1: 25, z0: -32, z1: 50, depth: 11 };
const DOOR = { x0: -35, z0: -34, w: 62, l: 86, t: 3.5, c: 1.4 };
// keys on the top edge
const KEYW = 11.8, KEYX = [-27, -13.5, 0, 13.5, 27], MISSING = 1;
const KEY = { y0: 14, y1: 26, out: 8, c: 2.6 };
const WHEEL = { z: -25, r: 14, proud: 4, y0: 13, y1: 21 };
const BATT = { z0: 13, z1: 46, y0: 11, y1: 27 }; // in the side with the wheel

// atlas regions: x, y, w, h in canvas pixels
const RG = {
  front: [0, 0, 218, 280],
  door: [220, 0, 155, 215],
  back: [220, 217, 50, 63],
  under: [272, 217, 48, 63],
  rim: [322, 217, 60, 22],
  cap: [322, 242, 38, 38],
  clip: [362, 242, 18, 38],
  well: [384, 0, 122, 172],
  wall: [384, 176, 128, 20],
  hub: [384, 200, 36, 36],
  edge: [424, 200, 36, 36],
  metal: [464, 200, 36, 36],
  px: [0, 282, 280, 78],
  nx: [0, 362, 280, 78],
  pz: [282, 282, 218, 78],
  nz: [282, 362, 218, 78],
};
for (let i = 0; i < 5; i++) RG["key" + i] = [i * 38, 444, 36, 66];

// side band strips: half length along the face, and the profile length
const HALF_SIDE = (Z1 - Z0) / 2 - R + 2 * R * Math.sin(Math.PI / 8);
const HALF_END = HX - R + 2 * R * Math.sin(Math.PI / 8);
const CH = C * Math.SQRT2;
const TLEN = CH * 2 + (H - 2 * C);
const tOfY = (y) => (y <= C ? (y / C) * CH : y >= H - C ? TLEN - ((H - y) / C) * CH : CH + (y - C));
const yOfT = (t) => (t <= CH ? (t / CH) * C : t >= TLEN - CH ? H - ((TLEN - t) / CH) * C : C + (t - CH));

/* ---------------------------------------------------------------- noise */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (v) => v * v * (3 - 2 * v);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
    w
  );
}
const fbm = (x, y, z) => vnoise(x, y, z) * 0.55 + vnoise(x * 2.3 + 7, y * 2.3, z * 2.3) * 0.3 + vnoise(x * 5.1, y * 5.1 + 3, z * 5.1) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* ---------------------------------------------------------------- texture */
const BLUE = [93, 108, 121];
const GREY = [132, 134, 131];
const RUB = [147, 160, 169];

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });

  const fill = (name, c) => {
    const [x, y, w, h] = RG[name];
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    g.fillRect(x - 1, y - 1, w + 2, h + 2);
  };
  g.fillStyle = `rgb(${BLUE})`;
  g.fillRect(0, 0, TEX, TEX);
  ["front", "back", "px", "nx", "pz", "nz"].forEach((n) => fill(n, BLUE));
  fill("door", GREY);
  fill("edge", [112, 114, 112]);
  fill("under", [86, 88, 87]);
  fill("well", [58, 60, 60]);
  fill("wall", [62, 66, 70]);
  fill("hub", [150, 148, 136]);
  fill("metal", [104, 106, 102]);
  fill("clip", [128, 130, 127]);
  fill("rim", [66, 68, 68]);
  fill("cap", [84, 86, 85]);
  for (let i = 0; i < 5; i++) fill("key" + i, i === 4 ? [134, 102, 94] : [156, 156, 147]);

  /* ---- factory details, drawn in millimetres on each face ---- */
  const inRegion = (name, ux, uy, ox, oy, fn) => {
    const [x, y, w, h] = RG[name];
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x, y);
    g.scale(w / ux, h / uy);
    g.translate(-ox, -oy);
    fn();
    g.restore();
  };
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const groove = (x, y, w, h, r, lw = 0.7) => {
    g.lineWidth = lw;
    g.strokeStyle = "rgba(225,232,235,0.40)"; rr(x, y + lw * 0.8, w, h, r); g.stroke();
    g.strokeStyle = "rgba(20,25,30,0.55)"; rr(x, y, w, h, r); g.stroke();
  };
  const line = (x0, y0, x1, y1) => {
    g.lineWidth = 0.65;
    g.strokeStyle = "rgba(20,25,30,0.45)"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(225,232,235,0.32)"; g.beginPath(); g.moveTo(x0, y0 + 0.65); g.lineTo(x1, y1 + 0.65); g.stroke();
  };
  const text = (s, x, y, size, color, bold = true, align = "center", sp = 0) => {
    g.fillStyle = color;
    g.font = `${bold ? "bold " : ""}${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = align; g.textBaseline = "middle";
    g.letterSpacing = sp + "px";
    g.fillText(s, x, y);
    g.letterSpacing = "0px";
  };
  const INK = "rgba(208,212,207,0.85)";
  // print on the lid side is laid out to be read from the keys end
  const turned = (str, x, y, size, color, bold, align, sp, turn = Math.PI) => {
    g.save(); g.translate(x, y); g.rotate(turn);
    text(str, 0, 0, size, color, bold, align, sp);
    g.restore();
  };

  // front face: x across, z down
  inRegion("front", HX * 2, Z1 - Z0, -HX, Z0, () => {
    turned("TELMIR", 17, -43.4, 8, INK, true, "center", 0.5);
    turned("STEREO", -23, -41.2, 4, INK, false, "center", 0.3);
    turned("TP-24", -23, -46.3, 3.6, INK, false, "center", 0.2);
    line(-35, -36.9, 37, -36.9);
    // door recess
    groove(DOOR.x0 - 0.8, DOOR.z0 - 0.8, DOOR.w + 1.6, DOOR.l + 1.6, 1.5);
    // hinge knuckles
    for (const z of [-9, 36]) {
      g.fillStyle = "rgb(70,74,78)"; g.fillRect(-39.2, z, 4, 9);
      g.fillStyle = "rgba(220,225,228,0.4)"; g.fillRect(-39.2, z, 1.2, 9);
    }
    turned("VOL", -39.3, -22, 4.2, INK, true, "center", 0, Math.PI / 2);
    turned("AUTO STOP", 35.5, 20, 4.4, INK, false, "center", 0.4, Math.PI / 2);
    g.fillStyle = INK;
    g.beginPath(); g.moveTo(33, -12); g.lineTo(38, -12); g.lineTo(35.5, -16); g.fill();
    turned("CASSETTE PLAYER", -4, 55.8, 3.8, INK, false, "center", 0.5);
  });

  // door: local x across, z down
  inRegion("door", DOOR.w, DOOR.l, 0, 0, () => {
    groove(3, 3, DOOR.w - 6, DOOR.l - 6, 3, 0.6);
    // window surround and glass
    g.fillStyle = "rgb(102,104,102)"; rr(9, 17, 44, 52, 5); g.fill();
    groove(9, 17, 44, 52, 5, 0.9);
    const gl = g.createLinearGradient(0, 20, 0, 66);
    gl.addColorStop(0, "rgb(34,44,47)");
    gl.addColorStop(0.65, "rgb(42,53,54)");
    gl.addColorStop(1, "rgb(96,103,96)");
    g.fillStyle = gl; rr(12.5, 20.5, 37, 45, 3); g.fill();
    g.strokeStyle = "rgba(10,12,14,0.8)"; g.lineWidth = 1.1; rr(12.5, 20.5, 37, 45, 3); g.stroke();
    // tape level marks beside the glass
    g.fillStyle = "rgba(185,190,182,0.4)";
    for (let i = 0; i < 9; i++) g.fillRect(14, 25 + i * 4.4, i % 4 === 0 ? 5 : 3, 0.8);
    // hairlines from the knocked corner, thinning to nothing
    const crack = (pts, a) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const f = 1 - i / (pts.length - 1);
        g.lineWidth = 0.25 + 0.35 * f;
        g.strokeStyle = `rgba(180,196,196,${a * (0.25 + 0.75 * f)})`;
        g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke();
      }
    };
    crack([[49, 65], [45.2, 60.4], [42.6, 55.8], [38, 51.6], [35.4, 46], [31, 42]], 0.62);
    crack([[45.2, 60.4], [38.5, 59], [33, 59.4], [27, 57.5]], 0.42);
    turned("AUTO REVERSE", 31, 10, 4.4, "rgba(38,42,44,0.8)", true, "center", 0.6);
    turned("SIDE  A \u25B8 B", 31, 75.5, 4.2, "rgba(38,42,44,0.8)", true);
    // finger lip on the free edge
    for (let i = 0; i < 5; i++) line(55.5, 36 + i * 3, 60.5, 36 + i * 3);
  });

  // inside of the door
  inRegion("under", DOOR.w, DOOR.l, 0, 0, () => {
    groove(5, 6, 52, 74, 3, 1.2);
    g.fillStyle = "rgb(36,42,44)"; rr(12.5, 20.5, 37, 45, 3); g.fill();
    groove(12.5, 20.5, 37, 45, 3, 1.2);
    line(8, 12, 54, 12); line(8, 74, 54, 74);
  });

  // cassette well floor: x across, z down
  inRegion("well", WELL.x1 - WELL.x0, WELL.z1 - WELL.z0, WELL.x0, WELL.z0, () => {
    g.fillStyle = "rgb(74,76,75)"; rr(-30, -28, 45, 74, 4); g.fill();
    groove(-30, -28, 45, 74, 4, 1);
    // spindle collars
    for (const z of [-12, 30]) {
      g.fillStyle = "rgb(36,38,38)"; g.beginPath(); g.arc(-7, z, 8.5, 0, 7); g.fill();
      g.strokeStyle = "rgba(170,172,164,0.55)"; g.lineWidth = 1; g.beginPath(); g.arc(-7, z, 9, 0, 7); g.stroke();
    }
    // head block, rollers, along the +X wall
    g.fillStyle = "rgb(40,42,42)"; g.fillRect(14, -16, 11, 50);
    g.fillStyle = "rgb(150,150,142)"; g.fillRect(17, 3, 8, 12);
    g.fillStyle = "rgb(95,96,92)"; g.fillRect(17, 8, 8, 2);
    for (const z of [-9, 26]) {
      g.fillStyle = "rgb(24,25,25)"; g.beginPath(); g.arc(19, z, 4.6, 0, 7); g.fill();
      g.fillStyle = "rgb(140,138,128)"; g.beginPath(); g.arc(19, z, 1.4, 0, 7); g.fill();
    }
    text("\u25B2 NORM", -20, 9, 3.6, "rgba(190,192,184,0.7)", false);
  });

  // well walls: darker toward the floor
  {
    const [x, y, w, h] = RG.wall;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgb(86,96,106)");
    gr.addColorStop(0.25, "rgb(62,66,68)");
    gr.addColorStop(1, "rgb(34,35,35)");
    g.fillStyle = gr; g.fillRect(x, y - 1, w, h + 2);
  }

  inRegion("hub", 10, 10, -5, -5, () => {
    g.fillStyle = "rgb(58,58,54)"; g.beginPath(); g.arc(0, 0, 2.1, 0, 7); g.fill();
    g.strokeStyle = "rgb(84,82,74)"; g.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      g.beginPath(); g.moveTo(Math.cos(a) * 1.5, Math.sin(a) * 1.5); g.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); g.stroke();
    }
  });

  // wheel rim knurl and cap
  {
    const [x, y, w, h] = RG.rim;
    for (let i = 0; i < w; i += 5) {
      g.fillStyle = "rgba(10,12,12,0.6)"; g.fillRect(x + i, y, 2, h);
      g.fillStyle = "rgba(200,204,200,0.28)"; g.fillRect(x + i + 2, y, 1.4, h);
    }
  }
  inRegion("cap", 28, 28, -14, -14, () => {
    g.lineWidth = 0.9;
    g.strokeStyle = "rgba(15,18,18,0.6)"; g.beginPath(); g.arc(0, 0, 11.5, 0, 7); g.stroke();
    g.strokeStyle = "rgba(200,204,200,0.35)"; g.beginPath(); g.arc(0, 0.9, 11.5, 0, 7); g.stroke();
    g.fillStyle = "rgba(225,228,220,0.8)"; g.beginPath(); g.arc(12.3, -3, 0.9, 0, 7); g.fill();
  });

  // +X side: s to the right = -Z, t upward
  const sideFrame = (name, half, fn) => inRegion(name, half * 2, TLEN, -half, -TLEN, fn);
  // in these frames draw with y = -t
  sideFrame("px", HALF_SIDE, () => {
    line(-HALF_SIDE, -tOfY(10), HALF_SIDE, -tOfY(10));
    // headphone socket
    g.fillStyle = "rgb(150,150,142)"; g.beginPath(); g.arc(24, -18, 5, 0, 7); g.fill();
    g.fillStyle = "rgb(18,20,22)"; g.beginPath(); g.arc(24, -18, 2.8, 0, 7); g.fill();
    text("PHONES", 8, -18, 4.2, INK);
  });
  sideFrame("nx", HALF_SIDE, () => {
    line(-HALF_SIDE, -tOfY(10), BATT.z0 - ZC - 2, -tOfY(10));
    // wheel slot
    const s = WHEEL.z - ZC;
    g.fillStyle = "rgb(22,28,32)"; rr(s - 13, -tOfY(WHEEL.y1 + 1.4), 26, WHEEL.y1 - WHEEL.y0 + 2.8, 2); g.fill();
    groove(s - 13, -tOfY(WHEEL.y1 + 1.4), 26, WHEEL.y1 - WHEEL.y0 + 2.8, 2);
    // battery door
    const x = BATT.z0 - ZC, w = BATT.z1 - BATT.z0;
    const top = -tOfY(BATT.y1), hh = tOfY(BATT.y1) - tOfY(BATT.y0);
    g.fillStyle = "rgba(160,172,180,0.13)"; rr(x, top, w, hh, 2); g.fill();
    groove(x, top, w, hh, 2, 1);
    for (let i = 0; i < 3; i++) line(x + w - 9, top + 5 + i * 2.6, x + w - 3, top + 5 + i * 2.6);
    text("BATT. 3V", x + 13, top + 7, 4.2, INK);
  });
  sideFrame("pz", HALF_END, () => {
    line(-HALF_END, -tOfY(10), HALF_END, -tOfY(10));
    g.fillStyle = "rgb(20,24,28)"; g.beginPath(); g.arc(18, -tOfY(19), 2.6, 0, 7); g.fill();
    text("DC 3V", 2, -tOfY(19), 3.8, INK);
  });
  sideFrame("nz", HALF_END, () => {
    // s to the right = -X: dark seat behind each key
    for (const kx of KEYX) {
      g.fillStyle = "rgb(24,30,35)";
      rr(-kx - KEYW / 2 - 0.8, -tOfY(KEY.y1 + 0.8), KEYW + 1.6, KEY.y1 - KEY.y0 + 1.6, 1.2); g.fill();
    }
    const mx = -KEYX[MISSING];
    g.fillStyle = "rgb(8,10,12)"; rr(mx - 3.5, -tOfY(23), 7, 6, 1); g.fill();
    line(-HALF_END, -tOfY(9), HALF_END, -tOfY(9));
  });

  inRegion("back", HX * 2, Z1 - Z0, -HX, Z0, () => {
    for (const [x, z] of [[-33, -40], [33, -40], [-33, 48], [33, 48]]) {
      g.fillStyle = "rgb(40,46,52)"; g.beginPath(); g.arc(x, z, 4, 0, 7); g.fill();
    }
    groove(-28, 20, 56, 30, 3, 1.5);
  });

  // keys: canvas top = underside of the outer face, bottom = where the key meets the case
  const kl = KEY.y1 - KEY.y0 - KEY.c, kc = KEY.c * Math.SQRT2, kt = KEY.out - KEY.c;
  for (let i = 0; i < 5; i++) {
    inRegion("key" + i, KEYW, kl + kc + kt, -KEYW / 2, 0, () => {
      const top = kl + kc;
      g.fillStyle = "rgba(235,235,222,0.30)"; g.fillRect(-KEYW / 2, kl, KEYW, 1);
      g.fillStyle = "rgba(20,20,18,0.30)"; g.fillRect(-KEYW / 2, top + kt - 1.1, KEYW, 1.1);
      const cy = kl + kc * 0.55 + kt * 0.4;
      const kind = 4 - i;
      g.fillStyle = kind === 0 ? "rgba(58,30,26,0.85)" : "rgba(34,38,40,0.9)";
      const tri = (x, dir) => { g.beginPath(); g.moveTo(x + 1.8 * dir, cy - 2.4); g.lineTo(x - 2.2 * dir, cy); g.lineTo(x + 1.8 * dir, cy + 2.4); g.fill(); };
      if (kind === 0) { g.beginPath(); g.arc(0, cy, 2.3, 0, 7); g.fill(); }
      if (kind === 1) { tri(-2, -1); tri(2, -1); }
      if (kind === 2) tri(0, 1);
      if (kind === 3) { tri(-2, 1); tri(2, 1); }
      if (kind === 4) g.fillRect(-2.2, cy - 2.2, 4.4, 4.4);
    });
  }

  /* ---- age: grain, slow unevenness, worn corners, dirt, crust ---- */
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;

  // how far a point on the case is from a rim or a rounded upright edge, and from a corner
  const edgeDist = (x, y, z) => {
    const qx = Math.abs(x) - (HX - R), qz = Math.abs(z - ZC) - ((Z1 - Z0) / 2 - R);
    const inside = R - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) - Math.min(Math.max(qx, qz), 0);
    const rim = Math.hypot(Math.max(inside, 0), Math.min(y, H - y)) - 1.6;
    const upright = qx > 0 && qz > 0 ? Math.abs(qx - qz) * 0.7 : 99;
    const corner = Math.hypot(Math.abs(x) - (HX - 2.4), Math.abs(z - ZC) - ((Z1 - Z0) / 2 - 2.4), Math.min(y, H - y));
    return { edge: Math.max(0, Math.min(rim, upright)), corner };
  };

  // where the crust sits, in millimetres on the side of the case
  const crust = [];
  let seed = 7;
  const rnd = () => hash(seed++, 3, 17);
  const dab = (y, z, r, c, a) => crust.push({ y, z, r, c, a });
  const WHITE = [208, 209, 197], PALEGREEN = [170, 182, 162], DULL = [128, 146, 128];
  const cz = 23; // middle of the bloom; 13 mm wide in all
  // faint stain under it
  for (let i = 0; i < 16; i++) dab(BATT.y0 - rnd() * 2.5, cz + (rnd() - 0.5) * 10, 1.4 + rnd() * 1.6, DULL, 0.2);
  // the bloom along the seam, fullest in the middle
  for (let i = 0; i < 110; i++) {
    const u = rnd() + rnd() - 1;
    const thick = 3.6 * (1 - Math.abs(u)) + 0.5;
    const v = rnd();
    dab(BATT.y0 + (rnd() + rnd() - 1.1) * thick, cz + u * 6, 0.6 + rnd() * 1.2, v < 0.64 ? WHITE : v < 0.9 ? PALEGREEN : DULL, 0.66);
  }
  // one short run below
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    dab(mix(BATT.y0 - 0.5, 1.2, t), cz - 1.5 + (vnoise(t * 3, 2, 1) - 0.5) * 1.4, 1.8 - 0.8 * t + (i === 10 ? 0.45 : 0), t < 0.6 ? WHITE : PALEGREEN, 0.85 - 0.2 * t);
  }

  const blend = (o, c, a) => { d[o] = mix(d[o], c[0], a); d[o + 1] = mix(d[o + 1], c[1], a); d[o + 2] = mix(d[o + 2], c[2], a); };

  const age = (o, p, opt = {}) => {
    const [x, y, z] = p;
    // slow unevenness and fine grain
    const slow = (fbm(x / 26, y / 26, z / 26) - 0.5) * 0.17;
    const gr = (vnoise(x * 1.7, y * 1.7, z * 1.7) - 0.5) * 0.09 + (hash(o, 11, 5) - 0.5) * 0.04;
    const k = 1 + slow + gr;
    d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
    // sun-faded, faintly yellowed on top
    const sun = smooth(0.35, 0.75, fbm(x / 45 + 3, 0.5, z / 45)) * smooth(10, 31, y);
    if (!opt.inside) blend(o, [139, 146, 140], sun * 0.26);

    if (opt.corner !== false) {
      // paint rubbed thin, to paler and greyer plastic
      const { edge, corner } = edgeDist(x, y, z);
      const n = fbm(x / 5, y / 5, z / 5) - 0.5;
      // a different reach at each corner
      const reach = 13 + 8 * hash(Math.sign(x) + 2, y > H / 2 ? 1 : 0, Math.sign(z - ZC) + 2);
      const along = 1 - smooth(reach * 0.35, reach, corner + n * 9);
      const w = (1 - smooth(0.2, 3.1, edge + n * 3.5)) * along;
      blend(o, RUB, w * (0.72 + 0.28 * vnoise(x / 1.6, y / 1.6, z / 1.6)));
    }

    // grime round the keys
    if (opt.keys) {
      const kx = Math.max(0, Math.abs(x) - 32);
      const dz = Math.max(0, z - Z0);
      const dy = Math.max(0, KEY.y0 - y, y - KEY.y1);
      const dist = Math.hypot(kx, dz, dy * 0.8) + (fbm(x / 6, y / 6, z / 6) - 0.5) * 8;
      let a = 1 - smooth(0, 8.5, dist);
      // packed in the gaps between keys
      const gap = KEYX.reduce((m, v) => Math.min(m, Math.abs(x - v)), 99);
      a = Math.min(1, a * (0.7 + 0.5 * smooth(3, 7, gap)));
      a *= 0.75 + 0.4 * vnoise(x / 2.8, y / 2.8, z / 2.8);
      blend(o, [66, 59, 48], clamp(a) * 0.74);
    }

    // crust weeping from the battery door
    if (opt.crust) {
      const powder = 0.72 + 0.56 * vnoise(x / 0.8, y / 0.8, z / 0.8);
      for (const k of crust) {
        const r = k.r;
        if (Math.abs(y - k.y) > r * 1.7 || Math.abs(z - k.z) > r * 1.7) continue;
        const dist = Math.hypot(y - k.y, z - k.z) + (vnoise(x / 1.3, y / 1.3, z / 1.3) - 0.5) * r * 0.8;
        const al = (1 - smooth(r * 0.2, r * 1.35, dist)) * k.a * powder;
        if (al > 0) blend(o, k.c, clamp(al));
      }
    }
  };

  const each = (name, fn) => {
    const [rx, ry, w, h] = RG[name];
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
      const X = rx + i, Y = ry + j;
      if (X < 0 || Y < 0 || X >= TEX || Y >= TEX) continue;
      fn((Y * TEX + X) * 4, clamp((i + 0.5) / w), clamp((j + 0.5) / h), i, j);
    }
  };

  each("front", (o, u, v) => age(o, [mix(-HX, HX, u), H, mix(Z0, Z1, v)], { keys: true }));
  each("back", (o, u, v) => age(o, [mix(-HX, HX, u), 0, mix(Z0, Z1, v)]));
  const sidePos = {
    px: (s, y) => [HX - Math.max(0, Math.abs(s) - (HALF_SIDE - 6)) * 0.45, y, ZC - s],
    nx: (s, y) => [-HX + Math.max(0, Math.abs(s) - (HALF_SIDE - 6)) * 0.45, y, ZC + s],
    pz: (s, y) => [s, y, Z1 - Math.max(0, Math.abs(s) - (HALF_END - 6)) * 0.45],
    nz: (s, y) => [-s, y, Z0 + Math.max(0, Math.abs(s) - (HALF_END - 6)) * 0.45],
  };
  for (const n of ["px", "nx", "pz", "nz"]) {
    const half = n[1] === "x" ? HALF_SIDE : HALF_END;
    each(n, (o, u, v) => {
      const p = sidePos[n](mix(-half, half, u), yOfT((1 - v) * TLEN));
      age(o, p, { keys: n !== "pz", crust: n === "nx" });
    });
  }
  // door: its own corners rub pale
  each("door", (o, u, v) => {
    const x = u * DOOR.w, z = v * DOOR.l;
    age(o, [DOOR.x0 + x, H + 3, DOOR.z0 + z], { corner: false });
    const n = (fbm(x / 3.5, 9, z / 3.5) - 0.5) * 9;
    let w = 0;
    for (const [cx, cz, s] of [[0, 0, 4], [DOOR.w, 0, 7], [0, DOOR.l, 5], [DOOR.w, DOOR.l, 8]])
      w = Math.max(w, 1 - smooth(s * 0.6, s, Math.hypot(x - cx, z - cz) + n));
    blend(o, [170, 172, 163], w * 0.75);
    // grime settled in the window's lower corners
    const gd = Math.hypot((x - 31) * 0.4, z - 68) + (fbm(x / 4, 2, z / 4) - 0.5) * 9;
    blend(o, [98, 92, 78], (1 - smooth(1, 9, gd)) * 0.45);
  });
  for (const n of ["under", "edge", "well", "hub", "metal", "clip", "rim", "cap"]) {
    each(n, (o, u, v) => age(o, [u * 30 + RG[n][0], 12, v * 30], { corner: false, inside: true }));
  }
  each("wall", (o, u, v) => age(o, [u * 200, v * 12, 3], { corner: false, inside: true }));
  for (let i = 0; i < 5; i++) {
    each("key" + i, (o, u, v) => {
      const x = KEYX[i] + (u - 0.5) * KEYW, z = v * 18;
      age(o, [x, 40 + i, z], { corner: false });
      // dirt where the key meets the case and down its sides
      const n = (fbm(x / 3, 5, z / 3) - 0.5) * 0.7;
      const a = Math.max(smooth(0.68, 1.02, v + n * 0.5), smooth(0.3, 0.52, Math.abs(u - 0.5) + n * 0.2));
      blend(o, [70, 60, 46], a * 0.7);
    });
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------------------------------------------------------------- geometry */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvAt = (name, u, v) => {
  const [x, y, w, h] = RG[name];
  const px = x + 0.5 + clamp(u) * (w - 1), py = y + 0.5 + clamp(v) * (h - 1);
  return [px / TEX, 1 - py / TEX];
};

class Builder {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // corners: {p: Vector3, uv: [u,v], n?: Vector3}; out = rough outward direction
  tri(a, b, c, out) {
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (face.dot(out) < 0) { const t = b; b = c; c = t; face.negate(); }
    face.normalize();
    for (const k of [a, b, c]) {
      const n = k.n || face;
      this.p.push(k.p.x * MM, k.p.y * MM, k.p.z * MM);
      this.n.push(n.x, n.y, n.z);
      this.u.push(...k.uv);
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  mesh(mat, name) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

function outline(inset) {
  const pts = [];
  const r = R - inset;
  const centres = [[HX - R, Z1 - R], [-HX + R, Z1 - R], [-HX + R, Z0 + R], [HX - R, Z0 + R]];
  centres.forEach(([cx, cz], q) => {
    for (let i = 0; i < 3; i++) {
      const a = (q + i / 2) * Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, n: V(Math.cos(a), 0, Math.sin(a)) });
    }
  });
  return pts;
}

function buildBody(mat) {
  const b = new Builder();
  const out = outline(0), inn = outline(C);
  const rings = [[inn, 0, "down"], [out, C], [out, H - C], [inn, H, "up"]];
  const faceOf = ["px", "pz", "pz", "pz", "nx", "nx", "nx", "nz", "nz", "nz", "px", "px"];
  const sOf = (f, i) => {
    const q = out[i % 12];
    const k = 2 * R * Math.sin(Math.PI / 8);
    const along = (v, mid, halfFlat) => {
      const d = v - mid;
      if (Math.abs(d) <= halfFlat + 0.01) return d;
      return Math.sign(d) * (halfFlat + k); // corner midpoint
    };
    if (f === "px") return -along(q.z, ZC, (Z1 - Z0) / 2 - R);
    if (f === "nx") return along(q.z, ZC, (Z1 - Z0) / 2 - R);
    if (f === "pz") return along(q.x, 0, HX - R);
    return -along(q.x, 0, HX - R);
  };
  for (let i = 0; i < 12; i++) {
    const j = (i + 1) % 12, f = faceOf[i];
    const half = f[1] === "x" ? HALF_SIDE : HALF_END;
    const mid = V(out[i].x + out[j].x, 0, out[i].z + out[j].z - 2 * ZC).normalize();
    const vert = (k, ring) => {
      const [set, y, cap] = rings[ring];
      const n = cap === "up" ? V(0, 1, 0) : cap === "down" ? V(0, -1, 0) : set[k].n;
      return { p: V(set[k].x, y, set[k].z), n, uv: uvAt(f, (sOf(f, k) + half) / (2 * half), 1 - tOfY(y) / TLEN) };
    };
    for (let r = 0; r < 3; r++) {
      const hint = mid.clone().setY(r === 0 ? -0.7 : r === 2 ? 0.7 : 0);
      b.quad(vert(i, r), vert(j, r), vert(j, r + 1), vert(i, r + 1), hint);
    }
  }
  // back
  const flat = (p, y, name, n) => ({ p: V(p.x, y, p.z), n, uv: uvAt(name, (p.x + HX) / (2 * HX), (p.z - Z0) / (Z1 - Z0)) });
  const down = V(0, -1, 0), up = V(0, 1, 0);
  for (let i = 1; i < 11; i++) b.tri(flat(inn[0], 0, "back", down), flat(inn[i], 0, "back", down), flat(inn[i + 1], 0, "back", down), down);
  // front, with the cassette opening
  const contour = inn.map((p) => new THREE.Vector2(p.x, p.z));
  const hole = [[WELL.x0, WELL.z0], [WELL.x1, WELL.z0], [WELL.x1, WELL.z1], [WELL.x0, WELL.z1]].map(([x, z]) => new THREE.Vector2(x, z));
  const all = contour.concat(hole).map((v) => ({ x: v.x, z: v.y }));
  for (const t of THREE.ShapeUtils.triangulateShape(contour, [hole]))
    b.tri(flat(all[t[0]], H, "front", up), flat(all[t[1]], H, "front", up), flat(all[t[2]], H, "front", up), up);
  // well walls and floor
  const fy = H - WELL.depth;
  const hc = [[WELL.x0, WELL.z0], [WELL.x1, WELL.z0], [WELL.x1, WELL.z1], [WELL.x0, WELL.z1]];
  const inwards = [V(0, 0, 1), V(-1, 0, 0), V(0, 0, -1), V(1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const a = hc[i], c = hc[(i + 1) % 4];
    const w = (p, y, u) => ({ p: V(p[0], y, p[1]), uv: uvAt("wall", u, (H - y) / WELL.depth) });
    b.quad(w(a, H, 0), w(c, H, 1), w(c, fy, 1), w(a, fy, 0), inwards[i]);
  }
  const fl = hc.map(([x, z]) => ({ p: V(x, fy, z), uv: uvAt("well", (x - WELL.x0) / (WELL.x1 - WELL.x0), (z - WELL.z0) / (WELL.z1 - WELL.z0)) }));
  b.quad(fl[0], fl[1], fl[2], fl[3], up);
  return b.mesh(mat, "body");
}

// the two drive spindles standing in the well
function buildSpindles(mat) {
  const b = new Builder();
  const y0 = H - WELL.depth, y1 = y0 + 7, r = 4.6, N = 6;
  for (const [cz, turn] of [[-12, 0.2], [30, 0.75]]) {
    const ring = (i, y, top) => {
      const a = (i / N) * Math.PI * 2 + turn;
      const x = -7 + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      return top
        ? { p: V(x, y, z), n: V(0, 1, 0), uv: uvAt("hub", 0.5 + Math.cos(a) * 0.48, 0.5 + Math.sin(a) * 0.48) }
        : { p: V(x, y, z), n: V(Math.cos(a), 0, Math.sin(a)), uv: uvAt("hub", i / N, y === y1 ? 0.05 : 0.2) };
    };
    for (let i = 0; i < N; i++) {
      const a = ((i + 0.5) / N) * Math.PI * 2 + turn;
      b.quad(ring(i, y0), ring(i + 1, y0), ring(i + 1, y1), ring(i, y1), V(Math.cos(a), 0, Math.sin(a)));
    }
    for (let i = 1; i < N - 1; i++) b.tri(ring(0, y1, true), ring(i, y1, true), ring(i + 1, y1, true), V(0, 1, 0));
  }
  return b.mesh(mat, "spindles");
}

// the cassette door, built about its one surviving hinge pin
function buildDoor(mat) {
  const b = new Builder();
  const { w, l, t, c } = DOOR;
  const rect = (i, y) => [[i, y, i], [w - i, y, i], [w - i, y, l - i], [i, y, l - i]].map(([x, yy, z]) => V(x, yy, z));
  const low = rect(0, 0), mid = rect(0, t - c), top = rect(c, t);
  const T = (p, n) => ({ p, n, uv: uvAt("door", p.x / w, p.z / l) });
  const up = V(0, 1, 0);
  b.quad(T(top[0], up), T(top[1], up), T(top[2], up), T(top[3], up), up);
  const side = [V(0, 0, -1), V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const hint = side[i].clone().add(up);
    b.quad(T(mid[i]), T(mid[j]), T(top[j]), T(top[i]), hint);
    const E = (p, u, v) => ({ p, uv: uvAt("edge", u, v) });
    b.quad(E(low[i], 0, 1), E(low[j], 1, 1), E(mid[j], 1, 0), E(mid[i], 0, 0), side[i]);
  }
  const U = (p) => ({ p, uv: uvAt("under", p.x / w, p.z / l) });
  b.quad(U(low[0]), U(low[1]), U(low[2]), U(low[3]), V(0, -1, 0));
  const m = b.mesh(mat, "door");
  m.position.set(DOOR.x0 * MM, (H + 0.2) * MM, DOOR.z0 * MM);
  // sprung open, and twisted off its lower hinge
  const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(7.5));
  q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), THREE.MathUtils.degToRad(-5)));
  q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), THREE.MathUtils.degToRad(20)));
  m.quaternion.copy(q);
  return m;
}

function buildKey(mat, i, name) {
  const b = new Builder();
  const { y0, y1, out, c } = KEY;
  const kl = y1 - y0 - c, kc = c * Math.SQRT2, kt = out - c, len = kl + kc + kt;
  const zb = Z0, zf = Z0 - out;
  // profile from the underside at the case, round to the top at the case
  const prof = [[y0, zb], [y0, zf], [y1 - c, zf], [y1, zf + c], [y1, zb]];
  const vv = [0, 0, kl / len, (kl + kc) / len, 1];
  const x0 = KEYX[i] - KEYW / 2, x1 = KEYX[i] + KEYW / 2;
  const P = (x, k, v) => ({ p: V(x, prof[k][0], prof[k][1]), uv: uvAt("key" + i, (x - x0) / KEYW, v === undefined ? vv[k] : v) });
  b.quad(P(x0, 0, 0.3), P(x1, 0, 0.3), P(x1, 1, 0.02), P(x0, 1, 0.02), V(0, -1, 0));
  b.quad(P(x0, 1), P(x1, 1), P(x1, 2), P(x0, 2), V(0, 0, -1));
  b.quad(P(x0, 2), P(x1, 2), P(x1, 3), P(x0, 3), V(0, 1, -1));
  b.quad(P(x0, 3), P(x1, 3), P(x1, 4), P(x0, 4), V(0, 1, 0));
  for (const [x, dir] of [[x0, -1], [x1, 1]]) {
    const S = (k) => ({ p: V(x, prof[k][0], prof[k][1]), uv: uvAt("key" + i, 0.12 + 0.76 * (prof[k][1] - zf) / out, 0.05 + 0.4 * (prof[k][0] - y0) / (y1 - y0)) });
    for (let k = 1; k < 4; k++) b.tri(S(0), S(k), S(k + 1), V(dir, 0, 0));
  }
  return b.mesh(mat, name);
}

// bare steel tongue where a key has gone
function buildStem(mat) {
  const b = new Builder();
  const x = KEYX[MISSING];
  const pt = (dx, y, z) => ({ p: V(x + dx, y, z), uv: uvAt("metal", (dx + 3) / 6, (Z0 - z) / 6) });
  const za = Z0, zz = Z0 - 5.5;
  const f = [pt(-2.2, 18.5, zz), pt(2.2, 18.5, zz), pt(2.2, 21.5, zz), pt(-2.2, 21.5, zz)];
  const k = [pt(-2.2, 18.5, za), pt(2.2, 18.5, za), pt(2.2, 21.5, za), pt(-2.2, 21.5, za)];
  const dirs = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
  b.quad(f[0], f[1], f[2], f[3], V(0, 0, -1));
  for (let i = 0; i < 4; i++) b.quad(k[i], k[(i + 1) % 4], f[(i + 1) % 4], f[i], dirs[i]);
  return b.mesh(mat, "key stem");
}

// only the part of the thumb wheel that stands out of the side
function buildWheel(mat) {
  const b = new Builder();
  const { z, r, proud, y0, y1 } = WHEEL;
  const cx = HX + proud - r;
  const span = Math.acos((HX - cx) / r);
  const N = 5;
  const ang = (i) => -span + (2 * span * i) / N;
  const rim = (i, y) => ({ p: V(-(cx + Math.cos(ang(i)) * r), y, z + Math.sin(ang(i)) * r), n: V(-Math.cos(ang(i)), 0, Math.sin(ang(i))), uv: uvAt("rim", i / N, (y1 - y) / (y1 - y0)) });
  const cap = (i, y, n) => {
    const x = cx + Math.cos(ang(i)) * r, zz = z + Math.sin(ang(i)) * r;
    return { p: V(-x, y, zz), n, uv: uvAt("cap", (x - cx + 14) / 28, (zz - z + 14) / 28) };
  };
  for (let i = 0; i < N; i++) b.quad(rim(i, y0), rim(i + 1, y0), rim(i + 1, y1), rim(i, y1), V(-1, 0, 0));
  for (const [y, n] of [[y1, V(0, 1, 0)], [y0, V(0, -1, 0)]])
    for (let i = 1; i < N; i++) b.tri(cap(0, y, n), cap(i, y, n), cap(i + 1, y, n), n);
  return b.mesh(mat, "volume wheel");
}

// sprung steel strip behind; the player rests on its bend
const CLIP = [[-46, 0.1], [-42, -4], [14, -1.2], [20, -2]];
function buildClip(mat) {
  const b = new Builder();
  for (let i = 0; i < CLIP.length - 1; i++) {
    const P = (x, k) => ({ p: V(x, CLIP[k][1], CLIP[k][0]), uv: uvAt("clip", x < 0 ? 0 : 1, k / 3) });
    b.quad(P(-17, i), P(17, i), P(17, i + 1), P(-17, i + 1), V(0, -1, 0));
  }
  return b.mesh(mat, "belt clip");
}

export default function make() {
  const map = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.04 });
  const sheet = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });

  const player = new THREE.Group();
  player.add(buildBody(mat), buildSpindles(mat), buildDoor(mat));
  const names = ["key stop", "key forward", "key play", "key rewind", "key record"];
  for (let i = 0; i < 5; i++) if (i !== MISSING) player.add(buildKey(mat, i, names[i]));
  player.add(buildStem(mat), buildWheel(mat), buildClip(sheet));

  // rest on the clip bend and the lower back edge
  const tilt = Math.atan2(-CLIP[1][1], (Z1 - C) - CLIP[1][0]);
  player.rotation.x = tilt;
  const turn = new THREE.Group();
  turn.rotation.y = Math.PI;
  turn.add(player);
  const group = new THREE.Group();
  group.name = "portable cassette player";
  group.add(turn);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group, true);
  // the wheel stands out on one side, so centre by half its reach
  player.position.set((WHEEL.proud / 2) * MM, -box.min.y, 0);
  return group;
}
