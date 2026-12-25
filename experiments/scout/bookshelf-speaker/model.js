import * as THREE from "three";

// Bookshelf speaker, grille gone. Metres, Y up, front +Z.
const A = 0.11, H = 0.36, ZF = 0.096, ZB = -0.105, C = 0.006;
const TEX = 1024, S = 1750, SB = 1200;

// round parts on the front
const WOOF = { x: 0, y: 0.167, r: 0.082, n: 14 };
const TWEET = { x: 0, y: 0.292, r: 0.035, n: 10 };
const PORT = { x: 0.035, y: 0.047, r: 0.026 };
const PEGS = [[-0.081, 0.322], [0.079, 0.320], [-0.083, 0.027], [0.083, 0.027]];

// crushed top right corner
const XD = 0.060, YD = 0.300, ZD = ZF - C - 0.052;
const FMID = [0.090, 0.335], TMID = [0.083, ZF - C - 0.027], RMID = [0.331, ZF - C - 0.021];

// Texture regions: canvas = [a*u + c*v + e, b*u + d*v + f]
const REG = {
  front: [S, 0, 0, -S, A * S, H * S],
  left: [S, 0, 0, -S, 388 - ZB * S, H * S],          // u = z
  right: [0, S, S, 0, 0, 634 + ZF * S],              // u = -z (turned a quarter)
  top: [S, 0, 0, -S, 633 + A * S, 634 - ZB * S],     // u = x, v = -z
  back: [SB, 0, 0, -SB, 891, H * SB],                // u = -x
};
const CHIP = [760, 438, 130, 130], FLAP = [893, 438, 130, 96];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- texture ---------------- */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const R = rng(41);
  const rr = (a, b) => a + (b - a) * R();

  const at = (reg, u, v) => {
    const m = REG[reg];
    return [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];
  };
  const soft = (x, y, r, col, al) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${col},${al})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const dot = (x, y, r, style) => {
    g.fillStyle = style;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };

  // black ash vinyl everywhere
  g.fillStyle = "#2a2927";
  g.fillRect(0, 0, TEX, TEX);

  // ash pores, running up the sides/front/back, front-to-back on top
  const ash = (x, y, w, h, along) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const count = (w * h) / 110;
    for (let i = 0; i < count; i++) {
      const px = x + R() * w, py = y + R() * h, len = rr(5, 30);
      const lift = R() < 0.62;
      g.fillStyle = lift ? `rgba(150,142,128,${rr(0.05, 0.14)})` : `rgba(0,0,0,${rr(0.1, 0.28)})`;
      if (along === "v") g.fillRect(px, py, rr(0.8, 1.6), len);
      else g.fillRect(px, py, len, rr(0.8, 1.6));
    }
    // broad slow figure
    for (let i = 0; i < 14; i++) soft(x + R() * w, y + R() * h, rr(40, 120), R() < 0.5 ? "0,0,0" : "128,118,104", rr(0.05, 0.11));
    g.restore();
  };
  ash(0, 0, 385, 630, "v");
  ash(387, 0, 370, 630, "v");
  ash(759, 0, 265, 434, "v");
  ash(0, 634, 632, 360, "h");     // right side, turned: height runs along x
  ash(633, 634, 386, 360, "v");

  // thin pale dust haze, back part of the top only
  g.save(); g.beginPath(); g.rect(633, 634, 386, 358); g.clip();
  for (let i = 0; i < 620; i++) {
    const x = 633 + R() * 386, t = Math.pow(R(), 1.8);
    soft(x, 634 + t * 250, rr(7, 20), "168,164,154", rr(0.018, 0.05));
  }
  g.restore();

  /* ----- exposed chipboard ----- */
  const chipPatch = (x0, y0, w, h) => {
    // fills current clip with chipboard: flat chips and flecks, close in tone
    g.fillStyle = "#a08c6c"; g.fillRect(x0, y0, w, h);
    const tones = ["181,164,134", "170,151,118", "134,118,92", "116,102,80", "158,146,122"];
    for (let i = 0; i < (w * h) / 14; i++) {
      const x = x0 + R() * w, y = y0 + R() * h, lx = rr(1.8, 4.6), ly = lx * rr(0.3, 0.65), an = rr(-0.7, 0.7);
      g.fillStyle = `rgba(${tones[(R() * tones.length) | 0]},${rr(0.45, 0.9)})`;
      g.save(); g.translate(x, y); g.rotate(an);
      g.beginPath(); g.moveTo(-lx, rr(-0.5, 0.5)); g.lineTo(rr(-1, 1), -ly); g.lineTo(lx, rr(-0.5, 0.5)); g.lineTo(rr(-1, 1), ly); g.fill();
      g.restore();
    }
    for (let i = 0; i < (w * h) / 40; i++) {
      g.fillStyle = R() < 0.5 ? "rgba(84,72,56,0.55)" : "rgba(196,182,154,0.6)";
      g.fillRect(x0 + R() * w, y0 + R() * h, 1.4, 1.4);
    }
  };
  // damp has got in at the foot: greyer, puffed up, splitting into layers
  const swell = (reg, u0, u1) => {
    const n = Math.round((u1 - u0) * 900);
    for (let i = 0; i < n; i++) {
      const [x, y] = at(reg, rr(u0, u1), Math.pow(R(), 1.6) * 0.017);
      soft(x, y, rr(5, 12), "118,113,102", rr(0.2, 0.45));
    }
    for (let i = 0; i < n; i++) {
      const [x, y] = at(reg, rr(u0, u1), rr(0.001, 0.016));
      soft(x, y, rr(2, 4.5), R() < 0.55 ? "180,172,156" : "72,66,56", rr(0.3, 0.6));
      const [lx, ly] = at(reg, rr(u0, u1), rr(0.001, 0.01));
      g.fillStyle = `rgba(66,58,46,${rr(0.25, 0.55)})`;
      if (reg === "right") g.fillRect(lx, ly, 1.3, rr(4, 12));
      else g.fillRect(lx, ly, rr(4, 12), 1.3);
    }
  };
  // soft ragged patch from many small dabs around a polygon in face coords
  const ragged = (reg, pts, torn, jit = 6, foot = null) => {
    const P = pts.map(([u, v]) => at(reg, u, v));
    const out = [], edge = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.ceil(L / 7));
      const run = [];
      for (let k = 0; k < n; k++) {
        const t = k / n;
        run.push([a[0] + (b[0] - a[0]) * t + rr(-jit, jit), a[1] + (b[1] - a[1]) * t + rr(-jit, jit)]);
      }
      if (torn.includes(i)) {
        if (!edge.length || !torn.includes(i - 1)) edge.push([]);
        edge[edge.length - 1].push(...run);
      }
      out.push(...run);
    }
    const path = new Path2D();
    out.forEach((p, i) => (i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1])));
    path.closePath();
    for (const p of out) if (R() < 0.55) {
      const x = p[0] + rr(-3, 3), y = p[1] + rr(-3, 3), r = rr(0.6, 2.4);
      path.moveTo(x + r, y); path.arc(x, y, r, 0, Math.PI * 2);
    }
    const xs = out.map((p) => p[0]), ys = out.map((p) => p[1]);
    const x0 = Math.min(...xs) - 10, y0 = Math.min(...ys) - 10;
    const w = Math.max(...xs) - x0 + 10, h = Math.max(...ys) - y0 + 10;
    g.save(); g.clip(path, "nonzero");
    chipPatch(x0, y0, w, h);
    if (foot) swell(reg, ...foot);
    // shade thrown onto the board by the lifted skin
    for (const e of edge) for (const p of e) soft(p[0] + 1.5, p[1] + 2.5, rr(4, 8), "34,27,18", 0.28);
    g.restore();
    // the torn edge of the vinyl: a thin dark line, thick and thin
    g.lineCap = "round";
    for (const e of edge) for (let i = 1; i < e.length; i++) {
      g.strokeStyle = `rgba(20,17,13,${rr(0.6, 0.95)})`; g.lineWidth = rr(0.8, 2.6);
      g.beginPath(); g.moveTo(e[i - 1][0], e[i - 1][1]); g.lineTo(e[i][0], e[i][1]); g.stroke();
    }
  };

  // front: under the loose flap
  ragged("front", [[-0.077, -0.004], [-0.072, 0.03], [-0.064, 0.058], [-0.04, 0.052], [-0.022, 0.061], [-0.006, 0.043], [0.0, 0.015], [0.012, -0.004]], [0, 1, 2, 3, 4, 5, 6], 6, [-0.075, 0.01]);
  // left side: lower front corner
  ragged("left", [[0.096, -0.004], [0.096, 0.028], [0.074, 0.052], [0.055, 0.035], [0.043, 0.044], [0.022, 0.012], [-0.012, 0.008], [-0.03, -0.004]], [1, 2, 3, 4, 5, 6], 6, [-0.028, 0.094]);
  // right side: a little along the bottom at the back
  ragged("right", [[0.02, -0.004], [0.04, 0.014], [0.062, 0.022], [0.078, 0.011], [0.106, 0.016], [0.106, -0.004]], [0, 1, 2, 3], 4, [0.022, 0.106]);
  ragged("back", [[-0.11, -0.004], [-0.108, 0.035], [-0.075, 0.016], [-0.02, 0.008], [0.0, -0.004]], [1, 2, 3], 5, [-0.11, -0.005]);

  // torn skin round the crushed corner, on the three faces
  ragged("front", [[XD - 0.011, H], [XD + 0.006, H - 0.012], [FMID[0] - 0.008, FMID[1] - 0.007], [0.103, YD - 0.012], [A, YD - 0.004], [A, H]], [0, 1, 2, 3], 4);
  ragged("top", [[XD - 0.01, -(ZF - C)], [XD + 0.008, -(ZF - C - 0.016)], [TMID[0] - 0.008, -(TMID[1] - 0.005)], [0.103, -(ZD - 0.012)], [A, -(ZD - 0.006)], [A, -ZF]], [0, 1, 2, 3], 4);
  ragged("right", [[-ZF, YD - 0.012], [-(ZF - C - 0.012), YD + 0.006], [-(RMID[1] - 0.006), RMID[0] - 0.01], [-(ZD - 0.004), H - 0.008], [-(ZD - 0.014), H], [-ZF, H]], [0, 1, 2, 3], 4);

  // chipboard swatch for the crushed geometry: swollen, layered, broken
  g.save(); g.beginPath(); g.rect(CHIP[0] - 2, CHIP[1] - 2, CHIP[2] + 4, CHIP[3] + 4); g.clip();
  chipPatch(CHIP[0] - 2, CHIP[1] - 2, CHIP[2] + 4, CHIP[3] + 4);
  for (let i = 0; i < 26; i++) soft(CHIP[0] + R() * 130, CHIP[1] + R() * 130, rr(8, 24), R() < 0.55 ? "78,68,52" : "186,174,148", rr(0.18, 0.4));
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(70,60,45,${rr(0.25, 0.55)})`;
    g.save(); g.translate(CHIP[0] + R() * 130, CHIP[1] + R() * 130); g.rotate(rr(-0.5, 0.2));
    g.fillRect(0, 0, rr(6, 18), rr(1, 2.2)); g.restore();
  }
  // shade down in the hollow, pale puffed fibres on the lips
  {
    const [x, y] = CHIP;
    soft(x + 55, y + 54, 38, "46,39,28", 0.8);
    soft(x + 60, y + 58, 17, "34,29,21", 0.7);
    soft(x + 86, y + 90, 24, "198,188,166", 0.55);
    soft(x + 20, y + 66, 17, "198,188,166", 0.5);
    // the board split into swollen layers: short soft bands, none alike
    for (let i = 0; i < 16; i++) {
      const u = x + rr(20, 100), v = y + rr(28, 100), len = rr(8, 26);
      for (let k = 0; k < len; k += 2) {
        const t = k / len, th = Math.sin(t * Math.PI) * rr(1.6, 3);
        dot(u + k, v - k * 0.25 + rr(-0.8, 0.8), th, "rgba(84,72,52,0.4)");
        dot(u + k, v - k * 0.25 - 3, th * 0.8, "rgba(204,194,170,0.35)");
      }
    }
    // a tongue of torn vinyl still hanging into the break
    const pts = [[-6, 18], [18, 37], [27, 49], [50, 76], [27, 72], [12, 66], [-6, 62]];
    g.fillStyle = "#2c2a27";
    g.beginPath(); pts.forEach(([u, v], i) => (i ? g.lineTo(x + u + rr(-2, 2), y + v + rr(-2, 2)) : g.moveTo(x + u, y + v))); g.fill();
    for (let i = 0; i < 5; i++) soft(x + rr(4, 24), y + rr(44, 62), rr(5, 9), "150,142,128", 0.14);
  }
  for (let i = 0; i < 70; i++) soft(CHIP[0] + R() * 130, CHIP[1] + R() * 130, rr(2, 5), "192,182,160", rr(0.3, 0.55));
  g.restore();

  /* ----- flap swatch: vinyl face, brown paper at the torn free edge (bottom) ----- */
  {
    const [x, y, w, h] = FLAP;
    g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 6, h + 6); g.clip();
    g.fillStyle = "#32302d"; g.fillRect(x - 2, y - 2, w + 6, h + 6);
    for (let i = 0; i < 130; i++) {
      g.fillStyle = R() < 0.65 ? `rgba(150,142,128,${rr(0.07, 0.17)})` : `rgba(0,0,0,0.25)`;
      g.fillRect(x + R() * w, y + R() * h, 1.2, rr(5, 22));
    }
    g.fillStyle = "#877962"; g.fillRect(x - 2, y + h * 0.69, w + 6, h * 0.31 + 4);
    for (let i = 0; i < 420; i++) {
      dot(x + R() * w, y + h * rr(0.72, 1), rr(1, 2.8), `rgba(${R() < 0.5 ? "164,148,120" : "98,86,66"},0.6)`);
    }
    for (let i = 0; i < 90; i++) dot(x + R() * w, y + h * 0.69 + rr(-2, 2), rr(0.8, 2.2), "rgba(20,17,13,0.85)");
    // the bend catches light
    const bend = g.createLinearGradient(0, y + h * 0.18, 0, y + h * 0.5);
    bend.addColorStop(0, "rgba(160,152,138,0)"); bend.addColorStop(0.5, "rgba(160,152,138,0.28)"); bend.addColorStop(1, "rgba(160,152,138,0)");
    g.fillStyle = bend; g.fillRect(x - 2, y, w + 6, h);
    for (let i = 0; i < 70; i++) dot(x + (R() < 0.5 ? R() * 7 : w - R() * 7), y + R() * h, rr(1, 2.6), "rgba(130,118,96,0.55)");
    // ragged sides, narrowing towards the loose end
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    for (const side of [0, 1]) {
      const edge = side ? x + w + 2 : x - 2, dir = side ? -1 : 1;
      g.beginPath(); g.moveTo(edge - dir * 2, y + h * 0.1);
      for (let k = 1; k <= 14; k++) {
        const t = 0.1 + (k / 14) * 0.9;
        g.lineTo(edge + dir * (3 + (side ? 30 : 18) * t * t + rr(-3, 6)), y + h * t);
      }
      g.lineTo(edge - dir * 2, y + h + 2); g.fill();
    }
    g.restore();
  }

  /* ----- front details ----- */
  // peg holes
  for (const [u, v] of PEGS) {
    const [x, y] = at("front", u, v);
    dot(x, y + 1.8, 9.6, "rgba(140,134,122,0.75)");   // lit lower lip
    dot(x, y - 0.8, 9.4, "#1b1a18");
    dot(x, y, 7.4, "#050505");
    soft(x, y + 4, 4, "120,104,84", 0.4);
  }

  // port: black flared lip, dim tube
  {
    const [x, y] = at("front", PORT.x, PORT.y), r = PORT.r * S;
    let gr = g.createLinearGradient(x, y - r - 7, x, y + r + 7);
    gr.addColorStop(0, "#777471"); gr.addColorStop(0.45, "#3b3a39"); gr.addColorStop(1, "#171716");
    dot(x, y, r + 7, gr);
    dot(x, y, r, "#070707");
    g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
    gr = g.createRadialGradient(x, y - 13, r * 0.55, x, y - 13, r * 1.35);
    gr.addColorStop(0, "rgba(90,86,80,0)"); gr.addColorStop(1, "rgba(110,104,94,0.85)");
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (let i = 0; i < 40; i++) soft(x + rr(-0.7, 0.7) * r, y + r * rr(0.65, 0.95), rr(3, 7), "150,143,130", 0.12);
    g.restore();
    g.strokeStyle = "rgba(150,146,138,0.45)"; g.lineWidth = 2;
    g.beginPath(); g.arc(x, y, r + 0.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }

  // invented maker's name
  {
    const [x, y] = at("front", -0.046, 0.072);
    g.font = "600 17px Helvetica, Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    const name = "VELLMAR";
    let w = 0; for (const ch of name) w += g.measureText(ch).width + 3;
    let px = x - w / 2;
    for (const ch of name) {
      const cw = g.measureText(ch).width;
      g.fillStyle = "rgba(0,0,0,0.8)"; g.fillText(ch, px + cw / 2, y + 1.5);
      g.fillStyle = "#a19d93"; g.fillText(ch, px + cw / 2, y);
      px += cw + 3;
    }
  }

  // woofer: silver ring, rubber surround, paper cone, cap
  const annulus = (x, y, r0, r1, style) => {
    g.fillStyle = style;
    g.beginPath(); g.arc(x, y, r1, 0, Math.PI * 2); g.arc(x, y, r0, 0, Math.PI * 2, true); g.fill();
  };
  const grainDisc = (x, y, r0, r1, amt, n) => {
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, rad = Math.sqrt(rr(r0 * r0, r1 * r1));
      g.fillStyle = R() < 0.5 ? `rgba(255,250,240,${amt})` : `rgba(0,0,0,${amt * 1.8})`;
      g.fillRect(x + Math.cos(a) * rad, y + Math.sin(a) * rad, 1.6, 1.6);
    }
  };
  {
    const [x, y] = at("front", WOOF.x, WOOF.y), r = WOOF.r * S;
    // ring: covers the bevel and a little inside it
    const silver = g.createLinearGradient(x - r, y - r, x + r, y + r);
    silver.addColorStop(0, "#999a95"); silver.addColorStop(0.5, "#7a7b75"); silver.addColorStop(1, "#63635d");
    dot(x, y, r + 8, silver);
    grainDisc(x, y, r * 0.86, r, 0.08, 2400);
    for (let i = 0; i < 60; i++) {
      const a = rr(0.1, 0.9) * Math.PI, rad = r * rr(0.89, 0.97);
      soft(x + Math.cos(a) * rad, y + Math.sin(a) * rad, rr(4, 11), "78,66,50", rr(0.08, 0.22));
    }
    const rs = 0.0725 * S;                              // ring's inner edge
    dot(x, y, rs, "#1c1c1c");
    annulus(x, y, 0.061 * S, rs - 2, "#2c2c2c");        // rubber roll
    for (const [rad, col, lw] of [[0.0675, "rgba(150,148,142,0.28)", 6], [0.0608, "rgba(0,0,0,0.6)", 4]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, rad * S, 0, Math.PI * 2); g.stroke();
    }
    const rc = 0.06 * S;
    const cone = g.createRadialGradient(x, y, 0.024 * S, x, y, rc);
    cone.addColorStop(0, "#38383a"); cone.addColorStop(1, "#4c4c4d");
    dot(x, y, rc, cone);
    for (const rad of [0.037, 0.048]) {                 // pressed rings in the cone
      g.lineWidth = 2;
      g.strokeStyle = "rgba(0,0,0,0.28)"; g.beginPath(); g.arc(x, y, rad * S, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(170,168,162,0.14)"; g.beginPath(); g.arc(x, y - 2, rad * S, 0, Math.PI * 2); g.stroke();
    }
    grainDisc(x, y, 0, rc, 0.06, 2600);
    // dust cap
    const rk = 0.025 * S;
    dot(x, y, rk + 3, "#222223");
    const cap = g.createRadialGradient(x - 8, y - 12, 2, x, y, rk);
    cap.addColorStop(0, "#4d4d4f"); cap.addColorStop(1, "#2e2e30");
    dot(x, y, rk, cap);
    grainDisc(x, y, 0, rk, 0.05, 400);
    // dust: lying in the low side of the cone, and on top of the cap
    g.save(); g.beginPath(); g.arc(x, y, rs - 3, 0, Math.PI * 2); g.clip();
    for (let i = 0; i < 520; i++) {
      const a = Math.PI / 2 + (R() + R() + R() - 1.5) * 1.25;
      const rad = rr(0.028, 0.064) * S;
      soft(x + Math.cos(a) * rad, y + Math.sin(a) * rad, rr(3, 12), "164,156,140", rr(0.07, 0.17));
    }
    for (let i = 0; i < 900; i++) {
      const a = Math.PI / 2 + (R() + R() - 1) * 1.3, rad = rr(0.03, 0.065) * S;
      g.fillStyle = `rgba(178,170,154,${rr(0.12, 0.35)})`;
      g.fillRect(x + Math.cos(a) * rad, y + Math.sin(a) * rad, 1.7, 1.7);
    }
    for (let i = 0; i < 80; i++) soft(x + rr(-0.6, 0.6) * rk, y - rk * rr(0.25, 0.8), rr(3, 8), "168,160,146", 0.1);
    g.restore();
  }

  // tweeter
  {
    const [x, y] = at("front", TWEET.x, TWEET.y), r = TWEET.r * S;
    const plate = g.createLinearGradient(x, y - r, x, y + r);
    plate.addColorStop(0, "#514f4c"); plate.addColorStop(1, "#2b2a29");
    dot(x, y, r + 5, plate);
    grainDisc(x, y, 0.02 * S, r, 0.06, 500);
    for (const a of [0.25, 0.75, 1.25, 1.75]) {         // screws
      const px = x + Math.cos(a * Math.PI) * 0.0272 * S, py = y + Math.sin(a * Math.PI) * 0.0272 * S;
      dot(px, py + 1, 4.6, "rgba(150,146,138,0.6)"); dot(px, py, 3.8, "#161616");
      g.fillStyle = "#6e6c66"; g.fillRect(px - 2, py - 0.7, 4, 1.4);
    }
    annulus(x, y, 0.0183 * S, 0.022 * S, "#8a8b86");     // thin silver collar
    dot(x, y, 0.0183 * S, "#121212");
    const dome = g.createRadialGradient(x - 8, y - 10, 2, x, y, 0.017 * S);
    dome.addColorStop(0, "#636366"); dome.addColorStop(1, "#343437");
    dot(x, y, 0.0165 * S, dome);
    // creases where the dome is pushed in
    soft(x + 4, y - 2, 18, "0,0,0", 0.85);
    for (const [dx, dy, ex, ey] of [[2, -2, -17, -12], [4, 0, 14, -18], [3, 2, -6, 20]]) {
      for (let i = 0; i < 14; i++) {
        const t = i / 14;
        g.fillStyle = `rgba(190,188,182,${0.45 * (1 - t)})`;
        g.fillRect(x + dx + (ex - dx) * t, y + dy + (ey - dy) * t, 2.2 * (1 - t * 0.6), 2.2 * (1 - t * 0.6));
      }
    }
    for (let i = 0; i < 90; i++) {
      const a = Math.PI / 2 + (R() + R() - 1) * 1.4, rad = rr(0.001, 0.017) * S;
      soft(x + Math.cos(a) * rad, y + Math.sin(a) * rad, rr(2, 6), "172,164,148", rr(0.1, 0.22));
    }
  }

  // faint catch-light on the cabinet edges
  {
    const [x0, y0] = at("front", -A + C, H - C), [x1, y1] = at("front", A - C, 0);
    g.fillStyle = "rgba(168,160,146,0.22)";
    g.fillRect(x0 - 1, y0 - 1, XD * S + (A - C) * S, 2.5);
    g.fillRect(x0 - 1, y0, 2.5, y1 - y0);
    g.fillRect(x1 - 1.5, at("front", 0, YD - 0.02)[1], 2.5, (YD - 0.02) * S);
  }

  /* ----- back: terminal plate and label ----- */
  {
    const q = (u, v) => at("back", u, v);
    const box = (u, v, w, h, fill) => {
      const [x, y] = q(u - w / 2, v + h / 2);
      g.fillStyle = "rgba(140,134,122,0.55)"; g.fillRect(x, y + 1.5, w * SB, h * SB);
      g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(x, y - 1.5, w * SB, h * SB);
      g.fillStyle = fill; g.fillRect(x, y, w * SB, h * SB);
    };
    box(0, 0.085, 0.085, 0.06, "#1b1b1a");
    for (const [u, col] of [[-0.02, "#7b3a30"], [0.02, "#0a0a0a"]]) {
      const [x, y] = q(u, 0.08);
      dot(x, y + 1.5, 12, "rgba(150,146,138,0.5)"); dot(x, y, 11.5, col); dot(x, y, 4.5, "#8b8a84");
    }
    g.fillStyle = "#9c988d"; g.font = "bold 15px Helvetica, Arial, sans-serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("+", ...q(-0.02, 0.102)); g.fillText("−", ...q(0.02, 0.102));
    box(0, 0.24, 0.11, 0.055, "#8f8a7c");
    g.fillStyle = "#282620";
    g.font = "bold 17px Helvetica, Arial, sans-serif"; g.fillText("VELLMAR", ...q(0, 0.256));
    g.font = "12px Helvetica, Arial, sans-serif";
    g.fillText("MODEL LS-20", ...q(0, 0.24));
    g.fillText("8 OHMS   40 W", ...q(0, 0.225));
  }

  // fine grain over everything
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data, N = rng(7);
  for (let i = 0; i < d.length; i += 4) {
    const k = (N() - 0.5) * 9;
    d[i] += k; d[i + 1] += k; d[i + 2] += k;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

/* ---------------- geometry ---------------- */
function builder() {
  const pos = [], nor = [], uv = [];
  const V = (p) => new THREE.Vector3(...p);
  // p: three points, t: three canvas pixel coords, hint: rough outward dir, n: optional vertex normals
  function tri(p, t, hint, n) {
    const a = V(p[0]), fn = V(p[1]).sub(a).cross(V(p[2]).sub(a)).normalize();
    let order = [0, 1, 2];
    if (fn.dot(V(hint)) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      pos.push(...p[i]);
      const m = n ? n[i] : fn;
      nor.push(m.x, m.y, m.z);
      uv.push(t[i][0] / TEX, 1 - t[i][1] / TEX);
    }
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, geometry };
}

const px = (reg, u, v) => {
  const m = REG[reg];
  return [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]];
};
const MAP = {
  front: (p) => px("front", p[0], p[1]),
  back: (p) => px("back", -p[0], p[1]),
  left: (p) => px("left", p[2], p[1]),
  right: (p) => px("right", -p[2], p[1]),
  top: (p) => px("top", p[0], -p[2]),
  // the underside borrows a plain stretch of the top
  bottom: (p) => px("top", p[0], -p[2] * 0.9),
  chip: (p) => [CHIP[0] + 65 + (p[0] - p[2] - 0.021) * 1150, CHIP[1] + 65 - (p[1] - 0.33 - (p[0] + p[2] - 0.17) * 0.4) * 1150],
};

const ringPts = (o, r, z) => Array.from({ length: o.n }, (_, i) => {
  const a = Math.PI / 2 + (i / o.n) * Math.PI * 2;
  return [o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, z];
});

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0 });
  const sheet = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.0, side: THREE.DoubleSide, alphaTest: 0.5 });

  const B = builder();
  const h = H, a = A, c = C;

  // flat polygon (optionally with holes) on one face
  function poly(map, out, pts, holes = []) {
    const flat = (p) => {
      if (Math.abs(out[0]) > 0.5) return new THREE.Vector2(p[2], p[1]);
      if (Math.abs(out[1]) > 0.5) return new THREE.Vector2(p[0], p[2]);
      return new THREE.Vector2(p[0], p[1]);
    };
    const all = pts.concat(...holes);
    const faces = THREE.ShapeUtils.triangulateShape(pts.map(flat), holes.map((q) => q.map(flat)));
    for (const f of faces) {
      const p = f.map((i) => all[i]);
      B.tri(p, p.map(MAP[map]), out);
    }
  }
  const quad = (map, out, p0, p1, p2, p3) => {
    for (const p of [[p0, p1, p2], [p0, p2, p3]]) B.tri(p, p.map(MAP[map]), out);
  };

  /* cabinet */
  const woofHole = ringPts(WOOF, WOOF.r, ZF);
  const tweetHole = ringPts(TWEET, TWEET.r, ZF);
  poly("front", [0, 0, 1], [
    [-a + c, 0, ZF], [a - c, 0, ZF], [a - c, YD, ZF], [FMID[0], FMID[1], ZF], [XD, h - c, ZF], [-a + c, h - c, ZF],
  ], [woofHole, tweetHole]);
  poly("right", [1, 0, 0], [
    [a, 0, ZB], [a, 0, ZF - c], [a, YD, ZF - c], [a, RMID[0], RMID[1]], [a, h - c, ZD], [a, h - c, ZB + c], [a, h - c, ZB],
  ]);
  poly("left", [-1, 0, 0], [[-a, 0, ZB], [-a, 0, ZF - c], [-a, h - c, ZF - c], [-a, h - c, ZB + c], [-a, h - c, ZB]]);
  poly("back", [0, 0, -1], [[-a, 0, ZB], [a, 0, ZB], [a, h - c, ZB], [a - c, h - c, ZB], [-a + c, h - c, ZB], [-a, h - c, ZB]]);
  poly("top", [0, 1, 0], [
    [-a + c, h, ZB + c], [a - c, h, ZB + c], [a - c, h, ZD], [TMID[0], h, TMID[1]], [XD, h, ZF - c], [-a + c, h, ZF - c],
  ]);
  poly("bottom", [0, -1, 0], [[-a, 0, ZB], [a, 0, ZB], [a, 0, ZF - c], [a - c, 0, ZF], [-a + c, 0, ZF], [-a, 0, ZF - c]]);

  // chamfers
  quad("front", [-1, 0, 1], [-a + c, 0, ZF], [-a + c, h - c, ZF], [-a, h - c, ZF - c], [-a, 0, ZF - c]);
  quad("front", [0, 1, 1], [-a + c, h - c, ZF], [XD, h - c, ZF], [XD, h, ZF - c], [-a + c, h, ZF - c]);
  quad("front", [1, 0, 1], [a - c, 0, ZF], [a, 0, ZF - c], [a, YD, ZF - c], [a - c, YD, ZF]);
  quad("top", [-1, 1, 0], [-a, h - c, ZF - c], [-a + c, h, ZF - c], [-a + c, h, ZB + c], [-a, h - c, ZB + c]);
  quad("top", [1, 1, 0], [a, h - c, ZD], [a - c, h, ZD], [a - c, h, ZB + c], [a, h - c, ZB + c]);
  quad("top", [0, 1, -1], [-a + c, h, ZB + c], [a - c, h, ZB + c], [a - c, h - c, ZB], [-a + c, h - c, ZB]);
  // corners
  {
    const p = [[-a + c, h - c, ZF], [-a, h - c, ZF - c], [-a + c, h, ZF - c]];
    B.tri(p, p.map(MAP.front), [-1, 1, 1]);
  }
  for (const s of [-1, 1]) {
    quad("top", [s, 1, -1], [s * (a - c), h, ZB + c], [s * a, h - c, ZB + c], [s * a, h - c, ZB], [s * (a - c), h - c, ZB]);
  }

  /* crushed corner: swollen chipboard */
  {
    const P = {
      a: [XD, h - c, ZF], b: [XD, h, ZF - c], t: [TMID[0], h, TMID[1]], cc: [a - c, h, ZD], d: [a, h - c, ZD],
      r: [a, RMID[0], RMID[1]], e: [a, YD, ZF - c], g: [a - c, YD, ZF], f: [FMID[0], FMID[1], ZF],
      // hollow and two swollen lumps
      m: [0.089, 0.336, ZF - 0.017],
      k1: [a + 0.0035, 0.321, ZF - 0.019],
      k2: [0.083, 0.3395, ZF + 0.0045],
    };
    const faces = [
      ["a", "b", "m"], ["b", "t", "m"], ["t", "cc", "m"], ["cc", "d", "m"], ["d", "r", "m"],
      ["r", "k1", "m"], ["r", "e", "k1"], ["e", "g", "k1"], ["k1", "g", "k2"], ["k1", "k2", "m"],
      ["g", "f", "k2"], ["k2", "f", "m"], ["f", "a", "m"],
    ];
    for (const f of faces) {
      const p = f.map((k) => P[k]);
      B.tri(p, p.map(MAP.chip), [1, 1, 1]);
    }
  }

  /* round parts: hard folds between bands, smooth round each band */
  function band(o, outer, inner, r0, r1) {
    const z0 = outer[0][2], z1 = inner[0][2];
    const nAt = (i) => {
      const an = Math.PI / 2 + (i / o.n) * Math.PI * 2;
      return new THREE.Vector3((z1 - z0) * Math.cos(an), (z1 - z0) * Math.sin(an), r0 - r1).normalize();
    };
    for (let i = 0; i < o.n; i++) {
      const j = (i + 1) % o.n;
      for (const [p, n] of [
        [[outer[i], outer[j], inner[j]], [nAt(i), nAt(j), nAt(j)]],
        [[outer[i], inner[j], inner[i]], [nAt(i), nAt(j), nAt(i)]],
      ]) B.tri(p, p.map(MAP.front), [0, 0, 1], n);
    }
  }

  // woofer
  const w1 = ringPts(WOOF, 0.0735, ZF + 0.007);
  const w2 = ringPts(WOOF, 0.025, ZF - 0.019);
  band(WOOF, woofHole, w1, WOOF.r, 0.0735);
  band(WOOF, w1, w2, 0.0735, 0.025);
  {
    const apex = [WOOF.x, WOOF.y, ZF - 0.007];
    const n = (p) => new THREE.Vector3((p[0] - WOOF.x) / 0.025 * 0.68, (p[1] - WOOF.y) / 0.025 * 0.68, 0.74).normalize();
    for (let i = 0; i < WOOF.n; i++) {
      const p = [w2[i], w2[(i + 1) % WOOF.n], apex];
      B.tri(p, p.map(MAP.front), [0, 0, 1], [n(p[0]), n(p[1]), new THREE.Vector3(0, 0, 1)]);
    }
  }

  // tweeter, dome shoved in
  {
    const t1 = ringPts(TWEET, 0.0195, ZF + 0.0055);
    band(TWEET, tweetHole, t1, TWEET.r, 0.0195);
    const t2 = ringPts(TWEET, 0.0115, ZF + 0.0125);
    // sag the crown unevenly, deepest towards the upper right
    t2.forEach((p) => {
      const k = Math.max(0, ((p[0] - TWEET.x) * 0.8 + (p[1] - TWEET.y) * 0.6) / 0.0115);
      p[2] -= 0.0055 * k;
    });
    const mid = [TWEET.x + 0.0025, TWEET.y + 0.001, ZF + 0.0035];
    const faces = [];
    for (let i = 0; i < TWEET.n; i++) {
      const j = (i + 1) % TWEET.n;
      faces.push([t1[i], t1[j], t2[j]], [t1[i], t2[j], t2[i]], [t2[i], t2[j], mid]);
    }
    const sum = new Map();
    const key = (p) => p.join();
    const V = (p) => new THREE.Vector3(...p);
    for (const f of faces) {
      const n = V(f[1]).sub(V(f[0])).cross(V(f[2]).sub(V(f[0])));
      if (n.z < 0) n.negate();
      for (const p of f) {
        if (!sum.has(key(p))) sum.set(key(p), new THREE.Vector3());
        sum.get(key(p)).add(n);
      }
    }
    for (const f of faces) B.tri(f, f.map(MAP.front), [0, 0, 1], f.map((p) => sum.get(key(p)).clone().normalize()));
  }

  const body = new THREE.Mesh(B.geometry(), mat);
  body.name = "cabinet";

  /* peeling vinyl: single sheets, seen from both sides */
  const F = builder();
  const fuv = (s, t) => [FLAP[0] + 2 + s * (FLAP[2] - 4), FLAP[1] + 2 + t * (FLAP[3] - 4)];
  function strip(rows, hint) {
    const nr = rows.length, nc = rows[0].length;
    for (let r = 0; r < nr - 1; r++) for (let k = 0; k < nc - 1; k++) {
      const t0 = r / (nr - 1), t1 = (r + 1) / (nr - 1), s0 = k / (nc - 1), s1 = (k + 1) / (nc - 1);
      F.tri([rows[r][k], rows[r + 1][k], rows[r + 1][k + 1]], [fuv(s0, t0), fuv(s0, t1), fuv(s1, t1)], hint);
      F.tri([rows[r][k], rows[r + 1][k + 1], rows[r][k + 1]], [fuv(s0, t0), fuv(s1, t1), fuv(s1, t0)], hint);
    }
  }
  // front flap: stuck along the top, curling out and back up from the bottom edge
  strip([
    [[-0.063, 0.056, ZF + 0.0004], [-0.040, 0.051, ZF + 0.0004], [-0.017, 0.056, ZF + 0.0004]],
    [[-0.067, 0.031, ZF + 0.005], [-0.042, 0.028, ZF + 0.008], [-0.013, 0.035, ZF + 0.0045]],
    [[-0.071, 0.014, ZF + 0.015], [-0.043, 0.014, ZF + 0.019], [-0.009, 0.022, ZF + 0.011]],
    [[-0.068, 0.022, ZF + 0.022], [-0.045, 0.025, ZF + 0.022], [-0.015, 0.027, ZF + 0.015]],
  ], [0, 0.3, 1]);
  // side flap
  strip([
    [[-a - 0.0004, 0.044, 0.042], [-a - 0.0004, 0.051, 0.074]],
    [[-a - 0.006, 0.022, 0.040], [-a - 0.008, 0.025, 0.079]],
    [[-a - 0.014, 0.020, 0.037], [-a - 0.015, 0.015, 0.082]],
  ], [-1, 0.3, 0]);
  const flaps = new THREE.Mesh(F.geometry(), sheet);
  flaps.name = "peeling vinyl";

  const group = new THREE.Group();
  group.name = "bookshelf speaker";
  group.add(body, flaps);
  return group;
}
