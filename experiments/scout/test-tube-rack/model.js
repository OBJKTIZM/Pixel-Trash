import * as THREE from "three";

// A school test tube rack, found as junk: faded blue plastic, a corner snapped off,
// three tubes left in it. One texture: grid, end walls, rim strip, glass and crust.

const MM = 0.001;
const S = 512;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + rnd() * (b - a);

// ---------- layout ----------
const HX = 123, IX = 118.5;                 // half length, inner face of the end walls
const GZ = 50;                              // half depth of the grid sheets
const PITCH = (IX * 2) / 12;
const holeX = i => -IX + PITCH * (i + 0.5);
const holeZ = j => (j - 2) * PITCH;
const GRID_Y = { bottom: 9.5, middle: 36.5, top: 62.6 };

const REG = {
  grid: [0, 0, 512, 216],
  wallL: [0, 216, 256, 160],
  wallR: [256, 216, 256, 160],
  rim: [0, 376, 512, 32],
  glassA: [0, 408, 256, 52],
  glassB: [256, 408, 256, 52],
  crust: [0, 460, 256, 52],
  pale: [262, 466, 56, 40],                 // stress-whitened plastic at the break
  edge: [326, 466, 56, 40],                 // broken glass edge
};

// ---------- painting ----------
function clipTo(g, [x, y, w, h], fn) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  fn(x, y, w, h);
  g.restore();
}

