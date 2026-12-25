import * as THREE from "three";

// Drink pack, baseline: 15 half-litre bottles left of a case of 24 (4 x 6) in a crushed cardboard tray, with the
// torn shrink film still standing round it. Built in millimetres, scaled to metres at the end.
// X = 260 (4 rows), Z = 390 (6 deep), Y up.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- geometry accumulator ----------
class Acc {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, vv, col = [1, 1, 1]) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, vv); this.c.push(col[0], col[1], col[2]);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    const P = this.p, N = this.n;
    const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
    const e1 = [P[b * 3] - ax, P[b * 3 + 1] - ay, P[b * 3 + 2] - az];
    const e2 = [P[c * 3] - ax, P[c * 3 + 1] - ay, P[c * 3 + 2] - az];
    const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const nx = N[a * 3] + N[b * 3] + N[c * 3], ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (cr[0] * nx + cr[1] * ny + cr[2] * nz < 0) this.i.push(a, c, b); else this.i.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p.map((x) => x * 0.001), 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  }
}

// ---------- atlas layout (1024 x 1024 canvas pixels) ----------
const ATLAS = 1024;
const U = (px) => px / ATLAS;
const V = (py) => 1 - py / ATLAS;
// The whole bottle, cap to foot, is one strip 512 px round, by height at PX pixels a mm.
const TALL = 202, PX = 286 / 118;
const row = (y) => (TALL - y) * PX;
const BODY_Y = Math.round(row(118));
const REG = {
  capTop: { x: 530, y: 410, w: 40, h: 40 },
  floor: { x: 512, y: 0, w: 260, h: 390 },        // tray floor, 1 px per mm
  outLong: { x: 0, y: 870, w: 780, h: 40 },       // tray outer long wall, 2 px per mm
  outShort: { x: 0, y: 915, w: 520, h: 40 },
  inLong: { x: 0, y: 960, w: 780, h: 40 },
  inShort: { x: 0, y: 1002, w: 520, h: 20 },
  edge: { x: 800, y: 400, w: 160, h: 20 },        // cut cardboard edge
  filmOut: { x: 0, y: 700, w: 1024, h: 165 },     // shrink film, each side with its own torn edge cut out
  filmIn: { x: 0, y: 515, w: 1024, h: 165 },
};

// The film's torn edge: distance along the film from its free end, height. Corners at 236, 498, 890, 1152 mm.
const FILM_LEN = 1152;
const TEAR = [[0, 22], [34, 62], [70, 92], [104, 113], [140, 140], [185, 153], [236, 172], [300, 141], [367, 112], [440, 150],
  [498, 178], [564, 192], [598, 151], [629, 118], [660, 146], [694, 168], [728, 122], [759, 82], [795, 121], [824, 152],
  [890, 198], [955, 163], [1021, 136], [1090, 94], [1152, 58]];

function drawAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = ATLAS;
  const g = cv.getContext("2d");
  const r = rng(11);
  g.fillStyle = "#7d8486";
  g.fillRect(0, 0, ATLAS, ATLAS);

  const speckle = (x, y, w, h, n, cols, size = 1.6) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(x + r() * w, y + r() * h, size * (0.5 + r()), size * (0.5 + r()));
    }
  };

  // --- bottle body: 512 x 286 px, 118 mm tall, drawn at the foot of the bottle's strip
  g.save(); g.translate(0, BODY_Y);
  g.fillStyle = "#94b0b8"; g.fillRect(0, 286, 512, 10);
  g.beginPath(); g.rect(0, 0, 512, 296); g.clip();
  let gr = g.createLinearGradient(0, 0, 0, 286);
  gr.addColorStop(0, "#a9c3cb"); gr.addColorStop(1, "#94b0b8");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 286);
  for (let i = 0; i < 8; i++) {
    const lg = g.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
    lg.addColorStop(0, "rgba(255,255,255,0)"); lg.addColorStop(0.5, "rgba(255,255,255,0.28)"); lg.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = lg; g.fillRect(i * 64, 0, 64, 286);
  }
  // grip ridges above and below the label
  g.fillStyle = "rgba(90,115,125,0.35)";
  for (const y of [14, 26, 38, 244, 256, 268]) g.fillRect(0, y, 512, 3);
  // paper-thin printed label wrapping the middle
  g.fillStyle = "#1d5e93"; g.fillRect(0, 58, 512, 168);
  g.fillStyle = "#f1f4f2"; g.fillRect(0, 58, 512, 7); g.fillRect(0, 219, 512, 7);
  // wave
  g.fillStyle = "rgba(255,255,255,0.85)";
  g.beginPath(); g.moveTo(0, 196);
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, 190 + Math.sin(x / 15) * 7);
  for (let x = 512; x >= 0; x -= 8) g.lineTo(x, 204 + Math.sin(x / 15 + 1) * 7);
  g.closePath(); g.fill();
  g.fillStyle = "rgba(120,190,230,0.7)";
  g.beginPath(); g.moveTo(0, 206);
  for (let x = 0; x <= 512; x += 8) g.lineTo(x, 209 + Math.sin(x / 15 + 2) * 6);
  g.lineTo(512, 219); g.lineTo(0, 219); g.closePath(); g.fill();
  // the shoulder's printed band is this label's stripes and waves again, squeezed
  const stripes = document.createElement("canvas");
  stripes.width = 512; stripes.height = 318;
  const sg = stripes.getContext("2d");
  sg.fillStyle = "#a9c2c9"; sg.fillRect(0, 0, 512, 318);
  sg.fillStyle = "#7d8486"; sg.fillRect(0, 286, 512, 16);
  sg.drawImage(cv, 0, BODY_Y, 512, 286, 0, 0, 512, 286);
  sg.lineWidth = 13;
  for (const [y, c, p] of [[98, "#eef3f3", 0], [150, "#e6eef0", 2.4]]) {
    sg.strokeStyle = c; sg.beginPath();
    for (let x = -10; x <= 520; x += 6) sg.lineTo(x, y + Math.sin(x / 512 * Math.PI * 8 + p) * 13 + Math.sin(x / 512 * Math.PI * 14 + p) * 8);
    sg.stroke();
  }
  // name, twice round
  g.textAlign = "center"; g.fillStyle = "#ffffff";
  for (const cx of [160, 416]) {
    g.font = "bold 62px 'Trebuchet MS', Arial, sans-serif"; g.fillText("ZELLA", cx, 128);
    g.font = "bold 17px Arial, sans-serif"; g.fillText("NATURAL SPRING WATER", cx, 152);
    g.font = "bold 22px Arial, sans-serif"; g.fillText("500 ml", cx, 178);
  }
  // barcode patch and small print between
  for (const cx of [32, 288]) {
    g.fillStyle = "#f1f4f2"; g.fillRect(cx - 28, 96, 56, 62);
    g.fillStyle = "#222";
    for (let k = 0; k < 18; k++) g.fillRect(cx - 24 + k * 2.7, 102, 1 + (k % 3), 36);
    g.font = "10px Arial"; g.fillStyle = "#e6ecef"; g.fillText("RECYCLE", cx, 76);
  }
  // wear: scuffs, torn label edge, dirt
  for (let k = 0; k < 70; k++) {
    g.strokeStyle = `rgba(235,240,240,${0.1 + r() * 0.3})`; g.lineWidth = 1 + r() * 1.5;
    const x = r() * 512, y = 58 + r() * 168;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 30, y + (r() - 0.5) * 8); g.stroke();
  }
  g.fillStyle = "#c9d6d8";
  for (const x of [70, 190, 300, 440]) { g.beginPath(); g.moveTo(x, 58); g.lineTo(x + 22, 58); g.lineTo(x + 8, 58 + 10 + r() * 14); g.closePath(); g.fill(); }
  for (let k = 0; k < 14; k++) {
    const x = r() * 512, y = r() * 286, rad = 14 + r() * 40;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(110,90,50,0.22)"); rg.addColorStop(1, "rgba(110,90,50,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.restore();

  // shoulder, 118 to 146 mm: the squeezed stripes; each row averages the rows it covers
  const y0 = Math.round(row(146));
  for (let y = y0; y < BODY_Y; y++) for (let k = 0; k < 5; k++) {
    const t = (BODY_Y - y - (k + 0.5) / 5) / (BODY_Y - y0);
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(stripes, 1 + 19 * t, 1 + 315 * t, 510 - 290 * t, 1, 0, y, 512, 1);
  }
  g.globalAlpha = 1;
  // shoulder, 146 to 180 mm: plain plastic
  const y1 = Math.round(row(180));
  gr = g.createLinearGradient(0, y1, 0, y0);
  gr.addColorStop(0, "#b5ccd2"); gr.addColorStop(1, "#a9c2c9");
  g.fillStyle = gr; g.fillRect(0, y1, 512, y0 - y1);
  for (let k = 0; k < 30; k++) {
    g.fillStyle = r() > 0.5 ? "rgba(90,80,50,0.25)" : "rgba(255,255,255,0.2)";
    g.fillRect(r() * 508, y1 + r() * (y0 - y1 - 9), 2 + r() * 2.5, 4 + r() * 6);
  }
  // neck: plain plastic, a small flange at its foot, the cap's shadow at its top
  const y2 = Math.round(row(192.5));
  g.fillStyle = "#b3cbd1"; g.fillRect(0, y2, 512, y1 - y2);
  g.fillStyle = "#cfe0e4"; g.fillRect(0, y1 - 9, 512, 9);
  g.fillStyle = "rgba(60,80,90,0.35)"; g.fillRect(0, y1 - 10, 512, 1.5);
  // cap side: dark blue, fine upright ribs on the upper 2/3, smooth tamper ring below
  g.fillStyle = "#15406c"; g.fillRect(0, 0, 512, y2);
  for (let k = 0; k < 80; k++) {
    g.fillStyle = "#0c2d50"; g.fillRect(k * 6.4, 0, 2.6, 15);
    g.fillStyle = "rgba(120,170,215,0.30)"; g.fillRect(k * 6.4 + 3.3, 0, 1.9, 15);
  }
  g.fillStyle = "#19497a"; g.fillRect(0, 17, 512, y2 - 17);
  g.fillStyle = "#0a2644"; g.fillRect(0, 15, 512, 1.5);
  for (let k = 0; k < 20; k++) g.fillRect(k * 25.6, 17, 2.3, 5);
  // cap top
  const CT = REG.capTop;
  g.fillStyle = "#1d518a"; g.fillRect(CT.x, CT.y, CT.w, CT.h);
  g.strokeStyle = "rgba(210,230,245,0.35)"; g.lineWidth = 1.2; g.beginPath(); g.arc(CT.x + 20, CT.y + 20, 12, 0, 7); g.stroke();

  // --- tray floor: kraft board
  const kraft = (x, y, w, h, base = "#a98458") => {
    g.fillStyle = base; g.fillRect(x, y, w, h);
    for (let k = 0; k < w * h / 60; k++) {
      g.fillStyle = r() > 0.5 ? "rgba(70,45,20,0.10)" : "rgba(235,200,150,0.10)";
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 7, 1);
    }
    speckle(x, y, w, h, w * h / 140, ["rgba(60,40,20,0.3)", "rgba(250,225,180,0.25)"], 1.3);
  };
  kraft(512, 0, 260, 390);
  // rings where bottles stood, and wet stains
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) {
    const cx = 512 + 130 + (i - 1.5) * 65, cy = 195 + (j - 2.5) * 65;
    g.fillStyle = "rgba(70,45,20,0.16)"; g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.fill();
    g.strokeStyle = "rgba(60,38,16,0.42)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 31, 0, 7); g.stroke();
  }
  for (let k = 0; k < 7; k++) {
    const x = 512 + r() * 260, y = r() * 390, rad = 25 + r() * 60;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(60,40,20,0.3)"); rg.addColorStop(0.8, "rgba(60,40,20,0.12)"); rg.addColorStop(1, "rgba(60,40,20,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // --- tray walls: outer printed, inner plain
  const printWall = (R, label, first, step) => {
    kraft(R.x, R.y, R.w, R.h);
    g.fillStyle = "#1d5e93"; g.fillRect(R.x, R.y + 8, R.w, 20);
    g.fillStyle = "#f1f4f2"; g.textAlign = "left"; g.font = "bold 15px Arial, sans-serif";
    for (let x = R.x + first; x < R.x + R.w - 40; x += step) g.fillText(label, x, R.y + 23);
    for (let k = 0; k < 8; k++) {
      const x = R.x + r() * R.w, rad = 20 + r() * 40;
      const rg = g.createRadialGradient(x, R.y + R.h, 0, x, R.y + R.h, rad);
      rg.addColorStop(0, "rgba(50,35,20,0.4)"); rg.addColorStop(1, "rgba(50,35,20,0)");
      g.fillStyle = rg; g.fillRect(x - rad, R.y, rad * 2, R.h);
    }
  };
  printWall(REG.outLong, "ZELLA SPRING  24 x 500 ml", 14, 260);
  // the short strip's words start past the crushed corner, so none is cut or squeezed
  printWall(REG.outShort, "ZELLA SPRING  24 x 500 ml", 86, 220);
  kraft(REG.inLong.x, REG.inLong.y, REG.inLong.w, REG.inLong.h, "#9a7650");
  kraft(REG.inShort.x, REG.inShort.y, REG.inShort.w, REG.inShort.h, "#9a7650");
  kraft(REG.edge.x, REG.edge.y, REG.edge.w, REG.edge.h, "#c8a273");
  g.fillStyle = "rgba(90,60,30,0.35)";
  for (let x = REG.edge.x; x < REG.edge.x + REG.edge.w; x += 5) g.fillRect(x, REG.edge.y + 6, 2, 8);

  // --- shrink film: mostly clear, a printed band, creases, grime. Drawn once, then cut along the tear for each side.
  const sheet = document.createElement("canvas");
  sheet.width = 1024; sheet.height = 165;
  const f = sheet.getContext("2d");
  f.fillStyle = "rgba(235,244,248,0.16)"; f.fillRect(0, 0, 1024, 165);
  // band: heights 64..127 mm  (py = 165 - y * 0.786)
  f.fillStyle = "rgba(24,92,150,0.55)"; f.fillRect(0, 70, 1024, 40);
  f.fillStyle = "rgba(255,255,255,0.9)"; f.fillRect(0, 70, 1024, 2); f.fillRect(0, 108, 1024, 2);
  f.textAlign = "left"; f.font = "bold 30px 'Trebuchet MS', Arial, sans-serif";
  for (let x = 30; x < 1000; x += 330) {
    f.fillStyle = "rgba(255,255,255,0.95)"; f.fillText("ZELLA SPRING", x, 98);
    f.font = "bold 16px Arial, sans-serif"; f.fillText("24 x 500 ml", x + 218, 90); f.fillText("SPRING WATER", x + 218, 106);
    f.font = "bold 30px 'Trebuchet MS', Arial, sans-serif";
  }
  for (let k = 0; k < 60; k++) {
    f.strokeStyle = `rgba(255,255,255,${0.15 + r() * 0.35})`; f.lineWidth = 1 + r() * 2;
    const x = r() * 1024, y = r() * 165;
    f.beginPath(); f.moveTo(x, y); f.quadraticCurveTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 30, x + (r() - 0.5) * 80, y + (r() - 0.5) * 40); f.stroke();
  }
  for (let k = 0; k < 18; k++) {
    const x = r() * 1024, y = r() * 165, rad = 10 + r() * 30;
    const rg = f.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(120,100,60,0.25)"); rg.addColorStop(1, "rgba(120,100,60,0)");
    f.fillStyle = rg; f.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const jag = TEAR.flatMap(([d, h], k) => {
    if (!k) return [[d, h]];
    const [a, b] = TEAR[k - 1];
    return [[a + (d - a) * 0.45, b + (h - b) * 0.45 + (r() - 0.5) * 6], [d, h]];
  });
  for (const [F, inside] of [[REG.filmOut, false], [REG.filmIn, true]]) {
    g.clearRect(F.x, F.y - 20, F.w, F.h + 20);
    g.fillStyle = "rgba(235,244,248,0.01)"; g.fillRect(F.x, F.y - 20, F.w, F.h + 20);   // keeps the cut edge from going dark
    g.save();
    g.beginPath(); g.moveTo(filmU(0, inside) + (inside ? 20 : -20), F.y + F.h);
    const ends = [[-26, 22], ...jag, [FILM_LEN + 26, 58]];
    for (const [d, h] of ends) g.lineTo(filmU(d, inside), F.y + F.h - h * 0.786);
    g.lineTo(filmU(FILM_LEN + 26, inside), F.y + F.h);
    g.lineTo(filmU(-26, inside), F.y + F.h);
    g.clip();
    g.drawImage(sheet, F.x, F.y);
    g.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
// The film's print runs the right way from both sides: the inside reads from the other end.
const filmU = (d, inside) => 20 + (inside ? FILM_LEN - d : d) * 0.788;

// ---------- one bottle ----------
const FLOOR = 3;
function addBottle(acc, mat, tint, capped) {
  // 8 sides round the body, so flat sides face the neighbours and the walls; fewer round the neck
  const S = 8, M = capped ? 5 : 6, C = 7;
  const P = new THREE.Vector3(), N = new THREE.Vector3(), START = -5 / 16;
  const wide = (n) => 0.9745 / (n / Math.PI * Math.sin(Math.PI / n));   // same average width as the 8-sided bottle
  const put = (n, r, y, [nr, ny], stand) => {
    const out = [], l = Math.hypot(nr, ny);
    r *= wide(n);
    for (let i = 0; i <= n; i++) {
      const a = (START + i / n) * Math.PI * 2;
      P.set(Math.cos(a) * r, y, Math.sin(a) * r).applyMatrix4(mat);
      let h = y;
      if (stand) {     // the foot is cut level with the floor, so a leaning bottle doesn't come through it
        const up = new THREE.Vector3(0, 1, 0).transformDirection(mat), k = (FLOOR + 0.2 - P.y) / up.y;
        P.addScaledVector(up, k); h += k;
      }
      N.set(Math.cos(a) * nr / l, ny / l, Math.sin(a) * nr / l).transformDirection(mat);
      out.push(acc.v(P.x, P.y, P.z, N.x, N.y, N.z, U(1 + (1 - i / n) * 510), V(Math.max(0.5, row(h))), tint));
    }
    return out;
  };
  // joins two rings, whatever their side counts
  const band = (a, b) => {
    const m = a.length - 1, n = b.length - 1;
    let i = 0, j = 0;
    while (i < m || j < n) {
      if (j === n || (i < m && (i + 0.5) / m <= (j + 0.5) / n)) { acc.tri(a[i], a[i + 1], b[j]); i++; }
      else { acc.tri(a[i], b[j + 1], b[j]); j++; }
    }
  };
  const foot = put(S, 33, 0, [1, 0.02], true);
  const shoulder = put(S, 34.5, 128, [1, 0.28]);
  band(foot, shoulder);
  band(shoulder, put(M, 12.5, 180, [0.6, 1]));
  band(put(M, 12.5, 180, [1, 0]), put(M, 13.5, 192.5, [1, -0.05]));
  if (!capped) return;
  band(put(C, 15, 192.5, [1, 0]), put(C, 15, TALL, [1, 0]));
  const rim = put(C, 15, TALL, [0, 1]).slice(0, C);
  rim.forEach((v, i) => {
    const a = (i / C) * Math.PI * 2;
    acc.uv[v * 2] = U(REG.capTop.x + 20 + Math.cos(a) * 15.5); acc.uv[v * 2 + 1] = V(REG.capTop.y + 20 + Math.sin(a) * 15.5);
  });
  for (let i = 1; i < C - 1; i++) acc.tri(rim[0], rim[i], rim[i + 1]);
}

// ---------- tray ----------
function addTray(acc) {
  const T = 1.5, col = [0.97, 0.95, 0.92];
  // at: [place along the wall 0 to 1, height, lean]; the print is measured up the leaning board, so it isn't squeezed
  const wall = (A, B, n, at, outer, inner) => {
    const cols = at.map(([t, h, l], k) => {
      const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t;
      const xi = x - n[0] * T, zi = z - n[1] * T, dx = n[0] * l, dz = n[1] * l;
      const u = (R) => U(R.x + t * R.w), v = (R, s) => V(R.y + (1 - s / 20) * R.h), s = Math.hypot(h, l);
      const eu = U(REG.edge.x + 20 + (k % 2) * 60), ev = V(REG.edge.y + 10);
      return [
        acc.v(x, 0, z, n[0], 0, n[1], u(outer), v(outer, 0), col), acc.v(x + dx, h, z + dz, n[0], 0, n[1], u(outer), v(outer, s), col),
        acc.v(xi, FLOOR, zi, -n[0], 0, -n[1], u(inner), v(inner, FLOOR), col), acc.v(xi + dx, h, zi + dz, -n[0], 0, -n[1], u(inner), v(inner, s), col),
        acc.v(x + dx, h, z + dz, 0, 1, 0, eu, ev, col), acc.v(xi + dx, h, zi + dz, 0, 1, 0, eu, ev, col),
      ];
    });
    for (let k = 1; k < cols.length; k++) for (const e of [0, 2, 4]) acc.quad(cols[k - 1][e], cols[k][e], cols[k][e + 1], cols[k - 1][e + 1]);
  };
  // left to right as seen from outside; a corner only where the wall is crushed
  wall([130, 195], [130, -195], [1, 0], [[0, 20, 0], [2 / 6, 19, 0], [4 / 6, 6, -7], [5 / 6, 17, -2], [1, 20, 0]], REG.outLong, REG.inLong);
  wall([-130, -195], [-130, 195], [-1, 0], [[0, 20, 0], [4 / 6, 20, 0], [1, 8, -9]], REG.outLong, REG.inLong);
  wall([-130, 195], [130, 195], [0, 1], [[0, 7, -9], [0.5, 20, 0], [1, 19, 0]], REG.outShort, REG.inShort);
  wall([130, -195], [-130, -195], [0, -1], [[0, 20, 0], [1, 20, 0]], REG.outShort, REG.inShort);
  const fx = 130 - T, fz = 195 - T;
  const f = [[-fx, -fz], [fx, -fz], [fx, fz], [-fx, fz]].map(([x, z]) =>
    acc.v(x, FLOOR, z, 0, 1, 0, U(REG.floor.x + (x + 130)), V(REG.floor.y + (z + 195)), col));
  acc.quad(f[0], f[1], f[2], f[3]);
}

// ---------- shrink film: one flat face a wall and a side, the torn edge cut out in the texture ----------
// The inside faces come first, so the far walls are always drawn before the near ones.
function addFilm(acc) {
  const runs = [[-131, -40, -131, 196, 0, 178], [-131, 196, 131, 196, 236, 184], [131, 196, 131, -196, 498, 204], [131, -196, -131, -196, 890, 204]];
  for (const inside of [true, false]) for (const [x0, z0, x1, z1, d, h] of runs) {
    const F = inside ? REG.filmIn : REG.filmOut, len = Math.hypot(x1 - x0, z1 - z0);
    let nx = -(z1 - z0) / len, nz = (x1 - x0) / len;       // outward
    if (nx * x0 + nz * z0 < 0) { nx = -nx; nz = -nz; }
    const o = inside ? -0.4 : 0.3, s = inside ? -1 : 1;
    const at = (x, z, dd, y) => acc.v(x + Math.sign(x) * o, y, z + Math.sign(z) * o, nx * s, 0, nz * s, U(filmU(dd, inside)), V(F.y + F.h - y * 0.786));
    acc.quad(at(x0, z0, d, 0), at(x1, z1, d + len, 0), at(x1, z1, d + len, h), at(x0, z0, d, h));
  }
}

export default function make(step) {
  if (step) return null;
  const map = drawAtlas();
  const bottles = new Acc(), tray = new Acc(), film = new Acc();
  const r = rng(5);

  // 4 across (X) by 6 deep (Z). x = gone. Front (+Z) is the last row.
  const grid = [
    "XX..",
    "XX..",
    "XX.X",
    "X.XX",
    ".XXX",
    "..XX",
  ];
  const gone = (i, j) => grid[j][i] !== "X";
  const capless = new Set(["1,1", "0,3", "3,5"]);
  const tiltDir = (i, j) => {
    let tx = 0, tz = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a >= 0 && a < 4 && b >= 0 && b < 6 && gone(a, b)) { tx += di; tz += dj; }
    }
    return [tx, tz];
  };

  // two bottles stand a few millimetres off their place, or the crushed wall comes through them
  const NUDGE = { "3,2": [-5.3, 0], "3,3": [-2.2, 0] };
  const m = new THREE.Matrix4();
  for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
    if (gone(i, j)) continue;
    const [tx, tz] = tiltDir(i, j);
    const q = new THREE.Quaternion();
    if (tx || tz) {
      // lean toward the empty place: rotate about the horizontal axis perpendicular to the lean
      const ang = (2 + r() * 2.2) * Math.PI / 180;
      const axis = new THREE.Vector3(tz, 0, -tx).normalize();
      q.setFromAxisAngle(axis, ang);
    }
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.floor(r() * 8) * Math.PI / 4);
    q.multiply(yaw);
    const [px, pz] = NUDGE[i + "," + j] || [0, 0];
    m.compose(new THREE.Vector3((i - 1.5) * 65 + px, FLOOR, (j - 2.5) * 65 + pz), q, new THREE.Vector3(1, 1, 1));
    const dust = 0.8 + r() * 0.14;
    const tint = [dust, dust * (0.97 + r() * 0.03), dust * (0.88 + r() * 0.1)];
    addBottle(bottles, m, tint, !capless.has(i + "," + j));
  }
  addTray(tray);
  addFilm(film);

  const group = new THREE.Group();
  group.name = "drink pack";
  const mk = (acc, name, o) => {
    const me = new THREE.Mesh(acc.geometry(), new THREE.MeshStandardMaterial({ map, vertexColors: true, metalness: 0, ...o }));
    me.name = name; group.add(me); return me;
  };
  mk(tray, "tray", { roughness: 0.95, side: THREE.DoubleSide });
  mk(bottles, "bottles", { roughness: 0.45, side: THREE.DoubleSide });
  // alphaTest lets the film's shadow follow the tear
  mk(film, "film", { roughness: 0.2, transparent: true, depthWrite: false, alphaTest: 0.05 }).renderOrder = 1;
  return group;
}
