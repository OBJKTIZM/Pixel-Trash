import * as THREE from "three";

// A handheld two-way radio, long abandoned. Metres, Y up, front +Z.
// Atlas layout (512 px): a strip unwrapped round the body, then the top face,
// the aerial, and a right-hand column for knobs, talk button, split and underside.

const W = 0.030, D = 0.019, R = 0.009;      // body half width, half depth, corner
const TOP = 0.155;                          // top of the case
const S = 2.45;                             // strip pixels per mm
const sx = (mm) => mm * S;                  // strip: mm round the body
const sy = (mm) => (158 - mm) * S;          // strip: mm of height
const TOPR = { x: 0, y: 392, s: 2.8 };      // top face, 60 x 38 mm
const AER = { x: 174, y: 392, w: 268, h: 104 };
const KSIDE = { x: 448, y: 0, w: 62, h: 130 };
const KTOP = { x: 448, y: 134, w: 62, h: 62 };
const BTN = { x: 448, y: 200, w: 40, h: 100 };
const SPLIT = { x: 448, y: 304, w: 62, h: 62 };
const BOT = { x: 448, y: 392, w: 62, h: 100 };

// ---------------------------------------------------------------- noise
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const l = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * a;
  const m = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * a;
  return l + (m - l) * b;
}

// ---------------------------------------------------------------- paint
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  const r = rng(71);

  // dull black plastic: fine grain, slow unevenness, a warm yellowed drift
  const img = g.createImageData(512, 512);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const slow = (noise(x / 61, y / 53) - 0.5) * 9 + (noise(x / 19, y / 23) - 0.5) * 4;
      const grain = (noise(x / 1.7, y / 1.7) - 0.5) * 7 + (hash(x, y) - 0.5) * 4;
      const warm = Math.max(0, noise(x / 90 + 7, y / 70) - 0.4) * 9;
      const k = (y * 512 + x) * 4;
      img.data[k] = 44 + slow + grain + warm;
      img.data[k + 1] = 44 + slow + grain + warm * 0.7;
      img.data[k + 2] = 45 + slow + grain;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  const dab = (x, y, rad, rgb, a) => {
    const q = g.createRadialGradient(x, y, 0, x, y, rad);
    q.addColorStop(0, `rgba(${rgb},${a})`);
    q.addColorStop(0.55, `rgba(${rgb},${a * 0.75})`);
    q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // a ragged soft patch: many small dabs, broken up by noise
  const patch = (cx, cy, rx, ry, n, rad, rgb, a, cut = 0.38) => {
    for (let i = 0; i < n; i++) {
      const t = r() * Math.PI * 2, q = Math.pow(r(), 0.65);
      const x = cx + Math.cos(t) * q * rx, y = cy + Math.sin(t) * q * ry;
      if (noise(x / 7 + 3, y / 7) < cut) continue;
      dab(x, y, rad * (0.5 + r()), rgb, a);
    }
  };
  // a soft-edged wash worked out per pixel, so clips and layers still apply
  const wash = (x0, y0, w, h, fn) => {
    const c = document.createElement("canvas");
    c.width = Math.ceil(w); c.height = Math.ceil(h);
    const q = c.getContext("2d"), d = q.createImageData(c.width, c.height);
    for (let j = 0; j < c.height; j++) {
      for (let i = 0; i < c.width; i++) {
        const [cr, cg, cb, a] = fn(x0 + i, y0 + j);
        d.data.set([cr, cg, cb, Math.max(0, Math.min(1, a)) * 255], (j * c.width + i) * 4);
      }
    }
    q.putImageData(d, 0, 0);
    g.drawImage(c, x0, y0);
  };
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // dried mud: one ragged crust, thin and dusty at the edge, caked in the middle
  const mud = (cx, cy, rx, ry, op = 1) => {
    wash(Math.floor(cx - rx * 1.5), Math.floor(cy - ry * 1.5), rx * 3, ry * 3, (x, y) => {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
        + (noise(x / 9 + 5, y / 9) - 0.5) * 1.1 + (noise(x / 3.2, y / 3.2) - 0.5) * 0.55;
      const t = noise(x / 6 + 11, y / 6) - 0.5, f = (noise(x / 1.8, y / 1.8) - 0.5) * 34;
      const cake = smooth(0.95, 0.35, d);
      return [92 + cake * 20 + t * 30 + f, 79 + cake * 16 + t * 26 + f, 61 + cake * 11 + t * 20 + f,
        op * (smooth(1.3, 0.55, d) * 0.93)];
    });
  };
  const line = (x0, y0, x1, y1, col, w) => {
    g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  // a seam: soft light edge above, dark below
  const seam = (x0, y0, x1, y1) => {
    line(x0, y0 - 1.5, x1, y1 - 1.5, "rgba(150,148,140,0.28)", 1.2);
    line(x0, y0, x1, y1, "rgba(8,8,8,0.85)", 1.8);
  };
  const text = (s, x, y, px, col, spacing = 0) => {
    g.font = `bold ${px}px Arial, sans-serif`;
    g.textBaseline = "middle"; g.textAlign = "center";
    g.letterSpacing = `${spacing}px`;
    g.fillStyle = col; g.fillText(s, x, y);
    g.letterSpacing = "0px";
  };
  const hole = (x, y, rad) => {
    g.fillStyle = "rgba(165,163,155,0.45)";
    g.beginPath(); g.arc(x, y - 1.2, rad, 0, 7); g.fill();
    g.fillStyle = "#070707";
    g.beginPath(); g.arc(x, y + 0.3, rad, 0, 7); g.fill();
  };

  // ---- strip: faded yellow band right round the case
  const by0 = sy(133.5), by1 = sy(121.5);
  g.fillStyle = "#938146"; g.fillRect(0, by0, sx(179.2), by1 - by0);
  g.save(); g.beginPath(); g.rect(0, by0, sx(179.2), by1 - by0); g.clip();
  for (let i = 0; i < 900; i++) {
    const x = r() * sx(179.2), y = by0 + r() * (by1 - by0);
    const c = noise(x / 26, y / 11);
    dab(x, y, 3 + r() * 6, c > 0.52 ? "172,157,101" : c > 0.4 ? "132,114,62" : "98,84,52", 0.2);
  }
  for (let i = 0; i < 900; i++) dab(r() * sx(179.2), by0 + r() * (by1 - by0), 0.8 + r(), r() < 0.5 ? "70,60,36" : "180,166,116", 0.2);
  // grime gathered along the lower edge
  for (let i = 0; i < 700; i++) {
    const x = r() * sx(179.2);
    dab(x, by1 - r() * r() * 9 * noise(x / 23, 2), 1.5 + r() * 2.5, "66,54,36", 0.28);
  }
  g.restore();
  seam(0, by0 - 1, sx(179.2), by0 - 1);
  seam(0, by1 + 1, sx(179.2), by1 + 1);
  seam(0, sy(34), sx(179.2), sy(34));            // battery pack joint
  seam(0, sy(136.5), sx(179.2), sy(136.5));
  // half-shell joint down both sides
  for (const s of [27, 120]) seam(sx(s), sy(34), sx(s), sy(3));

  // ---- front: sun-faded grey, heaviest high up, ragged and soft
  const fx = sx(68.6);
  wash(Math.floor(sx(44)), Math.floor(sy(155)), sx(49.5), sy(20) - sy(155), (x, y) => {
    const h = 158 - y / S;
    const side = smooth(27, 15, Math.abs(x - fx) / S + (noise(x / 14, y / 14) - 0.5) * 7);
    const up = smooth(28, 118, h + (noise(x / 33, y / 27) - 0.5) * 40);
    const soft = 0.75 + (noise(x / 24, y / 30) - 0.5) * 0.8 + (noise(x / 8, y / 9) - 0.5) * 0.25;
    const grain = (noise(x / 1.6, y / 1.6) - 0.5) * 30;
    const band = h > 121.5 && h < 133.5 ? 0.25 : 1;
    return [122 + grain, 120 + grain, 112 + grain, 0.66 * side * up * soft * band];
  });
  // maker and model
  text("HALVORD", fx, sy(145.5), 14, "rgba(178,176,164,0.85)", 1.5);
  text("UHF  16 CH", fx, sy(140), 8.5, "rgba(160,158,148,0.7)", 0.5);
  // microphone pinhole
  hole(fx, sy(112), 2.8);
  text("MIC", fx + 16, sy(112), 7.5, "rgba(160,158,148,0.6)");
  // speaker: shallow round dish of round holes
  const gy = sy(73), gr = sx(23.5);
  g.strokeStyle = "rgba(150,148,140,0.35)"; g.lineWidth = 1.5;
  g.beginPath(); g.arc(fx, gy - 1.6, gr, 0, 7); g.stroke();
  g.strokeStyle = "rgba(6,6,6,0.9)"; g.lineWidth = 2.2;
  g.beginPath(); g.arc(fx, gy, gr, 0, 7); g.stroke();
  const pitch = sx(5.6);
  const holes = [];
  for (let j = -5; j <= 5; j++) {
    for (let i = -5; i <= 5; i++) {
      const x = i * pitch + (j & 1 ? pitch / 2 : 0), y = j * pitch * 0.866;
      if (Math.hypot(x, y) < gr - 6) holes.push([fx + x, gy + y]);
    }
  }
  for (const [x, y] of holes) hole(x, y, 4.4);
  // mud dried into the lower grille: a crust with the holes still showing through as plugs
  mud(fx - 13, gy + gr * 0.62, 40, 22);
  mud(fx - 30, gy + gr * 0.3, 16, 25);
  mud(fx + 14, gy + gr * 0.86, 30, 11);
  for (const [x, y] of holes) {
    const low = (y - gy) / gr + (noise(x / 21, y / 21) - 0.5) * 1.6 - (x - fx) / gr * 0.35;
    if (low > 0.1) {
      dab(x, y - 0.5, 5, "44,34,24", r() * 0.55 + 0.3);
      patch(x, y + 3.5, 3.5, 1.5, 6, 1.2, "158,142,112", 0.55, 0.2);
    } else if (low > -0.35) patch(x, y + 2.5, 3.5, 2, 10, 1.8, "114,98,74", 0.7, 0.2);
  }
  // grime settled round the dish's lower rim
  for (let i = 0; i < 160; i++) {
    const t = 0.2 + r() * 2.7;
    dab(fx + Math.cos(t) * gr, gy + Math.sin(t) * gr, 1.5 + r() * 3, "104,86,62", 0.3);
  }

  // ---- left side: talk mark
  text("TALK", sx(23.8), sy(70), 9, "rgba(165,163,152,0.75)", 1);
  // ---- right side: socket cover
  const jx = sx(113.4);
  g.lineWidth = 1.6;
  g.strokeStyle = "rgba(150,148,140,0.3)";
  g.beginPath(); g.roundRect(jx - 16, sy(112) - 1.6, 32, sy(84) - sy(112), 9); g.stroke();
  g.strokeStyle = "rgba(6,6,6,0.9)";
  g.beginPath(); g.roundRect(jx - 16, sy(112), 32, sy(84) - sy(112), 9); g.stroke();
  seam(jx - 9, sy(90), jx + 9, sy(90));
  text("MIC / EAR", jx, sy(79), 7.5, "rgba(160,158,148,0.6)");

  // ---- back: where the belt clip was, label, charging contacts
  const bx = sx(158.2);
  g.fillStyle = "rgba(95,95,93,0.3)";
  g.fillRect(bx - sx(11), sy(122), sx(22), sy(92) - sy(122));
  seam(bx - sx(11), sy(92), bx + sx(11), sy(92));
  line(bx - sx(11), sy(122) + 1, bx + sx(11), sy(122) + 1, "rgba(150,148,140,0.4)", 1.6);
  for (const dx of [-6, 6]) {
    const x = bx + sx(dx), y = sy(102);
    g.fillStyle = "#77756d"; g.beginPath(); g.arc(x, y - 1, 7.6, 0, 7); g.fill();
    g.fillStyle = "#050505"; g.beginPath(); g.arc(x, y + 0.5, 6.4, 0, 7); g.fill();
    g.strokeStyle = "#4a443a"; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y + 1, 3, 0, 7); g.stroke();
  }
  // snapped hinge roots: pale, broken plastic
  for (const dx of [-7.5, 3.5]) {
    g.fillStyle = "#8b8a83";
    const x = bx + sx(dx), y = sy(119);
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + 3, y - 4); g.lineTo(x + 6, y - 1); g.lineTo(x + 9, y - 5);
    g.lineTo(x + 11, y + 1); g.lineTo(x + 10, y + 5); g.lineTo(x + 1, y + 4); g.closePath(); g.fill();
    patch(x + 5, y + 1, 6, 3, 14, 1.8, "60,58,52", 0.45, 0.3);
  }
  // worn label
  g.fillStyle = "#77756a";
  g.fillRect(bx - 36, sy(72), 72, sy(48) - sy(72));
  text("HALVORD", bx, sy(68), 11, "#2a2925", 0.5);
  text("MODEL HV-16", bx, sy(61.5), 8.5, "#2e2d28");
  text("7.4 V  1500 mAh", bx, sy(55.5), 8, "#35342e");
  for (let i = 0; i < 220; i++) dab(bx - 36 + r() * 72, sy(72) + r() * r() * 30, 2 + r() * 4, "112,100,76", 0.14);
  patch(bx + 30, sy(51), 16, 12, 90, 3, "96,80,54", 0.4);
  // contacts and their green crust
  g.fillStyle = "#101010"; g.fillRect(bx - sx(15), sy(24), sx(30), sy(8) - sy(24));
  seam(bx - sx(15), sy(24), bx + sx(15), sy(24));
  for (const dx of [-8, 8]) {
    g.fillStyle = "#8a8570";
    g.fillRect(bx + sx(dx) - 9, sy(21), 18, sy(11) - sy(21));
    line(bx + sx(dx) - 9, sy(21), bx + sx(dx) + 9, sy(21), "#b0ab98", 1.2);
  }
  const crust = (cx, cy, rx, ry) => {
    wash(Math.floor(cx - rx * 1.5), Math.floor(cy - ry * 1.5), rx * 3, ry * 3, (x, y) => {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
        + (noise(x / 6 + 2, y / 6) - 0.5) * 1.3 + (noise(x / 2.4, y / 2.4) - 0.5) * 0.8;
      const t = smooth(0.85, 0.2, d) * (noise(x / 3.5, y / 3.5 + 8) * 1.4 - 0.2);
      const f = (noise(x / 1.5, y / 1.5) - 0.5) * 40;
      return [72 + t * 62 + f, 98 + t * 62 + f, 82 + t * 56 + f, smooth(1.15, 0.6, d) * 0.92];
    });
  };
  crust(bx - sx(9), sy(13), 20, 17);
  crust(bx + sx(8), sy(18), 12, 10);
  crust(bx - sx(2), sy(7), 26, 8);
  patch(bx - sx(9), sy(3), 12, 12, 40, 2.4, "70,98,80", 0.45);

  // grime in the lowest edge and the joints
  for (let i = 0; i < 1100; i++) {
    const x = r() * sx(179.2), n = noise(x / 31, 9);
    dab(x, sy(0) - r() * r() * 26 * n, 1.5 + r() * 3.5, "92,77,56", 0.28 * n + 0.04);
    if (i % 3 === 0) dab(x, sy(34) + r() * r() * 7, 1.2 + r() * 2, "100,84,60", 0.35 * noise(x / 17, 4));
  }
  // mud that slid off the top onto the shoulders, one ragged run along the edge
  mud(sx(61), sy(155.5), 28, 7);
  mud(sx(48.5), sy(147), 8, 14);
  mud(sx(87), sy(154), 17, 10);
  mud(sx(92), sy(146), 8, 19, 0.85);
  mud(sx(108), sy(154), 24, 9, 0.9);

  // ---- top face (back edge at the top of the patch)
  const tx = (mm) => TOPR.x + (mm + 30) * TOPR.s;
  const tz = (mm) => TOPR.y + (mm + 19) * TOPR.s;
  g.save(); g.beginPath(); g.rect(TOPR.x, TOPR.y, 60 * TOPR.s, 38 * TOPR.s); g.clip();
  for (const [mx, mz, rad] of [[-17, -2, 8.4], [0.8, -2, 6.2], [16.5, -2, 8.6]]) {
    wash(Math.floor(tx(mx - 16)), Math.floor(tz(mz - 16)), 32 * TOPR.s, 32 * TOPR.s, (x, y) => {
      const d = Math.hypot(x - tx(mx), y - tz(mz)) / TOPR.s - rad
        + (noise(x / 8 + mx, y / 8) - 0.5) * 6 + (noise(x / 3, y / 3) - 0.5) * 2.5;
      const t = noise(x / 6 + 11, y / 6) - 0.5, f = (noise(x / 1.8, y / 1.8) - 0.5) * 30;
      return [100 + t * 34 + f, 86 + t * 29 + f, 66 + t * 22 + f, smooth(4.2, 0.8, d) * 0.92];
    });
  }
  mud(tx(-8), tz(-9), 22, 17);
  mud(tx(9), tz(5), 14, 11, 0.85);
  mud(tx(-24), tz(9), 14, 11, 0.85);
  text("OFF\u00b7VOL", tx(16), tz(8.8), 9.5, "rgba(184,181,168,0.85)");
  text("CH", tx(1), tz(8), 9.5, "rgba(184,181,168,0.85)");
  g.restore();

  // ---- aerial: length runs along x, 0 = base
  g.save(); g.beginPath(); g.rect(AER.x, AER.y, AER.w, AER.h); g.clip();
  for (let i = 0; i < 900; i++) {
    const x = AER.x + r() * AER.w, y = AER.y + r() * AER.h;
    dab(x, y, 3 + r() * 7, "105,103,98", 0.13 * noise(x / 33, y / 29));
  }
  for (const f of [0.12, 0.155]) seam(AER.x + AER.w * f, AER.y, AER.x + AER.w * f, AER.y + AER.h);
  seam(AER.x + AER.w * 0.93, AER.y, AER.x + AER.w * 0.93, AER.y + AER.h);
  mud(AER.x + 6, AER.y + 30, 13, 30, 0.8);
  mud(AER.x + 4, AER.y + 82, 10, 22, 0.8);
  // stretched, greyed rubber round the kink
  for (let i = 0; i < 240; i++) dab(AER.x + AER.w * 0.47 + (r() - 0.5) * 44, AER.y + r() * AER.h, 1.5 + r() * 3, "128,125,116", 0.16);
  g.restore();

  // ---- knob sides: grip ribs run up the knob (x up, y round)
  g.save(); g.beginPath(); g.rect(KSIDE.x, KSIDE.y, KSIDE.w, KSIDE.h); g.clip();
  g.fillStyle = "rgba(120,120,116,0.14)"; g.fillRect(KSIDE.x, KSIDE.y, KSIDE.w, KSIDE.h);
  for (let i = 0; i < 20; i++) {
    const y = KSIDE.y + (i + 0.5) * KSIDE.h / 20;
    line(KSIDE.x + 8, y - 1.3, KSIDE.x + KSIDE.w - 8, y - 1.3, "rgba(160,158,150,0.45)", 1.3);
    line(KSIDE.x + 8, y + 0.4, KSIDE.x + KSIDE.w - 8, y + 0.4, "rgba(6,6,6,0.85)", 2);
  }
  for (let i = 0; i < 260; i++) {
    const y = KSIDE.y + r() * KSIDE.h, n = noise(y / 15, 5);
    dab(KSIDE.x + r() * r() * 46 * n, y, 2 + r() * 4, r() < 0.35 ? "128,114,90" : "96,83,63", 0.55);
  }
  g.restore();
  // knob top
  const kx = KTOP.x + 31, ky = KTOP.y + 31;
  g.fillStyle = "rgba(112,112,108,0.25)"; g.fillRect(KTOP.x, KTOP.y, KTOP.w, KTOP.h);
  g.strokeStyle = "rgba(8,8,8,0.8)"; g.lineWidth = 2; g.beginPath(); g.arc(kx, ky, 21, 0, 7); g.stroke();
  line(kx, ky + 6, kx, ky + 27, "#b4b1a2", 4);
  patch(kx - 17, ky - 8, 16, 20, 110, 2.6, "102,88,68", 0.55);

  // ---- talk button: long grip ridges across it
  g.fillStyle = "rgba(104,104,100,0.28)"; g.fillRect(BTN.x, BTN.y, BTN.w, BTN.h);
  for (let y = BTN.y + 22; y < BTN.y + 80; y += 11) seam(BTN.x + 8, y, BTN.x + BTN.w - 8, y);
  for (let i = 0; i < 60; i++) dab(BTN.x + r() * BTN.w, BTN.y + BTN.h - r() * r() * 22, 2 + r() * 3, "100,83,59", 0.3);

  // ---- split: a torn slot in the rubber, a few turns of the dull wire coil inside
  const cx = SPLIT.x + 31, cy = SPLIT.y + 31;
  wash(SPLIT.x, SPLIT.y, SPLIT.w, SPLIT.h, (x, y) => {
    const dx = x - cx, dy = y - cy;
    const half = 19 * Math.max(0, 1 - Math.pow(Math.abs(dy) / 31, 1.5));
    const d = Math.abs(dx - Math.sin(dy / 8) * 4 + (noise(x / 6, y / 4) - 0.5) * 13) - half;
    const f = (noise(x / 1.8, y / 1.8) - 0.5) * 20;
    if (d < -2) {
      const coil = ((dy % 10) + 10) % 10 < 3.5 && Math.abs(dx) < 8 && Math.abs(dy) < 17;
      return coil ? [78 + f, 72 + f, 60 + f, 1] : [15, 14, 12, 1];
    }
    if (d < 3.5) return [112 + f, 109 + f, 101 + f, 1];     // pale torn wall
    const t = smooth(12, 3.5, d);
    return [46 + t * 22 + f * 0.5, 46 + t * 21 + f * 0.5, 46 + t * 18 + f * 0.5, 1];
  });

  // ---- underside: foot seam, two contacts, crust
  g.save(); g.beginPath(); g.rect(BOT.x, BOT.y, BOT.w, BOT.h); g.clip();
  g.strokeStyle = "rgba(6,6,6,0.8)"; g.lineWidth = 2;
  g.strokeRect(BOT.x + 9, BOT.y + 14, BOT.w - 18, BOT.h - 28);
  g.fillStyle = "#88836e";
  g.fillRect(BOT.x + 18, BOT.y + 26, 9, 16); g.fillRect(BOT.x + 36, BOT.y + 26, 9, 16);
  crust(BOT.x + 23, BOT.y + 34, 12, 15);
  mud(BOT.x + 40, BOT.y + 72, 22, 24, 0.6);
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vert = (p, n, px, py) => ({ p, n: n.clone().normalize(), u: px / 512, v: 1 - py / 512 });

