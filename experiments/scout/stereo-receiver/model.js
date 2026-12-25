// Stereo receiver, found as junk. Units: metres. Y up, origin on the ground under the middle, front +Z.
import * as THREE from "three";

const TEX = 1024;

// Texture regions, in canvas pixels: [x, y, w, h]
const R = {
  plate: [0, 0, 1000, 325],
  top: [0, 340, 640, 492],
  back: [0, 848, 640, 176],
  woodR: [648, 340, 372, 154],
  woodL: [648, 500, 372, 154],
  edge: [648, 662, 372, 40],
  pale: [648, 708, 180, 32],
  big: [648, 748, 180, 180],
  small: [836, 748, 90, 90],
  metal: [932, 748, 88, 90],
  knurl: [836, 844, 184, 44],
  dim: [836, 894, 184, 50],
  black: [648, 950, 372, 60],
};

// Main sizes in millimetres
const W2 = 202;          // half width of the case, inside the wooden ends
const XE = 220;          // outer face of the wooden ends
const ZF = 146;          // face plate
const ZB = -170;         // back
const ZT = 141;          // where the face plate meets the cover
const Y0 = 13;           // underside
const YT = 140;          // cover top
const PS = 1000 / 404;   // face plate pixels per mm

/* ---------- painting ---------- */

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed) {
  const h = (x, y) => {
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    let fx = x - xi, fy = y - yi;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const rand = rng(7311);

  const fill = (r, colour, pad = 6) => {
    g.fillStyle = colour;
    g.fillRect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2);
  };
  const clip = (r, fn, pad = 3) => {
    g.save();
    g.beginPath();
    g.rect(r[0] - pad, r[1] - pad, r[2] + pad * 2, r[3] + pad * 2);
    g.clip();
    fn();
    g.restore();
  };
  const dab = (x, y, rad, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  };
  // Fine grain, slow unevenness, and for metal a horizontal brushing
  const grain = (r, fine, slow, brush = 0, seed = 1, pad = 4) => {
    const x0 = Math.max(0, r[0] - pad), y0 = Math.max(0, r[1] - pad);
    const w = Math.min(TEX - x0, r[2] + pad * 2), h = Math.min(TEX - y0, r[3] + pad * 2);
    const img = g.getImageData(x0, y0, w, h);
    const n1 = valueNoise(seed), n2 = valueNoise(seed + 11), n3 = valueNoise(seed + 29);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        let k = 1;
        k += (n1(i / 1.8, j / 1.8) - 0.5) * fine;
        k += (n2(i / 70, j / 55) - 0.5) * slow + (n3(i / 23, j / 19) - 0.5) * slow * 0.4;
        if (brush) k += (n3(i / 38, j / 1.3) - 0.5) * brush + (n1(i / 9, j / 0.9 + 40) - 0.5) * brush * 0.5;
        const p = (j * w + i) * 4;
        img.data[p] *= k;
        img.data[p + 1] *= k;
        img.data[p + 2] *= k;
      }
    }
    g.putImageData(img, x0, y0);
  };
  const text = (str, x, y, px, colour, align = "center", weight = 600, spacing = 1) => {
    g.font = `${weight} ${px}px "Helvetica Neue", Arial, sans-serif`;
    g.letterSpacing = `${spacing}px`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = colour;
    g.fillText(str, x, y);
    g.letterSpacing = "0px";
  };

  /* face plate: dull brushed silver */
  const fx = (x) => (x + W2) * PS;                 // mm to canvas
  const fy = (y) => (7.07 + (135 - y)) * PS;
  fill(R.plate, "#97968f", 8);
  grain(R.plate, 0.09, 0.1, 0.15, 3, 8);

  clip(R.plate, () => {
    // chamfers: a soft light on top, a shade below
    g.fillStyle = "rgba(62,56,42,0.22)";
    g.fillRect(0, 0, 1000, 7.07 * PS);
    g.fillStyle = "rgba(30,28,24,0.22)";
    g.fillRect(0, fy(18), 1000, 8 * PS);

    // grime round the knobs, many faint dabs
    const grime = (x, y, r, strength) => {
      const cx = fx(x), cy = fy(y);
      for (let i = 0; i < 360; i++) {
        const a = rand() * Math.PI * 2;
        const down = Math.max(0, -Math.sin(a));      // heavier below
        const d = (r + (Math.pow(rand(), 1.7) * (8 + down * 7) - 2)) * PS;
        dab(cx + Math.cos(a) * d, cy - Math.sin(a) * d, (1.5 + rand() * 4) * PS,
          rand() < 0.6 ? "66,56,40" : "52,50,42", strength * 1.35 * (0.4 + rand() * 0.8));
      }
    };
    grime(-112, 47, 12, 0.11);
    grime(-66, 47, 12, 0.1);
    grime(-20, 47, 12, 0.115);
    grime(150, 40, 16, 0.12);
    grime(150, 98, 30, 0.11);
    grime(-170, 47, 6, 0.06);
    grime(24, 47, 6, 0.05);

    // where the missing knob sat: a cleaner disc, washer, nut and hole
    const mx = fx(-20), my = fy(47);
    dab(mx, my, 14 * PS, "162,161,153", 0.85);
    g.fillStyle = "#77766f";
    g.beginPath(); g.arc(mx, my, 7.5 * PS, 0, 7); g.fill();
    g.fillStyle = "#8e8d85";
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3;
      g[i ? "lineTo" : "moveTo"](mx + Math.cos(a) * 6 * PS, my + Math.sin(a) * 6 * PS);
    }
    g.fill();
    g.fillStyle = "#34322c";
    g.beginPath(); g.arc(mx, my, 3.6 * PS, 0, 7); g.fill();

    // seats under knobs and levers: thin shadow ring
    for (const [x, y, r] of [[-112, 47, 12], [-66, 47, 12], [150, 40, 16], [150, 98, 30]]) {
      dab(fx(x), fy(y - 3), (r + 5) * PS, "25,23,18", 0.55);
    }
    for (const x of [-170, 24]) {
      g.fillStyle = "#56544d";
      g.fillRect(fx(x) - 4.5 * PS, fy(47) - 9 * PS, 9 * PS, 18 * PS);
      g.fillStyle = "rgba(230,228,215,0.45)";
      g.fillRect(fx(x) - 4.5 * PS, fy(47) + 9 * PS, 9 * PS, 2);
      g.fillStyle = "#23221e";
      g.fillRect(fx(x) - 2.5 * PS, fy(47) - 7 * PS, 5 * PS, 14 * PS);
    }

    // phones jack
    g.fillStyle = "#6b6a63";
    g.beginPath(); g.arc(fx(66), fy(47), 7.5 * PS, 0, 7); g.fill();
    g.fillStyle = "#1c1b18";
    g.beginPath(); g.arc(fx(66), fy(47), 4 * PS, 0, 7); g.fill();
    g.strokeStyle = "rgba(225,222,208,0.5)"; g.lineWidth = 2;
    g.beginPath(); g.arc(fx(66), fy(47), 7.5 * PS, 0.4, 2.7); g.stroke();

    // long dial window
    const dx = fx(-188), dy = fy(128), dw = 270 * PS, dh = 52 * PS;
    g.fillStyle = "#6f6e67";
    g.fillRect(dx - 6, dy - 6, dw + 12, dh + 12);
    g.fillStyle = "rgba(236,234,222,0.55)";
    g.fillRect(dx - 6, dy + dh + 3, dw + 12, 3);
    g.fillStyle = "rgba(30,28,24,0.6)";
    g.fillRect(dx - 6, dy - 6, dw + 12, 3);
    const glass = g.createLinearGradient(0, dy, 0, dy + dh);
    glass.addColorStop(0, "#151b1b");
    glass.addColorStop(1, "#27302f");
    g.fillStyle = glass;
    g.fillRect(dx, dy, dw, dh);

    const ink = "#aeb3a2", ink2 = "#b29f74";
    const sx = dx + 56, sw = dw - 84;
    text("FM", dx + 24, dy + 30, 18, ink, "center", 700);
    text("AM", dx + 24, dy + 94, 18, ink2, "center", 700);
    ["88", "92", "96", "100", "104", "108"].forEach((s, i) => text(s, sx + 10 + (sw - 20) * i / 5, dy + 24, 20, ink, "center", 500));
    [["54", 0], ["60", 0.14], ["70", 0.33], ["80", 0.48], ["100", 0.68], ["130", 0.86], ["160", 1]]
      .forEach(([s, t]) => text(s, sx + 10 + (sw - 20) * t, dy + 101, 18, ink2, "center", 500));
    g.fillStyle = "rgba(170,175,158,0.75)";
    for (let i = 0; i <= 50; i++) {
      const big = i % 5 === 0;
      g.fillRect(sx + 10 + (sw - 20) * i / 50, dy + (big ? 41 : 45), 2, big ? 15 : 9);
    }
    g.fillRect(sx + 10, dy + 62, sw - 20, 1.5);
    g.fillStyle = "rgba(170,153,112,0.7)";
    for (let i = 0; i <= 30; i++) g.fillRect(sx + 10 + (sw - 20) * i / 30, dy + 71, 2, i % 3 ? 8 : 13);
    text("MHz", dx + dw - 20, dy + 52, 13, ink, "center", 500, 0);
    text("kHz", dx + dw - 20, dy + 80, 13, ink2, "center", 500, 0);
    // needle
    g.fillStyle = "#8e4a3b";
    g.fillRect(sx + sw * 0.63, dy + 6, 3.5, dh - 12);
    // dust on the glass, thicker along the bottom
    for (let i = 0; i < 520; i++) {
      const x = dx + rand() * dw;
      const y = dy + dh - Math.pow(rand(), 2.6) * dh * 0.55;
      g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
      dab(x, y, 3 + rand() * 9, "150,148,132", 0.045);
      g.restore();
    }

    // print
    const print = "#32312c";
    text("VELMARA", fx(-188), fy(66), 27, print, "left", 700, 5);
    text("STEREO RECEIVER   R-240", fx(-112), fy(65.6), 15, print, "left", 500, 2);
    for (const [s, x, y] of [["POWER", -170, 27], ["BASS", -112, 25], ["TREBLE", -66, 25], ["BALANCE", -20, 25],
      ["LOUDNESS", 24, 27], ["PHONES", 66, 27], ["VOLUME", 116, 40], ["TUNING", 99, 98]]) {
      text(s, fx(x), fy(y), 15, print);
    }
    // worn print
    for (let i = 0; i < 90; i++) dab(fx(-190 + rand() * 390), fy(17 + rand() * 12), 3 + rand() * 6, "163,162,155", 0.2);
  }, 8);

  /* cover: black painted steel, slotted */
  const T = R.top;
  const tx = (x) => T[0] + (x + W2) / (2 * W2) * T[2];
  const tz = (z) => T[1] + (z - ZB) / (ZT - ZB) * T[3];   // back edge at the top of the region
  fill(T, "#353736");
  grain(T, 0.2, 0.22, 0, 21);
  clip(T, () => {
    // two banks of slots
    for (const [za, zb] of [[-118, -55], [-32, 31]]) {
      for (let x = -154; x <= 154; x += 14) {
        const a = tz(za), b = tz(zb), px = tx(x);
        g.lineCap = "round";
        g.lineWidth = 8;
        g.strokeStyle = "rgba(128,131,126,0.65)";
        g.beginPath(); g.moveTo(px + 2, a + 1); g.lineTo(px + 2, b + 1); g.stroke();
        g.lineWidth = 6.5;
        g.strokeStyle = "#090a0a";
        g.beginPath(); g.moveTo(px, a); g.lineTo(px, b); g.stroke();
      }
    }
    // dust: a thin grey haze, settled in the hollow and toward one end
    const haze = (cx, cz, rx, rz, n, a) => {
      for (let i = 0; i < n; i++) {
        const q = rand() * Math.PI * 2, d = Math.pow(rand(), 0.7);
        dab(tx(cx + Math.cos(q) * d * rx), tz(cz + Math.sin(q) * d * rz), 7 + rand() * 20, "152,150,140", a * (0.4 + rand()));
      }
    };
    haze(8, -18, 90, 75, 520, 0.036);
    haze(-140, -90, 70, 60, 190, 0.034);
    haze(150, 95, 55, 45, 70, 0.022);
    for (let i = 0; i < 3600; i++) {
      const q = rand() * Math.PI * 2, d = Math.pow(rand(), 0.8);
      g.fillStyle = `rgba(170,167,155,${0.1 + rand() * 0.18})`;
      g.fillRect(tx(8 + Math.cos(q) * d * 115), tz(-18 + Math.sin(q) * d * 100), 1.6, 1.6);
    }
  });

  /* rust: one ragged band along the back edge of the cover */
  const nz = valueNoise(91), nz2 = valueNoise(57);
  const rustBand = (r, depthAt) => clip(r, () => {
    const x0 = r[0], y0 = r[1];
    for (let i = 0; i < r[2] + 6; i += 2) {
      const d = depthAt(i);
      for (let k = 0; k < 9; k++) {
        const y = y0 + Math.pow(rand(), 1.25) * d;
        const t = nz2(i / 14, y / 12);
        const col = t < 0.35 ? "70,50,37" : t < 0.7 ? "97,71,52" : "115,89,66";
        dab(x0 + i + rand() * 6 - 3, y, 2.5 + rand() * 6, col, 0.34);
      }
      // freckles that break away ahead of the band
      for (let k = 0; k < 3; k++) {
        const y = y0 + d * (0.8 + Math.pow(rand(), 2) * 0.9);
        dab(x0 + i + rand() * 8 - 4, y, 1 + rand() * 2.6, "108,76,52", 0.55);
      }
    }
    for (let i = 0; i < 1100; i++) {
      const x = rand() * r[2], y = Math.pow(rand(), 1.4) * depthAt(x) * 0.85;
      g.fillStyle = rand() < 0.6 ? "rgba(55,37,27,0.55)" : "rgba(146,112,80,0.4)";
      g.fillRect(x0 + x, y0 + y, 1.8, 1.8);
    }
  });
  rustBand(T, (i) => 16 + Math.pow(nz(i / 75, 0.5), 2) * 74 + nz(i / 17, 3.5) * 18);

  /* back panel */
  const B = R.back;
  fill(B, "#2f3130");
  grain(B, 0.18, 0.2, 0, 33);
  rustBand(B, (i) => 8 + Math.pow(nz(i / 75, 0.5), 2) * 36 + nz(i / 17, 3.5) * 12);
  clip(B, () => {
    const bx = (x) => B[0] + x, by = (y) => B[1] + y;
    g.fillStyle = "#6b6a63"; g.fillRect(bx(40), by(62), 150, 56);
    ["ANT", "GND", "FM"].forEach((s, i) => {
      g.fillStyle = "#24231f"; g.beginPath(); g.arc(bx(68 + i * 46), by(84), 11, 0, 7); g.fill();
      text(s, bx(68 + i * 46), by(108), 12, "#2b2a26");
    });
    ["PHONO", "AUX", "TAPE IN", "TAPE OUT"].forEach((s, i) => {
      const x = bx(236 + i * 66);
      text(s, x, by(60), 12, "#a8a79c");
      for (const y of [84, 122]) {
        g.fillStyle = "#74736c"; g.beginPath(); g.arc(x, by(y), 13, 0, 7); g.fill();
        g.fillStyle = "#171613"; g.beginPath(); g.arc(x, by(y), 5.5, 0, 7); g.fill();
      }
    });
    text("SPEAKERS", bx(554), by(62), 12, "#a8a79c");
    for (let i = 0; i < 4; i++) {
      g.fillStyle = "#8b8a82"; g.fillRect(bx(504 + i * 27), by(78), 20, 34);
      g.fillStyle = "#171613"; g.fillRect(bx(509 + i * 27), by(92), 10, 10);
    }
    // grommet where the cord was cut away
    g.fillStyle = "#141311"; g.beginPath(); g.arc(bx(600), by(146), 13, 0, 7); g.fill();
    g.fillStyle = "#4a4944"; g.beginPath(); g.arc(bx(600), by(146), 6, 0, 7); g.fill();
  });

  /* wooden ends: dark brown, long soft grain */
  const wood = (r, seed, base = "#4c3626") => {
    fill(r, base);
    const n = valueNoise(seed), n2 = valueNoise(seed + 5), n3 = valueNoise(seed + 9);
    const x0 = r[0] - 4, y0 = r[1] - 4, w = Math.min(TEX - x0, r[2] + 8), h = r[3] + 8;
    const img = g.getImageData(x0, y0, w, h);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const bend = (n(i / 110, j / 40) - 0.5) * 16;
        let k = 1 + (n2(i / 90, (j + bend) / 5) - 0.5) * 0.5 + (n3(i / 24, (j + bend) / 1.7) - 0.5) * 0.24;
        k += (n(i / 1.8, j / 1.8 + 50) - 0.5) * 0.12 + (n3(i / 75, j / 60) - 0.5) * 0.18;
        const p = (j * w + i) * 4;
        img.data[p] *= k;
        img.data[p + 1] *= k;
        img.data[p + 2] *= k;
      }
    }
    g.putImageData(img, x0, y0);
  };
  wood(R.woodR, 101);
  wood(R.woodL, 143);
  wood(R.edge, 177, "#553d2a");
  // dust lying on the top edges
  clip(R.edge, () => {
    for (let i = 0; i < 260; i++) {
      const x = R.edge[0] + Math.pow(rand(), 1.3) * R.edge[2];
      dab(x, R.edge[1] + rand() * R.edge[3], 3 + rand() * 9, "154,150,138", 0.05);
    }
  });
  // the split runs on past the opening as a hairline that thins to nothing
  const wr = R.woodR;
  const wz = (z) => wr[0] + (z - ZB) / 320 * wr[2];
  const wy = (y) => wr[1] + (145 - y) / 132 * wr[3];
  g.lineCap = "round";
  const hair = [[56, 92.6], [34, 94], [12, 93.4], [-10, 95], [-32, 94.6], [-56, 96.5], [-78, 96]];
  for (let i = 0; i < hair.length - 1; i++) {
    const w = 2.8 * (1 - i / (hair.length - 1)) + 0.3;
    g.lineWidth = w;
    g.strokeStyle = "rgba(20,13,8,0.85)";
    g.beginPath(); g.moveTo(wz(hair[i][0]), wy(hair[i][1])); g.lineTo(wz(hair[i + 1][0]), wy(hair[i + 1][1])); g.stroke();
    g.lineWidth = w * 0.5;
    g.strokeStyle = "rgba(160,132,100,0.45)";
    g.beginPath(); g.moveTo(wz(hair[i][0]), wy(hair[i][1]) + w * 0.8); g.lineTo(wz(hair[i + 1][0]), wy(hair[i + 1][1]) + w * 0.8); g.stroke();
  }

  /* torn wood inside the split: pale, dull, long fibres */
  wood(R.pale, 211, "#8a745a");

  /* knob faces */
  const face = (r, seed, ridge) => {
    const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, rad = r[2] / 2;
    fill(r, "#9d9c95", 3);
    clip(r, () => {
      // fine turned rings and the two soft fans a spun cap shows
      for (let q = 2; q < rad; q += 2.4) {
        g.strokeStyle = rand() < 0.5 ? "rgba(225,224,215,0.13)" : "rgba(50,48,42,0.12)";
        g.lineWidth = 1.2;
        g.beginPath(); g.arc(cx, cy, q, 0, 7); g.stroke();
      }
      const fan = g.createConicGradient(-0.9, cx, cy);
      [[0, 0.22], [0.12, 0], [0.25, -0.18], [0.38, 0], [0.5, 0.16], [0.62, 0], [0.75, -0.18], [0.88, 0], [1, 0.22]]
        .forEach(([t, v]) => fan.addColorStop(t, v > 0 ? `rgba(235,233,222,${v})` : `rgba(40,38,32,${-v})`));
      g.fillStyle = fan;
      g.beginPath(); g.arc(cx, cy, rad, 0, 7); g.fill();
      for (let i = 0; i < 90; i++) {
        const a = rand() * Math.PI * 2;
        const d = rad * (0.84 + rand() * 0.16);
        dab(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rad * (0.07 + rand() * 0.12), "64,54,38", 0.12);
      }
      // rim
      g.lineWidth = rad * 0.07;
      g.strokeStyle = "rgba(228,226,214,0.4)";
      g.beginPath(); g.arc(cx, cy, rad * 0.9, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.strokeStyle = "rgba(45,42,35,0.4)";
      g.beginPath(); g.arc(cx, cy, rad * 0.9, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
      if (ridge) {
        g.fillStyle = "#2b2a25";
        g.fillRect(cx - rad * 0.06, cy - rad * 0.84, rad * 0.12, rad * 0.46);
      }
    });
    grain(r, 0.07, 0.08, 0, seed, 3);
  };
  face(R.big, 301, false);
  face(R.small, 302, true);

  /* knob sides: knurled */
  fill(R.knurl, "#8b8a83", 3);
  for (let x = R.knurl[0]; x < R.knurl[0] + R.knurl[2]; x += 5) {
    g.fillStyle = "rgba(40,38,33,0.45)"; g.fillRect(x, R.knurl[1], 2, R.knurl[3] * 0.72);
    g.fillStyle = "rgba(228,226,214,0.3)"; g.fillRect(x + 2, R.knurl[1], 1.5, R.knurl[3] * 0.72);
  }
  // the back of each knob sits in the grime
  const gk = g.createLinearGradient(0, R.knurl[1], 0, R.knurl[1] + R.knurl[3]);
  gk.addColorStop(0, "rgba(70,60,42,0)");
  gk.addColorStop(1, "rgba(60,50,34,0.7)");
  g.fillStyle = gk;
  g.fillRect(R.knurl[0] - 3, R.knurl[1] - 3, R.knurl[2] + 6, R.knurl[3] + 6);

  fill(R.metal, "#8f8e86", 3);
  grain(R.metal, 0.1, 0.2, 0, 55, 3);
  fill(R.dim, "#38352e", 3);
  grain(R.dim, 0.2, 0.3, 0, 61, 3);
  fill(R.black, "#232321");
  grain(R.black, 0.2, 0.3, 0, 71);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- geometry ---------- */

// Point in a region: s and t from 0 to 1, t downward
const at = (r, s, t) => [(r[0] + s * r[2]) / TEX, 1 - (r[1] + t * r[3]) / TEX];

class Part {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // One triangle, wound so that it faces toward "out"
  tri(pts, uvs, out, normals) {
    const [a, b, c] = pts.map((v) => new THREE.Vector3(...v));
    const fn = b.clone().sub(a).cross(c.clone().sub(a));
    const order = fn.dot(new THREE.Vector3(...out)) >= 0 ? [0, 1, 2] : [0, 2, 1];
    if (order[1] === 2) fn.negate();
    fn.normalize();
    for (const i of order) {
      this.p.push(...pts[i].map((v) => v / 1000));
      this.u.push(...uvs[i]);
      this.n.push(...(normals ? normals[i] : [fn.x, fn.y, fn.z]));
    }
  }
  quad(p, u, out, n) {
    this.tri([p[0], p[1], p[2]], [u[0], u[1], u[2]], out, n && [n[0], n[1], n[2]]);
    this.tri([p[0], p[2], p[3]], [u[0], u[2], u[3]], out, n && [n[0], n[2], n[3]]);
  }
  mesh(name, material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

// A wooden end: a side outline in (z, y), extruded along x
function woodEnd(part, side, outline, region, splitEdges = []) {
  const xo = side * XE, xi = side * W2;
  const uvFace = ([z, y]) => at(region, (z - ZB) / 320, (145 - y) / 132);
  const tris = THREE.ShapeUtils.triangulateShape(outline.map(([z, y]) => new THREE.Vector2(z, y)), []);
  for (const t of tris) {
    part.tri(t.map((i) => [xo, outline[i][1], outline[i][0]]), t.map((i) => uvFace(outline[i])), [side, 0, 0]);
    part.tri(t.map((i) => [xi, outline[i][1], outline[i][0]]), t.map((i) => uvFace(outline[i])), [-side, 0, 0]);
  }
  let area = 0;
  outline.forEach(([z, y], i) => {
    const [z2, y2] = outline[(i + 1) % outline.length];
    area += z * y2 - z2 * y;
  });
  const turn = Math.sign(area);
  outline.forEach(([z, y], i) => {
    const [z2, y2] = outline[(i + 1) % outline.length];
    const len = Math.hypot(z2 - z, y2 - y);
    const torn = splitEdges.includes(i);
    const r = torn ? R.pale : R.edge;
    const s = Math.min(1, len / 320);
    part.quad(
      [[xi, y, z], [xo, y, z], [xo, y2, z2], [xi, y2, z2]],
      [at(r, 0, 0.1), at(r, 0, 0.9), at(r, s, 0.9), at(r, s, 0.1)],
      [0, -(z2 - z) * turn, (y2 - y) * turn],
    );
  });
}

// A knob, standing out of the face plate along +z
function knob(x, y, r, depth, sides, faceRegion) {
  const part = new Part();
  const rf = r * 0.92;
  const ang = (i) => -Math.PI / 2 - Math.PI / sides + (i / sides) * Math.PI * 2;
  const pt = (i, rad, z) => [x + Math.cos(ang(i)) * rad, y + Math.sin(ang(i)) * rad, z];
  const lean = (r - rf) / depth;
  const nrm = (i) => new THREE.Vector3(Math.cos(ang(i)), Math.sin(ang(i)), lean).normalize().toArray();
  for (let i = 0; i < sides; i++) {
    const u0 = i / sides, u1 = (i + 1) / sides;
    const mid = (ang(i) + ang(i + 1)) / 2;
    part.quad(
      [pt(i, r, ZF), pt(i + 1, r, ZF), pt(i + 1, rf, ZF + depth), pt(i, rf, ZF + depth)],
      [at(R.knurl, u0, 1), at(R.knurl, u1, 1), at(R.knurl, u1, 0), at(R.knurl, u0, 0)],
      [Math.cos(mid), Math.sin(mid), 0],
      [nrm(i), nrm(i + 1), nrm(i + 1), nrm(i)],
    );
  }
  const cap = (i) => at(faceRegion, 0.5 + Math.cos(ang(i)) * 0.5, 0.5 - Math.sin(ang(i)) * 0.5);
  // zig-zag across the cap, so there are no long slivers
  const ring = [0];
  for (let k = 1; k < sides; k++) ring.push(k % 2 ? (k + 1) / 2 : sides - k / 2);
  for (let k = 0; k + 2 < sides; k++) {
    const t = [ring[k], ring[k + 1], ring[k + 2]];
    part.tri(t.map((i) => pt(i, rf, ZF + depth)), t.map(cap), [0, 0, 1]);
  }
  return part;
}

// A short three-sided pin: a lever or a bare shaft
function pin(from, to, r0, r1, region, turn = Math.PI / 2) {
  const part = new Part();
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const d = b.clone().sub(a).normalize();
  const side = new THREE.Vector3(1, 0, 0);
  const up = d.clone().cross(side).normalize();
  if (up.y < 0) up.negate();
  const ring = (c, r) => [0, 1, 2].map((i) => {
    const q = turn + (i / 3) * Math.PI * 2;
    return c.clone().addScaledVector(side, Math.cos(q) * r).addScaledVector(up, Math.sin(q) * r).toArray();
  });
  const A = ring(a, r0), B = ring(b, r1);
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const q = turn + ((i + 0.5) / 3) * Math.PI * 2;
    const out = side.clone().multiplyScalar(Math.cos(q)).addScaledVector(up, Math.sin(q)).toArray();
    part.quad([A[i], A[j], B[j], B[i]], [at(region, 0.1, 0.9), at(region, 0.9, 0.9), at(region, 0.9, 0.1), at(region, 0.1, 0.1)], out);
  }
  part.tri(B, [at(region, 0.2, 0.3), at(region, 0.8, 0.3), at(region, 0.5, 0.7)], d.toArray());
  return part;
}

export default function make() {
  const tex = paint();
  const body = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.12 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.34 });
  body.name = "wood_and_steel";
  metal.name = "brushed_metal";

  const group = new THREE.Group();
  group.name = "stereo_receiver";

  /* wooden ends; the right one is split along the grain from the front */
  const left = new Part();
  woodEnd(left, -1, [[ZB, Y0], [150, Y0], [150, 139], [144, 145], [ZB, 145]], R.woodL);
  group.add(left.mesh("wood_end_left", body));
  const right = new Part();
  woodEnd(right, 1,
    [[ZB, Y0], [150, Y0], [150, 79], [108, 83], [54, 93], [150, 97.5], [150, 139.5], [144, 145.5], [ZB, 145]],
    R.woodR, [2, 3, 4]);
  // the steel side of the case, seen through the split
  right.quad(
    [[W2, 74, 30], [W2, 74, ZF], [W2, 104, ZF], [W2, 104, 30]],
    [at(R.dim, 0, 1), at(R.dim, 1, 1), at(R.dim, 1, 0), at(R.dim, 0, 0)],
    [1, 0, 0],
  );
  group.add(right.mesh("wood_end_right", body));

  /* face plate */
  const plate = new Part();
  const prof = [[ZT, Y0, 1], [ZF, 18, (325 - 17.5) / 325], [ZF, 135, 17.5 / 325], [ZT, YT, 0]];
  prof[0][2] = 1;
  prof[1][2] = 1 - 17.5 / 325;
  for (let i = 0; i < 3; i++) {
    const [z0, y0, t0] = prof[i], [z1, y1, t1] = prof[i + 1];
    plate.quad(
      [[-W2, y0, z0], [W2, y0, z0], [W2, y1, z1], [-W2, y1, z1]],
      [at(R.plate, 0, t0), at(R.plate, 1, t0), at(R.plate, 1, t1), at(R.plate, 0, t1)],
      [0, -(z1 - z0), y1 - y0].map((v, k) => (k === 0 ? 0 : k === 1 ? -(z1 - z0) : y1 - y0)),
    );
  }
  group.add(plate.mesh("face_plate", metal));

  /* cover, dented down in the middle: a smooth hollow, a ring of ten round the deepest point */
  const cover = new Part();
  const up = [0, 1, 0];
  const lit = (p) => at(R.top, (p[0] + W2) / (2 * W2), (p[2] - ZB) / (ZT - ZB));
  const top = (...v) => cover.tri(v.map((q) => q.p), v.map((q) => lit(q.p)), up, v.map((q) => q.n));
  const vert = (x, y, z, n = up) => ({ p: [x, y, z], n });
  const [cx, cz] = [6, -22];
  const q = (i) => (i / 10) * Math.PI * 2;
  const ring = Array.from({ length: 10 }, (_, i) => {
    const c = Math.cos(q(i)), d = Math.sin(q(i));
    return vert(cx + c * 90, YT - 19, cz + d * 74, new THREE.Vector3(-c * 0.5, 1, -d * 0.6).normalize().toArray());
  });
  const deep = vert(cx - 5, YT - 35, cz + 4);
  const corners = {
    "1,1": vert(W2, YT, ZT), "-1,1": vert(-W2, YT, ZT),
    "-1,-1": vert(-W2, YT, ZB), "1,-1": vert(W2, YT, ZB),
  };
  const corner = (i) => corners[`${Math.sign(Math.cos(q(i + 0.5)))},${Math.sign(Math.sin(q(i + 0.5)))}`];
  for (let i = 0; i < 10; i++) {
    const next = ring[(i + 1) % 10];
    top(deep, ring[i], next);
    top(ring[i], corner(i), next);
    const before = corner(i + 9);
    if (before !== corner(i)) top(before, corner(i), ring[i]);
  }
  cover.quad(
    [[-W2, Y0, ZB], [W2, Y0, ZB], [W2, YT, ZB], [-W2, YT, ZB]],
    [at(R.back, 1, 1), at(R.back, 0, 1), at(R.back, 0, 0), at(R.back, 1, 0)],
    [0, 0, -1],
  );
  group.add(cover.mesh("cover", body));

  /* underside and four feet */
  const base = new Part();
  base.quad(
    [[-W2, Y0, ZB], [W2, Y0, ZB], [W2, Y0, ZT], [-W2, Y0, ZT]],
    [at(R.black, 0, 0), at(R.black, 1, 0), at(R.black, 1, 1), at(R.black, 0, 1)],
    [0, -1, 0],
  );
  for (const [x, z, dir] of [[-184, 122, 1], [184, 122, 1], [-184, -138, -1], [184, -138, -1]]) {
    const tri = [[x - 20, z + 10 * dir], [x + 20, z + 10 * dir], [x, z - 22 * dir]];
    const top = tri.map(([px, pz]) => [px, Y0, pz]);
    const bot = tri.map(([px, pz]) => [x + (px - x) * 0.82, 0, z + (pz - z) * 0.82]);
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      base.quad(
        [bot[i], bot[j], top[j], top[i]],
        [at(R.black, 0, 1), at(R.black, 0.15, 1), at(R.black, 0.15, 0), at(R.black, 0, 0)],
        [(tri[i][0] + tri[j][0]) / 2 - x, 0, (tri[i][1] + tri[j][1]) / 2 - z],
      );
    }
    base.tri(bot, [at(R.black, 0.2, 0.2), at(R.black, 0.4, 0.2), at(R.black, 0.3, 0.8)], [0, -1, 0]);
  }
  group.add(base.mesh("base", body));

  /* controls */
  group.add(knob(150, 98, 30, 24, 14, R.big).mesh("tuning_knob", metal));
  group.add(knob(150, 40, 16, 21, 10, R.small).mesh("volume_knob", metal));
  group.add(knob(-112, 47, 12, 18, 10, R.small).mesh("bass_knob", metal));
  group.add(knob(-66, 47, 12, 18, 10, R.small).mesh("treble_knob", metal));
  group.add(pin([-20, 47, ZF], [-20, 47, ZF + 12], 4, 4, R.metal).mesh("bare_shaft", metal));
  group.add(pin([-170, 47, ZF], [-170, 55, ZF + 17], 5, 3.6, R.metal).mesh("power_lever", metal));
  group.add(pin([24, 47, ZF], [24, 39, ZF + 17], 5, 3.6, R.metal).mesh("loudness_lever", metal));

  return group;
}
