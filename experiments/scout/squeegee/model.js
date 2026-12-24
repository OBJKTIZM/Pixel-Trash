import * as THREE from "three";

// A brass window squeegee, lying as it would fall: on its clamp jaw and grip.
// +Z is the rubber blade, -Z the butt of the grip. Metres.

const S = 512;
const PI = Math.PI;

// channel
const CX0 = -0.172, CX1 = 0.170, ZF = 0.142, ZB = 0.118, CY0 = 0.0015, CY1 = 0.0125, CC = 0.0045;
const CYM = (CY0 + CY1) / 2;
const BLADE0 = -0.132;          // left of this the slot is empty: the rubber has slid

// handle rings: z, radius, axis height (the neck kinks up from the clamp)
const HR = [
  { z: 0.067, r: 0.0115, y: 0.0160 },
  { z: 0.022, r: 0.0122, y: 0.0186 },
  { z: 0.013, r: 0.0208, y: 0.0193 },
  { z: -0.052, r: 0.0180, y: 0.0202 },
  { z: -0.126, r: 0.0236, y: 0.0218 },
  { z: -0.150, r: 0.0172, y: 0.0222 },
];
const HS = [0];
for (let i = 1; i < HR.length; i++) HS.push(HS[i - 1] + Math.hypot(HR[i].z - HR[i - 1].z, HR[i].r - HR[i - 1].r));
const HLEN = HS[HS.length - 1];

// ---- atlas: each island maps a range in metres (a, b) to a rectangle of pixels
function isle(x, y, w, h, a0, a1, b0, b1) {
  const px = (a, b) => [x + (a - a0) / (a1 - a0) * w, y + (b - b0) / (b1 - b0) * h];
  return { x, y, w, h, px, sx: w / Math.abs(a1 - a0), sy: h / Math.abs(b1 - b0),
    uv: (a, b) => { const p = px(a, b); return [p[0] / S, 1 - p[1] / S]; } };
}
const I = {
  front: isle(0, 0, 512, 32, CX0, CX1, CY1, CY0),
  top: isle(0, 34, 512, 48, CX0, CX1, ZB + CC, ZF),
  backU: isle(0, 84, 512, 22, CX0, CX1, 0, 1),
  backL: isle(0, 108, 512, 22, CX0, CX1, 0, 1),
  bot: isle(0, 132, 512, 30, CX0, CX1, ZF, ZB + CC),
  clampT: isle(2, 166, 196, 154, -0.051, 0.051, 0.064, 0.144),
  clampB: isle(204, 166, 196, 154, -0.051, 0.051, 0.064, 0.144),
  clampF: isle(406, 166, 102, 24, -0.051, 0.051, 0.018, -0.001),
  end: isle(406, 194, 64, 34, ZB, ZF, CY1, CY0),
  butt: isle(406, 232, 80, 80, -0.02, 0.02, 0.02, -0.02),
  grip: isle(0, 324, 512, 140, 0, HLEN, 0, 8),
  blade: isle(0, 468, 512, 20, CX0, CX1, 0, 1),
  loose: isle(0, 492, 256, 20, 0, 1, 0, 1),
};

