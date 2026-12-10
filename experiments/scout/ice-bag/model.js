import * as THREE from "three";

// Ice bag, lying flat along X, torn open at the +X end (its top). 0.55 long, 0.33 wide.
// Two film layers (top, bottom) sharing their side and closed-end points, open at the mouth.
// Second shape (morph target "puffed"): the same mesh half-filled with air.

const XS = [-0.275, -0.185, -0.095, 0.0, 0.08, 0.16, 0.275];
const ZS = [-0.165, -0.085, 0.0, 0.085, 0.165];
const NI = 7, NJ = 5;
const HALF_L = 0.275, HALF_W = 0.165;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- geometry
function buildGeometry() {
  const R = rng(11);
  const top = [], bot = [];
  for (let i = 0; i < NI; i++) { top.push([]); bot.push([]); }

  const sideIn0 = [0.010, 0.004, 0.0, 0.006, 0.012, 0.003, 0.008];
  const sideIn4 = [0.008, 0.0, 0.005, 0.011, 0.002, 0.009, 0.004];
  const sideY = [0.003, 0.007, 0.004, 0.002, 0.008, 0.005];
  const topInner = [
    [0.014, 0.006, 0.026, 0.010, 0.032],
    [0.008, 0.032, 0.014, 0.006, 0.036],
    [0.020, 0.010, 0.006, 0.028, 0.016],
  ]; // [j-1][i-1]
  const tearTop = [-0.075, -0.035, -0.062, -0.02, -0.05];
  const tearBot = [-0.012, -0.03, 0.0, -0.022, -0.006];
  const mouthTopY = [0.030, 0.040, 0.022, 0.045, 0.028];
  const mouthBotY = [0.004, 0.010, 0.004, 0.014, 0.006];

  for (let i = 0; i < NI; i++) {
    for (let j = 0; j < NJ; j++) {
      const side = j === 0 || j === NJ - 1;
      const closed = i === 0;
      const mouth = i === NI - 1;
      if (mouth) {
        const jz = side ? 0 : (R() - 0.5) * 0.016;
        let zt = ZS[j] + jz;
        if (j === 0) zt += sideIn0[6];
        if (j === NJ - 1) zt -= sideIn4[6];
        top[i][j] = [XS[i] + tearTop[j], mouthTopY[j], zt];
        bot[i][j] = [XS[i] + tearBot[j], mouthBotY[j], zt + (R() - 0.5) * 0.006];
      } else if (side || closed) {
        let x = XS[i], z = ZS[j];
        if (j === 0) z += sideIn0[i];
        if (j === NJ - 1) z -= sideIn4[i];
        let y = sideY[i];
        if (closed) {
          y = 0.003 + (j === 1 ? 0.003 : 0) + (j === 3 ? 0.004 : 0);
          if (j === 0) { x += 0.014; z += 0.010; }
          if (j === NJ - 1) { x += 0.010; z -= 0.012; }
        }
        const p = [x, y, z];
        top[i][j] = p; bot[i][j] = p.slice();
      } else {
        const x = XS[i] + (R() - 0.5) * 0.02;
        const z = ZS[j] + (R() - 0.5) * 0.016;
        top[i][j] = [x, topInner[j - 1][i - 1], z];
        bot[i][j] = [x + (R() - 0.5) * 0.01, 0.0008 + R() * 0.004, z + (R() - 0.5) * 0.008];
      }
    }
  }

  const positions = [], uvs = [], colors = [], morph = [];
  const idx = (layer, i, j) => layer * NI * NJ + i * NJ + j;
  const ramp = [0, 0.55, 0.9, 1, 1, 0.9, 0.7];
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < NI; i++) {
      for (let j = 0; j < NJ; j++) {
        const p = (layer === 0 ? top : bot)[i][j];
        positions.push(p[0], p[1], p[2]);
        const u = 0.01 + (0.98 * (p[0] + HALF_L)) / 0.55;
        const s = 0.02 + 0.96 * ((HALF_W - p[2]) / 0.33);
        const v = layer === 0 ? 0.5 + 0.5 * s : 0.5 * s;
        uvs.push(u, v);
        const t = Math.pow((p[0] + HALF_L) / 0.55, 1.5);
        colors.push(layer === 0 ? t : 0.4 * t, 0, 0);
        // second shape: half full of air
        const bump = Math.sin((Math.PI * j) / (NJ - 1)) * ramp[i];
        const x2 = (p[0] + HALF_L) * 0.95 - HALF_L;
        const z2 = p[2] * (0.93 - 0.04 * bump);
        const y2 = layer === 0 ? p[1] * 0.5 + 0.085 * bump : p[1] * 0.5 + 0.018 * bump;
        morph.push(x2, y2, z2);
      }
    }
  }

  const index = [];
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < NI - 1; i++) {
      for (let j = 0; j < NJ - 1; j++) {
        const a = idx(layer, i, j), b = idx(layer, i + 1, j);
        const c = idx(layer, i, j + 1), d = idx(layer, i + 1, j + 1);
        const flip = (i + j) % 2 === 0;
        let tris;
        if (!flip) tris = [[a, c, b], [b, c, d]];
        else tris = [[a, c, d], [a, d, b]];
        for (const t of tris) {
          if (layer === 0) index.push(t[0], t[1], t[2]);
          else index.push(t[0], t[2], t[1]);
        }
      }
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Float32BufferAttribute(morph, 3);
  m.name = "puffed";
  g.morphAttributes.position = [m];
  return { geometry: g, top, bot };
}

