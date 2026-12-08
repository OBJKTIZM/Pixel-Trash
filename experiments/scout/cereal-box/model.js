import * as THREE from "three";

// Cereal box, 20 x 30 x 7 cm. Front faces +Z. Top flap torn open and bent
// outward, plastic liner crinkled out of the gap, lower right corner crushed.

const W = 0.20, H = 0.30, D = 0.07;
const hx = W / 2, hz = D / 2;

function rng(seed) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// ---- texture atlas (512 x 512) -------------------------------------------
const FR = [0, 0, 216, 324];      // front
const BK = [216, 0, 216, 324];    // back
const SD = [432, 0, 75, 324];     // sides
const KR = [4, 344, 52, 52];      // bare cardboard
const DK = [74, 344, 52, 52];     // dark inside
const LN = [144, 344, 112, 52];   // plastic liner
const TP = [270, 340, 230, 60];   // printed top flap

function speckle(g, r, x, y, w, h, n, alpha) {
  for (let k = 0; k < n; k++) {
    const dark = r() < 0.6;
    g.fillStyle = dark ? `rgba(40,25,10,${alpha * r()})` : `rgba(255,250,235,${alpha * r()})`;
    g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 1.5);
  }
}

function fitText(g, text, font, maxW) {
  let size = 60;
  do { g.font = font.replace("#", size); size -= 1; } while (g.measureText(text).width > maxW && size > 8);
}

function ring(g, x, y, r, c1, c2) {
  g.fillStyle = c1; g.strokeStyle = c2; g.lineWidth = 1.5;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#fbf3dc";
  g.beginPath(); g.arc(x, y, r * 0.38, 0, 7); g.fill(); g.stroke();
}

