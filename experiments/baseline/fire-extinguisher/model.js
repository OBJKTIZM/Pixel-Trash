import * as THREE from "three";

// Fire extinguisher, baseline: the detailed model in scout/ with as few triangles as still look the same at 2 m.
// Same painting code; only the mesh is new, plus three small swatches in the unused part of the atlas.

const W = 1024;
const H = 0.44; // body height used for the texture mapping
const R = 0.062; // body radius
const C = 2 * Math.PI * R; // circumference
const BODY_PX = 640; // body region of the atlas: y 0..640
const SX = W / C;
const SY = BODY_PX / H;

// swatch rects in px [x0,y0,x1,y1]
const SW = {
  rubber: [0, 660, 128, 788],
  steel: [128, 660, 256, 788],
  brass: [256, 660, 384, 788],
  gauge: [384, 660, 512, 788],
  paint: [512, 660, 640, 788],
  cap: [640, 660, 768, 788],
  mouth: [768, 660, 896, 788],
  bottom: [896, 660, 1024, 788],
};

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function text(g, s, x, y, size, color, align = "left", weight = "bold") {
  g.save();
  g.translate(x, y);
  g.scale(0.001, 0.001);
  g.font = `${weight} ${size * 1000}px Arial, Helvetica, sans-serif`;
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(s, 0, 0);
  g.restore();
}