// ---- texture
function paint() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d", { willReadFrequently: true });

  const BRASS = "#98824d", RUBBER = "#262523", BLADE = "#1b1a18";
  g.fillStyle = BRASS; g.fillRect(0, 0, S, S);
  g.fillStyle = BLADE; g.fillRect(0, 466, S, 46);

  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); g.clip(); fn(); g.restore(); };
  // soft round dab, radii in pixels
  const dab = (x, y, rx, ry, rgb, al) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${al})`); gr.addColorStop(0.55, `rgba(${rgb},${al * 0.6})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore();
  };
  // ragged patch: many small faint dabs, dense in the middle. radii in metres
  const patch = (r, a, b, ra, rb, rgb, al, n, size = 0.0022) => {
    const [x, y] = r.px(a, b);
    for (let i = 0; i < n; i++) {
      const t = rnd() * PI * 2, q = Math.pow(rnd(), 0.65);
      const s = size * (0.35 + rnd() * 0.9);
      dab(x + Math.cos(t) * q * ra * r.sx, y + Math.sin(t) * q * rb * r.sy, s * r.sx, s * r.sy, rgb, al * (0.5 + rnd()));
    }
  };
  // dried water: a mottled chalky film, a little heavier where parts of its rim dried
  const water = (r, a, b, ra, rb, k = 1) => {
    patch(r, a, b, ra, rb, "196,190,166", 0.11 * k, 100, 0.0028);
    patch(r, a + ra * 0.55, b - rb * 0.3, ra * 0.45, rb * 0.55, "204,200,178", 0.08 * k, 30, 0.002);
    const [x, y] = r.px(a, b);
    const p1 = rnd() * 6, p2 = rnd() * 6;
    for (let i = 0; i < 260; i++) {
      const t = rnd() * PI * 2;
      const w = 0.93 + 0.14 * Math.sin(2 * t + p1) + 0.09 * Math.sin(5 * t + p2) + (rnd() - 0.5) * 0.2;
      const fade = Math.max(0, 0.25 + 0.75 * Math.sin(t + p2));
      const s = 0.0006 + rnd() * 0.0011;
      dab(x + Math.cos(t) * w * ra * r.sx, y + Math.sin(t) * w * rb * r.sy, s * r.sx, s * r.sy, "210,205,182", 0.19 * k * fade);
    }
    for (let i = 0; i < 40; i++)
      dab(x + (rnd() - 0.5) * 1.7 * ra * r.sx, y + (rnd() - 0.5) * 1.7 * rb * r.sy, 1.3, 1.3, "214,209,188", 0.24 * k);
  };
  // tarnish: dark brown stain first, then dull green inside it
  const tarnish = (r, a, b, ra, rb, k = 1) => {
    patch(r, a, b, ra * 1.45, rb * 1.3, "70,58,32", 0.20 * k, 90, 0.0024);
    patch(r, a, b, ra, rb, "76,122,98", 0.48 * k, 160, 0.0020);
    patch(r, a, b, ra * 0.5, rb * 0.6, "106,148,122", 0.32 * k, 60, 0.0015);
    for (let i = 0; i < 26; i++) {
      const [x, y] = r.px(a + (rnd() - 0.5) * ra * 1.2, b + (rnd() - 0.5) * rb * 1.2);
      dab(x, y, 1.4, 1.4, "52,70,50", 0.35);
    }
  };
  // a painted step: dark line with a light lip beside it
  const groove = (r, a0, b0, a1, b1, wd = 1.6, dx = 0, dy = 1.6, al = 1) => {
    const p = r.px(a0, b0), q = r.px(a1, b1);
    g.lineCap = "round";
    g.lineWidth = wd; g.strokeStyle = `rgba(48,38,18,${0.62 * al})`;
    g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
    g.strokeStyle = `rgba(232,212,150,${0.42 * al})`;
    g.beginPath(); g.moveTo(p[0] + dx, p[1] + dy); g.lineTo(q[0] + dx, q[1] + dy); g.stroke();
  };

  // channel: soft handled darkening along its length
  clip(I.top, () => {
    for (let i = 0; i < 14; i++) patch(I.top, CX0 + rnd() * (CX1 - CX0), ZB + rnd() * 0.024, 0.028, 0.01, i % 2 ? "66,52,26" : "214,190,122", 0.04, 20, 0.008);
    groove(I.top, CX0, ZF - 0.0065, CX1, ZF - 0.0065, 2.0, 0, 2.2, 0.85);   // rolled lip
    // corners: both ends, and tight against the jaw
    tarnish(I.top, CX0 + 0.006, ZB + CC + 0.004, 0.017, 0.010);
    tarnish(I.top, CX0 + 0.004, ZF - 0.004, 0.010, 0.006, 0.8);
    tarnish(I.top, CX1 - 0.005, ZB + CC + 0.004, 0.019, 0.011);
    tarnish(I.top, -0.050, ZB + CC + 0.003, 0.013, 0.011);
    tarnish(I.top, 0.050, ZB + CC + 0.002, 0.009, 0.008, 0.85);
    water(I.top, -0.108, 0.132, 0.019, 0.0085);
    water(I.top, -0.079, 0.135, 0.011, 0.0065, 0.9);
    water(I.top, 0.112, 0.130, 0.008, 0.005, 0.6);
  });
  clip(I.front, () => {
    // the empty slot
    const [x0, y0] = I.front.px(CX0, CYM + 0.0024), [x1, y1] = I.front.px(BLADE0 + 0.004, CYM - 0.0024);
    g.fillStyle = "#17140e"; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = "rgba(236,214,150,0.65)"; g.fillRect(x0, y1, x1 - x0, 2.5);
    g.fillStyle = "rgba(60,46,20,0.6)"; g.fillRect(x0, y0 - 2, x1 - x0, 2);
    tarnish(I.front, CX0 + 0.004, CY0 + 0.001, 0.012, 0.003, 0.9);
    tarnish(I.front, CX1 - 0.004, CY0 + 0.001, 0.012, 0.003, 0.9);
  });
  for (const r of [I.backU, I.backL]) clip(r, () => {
    tarnish(r, CX0 + 0.004, 0.5, 0.015, 0.45);
    tarnish(r, CX1 - 0.004, 0.5, 0.017, 0.45);
    if (r === I.backU) { water(r, -0.100, 0.5, 0.012, 0.33, 0.7); tarnish(r, -0.049, 0.85, 0.009, 0.3, 0.7); }
  });
  clip(I.bot, () => {
    tarnish(I.bot, CX0 + 0.005, ZB + 0.010, 0.014, 0.010);
    tarnish(I.bot, CX1 - 0.005, ZB + 0.010, 0.014, 0.010);
    water(I.bot, 0.095, 0.130, 0.018, 0.008);
  });
  clip(I.end, () => {
    patch(I.end, ZB + 0.008, CYM, 0.008, 0.005, "82,122,96", 0.35, 70);
    const [x0, y0] = I.end.px(ZF - 0.010, CYM + 0.0028), [x1, y1] = I.end.px(ZF, CYM - 0.0028);
    g.fillStyle = "#1b1813"; g.fillRect(x0, y0, x1 - x0 + 2, y1 - y0);
    g.fillStyle = "rgba(236,214,150,0.55)"; g.fillRect(x0, y1, x1 - x0, 2);
  });

  // clamp jaw and yoke
  for (const r of [I.clampT, I.clampB]) clip(r, () => {
    for (let i = 0; i < 12; i++) patch(r, (rnd() - 0.5) * 0.08, 0.07 + rnd() * 0.07, 0.018, 0.018, i % 2 ? "66,52,26" : "214,190,122", 0.045, 18, 0.008);
    // the jaw's folded edge
    groove(r, -0.046, 0.1155, 0.046, 0.1155, 2.4, 0, 2.6);
    // pressed panel down the yoke
    groove(r, -0.019, 0.108, -0.0045, 0.075, 2.0, 2.0, 0, 0.55);
    groove(r, 0.019, 0.108, 0.0045, 0.075, 2.0, -2.0, 0, 0.55);
    // tarnish in the inner corners where jaw meets channel
    tarnish(r, -0.046, 0.117, 0.009, 0.008, 0.85);
    tarnish(r, 0.046, 0.117, 0.006, 0.006, 0.6);
  });
  clip(I.clampT, () => {
    // screw with a slot
    const [x, y] = I.clampT.px(0, 0.129), rx = 0.0075 * I.clampT.sx, ry = 0.0075 * I.clampT.sy;
    dab(x + 1.5, y + 2.5, rx * 1.55, ry * 1.55, "40,30,12", 0.75);
    g.fillStyle = "#8d7743"; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); g.fill();
    dab(x - rx * 0.25, y - ry * 0.3, rx * 0.8, ry * 0.8, "232,210,146", 0.55);
    g.strokeStyle = "rgba(44,33,14,0.9)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(x - rx * 0.8, y + ry * 0.35); g.lineTo(x + rx * 0.8, y - ry * 0.35); g.stroke();
    water(I.clampT, 0.024, 0.127, 0.015, 0.010);
    water(I.clampT, 0.011, 0.106, 0.008, 0.008, 0.7);
  });
  clip(I.clampF, () => {
    tarnish(I.clampF, -0.048, 0.002, 0.009, 0.004, 0.7);
    groove(I.clampF, -0.05, 0.0118, 0.05, 0.0118, 1.6, 0, 1.6);
  });

  // handle: brass stem, then the ribbed rubber grip
  const G = I.grip;
  clip(G, () => {
    const gx = (s) => G.px(s, 0)[0];
    g.fillStyle = RUBBER; g.fillRect(gx(HS[2]) - 6, G.y - 1, G.w, G.h + 2);
    // ferrule ring where the grip seats
    g.fillStyle = "rgba(58,44,20,0.34)"; g.fillRect(gx(HS[1]), G.y, gx(HS[2]) - 6 - gx(HS[1]), G.h);
    groove(G, HS[1] - 0.006, 0, HS[1] - 0.006, 8, 2.4, 2.6, 0);
    for (let i = 0; i < 70; i++) dab(gx(HS[1] - rnd() * 0.006), G.y + rnd() * G.h, 5, 4, "52,42,22", 0.16);
    water(G, 0.022, 3.2, 0.008, 1.0, 0.55);
    // ribs: round-topped rings, soft light and dark sides
    const r0 = HS[2] + 0.014, r1 = HS[4] - 0.012, pitch = 0.0085;
    for (let s = r0; s <= r1; s += pitch) {
      const x = gx(s), w = pitch * G.sx;
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, "rgba(0,0,0,0.75)"); gr.addColorStop(0.2, "rgba(0,0,0,0.2)");
      gr.addColorStop(0.45, "rgba(176,171,158,0.34)"); gr.addColorStop(0.7, "rgba(120,116,108,0.12)");
      gr.addColorStop(1, "rgba(0,0,0,0.75)");
      g.fillStyle = gr; g.fillRect(x, G.y, w, G.h);
    }
    for (const s of [r0 - 0.003, r1 + 0.009]) {
      g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(gx(s), G.y, 3, G.h);
      g.fillStyle = "rgba(150,146,134,0.35)"; g.fillRect(gx(s) + 3, G.y, 3, G.h);
    }
    // grime in the grip, and rubber gone pale where the hand sat (angle 3..5 is the top)
    for (let i = 0; i < 12; i++) patch(G, HS[2] + rnd() * 0.02, rnd() * 8, 0.01, 0.9, "126,108,76", 0.13, 14, 0.004);
    patch(G, HS[3] - 0.008, 3.6, 0.034, 1.3, "146,137,116", 0.085, 120, 0.004);
    patch(G, HS[4] + 0.002, 5.2, 0.012, 1.8, "150,136,104", 0.12, 80, 0.003);
  });
  clip(I.butt, () => {
    const [x, y] = I.butt.px(0, 0);
    g.fillStyle = RUBBER; g.fillRect(I.butt.x - 1, I.butt.y - 1, I.butt.w + 2, I.butt.h + 2);
    g.lineWidth = 3; g.strokeStyle = "rgba(150,146,134,0.4)"; g.beginPath(); g.arc(x, y, 24, 0, PI * 2); g.stroke();
    g.fillStyle = "#0e0d0c"; g.beginPath(); g.arc(x, y, 10, 0, PI * 2); g.fill();
    patch(I.butt, 0.004, -0.008, 0.012, 0.008, "146,132,102", 0.12, 40, 0.003);
  });

  // rubber blade: b=0 at the channel, b=1 the wiping edge
  const B = I.blade;
  clip(B, () => {
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(0, B.y, S, 4);
    g.fillStyle = "rgba(128,124,112,0.28)"; g.fillRect(0, B.y + B.h - 4, S, 4);
    for (let i = 0; i < 260; i++) {
      const x = (i % 3 ? rnd() * S : S * (0.55 + rnd() * 0.45));
      dab(x, B.y + B.h * (0.45 + rnd() * 0.6), 4 + rnd() * 9, 2 + rnd() * 4, "120,112,96", 0.09);
    }
    // perished: hairline cracks running in from the edge
    for (const [a, len] of [[0.031, 0.9], [0.096, 0.65], [0.104, 0.45], [0.137, 0.8], [-0.085, 0.5]]) {
      let [x] = B.px(a, 0), y = B.y + B.h;
      for (let k = 0; k < 6; k++) {
        const nx = x + (rnd() - 0.35) * 4, ny = y - B.h * len / 6;
        g.lineWidth = 2.6 * (1 - k / 7); g.strokeStyle = "rgba(4,4,3,0.95)";
        g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        x = nx; y = ny;
      }
    }
  });
  const L = I.loose;
  clip(L, () => {
    // the bead that used to sit in the channel
    g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(L.x, L.y + 5, L.w, 2);
    g.fillStyle = "rgba(130,126,114,0.26)"; g.fillRect(L.x, L.y + 2, L.w, 3);
    g.fillStyle = "rgba(130,126,114,0.14)"; g.fillRect(L.x, L.y + L.h - 3, L.w, 3);
    for (let i = 0; i < 160; i++) {
      const x = L.x + L.w * Math.pow(rnd(), 0.6);
      dab(x, L.y + rnd() * L.h, 4 + rnd() * 9, 2 + rnd() * 4, "118,108,90", 0.11);
    }
    for (const a of [0.34, 0.58, 0.79]) {
      let x = L.x + a * L.w, y = L.y + L.h;
      for (let k = 0; k < 5; k++) {
        const nx = x + (rnd() - 0.4) * 5, ny = y - 2.6;
        g.lineWidth = 2.4 * (1 - k / 6); g.strokeStyle = "rgba(4,4,3,0.95)";
        g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        x = nx; y = ny;
      }
    }
  });

  // grain and slow unevenness over everything
  const img = g.getImageData(0, 0, S, S), d = img.data;
  const lat = [];
  for (let i = 0; i < 33 * 33; i++) lat.push(rnd() - 0.5);
  const noise = (x, y, c) => {
    const fx = x / c, fy = y / c, ix = Math.floor(fx) % 32, iy = Math.floor(fy) % 32;
    const tx = fx % 1, ty = fy % 1, u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
    const at = (i, j) => lat[j * 33 + i];
    return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const k = 1 + (rnd() - 0.5) * 0.085 + noise(x, y, 38) * 0.13 + noise(x + 200, y + 90, 17) * 0.07;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---- geometry helpers
function builder() {
  const P = [], N = [], U = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
  // triangle wound to face `out`; flat unless normals are given
  function tri(p, uv, out, n) {
    let order = [0, 1, 2];
    let f = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (dot(f, out) < 0) { order = [0, 2, 1]; f = f.map((v) => -v); }
    f = unit(f);
    for (const i of order) { P.push(...p[i]); N.push(...(n ? n[i] : f)); U.push(...uv[i]); }
  }
  function quad(p, uv, out, n) {
    for (const k of [[0, 1, 2], [0, 2, 3]])
      tri(k.map((i) => p[i]), k.map((i) => uv[i]), out, n && k.map((i) => n[i]));
  }
  function fan(p, uv, out) {
    for (let i = 1; i < p.length - 1; i++) tri([p[0], p[i], p[i + 1]], [uv[0], uv[i], uv[i + 1]], out);
  }
  function geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    return g;
  }
  return { tri, quad, fan, geo, unit };
}