function paintFront(g, r) {
  g.save();
  g.beginPath(); g.rect(...FR); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, 324);
  bg.addColorStop(0, "#f6cb3a"); bg.addColorStop(1, "#e8951c");
  g.fillStyle = bg; g.fillRect(...FR);
  // sunburst
  g.save(); g.translate(108, 215);
  for (let k = 0; k < 22; k++) {
    g.rotate(Math.PI * 2 / 22);
    g.fillStyle = "rgba(255,240,150,0.28)";
    g.beginPath(); g.moveTo(0, 0); g.lineTo(420, -22); g.lineTo(420, 22); g.fill();
  }
  g.restore();
  // top band
  g.fillStyle = "#1f4f93"; g.fillRect(0, 0, 216, 24);
  g.fillStyle = "#fff"; g.font = "bold 11px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("HONEY  OAT  RINGS", 108, 16);
  // title
  g.textAlign = "center"; g.lineJoin = "round";
  fitText(g, "MOON-O'S", "900 #px Impact, 'Arial Black', sans-serif", 196);
  g.lineWidth = 11; g.strokeStyle = "#1b2a55"; g.strokeText("MOON-O'S", 108, 80);
  g.lineWidth = 6; g.strokeStyle = "#fff"; g.strokeText("MOON-O'S", 108, 80);
  g.fillStyle = "#e5301d"; g.fillText("MOON-O'S", 108, 80);
  // ribbon
  g.fillStyle = "#1f4f93"; g.fillRect(10, 94, 196, 20);
  g.fillStyle = "#ffe27a"; g.font = "bold 12px Arial, sans-serif";
  g.fillText("CRUNCHY HONEY OATS", 108, 108);
  // starburst
  g.save(); g.translate(40, 150); g.rotate(-0.2);
  g.fillStyle = "#d3281a"; g.strokeStyle = "#fff"; g.lineWidth = 2;
  g.beginPath();
  for (let k = 0; k < 24; k++) {
    const a = k * Math.PI / 12, rr = k % 2 ? 22 : 31;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#fff6c0"; g.font = "900 17px Impact, 'Arial Black', sans-serif";
  g.fillText("NEW!", 0, 3); g.font = "bold 8px Arial, sans-serif"; g.fillText("MORE OATS", 0, 14);
  g.restore();
  // bowl of rings
  const mound = [[70,200],[92,198],[114,198],[136,200],[81,186],[103,184],[125,186],[92,172],[114,172],[103,160],
                 [60,205],[148,205]];
  mound.forEach(([x, y], k) => ring(g, 14 + x - 10 + (k % 3), y + 6, 10, k % 2 ? "#e0a03f" : "#d58f2f", "#8a5217"));
  g.fillStyle = "#f4efe0"; g.strokeStyle = "#2a3a6a"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(50, 212); g.bezierCurveTo(54, 270, 90, 284, 108, 284);
  g.bezierCurveTo(126, 284, 162, 270, 166, 212); g.ellipse(108, 212, 58, 11, 0, 0, Math.PI, true);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#2f66b8"; g.fillRect(52, 232, 112, 9);
  g.fillStyle = "#e5301d"; g.fillRect(52, 244, 112, 5);
  g.fillStyle = "#fbf6e8"; g.beginPath(); g.ellipse(108, 212, 58, 11, 0, 0, 7); g.fill(); g.stroke();
  // loose rings
  ring(g, 28, 268, 10, "#dca040", "#8a5217"); ring(g, 190, 262, 10, "#d58f2f", "#8a5217");
  ring(g, 176, 285, 8, "#e0a03f", "#8a5217");
  // bottom strip
  g.fillStyle = "#1f4f93"; g.fillRect(0, 298, 216, 26);
  g.fillStyle = "#fff"; g.font = "bold 9px Arial, sans-serif";
  g.fillText("NET WT 14 OZ (397 g)  -  12 VITAMINS & IRON", 108, 314);

  // weathering
  g.fillStyle = "rgba(120,100,70,0.13)"; g.fillRect(...FR);
  const fade = g.createLinearGradient(0, 0, 0, 130);
  fade.addColorStop(0, "rgba(255,245,215,0.30)"); fade.addColorStop(1, "rgba(255,245,215,0)");
  g.fillStyle = fade; g.fillRect(0, 0, 216, 130);
  const dirt = g.createLinearGradient(0, 180, 0, 324);
  dirt.addColorStop(0, "rgba(70,50,30,0)"); dirt.addColorStop(1, "rgba(60,42,25,0.55)");
  g.fillStyle = dirt; g.fillRect(0, 180, 216, 144);
  // water stain
  const ws = g.createRadialGradient(150, 140, 4, 150, 140, 55);
  ws.addColorStop(0, "rgba(110,80,40,0.06)"); ws.addColorStop(0.8, "rgba(110,80,40,0.16)"); ws.addColorStop(1, "rgba(110,80,40,0)");
  g.fillStyle = ws; g.beginPath(); g.ellipse(150, 140, 48, 62, 0.4, 0, 7); g.fill();
  // crushed corner smear and bare paper where print cracked
  const sm = g.createRadialGradient(190, 284, 2, 190, 284, 44);
  sm.addColorStop(0, "rgba(35,22,10,0.60)"); sm.addColorStop(1, "rgba(35,22,10,0)");
  g.fillStyle = sm; g.fillRect(140, 240, 76, 84);
  g.strokeStyle = "rgba(245,235,215,0.8)"; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(166, 322); g.lineTo(186, 296); g.lineTo(178, 280); g.lineTo(206, 262); g.stroke();
  g.beginPath(); g.moveTo(196, 324); g.lineTo(204, 300); g.stroke();
  // horizontal crease
  const cy = 324 * (1 - 0.11 / 0.3);
  g.strokeStyle = "rgba(255,240,200,0.45)"; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, cy); g.lineTo(216, cy + 2); g.stroke();
  g.strokeStyle = "rgba(60,40,20,0.25)";
  g.beginPath(); g.moveTo(0, cy + 2); g.lineTo(216, cy + 4); g.stroke();
  // scuffs
  for (let k = 0; k < 45; k++) {
    const x = r() * 216, y = r() * 324;
    g.strokeStyle = r() < 0.55 ? "rgba(255,248,225,0.4)" : "rgba(50,30,15,0.28)";
    g.lineWidth = 0.8 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 26, y + (r() - 0.5) * 12); g.stroke();
  }
  speckle(g, r, 0, 0, 216, 324, 1400, 0.16);
  // worn edges
  g.strokeStyle = "rgba(240,228,195,0.55)"; g.lineWidth = 4;
  g.strokeRect(0, 0, 216, 324);
  g.restore();
}

