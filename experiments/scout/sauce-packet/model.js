import * as THREE from "three";

// Sauce packet, torn open and squeezed flat. Lies on the ground, long side along X,
// print up. Metres. Torn mouth at +X, crimped seal at -X.
const MM = 0.001;

// ---- deterministic noise ----
function rnd(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

// ---- texture: top print in canvas y 0..358, foil back in y 368..512 ----
function drawTexture() {
  const W = 512, H = 512, PH = 358;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#777"; g.fillRect(0, 0, W, H);

  // --- print side ---
  const grad = g.createLinearGradient(0, 0, 0, PH);
  grad.addColorStop(0, "#c2271d"); grad.addColorStop(1, "#a41b16");
  g.fillStyle = grad; g.fillRect(0, 0, W, PH);
  // yellow band across the middle
  g.fillStyle = "#e9b824";
  g.fillRect(40, 118, 410, 124);
  g.fillStyle = "#c99a14";
  g.fillRect(40, 118, 410, 5); g.fillRect(40, 237, 410, 5);
  // tomato mark, left of the band
  g.fillStyle = "#c2271d";
  g.beginPath(); g.arc(88, 180, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#3f7a2a";
  g.beginPath(); g.moveTo(88, 143); g.lineTo(100, 156); g.lineTo(88, 152); g.lineTo(76, 156); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,0.28)";
  g.beginPath(); g.ellipse(76, 172, 9, 14, 0.5, 0, Math.PI * 2); g.fill();
  // words (invented)
  g.fillStyle = "#7d1511";
  g.font = "bold 50px Arial, Helvetica, sans-serif";
  g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.fillText("RED SAUCE", 138, 190);
  g.font = "bold 22px Arial, Helvetica, sans-serif";
  g.fillStyle = "#7d1511";
  g.fillText("SMOKY & MILD", 140, 222);
  g.fillStyle = "#f3e6cf";
  g.font = "bold 30px Arial, Helvetica, sans-serif";
  g.fillText("PENNYWELL", 70, 84);
  g.font = "20px Arial, Helvetica, sans-serif";
  g.fillText("NET WT 9 g (1/3 oz)", 70, 296);
  g.fillText("BEST BY 06 2031", 300, 296);
  // wavy white edge below
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 5;
  g.beginPath();
  for (let x = 40; x <= 470; x += 6) { const y = 322 + Math.sin(x * 0.08) * 6; x === 40 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();

  // crimp hatching at both ends (u ends)
  const hatch = (x0, x1, y0, y1) => {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip();
    g.fillStyle = "rgba(60,10,8,0.16)"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = "rgba(255,230,220,0.38)"; g.lineWidth = 1.6;
    for (let k = -80; k < 200; k += 7) { g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x0 + k + (y1 - y0) * 0.5, y1); g.stroke(); }
    g.strokeStyle = "rgba(40,5,5,0.35)";
    for (let k = -80; k < 200; k += 7) { g.beginPath(); g.moveTo(x0 + k + 3, y0); g.lineTo(x0 + k + 3 - (y1 - y0) * 0.5, y1); g.stroke(); }
    g.restore();
  };
  hatch(0, 34, 0, PH);
  // the torn end: print stops ragged, bare silver-white film at the edge
  // torn end: print runs on to a ragged pale edge
  g.fillStyle = "rgba(238,232,222,0.9)";
  g.beginPath(); g.moveTo(W, 0);
  for (let y = 0; y <= PH; y += 11) g.lineTo(494 + rnd(y * 0.37) * 18 - 6, y);
  g.lineTo(W, PH); g.closePath(); g.fill();

  // wear: scuffs, dirt, stains
  for (let i = 0; i < 70; i++) {
    const x = rnd(i) * W, y = rnd(i + 90) * PH, l = 10 + rnd(i + 5) * 40, a = rnd(i + 9) * Math.PI;
    g.strokeStyle = "rgba(240,225,210," + (0.1 + rnd(i + 3) * 0.2) + ")"; g.lineWidth = 1 + rnd(i + 7) * 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // dried sauce smear near the torn end, brown-red
  const sm = g.createRadialGradient(430, 190, 8, 430, 190, 110);
  sm.addColorStop(0, "rgba(70,18,10,0.85)"); sm.addColorStop(0.6, "rgba(90,25,14,0.5)"); sm.addColorStop(1, "rgba(90,25,14,0)");
  g.fillStyle = sm; g.fillRect(300, 60, 212, 260);
  // grime blotches
  for (let i = 0; i < 18; i++) {
    const x = rnd(i + 200) * W, y = rnd(i + 230) * PH, r = 20 + rnd(i + 260) * 50;
    const b = g.createRadialGradient(x, y, 2, x, y, r);
    b.addColorStop(0, "rgba(50,40,30,0.22)"); b.addColorStop(1, "rgba(50,40,30,0)");
    g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // stress-whitening creases from the squeeze
  g.strokeStyle = "rgba(245,230,220,0.55)"; g.lineWidth = 2.2;
  [[150, 0, 190, PH], [260, 10, 230, PH - 20], [340, 0, 380, 150]].forEach(([a, b, cc, d]) => {
    g.beginPath(); g.moveTo(a, b); g.lineTo(cc, d); g.stroke();
  });
  // edges darker, side seals
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, 0, W, 12); g.fillRect(0, PH - 12, W, 12);

  // --- foil back (canvas y 368..512) ---
  const fg = g.createLinearGradient(0, 368, 0, 512);
  fg.addColorStop(0, "#c4c8cc"); fg.addColorStop(0.5, "#a9aeb3"); fg.addColorStop(1, "#bfc3c7");
  g.fillStyle = fg; g.fillRect(0, PH, W, H - PH);
  for (let i = 0; i < 120; i++) {
    const x = rnd(i + 400) * W, y = 368 + rnd(i + 440) * 144, l = 8 + rnd(i + 470) * 30, a = rnd(i + 500) * Math.PI;
    g.strokeStyle = rnd(i + 520) < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(60,65,70,0.3)"; g.lineWidth = 1 + rnd(i + 540) * 1.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5); g.stroke();
  }
  hatch(0, 34, PH + 8, H);
  // red sauce residue on the foil at the mouth
  const rs = g.createRadialGradient(470, 445, 4, 470, 445, 90);
  rs.addColorStop(0, "rgba(110,30,18,0.8)"); rs.addColorStop(1, "rgba(110,30,18,0)");
  g.fillStyle = rs; g.fillRect(360, 368, 152, 144);
  g.fillStyle = "rgba(50,45,40,0.22)"; g.fillRect(120, 440, 140, 30);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry ----
// 13 rows across (z), columns along x. Two surfaces (top, bottom) sharing the grid.
const ROWS = 13;
const HALF_W = 22.5;
const COLS = [-32.5, -28.5, -13.5, 2, 18]; // crimp outer, crimp inner, body...
function zOf(k) { return -HALF_W + (k * 2 * HALF_W) / (ROWS - 1); }

function build() {
  const pos = [], uv = [], idx = [];
  const vtx = (x, y, z, topSide) => {
    // x,y,z in mm. Add a gentle bend of the whole packet in plan.
    pos.push(x * MM, y * MM, z * MM);
    const u = (x + 32.5) / 65;
    const v = topSide ? 0.30 + 0.70 * ((HALF_W - z) / 45) : 0.28 * ((z + HALF_W) / 45);
    uv.push(Math.min(Math.max(u, 0), 1), v);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c, up) => {
    // orient so normal points up (top) or down (bottom)
    const A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], B = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]], C = [pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]];
    const ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
    const wantUp = up ? 1 : -1;
    if (ny * wantUp >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };

  // thickness (mm) of the squeezed packet at x,z
  const thick = (x, z) => {
    const edge = Math.min(1, Math.max(0, (HALF_W - Math.abs(z)) / 9)); // 0 at side seal, 1 inside
    const prof = edge * edge * (3 - 2 * edge);
    // sauce left behind sits a little off the torn end; thin toward both ends
    const body = Math.exp(-Math.pow((x - 0) / 17, 2));
    return 0.5 + 2.7 * prof * body;
  };
  // plan warp: narrower and bunched toward the mouth, slight curve
  const warpZ = (x, z) => {
    const t = (x + 32.5) / 65;
    const w = 1 - 0.06 * t * t - 0.03 * Math.sin(t * 6);
    return z * w + 2.2 * Math.sin(t * Math.PI) - 0.8;
  };
  const wrinkle = (x, z) => 0.38 * Math.sin(x * 0.42 + z * 0.33) * Math.exp(-Math.pow((x + 5) / 24, 2));

  const grid = (topSide) => {
    const sl = [];
    // crimp outer and inner columns: zigzag ridges
    for (let c = 0; c < 2; c++) {
      const col = [];
      for (let k = 0; k < ROWS; k++) {
        const x = COLS[c];
        const z = warpZ(x, zOf(k));
        const zig = 0.32 * (k % 2 ? 1 : -1) * (c === 0 ? 1 : 0.7);
        const base = 0.35 + 0.32 + zig;
        const h = 0.5;
        col.push(vtx(x, topSide ? base + h : base, z, topSide));
      }
      sl.push(col);
    }
    // body columns
    for (let c = 2; c < COLS.length; c++) {
      const col = [];
      for (let k = 0; k < ROWS; k++) {
        const x = COLS[c];
        const z = warpZ(x, zOf(k));
        const th = thick(x, zOf(k));
        const w = wrinkle(x, zOf(k));
        const lift = 0.3 + (c === COLS.length - 1 ? 0.3 : 0);
        const yb = lift + w * 0.5;
        col.push(vtx(x, topSide ? yb + th + w : yb, z, topSide));
      }
      sl.push(col);
    }
    // torn fringe, ragged outer edge. Bottom film tears shorter than the top.
    const fr = [];
    for (let k = 0; k < ROWS; k++) {
      const jag = rnd(k * 3.1 + 5) - 0.5;
      const notch = Math.exp(-Math.pow((k - 9) / 1.1, 2)); // a deep nick where the tear started
      let x;
      if (topSide) x = 31 + 1.5 * (k % 2 ? 1 : 0.2) + jag * 2.2 - notch * 2.5;
      else x = 27.2 + 2.0 * (k % 2 ? 1 : 0.3) + jag * 3.0 - notch * 1.5;
      const z = warpZ(x, zOf(k));
      const th = 0.9 + 0.7 * Math.exp(-Math.pow((k - 5) / 3.2, 2)); // the mouth stands slightly open
      const yb = topSide ? 0.5 : 0.1;
      const open = topSide ? th + 0.9 + 0.5 * Math.exp(-Math.pow((k - 3) / 2.0, 2)) : 0;
      // top film curls up at the outer edge
      const curl = topSide ? 0.6 + 0.9 * Math.exp(-Math.pow((k - 2.5) / 1.6, 2)) : 0;
      fr.push(vtx(x, yb + (topSide ? open + curl : 0), z, topSide));
    }
    sl.push(fr);

    // stitch: columns pair by pair, quads over rows
    for (let c = 0; c < sl.length - 1; c++) {
      for (let k = 0; k < ROWS - 1; k++) {
        const a = sl[c][k], b = sl[c][k + 1], d = sl[c + 1][k], e = sl[c + 1][k + 1];
        tri(a, b, d, topSide);
        tri(b, e, d, topSide);
      }
    }
    return sl;
  };
  const top = grid(true);
  const bot = grid(false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  const geo = build();
  // centre on origin: x/z middle, bottom on the ground
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.computeBoundingBox();
  const mat = new THREE.MeshStandardMaterial({
    map: drawTexture(),
    roughness: 0.42,
    metalness: 0.15,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "sauce packet";
  group.add(mesh);
  return group;
}