function channel(b) {
  // cross-section (z, y): flat slotted front, flat top and bottom, ridged back
  const c = [[ZF, CY0], [ZF, CY1], [ZB + CC, CY1], [ZB, CYM], [ZB + CC, CY0]];
  const faces = [
    { i: 0, isl: I.front, out: [0, 0, 1], map: (x, k) => [x, c[k][1]] },
    { i: 1, isl: I.top, out: [0, 1, 0], map: (x, k) => [x, c[k][0]] },
    { i: 2, isl: I.backU, out: [0, 1, -1], map: (x, k) => [x, k === 2 ? 1 : 0] },
    { i: 3, isl: I.backL, out: [0, -1, -1], map: (x, k) => [x, k === 3 ? 0 : 1] },
    { i: 4, isl: I.bot, out: [0, -1, 0], map: (x, k) => [x, c[k][0]] },
  ];
  for (const f of faces) {
    const k0 = f.i, k1 = (f.i + 1) % 5;
    const p = (x, k) => [x, c[k][1], c[k][0]];
    b.quad([p(CX0, k0), p(CX1, k0), p(CX1, k1), p(CX0, k1)],
      [f.isl.uv(...f.map(CX0, k0)), f.isl.uv(...f.map(CX1, k0)), f.isl.uv(...f.map(CX1, k1)), f.isl.uv(...f.map(CX0, k1))], f.out);
  }
  for (const [x, s] of [[CX0, -1], [CX1, 1]])
    b.fan(c.map(([z, y]) => [x, y, z]), c.map(([z, y]) => I.end.uv(z, y)), [s, 0, 0]);
}