function builder() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c) => {
    const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    const list = f.dot(a.n.clone().add(b.n).add(c.n)) < 0 ? [a, c, b] : [a, b, c];
    for (const q of list) { pos.push(q.p.x, q.p.y, q.p.z); nor.push(q.n.x, q.n.y, q.n.z); uv.push(q.u, q.v); }
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const mesh = (name, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    return m;
  };
  return { tri, quad, mesh };
}

// rounded rectangle, 12 points, from the back-left of the back face round to the front
function outline(inset) {
  const w = W - inset, d = D - inset, c = R - inset * 0.7;
  const out = [];
  for (const [cx, cz, a0] of [[-1, -1, 270], [-1, 1, 180], [1, 1, 90], [1, -1, 0]]) {
    for (let k = 0; k < 3; k++) {
      const a = THREE.MathUtils.degToRad(a0 - 45 * k);
      out.push({
        x: cx * (w - c) + Math.cos(a) * c,
        z: cz * (d - c) + Math.sin(a) * c,
        nx: Math.cos(a), nz: Math.sin(a),
      });
    }
  }
  return out;
}

function body(mat) {
  const b = builder();
  const full = outline(0), small = outline(0.0032);
  const s = [0];                               // mm round the body
  for (let i = 1; i <= 12; i++) {
    const p = full[i - 1], q = full[i % 12];
    s.push(s[i - 1] + Math.hypot(q.x - p.x, q.z - p.z) * 1000);
  }
  const lean = (p) => Math.max(0, (p.z - 0.010) / 0.009);   // front shoulder slope
  const ring = (set, y, slope, nf) => {
    const list = [];
    for (let i = 0; i <= 12; i++) {
      const p = set[i % 12], f = full[i % 12];
      const z = p.z - (slope ? 0.0042 * lean(f) : 0);
      list.push(vert(V(p.x, y, z), nf(f), sx(s[i]), sy(y * 1000)));
    }
    return list;
  };
  const out = (f) => V(f.nx, 0, f.nz);
  const tilted = (f) => V(f.nx, 0.26 * lean(f) * Math.max(0, f.nz), f.nz);
  const band = (lo, hi) => { for (let i = 0; i < 12; i++) b.quad(lo[i], lo[i + 1], hi[i + 1], hi[i]); };

  band(ring(small, 0, false, (f) => V(f.nx * 0.35, -1, f.nz * 0.35)), ring(full, 0.0035, false, out));
  band(ring(full, 0.0035, false, out), ring(full, 0.136, false, out));
  band(ring(full, 0.136, false, tilted), ring(full, 0.1518, true, tilted));
  band(ring(full, 0.1518, true, tilted), ring(small, TOP, true, (f) => V(f.nx * 0.25, 1, f.nz * 0.25)));

  const top = small.map((p, i) => {
    const z = p.z - 0.0042 * lean(full[i]);
    return vert(V(p.x, TOP, z), V(0, 1, 0), TOPR.x + (p.x * 1000 + 30) * TOPR.s, TOPR.y + (z * 1000 + 19) * TOPR.s);
  });
  const bot = small.map((p) =>
    vert(V(p.x, 0, p.z), V(0, -1, 0), BOT.x + BOT.w / 2 + p.z * 1500, BOT.y + BOT.h / 2 + p.x * 1600));
  for (let i = 1; i < 11; i++) { b.tri(top[0], top[i], top[i + 1]); b.tri(bot[0], bot[i], bot[i + 1]); }

  // the boss the belt clip screwed to; its face carries the back wall's paint
  const at = (x, y, z, n) => vert(V(x, y, z), n, sx(158.2 - x * 1000), sy(y * 1000));
  const zb = -D, zf = -D - 0.0028;
  const inner = [[0.0095, 0.0935], [-0.0095, 0.0935], [-0.0095, 0.1205], [0.0095, 0.1205]];
  const outer = [[0.0112, 0.0915], [-0.0112, 0.0915], [-0.0112, 0.1225], [0.0112, 0.1225]];
  const n = V(0, 0, -1);
  b.quad(...inner.map(([x, y]) => at(x, y, zf, n)));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const mx = outer[i][0] + outer[j][0], my = outer[i][1] + outer[j][1] - 0.214;
    const m = V(Math.sign(Math.round(mx * 1000)), Math.sign(Math.round(my * 1000)), -0.7);
    b.quad(at(...outer[i], zb, m), at(...outer[j], zb, m), at(...inner[j], zf, m), at(...inner[i], zf, m));
  }
  return b.mesh("body", mat);
}

