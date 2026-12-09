import * as THREE from "three";

// Fire extinguisher, 5 lb dry-chemical type, scavenged and battered.
// Units: metres. Y up, origin on the ground under the middle, front is +Z.
// One 1024 px atlas: top 640 px wraps the body, the strip below holds flat patches
// (red paint, steel, rubber, brass, gauge face, dark steel, yellow).

const S = 1024;
const BODY_H = 640; // body region height in px
const PX = 2.327; // body px per mm around
const PY = 1.524; // body px per mm up

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function buildTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const R = rng(20261209);
  const rr = (a, b) => a + (b - a) * R();

  const blotch = (x, y, rx, ry, col, a) => {
    g.save();
    g.translate(x, y);
    g.scale(1, ry / rx);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, rgba(col, a));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  };
  const grain = (x, y, w, h, n, dark, light) => {
    for (let i = 0; i < n; i++) {
      const px = x + R() * w, py = y + R() * h, s = 1 + (R() * 2) | 0;
      g.fillStyle = R() < 0.55 ? rgba([0, 0, 0], dark * R()) : rgba([255, 235, 215], light * R());
      g.fillRect(px, py, s, s);
    }
  };

  // ---------- body paint (pixel space) ----------
  g.fillStyle = "rgb(172,32,26)";
  g.fillRect(0, 0, S, BODY_H);
  for (let i = 0; i < 80; i++) {
    const dark = R() < 0.5;
    blotch(R() * S, R() * BODY_H, rr(25, 90), rr(20, 60), dark ? [105, 18, 14] : [205, 62, 46], rr(0.1, 0.25));
  }
  grain(0, 0, S, BODY_H, 9000, 0.12, 0.07);
  // dirt streaks running down
  for (let i = 0; i < 60; i++) {
    const x = R() * S, y = R() * 380, w = rr(2, 7), h = rr(50, 220);
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "rgba(30,24,18,0)");
    gr.addColorStop(0.3, "rgba(30,24,18,0.16)");
    gr.addColorStop(1, "rgba(30,24,18,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
  }
  // ground grime climbing from the base
  let gr = g.createLinearGradient(0, BODY_H, 0, 330);
  gr.addColorStop(0, "rgba(38,30,22,0.7)");
  gr.addColorStop(0.5, "rgba(48,36,24,0.3)");
  gr.addColorStop(1, "rgba(48,36,24,0)");
  g.fillStyle = gr;
  g.fillRect(0, 330, S, BODY_H - 330);
  // dusty shoulder
  gr = g.createLinearGradient(0, 0, 0, 90);
  gr.addColorStop(0, "rgba(150,120,90,0.35)");
  gr.addColorStop(1, "rgba(150,120,90,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, S, 90);

  // ---------- decals in millimetres: x around (0 = front), y down from the shoulder top ----------
  g.save();
  g.setTransform(PX, 0, 0, PY, 512, 0);

  // pale band round the upper body
  g.fillStyle = "#cfc59a";
  g.fillRect(-220, 66, 440, 15);
  g.fillStyle = "rgba(60,40,20,0.35)";
  g.fillRect(-220, 66, 440, 1.2);
  g.fillRect(-220, 79.8, 440, 1.2);

  // label
  const LX = -50, LY = 98, LW = 100, LH = 168;
  g.fillStyle = "#d8d0b8";
  g.fillRect(LX, LY, LW, LH);
  g.fillStyle = "#7d1612";
  g.fillRect(LX, LY, LW, 34);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#f0e8d4";
  g.font = "bold 26px sans-serif";
  g.fillText("FIRE", 0, LY + 14);
  g.font = "bold 6.2px sans-serif";
  g.fillText("DRY CHEMICAL EXTINGUISHER", 0, LY + 28);
  // class boxes
  const cls = [
    [-28, "A", "#2e7d3a", 0],
    [0, "B", "#b0261e", 1],
    [28, "C", "#2a5d9c", 2],
  ];
  for (const [cx, ch, col, sh] of cls) {
    g.fillStyle = col;
    const cy = LY + 50;
    if (sh === 0) {
      g.beginPath();
      g.moveTo(cx, cy - 11);
      g.lineTo(cx + 11, cy + 9);
      g.lineTo(cx - 11, cy + 9);
      g.closePath();
      g.fill();
    } else if (sh === 1) {
      g.fillRect(cx - 9, cy - 9, 18, 18);
    } else {
      g.beginPath();
      g.arc(cx, cy, 10, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#f0e8d4";
    g.font = "bold 12px sans-serif";
    g.fillText(ch, cx, cy + (sh === 0 ? 3 : 1));
  }
  // four instruction panels
  g.strokeStyle = "#2a2623";
  g.fillStyle = "#2a2623";
  g.lineWidth = 1.1;
  for (let i = 0; i < 4; i++) {
    const bx = LX + 6 + i * 23.5, by = LY + 72, bw = 20, bh = 28;
    g.strokeRect(bx, by, bw, bh);
    g.font = "bold 7px sans-serif";
    g.fillText(String(i + 1), bx + 4, by + 5);
    const cx = bx + bw / 2, cy = by + 17;
    g.beginPath();
    if (i === 0) {
      g.arc(cx - 2, cy - 2, 3.5, 0, 6.3);
      g.moveTo(cx + 1, cy + 1);
      g.lineTo(cx + 6, cy + 6);
    } else if (i === 1) {
      g.moveTo(cx - 7, cy + 5);
      g.lineTo(cx + 6, cy - 3);
      g.moveTo(cx + 6, cy - 3);
      g.lineTo(cx + 2, cy - 4);
      g.moveTo(cx + 6, cy - 3);
      g.lineTo(cx + 4, cy + 1);
    } else if (i === 2) {
      g.moveTo(cx - 6, cy - 3);
      g.lineTo(cx + 5, cy - 3);
      g.moveTo(cx - 6, cy + 3);
      g.lineTo(cx + 5, cy + 5);
    } else {
      g.moveTo(cx - 7, cy + 4);
      g.quadraticCurveTo(cx - 3, cy - 6, cx, cy + 2);
      g.quadraticCurveTo(cx + 3, cy + 8, cx + 7, cy - 3);
    }
    g.stroke();
  }
  // fine print
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "rgba(40,36,32,0.55)";
    g.fillRect(LX + 7, LY + 111 + i * 7.2, rr(52, 86), 2.2);
  }
  g.fillStyle = "rgba(160,30,24,0.8)";
  g.font = "bold 7px sans-serif";
  g.fillText("CHECK GAUGE MONTHLY", 0, LY + 160);
  // label border and age
  g.strokeStyle = "rgba(70,55,40,0.7)";
  g.lineWidth = 0.9;
  g.strokeRect(LX, LY, LW, LH);
  g.restore();

  // label stains and wear (pixel space, around the label)
  const lx0 = 512 - 50 * PX, lx1 = 512 + 50 * PX, ly0 = 98 * PY, ly1 = 266 * PY;
  for (let i = 0; i < 26; i++) blotch(rr(lx0, lx1), rr(ly0, ly1), rr(15, 55), rr(12, 40), [92, 66, 36], rr(0.1, 0.3));
  for (let i = 0; i < 9; i++) blotch(rr(lx0, lx1), rr(ly0 + 120, ly1), rr(10, 30), rr(8, 22), [30, 22, 16], rr(0.1, 0.25));
  // torn lower corner: paint and rust show where the label peeled
  g.save();
  g.setTransform(PX, 0, 0, PY, 512, 0);
  g.fillStyle = "rgb(150,38,28)";
  g.beginPath();
  g.moveTo(20, 266);
  g.lineTo(26, 248);
  g.lineTo(37, 252);
  g.lineTo(41, 236);
  g.lineTo(50, 232);
  g.lineTo(50, 266);
  g.closePath();
  g.fill();
  g.strokeStyle = "rgba(240,232,210,0.7)";
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(26, 248);
  g.lineTo(37, 252);
  g.lineTo(41, 236);
  g.lineTo(50, 232);
  g.stroke();
  g.restore();

  // rust patches: dent, base, shoulder drips, torn label corner
  const rust = (xmm, ymm, rad) => {
    const x = 512 + xmm * PX, y = ymm * PY;
    blotch(x, y, rad * PX, rad * PY, [86, 42, 18], 0.75);
    for (let i = 0; i < 6; i++)
      blotch(x + rr(-rad, rad) * PX * 0.8, y + rr(-rad, rad) * PY * 0.8, rr(0.3, 0.7) * rad * PX, rr(0.3, 0.7) * rad * PY, R() < 0.5 ? [156, 80, 30] : [110, 56, 22], 0.7);
    grain(x - rad * PX, y - rad * PY, rad * PX * 2, rad * PY * 2, 120, 0.25, 0.0);
  };
  rust(-70, 270, 14);
  rust(-62, 262, 7);
  rust(39, 258, 7);
  for (let i = 0; i < 9; i++) rust(rr(-220, 220), rr(380, 415), rr(6, 14));
  for (let i = 0; i < 7; i++) rust(rr(-220, 220), rr(18, 120), rr(2.5, 5));
  // drips below the shoulder rust
  for (let i = 0; i < 8; i++) {
    const x = rr(0, S), y = rr(30, 200), h = rr(40, 140);
    const gg = g.createLinearGradient(0, y, 0, y + h);
    gg.addColorStop(0, "rgba(120,60,24,0.55)");
    gg.addColorStop(1, "rgba(120,60,24,0)");
    g.fillStyle = gg;
    g.fillRect(x, y, rr(2, 5), h);
  }
  // paint chips down to bare steel, mostly low on the body and in front of the dent
  for (let i = 0; i < 180; i++) {
    const low = R() < 0.6;
    const x = low ? R() * S : rr(512 - 260, 512 + 260);
    const y = low ? rr(430, 635) : rr(40, 420);
    const w = rr(2, 9), h = rr(2, 7);
    g.fillStyle = R() < 0.5 ? "rgb(122,124,126)" : "rgb(98,56,28)";
    g.fillRect(x, y, w, h);
  }
  // scratches
  for (let i = 0; i < 70; i++) {
    const x = R() * S, y = R() * BODY_H, a = R() * Math.PI, l = rr(15, 120);
    g.strokeStyle = R() < 0.5 ? "rgba(214,176,150,0.5)" : "rgba(30,20,16,0.45)";
    g.lineWidth = rr(0.6, 1.4);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5);
    g.stroke();
  }
  // weld seam at the back (canvas edges)
  g.fillStyle = "rgba(40,16,12,0.65)";
  g.fillRect(0, 0, 4, BODY_H);
  g.fillRect(S - 4, 0, 4, BODY_H);
  g.fillStyle = "rgba(210,90,70,0.3)";
  g.fillRect(4, 0, 2, BODY_H);
  g.fillRect(S - 6, 0, 2, BODY_H);
  // faded stencil number on the left side
  g.save();
  g.setTransform(PX, 0, 0, PY, 512, 0);
  g.fillStyle = "rgba(225,215,190,0.62)";
  g.font = "bold 30px sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("B-07", -112, 200);
  g.restore();
  for (let i = 0; i < 40; i++) blotch(512 - 112 * PX + rr(-40, 40), rr(250, 360), rr(4, 12), rr(4, 10), [150, 36, 28], 0.8);

  // ---------- flat patches (bottom strip) ----------
  const PW = 256, PH = 192, PY0 = 640;
  const patch = (col, row, base, opts = {}) => {
    const x = col * PW, y = PY0 + row * PH;
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    g.fillRect(x, y, PW, PH);
    for (let i = 0; i < (opts.blots ?? 26); i++) {
      const dk = R() < 0.5;
      const d = dk ? opts.dark ?? [base[0] * 0.55, base[1] * 0.55, base[2] * 0.55] : opts.light ?? [Math.min(255, base[0] * 1.4 + 10), Math.min(255, base[1] * 1.4 + 10), Math.min(255, base[2] * 1.4 + 10)];
      blotch(x + R() * PW, y + R() * PH, rr(15, 55), rr(12, 40), d, rr(0.12, 0.3));
    }
    grain(x, y, PW, PH, opts.grain ?? 2200, 0.2, 0.1);
    if (opts.rust) for (let i = 0; i < opts.rust; i++) blotch(x + R() * PW, y + R() * PH, rr(8, 28), rr(6, 20), R() < 0.5 ? [150, 76, 28] : [100, 50, 20], rr(0.3, 0.65));
    if (opts.scratch) for (let i = 0; i < opts.scratch; i++) {
      const sx = x + R() * PW, sy = y + R() * PH, a = R() * 3.14, l = rr(10, 50);
      g.strokeStyle = R() < 0.5 ? "rgba(215,215,210,0.45)" : "rgba(15,12,10,0.5)";
      g.lineWidth = rr(0.6, 1.4);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
      g.stroke();
    }
  };
  // 0,0 plain red paint for lever and handle, chipped
  patch(0, 0, [168, 30, 24], { dark: [100, 16, 12], light: [200, 58, 44], rust: 6, scratch: 14 });
  for (let i = 0; i < 40; i++) {
    g.fillStyle = R() < 0.5 ? "rgb(118,120,122)" : "rgb(96,54,26)";
    g.fillRect(R() * PW, PY0 + R() * PH, rr(2, 8), rr(2, 6));
  }
  // 1,0 steel
  patch(1, 0, [132, 134, 136], { rust: 7, scratch: 24, blots: 30 });
  // 2,0 rubber hose, black, cracked and dusty
  patch(2, 0, [24, 23, 22], { dark: [8, 8, 8], light: [70, 66, 60], blots: 22, grain: 1600 });
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(95,88,78,0.4)";
    g.lineWidth = 0.8;
    const sx = 512 + R() * PW, sy = PY0 + R() * PH;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + rr(-8, 8), sy + rr(10, 30));
    g.stroke();
  }
  // 3,0 brass, dull and green at the edges
  patch(3, 0, [150, 124, 56], { dark: [74, 96, 72], light: [196, 172, 96], rust: 3, scratch: 14 });
  // 0,1 gauge face
  patch(0, 1, [60, 58, 54], { blots: 8 });
  {
    const cx = 128, cy = PY0 + PH + 96, r = 78;
    g.fillStyle = "#2b2926";
    g.beginPath();
    g.arc(cx, cy, r, 0, 6.3);
    g.fill();
    g.fillStyle = "#d9d5c5";
    g.beginPath();
    g.arc(cx, cy, r - 5, 0, 6.3);
    g.fill();
    const arc = (a0, a1, col) => {
      g.strokeStyle = col;
      g.lineWidth = 11;
      g.beginPath();
      g.arc(cx, cy, 52, (a0 * Math.PI) / 180, (a1 * Math.PI) / 180);
      g.stroke();
    };
    arc(135, 185, "#b3261e");
    arc(185, 345, "#2f7d3c");
    arc(345, 405, "#b3261e");
    g.strokeStyle = "#2a2623";
    g.lineWidth = 2;
    for (let i = 0; i <= 12; i++) {
      const a = ((135 + i * 22.5) * Math.PI) / 180;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
      g.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
      g.stroke();
    }
    g.fillStyle = "#2a2623";
    g.font = "bold 14px sans-serif";
    g.textAlign = "center";
    g.fillText("PSI", cx, cy + 36);
    // needle resting at zero
    const na = (146 * Math.PI) / 180;
    g.strokeStyle = "#1c1a18";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(na) * 56, cy + Math.sin(na) * 56);
    g.stroke();
    g.fillStyle = "#1c1a18";
    g.beginPath();
    g.arc(cx, cy, 6, 0, 6.3);
    g.fill();
    // cracked lens and grime
    g.strokeStyle = "rgba(255,255,255,0.8)";
    g.lineWidth = 1.3;
    for (let i = 0; i < 7; i++) {
      const a = rr(0, 6.28);
      g.beginPath();
      g.moveTo(cx + 24, cy - 34);
      g.lineTo(cx + 24 + Math.cos(a) * rr(25, 70), cy - 34 + Math.sin(a) * rr(25, 70));
      g.stroke();
    }
    blotch(cx, cy, r, r, [70, 55, 35], 0.35);
    blotch(cx - 30, cy + 30, 30, 22, [60, 45, 28], 0.35);
  }
  // 1,1 dark steel: skirt, nozzle, pin
  patch(1, 1, [56, 54, 52], { rust: 10, scratch: 14, blots: 24 });
  // 2,1 yellow pull ring and tag, chipped
  patch(2, 1, [206, 172, 36], { dark: [140, 100, 20], light: [236, 208, 90], rust: 3, scratch: 6 });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