function clamp(b) {
  const sec = [
    { z: 0.1436, w: 0.0500, y0: 0.0000, y1: 0.0166, c: 0.0045 },
    { z: 0.1120, w: 0.0470, y0: 0.0000, y1: 0.0172, c: 0.0050 },
    { z: 0.0660, w: 0.0084, y0: 0.0096, y1: 0.0224, c: 0.0028 },
  ];
  const ring = (s) => {
    const m = (s.y0 + s.y1) / 2;
    return [[-s.w, m, s.z], [-s.w + s.c, s.y1, s.z], [s.w - s.c, s.y1, s.z], [s.w, m, s.z], [s.w - s.c, s.y0, s.z], [-s.w + s.c, s.y0, s.z]];
  };
  const out = [[-0.6, 1, 0], [0, 1, 0], [0.6, 1, 0], [0.6, -1, 0], [0, -1, 0], [-0.6, -1, 0]];
  for (let j = 0; j < 2; j++) {
    const a = ring(sec[j]), d = ring(sec[j + 1]);
    for (let k = 0; k < 6; k++) {
      const l = (k + 1) % 6, isl = k < 3 ? I.clampT : I.clampB;
      const p = [a[k], a[l], d[l], d[k]];
      b.quad(p, p.map((q) => isl.uv(q[0], q[2])), out[k]);
    }
  }
  const f = ring(sec[0]);
  b.fan(f, f.map((q) => I.clampF.uv(q[0], q[1])), [0, 0, 1]);
}