function talkButton(mat) {
  const b = builder();
  const x0 = -W, x1 = -W - 0.0036;
  const base = [[-0.0078, 0.077], [0.0078, 0.077], [0.0078, 0.117], [-0.0078, 0.117]];
  const face = [[-0.0056, 0.0795], [0.0056, 0.0795], [0.0056, 0.1145], [-0.0056, 0.1145]];
  const at = (x, [z, y], n) => vert(V(x, y, z), n,
    BTN.x + BTN.w / 2 + z * 2400, BTN.y + BTN.h / 2 - (y - 0.097) * 2400);
  b.quad(...face.map((q) => at(x1, q, V(-1, 0, 0))));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const mz = base[i][0] + base[j][0], my = base[i][1] + base[j][1] - 0.194;
    const m = V(-0.8, Math.sign(Math.round(my * 1000)), Math.sign(Math.round(mz * 1000)));
    b.quad(at(x0, base[i], m), at(x0, base[j], m), at(x1, face[j], m), at(x1, face[i], m));
  }
  return b.mesh("talkButton", mat);
}

function knob(name, mat, cx, cz, r0, r1, h, sides, turn) {
  const b = builder();
  const lo = [], hi = [], cap = [];
  for (let i = 0; i <= sides; i++) {
    const a = turn + (i / sides) * Math.PI * 2;
    const c = Math.cos(a), s = -Math.sin(a);
    const py = KSIDE.y + (i / sides) * KSIDE.h;
    lo.push(vert(V(cx + c * r0, TOP, cz + s * r0), V(c, 0.08, s), KSIDE.x + 2, py));
    hi.push(vert(V(cx + c * r1, TOP + h, cz + s * r1), V(c, 0.3, s), KSIDE.x + KSIDE.w - 2, py));
    if (i < sides) cap.push(vert(V(cx + c * r1, TOP + h, cz + s * r1), V(c * 0.12, 1, s * 0.12),
      KTOP.x + 31 + c * 29, KTOP.y + 31 + s * 29));
  }
  for (let i = 0; i < sides; i++) b.quad(lo[i], lo[i + 1], hi[i + 1], hi[i]);
  for (let i = 1; i < sides - 1; i++) b.tri(cap[0], cap[i], cap[i + 1]);
  return b.mesh(name, mat);
}

