import * as THREE from "three";

// Utility trailer wheel, 4.80-12 bias tire on a 12 inch pressed rim, lying flat (axle = Y).
// Units: profiles are in millimetres, converted to metres when the geometry is made.

const S = 20; // sides round the ring
const TAU = Math.PI * 2;
const N = 1024;

// Tire section (radius, height), from the inner bead over the top, tread, and the ground side.
const TIRE = [
  [153, 98], [166, 104.5], [198, 111.5], [238, 106], [257, 96], [262.5, 82],
  [262.5, 28], [257, 14], [238, 4], [205, 0], [170, 5], [153, 13],
];
// Rim: the pad edge, the dished disc, the barrel, and the rolled flange lip.
const RIM = [
  [70, 122], [106, 109], [146, 94], [151, 101], [152.5, 106], [157, 108.5],
  [163, 108], [167, 104], [169, 99],
];
const PAD_R = 70;
const PAD_Y = 122;
const BORE_R = 28;
const LUG_R = 9.5;
const LUG_PCD = 50.8;

// Texture atlas layout (rows of the 1024 canvas)
const T_ROW0 = 0, T_ROWS = 480;
const R_ROW0 = 480, R_ROWS = 192;
const P_ROW0 = 672, P_COL0 = 384, P_SIZE = 256;