function blob(g, x, y, rx, ry, rgb, a) {
  g.save();
  g.translate(x, y); g.scale(rx, ry);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, `rgba(${rgb},${a})`);
  gr.addColorStop(0.6, `rgba(${rgb},${a * 0.55})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
}

function dabs(g, cx, cy, sx, sy, n, rgb, a, r0, r1) {
  for (let i = 0; i < n; i++) {
    const t = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.7);
    g.fillStyle = `rgba(${rgb},${R(a * 0.4, a)})`;
    g.beginPath();
    g.arc(cx + Math.cos(t) * d * sx, cy + Math.sin(t) * d * sy, R(r0, r1), 0, Math.PI * 2);
    g.fill();
  }
}

function speckle(g, x, y, w, h, n) {
  for (let i = 0; i < n; i++) {
    const k = rnd();
    g.fillStyle = k < 0.45 ? `rgba(16,28,42,${R(0.12, 0.42)})`
      : k < 0.85 ? `rgba(160,194,216,${R(0.08, 0.3)})`
      : `rgba(105,82,52,${R(0.2, 0.5)})`;
    const s = R(0.7, 2.3);
    g.fillRect(x + rnd() * w, y + rnd() * h, s, s * R(0.6, 1.3));
  }
}

function scratches(g, x, y, w, h, n, low) {
  g.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + (low ? 1 - Math.pow(rnd(), 1.6) : rnd()) * h;
    const a = R(-0.6, 0.6) + (rnd() < 0.2 ? 1.3 : 0), l = R(3, 17);
    g.strokeStyle = rnd() < 0.7 ? `rgba(206,224,234,${R(0.25, 0.65)})` : `rgba(22,34,48,${R(0.25, 0.55)})`;
    g.lineWidth = R(0.5, 1.2);
    g.beginPath(); g.moveTo(px, py);
    g.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    g.stroke();
  }
}

function crack(g, x, y, ang, len, light, dark, w = 1.1) {
  const pts = [[x, y]];
  for (let i = 0; i < 6; i++) {
    ang += R(-0.5, 0.5);
    x += Math.cos(ang) * len / 6; y += Math.sin(ang) * len / 6;
    pts.push([x, y]);
  }
  for (const [off, col] of [[0, dark], [1.1, light]]) {
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath();
    pts.forEach(([px, py], i) => (i ? g.lineTo(px + off, py + off * 0.6) : g.moveTo(px + off, py + off * 0.6)));
    g.stroke();
  }
}

function plasticBase(g, x, y, w, h) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, "#4f86b4");
  gr.addColorStop(0.5, "#336a9c");
  gr.addColorStop(1, "#234a72");
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  for (let i = 0; i < (w * h) / 1400; i++) {
    const k = rnd();
    blob(g, x + rnd() * w, y + rnd() * h, R(10, 46), R(8, 30),
      k < 0.4 ? "132,170,198" : k < 0.75 ? "22,52,88" : "96,88,62", R(0.18, 0.5));
  }
}

// ragged patch of damp dirt made of small dabs
function grime(g, x, y, sx, sy, a) {
  blob(g, x, y, sx, sy, "62,52,36", a * 0.7);
  dabs(g, x, y, sx, sy, Math.round((sx * sy) / 9) + 8, rnd() < 0.3 ? "76,66,38" : "46,38,28", a, 0.6, 2.4);
}

function paintGrid(g) {
  clipTo(g, REG.grid, (x, y, w, h) => {
    plasticBase(g, x, y, w, h);
    speckle(g, x, y, w, h, 5200);
    const p = w / 12, hs = p * 0.8;
    const cy = j => y + h / 2 + (j - 2) * p;
    // grime sits where the bars cross and along the edges
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 5; j++)
      if (rnd() < 0.7) grime(g, x + i * p, cy(0) - p / 2 + j * p, R(5, 13), R(5, 13), R(0.35, 0.75));
    for (let i = 0; i < 14; i++) grime(g, x + (rnd() < 0.5 ? R(0, 20) : R(w - 20, w)), y + rnd() * h, R(10, 24), R(8, 20), 0.6);
    scratches(g, x, y, w, h, 150, false);
    for (let i = 0; i < 26; i++) blob(g, x + rnd() * w, y + rnd() * h, R(18, 52), R(12, 34), rnd() < 0.6 ? "132,122,100" : "58,44,28", R(0.4, 0.75));
    dabs(g, x + w / 2, y + h / 2, w * 0.75, h * 0.75, 1600, "140,132,112", 0.6, 0.6, 1.8);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
      const hx = x + (i + 0.5) * p - hs / 2, hy = cy(j) - hs / 2;
      // moulded edge: lit on one side, shadowed on the other
      g.lineWidth = 2.6;
      g.strokeStyle = `rgba(172,203,224,${R(0.4, 0.85)})`;
      g.beginPath(); g.moveTo(hx - 1, hy + hs); g.lineTo(hx - 1, hy - 1); g.lineTo(hx + hs, hy - 1); g.stroke();
      g.strokeStyle = `rgba(18,36,58,${R(0.45, 0.8)})`;
      g.beginPath(); g.moveTo(hx + hs + 1, hy); g.lineTo(hx + hs + 1, hy + hs + 1); g.lineTo(hx, hy + hs + 1); g.stroke();
    }
    // a green drip and a brown stain where tubes have boiled over
    for (const [i, j, col] of [[6, 1, "74,92,48"], [6, 2, "80,90,46"], [3, 3, "112,74,38"], [9, 3, "112,80,40"], [1, 0, "74,92,48"]])
      dabs(g, x + i * p + R(-4, 4), cy(j) - p / 2, 24, 6, 70, col, 0.55, 0.6, 2);
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) {
      const hx = x + (i + 0.5) * p - hs / 2, hy = cy(j) - hs / 2;
      g.beginPath(); g.roundRect(hx, hy, hs, hs, 6); g.fill();
    }
    g.globalCompositeOperation = "source-over";
  });
}

// end wall profiles in millimetres: [across, up], counterclockwise seen from outside
const WALL_L = [[-52, 0], [-37, 0], [-30, 8], [30, 8], [37, 0], [52, 0], [52, 55], [48, 62], [42, 64], [-42, 64], [-48, 62], [-52, 55]];
const WALL_R = [[-52, 0], [-37, 0], [-30, 8], [30, 8], [37, 0], [52, 0], [52, 55], [48, 62], [42, 64], [-22, 64], [-29, 54.5], [-39, 52], [-43, 44], [-52, 41]];
const BROKEN_EDGES = new Set([9, 10, 11, 12]);   // edges of WALL_R that are the snap

const wallPx = (reg, a, y) => [reg[0] + ((a + 52) / 104) * reg[2], reg[1] + (1 - y / 64) * reg[3]];

function paintWall(g, reg, profile, side) {
  clipTo(g, reg, (x, y, w, h) => {
    plasticBase(g, x, y, w, h);
    speckle(g, x, y, w, h, 2400);
    // raised moulded panel
    const pr = [x + 40, y + 34, w - 80, h - 72];
    g.lineWidth = 4;
    g.strokeStyle = "rgba(180,210,230,0.65)";
    g.beginPath(); g.roundRect(pr[0], pr[1], pr[2], pr[3], 14); g.stroke();
    g.strokeStyle = "rgba(14,32,54,0.6)";
    g.beginPath(); g.roundRect(pr[0] + 3, pr[1] + 4, pr[2], pr[3], 14); g.stroke();
    // damp dirt: lower third, the foot arch, the panel's foot
    for (let i = 0; i < 46; i++) grime(g, x + rnd() * w, y + h - Math.pow(rnd(), 2) * h * 0.38, R(7, 26), R(5, 15), R(0.35, 0.75));
    for (let i = 0; i < 12; i++) grime(g, pr[0] + rnd() * pr[2], pr[1] + pr[3], R(6, 16), R(3, 7), 0.6);
    for (let i = 0; i < 8; i++) grime(g, x + rnd() * w, y + R(0, 12), R(10, 22), R(4, 9), 0.45);
    // water runs from the top
    for (let i = 0; i < 26; i++) {
      const sx = x + rnd() * w, sy = y + R(0, 34), len = R(20, 100), wd = R(1, 3.6);
      const col = rnd() < 0.65 ? "58,44,28" : "170,196,206";
      const gr = g.createLinearGradient(0, sy, 0, sy + len);
      gr.addColorStop(0, `rgba(${col},${R(0.4, 0.65)})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(sx - wd / 2, sy); g.lineTo(sx + wd / 2, sy); g.lineTo(sx + R(-1, 1), sy + len); g.fill();
    }
    scratches(g, x, y, w, h, 95, true);
    // label
    g.save();
    if (side < 0) {
      g.translate(x + w * 0.5, y + h * 0.47); g.rotate(-0.045);
      label(g, 136, 52, "SCI. ROOM 4", "SET  B – 17");
    } else {
      g.translate(x + w * 0.57, y + h * 0.56); g.rotate(0.06);
      label(g, 112, 46, "RACK  7", "RINSE AFTER USE");
    }
    g.restore();
    // edges worn through to pale plastic, in broken runs
    profile.forEach((p, i) => {
      if (side > 0 && BROKEN_EDGES.has(i)) return;
      const q = profile[(i + 1) % profile.length];
      const [ax, ay] = wallPx(reg, p[0], p[1]), [bx, by] = wallPx(reg, q[0], q[1]);
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 6);
      for (let k = 0; k < n; k++) if (rnd() < 0.72) {
        const t = (k + rnd()) / n;
        const px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
        dabs(g, px, py, 6, 3.5, 11, "166,198,218", 0.7, 0.6, 1.9);
      }
    });
    if (side > 0) {
      // cracks running on from the snap
      const [cx, cy] = wallPx(reg, -39, 52);
      crack(g, cx, cy, 1.15, 62, "rgba(200,222,236,0.85)", "rgba(10,22,40,0.85)", 1.3);
      const [dx, dy] = wallPx(reg, -29, 54.5);
      crack(g, dx, dy, 0.45, 40, "rgba(200,222,236,0.7)", "rgba(10,22,40,0.7)");
    } else {
      crack(g, x + w * 0.82, y + 2, 1.9, 46, "rgba(200,222,236,0.6)", "rgba(10,22,40,0.7)");
    }
  });
}