function paintBack(g, r) {
  g.save();
  g.beginPath(); g.rect(...BK); g.clip();
  g.translate(BK[0], BK[1]);
  g.fillStyle = "#efe2bd"; g.fillRect(0, 0, 216, 324);
  g.fillStyle = "#1f4f93"; g.fillRect(0, 0, 216, 30);
  g.fillStyle = "#ffe27a"; g.font = "900 20px Impact, 'Arial Black', sans-serif"; g.textAlign = "center";
  g.fillText("MOON-O'S", 108, 23);
  // maze box
  g.fillStyle = "#fff6d8"; g.strokeStyle = "#1f4f93"; g.lineWidth = 3;
  g.fillRect(12, 42, 192, 96); g.strokeRect(12, 42, 192, 96);
  g.strokeStyle = "#d3281a"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(22, 124); g.lineTo(22, 52); g.lineTo(60, 52); g.lineTo(60, 100); g.lineTo(96, 100);
  g.lineTo(96, 58); g.lineTo(140, 58); g.lineTo(140, 120); g.lineTo(184, 120); g.lineTo(184, 70); g.stroke();
  g.fillStyle = "#1f4f93"; g.font = "bold 10px Arial, sans-serif";
  g.fillText("HELP THE RING FIND THE BOWL!", 108, 134);
  // nutrition box
  g.fillStyle = "#fff"; g.fillRect(12, 150, 96, 118);
  g.strokeStyle = "#111"; g.lineWidth = 2; g.strokeRect(12, 150, 96, 118);
  g.fillStyle = "#111"; g.textAlign = "left"; g.font = "900 13px Impact, 'Arial Black', sans-serif";
  g.fillText("Nutrition", 17, 166);
  g.fillRect(14, 172, 92, 5);
  for (let k = 0; k < 10; k++) { g.fillStyle = "#333"; g.fillRect(17, 184 + k * 8, 30 + r() * 40, 2); g.fillRect(84, 184 + k * 8, 18, 2); }
  // text lines
  for (let k = 0; k < 11; k++) { g.fillStyle = "#6a5a3e"; g.fillRect(118, 152 + k * 10, 70 + r() * 18, 3); }
  g.fillStyle = "#1f4f93"; g.fillRect(118, 266, 86, 3);
  // barcode
  g.fillStyle = "#fff"; g.fillRect(124, 276, 80, 38);
  g.fillStyle = "#111";
  for (let k = 0; k < 34; k++) g.fillRect(128 + k * 2.2, 280, 0.8 + r() * 1.4, 26);
  g.font = "bold 7px Arial"; g.fillText("0 48213 55170 2", 130, 312);
  // strip + small print
  g.fillStyle = "#1f4f93"; g.fillRect(0, 298, 108, 26);
  g.fillStyle = "#fff"; g.font = "bold 8px Arial, sans-serif";
  g.fillText("BEST BEFORE SEE TOP", 10, 314);
  // weathering
  g.fillStyle = "rgba(110,90,60,0.16)"; g.fillRect(0, 0, 216, 324);
  const dirt = g.createLinearGradient(0, 200, 0, 324);
  dirt.addColorStop(0, "rgba(70,50,30,0)"); dirt.addColorStop(1, "rgba(60,42,25,0.5)");
  g.fillStyle = dirt; g.fillRect(0, 200, 216, 124);
  const ws = g.createRadialGradient(60, 80, 4, 60, 80, 70);
  ws.addColorStop(0, "rgba(110,80,40,0.05)"); ws.addColorStop(0.85, "rgba(110,80,40,0.25)"); ws.addColorStop(1, "rgba(110,80,40,0)");
  g.fillStyle = ws; g.fillRect(0, 0, 216, 200);
  // glue seam
  g.strokeStyle = "rgba(90,60,30,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(14, 0); g.lineTo(14, 324); g.stroke();
  for (let k = 0; k < 30; k++) {
    const x = r() * 216, y = r() * 324;
    g.strokeStyle = r() < 0.5 ? "rgba(255,248,225,0.4)" : "rgba(50,30,15,0.25)"; g.lineWidth = 0.8 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 24, y + (r() - 0.5) * 10); g.stroke();
  }
  speckle(g, r, 0, 0, 216, 324, 1200, 0.15);
  g.restore();
}