// ---------------------------------------------------------------- texture
const S = 1024;
const pxOf = (x) => (0.01 + (0.98 * (x + HALF_L)) / 0.55) * S;
const pyOf = (z) => (1 - (0.02 + 0.96 * ((HALF_W - z) / 0.33))) * 512;

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
  ctx.stroke();
}

function genCreases(r) {
  const folds = [], crinkles = [];
  for (let k = 0; k < 13; k++) {
    let x = r() * S, y = r() * 512, a = (r() < 0.6 ? 0.5 : 0) + r() * 1.6;
    const pts = [[x, y]];
    const n = 3 + ((r() * 3) | 0);
    for (let m = 0; m < n; m++) {
      a += (r() - 0.5) * 0.8;
      const l = 70 + r() * 150;
      x += Math.cos(a) * l; y += Math.sin(a) * l;
      pts.push([x, y]);
    }
    folds.push({ pts, w: 3 + r() * 5 });
  }
  const centers = [];
  for (let k = 0; k < 7; k++) centers.push([r() * S, r() * 512]);
  for (let k = 0; k < 320; k++) {
    let x, y;
    if (r() < 0.6) {
      const c = centers[(r() * centers.length) | 0];
      x = c[0] + (r() + r() - 1) * 150; y = c[1] + (r() + r() - 1) * 90;
    } else { x = r() * S; y = r() * 512; }
    let a = r() * Math.PI * 2;
    const pts = [[x, y]];
    const l1 = 10 + r() * 45;
    x += Math.cos(a) * l1; y += Math.sin(a) * l1; pts.push([x, y]);
    a += (r() - 0.5) * 1.6;
    const l2 = 10 + r() * 40;
    x += Math.cos(a) * l2; y += Math.sin(a) * l2; pts.push([x, y]);
    crinkles.push({ pts, w: 1 + r() * 1.3 });
  }
  return { folds, crinkles };
}