function label(g, w, h, line1, line2) {
  const outline = () => {
    g.beginPath();
    g.moveTo(-w / 2, -h / 2);
    g.lineTo(w / 2 - 18, -h / 2 + 1);
    g.lineTo(w / 2 - 12, -h / 2 + 9);       // torn corner
    g.lineTo(w / 2 - 3, -h / 2 + 13);
    g.lineTo(w / 2, h / 2);
    for (let px = w / 2 - 9; px > -w / 2; px -= 9) g.lineTo(px, h / 2 + R(-2, 2));
    g.lineTo(-w / 2 + R(1, 4), 0);
    g.closePath();
  };
  outline();
  g.fillStyle = "#bcae88"; g.fill();
  g.save(); g.clip();
  for (let i = 0; i < 20; i++) blob(g, R(-w / 2, w / 2), R(-h / 2, h / 2), R(8, 28), R(5, 16), rnd() < 0.6 ? "112,80,42" : "226,218,190", R(0.25, 0.6));
  dabs(g, 0, 0, w / 2, h / 2, 260, "92,62,30", 0.45, 0.5, 1.5);
  g.fillStyle = "rgba(30,28,44,0.88)";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 17px Courier New, monospace";
  g.fillText(line1, -3, -h * 0.18, w - 12);
  g.font = "bold 13px Courier New, monospace";
  g.fillText(line2, -2, h * 0.22, w - 12);
  // print flaked off all through
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(190,178,142,${R(0.5, 0.95)})`;
    g.fillRect(R(-w / 2, w / 2), R(-h / 2, h / 2), R(1, 4), R(1, 2.6));
  }
  blob(g, -w / 2 + 6, h / 2 - 4, 26, 18, "70,52,28", 0.75);
  g.restore();
}

function paintRim(g) {
  clipTo(g, REG.rim, (x, y, w, h) => {
    plasticBase(g, x, y, w, h);
    speckle(g, x, y, w, h, 1500);
    for (let i = 0; i < 40; i++) grime(g, x + rnd() * w, y + R(h * 0.55, h), R(6, 24), R(4, 9), R(0.35, 0.8));
    for (let i = 0; i < 9; i++) grime(g, x + (rnd() < 0.5 ? R(0, 12) : R(w - 12, w)), y + rnd() * h, R(8, 20), R(8, 14), 0.75);
    scratches(g, x, y, w, h, 80, false);
    for (let i = 0; i < 16; i++) blob(g, x + rnd() * w, y + rnd() * h, R(14, 38), R(8, 14), rnd() < 0.5 ? "126,116,94" : "54,40,24", R(0.45, 0.8));
    // top edge rubbed pale
    for (let px = x; px < x + w; px += 6) if (rnd() < 0.42)
      dabs(g, px, y + R(3, 8), 7, 2.5, 10, "160,194,216", 0.75, 0.6, 1.8);
  });
}

function paintPaleAndEdge(g) {
  clipTo(g, [256, 460, 68, 52], (x, y, w, h) => {
    g.fillStyle = "#8fb0c6"; g.fillRect(x, y, w, h);
    dabs(g, x + w / 2, y + h / 2, w / 2, h / 2, 170, "214,230,238", 0.7, 0.7, 2.5);
    dabs(g, x + w / 2, y + h / 2, w / 2, h / 2, 130, "56,88,118", 0.7, 0.6, 2);
    dabs(g, x + w / 2, y + h * 0.7, w / 2, h / 3, 40, "66,54,36", 0.6, 0.6, 2);
  });
  clipTo(g, [324, 460, 62, 52], (x, y, w, h) => {
    g.fillStyle = "rgba(196,218,200,0.9)"; g.fillRect(x, y, w, h);
    dabs(g, x + w / 2, y + h / 2, w / 2, h / 2, 60, "240,248,240", 0.8, 0.7, 2.4);
    dabs(g, x + w / 2, y + h / 2, w / 2, h / 2, 50, "100,122,102", 0.7, 0.6, 2);
  });
}

// glass: u runs from the closed end to the mouth, v round the tube
function paintGlass(g, reg, kind) {
  clipTo(g, reg, (x, y, w, h) => {
    g.clearRect(x, y, w, h);
    g.fillStyle = "rgba(178,194,186,0.17)"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 34; i++) blob(g, x + rnd() * w, y + rnd() * h, R(12, 40), R(6, 18), rnd() < 0.7 ? "206,208,194" : "140,134,106", R(0.08, 0.24));
    // heel and lip are thick
    const end = (x0, x1, a) => {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, `rgba(108,134,118,${a})`);
      gr.addColorStop(1, "rgba(108,134,118,0)");
      g.fillStyle = gr; g.fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0), h);
    };
    end(x, x + 30, 0.55);
    g.fillStyle = "rgba(116,142,128,0.5)"; g.fillRect(x + w - 6, y, 6, h);
    g.fillStyle = "rgba(225,238,228,0.45)"; g.fillRect(x + w - 8, y, 2.5, h);
    // soft glints along the tube, fading out at both ends
    for (const [fv, a, th] of [[0.1, 0.5, 5], [0.36, 0.22, 3], [0.6, 0.42, 4], [0.85, 0.2, 3]]) {
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0.08, "rgba(240,248,244,0)");
      gr.addColorStop(R(0.4, 0.7), `rgba(240,248,244,${a})`);
      gr.addColorStop(0.95, "rgba(240,248,244,0)");
      g.fillStyle = gr; g.fillRect(x, y + fv * h - th / 2, w, th);
    }
    // old water lines, ragged, made of dabs
    const tide = (fu, rgb, a, spread) => {
      for (let v = 0; v <= h; v += 2.5)
        dabs(g, x + fu * w + Math.sin(v * 0.19 + fu * 9) * 3 + R(-1.5, 1.5), y + v, spread, 2.6, 7, rgb, a, 0.6, 1.7);
    };
    const runs = (fu, rgb, a, n) => {
      for (let i = 0; i < n; i++) {
        const v = y + rnd() * h, len = R(12, 46);
        for (let d = 0; d < len; d += 2.5)
          dabs(g, x + fu * w - d, v + Math.sin(d * 0.12) * 1.5, 2, 1.6, 4, rgb, a * (1 - d / len), 0.6, 1.5);
      }
    };
    if (kind === "brown") {
      blob(g, x + w * 0.18, y + h * 0.5, w * 0.22, h * 1.2, "136,92,44", 0.6);
      tide(0.3, "128,86,42", 0.6, 3);
      tide(0.62, "142,110,66", 0.55, 2.4);
      tide(0.76, "160,146,106", 0.42, 2);
      runs(0.62, "136,98,52", 0.6, 8);
      crack(g, x + w * 0.99, y + h * 0.3, Math.PI + 0.25, 44, "rgba(232,244,236,0.85)", "rgba(52,66,58,0.75)", 0.9);
    } else {
      blob(g, x + w * 0.22, y + h * 0.5, w * 0.3, h * 1.3, "96,128,70", 0.45);
      for (let i = 0; i < 60; i++) dabs(g, x + rnd() * w * 0.55, y + rnd() * h, 6, 3, 8, rnd() < 0.5 ? "62,94,32" : "118,142,56", 0.7, 0.6, 1.8);
      tide(0.66, "96,128,48", 0.85, 3);
      tide(0.74, "150,156,100", 0.45, 2);
      runs(0.66, "104,136,70", 0.65, 7);
    }
    // wiped streaks in the dust
    for (let i = 0; i < 10; i++) blob(g, x + R(0.35, 0.95) * w, y + rnd() * h, R(14, 30), R(1.5, 4), "218,216,198", R(0.15, 0.35));
  });
}

// dried green crust: u runs up from the bottom of the tube, v round it
function paintCrust(g) {
  clipTo(g, REG.crust, (x, y, w, h) => {
    g.clearRect(x, y, w, h);
    const top = v => x + w * 0.69 + Math.sin(v * 0.12) * 12 + Math.sin(v * 0.36) * 6;
    g.fillStyle = "#44701f";
    g.beginPath(); g.moveTo(x, y);
    for (let v = 0; v <= h; v += 4) g.lineTo(top(v) + R(-6, 6), y + v);
    g.lineTo(x, y + h); g.fill();
    // it thins into ragged islands, and leaves a tide ring near its top
    for (let i = 0; i < 90; i++) {
      const v = rnd() * h;
      dabs(g, top(v) + Math.pow(rnd(), 1.5) * 34, y + v, 6, 4, 9, rnd() < 0.5 ? "74,112,36" : "128,150,60", 1, 0.9, 2.6);
    }
    for (let v = 0; v < h; v += 2.5)
      dabs(g, x + w - 24 + Math.sin(v * 0.15) * 4, y + v, 4, 2.5, 9, rnd() < 0.4 ? "146,170,76" : "66,104,32", 1, 0.9, 2.1);
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 46; i++) blob(g, x + rnd() * w, y + rnd() * h, R(6, 20), R(4, 12), rnd() < 0.55 ? "24,42,10" : "142,172,70", R(0.45, 0.85));
    blob(g, x, y + h / 2, w * 0.42, h * 2, "34,40,18", 0.85);
    dabs(g, x + w / 2, y + h / 2, w / 2, h * 0.7, 800, "30,42,20", 0.75, 0.6, 1.8);
    dabs(g, x + w * 0.4, y + h / 2, w * 0.45, h * 0.7, 420, "190,206,140", 0.75, 0.5, 1.7);
    dabs(g, x + w * 0.66, y + h / 2, 14, h * 0.7, 220, "206,214,170", 0.9, 0.7, 1.9);
    g.globalCompositeOperation = "source-over";
  });
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  paintGrid(g);
  paintWall(g, REG.wallL, WALL_L, -1);
  paintWall(g, REG.wallR, WALL_R, 1);
  paintRim(g);
  paintGlass(g, REG.glassA, "brown");
  paintGlass(g, REG.glassB, "green");
  paintCrust(g);
  paintPaleAndEdge(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
class Soup {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c, ua, ub, uc, normals) {
    let ns = normals;
    if (!ns) {
      const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
      ns = [n, n, n];
    }
    [a, b, c].forEach((v, i) => {
      this.p.push(v.x * MM, v.y * MM, v.z * MM);
      this.n.push(ns[i].x, ns[i].y, ns[i].z);
    });
    for (const u of [ua, ub, uc]) this.t.push(u[0] / S, 1 - u[1] / S);
  }
  quad(a, b, c, d, ua, ub, uc, ud, ns) {
    this.tri(a, b, c, ua, ub, uc, ns && [ns[0], ns[1], ns[2]]);
    this.tri(a, c, d, ua, uc, ud, ns && [ns[0], ns[2], ns[3]]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function gridSheet(soup, y, outline, mirrorX, mirrorZ, sag) {
  const [rx, ry, rw, rh] = REG.grid;
  const uv = ([x, z]) => [
    rx + (((mirrorX ? -x : x) + IX) / (2 * IX)) * rw,
    ry + (((mirrorZ ? -z : z) + GZ) / (2 * GZ)) * rh,
  ];
  const pts = outline.map(([x, z]) => new THREE.Vector2(x, -z));
  for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) {
    let [a, b, c] = f.map(i => outline[i]);
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
    if (up < 0) [b, c] = [c, b];
    const P = q => V(q[0], y + (sag ? sag(q[0], q[1]) : 0), q[1]);
    soup.tri(P(a), P(b), P(c), uv(a), uv(b), uv(c));
  }
}

// a long edge bar of a grid: chamfered outer top edge
function rimBar(soup, y, front, x0, x1, broken, shift) {
  const s = front ? 1 : -1;
  // section [z, y] going round: outer foot, outer shoulder, top outer, top inner, inner foot
  const sec = [[51, -4.6], [51, 0], [49.6, 1.6], [46.4, 1.6], [46.4, -4.6]];
  const vv = [28, 12, 4, 1, 22, 28];
  const jag = broken ? [-5, 1, 5, -1, -7] : [0, 0, 0, 0, 0];
  const at = (x, k) => V(x, y + sec[k][1], s * sec[k][0]);
  const u = x => REG.rim[0] + (((x + IX) / (2 * IX)) * 440 + shift);
  for (let k = 0; k < 5; k++) {
    const m = (k + 1) % 5;
    const a = at(x0, k), b = at(x1 + jag[k], k), c = at(x1 + jag[m], m), d = at(x0, m);
    const ua = [u(x0), REG.rim[1] + vv[k]], ub = [u(x1 + jag[k]), REG.rim[1] + vv[k]];
    const uc = [u(x1 + jag[m]), REG.rim[1] + vv[k + 1]], ud = [u(x0), REG.rim[1] + vv[k + 1]];
    if (front) soup.quad(a, b, c, d, ua, ub, uc, ud);
    else soup.quad(b, a, d, c, ub, ua, ud, uc);
  }
  if (broken) {
    const [px, py, pw, ph] = REG.pale;
    const P = k => at(x1 + jag[k], k);
    const U = k => [px + ((sec[k][0] - 46.4) / 4.6) * pw, py + ((1.6 - sec[k][1]) / 6.2) * ph];
    for (let k = 1; k < 4; k++) soup.tri(P(0), P(k + 1), P(k), U(0), U(k + 1), U(k));
  }
}

function endWall(soup, side, profile, reg) {
  const N = profile.length;
  // inset ring for the chamfer on the outer face
  const inset = profile.map((p, i) => {
    const a = profile[(i + N - 1) % N], b = profile[(i + 1) % N];
    const n = (u, v) => { const dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
    const n1 = n(a, p), n2 = n(p, b);
    const k = 1.6 / Math.max(0.45, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
  const P = (q, x) => V(side * x, q[1], -side * q[0]);
  const U = q => wallPx(reg, q[0], q[1]);
  const outer = inset.map(q => new THREE.Vector2(q[0], q[1]));
  for (const f of THREE.ShapeUtils.triangulateShape(outer, [])) {
    let [i, j, k] = f;
    const area = (inset[j][0] - inset[i][0]) * (inset[k][1] - inset[i][1]) - (inset[j][1] - inset[i][1]) * (inset[k][0] - inset[i][0]);
    if (area < 0) [j, k] = [k, j];
    soup.tri(P(inset[i], HX), P(inset[j], HX), P(inset[k], HX), U(inset[i]), U(inset[j]), U(inset[k]));
  }
  const full = profile.map(q => new THREE.Vector2(q[0], q[1]));
  for (const f of THREE.ShapeUtils.triangulateShape(full, [])) {
    let [i, j, k] = f;
    const area = (profile[j][0] - profile[i][0]) * (profile[k][1] - profile[i][1]) - (profile[j][1] - profile[i][1]) * (profile[k][0] - profile[i][0]);
    if (area > 0) [j, k] = [k, j];
    soup.tri(P(profile[i], IX), P(profile[j], IX), P(profile[k], IX), U(profile[i]), U(profile[j]), U(profile[k]));
  }
  let run = 0;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = profile[i], b = profile[j];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const snapped = side > 0 && BROKEN_EDGES.has(i);
    // chamfer
    soup.quad(P(a, HX - 1.4), P(b, HX - 1.4), P(inset[j], HX), P(inset[i], HX), U(a), U(b), U(inset[j]), U(inset[i]));
    // thickness
    let ua, ub, uc, ud;
    if (snapped) {
      const [px, py, pw, ph] = REG.pale;
      ua = [px, py]; ub = [px, py + ph]; uc = [px + pw, py + ph]; ud = [px + pw, py];
    } else {
      const u0 = 20 + run * 1.6, u1 = 20 + (run + len) * 1.6;
      ua = [u0 % 400, REG.rim[1] + 3]; ub = [u0 % 400, REG.rim[1] + 26];
      uc = [(u0 % 400) + (u1 - u0), REG.rim[1] + 26]; ud = [(u0 % 400) + (u1 - u0), REG.rim[1] + 3];
    }
    soup.quad(P(a, HX - 1.4), P(a, IX), P(b, IX), P(b, HX - 1.4), ua, ub, uc, ud);
    run += len;
  }
}

// a tube: rings from the closed end up its axis
function tube(soup, { sides, rings, matrix, reg, jag, spin = 0, uMax }) {
  const nm = new THREE.Matrix3().getNormalMatrix(matrix);
  const L = uMax;
  const ring = i => {
    const [r, y] = rings[i];
    const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)];
    const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
    const out = [];
    for (let k = 0; k <= sides; k++) {
      const t = (k / sides) * Math.PI * 2 + spin;
      const yy = y + (jag && i === rings.length - 1 ? jag[k % sides] : 0);
      const p = V(r * Math.sin(t), yy, r * Math.cos(t)).applyMatrix4(matrix);
      const n = i === 0 ? V(0, -1, 0) : V((dy / l) * Math.sin(t), -dr / l, (dy / l) * Math.cos(t));
      out.push({ p, n: n.applyMatrix3(nm).normalize(), u: [reg[0] + Math.min(1, yy / L) * reg[2], reg[1] + (k / sides) * reg[3]] });
    }
    return out;
  };
  let lo = ring(0);
  for (let i = 1; i < rings.length; i++) {
    const hi = ring(i);
    for (let k = 0; k < sides; k++) {
      const a = lo[k], b = lo[k + 1], c = hi[k + 1], d = hi[k];
      if (i === 1) soup.tri(a.p, c.p, d.p, a.u, c.u, d.u, [a.n, c.n, d.n]);
      else soup.quad(a.p, b.p, c.p, d.p, a.u, b.u, c.u, d.u, [a.n, b.n, c.n, d.n]);
    }
    lo = hi;
  }
  return lo;
}

// stand a tube so it passes through the top grid at (x, z), leaning, its foot on height footY
function stance(x, z, leanX, leanZ, footY) {
  const dir = V(Math.tan(leanX), 1, Math.tan(leanZ)).normalize();
  const k = (GRID_Y.top - footY) / dir.y;
  const foot = V(x - dir.x * k, footY, z - dir.z * k);
  return new THREE.Matrix4().compose(foot, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), V(1, 1, 1));
}

export default function make() {
  seed = 7;
  const map = makeTexture();
  const solid = new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 0.1, metalness: 0 });
  const rack = new Soup(), tubes = new Soup();

  endWall(rack, -1, WALL_L, REG.wallL);
  endWall(rack, 1, WALL_R, REG.wallR);

  const full = [[-IX, -GZ], [IX, -GZ], [IX, GZ], [-IX, GZ]];
  gridSheet(rack, GRID_Y.bottom, full, false, true);
  gridSheet(rack, GRID_Y.middle, full, true, false);
  // the top sheet has lost the front right corner with the wall
  gridSheet(rack, GRID_Y.top, [[-IX, -GZ], [IX, -GZ], [IX, 21], [106, 23], [103, 34], [88, 31], [82, 43], [70, 50], [-IX, GZ]], false, false);

  let shift = 0;
  for (const y of [GRID_Y.bottom, GRID_Y.middle, GRID_Y.top]) {
    rimBar(rack, y, false, -IX, IX, false, shift);
    if (y === GRID_Y.top) rimBar(rack, y, true, -IX, 70, true, 40);
    else rimBar(rack, y, true, -IX, IX, false, 62 - shift);
    shift += 28;
  }

  // ---- the three tubes ----
  const RT = 9, L = 150;
  const whole = [[0, 0], [6.4, 2.6], [RT, RT], [RT, L - 4], [RT + 1.7, L - 1], [RT - 0.7, L]];
  // 1: whole, leaning
  tube(tubes, { sides: 10, rings: whole, matrix: stance(holeX(2), holeZ(2), -0.27, 0.07, 9.8), reg: REG.glassA, spin: -0.7, uMax: L });
  // 2: dried green crust, nearly upright
  const m2 = stance(holeX(6), holeZ(1), 0.035, -0.03, 9.8);
  tube(tubes, { sides: 10, rings: whole, matrix: m2, reg: REG.glassB, spin: 0.4, uMax: L });
  // 3: snapped off jagged
  const jag = [3, -8, -3, 15, 1, -10, -5, 7, -2, -12];
  const m3 = stance(holeX(9), holeZ(2), 0.09, 0.05, 9.8);
  const snapped = [[0, 0], [6.4, 2.6], [RT, RT], [RT, 98]];
  const spin3 = 0.2;
  const top = tube(tubes, { sides: 10, rings: snapped, matrix: m3, reg: REG.glassA, jag, spin: spin3, uMax: L });
  // the broken edge: a thin pale strip showing the wall's thickness
  const inner = [];
  for (let k = 0; k <= 10; k++) {
    const t = (k / 10) * Math.PI * 2 + spin3;
    inner.push(V((RT - 1.4) * Math.sin(t), 98 + jag[k % 10] - 1.1, (RT - 1.4) * Math.cos(t)).applyMatrix4(m3));
  }
  const [ex, ey, ew, eh] = REG.edge;
  for (let k = 0; k < 10; k++)
    tubes.quad(top[k].p, top[k + 1].p, inner[k + 1], inner[k],
      [ex, ey], [ex + ew, ey], [ex + ew, ey + eh], [ex, ey + eh]);

  // crust inside tube 2: a lumpy sleeve, its ragged top cut by the texture
  const CS = 9, H = 90;
  const crust = [[0, 1.2, 0], [5.6, 3.4, 0.04], [7.9, 9.5, 0.1], [6.8, 30, 0.33], [7.7, 60, 0.67], [8.2, H, 1]];
  const cr = crust.map(([r, y, v], i) => {
    const out = [];
    for (let k = 0; k <= CS; k++) {
      const t = (k / CS) * Math.PI * 2;
      const lump = i && i < 5 ? [0, -1, 0.3, -0.5, 0.4, -1.3, 0.1, -0.2, -0.8][(k % CS + i * 2) % CS] : 0;
      const rr = i ? r + lump * 0.8 : 0;
      out.push({
        p: V(rr * Math.sin(t), y, rr * Math.cos(t)).applyMatrix4(m2),
        u: [REG.crust[0] + v * (REG.crust[2] - 1), REG.crust[1] + (k / CS) * REG.crust[3]],
      });
    }
    return out;
  });
  for (let i = 1; i < cr.length; i++) for (let k = 0; k < CS; k++) {
    const a = cr[i - 1][k], b = cr[i - 1][k + 1], c = cr[i][k + 1], d = cr[i][k];
    if (i === 1) rack.tri(a.p, c.p, d.p, a.u, c.u, d.u);
    else rack.quad(a.p, b.p, c.p, d.p, a.u, b.u, c.u, d.u);
  }

  const group = new THREE.Group();
  group.name = "test tube rack";
  const body = new THREE.Mesh(rack.geometry(), solid);
  body.name = "rack";
  const glassware = new THREE.Mesh(tubes.geometry(), glass);
  glassware.name = "tubes";
  group.add(body, glassware);
  return group;
}
