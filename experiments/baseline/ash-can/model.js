import * as THREE from "three";

// Baseline of the ash can: the same urn, rusty rings, sand bowl, stubs, dents and paint on far fewer corners.
// Fourteen sides on the foot and the top ring and twelve on the wall between, placed so that a column runs down the
// dent in the wall, through the crushed place in the top ring and into the eaten place in the foot. It is closed
// underneath.

const N = 20; // sides
const TW = 1024;
const SEAM = 1024; // strip width in px

// ---------- small helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function makeNoise(seed) {
  const r = rng(seed);
  const grid = new Float32Array(256 * 256);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (a, b, px) => grid[((b & 255) << 8) | ((((a % px) + px) % px) & 255)];
  return (x, y, px) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const fx = x - xi, fy = y - yi;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = at(xi, yi, px), b = at(xi + 1, yi, px), c = at(xi, yi + 1, px), d = at(xi + 1, yi + 1, px);
    return lerp(lerp(a, b, sx), lerp(c, d, sx), sy);
  };
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- texture ----------
// Atlas 1024 x 1024.
//  rows 0..640     body strip, row = 640 - height_mm  (u wraps round, u 0.5 is the front, +Z)
//  rows 640..704   top lip, rolled edge and deck  (arc length from the body top)
//  rows 704..768   bowl wall
//  x 0..256, rows 768..1024  the sand disc (1067 px per metre)
//  x 300..420, rows 800..820 the real stubs
function paintTexture() {
  const R = rng(20261210);
  const noise = makeNoise(77);
  const cv = makeCanvas(TW, TW);
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const wrapX = (x) => ((x % SEAM) + SEAM) % SEAM;

  // paint colour: faded dark bottle green
  const PAINT = [70, 86, 64];

  // ---- 1. base colour, faded ----
  ctx.fillStyle = `rgb(${PAINT})`;
  ctx.fillRect(0, 0, TW, 768);
  // paler top, darker low
  let g = ctx.createLinearGradient(0, 30, 0, 640);
  g.addColorStop(0, "rgba(150,165,140,0.30)");
  g.addColorStop(0.45, "rgba(120,135,115,0.06)");
  g.addColorStop(1, "rgba(15,18,14,0.38)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, TW, 640);
  // sun on the front
  g = ctx.createLinearGradient(0, 0, TW, 0);
  g.addColorStop(0, "rgba(0,0,0,0.12)");
  g.addColorStop(0.5, "rgba(200,210,190,0.14)");
  g.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, TW, 768);
  // broad soft blotches of fade and dirt (wrap round)
  for (let i = 0; i < 130; i++) {
    const x = R() * TW, y = R() * 640, rad = 24 + R() * 110;
    const light = R() < 0.4;
    const col = light ? "190,200,175" : "24,22,14";
    const a = 0.05 + R() * 0.12;
    for (const ox of [-TW, 0, TW]) {
      const rg = ctx.createRadialGradient(x + ox, y, 0, x + ox, y, rad);
      rg.addColorStop(0, `rgba(${col},${a})`); rg.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = rg; ctx.fillRect(x + ox - rad, y - rad, rad * 2, rad * 2);
    }
  }
  // chalky bleach near the top
  for (let i = 0; i < 24; i++) {
    const x = R() * TW, y = 30 + R() * 200, rad = 20 + R() * 60;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(205,210,190,0.10)"); rg.addColorStop(1, "rgba(205,210,190,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // ---- 2. fine grain ----
  for (let i = 0; i < 38000; i++) {
    const x = R() * TW, y = R() * 768, s = 1 + Math.floor(R() * 3);
    ctx.fillStyle = R() < 0.5 ? `rgba(215,225,205,${0.05 + R() * 0.12})` : `rgba(10,12,8,${0.06 + R() * 0.14})`;
    ctx.fillRect(x, y, s, s);
  }

  // ---- 3. print (own layer, eroded, then laid on the paint) ----
  const mainCtx = ctx;
  const printCv = makeCanvas(TW, 640);
  const pctx = printCv.getContext("2d");
  {
  const ctx = pctx;
  const cream = "rgb(206,199,170)";
  // two painted bands
  ctx.fillStyle = cream; ctx.fillRect(0, 640 - 560, TW, 15);
  ctx.fillRect(0, 640 - 530, TW, 5);
  // stencilled words on the front, drawn at real proportions (px are 0.89 mm wide, 1 mm tall)
  ctx.save();
  ctx.translate(512, 640 - 400); ctx.scale(1.124, 1);
  ctx.font = "bold 62px Arial, Helvetica, sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = cream;
  const lines = [["PUT IT", -38], ["OUT", 38]];
  for (const [t, y] of lines) {
    ctx.fillText(t, 0, y);
    // stencil bridges
    const total = ctx.measureText(t).width;
    let x = -total / 2;
    ctx.globalCompositeOperation = "destination-out";
    for (const ch of t) {
      const w = ctx.measureText(ch).width;
      if (ch !== " " && ch !== "P") { ctx.fillRect(x + w / 2 - 1, y - 24, 2, 48); }
      x += w;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = cream;
  }
  // cigarette pictogram above the words
  ctx.fillRect(-48, -128, 74, 9);
  ctx.fillStyle = "rgb(188,120,60)"; ctx.fillRect(26, -128, 20, 9);
  ctx.fillStyle = "rgb(60,52,46)"; ctx.fillRect(-52, -128, 6, 9);
  ctx.strokeStyle = cream; ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath(); ctx.moveTo(-30 + k * 22, -138);
    ctx.bezierCurveTo(-36 + k * 22, -150, -24 + k * 22, -158, -30 + k * 22, -170); ctx.stroke();
  }
  ctx.restore();
  // sprayed tag on the right of the front
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(18,20,18,0.62)"; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(760, 640 - 330); ctx.bezierCurveTo(800, 640 - 420, 820, 640 - 260, 860, 640 - 360);
  ctx.bezierCurveTo(880, 640 - 400, 900, 640 - 300, 930, 640 - 340); ctx.stroke();
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(190,195,180,0.5)";
  ctx.beginPath(); ctx.moveTo(770, 640 - 292); ctx.lineTo(930, 640 - 300); ctx.stroke();
  ctx.lineWidth = 5; ctx.strokeStyle = "rgba(18,20,18,0.55)";
  ctx.beginPath(); ctx.moveTo(900, 640 - 280); ctx.lineTo(930, 640 - 240); ctx.lineTo(905, 640 - 232); ctx.stroke();
  ctx.restore();
  // a paper sticker, bleached and peeling
  ctx.save();
  ctx.translate(250, 640 - 330); ctx.rotate(-0.05);
  ctx.fillStyle = "rgb(196,190,168)";
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(130, 4); ctx.lineTo(126, 50); ctx.lineTo(96, 62); ctx.lineTo(104, 92);
  ctx.lineTo(0, 88); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(90,84,70,0.55)";
  ctx.fillRect(12, 14, 80, 8); ctx.fillRect(12, 32, 100, 5); ctx.fillRect(12, 44, 70, 5); ctx.fillRect(12, 60, 52, 5);
  ctx.fillStyle = "rgba(120,100,70,0.35)"; ctx.fillRect(0, 70, 130, 18);
  ctx.strokeStyle = "rgba(30,26,20,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 88); ctx.lineTo(104, 92); ctx.lineTo(96, 62); ctx.stroke();
  ctx.restore();
  // chip the print all through: erase dabs, lighter fade over what is left
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1600; i++) {
    const x = 230 + R() * 720, y = 640 - 600 + R() * 340;
    const rad = R() < 0.9 ? 0.8 + R() * 3.2 : 4 + R() * 9;
    ctx.fillStyle = `rgba(0,0,0,${0.6 + R() * 0.4})`;
    ctx.beginPath(); ctx.ellipse(x, y, rad * 1.4, rad, R() * 3, 0, 6.3); ctx.fill();
  }
  for (let i = 0; i < 60; i++) {
    const x = 230 + R() * 720, y = 640 - 600 + R() * 340, rad = 10 + R() * 30;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(0,0,0,${0.25 + R() * 0.3})`); rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.globalCompositeOperation = "source-over";
  }
  mainCtx.drawImage(printCv, 0, 0);
  const ctx2 = mainCtx; void ctx2;

  // ---- 4/5. wear pass: rust fields, lifted edges, grime (pixel pass) ----
  const H = 768;
  const B = new Float32Array(TW * H);
  const addBump = (cx, cy, rx, ry, s) => {
    for (let y = Math.max(0, Math.floor(cy - ry * 3)); y < Math.min(H, cy + ry * 3); y++) {
      for (let x = Math.floor(cx - rx * 3); x < cx + rx * 3; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        const w = Math.exp(-(dx * dx + dy * dy));
        B[y * TW + wrapX(x)] += s * w;
      }
    }
  };
  // chips scattered over the body, heavier low and on the dragged side
  for (let i = 0; i < 210; i++) {
    const h = 0.07 + 0.56 * Math.pow(R(), 1.7);
    addBump(R() * TW, 640 - h * 1000, 4 + R() * 16, 3 + R() * 9, 0.26 + R() * 0.3);
  }
  for (let i = 0; i < 380; i++) {
    const h = 0.07 + 0.55 * Math.pow(R(), 1.3);
    addBump(R() * TW, 640 - h * 1000, 1.5 + R() * 3, 1.2 + R() * 2.5, 0.3 + R() * 0.25);
  }
  for (let i = 0; i < 45; i++) {
    const h = 0.07 + 0.28 * R();
    addBump(130 + R() * 340, 640 - h * 1000, 5 + R() * 16, 3 + R() * 9, 0.3 + R() * 0.3);
  }
  // the dent scraped to metal, the sticker's edge, the bowl bash
  addBump(430, 640 - 300, 42, 55, 0.4);
  addBump(724, 40, 50, 22, 0.35);
  addBump(936, 630, 40, 14, 0.4);
  // weld seam at u = 0.09
  for (let y = 25; y < 640; y++) {
    const h = (640 - y) / 1000;
    const wob = Math.sin(y * 0.05) * 2 + noise(y / 9, 3, 256) * 3;
    for (let dx = -5; dx <= 5; dx++) {
      const w = Math.exp(-(dx * dx) / 5);
      B[y * TW + wrapX(92 + dx + Math.round(wob))] += 0.2 * w * (0.5 + noise(y / 14, 40, 256)) * (h < 0.3 ? 1.5 : 0.8);
    }
  }
  // the bolts on the foot shoulder and the rim
  const FM = new Float32Array(TW * H);
  const img = ctx.getImageData(0, 0, TW, H);
  const d = img.data;
  for (let y = 0; y < H; y++) {
    let base, h;
    if (y < 640) {
      h = (640 - y - 0.5) / 1000;
      base = Math.max(0.82 * (1 - sstep(0.03, 0.24, h)), 0.85 * sstep(0.555, 0.615, h), 0.15);
    } else if (y < 704) { h = 0.62; base = 0.8; }
    else { h = 0.62; base = 0.52; }
    for (let x = 0; x < TW; x++) {
      const i = (y * TW + x) * 4;
      const n1 = noise(x / 32, y / 32, 32) * 0.5 + noise(x / 16, y / 16, 64) * 0.25 + noise(x / 8, y / 8, 128) * 0.15 + noise(x / 4, y / 4, 256) * 0.1;
      const F = base + (n1 - 0.5) * 0.9 + B[y * TW + x];
      FM[y * TW + x] = F;
      let r = d[i], gg = d[i + 1], b = d[i + 2];
      const fine = R();
      if (F < 0.5 && F > 0.455) {
        const k = Math.sin(((F - 0.455) / 0.045) * Math.PI * 0.5) * 0.7;
        r = lerp(r, Math.min(255, r * 1.5 + 35), k);
        gg = lerp(gg, Math.min(255, gg * 1.45 + 35), k);
        b = lerp(b, Math.min(255, b * 1.4 + 28), k);
      } else if (F >= 0.5) {
        const t = F - 0.5;
        const q = noise(x / 6, y / 6, 170);
        const lo = noise(x / 45, y / 30, 22);
        let rr = lerp(90, 114, q) * (0.78 + lo * 0.5), rg = lerp(58, 68, q) * (0.78 + lo * 0.5), rb = lerp(40, 46, q) * (0.8 + lo * 0.4);
        const deep = sstep(0.1, 0.35, t);
        rr *= 1 - 0.38 * deep; rg *= 1 - 0.38 * deep; rb *= 1 - 0.34 * deep;
        if (fine < 0.16) { rr *= 0.55; rg *= 0.55; rb *= 0.55; }
        if (fine > 0.975 && t < 0.3) { rr = lerp(rr, 182, 0.7); rg = lerp(rg, 98, 0.7); rb = lerp(rb, 44, 0.7); }
        // bare steel just inside the paint edge
        const st = 78 + fine * 22;
        const innerK = sstep(0.01, 0.07, t);
        const ir = lerp(st, rr, innerK), ig = lerp(st + 1, rg, innerK), ib = lerp(st - 1, rb, innerK);
        const a = sstep(0, 0.012, t);
        r = lerp(r, ir, a); gg = lerp(gg, ig, a); b = lerp(b, ib, a);
      }
      // grime
      let gm;
      const n2 = noise(x / 40, y / 28, 25);
      if (y < 640) {
        gm = (1 - sstep(0.03, 0.34, h)) * 0.8 + 0.12 + Math.exp(-Math.pow((h - 0.598) / 0.018, 2)) * 0.55;
        gm *= 0.45 + n2 * 1.0;
        gm += sstep(0.5, 0.8, noise(x / 5, y / 70, 205)) * 0.4 * (h > 0.08 ? 1 : 0.5);
        gm += sstep(0.45, 0.75, noise(x / 22, y / 20, 46)) * 0.28;
        gm += sstep(0.62, 0.9, noise(x / 14, y / 22, 73)) * 0.2;
      } else if (y < 704) gm = 0.25 + n2 * 0.5;
      else gm = 0.55 + n2 * 0.4;
      gm = clamp(gm, 0, 0.95);
      r = r * (1 - gm * 0.55) + 52 * gm * 0.28;
      gg = gg * (1 - gm * 0.55) + 44 * gm * 0.28;
      b = b * (1 - gm * 0.55) + 36 * gm * 0.28;
      if (y >= 704) { // ash grey dust in the bowl wall
        const k = n2 * 0.4;
        r = lerp(r, 108, k); gg = lerp(gg, 106, k); b = lerp(b, 98, k);
      }
      d[i] = r; d[i + 1] = gg; d[i + 2] = b;
    }
  }
  ctx.putImageData(img, 0, 0);

  // runs: from rust and chips downward, and from the rim
  const run = (x, y, len, w, a, col) => {
    let px = x;
    const steps = Math.ceil(len / 6);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      ctx.strokeStyle = `rgba(${col},${a * (1 - t) * (1 - t * 0.4)})`;
      ctx.lineWidth = Math.max(0.8, w * (1 - t * 0.55));
      ctx.beginPath(); ctx.moveTo(px, y + k * 6);
      px += (R() - 0.5) * 1.2;
      ctx.lineTo(px, y + (k + 1) * 6 + 0.5); ctx.stroke();
    }
  };
  let made = 0;
  for (let tries = 0; tries < 9000 && made < 70; tries++) {
    const x = Math.floor(R() * TW), y = 30 + Math.floor(R() * 560);
    if (FM[y * TW + x] > 0.53) { run(x, y, 40 + R() * 220, 1.5 + R() * 3, 0.5, "84,50,30"); made++; }
  }
  for (let i = 0; i < 60; i++) run(R() * TW, 28 + R() * 12, 50 + R() * 260, 1.2 + R() * 3.4, 0.45, "80,46,28");
  for (let i = 0; i < 26; i++) run(R() * TW, 574 + R() * 8, 14 + R() * 60, 1.5 + R() * 2.5, 0.55, "78,44,26");
  // pale dried rain streaks too
  for (let i = 0; i < 25; i++) run(R() * TW, 40 + R() * 80, 80 + R() * 260, 2 + R() * 4, 0.1, "170,175,160");

  // ---- 6. scratches and scuffs ----
  ctx.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const h = 0.62 * Math.pow(R(), 1.8) + 0.03;
    const x = R() < 0.5 ? R() * TW : 100 + R() * 330;
    const y = 640 - h * 1000;
    const ang = R() < 0.7 ? (R() - 0.5) * 0.7 : R() * 6.28;
    const len = 6 + R() * 34;
    const onRust = FM[Math.floor(y) * TW + Math.floor(wrapX(x))] > 0.5;
    ctx.strokeStyle = onRust ? `rgba(28,22,18,${0.35 + R() * 0.3})` : `rgba(196,206,192,${0.18 + R() * 0.2})`;
    ctx.lineWidth = 0.8 + R() * 0.8;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); ctx.stroke();
  }
  // a few dark scuffs where it was dragged
  for (let i = 0; i < 30; i++) {
    const x = 90 + R() * 380, y = 640 - (0.05 + R() * 0.3) * 1000;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, 14);
    rg.addColorStop(0, "rgba(20,18,14,0.28)"); rg.addColorStop(1, "rgba(20,18,14,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - 14, y - 14, 28, 28);
  }

  // ---- sand disc (x 0..256, rows 768..1024) ----
  const SX = 0, SY = 768;
  ctx.fillStyle = "rgb(116,112,102)"; ctx.fillRect(0, 768, TW, 256);
  for (let i = 0; i < 46; i++) {
    const x = R() * 256, y = SY + R() * 256, rad = 12 + R() * 40;
    const light = R() < 0.45;
    const col = light ? "206,204,196" : "58,54,46";
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(${col},${0.1 + R() * 0.16})`); rg.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 16000; i++) {
    const x = R() * 256, y = SY + R() * 256, s = R() < 0.8 ? 1 : 2;
    ctx.fillStyle = R() < 0.5 ? `rgba(220,218,208,${0.1 + R() * 0.25})` : `rgba(30,28,24,${0.1 + R() * 0.28})`;
    ctx.fillRect(x, y, s, s);
  }
  // matchsticks, leaf bits
  for (let i = 0; i < 12; i++) {
    const x = 30 + R() * 196, y = SY + 30 + R() * 196, a = R() * 6.28;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.strokeStyle = "rgba(70,50,28,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(24 + R() * 8, 0); ctx.stroke();
    ctx.fillStyle = R() < 0.5 ? "rgb(40,26,22)" : "rgb(150,40,28)";
    ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, 6.3); ctx.fill();
    ctx.restore();
  }
  for (let i = 0; i < 14; i++) {
    const x = 20 + R() * 216, y = SY + 20 + R() * 216;
    ctx.fillStyle = `rgba(${70 + R() * 40 | 0},${58 + R() * 30 | 0},${36 + R() * 20 | 0},0.75)`;
    ctx.beginPath(); ctx.ellipse(x, y, 3 + R() * 5, 1.5 + R() * 2, R() * 3, 0, 6.3); ctx.fill();
  }
  // painted stubs
  const butt = (x, y, ang, len, bent) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.fillStyle = "rgba(20,18,14,0.35)"; ctx.fillRect(-len / 2 + 2, -2, len, 9);
    ctx.fillStyle = `rgb(${200 + R() * 25 | 0},${196 + R() * 22 | 0},${180 + R() * 20 | 0})`;
    ctx.fillRect(-len / 2, -4.5, len * 0.62, 9);
    ctx.fillStyle = `rgb(${186 + R() * 14 | 0},${138 + R() * 14 | 0},${84 + R() * 12 | 0})`;
    ctx.fillRect(-len / 2 + len * 0.62, -4.5, len * 0.38, 9);
    ctx.fillStyle = "rgba(90,70,40,0.5)"; ctx.fillRect(-len / 2 + len * 0.62, -4.5, 2, 9);
    ctx.fillStyle = "rgba(34,32,30,0.9)"; ctx.fillRect(-len / 2 - 1, -4.5, 5, 9);
    ctx.fillStyle = "rgba(150,148,142,0.7)"; ctx.fillRect(-len / 2 - 3, -3, 4, 6);
    ctx.fillStyle = "rgba(120,100,60,0.4)"; ctx.fillRect(-len / 2 + 6, -4.5, 12, 9);
    if (bent) { ctx.fillStyle = "rgba(60,54,46,0.5)"; ctx.fillRect(len * 0.1, -5, 2, 10); }
    ctx.restore();
  };
  for (let i = 0; i < 22; i++) {
    const rr = 100 * Math.sqrt(R()), a = R() * 6.28;
    butt(128 + Math.cos(a) * rr, SY + 128 + Math.sin(a) * rr, R() * 6.28, 22 + R() * 14, R() < 0.35);
  }
  // ash smears over some, and a damp dark rim where the sand meets the bowl
  for (let i = 0; i < 40; i++) {
    const x = 20 + R() * 216, y = SY + 20 + R() * 216, rad = 5 + R() * 16;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, "rgba(150,148,142,0.3)"); rg.addColorStop(1, "rgba(150,148,142,0)");
    ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g = ctx.createRadialGradient(128, SY + 128, 96, 128, SY + 128, 132);
  g.addColorStop(0, "rgba(40,32,24,0)"); g.addColorStop(1, "rgba(40,32,24,0.65)");
  ctx.fillStyle = g; ctx.fillRect(0, SY, 256, 256);

  // ---- real stubs patch (x 300..420, rows 800..820): t 0 burnt end .. 1 filter end ----
  const px0 = 300, py0 = 800;
  g = ctx.createLinearGradient(px0, 0, px0 + 120, 0);
  g.addColorStop(0, "rgb(38,36,34)");
  g.addColorStop(0.1, "rgb(120,118,112)");
  g.addColorStop(0.16, "rgb(176,164,132)");
  g.addColorStop(0.28, "rgb(222,217,198)");
  g.addColorStop(0.6, "rgb(214,209,190)");
  g.addColorStop(0.62, "rgb(190,146,92)");
  g.addColorStop(0.7, "rgb(204,160,104)");
  g.addColorStop(1, "rgb(186,140,84)");
  ctx.fillStyle = g; ctx.fillRect(px0, py0, 120, 20);
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = R() < 0.5 ? "rgba(40,34,26,0.2)" : "rgba(255,250,235,0.2)";
    ctx.fillRect(px0 + R() * 120, py0 + R() * 20, 1 + R() * 2, 1);
  }
  ctx.fillStyle = "rgba(60,44,28,0.3)"; ctx.fillRect(px0, py0 + 14, 120, 6);
  ctx.fillStyle = "rgba(130,90,40,0.45)"; ctx.fillRect(px0 + 40, py0 + 4, 22, 10);

  // the stub that lies flat is painted on the sand, from the standing stubs' own picture
  {
    const x = 0.01, z = 0.075, len = 0.03 * Math.sin(1.35), az = 2.2;
    ctx.save();
    ctx.translate(128 + x * 1067, 896 - z * 1067);
    ctx.rotate(Math.atan2(-Math.cos(az), Math.sin(az)));
    ctx.fillStyle = "rgba(30,26,20,0.4)";
    ctx.fillRect(0, -2, len * 1067, 8);
    ctx.drawImage(cv, 300, 800, 120, 20, 0, -4, len * 1067, 8);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function deform(x, y, z) {
  let r = Math.hypot(x, z);
  const th = Math.atan2(x, z);
  // 1. a dent in the left of the front, low-middle
  {
    const dt = wrapA(th + 0.5) * Math.max(r, 0.1) / 0.075;
    const dy = (y - 0.30) / 0.1;
    const w = Math.exp(-(dt * dt + dy * dy));
    r -= 0.03 * w;
    y -= 0.006 * w;
  }
  // 2. a crushed rim at the right-front
  if (r > 0.1) {
    const dt = wrapA(th - 1.3) * r / 0.085;
    const wr = Math.exp(-dt * dt) * sstep(0.575, 0.62, y) * sstep(0.113, 0.125, r);
    y -= 0.022 * wr;
    r -= 0.012 * wr;
  }
  // 3. the foot eaten at the back-right
  if (y < 0.013) {
    const dt = wrapA(th - 2.6) / 0.4;
    y += 0.011 * Math.exp(-dt * dt);
  }
  const k = Math.hypot(x, z) > 1e-6 ? r / Math.hypot(x, z) : 1;
  return [x * k, y, z * k];
}

// a revolved chain of rings; each ring {r, y, row}; uvFn overrides the mapping
function loft(rings, opts = {}) {
  const pos = [], uv = [], idx = [];
  const ringStart = [];
  for (const ring of rings) {
    ringStart.push(pos.length / 3);
    const pt = ring.r < 1e-6 ? 1 : N + 1;
    for (let i = 0; i < pt; i++) {
      const u = i / N;
      const th = (u - 0.5) * Math.PI * 2;
      let x = ring.r * Math.sin(th), z = ring.r * Math.cos(th), y = ring.y;
      if (!opts.noDeform) [x, y, z] = deform(x, y, z);
      pos.push(x, y, z);
      if (opts.planar) uv.push((128 + (ring.r * Math.sin(th)) * 1067) / TW, 1 - (768 + 128 - (ring.r * Math.cos(th)) * 1067) / TW);
      else uv.push(u, 1 - ring.row / TW);
    }
  }
  for (let k = 0; k < rings.length - 1; k++) {
    const a0 = ringStart[k], b0 = ringStart[k + 1];
    const apex = rings[k + 1].r < 1e-6;
    for (let i = 0; i < N; i++) {
      const a = a0 + i, b = a0 + i + 1;
      if (apex) idx.push(a, b, b0);
      else { const c = b0 + i, dd = b0 + i + 1; idx.push(a, b, dd, a, dd, c); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // close the seam: average the first and last normal of each ring
  const nrm = geo.attributes.normal;
  let off = 0;
  for (const ring of rings) {
    if (ring.r >= 1e-6) {
      const a = off, b = off + N;
      const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
      const l = Math.hypot(nx, ny, nz) || 1;
      nrm.setXYZ(a, nx / l, ny / l, nz / l); nrm.setXYZ(b, nx / l, ny / l, nz / l);
      off += N + 1;
    } else off += 1;
  }
  return geo;
}


// a wall ring at a height, and the height of the sand by distance from the middle
const hrow = (r, y) => ({ r, y, row: 640 - y * 1000 });
const sandY = (r) => (r > 0.075 ? lerp(0.616, 0.622, (0.112 - r) / 0.037) : r > 0.035 ? lerp(0.622, 0.626, (0.075 - r) / 0.04) : lerp(0.626, 0.628, (0.035 - r) / 0.035));

export default function make(step) {
  const under = step === "under";
  const tex = paintTexture();
  // Columns in degrees. Both sets start on the dent in the wall. The rings you see the edge of (the foot and the
  // top ring) take more of them than the wall between: with fourteen, one also falls on the crushed place in the
  // top ring and one on the eaten place in the foot.
  const DENT = -28.65;
  const columns = (n) => Array.from({ length: n + 1 }, (_, i) => DENT + (360 * i) / n);
  const COLS = columns(under ? 12 : 14), WALL = columns(12), N2 = WALL.length - 1;

  // ---- the detailed model's rings, read for their smooth shading ----
  const BODY = [0.066, 0.16, 0.25, 0.34, 0.43, 0.52, 0.61];
  const det = {
    foot: [hrow(0.143, 0), hrow(0.15, 0.012), hrow(0.15, 0.05)],
    step: [hrow(0.15, 0.05), hrow(0.136, 0.066)],
    body: BODY.map((y) => hrow(0.136, y)),
    lip: [[0.136, 0.61, 640], [0.146, 0.622, 655.6], [0.146, 0.634, 667.6], [0.14, 0.64, 676.1], [0.124, 0.64, 692.1]].map(([r, y, row]) => ({ r, y, row })),
    bowl: [[0.124, 0.64, 704], [0.119, 0.629, 716.1], [0.112, 0.616, 730.8]].map(([r, y, row]) => ({ r, y, row })),
  };
  const shell = {};
  for (const k of Object.keys(det)) shell[k] = loft(det[k]).attributes.normal;
  // the shading of a part at an angle, between rings k and k + 1 (t of the way)
  function shade(part, k, deg, t = 0) {
    const f = ((((deg + 180) / 360) * N) % N + N) % N, i = Math.floor(f), s = f - i, A = shell[part];
    const get = (ring, c) => new THREE.Vector3().fromBufferAttribute(A, ring * (N + 1) + c);
    const at = (ring) => get(ring, i).lerp(get(ring, i + 1), s);
    const n = at(k);
    if (t > 0) n.lerp(at(k + 1), t);
    return n.normalize();
  }

  // ---- mesh ----
  const pos = [], uv = [], nor = [], idx = [];
  function vert(p, u, v, n) {
    pos.push(...p); uv.push(u, v); nor.push(n.x, n.y, n.z);
    return pos.length / 3 - 1;
  }
  const point = (r, y, deg, plain) => {
    const th = (deg * Math.PI) / 180, x = r * Math.sin(th), z = r * Math.cos(th);
    return plain ? [x, y, z] : deform(x, y, z);
  };
  const corner = (ring, deg, n) => vert(point(ring.r, ring.y, deg), deg / 360 + 0.5, 1 - ring.row / TW, n);
  const ring = (part, k, cols = COLS) => cols.map((d) => corner(det[part][k], d, shade(part, k, d)));
  const band = (a, b) => {
    for (let i = 0; i < a.length - 1; i++) idx.push(a[i], a[i + 1], b[i + 1], a[i], b[i + 1], b[i]);
  };

  // joins two rings with different columns, a the lower
  function zip(a, at, b, bt) {
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      if (j === b.length - 1 || (i < a.length - 1 && at[i + 1] <= bt[j + 1])) { idx.push(a[i], a[i + 1], b[j]); i++; }
      else { idx.push(a[i], b[j + 1], b[j]); j++; }
    }
  }

  // foot: one face from the ground (its little chamfer doesn't show at 2 m), then the step in
  const GROUND = { r: 0.1475, y: 0, row: 640 };
  band(COLS.map((d) => corner(GROUND, d, shade("foot", 1, d))), ring("foot", 2));
  zip(ring("step", 0), COLS, ring("step", 1, WALL), WALL);

  // wall: two rings, with corners only down the dent
  const wallAt = (deg, y) => {
    let k = 0;
    while (k < BODY.length - 2 && y > BODY[k + 1]) k++;
    return { y, i: corner(hrow(0.136, y), deg, shade("body", k, deg, (y - BODY[k]) / (BODY[k + 1] - BODY[k]))) };
  };
  const lines = WALL.map((d, i) => {
    // (column 0, which is also column N2, runs down the dent)
    const off = i === N2 ? 0 : i === N2 - 1 ? -1 : i;
    const ys = off === 0 ? [0.2, 0.3, 0.4] : Math.abs(off) === 1 ? [0.3] : [];
    return [0.066, ...ys, 0.61].map((y) => wallAt(d, y));
  });
  for (let c = 0; c < N2; c++) {
    const a = lines[c], b = lines[c + 1];
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      if (j === b.length - 1 || (i < a.length - 1 && a[i + 1].y <= b[j + 1].y)) { idx.push(a[i].i, b[j].i, a[i + 1].i); i++; }
      else { idx.push(a[i].i, b[j].i, b[j + 1].i); j++; }
    }
  }

  // top ring: the roll, out and over, and its flat top
  const L1 = ring("lip", 1);
  zip(ring("lip", 0, WALL), WALL, L1, COLS);
  const edge = { r: 0.1447, y: 0.6375, row: 672 };
  const L2 = COLS.map((d) => corner(edge, d, shade("lip", 2, d, 0.55)));
  band(L1, L2);
  const L3 = ring("lip", 4);
  band(L2, L3);
  // bowl wall, down to the sand: it ends exactly where the flat sand begins, so no seam shows between them
  const SAND = 0.62, EDGE = { r: 0.1142, y: SAND, row: 726.3 };
  const low = COLS.map((d) => corner(EDGE, d, shade("bowl", 1, d, 0.7)));
  band(ring("bowl", 0), low);

  // a flat face over corners taken round the circle
  function cap(v, up) {
    let a = 0, b = v.length - 1, turn = true;
    while (b - a > 1) {
      const t = turn ? [v[a], v[a + 1], v[b]] : [v[a], v[b - 1], v[b]];
      if (turn) a++; else b--;
      turn = !turn;
      if (up) idx.push(...t); else idx.push(t[0], t[2], t[1]);
    }
  }
  const round = COLS.slice(0, -1);
  // sand: flat, its picture laid flat as before
  const UP = new THREE.Vector3(0, 1, 0);
  cap(round.map((d) => {
    const p = point(EDGE.r, EDGE.y, d);
    return vert(p, (128 + p[0] * 1067) / TW, 1 - (896 - p[2] * 1067) / TW, UP);
  }), true);
  // underneath: closed with one rusty face
  const DOWN = new THREE.Vector3(0, -1, 0);
  cap(round.map((d) => {
    const p = point(GROUND.r, GROUND.y, d);
    return vert(p, (300 + p[0] * 900) / TW, 1 - (603 + p[2] * 240) / TW, DOWN);
  }), false);

  // the four stubs that stand up: three sides and an end, facing out (the detailed model's are inside out)
  function standing(x, z, tilt, az, len, flip) {
    const rad = 0.0042;
    const base = new THREE.Vector3(x, sandY(Math.hypot(x, z)) - 0.006, z);
    const dir = new THREE.Vector3(Math.sin(tilt) * Math.sin(az), Math.cos(tilt), Math.sin(tilt) * Math.cos(az)).normalize();
    const t1 = new THREE.Vector3().crossVectors(dir, UP).normalize();
    const t2 = new THREE.Vector3().crossVectors(dir, t1).normalize();
    const rowOf = (i) => 1 - (800 + (i / 3) * 20) / TW;
    const ux = (t) => (300 + (flip ? 1 - t : t) * 120) / TW;
    const at = (i, t) => {
      const a = (i / 3) * Math.PI * 2;
      const n = t1.clone().multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a));
      return vert(base.clone().addScaledVector(dir, len * (1 - t)).addScaledVector(n, rad).toArray(), ux(t), rowOf(i), n);
    };
    const bottom = [0, 1, 2, 3].map((i) => at(i, 1)), top = [0, 1, 2, 3].map((i) => at(i, 0));
    for (let i = 0; i < 3; i++) idx.push(bottom[i], top[i + 1], top[i], bottom[i], bottom[i + 1], top[i + 1]);
    const end = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2;
      const p = base.clone().addScaledVector(dir, len).addScaledVector(t1, Math.cos(a) * rad).addScaledVector(t2, Math.sin(a) * rad);
      return vert(p.toArray(), ux(0), rowOf(2.5), dir);
    });
    idx.push(end[0], end[1], end[2]);
  }
  standing(-0.04, 0.05, 0.35, 0.8, 0.026, false);
  standing(0.045, -0.02, 0.2, -1.0, 0.024, false);
  standing(-0.06, -0.04, 0.9, -2.4, 0.027, true);
  standing(0.07, 0.05, 0.5, 0.3, 0.022, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.2, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "ash can";
  const group = new THREE.Group();
  group.name = "ash can";
  group.add(mesh);
  return group;
}