function drawLabel(rand) {
  const lc = makeCanvas(W, BODY_PX);
  const g = lc.getContext("2d");
  g.setTransform(SX, 0, 0, SY, 0, 0);
  const lw = 0.116,
    lh = 0.185;
  const lx = C / 2 - lw / 2;
  const ly = 0.122;
  // card
  g.fillStyle = "#d9d1b6";
  g.fillRect(lx, ly, lw, lh);
  g.strokeStyle = "#1a1512";
  g.lineWidth = 0.0016;
  g.strokeRect(lx + 0.001, ly + 0.001, lw - 0.002, lh - 0.002);
  // header band
  g.fillStyle = "#8f1710";
  g.fillRect(lx + 0.002, ly + 0.002, lw - 0.004, 0.03);
  text(g, "FIRE", C / 2, ly + 0.016, 0.0125, "#eee4cc", "center");
  text(g, "EXTINGUISHER", C / 2, ly + 0.027, 0.0095, "#eee4cc", "center");
  // class symbols
  const cy = ly + 0.052;
  const cs = [-0.036, 0, 0.036];
  g.fillStyle = "#2f7a3a";
  g.beginPath();
  g.moveTo(C / 2 + cs[0], cy - 0.014);
  g.lineTo(C / 2 + cs[0] + 0.014, cy + 0.011);
  g.lineTo(C / 2 + cs[0] - 0.014, cy + 0.011);
  g.fill();
  g.fillStyle = "#b02018";
  g.fillRect(C / 2 + cs[1] - 0.012, cy - 0.012, 0.024, 0.024);
  g.fillStyle = "#2a52a0";
  g.beginPath();
  g.ellipse(C / 2 + cs[2], cy, 0.0125, 0.0125 , 0, 0, 7);
  g.fill();
  text(g, "A", C / 2 + cs[0], cy + 0.009, 0.0125, "#f4eedc", "center");
  text(g, "B", C / 2 + cs[1], cy + 0.0045, 0.0125, "#f4eedc", "center");
  text(g, "C", C / 2 + cs[2], cy + 0.0045, 0.0125, "#f4eedc", "center");
  // flame + ABC
  const fy = ly + 0.09;
  g.fillStyle = "#c8531a";
  g.beginPath();
  g.moveTo(lx + 0.028, fy - 0.022);
  g.bezierCurveTo(lx + 0.04, fy - 0.01, lx + 0.044, fy, lx + 0.036, fy + 0.012);
  g.bezierCurveTo(lx + 0.033, fy + 0.005, lx + 0.03, fy + 0.004, lx + 0.03, fy + 0.0);
  g.bezierCurveTo(lx + 0.028, fy + 0.008, lx + 0.02, fy + 0.012, lx + 0.02, fy + 0.0);
  g.bezierCurveTo(lx + 0.02, fy - 0.01, lx + 0.026, fy - 0.014, lx + 0.028, fy - 0.022);
  g.fill();
  text(g, "ABC", lx + 0.078, fy + 0.006, 0.026, "#1a1512", "center");
  text(g, "DRY CHEMICAL 5 LB", lx + 0.07, fy + 0.017, 0.0058, "#1a1512", "center");
  // four step panels
  const py = ly + 0.122;
  for (let i = 0; i < 4; i++) {
    const px = lx + 0.004 + i * 0.0285;
    g.fillStyle = "#efe9d2";
    g.fillRect(px, py, 0.0255, 0.034);
    g.strokeStyle = "#1a1512";
    g.lineWidth = 0.0009;
    g.strokeRect(px, py, 0.0255, 0.034);
    g.fillStyle = "#1a1512";
    text(g, String(i + 1), px + 0.0025, py + 0.0085, 0.0085, "#1a1512");
    g.lineWidth = 0.0014;
    g.beginPath();
    if (i === 0) {
      g.arc(px + 0.0128, py + 0.02, 0.005, 0, 7);
      g.moveTo(px + 0.0128, py + 0.025);
      g.lineTo(px + 0.0128, py + 0.031);
    } else if (i === 1) {
      g.moveTo(px + 0.005, py + 0.028);
      g.lineTo(px + 0.02, py + 0.018);
      g.lineTo(px + 0.02, py + 0.028);
      g.closePath();
    } else if (i === 2) {
      g.moveTo(px + 0.006, py + 0.016);
      g.lineTo(px + 0.019, py + 0.02);
      g.moveTo(px + 0.006, py + 0.028);
      g.lineTo(px + 0.019, py + 0.024);
    } else {
      g.arc(px + 0.0128, py + 0.014, 0.011, 0.5, 2.6);
    }
    g.stroke();
  }
  // fine print
  g.fillStyle = "#4a443c";
  for (let i = 0; i < 4; i++) {
    g.fillRect(lx + 0.006, ly + 0.163 + i * 0.0045, 0.104 - (i === 3 ? 0.04 : rand() * 0.02), 0.0018);
  }
  // inspection sticker
  g.fillStyle = "#d8b528";
  g.fillRect(lx + 0.088, ly + 0.17, 0.02, 0.011);

  // age: tone, grime at the bottom
  g.fillStyle = "rgba(110,90,55,0.22)";
  g.fillRect(lx, ly, lw, lh);
  const gr = g.createLinearGradient(0, ly, 0, ly + lh);
  gr.addColorStop(0, "rgba(40,30,20,0)");
  gr.addColorStop(1, "rgba(40,30,20,0.45)");
  g.fillStyle = gr;
  g.fillRect(lx, ly, lw, lh);

  // tears and peeled areas (cut out of the label)
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  const tear = (x, y, r, n) => {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.55 + rand() * 0.6);
      const px = x + Math.cos(a) * rr * 1.0;
      const py = y + Math.sin(a) * rr * 1.0;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.fill();
  };
  tear(lx + lw - 0.004, ly + 0.012, 0.016, 9); // top right corner
  tear(lx + 0.0, ly + 0.12, 0.014, 8); // left edge
  tear(lx + lw - 0.012, ly + lh - 0.004, 0.02, 10); // bottom right
  tear(lx + 0.03, ly + lh, 0.016, 8);
  tear(lx + 0.06, ly + 0.07, 0.006, 6); // pick hole
  for (let i = 0; i < 18; i++) tear(lx + rand() * lw, ly + rand() * lh, 0.0025 + rand() * 0.003, 6);
  g.globalCompositeOperation = "source-over";
  return lc;
}