// ---------- uv helpers ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v));
function toPatch(geom, col, row, mode = "uv") {
  const x0 = col * 256 + 16, y0 = 640 + row * 192 + 16, w = 224, h = 160;
  const pos = geom.attributes.position, uv = geom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let u, v;
    if (mode === "uv") {
      u = clamp01(uv.getX(i));
      v = clamp01(uv.getY(i));
    } else {
      u = clamp01(0.5 + pos.getX(i) * 2 + pos.getZ(i) * 2.5);
      v = clamp01(0.5 + (pos.getY(i) - 0.5) * 2.5);
    }
    uv.setXY(i, (x0 + u * w) / S, 1 - (y0 + (1 - v) * h) / S);
  }
}

function plate(pts, depth) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}
function rot(pts, cx, cy, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}

export default function make() {
  const tex = buildTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.2 });
  const root = new THREE.Group();
  root.name = "fire-extinguisher";
  const add = (name, geom) => {
    const m = new THREE.Mesh(geom, mat);
    m.name = name;
    root.add(m);
    return m;
  };

  // ---------- body: lathe with a dent ----------
  const prof = [
    [0.05, 0.02], [0.064, 0.026], [0.07, 0.045], [0.07, 0.09], [0.07, 0.15], [0.07, 0.21],
    [0.07, 0.27], [0.07, 0.33], [0.07, 0.375], [0.066, 0.397], [0.055, 0.417], [0.04, 0.43], [0.027, 0.437],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const SEG = 18;
  const body = new THREE.LatheGeometry(prof, SEG);
  {
    const pos = body.attributes.position, uv = body.attributes.uv;
    const dentA = -1.0, dentY = 0.17;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      // texture: front (+Z) is the middle of the canvas, height 20..440 mm maps to body region
      uv.setXY(i, uv.getX(i) + 0.5, 0.375 + 0.625 * ((y - 0.02) / 0.42));
      // dent
      let a = Math.atan2(x, z) - dentA;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      const d2 = (a * 0.07) ** 2 + (y - dentY) ** 2;
      const f = Math.exp(-d2 / (2 * 0.03 * 0.03));
      const k = 1 - 0.2 * f;
      pos.setXYZ(i, x * k, y, z * k);
    }
    body.computeVertexNormals();
    // weld normals across the lathe seam
    const n = body.attributes.normal, P = prof.length;
    for (let j = 0; j < P; j++) {
      const a = j, b = SEG * P + j;
      const nx = n.getX(a) + n.getX(b), ny = n.getY(a) + n.getY(b), nz = n.getZ(a) + n.getZ(b);
      const l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(a, nx / l, ny / l, nz / l);
      n.setXYZ(b, nx / l, ny / l, nz / l);
    }
  }
  add("body", body);

  // ---------- rolled base ring ----------
  const skirt = new THREE.CylinderGeometry(0.062, 0.064, 0.03, 18, 1, true);
  skirt.translate(0, 0.015, 0);
  toPatch(skirt, 1, 1);
  add("base", skirt);

  // ---------- head ----------
  const collar = new THREE.CylinderGeometry(0.034, 0.037, 0.022, 8);
  collar.translate(0, 0.444, 0);
  toPatch(collar, 3, 0);
  add("collar", collar);

  const head = new THREE.CylinderGeometry(0.03, 0.032, 0.05, 12);
  head.translate(0, 0.48, 0);
  toPatch(head, 3, 0);
  add("head", head);

  const outlet = new THREE.CylinderGeometry(0.0125, 0.0125, 0.05, 8, 1, false);
  outlet.rotateZ(-Math.PI / 2);
  outlet.translate(0.047, 0.482, 0);
  toPatch(outlet, 3, 0);
  add("outlet", outlet);

  // ---------- gauge ----------
  const gaugeSide = new THREE.CylinderGeometry(0.022, 0.022, 0.026, 12, 1, true);
  gaugeSide.rotateX(Math.PI / 2);
  gaugeSide.translate(0, 0.482, 0.033);
  toPatch(gaugeSide, 1, 0);
  add("gauge-bezel", gaugeSide);
  const face = new THREE.CircleGeometry(0.0195, 12);
  {
    const p = face.attributes.position, uv = face.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const nx = p.getX(i) / 0.0195, ny = p.getY(i) / 0.0195;
      uv.setXY(i, (128 + nx * 78) / S, 1 - (928 - ny * 78) / S);
    }
  }
  face.translate(0, 0.482, 0.0462);
  add("gauge-face", face);

  // ---------- carry handle (fixed) and lever (bent down) ----------
  const handlePts = [
    [0.022, 0.495], [0.022, 0.538], [-0.02, 0.558], [-0.10, 0.553], [-0.126, 0.536],
    [-0.115, 0.522], [-0.04, 0.529], [-0.018, 0.514], [-0.018, 0.495],
  ];
  const handle = plate(handlePts, 0.019);
  toPatch(handle, 0, 0, "pos");
  add("handle", handle);

  const leverPts = rot(
    [[0.018, 0.488], [0.018, 0.503], [-0.04, 0.498], [-0.118, 0.488], [-0.132, 0.478], [-0.12, 0.468], [-0.04, 0.474], [0.0, 0.468], [0.01, 0.475]],
    0.0, 0.49, -0.07
  );
  const lever = plate(leverPts, 0.021);
  toPatch(lever, 0, 0, "pos");
  add("lever", lever);

  // ---------- pull pin and ring ----------
  const pin = new THREE.CylinderGeometry(0.0035, 0.0035, 0.07, 6, 1, true);
  pin.rotateX(Math.PI / 2);
  pin.translate(-0.032, 0.514, 0.008);
  toPatch(pin, 1, 0);
  add("pin", pin);
  const ring = new THREE.TorusGeometry(0.0145, 0.003, 3, 10);
  ring.rotateZ(0.25);
  ring.translate(-0.032, 0.5, 0.043);
  toPatch(ring, 2, 1);
  add("pin-ring", ring);

  // ---------- hose and nozzle ----------
  const hp = [
    [0.063, 0.482, 0.0], [0.097, 0.47, 0.0],
  ];
  const rows = [
    [0.42, 0.1, 0.1], [0.35, 0.099, 0.18], [0.28, 0.095, 0.27], [0.215, 0.09, 0.37], [0.165, 0.086, 0.47],
  ];
  for (const [y, r, ph] of rows) hp.push([r * Math.cos(ph), y, r * Math.sin(ph)]);
  const curve = new THREE.CatmullRomCurve3(hp.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5);
  const hose = new THREE.TubeGeometry(curve, 14, 0.0085, 6, false);
  toPatch(hose, 2, 0);
  add("hose", hose);

  {
    const end = curve.getPoint(1), tan = curve.getTangent(1).normalize();
    const noz = new THREE.CylinderGeometry(0.0105, 0.0185, 0.055, 8, 1, false);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), tan);
    noz.applyQuaternion(q);
    const c = end.clone().addScaledVector(tan, 0.0235);
    noz.translate(c.x, c.y, c.z);
    toPatch(noz, 1, 1);
    add("nozzle", noz);
  }

  return root;
}