function handle(b) {
  const n = 8;
  const ang = (k) => -PI / 2 + PI / 8 + k * PI / 4;   // a flat face underneath
  const pt = (i, k) => [HR[i].r * Math.cos(ang(k)), HR[i].y + HR[i].r * Math.sin(ang(k)), HR[i].z];
  // slope of each band, as the z part of its normal
  const slope = [];
  for (let i = 0; i < HR.length - 1; i++) {
    const dr = HR[i + 1].r - HR[i].r, dz = HR[i].z - HR[i + 1].z, l = Math.hypot(dr, dz);
    slope.push([dz / l, dr / l]);   // [radial, z]
  }
  const nrm = (band, ringI, k) => {
    let [rad, nz] = slope[band];
    // the long rubber bulges are soft: share normals at the waist and the butt
    const other = ringI === 3 ? (band === 2 ? 3 : 2) : null;
    if (other !== null) { rad = (rad + slope[other][0]) / 2; nz = (nz + slope[other][1]) / 2; }
    return b.unit([rad * Math.cos(ang(k)), rad * Math.sin(ang(k)), nz]);
  };
  for (let i = 0; i < HR.length - 1; i++) {
    for (let k = 0; k < n; k++) {
      const p = [pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)];
      const uv = [I.grip.uv(HS[i], k), I.grip.uv(HS[i], k + 1), I.grip.uv(HS[i + 1], k + 1), I.grip.uv(HS[i + 1], k)];
      const m = ang(k) + PI / 8;
      const [rad, nz] = slope[i];
      b.quad(p, uv, [rad * Math.cos(m), rad * Math.sin(m), nz], [nrm(i, i, k), nrm(i, i, k + 1), nrm(i, i + 1, k + 1), nrm(i, i + 1, k)]);
    }
  }
  const foot = [...Array(n).keys()].map((k) => pt(0, k));
  b.fan(foot, foot.map((q) => I.clampF.uv(q[0] * 3, q[1] - 0.008)), [0, 0, 1], true);
  const last = HR.length - 1;
  const end = [...Array(n).keys()].map((k) => pt(last, k));
  b.fan(end, end.map((q) => I.butt.uv(q[0], q[1] - HR[last].y)), [0, 0, -1], false);
}