function makeAtlas() {
  const rand = rng(7);
  const c = makeCanvas(W, W);
  const g = c.getContext("2d");
  g.fillStyle = "#333";
  g.fillRect(0, 0, W, W);

  // ---- body paint
  g.fillStyle = "#a5231b";
  g.fillRect(0, 0, W, BODY_PX);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(255,120,90,0.05)" : "rgba(60,0,0,0.08)";
    g.beginPath();
    g.ellipse(rand() * W, rand() * BODY_PX, 20 + rand() * 120, 10 + rand() * 60, rand() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.07)";
    g.fillRect(rand() * W, rand() * BODY_PX, 1 + rand() * 2, 1 + rand() * 2);
  }
  // foot: dark steel/plastic band, y 0..0.05
  const footTop = BODY_PX - 0.05 * SY;
  g.fillStyle = "#2b2622";
  g.fillRect(0, footTop, W, BODY_PX - footTop);
  // neck dark
  g.fillStyle = "#4a1410";
  g.fillRect(0, 0, W, BODY_PX - 0.325 * SY);
  g.fillStyle = "rgba(165,35,27,0.55)";
  g.fillRect(0, 0, W, BODY_PX - 0.325 * SY);

  // ---- label
  g.drawImage(drawLabel(rand), 0, 0);

  // ---- weathering over everything on the body
  // streaks from top
  for (let i = 0; i < 70; i++) {
    const x = rand() * W;
    const y0 = rand() * 300;
    const len = 60 + rand() * 300;
    const gg = g.createLinearGradient(0, y0, 0, y0 + len);
    gg.addColorStop(0, "rgba(30,15,10,0.0)");
    gg.addColorStop(0.2, "rgba(30,15,10,0.18)");
    gg.addColorStop(1, "rgba(30,15,10,0)");
    g.fillStyle = gg;
    g.fillRect(x, y0, 2 + rand() * 6, len);
  }
  // dust at the bottom
  const dust = g.createLinearGradient(0, 0, 0, BODY_PX);
  dust.addColorStop(0, "rgba(120,100,70,0.05)");
  dust.addColorStop(0.65, "rgba(120,100,70,0.1)");
  dust.addColorStop(1, "rgba(80,60,40,0.45)");
  g.fillStyle = dust;
  g.fillRect(0, 0, W, BODY_PX);
  // rust blotches, mostly low down
  const rustCols = ["#7a3b17", "#9a4e1c", "#5a2a12", "#6b3416"];
  for (let i = 0; i < 130; i++) {
    const low = rand() < 0.8;
    const y = low ? BODY_PX - rand() * rand() * 220 : rand() * BODY_PX;
    const x = rand() * W;
    g.fillStyle = rustCols[(rand() * 4) | 0];
    g.globalAlpha = 0.4 + rand() * 0.5;
    g.beginPath();
    const n = 7,
      r0 = 4 + rand() * (low ? 26 : 10);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283;
      const r = r0 * (0.5 + rand());
      g.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r);
    }
    g.fill();
  }
  g.globalAlpha = 1;
  // paint chips down to bare steel
  for (let i = 0; i < 40; i++) {
    const x = rand() * W,
      y = rand() * BODY_PX;
    const r0 = 2 + rand() * 7;
    g.fillStyle = "#4a2a1c";
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283;
      const r = r0 * (0.6 + rand() * 0.8);
      g.lineTo(x + Math.cos(a) * r * 1.4 + 1, y + Math.sin(a) * r + 1);
    }
    g.fill();
    g.fillStyle = rand() < 0.5 ? "#8a8c8c" : "#a06a40";
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * 6.283;
      const r = r0 * (0.4 + rand() * 0.6);
      g.lineTo(x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r);
    }
    g.fill();
  }
  // scratches
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = rand() < 0.7 ? "rgba(215,190,175,0.35)" : "rgba(30,10,5,0.4)";
    const x = rand() * W,
      y = rand() * BODY_PX;
    const a = rand() < 0.6 ? 1.2 + rand() * 0.6 : rand() * 3;
    const l = 15 + rand() * 70;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  // dent shading at the dent (around +X/+Z side, y ~0.19): a soft dark crescent on the texture
  {
    const ang = Math.atan2(0.8, 0.6); // direction of the dent, from +Z toward +X
    const xm = C / 2 + ang * R;
    const ym = BODY_PX - 0.19 * SY;
    const gg = g.createRadialGradient(xm * SX / SX, ym, 5, xm, ym, 90);
    gg.addColorStop(0, "rgba(20,0,0,0.0)");
    gg.addColorStop(0.7, "rgba(20,0,0,0.12)");
    gg.addColorStop(1, "rgba(20,0,0,0)");
    g.fillStyle = gg;
    g.fillRect(xm - 100, ym - 100, 200, 200);
  }

  // ---- swatches
  const sw = (r, base, noise) => {
    g.fillStyle = base;
    g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
    for (let i = 0; i < noise; i++) {
      g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.12)";
      g.fillRect(r[0] + rand() * 128, r[1] + rand() * 128, 1 + rand() * 3, 1 + rand() * 3);
    }
  };
  sw(SW.rubber, "#1d1d1e", 500);
  // rubber dust
  g.fillStyle = "rgba(110,100,85,0.18)";
  g.fillRect(SW.rubber[0], SW.rubber[1], 128, 128);
  sw(SW.steel, "#868a8d", 700);
  sw(SW.brass, "#7f7040", 700);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "rgba(70,110,80,0.35)";
    g.beginPath();
    g.ellipse(SW.brass[0] + rand() * 128, SW.brass[1] + rand() * 128, 5 + rand() * 12, 4 + rand() * 8, 0, 0, 7);
    g.fill();
  }
  sw(SW.paint, "#a5231b", 800);
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "rgba(120,125,125,0.8)";
    g.fillRect(SW.paint[0] + rand() * 120, SW.paint[1] + rand() * 120, 2 + rand() * 6, 2 + rand() * 4);
  }
  g.fillStyle = "rgba(100,80,50,0.18)";
  g.fillRect(SW.paint[0], SW.paint[1], 128, 128);

  // gauge face
  {
    const [x0, y0] = SW.gauge;
    const cx = x0 + 64,
      cy = y0 + 64;
    g.fillStyle = "#2a2a2c";
    g.fillRect(x0, y0, 128, 128);
    g.fillStyle = "#cfcab4";
    g.beginPath();
    g.arc(cx, cy, 54, 0, 7);
    g.fill();
    const arc = (a0, a1, col) => {
      g.strokeStyle = col;
      g.lineWidth = 13;
      g.beginPath();
      g.arc(cx, cy, 40, a0, a1);
      g.stroke();
    };
    arc(Math.PI * 0.75, Math.PI * 0.95, "#b02018"); // low (left)
    arc(Math.PI * 0.95, Math.PI * 2.05, "#2f7a3a"); // good (top)
    arc(Math.PI * 2.05, Math.PI * 2.25, "#b02018"); // over (right)
    // needle: fallen to empty
    g.strokeStyle = "#151515";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(Math.PI * 0.82) * 44, cy + Math.sin(Math.PI * 0.82) * 44);
    g.stroke();
    g.fillStyle = "#151515";
    g.beginPath();
    g.arc(cx, cy, 6, 0, 7);
    g.fill();
    // grime and crack
    g.fillStyle = "rgba(90,80,60,0.28)";
    g.beginPath();
    g.arc(cx, cy, 54, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(255,255,255,0.85)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(cx + 30, cy - 46);
    g.lineTo(cx + 8, cy - 10);
    g.lineTo(cx - 20, cy + 6);
    g.lineTo(cx - 44, cy + 30);
    g.moveTo(cx + 8, cy - 10);
    g.lineTo(cx + 36, cy + 14);
    g.stroke();
    g.strokeStyle = "rgba(20,20,20,0.6)";
    g.lineWidth = 1;
    g.stroke();
  }

  // gauge with its steel rim, for one flat cap
  {
    const [x0, y0] = SW.cap;
    g.fillStyle = "#868a8d";
    g.fillRect(x0, y0, 128, 128);
    g.save();
    g.beginPath();
    g.arc(x0 + 64, y0 + 64, 54, 0, 7);
    g.clip();
    g.drawImage(c, SW.gauge[0], SW.gauge[1], 128, 128, x0 + 10, y0 + 10, 108, 108);
    g.restore();
  }
  // nozzle mouth
  {
    const [x0, y0] = SW.mouth;
    g.drawImage(c, SW.steel[0], SW.steel[1], 128, 128, x0, y0, 128, 128);
    g.fillStyle = "rgba(30,30,32,0.6)";
    g.beginPath();
    g.arc(x0 + 64, y0 + 64, 46, 0, 7);
    g.fill();
  }
  // underside: dark foot with its recess painted on
  {
    const [x0, y0] = SW.bottom;
    g.fillStyle = "#2b2622";
    g.fillRect(x0, y0, 128, 128);
    g.fillStyle = "rgba(0,0,0,0.45)";
    g.beginPath();
    g.arc(x0 + 64, y0 + 64, 47, 0, 7);
    g.fill();
    for (let i = 0; i < 24; i++) {
      g.fillStyle = ["#7a3b17", "#9a4e1c", "#5a2a12"][i % 3];
      const a = rand() * 6.283;
      const d = 30 + rand() * 30;
      g.beginPath();
      g.arc(x0 + 64 + Math.cos(a) * d, y0 + 64 + Math.sin(a) * d, 2 + rand() * 7, 0, 7);
      g.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; // the body's seam runs past u = 1
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map a geometry's own 0..1 uv (or its range) into an atlas rect
function mapUV(geo, r, inset = 6) {
  const uv = geo.attributes.uv;
  let mnu = 1e9,
    mxu = -1e9,
    mnv = 1e9,
    mxv = -1e9;
  for (let i = 0; i < uv.count; i++) {
    mnu = Math.min(mnu, uv.getX(i));
    mxu = Math.max(mxu, uv.getX(i));
    mnv = Math.min(mnv, uv.getY(i));
    mxv = Math.max(mxv, uv.getY(i));
  }
  const u0 = (r[0] + inset) / W,
    u1 = (r[2] - inset) / W,
    v0 = 1 - (r[3] - inset) / W,
    v1 = 1 - (r[1] + inset) / W;
  const du = mxu - mnu || 1,
    dv = mxv - mnv || 1;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + ((uv.getX(i) - mnu) / du) * (u1 - u0), v0 + ((uv.getY(i) - mnv) / dv) * (v1 - v0));
  }
}