function cum(P) {
  const s = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return s;
}
const tS = cum(TIRE), tL = tS[tS.length - 1];
const rS = cum(RIM), rL = rS[rS.length - 1];
const tRow = (s) => T_ROW0 + (s / tL) * T_ROWS;
const rRow = (s) => R_ROW0 + (s / rL) * R_ROWS;

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mk(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

/* ------------------------------------------------------------------ textures */

function paint() {
  const col = mk(N, N), hei = mk(N, N);
  const c = col.getContext("2d"), h = hei.getContext("2d");
  const R = mulberry(20261211);
  const rnd = (a, b) => a + (b - a) * R();
  const pick = (arr) => arr[Math.floor(R() * arr.length)];

  c.fillStyle = "#2a2724"; c.fillRect(0, 0, N, N);
  h.fillStyle = "rgb(128,128,128)"; h.fillRect(0, 0, N, N);

  const clip = (x, y, w, hh) => {
    for (const k of [c, h]) { k.save(); k.beginPath(); k.rect(x, y, w, hh); k.clip(); }
  };
  const unclip = () => { c.restore(); h.restore(); };

  // soft round blotch, wrapped round the seam
  const blot = (x, y, r, rgb, a) => {
    const one = (xx) => {
      const g = c.createRadialGradient(xx, y, 0, xx, y, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g; c.fillRect(xx - r, y - r, 2 * r, 2 * r);
    };
    one(x);
    if (x - r < 0) one(x + N);
    if (x + r > N) one(x - N);
  };
  const dab = (ctx, x, y, r, style) => {
    ctx.fillStyle = style;
    const one = (xx) => { ctx.beginPath(); ctx.arc(xx, y, r, 0, TAU); ctx.fill(); };
    one(x);
    if (x < r) one(x + N);
    if (x > N - r) one(x - N);
  };
  const grain = (x0, y0, w, hh, n, light, dark, amax) => {
    for (let k = 0; k < n; k++) {
      const x = x0 + R() * w, y = y0 + R() * hh, s = 1 + Math.floor(R() * 3.2);
      if (R() < 0.5) c.fillStyle = `rgba(${light},${(0.04 + R() * amax).toFixed(3)})`;
      else c.fillStyle = `rgba(${dark},${(0.08 + R() * amax * 1.5).toFixed(3)})`;
      c.fillRect(x, y, s, s * (R() < 0.3 ? 2 : 1));
    }
  };
  const stroke = (pts, dx, ctx, style, w, dy = 0) => {
    ctx.strokeStyle = style; ctx.lineWidth = w; ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)));
    ctx.stroke();
  };
  const crack = (x, y, ang, len, w, depth, dust) => {
    let px = x, py = y;
    const pts = [[px, py]];
    const branches = [];
    while (len > 0) {
      const st = 3 + R() * 6;
      ang += (R() - 0.5) * 0.7;
      px += Math.cos(ang) * st; py += Math.sin(ang) * st;
      pts.push([px, py]); len -= st;
      if (R() < 0.07 && depth < 2) branches.push([px, py, ang + (R() < 0.5 ? 1 : -1) * (0.8 + R() * 0.8), len * 0.5]);
    }
    for (const dx of [0, N, -N]) {
      if (dust) stroke(pts, dx, c, "rgba(138,124,104,0.30)", w + 0.4, 1);
      stroke(pts, dx, c, "rgba(4,4,4,0.72)", w);
      stroke(pts, dx, h, "rgba(10,10,10,0.75)", w + 0.5);
    }
    for (const b of branches) crack(b[0], b[1], b[2], b[3], w * 0.75, depth + 1, dust);
  };
  const scratch = (x, y, len, ang, style, w = 1) => {
    const pts = [[x, y], [x + Math.cos(ang) * len, y + Math.sin(ang) * len]];
    for (const dx of [0, N, -N]) stroke(pts, dx, c, style, w);
  };

  // 1D noise for ragged bands
  const nzT = Array.from({ length: 64 }, () => R());
  const n1 = (x) => {
    const t = (x / 16) % 64, i = Math.floor(t), f = t - i;
    const a = nzT[i % 64], b = nzT[(i + 1) % 64];
    return a + (b - a) * (f * f * (3 - 2 * f));
  };

  /* ---- rust ---- */
  const rust = (x, y, rad, dens, stretch = 1) => {
    const n = Math.round(dens * rad * rad * 0.9 + 6);
    for (let k = 0; k < n; k++) {
      const a = rnd(0, TAU), d = rad * Math.pow(R(), 0.65), t = d / rad;
      const px = x + Math.cos(a) * d * stretch, py = y + Math.sin(a) * d;
      const rr = rnd(0.8, 2.6) * (1.1 - t * 0.5);
      let style;
      const q = R();
      if (q < 0.06 && t > 0.3) style = `rgba(178,100,46,${rnd(0.35, 0.6).toFixed(2)})`;
      else if (t > 0.9 && q < 0.5) style = `rgba(232,228,214,${rnd(0.3, 0.55).toFixed(2)})`;
      else if (t < 0.5) style = `rgba(72,38,22,${rnd(0.2, 0.5).toFixed(2)})`;
      else style = `rgba(116,64,34,${rnd(0.18, 0.4).toFixed(2)})`;
      dab(c, px, py, rr, style);
      if (R() < 0.5) dab(h, px, py, rr * 0.8, `rgba(60,60,60,${rnd(0.2, 0.5).toFixed(2)})`);
    }
  };
  const run = (x, y, len, a0 = 0.35) => {
    let xx = x;
    for (let k = 0; k < len; k++) {
      xx += (R() - 0.5) * 0.35;
      const a = a0 * (1 - k / len) * (0.7 + R() * 0.5);
      c.fillStyle = `rgba(108,58,30,${a.toFixed(3)})`;
      c.fillRect(xx, y + k, 1 + (k < len * 0.3 ? 1 : 0), 1);
    }
  };
  const rustBand = (ya, yb, cover, run0 = 0.35) => {
    for (let x = 0; x < N; x += 1.5) {
      const v = n1(x) * 0.7 + n1(x * 2.3 + 11) * 0.3;
      const depth = (yb - ya) * Math.min(1, v * cover * 1.7);
      if (depth < 1) continue;
      c.fillStyle = `rgba(${pick(["84,46,26", "100,54,30", "70,40,24", "118,66,36"])},${rnd(0.45, 0.8).toFixed(2)})`;
      c.fillRect(x, ya, 2, depth);
      h.fillStyle = "rgba(70,70,70,0.35)"; h.fillRect(x, ya, 2, depth);
      for (let k = 0; k < depth / 3; k++) {
        const yy = ya + R() * depth;
        dab(c, x + rnd(-2, 2), yy, rnd(0.7, 2), `rgba(${pick(["52,28,16", "132,74,38", "150,84,40"])},${rnd(0.2, 0.5).toFixed(2)})`);
        dab(h, x, yy, rnd(0.7, 1.6), "rgba(40,40,40,0.4)");
      }
      if (R() < 0.35) dab(c, x, ya + depth, 1, "rgba(236,232,218,0.55)");
      if (R() < 0.05) run(x, ya + depth, rnd(8, 40), run0);
    }
  };

  /* ================================ TIRE ================================ */
  {
    clip(0, T_ROW0, N, T_ROWS);
    const y0 = T_ROW0, y1 = T_ROW0 + T_ROWS;
    const r4 = tRow(tS[4]), r5 = tRow(tS[5]), r6 = tRow(tS[6]), r7 = tRow(tS[7]);
    const pxv = T_ROWS / tL;
    c.fillStyle = "#1c1b1a"; c.fillRect(0, y0, N, T_ROWS);

    // 1. broad fade and dirt: chalky bloom up top, dark low, mud on the ground side
    for (let k = 0; k < 280; k++) blot(rnd(0, N), rnd(y0, r4 + 8), rnd(18, 70), "122,110,92", rnd(0.03, 0.095));
    for (let k = 0; k < 90; k++) blot(rnd(0, N), rnd(r5 - 6, r6 + 6), rnd(10, 40), "112,102,88", rnd(0.04, 0.1));
    for (let k = 0; k < 130; k++) blot(rnd(0, N), rnd(y0, y1), rnd(15, 60), "5,5,5", rnd(0.15, 0.32));
    for (let k = 0; k < 160; k++) blot(rnd(0, N), rnd(r7 - 8, y1), rnd(12, 50), "76,58,40", rnd(0.1, 0.28));
    // 2. fine grain
    grain(0, y0, N, T_ROWS, 52000, "158,146,128", "0,0,0", 0.085);

    // plain rib tread: four ribs, three grooves (grooves are mesh-flat, drawn into the normal map)
    const a = 9 * pxv, g = 6 * pxv;
    c.fillStyle = "rgba(44,41,37,0.55)"; c.fillRect(0, r5, N, r6 - r5);
    h.fillStyle = "rgb(150,150,150)"; h.fillRect(0, r5 + 2, N, r6 - r5 - 4);
    for (let gi = 0; gi < 3; gi++) {
      const yg = r5 + a * (gi + 1) + g * gi;
      c.fillStyle = "rgba(6,6,5,0.85)"; c.fillRect(0, yg, N, g);
      h.fillStyle = "rgb(38,38,38)"; h.fillRect(0, yg, N, g);
      for (let k = 0; k < 1700; k++) {
        const x = R() * N, y = yg + R() * g;
        c.fillStyle = `rgba(${pick(["150,132,104", "128,112,88", "168,150,120"])},${rnd(0.15, 0.5).toFixed(2)})`;
        c.fillRect(x, y, 1 + R() * 2, 1);
      }
      for (let k = 0; k < 70; k++) {
        const x = R() * N, len = rnd(15, 70), y = yg + g * rnd(0.3, 0.8);
        scratch(x, y, len, rnd(-0.06, 0.06), "rgba(0,0,0,0.8)", 1);
        stroke([[x, y], [x + len, y]], 0, h, "rgba(0,0,0,0.6)", 1.2);
      }
    }
    // rib crowns: barely used, slight sheen of smoother rubber
    for (let k = 0; k < 120; k++) {
      const yr = r5 + rnd(0, r6 - r5);
      blot(rnd(0, N), yr, rnd(8, 24), "84,78,70", rnd(0.05, 0.12));
    }
    // moulded rings: bead rim line and a shoulder line on both sidewalls
    for (const s of [tS[1] + 3, tS[3] + 2, tS[8] - 2, tS[10] - 2]) {
      const y = tRow(s);
      h.fillStyle = "rgb(178,178,178)"; h.fillRect(0, y, N, 2.5);
      c.fillStyle = "rgba(60,56,50,0.5)"; c.fillRect(0, y, N, 2.5);
    }

    // moulded lettering on the upper sidewall, tops toward the tread, reading along +X at the back
    const letters = (text, u, sBase, mmH, spacing = 0) => {
      let rr = 210;
      for (let i = 1; i < TIRE.length; i++) if (tS[i] >= sBase) { rr = TIRE[i][0]; break; }
      const pxu = N / (TAU * rr);
      for (const ctx of [c, h]) {
        ctx.save();
        ctx.translate(u * N, tRow(sBase));
        ctx.scale(pxu, -pxv);
        ctx.font = `bold ${mmH * 1.38}px Arial, Helvetica, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
        if (spacing && "letterSpacing" in ctx) ctx.letterSpacing = spacing + "px";
        if (ctx === c) {
          ctx.fillStyle = "rgba(150,136,114,0.65)"; ctx.fillText(text, 0, 1.1);
          ctx.fillStyle = "rgb(62,58,52)"; ctx.fillText(text, 0, 0);
        } else {
          ctx.fillStyle = "rgb(215,215,215)"; ctx.fillText(text, 0, 0);
        }
        ctx.restore();
      }
    };
    letters("HAULMARK", 0.5, tS[2] + 2, 14, 2);
    letters("4.80-12", 0.75, tS[2] + 4, 11, 1);
    letters("TUBE TYPE", 0.5 + 0.17, tS[1] + 10, 6, 1);
    letters("MAX 36 PSI", 0.5 - 0.17, tS[1] + 10, 6, 1);
    letters("TUBE TYPE", 0.12, tS[2] + 6, 6, 1);

    // 3. grime: dust on the bead, in every groove, mud low on the ground side
    for (let k = 0; k < 300; k++) {
      const y = rnd(y0, tRow(tS[2]));
      c.fillStyle = `rgba(146,128,100,${rnd(0.04, 0.2).toFixed(2)})`;
      c.fillRect(rnd(0, N), y, rnd(3, 18), rnd(1, 3));
    }
    for (let k = 0; k < 900; k++) {
      const y = rnd(r7, y1);
      c.fillStyle = `rgba(${pick(["90,70,48", "70,54,38", "110,90,64"])},${rnd(0.1, 0.4).toFixed(2)})`;
      c.fillRect(rnd(0, N), y, rnd(2, 14), rnd(1, 3));
    }
    // dust at the top face's low spots: the letters' edges
    // 5. bald, worn shoulders (smoother, a little paler)
    for (const ry of [r5, r6]) {
      for (let k = 0; k < 55; k++) {
        const x = R() * N, w = rnd(20, 90), yy = ry + rnd(-4, 4);
        c.fillStyle = `rgba(74,69,62,${rnd(0.15, 0.4).toFixed(2)})`;
        c.fillRect(x, yy, w, rnd(2, 5));
      }
    }

    // cracks: dry rot, crazing all over both sidewalls, short ones in the grooves
    const crackBand = (ya, yb, n, lmin, lmax) => {
      for (let k = 0; k < n; k++) {
        const ang = (R() < 0.82 ? 0 : Math.PI / 2) + (R() - 0.5) * 0.6 + (R() < 0.5 ? 0 : Math.PI);
        crack(rnd(0, N), rnd(ya, yb), ang, rnd(lmin, lmax), rnd(0.6, 1.3), 0, true);
      }
    };
    crackBand(y0 + 3, r4 - 2, 360, 25, 130);
    crackBand(r7, y1 - 2, 230, 25, 110);
    crackBand(r5, r6, 40, 10, 40);
    // the bulge, upper sidewall at u = 0.9: stressed, greyer, cracked denser
    blot(0.9 * N, tRow(tS[2] + 8), 44, "104,96,84", 0.3);
    for (let k = 0; k < 70; k++) crack(0.9 * N + rnd(-55, 55), tRow(tS[2]) + rnd(-18, 40), rnd(-0.4, 0.4) + (R() < 0.5 ? 0 : Math.PI), rnd(10, 60), rnd(0.7, 1.4), 0, true);

    // 6. scuffs: pale on the rubber, mostly low and on the tread
    for (let k = 0; k < 220; k++) {
      const low = R();
      const y = low < 0.45 ? rnd(r7, y1) : low < 0.8 ? rnd(r5, r6) : rnd(y0, r4);
      scratch(R() * N, y, rnd(6, 34), rnd(-0.5, 0.5) + (R() < 0.3 ? 1.4 : 0), `rgba(112,102,90,${rnd(0.15, 0.4).toFixed(2)})`, 1);
    }
    unclip();
  }

  /* ================================ RIM STRIP ================================ */
  {
    clip(0, R_ROW0, N, R_ROWS);
    const y0 = R_ROW0, y1 = R_ROW0 + R_ROWS;
    const jn0 = rRow(rS[2]), jn1 = rRow(rS[3]), lip0 = rRow(rS[4]), lip1 = rRow(rS[7]), end = rRow(rS[8]);
    c.fillStyle = "#c2bba7"; c.fillRect(0, y0, N, R_ROWS);
    // 1. faded white: yellowed, grey with dirt, darker low (toward the junction)
    for (let k = 0; k < 220; k++) blot(rnd(0, N), rnd(y0, y1), rnd(14, 60), pick(["96,86,70", "150,128,90", "110,100,84", "70,58,44"]), rnd(0.08, 0.3));
    for (let k = 0; k < 90; k++) blot(rnd(0, N), rnd(jn0 - 20, jn1 + 4), rnd(10, 35), "52,44,34", rnd(0.12, 0.3));
    // 2. grain
    grain(0, y0, N, R_ROWS, 30000, "255,250,236", "70,60,44", 0.16);
    // 3. grime: junction of disc and barrel (water sits), under the lip
    for (let k = 0; k < 200; k++) blot(rnd(0, N), rnd(jn0 - 8, jn1 + 10), rnd(5, 18), "40,32,24", rnd(0.2, 0.45));
    for (let k = 0; k < 500; k++) {
      c.fillStyle = `rgba(60,50,38,${rnd(0.1, 0.35).toFixed(2)})`;
      c.fillRect(rnd(0, N), rnd(lip1 - 2, end), rnd(2, 12), rnd(1, 3));
    }
    // 4/5. chips on the cone, then rust far along: the junction and the lip mostly rust
    for (let cl = 0; cl < 26; cl++) {
      const cxx = R() * N, cyy = rnd(y0 + 6, jn0 - 4), cn = Math.round(rnd(10, 34)), sp = rnd(14, 46);
      const t0 = (cyy - y0) / (jn0 - y0);
      blot(cxx, cyy, sp * 1.2, "60,44,30", rnd(0.12, 0.28));
      for (let k = 0; k < cn; k++) {
        const x = cxx + (R() + R() + R() - 1.5) * sp * 1.6, y = Math.min(jn0 - 2, Math.max(y0 + 2, cyy + (R() + R() - 1) * sp * 0.7));
        rust(x, y, rnd(2, 7 + t0 * 6), 1.1);
        if (R() < 0.4) run(x, y, rnd(6, Math.max(8, jn0 - y)), 0.38);
      }
    }
    rustBand(jn0 - 7, jn1 + 8, 0.95);
    rustBand(lip0 - 2, lip1 + 3, 0.85);
    // lifted flaking paint at the cone's top rim
    for (let k = 0; k < 160; k++) {
      const x = R() * N, y = y0 + rnd(0, 18);
      if (R() < 0.45) rust(x, y, rnd(2, 6), 1);
    }
    // runs from the junction and the lip, dozens, thin, some long
    for (let k = 0; k < 90; k++) run(R() * N, rnd(y0 + 20, jn0), rnd(14, jn0 - y0), rnd(0.2, 0.4));
    for (let k = 0; k < 50; k++) run(R() * N, lip1 - 1, rnd(5, 18), 0.4);
    // bent flange at u = 0.2: scraped bright and rusty
    for (let k = 0; k < 90; k++) {
      const x = 0.2 * N + rnd(-85, 85), y = rnd(lip0, lip1);
      scratch(x, y, rnd(6, 24), rnd(-0.15, 0.15), `rgba(${pick(["150,148,142", "104,100,96"])},${rnd(0.35, 0.7).toFixed(2)})`, 1.3);
    }
    for (let k = 0; k < 6; k++) rust(0.2 * N + rnd(-60, 60), rnd(lip0, lip1), rnd(5, 10), 1.6);
    // 6. scratches: pale on paint, dark on bare metal
    for (let k = 0; k < 150; k++) scratch(R() * N, rnd(y0, jn0), rnd(5, 26), rnd(-0.5, 0.5), `rgba(246,243,232,${rnd(0.25, 0.55).toFixed(2)})`, 1);
    for (let k = 0; k < 110; k++) scratch(R() * N, rnd(jn0, y1), rnd(5, 20), rnd(-0.4, 0.4), `rgba(40,32,28,${rnd(0.3, 0.6).toFixed(2)})`, 1);
    unclip();
  }

  /* ================================ PAD (flat centre, bore and lug holes) ================================ */
  {
    clip(P_COL0, P_ROW0, P_SIZE, P_SIZE);
    const sc = P_SIZE / (2 * PAD_R);
    const cx = P_COL0 + P_SIZE / 2, cy = P_ROW0 + P_SIZE / 2;
    const cx0 = () => cx, cy0 = () => cy;
    c.fillStyle = "#c4bda9"; c.fillRect(P_COL0, P_ROW0, P_SIZE, P_SIZE);
    for (let k = 0; k < 120; k++) {
      blot(rnd(P_COL0, P_COL0 + P_SIZE), rnd(P_ROW0, P_ROW0 + P_SIZE), rnd(10, 48), pick(["96,86,70", "150,128,90", "110,100,84", "70,58,44"]), rnd(0.1, 0.32));
    }
    for (let cl = 0; cl < 12; cl++) {
      const cxx = cx0() + rnd(-60, 60), cyy = cy0() + rnd(-60, 60);
      for (let k = 0; k < Math.round(rnd(8, 22)); k++) rust(cxx + rnd(-22, 22), cyy + rnd(-22, 22), rnd(2, 7), 1.1);
    }
    grain(P_COL0, P_ROW0, P_SIZE, P_SIZE, 26000, "255,250,236", "70,60,44", 0.16);
    // grime where water sits: round the bore and the lug holes
    const rustRing = (hx, hy, r0, r1, n) => {
      for (let k = 0; k < n; k++) {
        const a = rnd(0, TAU), d = rnd(r0, r1) * sc;
        rust(hx + Math.cos(a) * d, hy + Math.sin(a) * d, rnd(1.5, 5), 1);
      }
    };
    const holes = [];
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      holes.push([LUG_PCD * Math.cos(a), LUG_PCD * Math.sin(a)]);
    }
    const toPx = (X, Y) => [P_COL0 + (X + PAD_R) * sc, P_ROW0 + (PAD_R - Y) * sc];
    for (const [X, Y] of holes) {
      const [hx, hy] = toPx(X, Y);
      for (let k = 0; k < 40; k++) blot(hx + rnd(-16, 16), hy + rnd(-16, 16), rnd(4, 12), "44,34,26", rnd(0.15, 0.35));
      rustRing(hx, hy, LUG_R, LUG_R + 7, 90);
      rustRing(hx, hy, LUG_R - 1, LUG_R + 1.5, 60);
      // runs outward from each hole (away from the centre)
      for (let k = 0; k < 18; k++) {
        const d = Math.hypot(X, Y), ux = X / d, uy = -Y / d;
        let px = hx + ux * (LUG_R + 2) * sc + rnd(-6, 6), py = hy + uy * (LUG_R + 2) * sc + rnd(-6, 6);
        const len = rnd(6, 24);
        for (let m = 0; m < len; m++) {
          px += ux * 1 + (R() - 0.5) * 0.4; py += uy * 1 + (R() - 0.5) * 0.4;
          c.fillStyle = `rgba(106,56,30,${(0.35 * (1 - m / len)).toFixed(3)})`; c.fillRect(px, py, 1.4, 1.4);
        }
      }
    }
    for (let k = 0; k < 40; k++) blot(cx + rnd(-40, 40), cy + rnd(-40, 40), rnd(6, 16), "44,34,26", rnd(0.15, 0.3));
    rustRing(cx, cy, BORE_R - 1, BORE_R + 9, 220);
    // the pad's edge: chipped and rusting
    for (let k = 0; k < 140; k++) {
      const a = rnd(0, TAU), d = rnd(PAD_R - 7, PAD_R + 1) * sc;
      rust(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(2, 6), 1);
    }
    for (let k = 0; k < 40; k++) {
      const a = rnd(0, TAU), d = rnd(14, 60) * sc;
      rust(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(1.5, 4), 1);
    }
    for (let k = 0; k < 90; k++) scratch(rnd(P_COL0, P_COL0 + P_SIZE), rnd(P_ROW0, P_ROW0 + P_SIZE), rnd(5, 22), rnd(0, TAU), `rgba(246,243,232,${rnd(0.25, 0.5).toFixed(2)})`, 1);
    for (let k = 0; k < 40; k++) scratch(rnd(P_COL0, P_COL0 + P_SIZE), rnd(P_ROW0, P_ROW0 + P_SIZE), rnd(5, 16), rnd(0, TAU), `rgba(40,32,28,${rnd(0.3, 0.55).toFixed(2)})`, 1);
    // rust swatch in the corner for the bore collar
    c.fillStyle = "#5a3220"; c.fillRect(P_COL0 + 2, P_ROW0 + 2, 36, 36);
    for (let k = 0; k < 160; k++) {
      c.fillStyle = `rgba(${pick(["40,22,14", "100,54,30", "130,72,36"])},${rnd(0.2, 0.55).toFixed(2)})`;
      c.fillRect(P_COL0 + 2 + R() * 34, P_ROW0 + 2 + R() * 34, 1 + R() * 3, 1 + R() * 3);
    }
    unclip();
  }

  /* ---- normal map from the height canvas ---- */
  const blur = mk(N, N), bc = blur.getContext("2d");
  bc.filter = "blur(0.7px)"; bc.drawImage(hei, 0, 0); bc.filter = "none";
  const src = bc.getImageData(0, 0, N, N).data;
  const nrm = mk(N, N), nc = nc2(nrm);
  function nc2(cv) { return cv.getContext("2d"); }
  const out = nc.createImageData(N, N), od = out.data;
  const K = 0.013;
  const H = (x, y) => src[(Math.min(N - 1, Math.max(0, y)) * N + ((x + N) % N)) * 4];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = H(x + 1, y) - H(x - 1, y), dy = H(x, y + 1) - H(x, y - 1);
      let nx = -dx * K, ny = dy * K, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const i = (y * N + x) * 4;
      od[i] = (nx * 0.5 + 0.5) * 255; od[i + 1] = (ny * 0.5 + 0.5) * 255; od[i + 2] = (nz * 0.5 + 0.5) * 255; od[i + 3] = 255;
    }
  }
  nc.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

/* ------------------------------------------------------------------ geometry */

const angDiff = (a, b) => {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
};

// a ring lofted from a profile; disp may bend any vertex
function ring(P, sArr, L, rowFn, disp, outwardIndex) {
  const n = P.length, cols = S + 1;
  const pos = new Float32Array(n * cols * 3), uv = new Float32Array(n * cols * 2);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < cols; j++) {
      const th = ((j % S) / S) * TAU;
      let r = P[i][0], y = P[i][1];
      if (disp) { const d = disp(i, j % S, th, r, y); r = d[0]; y = d[1]; }
      const k = i * cols + j;
      pos[k * 3] = -r * Math.sin(th) * 0.001;
      pos[k * 3 + 1] = y * 0.001;
      pos[k * 3 + 2] = r * Math.cos(th) * 0.001;
      uv[k * 2] = j / S;
      uv[k * 2 + 1] = 1 - rowFn(sArr[i]) / N;
    }
  }
  const make = (flip) => {
    const idx = [];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < S; j++) {
        const a = i * cols + j, b = a + 1, c = a + cols, d = c + 1;
        if (!flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
      }
    }
    return idx;
  };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setIndex(make(false));
  geo.computeVertexNormals();
  if (outwardIndex !== undefined) {
    const k = outwardIndex * cols + 2;
    const nrm = geo.attributes.normal;
    const dot = nrm.getX(k) * pos[k * 3] + nrm.getZ(k) * pos[k * 3 + 2];
    if (dot < 0) { geo.setIndex(make(true)); geo.computeVertexNormals(); }
  }
  // close the seam: same normal on both copies of the first column
  const nrm = geo.attributes.normal;
  for (let i = 0; i < n; i++) {
    const a = i * cols, b = i * cols + S;
    const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l); nrm.setXYZ(b, x / l, y / l, z / l);
  }
  return geo;
}

function padGeometry() {
  const sc = P_SIZE / (2 * PAD_R);
  const outer = [];
  for (let j = 0; j < S; j++) {
    const th = (j / S) * TAU;
    outer.push([-PAD_R * Math.sin(th), -PAD_R * Math.cos(th)]);
  }
  const shape = new THREE.Shape();
  outer.forEach((p, i) => (i ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1])));
  shape.closePath();
  const bore = new THREE.Path();
  const BN = 16;
  const borePts = [];
  for (let j = 0; j < BN; j++) {
    const th = (j / BN) * TAU;
    borePts.push([BORE_R * Math.cos(th), BORE_R * Math.sin(th)]);
  }
  borePts.forEach((p, i) => (i ? bore.lineTo(p[0], p[1]) : bore.moveTo(p[0], p[1])));
  bore.closePath();
  shape.holes.push(bore);
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const hx = LUG_PCD * Math.cos(a), hy = LUG_PCD * Math.sin(a);
    const p = new THREE.Path();
    for (let j = 0; j < 10; j++) {
      const th = (j / 10) * TAU;
      const x = hx + LUG_R * Math.cos(th), y = hy + LUG_R * Math.sin(th);
      j ? p.lineTo(x, y) : p.moveTo(x, y);
    }
    p.closePath();
    shape.holes.push(p);
  }
  const g = new THREE.ShapeGeometry(shape);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const X = pos.getX(i), Y = pos.getY(i);
    uv.setXY(i, (P_COL0 + (X + PAD_R) * sc) / N, 1 - (P_ROW0 + (PAD_R - Y) * sc) / N);
  }
  g.rotateX(-Math.PI / 2);
  g.scale(0.001, 0.001, 0.001);
  g.translate(0, PAD_Y * 0.001, 0);
  // the bore's pressed collar, a short wall under the pad
  const wallPos = [], wallUv = [], wallIdx = [];
  const swatch = [(P_COL0 + 20) / N, 1 - (P_ROW0 + 20) / N];
  for (let j = 0; j <= BN; j++) {
    const th = ((j % BN) / BN) * TAU;
    const x = BORE_R * Math.cos(th), z = -BORE_R * Math.sin(th);
    wallPos.push(x * 0.001, PAD_Y * 0.001, z * 0.001, x * 0.001, (PAD_Y - 7) * 0.001, z * 0.001);
    wallUv.push(swatch[0], swatch[1], swatch[0], swatch[1]);
  }
  for (let j = 0; j < BN; j++) {
    const a = j * 2, b = a + 1, c = a + 2, d = a + 3;
    wallIdx.push(a, b, c, c, b, d);
  }
  const w = new THREE.BufferGeometry();
  w.setAttribute("position", new THREE.Float32BufferAttribute(wallPos, 3));
  w.setAttribute("uv", new THREE.Float32BufferAttribute(wallUv, 2));
  w.setIndex(wallIdx);
  w.computeVertexNormals();
  return [g, w];
}

/* ------------------------------------------------------------------ the model */

export default function make() {
  const { map, normalMap } = paint();

  const tireMat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  const rimMat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.68, metalness: 0.12, side: THREE.DoubleSide });

  // tire: out of round a little, with a bubble on the upper sidewall at column 18
  const thB = (18 / S) * TAU;
  const tireDisp = (i, j, th, r, y) => {
    const w = Math.max(0, Math.min(1, (r - 165) / 70));
    r *= 1 + 0.010 * Math.cos(2 * th + 0.6) * w;
    if (i === 2 || i === 3) {
      const d = Math.abs(angDiff(th, thB)), f = d < 0.64 ? Math.pow(Math.cos((d / 0.64) * Math.PI / 2), 2) : 0;
      y += (i === 2 ? 10 : 6) * f;
      r += (i === 2 ? 0 : 1.5) * f;
    }
    return [r, y];
  };
  const tireGeo = ring(TIRE, tS, tL, tRow, tireDisp, 5);

  // rim: the top flange bent up and in at column 4
  const thF = (4 / S) * TAU;
  const wt = { 3: 0.3, 4: 1, 5: 1, 6: 0.7, 7: 0.3 };
  const rimDisp = (i, j, th, r, y) => {
    const wgt = wt[i];
    if (wgt) {
      const d = Math.abs(angDiff(th, thF)), f = d < 0.95 ? Math.pow(Math.cos((d / 0.95) * Math.PI / 2), 2) : 0;
      r -= 8 * f * wgt; y += 8 * f * wgt;
    }
    return [r, y];
  };
  const rimGeo = ring(RIM, rS, rL, rRow, rimDisp);

  const [padGeo, collarGeo] = padGeometry();

  const group = new THREE.Group();
  group.name = "trailer wheel";
  const tire = new THREE.Mesh(tireGeo, tireMat); tire.name = "tire";
  const rim = new THREE.Mesh(rimGeo, rimMat); rim.name = "rim";
  const pad = new THREE.Mesh(padGeo, rimMat); pad.name = "rim centre";
  const collar = new THREE.Mesh(collarGeo, rimMat); collar.name = "bore collar";
  group.add(tire, rim, pad, collar);
  return group;
}