function paintSide(g, r) {
  g.save();
  g.beginPath(); g.rect(...SD); g.clip();
  g.translate(SD[0], SD[1]);
  g.fillStyle = "#1f4f93"; g.fillRect(0, 0, 75, 324);
  g.fillStyle = "#f2bd2e"; g.fillRect(0, 0, 8, 324); g.fillRect(67, 0, 8, 324);
  // vertical title (reads bottom to top)
  g.save(); g.translate(40, 170); g.rotate(-Math.PI / 2); g.textAlign = "center";
  g.lineJoin = "round"; fitText(g, "MOON-O'S", "900 #px Impact, 'Arial Black', sans-serif", 190);
  g.lineWidth = 8; g.strokeStyle = "#0e1d44"; g.strokeText("MOON-O'S", 0, 14);
  g.fillStyle = "#ffe27a"; g.fillText("MOON-O'S", 0, 14);
  g.restore();
  ring(g, 38, 40, 14, "#e0a03f", "#8a5217"); ring(g, 38, 290, 14, "#d58f2f", "#8a5217");
  g.fillStyle = "#fff"; g.font = "bold 8px Arial"; g.textAlign = "center";
  g.fillText("HONEY OATS", 38, 64);
  g.fillStyle = "rgba(110,90,60,0.18)"; g.fillRect(0, 0, 75, 324);
  const dirt = g.createLinearGradient(0, 200, 0, 324);
  dirt.addColorStop(0, "rgba(70,50,30,0)"); dirt.addColorStop(1, "rgba(60,42,25,0.55)");
  g.fillStyle = dirt; g.fillRect(0, 200, 75, 124);
  for (let k = 0; k < 20; k++) {
    const x = r() * 75, y = r() * 324;
    g.strokeStyle = r() < 0.5 ? "rgba(255,248,225,0.4)" : "rgba(50,30,15,0.25)"; g.lineWidth = 0.8 + r();
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 20, y + (r() - 0.5) * 18); g.stroke();
  }
  speckle(g, r, 0, 0, 75, 324, 400, 0.15);
  g.restore();
}

function paintBits(g, r) {
  // bare cardboard
  g.fillStyle = "#b39577"; g.fillRect(...KR);
  speckle(g, r, KR[0], KR[1], KR[2], KR[3], 160, 0.25);
  g.strokeStyle = "rgba(60,40,20,0.08)"; g.lineWidth = 1;
  for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(KR[0], KR[1] + k * 9 + 2); g.lineTo(KR[0] + 52, KR[1] + k * 9 + 2); g.stroke(); }
  // dark inside
  g.fillStyle = "#2b2118"; g.fillRect(...DK);
  speckle(g, r, DK[0], DK[1], DK[2], DK[3], 60, 0.2);
  // liner
  const lg = g.createLinearGradient(LN[0], 0, LN[0] + LN[2], 0);
  lg.addColorStop(0, "#9aa1a8"); lg.addColorStop(0.3, "#d9dde0"); lg.addColorStop(0.55, "#8f979e");
  lg.addColorStop(0.8, "#cfd4d8"); lg.addColorStop(1, "#a2a9b0");
  g.fillStyle = lg; g.fillRect(...LN);
  g.strokeStyle = "rgba(60,70,80,0.45)"; g.lineWidth = 1;
  for (let k = 0; k < 14; k++) {
    const x = LN[0] + r() * LN[2];
    g.beginPath(); g.moveTo(x, LN[1]); g.lineTo(x + (r() - 0.5) * 14, LN[1] + LN[3]); g.stroke();
  }
  speckle(g, r, LN[0], LN[1], LN[2], LN[3], 120, 0.2);
  // printed flap
  g.save(); g.beginPath(); g.rect(...TP); g.clip(); g.translate(TP[0], TP[1]);
  g.fillStyle = "#efb82d"; g.fillRect(0, 0, 230, 60);
  g.fillStyle = "#1f4f93"; g.fillRect(0, 0, 230, 8); g.fillRect(0, 52, 230, 8);
  g.fillStyle = "#d3281a"; g.font = "900 22px Impact, 'Arial Black', sans-serif"; g.textAlign = "center";
  g.fillText("OPEN OTHER END", 115, 30);
  g.fillStyle = "#1f4f93"; g.font = "bold 9px Arial"; g.fillText("PUSH TAB IN TO CLOSE  -  TEAR HERE", 115, 46);
  g.strokeStyle = "#7a4a10"; g.setLineDash([4, 3]); g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(4, 12); g.lineTo(226, 12); g.stroke(); g.setLineDash([]);
  g.fillStyle = "rgba(110,90,60,0.2)"; g.fillRect(0, 0, 230, 60);
  speckle(g, r, 0, 0, 230, 60, 260, 0.2);
  g.restore();
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(11);
  g.fillStyle = "#a98355"; g.fillRect(0, 0, 512, 512);
  paintFront(g, r); paintBack(g, r); paintSide(g, r); paintBits(g, r);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry -------------------------------------------------------------
