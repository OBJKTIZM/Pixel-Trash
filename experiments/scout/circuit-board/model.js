import * as THREE from "three";

// Circuit board: a junked computer main board, 300 x 210 mm, 35 mm over the heat block.
// Built in millimetres, scaled to metres at the end. One 1024 px atlas, alpha-masked
// for the board outline and its holes.

const S = 1024;
const T = 2.2;                       // board thickness, mm
const PX = S / 300;                  // top face, pixels per mm

// board outline (x, z), clockwise seen from above
const OUTLINE = [
  [-150, -105], [150, -105],
  [150, 48], [134, 60], [130, 74], [110, 84], [93, 105],                  // snapped corner
  [-36, 105], [-40.5, 97], [-49.5, 97], [-54, 105],                       // front notch
  [-150, 105],
  [-150, 66], [-141.5, 61], [-141.5, 51], [-150, 46],                     // side notch
];
const BROKEN = new Set([2, 3, 4, 5]);                                     // edges that are snapped
const HOLES = [[-139, -95], [-139, 90], [22, -95], [139, -95], [60, 92], [138, 30]];

const R = {
  top: [0, 0, 1024, 717],
  bottom: [2, 722, 356, 249],
  baseTop: [364, 722, 210, 192],
  fin1: [578, 722, 210, 66],
  fin2: [578, 792, 210, 66],
  baseSide: [578, 864, 210, 40],
  capSide: [802, 722, 150, 64],
  capSideB: [802, 790, 150, 64],
  capTop: [958, 722, 60, 60],
  capTopS: [958, 790, 60, 60],
  portA: [800, 860, 112, 80],
  sockTop: [918, 860, 102, 102],
  sockSide: [668, 912, 124, 56],
  portB: [460, 920, 200, 48],
  fluff: [722, 972, 180, 50],
  slotTop: [2, 976, 420, 21],
  slotSide: [2, 1000, 420, 22],
  slotEnd: [428, 976, 24, 44],
  edge: [460, 976, 256, 14],
  broke: [460, 996, 256, 22],
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d", { willReadFrequently: true });
  const rand = rng(7719);
  const rr = (a, b) => a + rand() * (b - a);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;

  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  // soft irregular patch made of many faint dabs
  const dabs = (cx, cy, rx, ry, rgb, a, n, s0, s1) => {
    for (let i = 0; i < n; i++) {
      disc(cx + gauss() * rx, cy + gauss() * ry, rr(s0, s1), `rgba(${rgb},${a * rr(0.5, 1.3)})`);
    }
  };
  const soft = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    disc(x, y, r, gr);
  };
  const region = (key, fn, bleed = 2) => {
    const [x, y, w, h] = R[key];
    g.save();
    g.beginPath(); g.rect(x - bleed, y - bleed, w + bleed * 2, h + bleed * 2); g.clip();
    g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const fill = (w, h, col) => rect(-3, -3, w + 6, h + 6, col);
  const mottle = (w, h, n) => {
    for (let i = 0; i < n; i++) soft(rr(0, w), rr(0, h), rr(h * 0.2, h * 0.6), rand() < 0.5 ? "0,0,0" : "200,205,190", rr(0.03, 0.08));
  };

  // ---------------- top of board (drawn in mm) ----------------
  const outlinePath = () => {
    g.beginPath();
    OUTLINE.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
    g.closePath();
  };
  g.save();
  g.scale(PX, PX);
  g.translate(150, 105);
  outlinePath(); g.clip();
  rect(-150, -105, 300, 210, "#243d2c");
  for (let i = 0; i < 90; i++) soft(rr(-150, 150), rr(-105, 105), rr(14, 45), rand() < 0.5 ? "6,12,8" : "104,116,86", rr(0.06, 0.15));

  // traces: evenly spaced factory bundles with 45 degree bends
  const bundle = (pts, n, dx, dz) => {
    for (let k = 0; k < n; k++) {
      g.beginPath();
      pts.forEach(([x, z], i) => {
        const px = x + dx * k, pz = z + dz * k;
        i ? g.lineTo(px, pz) : g.moveTo(px, pz);
      });
      g.strokeStyle = "rgba(104,138,92,0.62)"; g.lineWidth = 1.0; g.lineJoin = "round"; g.stroke();
      const [ex, ez] = pts[pts.length - 1];
      disc(ex + dx * k, ez + dz * k, 1.05, "#8b927c");
    }
  };
  bundle([[30, 32], [44, 18], [44, -40], [56, -52]], 6, 1.9, 1.2);
  bundle([[4, 26], [4, 8], [14, -2], [14, -68], [24, -78]], 5, 2.3, 0.6);
  bundle([[-8, 46], [-34, 46], [-58, 22], [-116, 22]], 6, 0.9, 2.2);
  bundle([[32, 66], [46, 80], [82, 80]], 4, -1.2, 2.0);
  bundle([[-70, -20], [-104, -20], [-122, -38]], 4, 0.8, 2.3);

  // vias
  for (let i = 0; i < 6; i++) disc(-20 + i * 3.4, -92, 0.9, "#7d8a74");
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) disc(116 + i * 3.6, -42 + j * 3.6, 0.9, "#7d8a74");

  const silk = "rgba(196,200,184,0.82)";
  const word = (t, x, z, sz, rot = 0) => {
    g.save(); g.translate(x, z); g.rotate(rot);
    g.fillStyle = silk; g.font = `bold ${sz}px Helvetica, Arial, sans-serif`;
    g.textBaseline = "middle"; g.fillText(t, 0, 0); g.restore();
  };
  // flat chip with legs down its sides
  const chip = (x, z, w, d, legs, mark) => {
    if (legs) {
      for (let px = x - w / 2 + 2; px < x + w / 2 - 1.5; px += 2.6) {
        rect(px, z - d / 2 - 2.6, 1.3, 2.8, "#9a9c96"); rect(px, z + d / 2 - 0.2, 1.3, 2.8, "#9a9c96");
      }
      for (let pz = z - d / 2 + 2; pz < z + d / 2 - 1.5; pz += 2.6) {
        rect(x - w / 2 - 2.6, pz, 2.8, 1.3, "#9a9c96"); rect(x + w / 2 - 0.2, pz, 2.8, 1.3, "#9a9c96");
      }
    }
    rect(x - w / 2 + 0.8, z - d / 2 + 1.2, w, d, "rgba(0,0,0,0.35)");
    rect(x - w / 2, z - d / 2, w, d, "#1c1e1d");
    rect(x - w / 2, z - d / 2, w, 0.9, "#4b4f4c");
    rect(x - w / 2, z + d / 2 - 0.9, w, 0.9, "#0c0d0c");
    disc(x - w / 2 + 3, z + d / 2 - 3, 1.1, "#43474a");
    if (mark) {
      g.textAlign = "center";
      word(mark[0], x, z - 3, 5.2); word(mark[1], x, z + 4, 3.8);
      g.textAlign = "left";
    }
  };
  // little two-ended parts
  const smd = (x, z, vert, col) => {
    const w = vert ? 2.6 : 5, d = vert ? 5 : 2.6;
    rect(x - w / 2, z - d / 2, w, d, "#a3a598");
    rect(x - w / 2 + (vert ? 0 : 1.2), z - d / 2 + (vert ? 1.2 : 0), w - (vert ? 0 : 2.4), d - (vert ? 2.4 : 0), col);
  };
  const smdRow = (x, z, n, dx, dz, vert, col) => { for (let i = 0; i < n; i++) smd(x + dx * i, z + dz * i, vert, col); };

  chip(18, 46, 34, 34, true, ["VERLEN", "VX-440  9C"]);
  chip(-66, 68, 24, 15, true);
  chip(-12, 17, 13, 13, false);
  chip(-110, 8, 14, 20, true);
  chip(124, -68, 18, 18, true);
  chip(-20, 76, 11, 8, false);
  smdRow(-4, 71, 5, 6, 0, true, "#8a7355");
  smdRow(44, 36, 4, 0, 6, false, "#2c2a26");
  smdRow(-44, 30, 5, 5.5, 0, true, "#8a7355");
  smdRow(-112, 30, 4, 6, 0, true, "#2c2a26");
  smdRow(116, -18, 3, 0, 6.5, false, "#8a7355");
  smdRow(30, -88, 4, 6.5, 0, true, "#2c2a26");

  // pin headers
  const header = (x, z, n, m) => {
    rect(x - 2, z - 2, n * 3.6 + 0.4, m * 3.6 + 0.4, "#151615");
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) rect(x + i * 3.6 - 0.8, z + j * 3.6 - 0.8, 1.6, 1.6, "#a9a48c");
  };
  header(-118, 86, 9, 2);
  header(-8, 92, 8, 2);
  header(116, -2, 2, 5);

  // part outlines and small print
  g.strokeStyle = silk; g.lineWidth = 0.7;
  for (const [x, z] of [[-50, 8], [-29, 11], [-84, -46]]) { g.beginPath(); g.arc(x, z, 9.6, 0, 7); g.stroke(); }
  g.strokeRect(-64, -76, 74, 68);
  word("C11", -59, 24, 5); word("C12", -34, 25, 5); word("C7", -96, -32, 5);
  word("U4", -26, 27, 5); word("BAT1", -114, 71, 5.5); word("FAN1", -10, -86, 5);
  word("JP2", 116, 20, 5); word("PANEL", -10, 86, 4.6);
  word("VERLEN", -112, -78, 9, 0); word("MB-7  REV 1.3", -112, -68, 5);

  // coin battery in its holder
  const bx = -100, bz = 53;
  disc(bx + 1, bz + 1.6, 13.5, "rgba(0,0,0,0.35)");
  disc(bx, bz, 13.5, "#171918");
  disc(bx, bz, 11, "#8d908b");
  g.strokeStyle = "#b7b9b2"; g.lineWidth = 1.1; g.beginPath(); g.arc(bx, bz, 10.3, 3.3, 5.3); g.stroke();
  g.strokeStyle = "#565955"; g.beginPath(); g.arc(bx, bz, 10.3, 0.2, 2.2); g.stroke();
  word("+", bx - 3, bz - 3, 9); g.fillStyle = "#555855";
  word("3V", bx - 3, bz + 4, 4.5);
  rect(bx - 3, bz - 15.5, 6, 6, "#9b9d97"); rect(bx - 3, bz - 10, 6, 1, "#4a4c49");

  // contact shadows under the standing parts
  const shade = (x, z, w, d) => { for (let i = 1; i <= 5; i++) rect(x - i * 0.8, z - i * 0.8, w + i * 1.6, d + i * 1.6, "rgba(5,8,5,0.09)"); };
  shade(-150, -88, 24, 36); shade(-150, -46, 19, 68);
  shade(-62, -74, 70, 64);
  for (const x of [66, 82, 98]) shade(x - 4, -90, 8, 140);
  for (const [x, z] of [[-50, 8], [-29, 11], [-84, -46]]) { soft(x, z, 13, "0,0,0", 0.55); }

  // brown scorch beside U4
  const sx = -2, sz = 20;
  soft(sx, sz, 24, "66,42,18", 0.72);
  dabs(sx + 3, sz + 2, 17, 12, "84,58,26", 0.1, 220, 1, 4);
  dabs(sx, sz, 12, 10, "70,46,20", 0.16, 260, 0.8, 3.6);
  dabs(sx + 1, sz, 5, 5, "20,14,8", 0.26, 160, 0.6, 2.6);
  dabs(sx - 6, sz - 3, 9, 7, "96,70,34", 0.12, 90, 0.8, 2.4);

  // white-green crust round the battery and sockets
  const crust = (x, z, rx, rz, n) => {
    dabs(x, z, rx * 1.5, rz * 1.5, "92,116,94", 0.2, n, 0.5, 2.2);
    dabs(x, z, rx, rz, "122,146,122", 0.42, n * 0.8, 0.4, 1.5);
    dabs(x, z, rx * 0.65, rz * 0.65, "170,178,156", 0.6, n * 0.6, 0.3, 1.05);
    dabs(x, z, rx * 0.8, rz * 0.8, "44,58,42", 0.3, n * 0.5, 0.25, 0.6);
    dabs(x, z, rx * 0.5, rz * 0.5, "202,204,188", 0.6, n * 0.2, 0.25, 0.6);
  };
  for (let a = 0.3; a < 3.9; a += 0.17) {
    const wgt = Math.sin(((a - 0.3) / 3.6) * Math.PI);
    crust(bx + Math.cos(a) * 14, bz + Math.sin(a) * 14, 1.5 + wgt * 3.2, 1.5 + wgt * 3.2, 8 + wgt * 30);
  }
  crust(bx + 4, bz + 19, 6, 4, 60);
  for (let z = -88; z <= -52; z += 3.5) crust(-125 + rr(-0.5, 1), z, 2.2, 2.4, 14 + rand() * 14);
  for (let z = -46; z <= 26; z += 3.5) {
    const w = 0.4 + 0.6 * Math.abs(Math.sin(z * 0.075 + 1));
    crust(-130 + rr(-0.5, 1), z, 1 + 2.6 * w, 2.4, 5 + w * 24);
  }
  crust(-140, 27, 7, 4, 60);
  crust(-126, -55, 3.5, 5, 55);
  crust(-130, -2, 4, 6, 60);

  // thin pale dust, only where it collects
  dabs(60, -92, 16, 5, "176,176,166", 0.06, 160, 1, 5);
  dabs(-56, -12, 5, 18, "176,176,166", 0.08, 150, 1, 4.5);
  dabs(108, 45, 12, 10, "150,150,138", 0.035, 110, 1, 4);

  // tin rings round the holes
  for (const [x, z] of HOLES) {
    disc(x, z, 7.6, "#8a8e80");
    g.strokeStyle = "#b4b7a8"; g.lineWidth = 0.9; g.beginPath(); g.arc(x, z, 6.9, 3.2, 5.6); g.stroke();
    disc(x, z, 5.1, "#1a241c");
  }

  // pale frayed fibre along the snapped edge
  const br = OUTLINE.slice(2, 7);
  for (let i = 0; i < br.length - 1; i++) {
    const [x0, z0] = br[i], [x1, z1] = br[i + 1];
    const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;   // points inward
    for (let d = 0; d < len; d += 0.55) {
      const x = x0 + ((x1 - x0) * d) / len, z = z0 + ((z1 - z0) * d) / len;
      const depth = 1.0 + Math.abs(gauss()) * 3.4;
      disc(x + nx * rr(0, depth), z + nz * rr(0, depth), rr(0.5, 1.5), `rgba(168,166,130,${rr(0.35, 0.8)})`);
      disc(x + nx * rr(0, 1.1), z + nz * rr(0, 1.1), rr(0.5, 1.2), "rgba(204,196,164,0.9)");
      if (rand() < 0.05) {
        g.strokeStyle = "rgba(186,180,148,0.7)"; g.lineWidth = 0.55; g.beginPath(); g.moveTo(x, z);
        g.lineTo(x + nx * rr(3, 8) + rr(-2, 2), z + nz * rr(3, 8) + rr(-2, 2)); g.stroke();
      }
    }
  }
  g.restore();

  // punch the holes
  g.save();
  g.scale(PX, PX); g.translate(150, 105);
  g.globalCompositeOperation = "destination-out";
  for (const [x, z] of HOLES) disc(x, z, 3.9, "#000");
  g.restore();

  // ---------------- underside ----------------
  region("bottom", (w, h) => {
    const k = w / 300;
    g.scale(k, k); g.translate(150, 105);
    g.beginPath();
    OUTLINE.forEach(([x, z], i) => (i ? g.lineTo(x, -z) : g.moveTo(x, -z)));
    g.closePath(); g.clip();
    rect(-150, -105, 300, 210, "#223a2a");
    for (let i = 0; i < 40; i++) soft(rr(-150, 150), rr(-105, 105), rr(20, 50), rand() < 0.5 ? "8,16,10" : "112,128,98", 0.1);
    for (const x of [66, 82, 98]) for (let z = -86; z < 50; z += 4) { disc(x - 2.5, -z, 1.3, "#8f948a"); disc(x + 2.5, -z, 1.3, "#8f948a"); }
    for (let x = -144; x < -126; x += 5) for (let z = -84; z < 20; z += 5) disc(x, -z, 1.4, "#8f948a");
    for (let x = -10; x < 40; x += 4) { disc(x, -26, 1.2, "#8f948a"); disc(x, -66, 1.2, "#8f948a"); }
    for (const [x, z] of HOLES) disc(x, -z, 7.4, "#8a8e80");
    g.globalCompositeOperation = "destination-out";
    for (const [x, z] of HOLES) disc(x, -z, 3.9, "#000");
  }, 0);

  // ---------------- heat block ----------------
  region("baseTop", (w, h) => {
    fill(w, h, "#666a69"); mottle(w, h, 18);
    // 70 x 64 mm, three pixels a millimetre; fins stand at every 10 mm
    for (let i = 0; i < 7; i++) {
      const y = 6 + i * 30;
      rect(0, y - 4, w, 9, "rgba(20,22,22,0.35)");
      rect(0, y - 1.8, w, 3.6, "#a4a8a4");
    }
    // grey fluff lying in the valleys
    for (const [x, y, rx, n] of [[46, 51, 30, 1.2], [150, 81, 40, 1.5], [70, 111, 22, 0.8], [120, 141, 55, 1.5], [180, 171, 20, 1], [30, 170, 24, 0.8]]) {
      dabs(x, y, rx, 7, "152,150,142", 0.28, 90 * n, 1.5, 6);
      dabs(x, y, rx * 0.7, 4, "186,183,172", 0.3, 60 * n, 0.8, 3.5);
    }
  });
  const fin = (key, clumps) => region(key, (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#858a88"); gr.addColorStop(0.55, "#6d7270"); gr.addColorStop(1, "#3d413f");
    fill(w, h, gr); mottle(w, h, 14);
    for (let i = 0; i < 26; i++) soft(rr(0, w), rr(0, h * 0.7), rr(6, 16), "196,198,190", 0.11);   // chalky bloom
    rect(-3, -3, w + 6, 8, "#adb0aa"); rect(-3, 5, w + 6, 2.5, "#4c514f");
    dabs(w / 2, h, w * 0.6, 14, "138,136,128", 0.3, 300, 1.5, 6);
    for (const [x, y, rx, ry] of clumps) {
      dabs(x + 1, y + 3, rx * 1.2, ry * 0.8, "44,44,40", 0.14, 90, 1.5, 4);
      dabs(x, y, rx * 1.25, ry * 0.8, "122,121,113", 0.24, 210, 0.8, 3.5);
      dabs(x, y - 1, rx * 0.8, ry * 0.5, "158,156,146", 0.24, 110, 0.6, 2.4);
      for (let i = 0; i < 34; i++) {
        g.strokeStyle = rand() < 0.6 ? "rgba(166,164,153,0.65)" : "rgba(70,69,63,0.55)"; g.lineWidth = 0.8; g.beginPath();
        const ax = x + gauss() * rx * 1.8, ay = y + gauss() * ry * 1.5;
        g.moveTo(ax, ay); g.quadraticCurveTo(ax + rr(-8, 8), ay + rr(-6, 6), ax + rr(-12, 12), ay + rr(-5, 5));
        g.stroke();
      }
    }
  });
  fin("fin1", [[36, 48, 26, 15], [146, 58, 36, 10], [186, 11, 16, 7]]);
  fin("fin2", [[116, 50, 34, 15], [20, 60, 22, 10], [62, 10, 18, 6]]);
  // a mat of fluff caught down between the fins (its own cut-out sheet)
  region("fluff", (w, h) => {
    // many small flecks, so the cut-out edge is woolly and has gaps
    const clot = (cx, cy, rx, ry, n) => {
      dabs(cx, cy, rx, ry, "82,80,73", 1, n, 0.7, 2.6);
      dabs(cx, cy - 1, rx * 0.8, ry * 0.7, "104,102,93", 0.85, n * 0.8, 0.6, 2);
      dabs(cx, cy - 2, rx * 0.6, ry * 0.5, "132,129,118", 0.7, n * 0.4, 0.5, 1.4);
    };
    clot(52, 29, 33, 12, 210); clot(108, 20, 26, 9, 110); clot(142, 32, 14, 7, 45);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = rand() < 0.5 ? "rgb(112,110,100)" : "rgb(80,78,71)"; g.lineWidth = 1.2; g.beginPath();
      const ax = 88 + gauss() * 70, ay = 25 + gauss() * 18;
      g.moveTo(ax, ay); g.quadraticCurveTo(ax + rr(-10, 10), ay + rr(-9, 9), ax + rr(-13, 13), ay + rr(-8, 8));
      g.stroke();
    }
  }, 0);

  region("baseSide", (w, h) => {
    fill(w, h, "#757977"); mottle(w, h, 10);
    rect(0, 0, w, 3, "#b0b4ae");
    rect(0, h * 0.5, w, 2, "#3f4341"); rect(0, h * 0.5 + 2, w, 1.5, "#a2a6a0");
    dabs(w / 2, h, w * 0.6, 7, "150,147,138", 0.18, 160, 1.5, 5);
  });

  // ---------------- slots ----------------
  region("slotTop", (w, h) => {
    fill(w, h, "#222423"); mottle(w, h, 12);
    rect(0, 0, w, 2.2, "#565b58"); rect(0, h - 2.2, w, 2.2, "#444846");
    rect(24, 7, w - 48, 7, "#050606"); rect(24, 14, w - 48, 1.6, "#5a5f5c");
    for (let x = 29; x < w - 28; x += 6.5) rect(x, 9, 2.4, 3.2, "#7d765c");
    rect(232, 6, 8, 10, "#222423");
    for (const x of [1, w - 17]) { rect(x, 2, 16, h - 4, "#9b9a8e"); rect(x, 2, 16, 2, "#c2c1b4"); rect(x + 4, 8, 8, 5, "#5c5b52"); }
    dabs(w * 0.6, 3, 80, 3, "150,150,140", 0.08, 90, 1, 4);
  });
  region("slotSide", (w, h) => {
    fill(w, h, "#1e201f"); mottle(w, h, 16);
    rect(0, 0, w, 2.6, "#5c615e");
    rect(20, 8, w - 40, 1.5, "#0a0b0b"); rect(20, 9.5, w - 40, 1.2, "#3c403e");
    for (let x = 30; x < w - 30; x += 9) rect(x, h - 5, 3, 5, "#85826c");
    for (const x of [1, w - 17]) { rect(x, 0, 16, 14, "#8d8c80"); rect(x, 0, 16, 2, "#bbbaad"); }
  });
  region("slotEnd", (w, h) => {
    fill(w, h, "#232524"); rect(0, 0, w, 4, "#62665f");
    rect(4, 0, w - 8, 26, "#8f8e82"); rect(4, 0, w - 8, 3, "#bfbeb1"); rect(9, 6, w - 18, 14, "#4a4a42");
  });

  // ---------------- sockets ----------------
  const metal = (w, h) => {
    fill(w, h, "#8b8f8d"); mottle(w, h, 16);
    for (let i = 0; i < 12; i++) soft(rr(0, w), rr(0, h), rr(5, 16), "206,208,200", 0.12);
    rect(0, 0, w, 3, "#bdc0ba"); rect(0, 0, 2, h, "#aaada8"); rect(w - 2, 0, 2, h, "#5f6361");
  };
  const green = (x, y, rx, ry, n) => {
    dabs(x, y, rx, ry, "100,128,104", 0.34, n, 0.8, 3);
    dabs(x, y, rx * 0.6, ry * 0.6, "170,178,156", 0.5, n * 0.7, 0.5, 1.7);
    dabs(x, y, rx * 0.7, ry * 0.7, "50,64,48", 0.3, n * 0.4, 0.4, 1);
  };
  region("sockTop", (w, h) => {
    metal(w, h);
    rect(10, 14, w - 20, 2, "#5a5e5c"); rect(10, 16, w - 20, 1.5, "#b9bcb6");
    rect(w / 2, 16, 2, h - 26, "#5a5e5c"); rect(w / 2 + 2, 16, 1.5, h - 26, "#b4b7b1");
    for (const x of [20, 66]) { rect(x, 40, 14, 22, "#676b69"); rect(x, 62, 14, 2, "#c0c3bd"); }
    green(92, 82, 12, 18, 90); green(70, 100, 24, 5, 60);
  });
  region("sockSide", (w, h) => {
    metal(w, h);
    rect(14, 18, w - 28, 2, "#5a5e5c"); rect(14, 20, w - 28, 1.5, "#b9bcb6");
    rect(30, 30, 18, 12, "#696d6b"); rect(78, 30, 18, 12, "#696d6b");
    green(w * 0.3, h - 3, 34, 6, 110); green(w * 0.85, h - 2, 14, 5, 45);
  });
  region("portA", (w, h) => {
    metal(w, h);
    // network jack over two flat ports
    rect(30, 7, 52, 30, "#c2c5be"); rect(33, 10, 46, 25, "#101211"); rect(44, 30, 24, 8, "#101211");
    for (let x = 41; x < 72; x += 4) rect(x, 12, 1.8, 7, "#98906a");
    for (const y of [43, 60]) {
      rect(14, y, 84, 14, "#c2c5be"); rect(17, y + 2.5, 78, 10, "#101211"); rect(21, y + 6, 70, 4, "#77796f");
    }
    green(20, h - 6, 22, 8, 90); green(96, 46, 7, 16, 45);
  });
  region("portB", (w, h) => {
    metal(w, h);
    const dsub = (x, wd, cols) => {
      g.fillStyle = "#c4c7c0"; g.beginPath();
      g.moveTo(x - 3, 9); g.lineTo(x + wd + 3, 9); g.lineTo(x + wd - 4, 38); g.lineTo(x + 4, 38); g.closePath(); g.fill();
      g.fillStyle = "#161817"; g.beginPath();
      g.moveTo(x + 2, 13); g.lineTo(x + wd - 2, 13); g.lineTo(x + wd - 7, 34); g.lineTo(x + 7, 34); g.closePath(); g.fill();
      for (let r = 0; r < 2; r++) for (let i = 0; i < cols; i++) disc(x + 10 + i * ((wd - 20) / (cols - 1)) + r * 2, 19 + r * 9, 1.6, "#a7a284");
      for (const sx of [x - 9, x + wd + 9]) { disc(sx, 23, 5, "#5d615f"); disc(sx, 22.4, 3.6, "#aeb1aa"); disc(sx, 23, 1.6, "#3a3d3c"); }
    };
    dsub(16, 62, 5); dsub(108, 40, 4);
    for (const x of [176, 192]) { disc(x, 23, 7.4, "#c2c5be"); disc(x, 23, 5.4, "#2a2c2b"); disc(x, 23, 2.4, "#090a0a"); }
    green(62, h - 5, 30, 6, 90); green(156, 34, 9, 10, 50); green(8, 40, 8, 8, 35);
  });

  // ---------------- capacitors ----------------
  const sleeve = (key, swollen) => region(key, (w, h) => {
    fill(w, h, "#232827"); mottle(w, h, 10);
    rect(96, 0, 30, h, "#8f948f");
    for (let y = 14; y < h - 8; y += 16) rect(104, y, 14, 4, "#2b2f2e");
    g.fillStyle = "#a5aaa2"; g.font = "bold 12px Helvetica, Arial, sans-serif";
    for (const x of [10, 60]) { g.save(); g.translate(x, 54); g.rotate(-Math.PI / 2); g.fillText("1500µF", 0, 4); g.fillText("6.3V", 6, 18); g.restore(); }
    rect(0, 0, w, 7, "#8b908d"); rect(0, 0, w, 2.5, "#b9bdb7"); rect(0, 7, w, 2, "#101211");
    rect(0, h - 9, w, 3, "#121413"); rect(0, h - 6, w, 2, "#4a504e");
    if (swollen) {
      dabs(46, 8, 20, 6, "118,88,48", 0.3, 80, 1, 4);
      dabs(46, 18, 5, 12, "110,80,42", 0.24, 60, 1, 3.5);
      dabs(132, 9, 8, 5, "118,88,48", 0.3, 40, 1, 3);
    }
  });
  sleeve("capSide", false); sleeve("capSideB", true);
  const lid = (key, swollen) => region(key, (w, h) => {
    fill(w, h, "#959a97"); mottle(w, h, 10);
    g.lineCap = "round";
    const score = (col, wd, o) => {
      g.strokeStyle = col; g.lineWidth = wd; g.beginPath();
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k * Math.PI * 2) / 3; g.moveTo(30 + o, 30 + o); g.lineTo(30 + o + Math.cos(a) * 21, 30 + o + Math.sin(a) * 21); }
      g.stroke();
    };
    score("#c6c9c3", 2.4, 1.6); score("#4c504e", swollen ? 3.6 : 2.4, 0);
    g.strokeStyle = "rgba(45,48,47,0.7)"; g.lineWidth = 3; g.beginPath(); g.arc(30, 30, 28, 0, 7); g.stroke();
    if (swollen) {
      dabs(31, 29, 9, 9, "116,84,44", 0.32, 110, 1, 4.5);
      dabs(30, 30, 4, 5, "64,42,22", 0.35, 45, 0.8, 2.6);
      dabs(36, 22, 4, 4, "170,142,92", 0.45, 30, 0.8, 2.2);
    }
  });
  lid("capTop", false); lid("capTopS", true);

  // ---------------- board edges ----------------
  region("edge", (w, h) => {
    fill(w, h, "#53664a"); rect(0, 0, w, 3, "#6f8266"); rect(0, h - 3, w, 3, "#2c3a29");
  });
  region("broke", (w, h) => {
    fill(w, h, "#beb497");
    for (let i = 0; i < 420; i++) rect(rr(0, w), rr(0, h), rr(1, 6), rr(1, 2.5), rand() < 0.5 ? "rgba(236,230,206,0.6)" : "rgba(112,104,76,0.4)");
    rect(0, 0, w, 3, "#8c9474"); rect(0, h - 3, w, 3, "#6e7458");
  });

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const gr = rng(311);
  const coarse = new Float32Array(512 * 512).map(() => gr() - 0.5);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const n = 1 + coarse[(y >> 1) * 512 + (x >> 1)] * 0.11 + (gr() - 0.5) * 0.04;
      d[i] *= n; d[i + 1] *= n; d[i + 2] *= n;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.66, metalness: 0.12, alphaTest: 0.5, side: THREE.DoubleSide,
  });

  const group = new THREE.Group();
  group.name = "circuit_board";

  let pos, uvs, nor;
  const start = () => { pos = []; uvs = []; nor = []; };
  const finish = (name) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos.map((v) => v * 0.001), 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
  };
  const at = (key, u, v) => {
    const [x, y, w, h] = R[key];
    return [(x + u * w) / S, 1 - (y + v * h) / S];
  };
  const tri = (p, t, n) => {
    let fn = n;
    if (!fn) {
      const a = new THREE.Vector3(...p[0]);
      const f = new THREE.Vector3(...p[1]).sub(a).cross(new THREE.Vector3(...p[2]).sub(a)).normalize();
      fn = [f.toArray(), f.toArray(), f.toArray()];
    }
    for (let i = 0; i < 3; i++) { pos.push(...p[i]); uvs.push(...t[i]); nor.push(...fn[i]); }
  };
  // corners as seen from outside: top left, bottom left, bottom right, top right
  const quad = (a, b, c, d, key, [u0, v0, u1, v1] = [0, 0, 1, 1], turn = false) => {
    const t = turn
      ? [at(key, u0, v0), at(key, u1, v0), at(key, u1, v1), at(key, u0, v1)]
      : [at(key, u0, v0), at(key, u0, v1), at(key, u1, v1), at(key, u1, v0)];
    tri([a, b, c], [t[0], t[1], t[2]]);
    tri([a, c, d], [t[0], t[2], t[3]]);
  };
  // a box standing on the board, no underside
  const box = (x0, x1, y0, y1, z0, z1, k) => {
    quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], k.top, undefined, k.turn);
    quad([x0, y1, z1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], k.front);
    quad([x1, y1, z0], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], k.back);
    quad([x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], k.left);
    quad([x1, y1, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], k.right);
  };

  // board
  start();
  quad([-150, T, -105], [-150, T, 105], [150, T, 105], [150, T, -105], "top");
  quad([-150, 0, 105], [-150, 0, -105], [150, 0, -105], [150, 0, 105], "bottom");
  OUTLINE.forEach((p, i) => {
    const q = OUTLINE[(i + 1) % OUTLINE.length];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const key = BROKEN.has(i) ? "broke" : "edge";
    quad([q[0], T, q[1]], [q[0], 0, q[1]], [p[0], 0, p[1]], [p[0], T, p[1]], key,
      [0, 0, Math.min(1, len / (BROKEN.has(i) ? 50 : 300)), 1]);
  });
  finish("board");

  // heat block: a solid foot and seven thin fins
  start();
  box(-62, 8, T, 13, -74, -10, { top: "baseTop", front: "baseSide", back: "baseSide", left: "baseSide", right: "baseSide" });
  for (let i = 0; i < 7; i++) {
    const z = -72 + i * 10;
    quad([-61, 35, z], [-61, 13, z], [7, 13, z], [7, 35, z], i % 2 ? "fin2" : "fin1", i % 3 === 2 ? [1, 0, 0, 1] : [0, 0, 1, 1]);
  }
  quad([-57, 32.5, -58], [-57, 32.5, -28], [1, 32.5, -28], [1, 32.5, -58], "fluff");
  finish("heat_block");

  // three upright slots
  start();
  for (const x of [66, 82, 98]) {
    box(x - 3.8, x + 3.8, T, 15, -90, 50, { top: "slotTop", turn: true, front: "slotEnd", back: "slotEnd", left: "slotSide", right: "slotSide" });
  }
  finish("slots");

  // sockets along the left edge
  start();
  box(-150, -127, T, 28, -88, -52, { top: "sockTop", front: "sockSide", back: "sockSide", left: "portA", right: "sockSide" });
  box(-150, -132, T, 17, -46, 22, { top: "sockTop", front: "sockSide", back: "sockSide", left: "portB", right: "sockSide" });
  finish("sockets");

  // capacitors, two of them swollen
  start();
  const N = 10;
  const cap = (cx, cz, r, h, swollen, spin) => {
    const rt = swollen ? r * 1.16 : r;
    const y0 = T, y1 = T + h;
    const ang = (i) => (i / N) * Math.PI * 2 + spin;
    const ring = (i, rad, y) => [cx + Math.cos(ang(i)) * rad, y, cz + Math.sin(ang(i)) * rad];
    const side = swollen ? "capSideB" : "capSide";
    const top = swollen ? "capTopS" : "capTop";
    const tilt = (r - rt) / h;
    const sn = (i) => new THREE.Vector3(Math.cos(ang(i)), tilt, Math.sin(ang(i))).normalize().toArray();
    for (let i = 0; i < N; i++) {
      const a = ring(i + 1, rt, y1), b = ring(i + 1, r, y0), c = ring(i, r, y0), d = ring(i, rt, y1);
      const u0 = 1 - (i + 1) / N, u1 = 1 - i / N;
      tri([a, b, c], [at(side, u0, 0), at(side, u0, 1), at(side, u1, 1)], [sn(i + 1), sn(i + 1), sn(i)]);
      tri([a, c, d], [at(side, u0, 0), at(side, u1, 1), at(side, u1, 0)], [sn(i + 1), sn(i), sn(i)]);
    }
    const tuv = (p) => at(top, 0.5 + ((p[0] - cx) / rt) * 0.5, 0.5 + ((p[2] - cz) / rt) * 0.5);
    if (swollen) {
      const mid = [cx, y1 + 4.8, cz];
      const dn = (i) => new THREE.Vector3(Math.cos(ang(i)) * 0.5, 1, Math.sin(ang(i)) * 0.5).normalize().toArray();
      for (let i = 0; i < N; i++) {
        const p = [mid, ring(i + 1, rt, y1), ring(i, rt, y1)];
        tri(p, p.map(tuv), [[0, 1, 0], dn(i + 1), dn(i)]);
      }
    } else {
      for (let i = 1; i < N - 1; i++) {
        const p = [ring(0, rt, y1), ring(i + 1, rt, y1), ring(i, rt, y1)];
        tri(p, p.map(tuv), [[0, 1, 0], [0, 1, 0], [0, 1, 0]]);
      }
    }
  };
  cap(-50, 8, 8, 21, true, 0.2);
  cap(-29, 11, 8, 21, true, 2.1);
  cap(-84, -46, 8, 23, false, 1.0);
  finish("capacitors");

  return group;
}