function aerial(mat) {
  const b = builder();
  const N = 7, bend = THREE.MathUtils.degToRad(31);
  const dir = (t) => V(-Math.sin(t), Math.cos(t), -Math.sin(t) * 0.18).normalize();
  const up = V(0, 1, 0);
  const P = [V(-0.017, TOP, -0.002)];
  P.push(P[0].clone().addScaledVector(up, 0.015));
  P.push(P[0].clone().addScaledVector(up, 0.042));            // before the kink
  P.push(P[2].clone().addScaledVector(dir(bend * 0.3), 0.0085));  // the kink
  P.push(P[3].clone().addScaledVector(dir(bend * 0.9), 0.0085));
  P.push(P[4].clone().addScaledVector(dir(bend), 0.047));
  const axis = [up, up, up, dir(bend / 2), dir(bend), dir(bend)];
  const rad = [0.0084, 0.0080, 0.0061, 0.0064, 0.0058, 0.0053];
  const len = [0];
  for (let i = 1; i < 6; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const tipLen = 0.0029, total = len[5] + tipLen;
  const k = 1;                                                // column that splits
  const turn = THREE.MathUtils.degToRad(32) - (k / N) * Math.PI * 2;
  const rings = P.map((p, j) => {
    const q = new THREE.Quaternion().setFromUnitVectors(up, axis[j]);
    const list = [];
    for (let i = 0; i <= N; i++) {
      const a = turn + (i / N) * Math.PI * 2;
      const n = V(Math.cos(a), 0, Math.sin(a)).applyQuaternion(q);
      list.push(vert(p.clone().addScaledVector(n, rad[j]), n,
        AER.x + (len[j] / total) * AER.w, AER.y + (i / N) * AER.h));
    }
    return list;
  });

  // the split: the kink's outer column opens into two lips over a hollow
  const m = rings[3], mid = m[k];
  const lipUp = { ...mid, p: mid.p.clone().addScaledVector(axis[3], 0.0092).addScaledVector(mid.n, 0.0016) };
  const lipDn = { ...mid, p: mid.p.clone().addScaledVector(axis[3], -0.0092).addScaledVector(mid.n, 0.0016) };
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < N; i++) {
      let a = rings[j][i], c = rings[j][i + 1], d = rings[j + 1][i + 1], e = rings[j + 1][i];
      if (j === 2) { if (i === k) e = lipDn; if (i + 1 === k) d = lipDn; }
      if (j === 3) { if (i === k) a = lipUp; if (i + 1 === k) c = lipUp; }
      b.quad(a, c, d, e);
    }
  }
  const sp = (v, x, y) => ({ p: v.p, n: mid.n, u: (SPLIT.x + x) / 512, v: 1 - (SPLIT.y + y) / 512 });
  const deep = { p: P[3].clone().addScaledVector(mid.n, 0.0012) };
  const L = sp(m[k - 1], 0, 31), Rr = sp(m[k + 1], 62, 31);
  const U = sp(lipUp, 31, 0), Dn = sp(lipDn, 31, 62), C = sp(deep, 31, 31);
  b.tri(L, Dn, C); b.tri(Dn, Rr, C); b.tri(Rr, U, C); b.tri(U, L, C);

  const tip = P[5].clone().addScaledVector(axis[5], tipLen);
  for (let i = 0; i < N; i++) {
    const a = rings[5][i], c = rings[5][i + 1];
    b.tri(a, c, vert(tip, axis[5], AER.x + AER.w, (a.v + c.v) / 2 > 0 ? AER.y + ((i + 0.5) / N) * AER.h : 0));
  }
  return b.mesh("aerial", mat);
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.68, metalness: 0 });
  const g = new THREE.Group();
  g.name = "two-way radio";
  g.add(
    body(mat),
    talkButton(mat),
    knob("volumeKnob", mat, 0.0165, -0.002, 0.0086, 0.0078, 0.0155, 12, 0.2),
    knob("channelKnob", mat, 0.0008, -0.002, 0.0062, 0.0054, 0.0105, 10, 0.1),
    aerial(mat),
  );
  return g;
}