// ---------------------------------------------------------------- mesh helpers

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// swatch point: a, b in 0..1
const inRect = (r, a, b, inset = 6) => [(r[0] + inset + a * (r[2] - r[0] - 2 * inset)) / W, 1 - (r[3] - inset - b * (r[3] - r[1] - 2 * inset)) / W];

// triangles as [ {p, n, uv} x3 ]; n optional (flat)
function soup(tris) {
  const P = [], N = [], U = [];
  for (const t of tris) {
    const flat = new THREE.Triangle(t[0].p, t[1].p, t[2].p).getNormal(new THREE.Vector3());
    for (const v of t) {
      const n = v.n || flat;
      P.push(v.p.x, v.p.y, v.p.z);
      N.push(n.x, n.y, n.z);
      U.push(v.uv[0], v.uv[1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  return g;
}

// flat cap on a convex ring (counter-clockwise seen from outside): n - 2 triangles
function cap(ring, uvs) {
  const out = [];
  for (let i = 1; i < ring.length - 1; i++) out.push([0, i, i + 1].map((k) => ({ p: ring[k], uv: uvs[k] })));
  return out;
}

const discUV = (r, n, turn = 0, k = 1) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + turn;
    return inRect(r, 0.5 + 0.5 * k * Math.sin(a), 0.5 - 0.5 * k * Math.cos(a), 0);
  });

// upright n-sided post, smooth sides, optional flat caps
function post(rect, rTop, rBot, h, n, top, bottom) {
  const side = new THREE.CylinderGeometry(rTop, rBot, h, n, 1, true).toNonIndexed();
  const P = side.attributes.position, N = side.attributes.normal, U = side.attributes.uv;
  const tris = [];
  for (let i = 0; i < P.count; i += 3)
    tris.push([0, 1, 2].map((k) => ({
      p: V(P.getX(i + k), P.getY(i + k), P.getZ(i + k)),
      n: V(N.getX(i + k), N.getY(i + k), N.getZ(i + k)),
      uv: inRect(rect, U.getX(i + k), U.getY(i + k)),
    })));
  const ring = (r, y) => Array.from({ length: n }, (_, i) => V(r * Math.sin((i / n) * Math.PI * 2), y, r * Math.cos((i / n) * Math.PI * 2)));
  const cuv = discUV(rect, n, 0, 0.85);
  if (top) tris.push(...cap(ring(rTop, h / 2), cuv));
  if (bottom) tris.push(...cap(ring(rBot, -h / 2).reverse(), cuv));
  return soup(tris);
}

// side profile with thickness; the edge after point `skip` is buried in the valve
function slab(pts, depth, skip) {
  const P = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const d = depth / 2;
  const uv = (x, y) => [(SW.paint[0] + 64 + Math.sin(x * 300) * 16) / W, 1 - (SW.paint[1] + 64 + Math.sin(y * 300) * 16) / W];
  const tris = [];
  for (const f of THREE.ShapeUtils.triangulateShape(P, [])) {
    const [a, b, c] = f.map((i) => P[i]);
    const ccw = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0;
    const t = ccw ? [a, b, c] : [a, c, b];
    tris.push(t.map((q) => ({ p: V(q.x, q.y, d), uv: uv(q.x, q.y) })));
    tris.push([t[0], t[2], t[1]].map((q) => ({ p: V(q.x, q.y, -d), uv: uv(q.x, q.y) })));
  }
  const area = THREE.ShapeUtils.area(P); // > 0 when counter-clockwise
  for (let i = 0; i < P.length; i++) {
    if (i === skip) continue;
    let a = P[i], b = P[(i + 1) % P.length];
    if (area < 0) [a, b] = [b, a];
    const q = [
      { p: V(a.x, a.y, -d), uv: uv(a.x, a.y) },
      { p: V(b.x, b.y, -d), uv: uv(b.x, b.y) },
      { p: V(b.x, b.y, d), uv: uv(b.x + 0.004, b.y + 0.004) },
      { p: V(a.x, a.y, d), uv: uv(a.x + 0.004, a.y + 0.004) },
    ];
    tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
  }
  return soup(tris);
}

// ---------------------------------------------------------------- body

const DENT = Math.atan2(0.8, 0.6); // from +Z toward +X

// the detailed body, built only to read its normals
function detailedNormals() {
  const prof = [
    [0.0, 0.016], [0.044, 0.016], [0.049, 0.0], [0.058, 0.0], [0.06, 0.006], [0.06, 0.034], [0.062, 0.048], [0.062, 0.12],
    [0.062, 0.19], [0.062, 0.26], [0.062, 0.322], [0.059, 0.346], [0.048, 0.368], [0.034, 0.382], [0.026, 0.388], [0.025, 0.404],
  ].map((p) => new THREE.Vector2(p[0], p[1]));
  const SEG = 18, rows = prof.length;
  const body = new THREE.LatheGeometry(prof, SEG);
  body.rotateY(Math.PI);
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.acos(Math.min(1, (x * Math.sin(DENT) + z * Math.cos(DENT)) / r)) * r;
      const d = Math.hypot(ang, y - 0.19);
      if (d < 0.07) {
        const k = 1 - (0.012 * (1 - (d / 0.07) ** 2) ** 2) / r;
        pos.setX(i, x * k);
        pos.setZ(i, z * k);
      }
    }
  }
  body.computeVertexNormals();
  const n = body.attributes.normal;
  return (th, y) => {
    const u = (((th + Math.PI) / (Math.PI * 2)) % 1 + 1) % 1;
    const c = Math.min(SEG - 1, Math.floor(u * SEG)), fc = u * SEG - c;
    let j = 5;
    while (j < rows - 2 && y > prof[j + 1].y) j++;
    const fr = Math.min(1, Math.max(0, (y - prof[j].y) / (prof[j + 1].y - prof[j].y)));
    const out = V(0, 0, 0);
    for (const [ci, wc] of [[c, 1 - fc], [c + 1, fc]]) {
      for (const [ri, wr] of [[j, 1 - fr], [j + 1, fr]]) {
        // the two seam columns share their normals
        const cols = ci === 0 || ci === SEG ? [0, SEG] : [ci];
        for (const k of cols) {
          const id = k * rows + ri;
          out.addScaledVector(V(n.getX(id), n.getY(id), n.getZ(id)), (wc * wr) / cols.length);
        }
      }
    }
    if (y <= 0.001) out.y = 0;
    return out.normalize();
  };
}

