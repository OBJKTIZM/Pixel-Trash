import * as THREE from "three";

// Car CB radio with its hand microphone. Built in millimetres, scaled to metres at the end.

const S = 512;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- texture

// [x, y, w, h] in canvas pixels
const R = {
  front: [0, 0, 512, 170],
  top: [2, 176, 226, 254],
  right: [232, 176, 226, 80],
  left: [232, 260, 226, 80],
  back: [232, 344, 226, 80],
  bezel: [0, 434, 260, 20],
  bracket: [0, 456, 260, 24],
  micSide: [0, 484, 260, 26],
  micFace: [264, 428, 70, 82],
  bottom: [402, 428, 108, 82],
  cord: [340, 428, 58, 38],
  metal: [340, 470, 58, 40],
  knobBig: [460, 176, 50, 50],
  knobSmall: [460, 230, 50, 50],
  knurl: [460, 284, 50, 40],
  black: [460, 328, 50, 50],
  clip: [460, 382, 50, 42],
};

// front plate spans x -73..73, y 2.5..50 (mm)
const FX = (x) => (x + 73) * (512 / 146);
const FY = (y) => (50 - y) * (170 / 47.5);

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  const rand = rng(1977);
  const rr = (a, b) => a + rand() * (b - a);

  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function clip(r, fn) {
    g.save();
    g.beginPath();
    g.rect(r[0], r[1], r[2], r[3]);
    g.clip();
    fn(r);
    g.restore();
  }

  // soft round dab
  function dab(x, y, rad, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, rgba(col, a));
    gr.addColorStop(0.55, rgba(col, a * 0.7));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // plain base: colour, slow unevenness, fine grain
  function base(r, col, amp = 7) {
    clip(r, ([x, y, w, h]) => {
      g.fillStyle = rgba(col, 1);
      g.fillRect(x, y, w, h);
      const n = Math.max(6, (w * h) / 700);
      for (let i = 0; i < n; i++) {
        const up = rand() < 0.5;
        dab(x + rr(0, w), y + rr(0, h), rr(14, 46), up ? [160, 152, 138] : [0, 0, 0], up ? 0.03 : 0.04);
      }
      const img = g.getImageData(x, y, w, h);
      const d = img.data;
      const cell = 2;
      const gw = Math.ceil(w / cell) + 1;
      const noise = [];
      for (let i = 0; i < gw * (Math.ceil(h / cell) + 1); i++) noise.push(rr(-amp, amp));
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const k = (j * w + i) * 4;
          const v = noise[Math.floor(j / cell) * gw + Math.floor(i / cell)] + rr(-amp, amp) * 0.4;
          d[k] += v;
          d[k + 1] += v;
          d[k + 2] += v;
        }
      g.putImageData(img, x, y);
    });
  }

  const RUST = [
    [96, 69, 50],
    [110, 78, 54],
    [80, 58, 44],
    [116, 88, 63],
  ];
  const rustCol = () => RUST[Math.floor(rand() * RUST.length)];

  // ragged continuous rust band from (x0,y0) to (x1,y1), growing toward (nx,ny)
  function rustBand(x0, y0, x1, y1, nx, ny, depth, runs = 0) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    let d = depth;
    for (let t = 0; t <= len; t += 1.6) {
      d += rr(-1, 1) * depth * 0.22;
      d += (depth - d) * 0.08;
      d = Math.max(depth * 0.3, Math.min(depth * 1.9, d));
      const px = x0 + ((x1 - x0) * t) / len;
      const py = y0 + ((y1 - y0) * t) / len;
      // faint stain halo
      if (rand() < 0.5) dab(px + nx * d * 0.8, py + ny * d * 0.8, rr(3, 7), [100, 76, 54], 0.2);
      for (let i = 0; i < 7; i++) {
        const q = rand() * rand() * d;
        dab(px + nx * q + rr(-1.5, 1.5), py + ny * q + rr(-1.5, 1.5), rr(1.8, 3.8), rustCol(), q < d * 0.6 ? 0.55 : 0.3);
      }
      if (rand() < 0.14) {
        const q = rand() * d * 0.6;
        g.fillStyle = "rgba(48,30,22,0.45)";
        g.fillRect(px + nx * q, py + ny * q, 1.3, 1.3);
      }
    }
    for (let i = 0; i < runs; i++) {
      const t = rr(0.05, 0.95);
      let px = x0 + (x1 - x0) * t;
      let py = y0 + (y1 - y0) * t;
      const L = rr(10, 26);
      for (let k = 0; k < L; k += 1.2) dab(px + rr(-0.6, 0.6), py + ny * k + depth * 0.4 * ny, 3 * (1 - k / L) + 1, [110, 74, 48], 0.26 * (1 - k / L));
    }
  }

  // ---- black steel case
  const CASE = [47, 47, 45];
  for (const r of [R.top, R.right, R.left, R.back]) base(r, CASE, 6);

  // top: dust and rusty edges
  clip(R.top, ([x, y, w, h]) => {
    const DUST = [146, 132, 108];
    // thin even film, heavier to the back and along the sides
    const film = g.createLinearGradient(0, y, 0, y + h);
    film.addColorStop(0, rgba(DUST, 0.55));
    film.addColorStop(0.35, rgba(DUST, 0.3));
    film.addColorStop(0.75, rgba(DUST, 0.08));
    film.addColorStop(1, rgba(DUST, 0.14));
    g.fillStyle = film;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 700; i++) {
      const u = rand();
      const v = rand() * rand();
      dab(x + u * w, y + v * h, rr(6, 16), DUST, 0.045);
    }
    for (let i = 0; i < 420; i++) {
      const left = rand() < 0.5;
      const q = rand() * rand() * w * 0.34;
      dab(left ? x + q : x + w - q, y + rand() * h, rr(5, 14), DUST, 0.085);
    }
    for (let i = 0; i < 700; i++) dab(x + rand() * w, y + rand() * rand() * h * 0.55, rr(1.2, 3), [164, 150, 124], 0.12);
    // the strip the bracket covered before it was bent up: cleaner
    const bx0 = x + (12 + 75) * 1.5;
    const bz0 = y + (-47 + 88) * 1.5;
    for (let i = 0; i < 260; i++) {
      const u = rand();
      const px = bx0 + u * (x + w - 9 - bx0);
      dab(px, bz0 + rr(6, 45), rr(5, 9), [40, 40, 38], 0.17 * Math.min(1, u * 2.5));
    }
    rustBand(x, y, x, y + h, 1, 0, 8);
    rustBand(x + w, y, x + w, y + h, -1, 0, 8);
    rustBand(x, y, x + w, y, 0, 1, 8);
  });

  // sides and back: rust on the lower edge and the corners, a thin line on top chamfer
  for (const r of [R.right, R.left, R.back]) {
    clip(r, ([x, y, w, h]) => {
      for (let i = 0; i < 90; i++) dab(x + rand() * w, y + rand() * rand() * 14, rr(4, 10), [140, 128, 106], 0.09);
      rustBand(x, y + h, x + w, y + h, 0, -1, 11);
      rustBand(x, y, x + w, y, 0, 1, 4, 3);
      rustBand(x, y, x, y + h, 1, 0, 5);
      rustBand(x + w, y, x + w, y + h, -1, 0, 5);
    });
  }

  // side screws and vents
  function screw(px, py, rad) {
    dab(px, py, rad * 2.6, [112, 76, 50], 0.45);
    g.fillStyle = "#1c1b19";
    g.beginPath();
    g.arc(px, py, rad + 1, 0, 7);
    g.fill();
    g.fillStyle = "#77706a";
    g.beginPath();
    g.arc(px, py, rad, 0, 7);
    g.fill();
    g.strokeStyle = "#2a2622";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(px - rad * 0.7, py - rad * 0.3);
    g.lineTo(px + rad * 0.7, py + rad * 0.3);
    g.stroke();
  }
  function slot(px, py, w, h) {
    g.fillStyle = "rgba(150,146,136,0.45)";
    g.fillRect(px, py - 1, w, h + 2);
    g.fillStyle = "#121211";
    g.fillRect(px, py, w, h);
  }
  {
    const [x, y] = R.right;
    // the empty bracket screw hole, with a washer mark
    const hx = x + (80 + 30) * 1.34, hy = y + (52 - 26) * 1.5;
    dab(hx, hy, 17, [118, 104, 86], 0.42);
    g.fillStyle = "#8a8278";
    g.beginPath(); g.arc(hx, hy, 6, 0, 7); g.fill();
    g.fillStyle = "#0e0d0c";
    g.beginPath(); g.arc(hx, hy, 3.6, 0, 7); g.fill();
    screw(x + 20, y + 24, 3.5);
    screw(x + 206, y + 24, 3.5);
    for (let i = 0; i < 6; i++) slot(x + 178 + 0, y + 36 + i * 5.5, 26, 2);
  }
  {
    const [x, y] = R.left;
    screw(x + 22, y + 24, 3.5);
    screw(x + 208, y + 56, 3.5);
    for (let i = 0; i < 6; i++) slot(x + 24, y + 36 + i * 5.5, 30, 2);
  }
  {
    const [x, y] = R.back;
    const bx = (v) => x + (75 - v) * 1.5;
    const by = (v) => y + (52 - v) * 1.5;
    g.font = "bold 9px Arial";
    g.textAlign = "center";
    g.fillStyle = "rgba(188,184,170,0.8)";
    g.fillText("ANT", bx(40), by(40));
    g.fillText("EXT SP", bx(0), by(36));
    g.fillText("PA SP", bx(-24), by(36));
    g.fillText("DC 13.8V", bx(-52), by(36));
    for (const v of [0, -24]) {
      g.fillStyle = "#8b857a";
      g.beginPath(); g.arc(bx(v), by(24), 6, 0, 7); g.fill();
      g.fillStyle = "#0e0d0c";
      g.beginPath(); g.arc(bx(v), by(24), 3.2, 0, 7); g.fill();
    }
    g.fillStyle = "#0e0d0c";
    g.beginPath(); g.arc(bx(-52), by(23), 5, 0, 7); g.fill();
    screw(bx(66), by(40), 3);
    screw(bx(-68), by(14), 3);
  }

  // bottom: mostly rust
  base(R.bottom, [62, 50, 42], 6);
  clip(R.bottom, ([x, y, w, h]) => {
    for (let i = 0; i < 520; i++) dab(x + rr(0, w), y + rr(0, h), rr(2, 7), rustCol(), 0.28);
    rustBand(x, y, x + w, y, 0, 1, 10);
    rustBand(x, y + h, x + w, y + h, 0, -1, 10);
  });

  // bezel strip (perimeter of the dark front)
  base(R.bezel, [36, 36, 35], 5);
  clip(R.bezel, ([x, y, w, h]) => {
    // u: bottom edge first (0..96), then round the sides and top
    rustBand(x, y + h / 2, x + 98, y + h / 2, 0, 1, 7);
    rustBand(x, y + h / 2, x + 98, y + h / 2, 0, -1, 5);
    rustBand(x + 98, y + h, x + 128, y + h, 0, -1, 6);
    rustBand(x + w - 30, y + h, x + w, y + h, 0, -1, 6);
    for (let i = 0; i < 90; i++) dab(x + rr(130, 228), y + rr(0, h), rr(3, 8), [140, 128, 106], 0.11);
  });

  // ---- brushed grey front plate
  base(R.front, [134, 132, 124], 3);
  clip(R.front, ([x, y, w, h]) => {
    for (let i = 0; i < 2600; i++) {
      const lx = rr(-20, w), ly = rr(0, h), L = rr(10, 60);
      g.fillStyle = rand() < 0.5 ? "rgba(255,252,240,0.07)" : "rgba(20,18,14,0.07)";
      g.fillRect(x + lx, y + Math.floor(ly), L, 1);
    }
    // age in the lower corners
    for (let i = 0; i < 140; i++) {
      const left = rand() < 0.5;
      dab(left ? rand() * rand() * 70 : w - rand() * rand() * 70, h - rand() * rand() * 45, rr(3, 11), [96, 76, 52], 0.14);
    }
    // dark frame round the plate
    g.lineJoin = "round";
    g.strokeStyle = "#232322";
    g.lineWidth = 14;
    g.strokeRect(x, y, w, h);
    g.strokeStyle = "rgba(230,224,208,0.35)";
    g.lineWidth = 1.5;
    g.strokeRect(x + 8, y + 8, w - 16, h - 16);
    rustBand(x + 4, y + h - 2, x + w - 4, y + h - 2, 0, -1, 5);
  });

  // grime round the knobs
  function grime(cx, cy, rad) {
    for (let i = 0; i < 190; i++) {
      const a = rr(0, Math.PI * 2);
      const q = rad * (0.95 + rand() * rand() * 0.85);
      const low = Math.sin(a) > 0 ? 1.15 : 0.85; // collects underneath
      dab(cx + Math.cos(a) * q, cy + Math.sin(a) * q * low, rr(3, 8), rand() < 0.5 ? [62, 46, 30] : [44, 36, 26], 0.14);
    }
  }
  grime(FX(43), FY(21), 15 * 3.5);
  grime(FX(-52), FY(14), 7.5 * 3.6);
  grime(FX(-28), FY(14), 7.5 * 3.6);

  const INK = "rgba(30,28,24,0.92)";
  function text(t, x, y, size, col = INK, weight = "bold", align = "center") {
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = col;
    g.fillText(t, x, y);
  }
  function glass(x, y, w, h) {
    g.fillStyle = "rgba(235,228,210,0.55)";
    g.fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle = "#171716";
    g.fillRect(x - 3, y - 4, w + 6, h + 5);
    g.fillStyle = "#2c342f";
    g.fillRect(x, y, w, h);
  }
  function haze(x, y, w, h) {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(150,140,115,0.04)");
    gr.addColorStop(0.6, "rgba(150,140,115,0.1)");
    gr.addColorStop(1, "rgba(150,138,110,0.42)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
  }

  // meter
  {
    const x = FX(-62), y = FY(45), w = FX(-19) - x, h = FY(27) - y;
    glass(x, y, w, h);
    const cx = x + w / 2, cy = y + h + 34;
    g.strokeStyle = "#b9b6a2";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(cx, cy, 68, -Math.PI / 2 - 0.82, -Math.PI / 2 + 0.82);
    g.stroke();
    const labs = ["1", "3", "5", "7", "9", "+30"];
    for (let i = 0; i < 11; i++) {
      const a = -Math.PI / 2 - 0.82 + i * 0.164;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 68, cy + Math.sin(a) * 68);
      g.lineTo(cx + Math.cos(a) * (i % 2 ? 72 : 76), cy + Math.sin(a) * (i % 2 ? 72 : 76));
      g.stroke();
      if (i % 2 === 0) text(labs[i / 2], cx + Math.cos(a) * 84, cy + Math.sin(a) * 84, 11, "#b9b6a2");
    }
    text("S / RF", cx, y + h - 11, 11, "#9c9a88");
    g.strokeStyle = "#a9573f";
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(cx - 8, y + h);
    g.lineTo(cx - 48, y + 20);
    g.stroke();
    haze(x, y, w, h);
  }

  // channel window over the big knob
  {
    const x = FX(31), y = FY(46.5), w = FX(55) - x, h = FY(39) - y;
    glass(x, y, w, h);
    text("19", x + w / 2, y + h / 2 + 1, 24, "#c9c5ac");
    text("18", x + 15, y + h / 2 + 1, 16, "rgba(190,186,164,0.45)");
    text("20", x + w - 15, y + h / 2 + 1, 16, "rgba(190,186,164,0.45)");
    g.fillStyle = "#a9573f";
    g.fillRect(x + w / 2 - 1.5, y, 3, 5);
    haze(x, y, w, h);
  }

  // middle: maker, socket, lamp, switch
  text("HALVARD", FX(3), FY(42.5), 24);
  g.fillStyle = INK;
  g.fillRect(FX(-12), FY(38.3), FX(18) - FX(-12), 2);
  text("40 CHANNEL MOBILE", FX(3), FY(35.3), 11);
  // tx lamp
  text("TX", FX(-9), FY(27.5), 11);
  g.fillStyle = "#1c1b19";
  g.beginPath(); g.arc(FX(-9), FY(22), 8, 0, 7); g.fill();
  g.fillStyle = "#6e342a";
  g.beginPath(); g.arc(FX(-9), FY(22), 5.5, 0, 7); g.fill();
  // mic socket
  {
    const cx = FX(5), cy = FY(17);
    g.fillStyle = "rgba(240,234,218,0.5)";
    g.beginPath(); g.arc(cx, cy + 1.5, 21, 0, 7); g.fill();
    g.fillStyle = "#4a4944";
    g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = "#151514";
    g.beginPath(); g.arc(cx, cy, 14, 0, 7); g.fill();
    g.fillStyle = "#8f897a";
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      g.beginPath(); g.arc(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7, 2.4, 0, 7); g.fill();
    }
    text("MIC", cx, FY(8), 11);
  }
  // PA / CB slide switch
  {
    const cx = FX(18.5), cy = FY(15);
    text("CB", cx, cy - 22, 10);
    text("PA", cx, cy + 22, 10);
    g.fillStyle = "#1a1a19";
    g.fillRect(cx - 6, cy - 14, 12, 28);
    g.fillStyle = "#77746a";
    g.fillRect(cx - 5, cy - 13, 10, 12);
  }
  text("VOL", FX(-52), FY(4.8), 11);
  text("SQUELCH", FX(-28), FY(4.8), 11);
  text("CH", FX(63.5), FY(21), 13);
  // tick arcs round the small knobs
  g.strokeStyle = INK;
  g.lineWidth = 1.6;
  for (const kx of [-52, -28]) {
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 - 2.0 + i * (4.0 / 6);
      const cx = FX(kx), cy = FY(14);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
      g.lineTo(cx + Math.cos(a) * 35, cy + Math.sin(a) * 35);
      g.stroke();
    }
  }
  screw(FX(-68), FY(44), 4);
  screw(FX(68), FY(44), 4);
  screw(FX(-68), FY(9), 4);
  screw(FX(68), FY(9), 4);
  // a little dust settled along the plate's top
  clip(R.front, ([x, y, w]) => {
    for (let i = 0; i < 150; i++) dab(x + rr(0, w), y + rr(0, 10), rr(2, 6), [150, 138, 112], 0.14);
  });

  // ---- knobs
  function knobFace(r, col) {
    base(r, [40, 40, 38], 4);
    const [x, y, w] = r;
    const cx = x + w / 2, cy = y + w / 2;
    g.fillStyle = rgba(col, 1);
    g.beginPath(); g.arc(cx, cy, w * 0.37, 0, 7); g.fill();
    for (let q = w * 0.34; q > 2; q -= 2.2) {
      g.strokeStyle = "rgba(40,36,28,0.14)";
      g.lineWidth = 0.9;
      g.beginPath(); g.arc(cx, cy, q, 0, 7); g.stroke();
    }
    for (let i = 0; i < 46; i++) {
      const a = rr(0, 7), q = w * rr(0.29, 0.42);
      dab(cx + Math.cos(a) * q, cy + Math.abs(Math.sin(a)) * q, rr(2, 5), [70, 54, 36], 0.22);
    }
    g.strokeStyle = "#1a1916";
    g.lineWidth = 3.4;
    g.lineCap = "round";
    g.beginPath(); g.moveTo(cx, cy - w * 0.1); g.lineTo(cx, cy - w * 0.43); g.stroke();
  }
  knobFace(R.knobBig, [156, 153, 142]);
  knobFace(R.knobSmall, [132, 129, 119]);

  base(R.knurl, [38, 38, 36], 4);
  clip(R.knurl, ([x, y, w, h]) => {
    for (let i = 0; i < w; i += 5) {
      g.fillStyle = "rgba(150,145,132,0.34)";
      g.fillRect(x + i, y, 1.6, h);
      g.fillStyle = "rgba(0,0,0,0.5)";
      g.fillRect(x + i + 1.6, y, 1.6, h);
    }
    for (let i = 0; i < 50; i++) dab(x + rr(0, w), y + rr(h * 0.5, h), rr(2, 6), [98, 76, 52], 0.2);
  });

  base(R.black, [36, 36, 35], 4);
  base(R.clip, [58, 57, 53], 5);
  clip(R.clip, ([x, y, w, h]) => {
    rustBand(x, y + h, x + w, y + h, 0, -1, 7);
    screw(x + w / 2, y + h / 2, 5);
  });

  // bare metal: shaft, sockets, talk bar
  base(R.metal, [136, 132, 123], 5);
  clip(R.metal, ([x, y, w, h]) => {
    for (let i = 0; i < w; i += 3) {
      g.fillStyle = i % 2 ? "rgba(255,250,235,0.08)" : "rgba(40,36,30,0.08)";
      g.fillRect(x, y + (i % h), w, 1);
    }
    for (let i = 0; i < 40; i++) dab(x + rr(0, w), y + rr(0, h), rr(2, 6), [112, 92, 68], 0.2);
  });

  // coiled cord
  base(R.cord, [32, 32, 31], 3);
  clip(R.cord, ([x, y, w, h]) => {
    for (let i = 0; i < w; i += 6) {
      g.fillStyle = "rgba(140,136,124,0.4)";
      g.fillRect(x + i, y, 2, h);
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.fillRect(x + i + 3, y, 2, h);
    }
  });

  // bracket: black paint, rusted along both long edges and hard at the bend
  base(R.bracket, [55, 54, 50], 5);
  clip(R.bracket, ([x, y, w, h]) => {
    rustBand(x, y, x + w, y, 0, 1, 3.2);
    rustBand(x, y + h, x + w, y + h, 0, -1, 3.2);
    // the fold, where the paint cracked
    for (let i = 0; i < 90; i++) dab(x + 160 + rr(-10, 10) * rand(), y + rr(0, h), rr(2, 4.5), rustCol(), 0.4);
    g.fillStyle = "rgba(190,184,168,0.28)";
    g.fillRect(x + 159, y + 3, 2, h - 6);
    for (let i = 0; i < 70; i++) dab(x + rr(40, 130), y + rr(0, h), rr(3, 8), [142, 130, 108], 0.14);
    screw(x + 62, y + h / 2, 3.6);
    slot(x + 112, y + h / 2 - 2.5, 20, 5);
    screw(x + 244, y + h / 2, 3.4);
    g.fillStyle = "#141312";
    g.beginPath(); g.arc(x + 244, y + h / 2, 3, 0, 7); g.fill();
  });

  // ---- microphone
  base(R.micSide, [44, 43, 41], 4);
  clip(R.micSide, ([x, y, w, h]) => {
    g.fillStyle = "rgba(0,0,0,0.5)";
    g.fillRect(x, y + h * 0.56, w, 1.6);
    g.fillStyle = "rgba(170,165,150,0.35)";
    g.fillRect(x, y + h * 0.56 + 1.6, w, 1.2);
    for (let i = 0; i < 90; i++) dab(x + rr(0, w), y + rr(h * 0.5, h), rr(2, 6), [100, 84, 62], 0.14);
  });
  base(R.micFace, [46, 45, 43], 4);
  clip(R.micFace, ([x, y, w, h]) => {
    const cx = x + w / 2, cy = y + h * 0.38;
    g.fillStyle = "#171716";
    g.beginPath(); g.arc(cx, cy, 27, 0, 7); g.fill();
    g.fillStyle = "#8d897c";
    g.beginPath(); g.arc(cx, cy, 25, 0, 7); g.fill();
    for (let j = -3; j <= 3; j++) {
      const half = Math.sqrt(21 * 21 - (j * 6) ** 2);
      g.fillStyle = "#1a1a18";
      g.fillRect(cx - half, cy + j * 6 - 1.6, half * 2, 3);
      g.fillStyle = "rgba(235,230,212,0.5)";
      g.fillRect(cx - half, cy + j * 6 + 1.4, half * 2, 1);
    }
    for (let i = 0; i < 40; i++) dab(cx + rr(-22, 22), cy + rr(4, 25), rr(2, 6), [88, 68, 44], 0.2);
    text("HALVARD", cx, y + h * 0.82, 9, "rgba(190,186,170,0.9)");
    g.strokeStyle = "rgba(160,155,140,0.45)";
    g.lineWidth = 1.2;
    g.strokeRect(x + 7, y + h * 0.75, w - 14, h * 0.15);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry

function builder() {
  const pos = [], nor = [], uv = [];
  const V = (a) => new THREE.Vector3(...a);
  // corners in order round a convex face; uvs in canvas pixels; `out` is a direction the face must look
  function face(pts, uvs, out, normals) {
    const o = V(out);
    const n = V([0, 0, 0]);
    for (let i = 1; i < pts.length - 1; i++)
      n.add(V(pts[i]).sub(V(pts[0])).cross(V(pts[i + 1]).sub(V(pts[0]))));
    let order = pts.map((_, i) => i);
    if (n.dot(o) < 0) {
      order.reverse();
      n.negate();
    }
    n.normalize();
    for (let i = 1; i < order.length - 1; i++)
      for (const k of [order[0], order[i], order[i + 1]]) {
        pos.push(...pts[k]);
        nor.push(...(normals ? normals[k] : [n.x, n.y, n.z]));
        uv.push(uvs[k][0] / S, 1 - uvs[k][1] / S);
      }
  }
  // whole region, mapped by the two axes given
  function flat(pts, region, out, ax, ay) {
    const us = pts.map((p) => p[ax]), vs = pts.map((p) => p[ay]);
    const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const [x, y, w, h] = region;
    face(
      pts,
      pts.map((p) => [x + 1 + ((p[ax] - u0) / (u1 - u0 || 1)) * (w - 2), y + 1 + (1 - (p[ay] - v0) / (v1 - v0 || 1)) * (h - 2)]),
      out
    );
  }
  function geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { face, flat, geo };
}

// round part along an axis, from `c` outward along `dir`; the hidden end is left open
function drum(b, c, dir, sides, rings, capRegion, sideRegion, phase = 0) {
  const d = new THREE.Vector3(...dir).normalize();
  const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const rt = new THREE.Vector3().crossVectors(up, d).normalize();
  const tp = new THREE.Vector3().crossVectors(d, rt);
  const rad = (i) => {
    const a = (i / sides) * Math.PI * 2 + phase;
    return rt.clone().multiplyScalar(Math.sin(a)).addScaledVector(tp, Math.cos(a));
  };
  const P = (i, [r, h]) => new THREE.Vector3(...c).addScaledVector(d, h).addScaledVector(rad(i), r).toArray();
  const [sx, sy, sw, sh] = sideRegion;
  const total = rings[rings.length - 1][1] - rings[0][1];
  for (let k = 0; k < rings.length - 1; k++) {
    const A = rings[k], B = rings[k + 1];
    const slope = (A[0] - B[0]) / (B[1] - A[1] || 1e-6);
    for (let i = 0; i < sides; i++) {
      const n0 = rad(i).addScaledVector(d, slope).normalize().toArray();
      const n1 = rad(i + 1).addScaledVector(d, slope).normalize().toArray();
      const u0 = sx + (i / sides) * sw, u1 = sx + ((i + 1) / sides) * sw;
      const va = sy + sh - ((A[1] - rings[0][1]) / total) * sh;
      const vb = sy + sh - ((B[1] - rings[0][1]) / total) * sh;
      b.face(
        [P(i, A), P(i + 1, A), P(i + 1, B), P(i, B)],
        [[u0, va], [u1, va], [u1, vb], [u0, vb]],
        rad(i + 0.5).addScaledVector(d, slope).toArray(),
        [n0, n1, n1, n0]
      );
    }
  }
  const end = rings[rings.length - 1];
  const [x, y, w, h] = capRegion;
  const pts = [], uvs = [];
  for (let i = 0; i < sides; i++) {
    pts.push(P(i, end));
    const r = rad(i);
    uvs.push([x + w / 2 + r.dot(rt) * (w / 2 - 1), y + h / 2 - r.dot(tp) * (h / 2 - 1)]);
  }
  b.face(pts, uvs, d.toArray());
}

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.22 });
  const sheet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.25, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "cb_radio";
  const add = (name, b, m = mat) => {
    const mesh = new THREE.Mesh(b.geo(), m);
    mesh.name = name;
    group.add(mesh);
    return mesh;
  };

  // ---- case and dark front
  const body = builder();
  const prof = (hw, y0, y1, ch) => [[-hw, y0], [hw, y0], [hw, y1 - ch], [hw - ch, y1], [-hw + ch, y1], [-hw, y1 - ch]];
  const A = prof(75, 0, 52, 5);
  const B = prof(76.5, 0, 53.5, 5.5);
  const F = prof(73, 2.5, 50, 3.5);
  const at = (p, z) => [p[0], p[1], z];
  const Z0 = -88, Z1 = 80, Z2 = 85, Z3 = 88;

  const tp = (p) => [R.top[0] + (p[0] + 75) * 1.5, R.top[1] + (p[2] + 88) * 1.5];
  const rp = (p) => [R.right[0] + (80 - p[2]) * 1.34, R.right[1] + (52 - p[1]) * 1.5];
  const lp = (p) => [R.left[0] + (p[2] + 88) * 1.34, R.left[1] + (52 - p[1]) * 1.5];
  const outs = [[0, -1, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [-1, 1, 0], [-1, 0, 0]];
  const maps = [null, rp, tp, tp, tp, lp];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    const q = [at(A[i], Z0), at(A[j], Z0), at(A[j], Z1), at(A[i], Z1)];
    if (i === 0) body.flat(q, R.bottom, outs[0], 0, 2);
    else body.face(q, q.map(maps[i]), outs[i]);
  }
  {
    const q = A.map((p) => at(p, Z0));
    body.face(q, q.map((p) => [R.back[0] + (75 - p[0]) * 1.5, R.back[1] + (52 - p[1]) * 1.5]), [0, 0, -1]);
  }
  // bezel: strip uv runs bottom, right, top, left
  const U = [0, 98, 128, 134, 224, 230, 260];
  const [bx, by, , bh] = R.bezel;
  const strip = (i, v0, v1) => [[bx + U[i], by + v0 * bh], [bx + U[i + 1], by + v0 * bh], [bx + U[i + 1], by + v1 * bh], [bx + U[i], by + v1 * bh]];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    if (i !== 0) body.face([at(B[i], Z1), at(B[j], Z1), at(A[j], Z1), at(A[i], Z1)], strip(i, 0, 0.15), [0, 0, -1]);
    body.face([at(B[i], Z1), at(B[j], Z1), at(B[j], Z2), at(B[i], Z2)], strip(i, 0.1, 0.65), outs[i]);
    body.face([at(B[i], Z2), at(B[j], Z2), at(F[j], Z3), at(F[i], Z3)], strip(i, 0.65, 1), [outs[i][0], outs[i][1], 1]);
  }
  {
    const q = F.map((p) => at(p, Z3));
    body.face(q, q.map((p) => [FX(p[0]), FY(p[1])]), [0, 0, 1]);
  }
  add("case", body);

  // ---- knobs
  const big = builder();
  drum(big, [43, 21, Z3], [0, 0, 1], 14, [[15, 0], [14.2, 12], [11.8, 15]], R.knobBig, R.knurl);
  add("channel_knob", big);
  const vol = builder();
  drum(vol, [-52, 14, Z3], [0, 0, 1], 10, [[7.5, 0], [6.6, 13]], R.knobSmall, R.knurl);
  add("volume_knob", vol);
  const shaft = builder();
  drum(shaft, [-28, 14, Z3], [0, 0, 1], 6, [[3, 0], [3, 10.5]], R.metal, R.metal);
  add("bare_shaft", shaft);

  // ---- antenna socket on the back
  const ant = builder();
  drum(ant, [40, 26, Z0], [0, 0, -1], 6, [[7.5, 0], [7, 9]], R.metal, R.metal);
  add("antenna_socket", ant);

  // ---- mounting bracket: left arm still screwed on, right side torn off and bent up
  const br = builder();
  const path = [[-76.3, 17], [-76.3, 47.5], [-70.5, 53], [16, 53], [66, 60.5], [91, 60.5]];
  // the torn end is twisted (back edge up, front edge down) and skewed forward
  const twist = [0, 0, 0, 0, 2, 5];
  const skew = [0, 0, 0, 0, 3, 9];
  const half = [13, 18, 18, 18, 17, 12];
  const zc = -30;
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const [kx, ky, kw, kh] = R.bracket;
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], c = path[i + 1];
    const ua = kx + (len[i] / len[len.length - 1]) * kw, ub = kx + (len[i + 1] / len[len.length - 1]) * kw;
    br.face(
      [
        [a[0], a[1] + twist[i], zc + skew[i] - half[i]],
        [a[0], a[1] - twist[i], zc + skew[i] + half[i]],
        [c[0], c[1] - twist[i + 1], zc + skew[i + 1] + half[i + 1]],
        [c[0], c[1] + twist[i + 1], zc + skew[i + 1] - half[i + 1]],
      ],
      [[ua, ky + 1], [ua, ky + kh - 1], [ub, ky + kh - 1], [ub, ky + 1]],
      [-(c[1] - a[1]), c[0] - a[0], 0]
    );
  }
  add("bracket", br, sheet);
  const thumb = builder();
  drum(thumb, [-76.3, 27, zc], [-1, 0, 0], 8, [[8.5, 0], [7.5, 6]], R.clip, R.knurl);
  add("bracket_screw", thumb);

  // ---- hand microphone on its clip, left side
  const MZ = 58;
  const clipB = builder();
  {
    const x0 = -75, x1 = -80, y0 = 23, y1 = 54, z0 = MZ - 9, z1 = MZ + 9;
    clipB.flat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], R.clip, [0, 0, 1], 0, 1);
    clipB.flat([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], R.clip, [0, 0, -1], 0, 1);
    clipB.flat([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], R.clip, [0, 1, 0], 0, 2);
    clipB.flat([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], R.clip, [0, -1, 0], 0, 2);
  }
  add("mic_clip", clipB);

  const mic = builder();
  // outline as [z offset, y]
  const O = [[-12, 5], [12, 5], [19, 19], [22, 53], [14, 65], [-14, 65], [-22, 53], [-19, 19]];
  const I = [[-9.5, 8.5], [9.5, 8.5], [15.5, 20.5], [18, 51.5], [12, 61], [-12, 61], [-18, 51.5], [-15.5, 20.5]];
  const X0 = -80, X1 = -99, X2 = -104;
  const M = (p, x) => [x, p[1], MZ + p[0]];
  const [mx, my, mw, mh] = R.micSide;
  let run = 0;
  const lens = O.map((p, i) => Math.hypot(O[(i + 1) % 8][0] - p[0], O[(i + 1) % 8][1] - p[1]));
  const all = lens.reduce((a, c) => a + c, 0);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const u0 = mx + (run / all) * mw;
    run += lens[i];
    const u1 = mx + (run / all) * mw;
    const out = [0, -(O[j][0] - O[i][0]), O[j][1] - O[i][1]];
    // outward in (y,z) for a counter-clockwise outline in (z,y)
    const o = [0, -(O[j][0] - O[i][0]), O[j][1] - O[i][1]];
    mic.face([M(O[i], X0), M(O[j], X0), M(O[j], X1), M(O[i], X1)], [[u0, my + mh], [u1, my + mh], [u1, my + 8], [u0, my + 8]], o);
    mic.face([M(O[i], X1), M(O[j], X1), M(I[j], X2), M(I[i], X2)], [[u0, my + 8], [u1, my + 8], [u1, my + 1], [u0, my + 1]], [-1, out[1] / 20, out[2] / 20]);
  }
  {
    const q = I.map((p) => M(p, X2));
    const [x, y, w, h] = R.micFace;
    mic.face(q, q.map((p) => [x + w / 2 + ((p[2] - MZ) / 38) * w, y + ((63 - p[1]) / 57) * h]), [-1, 0, 0]);
    const k = O.map((p) => M(p, X0));
    mic.flat(k, R.black, [1, 0, 0], 2, 1);
  }
  add("microphone", mic);

  const bar = builder();
  {
    const x0 = -84, x1 = -97, y0 = 27, y1 = 52;
    const za = MZ + 19.3, zb = MZ + 21.5, ze = MZ + 26.5;
    bar.flat([[x0, y0, ze], [x1, y0, ze], [x1, y1, ze], [x0, y1, ze]], R.metal, [0, 0, 1], 0, 1);
    bar.flat([[x0, y1, zb], [x1, y1, zb], [x1, y1, ze], [x0, y1, ze]], R.metal, [0, 1, 0], 0, 2);
    bar.flat([[x0, y0, za], [x1, y0, za], [x1, y0, ze], [x0, y0, ze]], R.metal, [0, -1, 0], 0, 2);
    bar.flat([[x0, y0, za], [x0, y1, zb], [x0, y1, ze], [x0, y0, ze]], R.metal, [1, 0, 0], 2, 1);
    bar.flat([[x1, y0, za], [x1, y1, zb], [x1, y1, ze], [x1, y0, ze]], R.metal, [-1, 0, 0], 2, 1);
  }
  add("talk_bar", bar);

  // cut stub of the coiled cord
  const cord = builder();
  {
    const pts = [[-91, 8, MZ], [-92, 4.2, MZ + 9], [-95, 3.8, MZ + 25], [-103, 3.8, MZ + 37]].map((p) => new THREE.Vector3(...p));
    const r = 3.8, n = 3;
    const rings = pts.map((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      if (i === 0) t.set(0, -0.8, 0.6);
      const s = new THREE.Vector3(0, 1, 0).cross(t).normalize();
      const u = t.clone().cross(s).normalize();
      return Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2 - Math.PI / 2;
        const d = s.clone().multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a));
        return { p: p.clone().addScaledVector(d, r).toArray(), n: d.toArray() };
      });
    });
    const [x, y, w, h] = R.cord;
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
        const u0 = x + (i / 3) * w, u1 = x + ((i + 1) / 3) * w;
        const v0 = y + (k / n) * h, v1 = y + ((k + 1) / n) * h;
        const out = [0, 1, 2].map((q) => a.n[q] + b.n[q]);
        cord.face([a.p, b.p, c.p, d.p], [[u0, v0], [u0, v1], [u1, v1], [u1, v0]], out, [a.n, b.n, c.n, d.n]);
      }
    const e = rings[rings.length - 1];
    const endDir = pts[3].clone().sub(pts[2]).toArray();
    cord.face(e.map((v) => v.p), [[x, y], [x + 5, y], [x + 5, y + 5], [x, y + 5]], endDir);
  }
  add("cord_stub", cord);

  // centre it, sit it on the ground, to metres
  const box = new THREE.Box3();
  for (const m of group.children) {
    m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox);
  }
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
  for (const m of group.children) {
    m.geometry.translate(-cx, -box.min.y, -cz);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  return group;
}