function drawPrint(r) {
  // upright print, 512 wide x 1024 tall; top of the print is the torn mouth.
  const U = document.createElement("canvas");
  U.width = 512; U.height = 1024;
  const u = U.getContext("2d");
  const blue = "#2d68b4";
  u.fillStyle = blue;
  u.fillRect(0, 0, 512, 400);
  // icicle edge
  u.beginPath();
  u.moveTo(0, 400);
  for (let x = 0; x <= 512; x += 32) {
    u.lineTo(x, 400);
    u.lineTo(x + 16, 400 + 30 + r() * 60);
  }
  u.lineTo(512, 400);
  u.closePath();
  u.fill();
  // knocked-out words and snowflake on the band
  u.globalCompositeOperation = "destination-out";
  u.font = "bold 190px Arial, Helvetica, sans-serif";
  u.textAlign = "center";
  u.fillText("ICE", 256, 235);
  u.font = "bold 36px Arial, Helvetica, sans-serif";
  u.fillText("CRUSHED & CLEAN", 256, 330);
  u.lineWidth = 8; u.lineCap = "round";
  u.save(); u.translate(256, 100);
  for (let k = 0; k < 6; k++) {
    u.rotate(Math.PI / 3);
    u.beginPath(); u.moveTo(0, 0); u.lineTo(0, 52); u.stroke();
    u.beginPath(); u.moveTo(0, 30); u.lineTo(14, 44); u.moveTo(0, 30); u.lineTo(-14, 44); u.stroke();
  }
  u.restore();
  u.globalCompositeOperation = "source-over";
  // lower text in blue on the clear film
  u.fillStyle = blue;
  u.font = "bold 46px Arial, Helvetica, sans-serif";
  u.textAlign = "center";
  u.fillText("PARTY SIZE", 256, 560);
  u.font = "bold 64px Arial, Helvetica, sans-serif";
  u.fillText("4.5 kg", 256, 640);
  u.font = "28px Arial, Helvetica, sans-serif";
  u.fillText("10 LB  KEEP FROZEN", 256, 690);
  u.fillText("USE WITHIN 3 DAYS", 256, 730);
  // little mountain mark
  u.beginPath(); u.moveTo(190, 830); u.lineTo(240, 760); u.lineTo(275, 805); u.lineTo(300, 775); u.lineTo(340, 830); u.closePath(); u.fill();
  // barcode-like bars
  for (let x = 160; x < 350; x += 6 + ((r() * 6) | 0)) u.fillRect(x, 870, 2 + ((r() * 4) | 0), 60);
  // bottom band
  u.fillRect(0, 975, 512, 49);

  // fade, flaking and cracks
  u.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 40; k++) {
    const x = r() * 512, y = r() * 1024, rad = 30 + r() * 110;
    const g = u.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.25 + r() * 0.45;
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, "rgba(0,0,0,0)");
    u.fillStyle = g; u.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 4200; k++) {
    u.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`;
    const s = 1 + r() * 4;
    u.fillRect(r() * 512, r() * 1024, s, s * (0.5 + r()));
  }
  u.strokeStyle = "rgba(0,0,0,0.9)"; u.lineWidth = 1;
  for (let k = 0; k < 110; k++) {
    let x = r() * 512, y = r() * 1024, a = r() * 6.28;
    u.beginPath(); u.moveTo(x, y);
    for (let m = 0; m < 4; m++) { a += (r() - 0.5) * 1.4; x += Math.cos(a) * (6 + r() * 14); y += Math.sin(a) * (6 + r() * 14); u.lineTo(x, y); }
    u.stroke();
  }
  u.globalCompositeOperation = "source-atop";
  u.fillStyle = "rgba(200,214,222,0.22)";
  u.fillRect(0, 0, 512, 1024);
  return U;
}

function paintRegion(c, h, y0, kind, tearPts, sidePts) {
  const r = rng(kind === "top" ? 101 : 202);
  const cr = genCreases(r);
  const top = kind === "top";
  c.save(); c.translate(0, y0); c.beginPath(); c.rect(0, 0, S, 512); c.clip();
  h.save(); h.translate(0, y0); h.beginPath(); h.rect(0, 0, S, 512); h.clip();

  // 1. base, faded: paler where the sun hits, darker low and inside
  c.fillStyle = top ? "#c0cacf" : "#a4aaa6";
  c.fillRect(0, 0, S, 512);
  const lg = c.createLinearGradient(0, 0, S * 0.5, 512);
  lg.addColorStop(0, top ? "rgba(235,240,242,0.35)" : "rgba(200,205,200,0.18)");
  lg.addColorStop(1, "rgba(60,58,48,0.30)");
  c.fillStyle = lg; c.fillRect(0, 0, S, 512);
  for (let k = 0; k < 70; k++) {
    const x = r() * S, y = r() * 512, rad = 40 + r() * 150;
    const light = r() < 0.45;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const col = light ? "232,238,240" : (r() < 0.5 ? "120,128,118" : "150,138,112");
    const a = 0.10 + r() * 0.2;
    g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // pale blue-green cast of the film's own tint
  for (let k = 0; k < 18; k++) {
    const x = r() * S, y = r() * 512, rad = 60 + r() * 120;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, "rgba(150,185,205,0.18)"); g.addColorStop(1, "rgba(150,185,205,0)");
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // dirt along the lower edge and the closed end
  const dg = c.createLinearGradient(0, 512, 0, 380);
  dg.addColorStop(0, "rgba(70,60,45,0.40)"); dg.addColorStop(1, "rgba(70,60,45,0)");
  c.fillStyle = dg; c.fillRect(0, 380, S, 132);
  const eg = c.createLinearGradient(0, 0, 200, 0);
  eg.addColorStop(0, "rgba(70,62,50,0.38)"); eg.addColorStop(1, "rgba(70,62,50,0)");
  c.fillStyle = eg; c.fillRect(0, 0, 200, 512);

  // height base: slow undulation so the film is never flat
  for (let k = 0; k < 60; k++) {
    const x = r() * S, y = r() * 512, rad = 30 + r() * 90;
    const g = h.createRadialGradient(x, y, 0, x, y, rad);
    const v = r() < 0.5 ? "255,255,255" : "0,0,0";
    g.addColorStop(0, `rgba(${v},${0.05 + r() * 0.08})`); g.addColorStop(1, `rgba(${v},0)`);
    h.fillStyle = g; h.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // 7. print (near side only), then faded
  if (top) {
    const P = drawPrint(r);
    c.save();
    c.translate(S, 0); c.rotate(Math.PI / 2);
    c.globalAlpha = 0.92;
    c.drawImage(P, 0, 0, 512, 1024);
    c.restore();
  }

  // 2. fine grain
  for (let k = 0; k < 16000; k++) {
    const lightSpeck = r() < 0.5;
    c.fillStyle = lightSpeck ? `rgba(255,255,250,${0.06 + r() * 0.14})` : `rgba(40,38,30,${0.06 + r() * 0.16})`;
    const s = 1 + r() * 3;
    c.fillRect(r() * S, r() * 512, s, s * (0.6 + r() * 0.8));
  }
  for (let k = 0; k < 500; k++) { // fibres and hairlines of scuffed film
    c.strokeStyle = r() < 0.5 ? "rgba(245,248,248,0.18)" : "rgba(50,45,35,0.16)";
    c.lineWidth = 1;
    const x = r() * S, y = r() * 512, a = r() * 6.28, l = 6 + r() * 16;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (let k = 0; k < 9000; k++) { // grain in the height too
    const v = 128 + (r() - 0.5) * 34;
    h.fillStyle = `rgb(${v | 0},${v | 0},${v | 0})`;
    const s = 1 + r() * 1.5;
    h.fillRect(r() * S, r() * 512, s, s);
  }

  // 5. stains: water spots (rings with darker rims), a tide mark
  const nSpots = top ? 16 : 34;
  for (let k = 0; k < nSpots; k++) {
    const x = r() * S, y = r() * 512, rad = 6 + r() * (top ? 22 : 30);
    c.fillStyle = `rgba(160,150,125,${0.12 + r() * 0.12})`;
    c.beginPath(); c.ellipse(x, y, rad, rad * (0.7 + r() * 0.3), r() * 3, 0, 6.28); c.fill();
    c.strokeStyle = `rgba(105,92,68,${0.28 + r() * 0.25})`; c.lineWidth = 1 + r() * 1.6;
    c.beginPath(); c.ellipse(x, y, rad, rad * 0.85, r() * 3, 0, 6.28); c.stroke();
    c.fillStyle = "rgba(215,222,222,0.18)";
    c.beginPath(); c.ellipse(x - rad * 0.15, y - rad * 0.1, rad * 0.45, rad * 0.35, 0, 0, 6.28); c.fill();
  }
  {
    const x = 120 + r() * 600, y = 200 + r() * 200;
    c.strokeStyle = "rgba(115,100,72,0.34)"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 8; k++) c.lineTo(x + k * 55, y + Math.sin(k * 1.3) * 30 + (r() - 0.5) * 16);
    c.stroke();
    c.strokeStyle = "rgba(115,100,72,0.14)"; c.lineWidth = 16;
    c.beginPath(); c.moveTo(x, y + 14);
    for (let k = 0; k < 8; k++) c.lineTo(x + k * 55, y + 14 + Math.sin(k * 1.3) * 30);
    c.stroke();
  }

  // 6. scuffs: milky patches
  for (let k = 0; k < 14; k++) {
    const x = r() * S, y = r() * 512, a = r() * 6.28;
    for (let m = 0; m < 22; m++) {
      c.strokeStyle = `rgba(240,244,244,${0.06 + r() * 0.12})`; c.lineWidth = 1 + r() * 2;
      const l = 30 + r() * 70, ox = (r() - 0.5) * 40, oy = (r() - 0.5) * 40;
      c.beginPath(); c.moveTo(x + ox, y + oy); c.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); c.stroke();
    }
  }

  // 3. dirt in the creases and folds (colour) + the creases themselves (height)
  for (const f of cr.folds) {
    for (const [wm, al] of [[3.2, 0.05], [1.8, 0.08], [1, 0.12]]) {
      c.strokeStyle = `rgba(85,75,58,${al})`; c.lineWidth = f.w * wm; c.lineCap = "round"; c.lineJoin = "round";
      poly(c, f.pts);
    }
    for (const [wm, al] of [[3, 0.10], [1.8, 0.16], [1, 0.26]]) {
      h.strokeStyle = `rgba(30,30,30,${al})`; h.lineWidth = f.w * wm; h.lineCap = "round"; h.lineJoin = "round";
      poly(h, f.pts);
    }
    const off = f.pts.map((p) => [p[0] + f.w * 1.8, p[1] - f.w * 1.2]);
    h.strokeStyle = "rgba(235,235,235,0.22)"; h.lineWidth = f.w * 1.4; poly(h, off);
  }
  for (const k of cr.crinkles) {
    c.strokeStyle = `rgba(80,70,52,${0.16 + r() * 0.26})`; c.lineWidth = k.w; c.lineCap = "round"; c.lineJoin = "round";
    poly(c, k.pts);
    h.strokeStyle = `rgba(20,20,20,${0.55 + r() * 0.35})`; h.lineWidth = k.w; h.lineCap = "round"; h.lineJoin = "round";
    poly(h, k.pts);
    const off = k.pts.map((p) => [p[0] + 2, p[1] - 1.5]);
    h.strokeStyle = "rgba(240,240,240,0.4)"; h.lineWidth = k.w * 0.8; poly(h, off);
  }

  // grit and grains of dirt (more inside, near the closed end and the low edge)
  const nGrit = top ? 260 : 900;
  for (let k = 0; k < nGrit; k++) {
    const x = Math.pow(r(), 1.5) * S, y = 512 - Math.pow(r(), 1.7) * 512;
    const s = 1 + r() * 3;
    c.fillStyle = r() < 0.6 ? `rgba(45,38,30,${0.4 + r() * 0.5})` : `rgba(150,132,98,${0.4 + r() * 0.4})`;
    c.fillRect(x, y, s, s);
    h.fillStyle = "rgba(255,255,255,0.5)"; h.fillRect(x, y, s, s);
  }

  // closed-end heat seal: a band of fine crimp ridges
  {
    const x0 = pxOf(-HALF_L), x1 = x0 + 38;
    c.fillStyle = "rgba(225,232,234,0.30)"; c.fillRect(x0, 0, 38, 512);
    for (let y = 0; y < 512; y += 3) {
      c.fillStyle = "rgba(70,70,60,0.25)"; c.fillRect(x0 + 4, y, 30, 1);
      h.fillStyle = "rgba(235,235,235,0.7)"; h.fillRect(x0 + 2, y, 34, 1);
      h.fillStyle = "rgba(10,10,10,0.7)"; h.fillRect(x0 + 2, y + 1, 34, 1);
    }
    h.fillStyle = "rgba(20,20,20,0.8)"; h.fillRect(x1, 0, 3, 512);
    c.fillStyle = "rgba(60,55,45,0.35)"; c.fillRect(x1, 0, 3, 512);
  }

  // 4. broken edges
  // mouth: stress-whitened, shredded tear line
  const cut = [];
  const mouth = tearPts;
  const ext = [[mouth[0][0], -30], ...mouth, [mouth[mouth.length - 1][0], 540]];
  for (let k = 0; k < ext.length - 1; k++) {
    const a = ext[k], b = ext[k + 1];
    const n = 10;
    for (let m = 0; m < n; m++) {
      const t = m / n;
      const nz = Math.abs(r() + r() - 1);
      cut.push([a[0] + (b[0] - a[0]) * t - 10 - nz * 26, a[1] + (b[1] - a[1]) * t]);
    }
  }
  cut.push([ext[ext.length - 1][0] - 10, ext[ext.length - 1][1]]);
  c.strokeStyle = "rgba(238,242,243,0.6)"; c.lineWidth = 20; c.lineJoin = "round"; poly(c, cut);
  c.strokeStyle = "rgba(90,80,62,0.25)"; c.lineWidth = 34; poly(c, cut);
  h.strokeStyle = "rgba(240,240,240,0.5)"; h.lineWidth = 8; poly(h, cut);
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  c.beginPath(); c.moveTo(cut[0][0], cut[0][1]);
  for (const p of cut) c.lineTo(p[0], p[1]);
  c.lineTo(1100, 540); c.lineTo(1100, -30); c.closePath(); c.fill();
  // sun-brittle pin holes and slits near the tear
  for (let k = 0; k < 70; k++) {
    const p = cut[(r() * cut.length) | 0];
    const x = p[0] - 6 - r() * 90, y = p[1] + (r() - 0.5) * 40;
    c.beginPath();
    if (r() < 0.5) c.ellipse(x, y, 1.5 + r() * 4, 1 + r() * 3, r() * 3, 0, 6.28);
    else { c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.6); c.rect(0, 0, 14 + r() * 40, 1.5 + r() * 2); c.restore(); }
    c.fill();
  }
  for (let k = 0; k < 40; k++) { // old crazing across the film
    const x = r() * (S - 150), y = r() * 512;
    c.beginPath(); c.ellipse(x, y, 0.8 + r() * 1.6, 0.8 + r() * 1.4, 0, 0, 6.28); c.fill();
  }
  // side edges: small bites where the film frayed
  for (const edge of sidePts) {
    for (let k = 0; k < 26; k++) {
      const x = 40 + r() * (S - 220);
      let yy = edge[0][1];
      for (let m = 0; m < edge.length - 1; m++) {
        if (x >= edge[m][0] && x <= edge[m + 1][0]) {
          yy = edge[m][1] + ((edge[m + 1][1] - edge[m][1]) * (x - edge[m][0])) / (edge[m + 1][0] - edge[m][0]);
        }
      }
      const dir = edge.dir;
      const w = 3 + r() * 9, d = 2 + r() * 7;
      c.beginPath();
      c.moveTo(x - w, yy - dir * 6); c.lineTo(x, yy + dir * d); c.lineTo(x + w, yy - dir * 6); c.closePath(); c.fill();
    }
  }
  c.globalCompositeOperation = "source-over";
  c.restore(); h.restore();
}

function makeTextures(geo) {
  const col = document.createElement("canvas");
  col.width = col.height = S;
  const hc = document.createElement("canvas");
  hc.width = hc.height = S;
  const c = col.getContext("2d"), h = hc.getContext("2d");
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, S, S);

  const regionData = (grid) => {
    const mouth = [];
    for (let j = 0; j < NJ; j++) mouth.push([pxOf(grid[NI - 1][j][0]), pyOf(grid[NI - 1][j][2])]);
    const s0 = [], s4 = [];
    for (let i = 0; i < NI; i++) {
      s0.push([pxOf(grid[i][0][0]), pyOf(grid[i][0][2])]);
      s4.push([pxOf(grid[i][NJ - 1][0]), pyOf(grid[i][NJ - 1][2])]);
    }
    s0.dir = 1; s4.dir = -1;
    return { mouth, sides: [s0, s4] };
  };
  const td = regionData(geo.top), bd = regionData(geo.bot);
  paintRegion(c, h, 0, "top", td.mouth, td.sides);
  paintRegion(c, h, 512, "bot", bd.mouth, bd.sides);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  // height -> normal map by comparing neighbours
  const src = h.getImageData(0, 0, S, S).data;
  const nc = document.createElement("canvas");
  nc.width = nc.height = S;
  const n = nc.getContext("2d");
  const out = n.createImageData(S, S);
  const H = (x, y) => src[(Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))) * 4] / 255;
  const K = 3.2;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const dx = H(x + 1, y) - H(x - 1, y);
      const dy = H(x, y + 1) - H(x, y - 1);
      let nx = -dx * K, ny = dy * K, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const o = (y * S + x) * 4;
      out.data[o] = (nx * 0.5 + 0.5) * 255;
      out.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      out.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      out.data[o + 3] = 255;
    }
  }
  n.putImageData(out, 0, 0);
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace;
  return { map, normalMap };
}

// ---------------------------------------------------------------- model
export default function make() {
  const geo = buildGeometry();
  const { map, normalMap } = makeTextures(geo);
  const mat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.55,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.5, // the ragged torn mouth is cut out in the texture; the film itself is milky and solid
  });
  const mesh = new THREE.Mesh(geo.geometry, mat);
  mesh.name = "ice bag";
  const g = new THREE.Group();
  g.name = "ice bag";
  g.add(mesh);
  return g;
}