function bodyGeometry() {
  const normal = detailedNormals();
  const N = 14, step = (Math.PI * 2) / N, grow = 1.004;
  let th0 = DENT;
  while (th0 - step >= -Math.PI) th0 -= step;
  const dentCol = Math.round((DENT - th0) / step);
  const vert = (k, y, r, dent = 0) => {
    const th = th0 + k * step;
    const rr = r * grow - dent;
    return {
      p: V(rr * Math.sin(th), y, rr * Math.cos(th)),
      n: normal(th, y),
      uv: [(th + Math.PI) / (Math.PI * 2), 0.375 + 0.625 * (y / H)],
      y,
    };
  };
  const wallR = (y) => 0.0605 + (0.0015 * y) / 0.322;
  const tris = [];

  // wall: two corners a column, five where the dent is
  const column = (k) => {
    const away = Math.abs((((k % N) - dentCol + N + N / 2) % N) - N / 2);
    // one more on the far side: without it the next straight edge hides the dent from the front
    const far = (k - dentCol + N) % N === 2;
    const ys = away <= 1 || far ? [0, 0.12, 0.19, 0.26, 0.322] : [0, 0.322];
    return ys.map((y) => {
      const d = Math.hypot(away * step * 0.062, y - 0.19);
      const f = d < 0.07 ? (1 - (d / 0.07) ** 2) ** 2 : 0;
      return vert(k, y, wallR(y), 0.012 * f);
    });
  };
  for (let k = 0; k < N; k++) {
    const A = column(k), B = column(k + 1);
    let a = 0, b = 0;
    while (a < A.length - 1 || b < B.length - 1) {
      if (b < B.length - 1 && (a === A.length - 1 || B[b + 1].y <= A[a + 1].y)) tris.push([A[a], B[b], B[++b]]);
      else tris.push([A[a], B[b], A[++a]]);
    }
  }
  // shoulder, then the neck on half the sides
  const rings = [[0.322, 0.062], [0.35, 0.0576], [0.372, 0.0445]];
  for (let j = 0; j < 2; j++)
    for (let k = 0; k < N; k++) {
      const [y0, r0] = rings[j], [y1, r1] = rings[j + 1];
      const q = [vert(k, y0, r0), vert(k + 1, y0, r0), vert(k + 1, y1, r1), vert(k, y1, r1)];
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
  for (let k = 0; k < N; k += 2) {
    const L = [0, 1, 2].map((i) => vert(k + i, 0.372, 0.0445));
    const M = [0, 2].map((i) => vert(k + i, 0.388, 0.027));
    const U = [0, 2].map((i) => vert(k + i, 0.397, 0.0257));
    tris.push([L[0], L[1], M[0]], [L[1], M[1], M[0]], [L[1], L[2], M[1]]);
    tris.push([M[0], M[1], U[1]], [M[0], U[1], U[0]]);
  }
  // underside
  const foot = Array.from({ length: N }, (_, k) => vert(k, 0, wallR(0)).p).reverse();
  tris.push(...cap(foot, foot.map((p) => inRect(SW.bottom, 0.5 + p.x / 0.124, 0.5 + p.z / 0.124, 2))));
  return soup(tris);
}

// ---------------------------------------------------------------- hose

const hoseCurve = () =>
  new THREE.CatmullRomCurve3(
    [
      [-0.055, 0.43, 0.0], [-0.088, 0.428, 0.0], [-0.106, 0.395, 0.004], [-0.11, 0.3, 0.012], [-0.106, 0.19, 0.03],
      [-0.1, 0.09, 0.06], [-0.108, 0.03, 0.1], [-0.14, 0.0105, 0.145], [-0.19, 0.0125, 0.15],
    ].map((p) => V(...p)),
    false,
    "centripetal"
  );

// the `segs` straight pieces that stray least from the detailed hose, which runs in 16 straight pieces itself
function fit(curve, segs) {
  const M = 128;
  const old = Array.from({ length: 17 }, (_, i) => curve.getPointAt(i / 16));
  const P = Array.from({ length: M + 1 }, (_, i) => old[Math.min(15, i >> 3)].clone().lerp(old[Math.min(15, i >> 3) + 1], i / 8 - Math.min(15, i >> 3)));
  const line = new THREE.Line3(), q = V(0, 0, 0);
  const err = (a, b) => {
    line.set(P[a], P[b]);
    let e = 0;
    for (let i = a + 1; i < b; i++) e += line.closestPointToPoint(P[i], true, q).distanceToSquared(P[i]) ** 2;
    return e;
  };
  const E = P.map((_, a) => P.map((_, b) => (b > a ? err(a, b) : 0)));
  let best = P.map((_, b) => (b ? E[0][b] : 0));
  const from = [];
  for (let s = 1; s < segs; s++) {
    const next = [], f = [];
    for (let b = 0; b <= M; b++) {
      next[b] = Infinity;
      for (let a = s; a < b; a++) if (best[a] + E[a][b] < next[b]) (next[b] = best[a] + E[a][b]), (f[b] = a);
    }
    best = next;
    from.push(f);
  }
  const ids = [M];
  for (let s = from.length - 1; s >= 0; s--) ids.unshift(from[s][ids[0]]);
  ids.unshift(0);
  return ids.map((i) => ({ p: P[i], s: i / M }));
}

function hoseGeometry(curve, segs, R) {
  const pts = fit(curve, segs);
  const n = pts.length;
  const dirs = pts.slice(1).map((q, i) => q.p.clone().sub(pts[i].p).normalize());
  const tan = pts.map((_, i) => (dirs[i - 1] || dirs[i]).clone().add(dirs[i] || dirs[i - 1]).normalize());
  // carry the frame back from the end on the floor, where one corner points down
  const side = [];
  let s = V(0, -1, 0);
  let prev = tan[n - 1];
  for (let i = n - 1; i >= 0; i--) {
    s.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(prev, tan[i]));
    s.addScaledVector(tan[i], -s.dot(tan[i])).normalize();
    side[i] = s.clone();
    prev = tan[i];
  }
  const dir = (i, k) => side[i].clone().applyAxisAngle(tan[i], (k / 3) * Math.PI * 2);
  const ring = pts.map((q, i) => [0, 1, 2].map((k) => q.p.clone().addScaledVector(dir(i, k), R)));
  const tris = [];
  for (let i = 0; i < n - 1; i++)
    for (let k = 0; k < 3; k++) {
      const v = (ii, kk, face) => ({
        p: ring[ii][kk % 3],
        // dull rubber: leaned halfway back to the flat face
        n: dir(ii, kk).multiplyScalar(0.75).addScaledVector(dir(ii, face), 0.25).normalize(),
        uv: inRect(SW.rubber, pts[ii].s, kk / 3),
      });
      const f = k + 0.5;
      const q = [v(i, k, f), v(i, k + 1, f), v(i + 1, k + 1, f), v(i + 1, k, f)];
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
  return soup(tris);
}

function nozzleGeometry(curve) {
  const n = 7;
  const prof = [[0.0113, 0], [0.0077, 0.027], [0.016, 0.064]].map((p) => new THREE.Vector2(p[0], p[1]));
  const lathe = new THREE.LatheGeometry(prof, n).toNonIndexed();
  const P = lathe.attributes.position, N = lathe.attributes.normal, U = lathe.attributes.uv;
  const tris = [];
  for (let i = 0; i < P.count; i += 3)
    tris.push([0, 1, 2].map((k) => ({
      p: V(P.getX(i + k), P.getY(i + k), P.getZ(i + k)),
      n: V(N.getX(i + k), N.getY(i + k), N.getZ(i + k)),
      uv: inRect(SW.steel, U.getX(i + k), U.getY(i + k)),
    })));
  const ring = (r, y) => Array.from({ length: n }, (_, i) => V(r * Math.sin((i / n) * Math.PI * 2), y, r * Math.cos((i / n) * Math.PI * 2)));
  tris.push(...cap(ring(0.016, 0.064), discUV(SW.mouth, n)));
  tris.push(...cap(ring(0.0113, 0).reverse(), discUV(SW.steel, n, 0, 0.8)));
  const g = soup(tris);
  const t = curve.getTangentAt(1).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), t));
  const e = curve.getPointAt(1);
  g.translate(e.x - t.x * 0.004, e.y - t.y * 0.004, e.z - t.z * 0.004);
  return g;
}