function blade(b) {
  // the part still in the channel: x, lip length, edge height
  const st = [
    { x: BLADE0, x2: BLADE0 + 0.007, d: 0.0082, y: CYM - 0.0004 },
    { x: -0.020, x2: -0.020, d: 0.0094, y: CYM },
    { x: 0.070, x2: 0.070, d: 0.0058, y: CYM - 0.0012 },
    { x: CX1, x2: CX1, d: 0.0092, y: CYM - 0.0008 },
  ];
  const root = ZF - 0.0002, h = 0.0026;
  const sec = st.map((s) => ({
    rt: [s.x, CYM + h, root], rb: [s.x, CYM - h, root],
    e: [s.x2, s.y, ZF + s.d],
  }));
  for (let j = 0; j < st.length - 1; j++) {
    const a = sec[j], c = sec[j + 1], A = st[j], C = st[j + 1];
    const u = (x, t) => I.blade.uv(x, t);
    b.quad([a.rt, c.rt, c.e, a.e], [u(A.x, 0), u(C.x, 0), u(C.x2, 1), u(A.x2, 1)], [0, 1, 0]);
    b.quad([a.rb, c.rb, c.e, a.e], [u(A.x, 0), u(C.x, 0), u(C.x2, 1), u(A.x2, 1)], [0, -1, 0]);
  }
  const a = sec[0];
  b.tri([a.rt, a.e, a.rb], [I.blade.uv(BLADE0, 0.2), I.blade.uv(BLADE0 + 0.004, 0.7), I.blade.uv(BLADE0 + 0.008, 0.2)], [-1, 0, -0.5]);

  // the part hanging out of the end: a flat limp strip, bead and lip, twisting as it flops
  const path = [
    // centre x, y, z, half width, twist (radians, lifts the bead side)
    [CX1, CYM, ZF + 0.0006, 0.0086, 0.0],
    [0.1870, 0.0064, 0.1385, 0.0096, 0.34],
    [0.1985, 0.0052, 0.1190, 0.0100, 0.66],
    [0.1950, 0.0022, 0.0930, 0.0100, 0.20],
    [0.1840, 0.0007, 0.0680, 0.0098, 0.05],
    [0.1940, 0.0062, 0.0400, 0.0090, 0.62],
  ];
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]));
  const rows = path.map(([x, y, z, w, tw], i) => {
    const p = path[Math.max(0, i - 1)], q = path[Math.min(path.length - 1, i + 1)];
    let tx = q[0] - p[0], tz = q[2] - p[2];
    if (i === 0) { tx = 1; tz = 0; }
    const l = Math.hypot(tx, tz);
    tx /= l; tz /= l;
    // side vector points to the lip (+z at the mouth)
    const sx = -tz * Math.cos(tw), sz = tx * Math.cos(tw), sy = -Math.sin(tw);
    const lip = [x + sx * w, Math.max(0.0002, y + sy * w), z + sz * w];
    const bead = [x - sx * w, Math.max(0.0002, y - sy * w), z - sz * w];
    return { bead, lip };
  });
  // torn tip: one corner runs on further than the other
  const tip = rows[rows.length - 1];
  tip.lip[0] -= 0.011;
  tip.lip[2] -= 0.001;
  const rn = rows.map((r, i) => {
    const p = rows[Math.max(0, i - 1)], q = rows[Math.min(rows.length - 1, i + 1)];
    const t = new THREE.Vector3((q.bead[0] + q.lip[0]) - (p.bead[0] + p.lip[0]), (q.bead[1] + q.lip[1]) - (p.bead[1] + p.lip[1]), (q.bead[2] + q.lip[2]) - (p.bead[2] + p.lip[2]));
    const s = new THREE.Vector3().subVectors(new THREE.Vector3(...r.lip), new THREE.Vector3(...r.bead));
    const n = s.cross(t).normalize();
    if (n.y < 0) n.negate();
    return n.toArray();
  });
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], c = rows[i + 1];
    const u0 = len[i] / len[len.length - 1], u1 = len[i + 1] / len[len.length - 1];
    b.quad([a.bead, c.bead, c.lip, a.lip], [I.loose.uv(u0, 0), I.loose.uv(u1, 0), I.loose.uv(u1, 1), I.loose.uv(u0, 1)],
      [0, 1, 0], [rn[i], rn[i + 1], rn[i + 1], rn[i]]);
  }
}

export default function make() {
  const map = paint();
  const brass = new THREE.MeshStandardMaterial({ map, roughness: 0.46, metalness: 0.5 });
  const rubber = new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });

  // the handle's one geometry carries both brass stem and rubber grip
  const bb = builder(); channel(bb); clamp(bb);
  const stem = builder(), grip = builder();
  handle({
    unit: stem.unit,
    quad: (p, uv, out, n) => (p[0][2] > HR[1].z + 1e-6 ? stem : grip).quad(p, uv, out, n),
    fan: (p, uv, out, foot) => (foot ? stem : grip).fan(p, uv, out),
  });
  const rb = builder(); blade(rb);

  const group = new THREE.Group();
  group.name = "squeegee";
  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  add(bb.geo(), brass, "channel");
  add(stem.geo(), brass, "handle");
  add(grip.geo(), rubber, "grip");
  add(rb.geo(), rubber, "blade");

  // origin on the ground under the middle
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