function uvIn(rect, fu, fv) {
  const m = 2;
  return [(rect[0] + m + fu * (rect[2] - 2 * m)) / 512, 1 - (rect[1] + m + (1 - fv) * (rect[3] - 2 * m)) / 512];
}

// front face grid; carries the bow, the crease, the dent and the crushed corner
const NX = 6, NY = 6;
function fp(i, j) {
  let x = -hx + i * (W / NX), y = j * (H / NY);
  let z = hz + 0.004 * (1 - (x / hx) ** 2) * (1 - 0.5 * ((y - 0.15) / 0.15) ** 2);
  z -= 0.017 * Math.exp(-(((x - 0.075) ** 2 + (y - 0.04) ** 2) / 0.045 ** 2));
  z -= 0.0025 * Math.exp(-(((y - 0.11) / 0.012) ** 2));
  if (i === 6 && j === 0) { x -= 0.012; y += 0.007; z -= 0.008; }
  if (i === 5 && j === 0) { y += 0.003; z -= 0.004; }
  if (i === 6 && j === 1) { x -= 0.004; z -= 0.003; }
  if (i === 0 && j === 6) { z += 0.003; y -= 0.003; }
  return [x, y, z];
}

export default function make() {
  const pos = [], uv = [], idx = [];

  function grid(nx, ny, P, U, flip) {
    const id = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      pos.push(...P(i, j)); uv.push(...U(i, j)); id.push(pos.length / 3 - 1);
    }
    const at = (i, j) => id[j * (nx + 1) + i];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
      if (!flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
  }
  // quad from four corners: p00, p10 (i direction), p01 (j direction)
  function quad(p00, p10, p01, rect, flip) {
    const p11 = [p10[0] + p01[0] - p00[0], p10[1] + p01[1] - p00[1], p10[2] + p01[2] - p00[2]];
    const c = [[p00, p01], [p10, p11]];
    grid(1, 1, (i, j) => c[i][j], (i, j) => uvIn(rect, i, j), flip);
  }

  // front
  grid(NX, NY, (i, j) => fp(i, j), (i, j) => uvIn(FR, i / NX, j / NY));
  // back (viewer's right is -x)
  grid(1, 1, (i, j) => [hx - i * W, j * H, -hz], (i, j) => uvIn(BK, i, j));
  // sides, 6 rows each, edge follows the crushed front
  grid(1, NY, (i, j) => (i === 0 ? fp(6, j) : [hx, j * H / NY, -hz]), (i, j) => uvIn(SD, i, j / NY));
  grid(1, NY, (i, j) => (i === 0 ? [-hx, j * H / NY, -hz] : fp(0, j)), (i, j) => uvIn(SD, i, j / NY));
  // bottom
  {
    const a = fp(0, 0), b = [-hx, 0, -hz], c = [hx, 0, -hz], d = fp(6, 0);
    const base = pos.length / 3;
    [a, b, c, d].forEach((p, k) => { pos.push(...p); uv.push(...uvIn(KR, k % 3 ? 1 : 0, k > 1 ? 1 : 0)); });
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  // top: back flap lying shut over the rear half, lip curled up in front
  grid(2, 1,
    (i, j) => [-hx + i * hx, H + 0.0006 + (j === 0 ? (i === 1 ? 0.004 : 0.0015) : 0), 0.004 - j * (hz + 0.004)],
    (i, j) => uvIn(TP, i / 2, j));
  // dark floor inside the opening
  quad([-hx + 0.0015, H - 0.035, -hz + 0.0015], [hx - 0.0015, H - 0.035, -hz + 0.0015],
       [-hx + 0.0015, H - 0.035, hz - 0.0015], DK, true);
  // inner faces of front wall and side walls
  quad([hx - 0.0015, H - 0.035, hz - 0.0013], [-hx + 0.0015, H - 0.035, hz - 0.0013],
       [hx - 0.0015, H, hz - 0.0013], KR);
  quad([-hx + 0.0013, H - 0.035, -hz + 0.0015], [-hx + 0.0013, H - 0.035, hz - 0.0015],
       [-hx + 0.0013, H, -hz + 0.0015], KR, true);
  quad([hx - 0.0013, H - 0.035, hz - 0.0015], [hx - 0.0013, H - 0.035, -hz + 0.0015],
       [hx - 0.0013, H, hz - 0.0015], KR, true);
  // small tucked side flaps
  quad([-hx + 0.0013, H, 0.004], [-hx + 0.0013, H, hz - 0.002], [-hx + 0.015, H - 0.02, 0.004], KR);
  quad([hx - 0.0013, H, hz - 0.002], [hx - 0.0013, H, 0.004], [hx - 0.015, H - 0.02, hz - 0.002], KR);

  // plastic liner: two crinkled sheets meeting along a ragged crest
  const cx = [-0.084, -0.056, -0.028, 0.0, 0.028, 0.056, 0.084];
  const cy = [0.010, 0.026, 0.014, 0.032, 0.018, 0.028, 0.008];
  const cz = [0.016, 0.012, 0.019, 0.014, 0.011, 0.018, 0.015];
  const by = H - 0.02;
  grid(6, 1, (i, j) => (j === 0 ? [cx[i] * 1.04, by, 0.028] : [cx[i], H + cy[i], cz[i]]),
       (i, j) => uvIn(LN, i / 6, j));
  grid(6, 1, (i, j) => (j === 0 ? [cx[i] * 1.04, by, 0.004] : [cx[i], H + cy[i], cz[i]]),
       (i, j) => uvIn(LN, i / 6, 0.5 + j * 0.5), true);

  // front flap, folded out past upright; same hinge as the wall top
  const L = 0.045, a = 100 * Math.PI / 180, fy = Math.sin(a), fz = -Math.cos(a);
  const tipY = [-0.012, -0.006, -0.002, 0.002, 0.000, -0.005, -0.011];
  const tipZ = [-0.014, -0.006, 0.000, 0.003, 0.004, 0.006, 0.012];
  const flapP = (i, j) => {
    const h = fp(i, 6), t = j / 2, f = j === 2 ? 1 : j === 1 ? 0.3 : 0;
    return [h[0], h[1] + fy * L * t + tipY[i] * f + (j === 1 && i === 3 ? 0.002 : 0),
            h[2] + fz * L * t + tipZ[i] * f + (j === 1 && i === 3 ? 0.004 : 0)];
  };
  grid(6, 2, flapP, (i, j) => uvIn(TP, i / 6, j / 2));       // printed face toward the viewer
  grid(6, 2, flapP, (i, j) => uvIn(KR, i / 6, j / 2), true); // bare inside face

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.88, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.name = "cereal-box";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