// ---------------------------------------------------------------- model

export default function make(step) {
  if (step === "under") return null;
  const tex = makeAtlas();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.12 });
  const group = new THREE.Group();
  const add = (name, geo, pos, rot) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    if (pos) m.position.set(...pos);
    if (rot) m.rotation.set(...rot);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const side = [0, 0, Math.PI / 2];

  add("cylinder", bodyGeometry());
  add("valve head", post(SW.brass, 0.0271, 0.0301, 0.062, 9, true, false), [0, 0.431, 0]);
  add("collar nut", post(SW.steel, 0.034, 0.034, 0.012, 6, true, true), [0, 0.4, 0]);

  // gauge: a rim and one face
  {
    const n = 10, r = 0.0202;
    const rim = post(SW.steel, r, r, 0.022, n, false, false);
    rim.rotateX(Math.PI / 2);
    add("gauge", rim, [0, 0.43, 0.031]);
    const pts = Array.from({ length: n }, (_, i) => V(r * Math.sin((i / n) * Math.PI * 2), -r * Math.cos((i / n) * Math.PI * 2), 0));
    add("gauge face", soup(cap(pts, pts.map((p) => inRect(SW.cap, 0.5 + p.x / (2 * r), 0.5 + p.y / (2 * r), 0)))), [0, 0.43, 0.042]);
  }

  add("outlet", post(SW.brass, 0.0122, 0.0122, 0.028, 6, false, false), [-0.037, 0.43, 0], side);
  add("coupling", post(SW.steel, 0.0145, 0.0145, 0.012, 6, true, true), [-0.054, 0.43, 0], side);

  add("handle", slab([[-0.012, 0.46], [-0.012, 0.472], [0.022, 0.477], [0.095, 0.461], [0.117, 0.446], [0.112, 0.437], [0.092, 0.449], [0.025, 0.46]], 0.022, 7));
  add("lever", slab([[0.02, 0.442], [0.05, 0.441], [0.108, 0.42], [0.118, 0.404], [0.109, 0.4], [0.098, 0.412], [0.05, 0.43], [0.02, 0.43]], 0.02, 7));

  // safety pin and ring
  {
    const pin = post(SW.steel, 0.0031, 0.0031, 0.05, 3, false, true);
    pin.rotateX(Math.PI / 2);
    add("pin", pin, [0.047, 0.4505, 0.012]);
    const ring = new THREE.TorusGeometry(0.0127, 0.0029, 3, 8);
    mapUV(ring, SW.steel, 10);
    add("pin ring", ring, [0.047, 0.438, 0.038], [0.2, 0.1, 0]);
  }

  const curve = hoseCurve();
  add("hose", hoseGeometry(curve, 12, 0.0098));
  add("nozzle", nozzleGeometry(curve));

  return group;
}
