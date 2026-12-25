import * as THREE from "three";

// VHS cassette, 187 x 25 x 103 mm, flap broken off, tape sagging out.
// Everything below is in millimetres; vertices are scaled to metres at the end.

const HW = 93.5, HD = 51.5, H = 25;
const STRIP_Y = 22.5;                              // lowered seat the flap sat on
const HOLE = { x: 79, y0: 3, y1: 18.5, z: 41 };    // open mouth at the front
const LAB = { x: 37, z0: -31, z1: 19 };            // face label
const WIN = { x: 62, z: -5, r: 23 };               // reel windows

// ---------- texture atlas ----------
const S = 2.6;                                     // px per mm on the main faces
const R = {
  top: { x: 0, y: 0 },
  front: { x: 0, y: 272 },
  back: { x: 0, y: 330 },
  bottom: { x: 0, y: 396, s: 1.12 },
  end: { x: 216, y: 396, s: 1.6 },
  tape: { x: 216, y: 442, w: 200, h: 26 },
  inside: { x: 216, y: 474, w: 100, h: 34 },
  pale: { x: 322, y: 474, w: 40, h: 34 },
  paper: { x: 388, y: 396, w: 50, h: 40 },
  plastic: { x: 370, y: 474, w: 100, h: 34 },
};

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let seed = 1993;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + (b - a) * rnd();
  const rgba = (col, a = 1) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;

  const soft = (x, y, r, col, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, rgba(col, a));
    gr.addColorStop(1, rgba(col, 0));
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // a ragged soft patch built from many faint dabs
  const patch = (x, y, rx, ry, n, col, a, r0, r1) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * Math.PI * 2, q = Math.pow(rnd(), 0.6);
      soft(x + Math.cos(t) * q * rx, y + Math.sin(t) * q * ry, rr(r0, r1), col, a * rr(0.5, 1));
    }
  };
  const clipped = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore();
  };
  // base colour, slow unevenness, fine grain
  const material = (x, y, w, h, col) => clipped(x, y, w, h, () => {
    g.fillStyle = rgba(col); g.fillRect(x, y, w, h);
    for (let i = 0; i < (w * h) / 900 + 4; i++) {
      const d = rnd() < 0.5 ? 9 : -9;
      soft(x + rnd() * w, y + rnd() * h, rr(14, 46), col.map((v) => Math.max(0, v + d)), 0.45);
    }
    for (let i = 0; i < (w * h) / 6; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(255,250,240,0.035)" : "rgba(0,0,0,0.09)";
      const s = rr(1, 2.4);
      g.fillRect(x + rnd() * w, y + rnd() * h, s, s);
    }
  });
  const line = (x0, y0, x1, y1, col, w = 1) => {
    g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  // a moulded groove: dark line with a light edge under it
  const groove = (x0, y0, x1, y1) => {
    const dx = Math.abs(x1 - x0) > Math.abs(y1 - y0) ? 0 : 1.4;
    const dy = dx ? 0 : 1.4;
    line(x0, y0, x1, y1, "rgba(0,0,0,0.7)", 1.6);
    line(x0 + dx, y0 + dy, x1 + dx, y1 + dy, "rgba(190,188,180,0.25)", 1.2);
  };

  const BLACK = [43, 43, 42], DUST = [150, 146, 136], GRIME = [82, 74, 62];
  const PAPER = [196, 189, 168], STAIN = [124, 98, 62], INK = [42, 48, 76];

  // whole sheet first, so nothing bleeds in from empty canvas
  material(0, 0, 512, 512, BLACK);

  // ----- top face -----
  const T = R.top;
  const tx = (x) => T.x + (x + HW) * S, tz = (z) => T.y + (z + HD) * S;

  // edges catching the light
  line(tx(-HW), tz(-50), tx(HW), tz(-50), "rgba(200,198,190,0.22)", 2.4);
  line(tx(-HW), tz(36), tx(HW), tz(36), "rgba(205,202,194,0.34)", 2.6);
  line(tx(-HW), tz(38), tx(HW), tz(38), "rgba(0,0,0,0.65)", 3);
  line(tx(-HW), tz(49.6), tx(HW), tz(49.6), "rgba(200,198,190,0.25)", 2);
  for (const s of [-1, 1]) line(tx(s * 92.6), tz(-50), tx(s * 92.6), tz(36), "rgba(200,198,190,0.17)", 2);

  // moulded plate round the windows and label
  groove(tx(-89), tz(-36), tx(89), tz(-36));
  groove(tx(-89), tz(26), tx(89), tz(26));
  groove(tx(-89), tz(-36), tx(-89), tz(26));
  groove(tx(89), tz(-36), tx(89), tz(26));

  // insert arrow and maker's name
  g.fillStyle = "rgba(160,157,148,0.75)";
  g.beginPath(); g.moveTo(tx(0), tz(34)); g.lineTo(tx(-4.5), tz(28.5)); g.lineTo(tx(4.5), tz(28.5)); g.fill();
  g.font = "bold 14px Arial, Helvetica, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("ORVIK", tx(-62), tz(31.2));
  g.fillText("T-120", tx(62), tz(31.2));
  for (let i = 0; i < 5; i++) groove(tx(-30), tz(-47 + i * 2.3), tx(30), tz(-47 + i * 2.3));

  // windows with reels
  const windowAt = (cx, cz, packR, spin, mould) => {
    const x = tx(cx), y = tz(cz), r = WIN.r * S;
    g.save();
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
    g.fillStyle = "rgb(27,33,34)"; g.fillRect(x - r, y - r, r * 2, r * 2);
    // tape pack
    g.fillStyle = "rgb(46,35,29)";
    g.beginPath(); g.arc(x, y, packR * S, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(128,106,90,0.7)"; g.lineWidth = 1.8;
    g.beginPath(); g.arc(x, y, packR * S - 1, 0, Math.PI * 2); g.stroke();
    for (let k = 10 * S; k < packR * S; k += 3.2) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(128,106,90,0.13)" : "rgba(10,6,4,0.25)";
      g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, k, 0, Math.PI * 2); g.stroke();
    }
    line(x, y - packR * S, x, y - packR * S + 1, "rgba(0,0,0,0)");
    // white reel hub with drive teeth
    g.fillStyle = "rgb(174,171,159)";
    g.beginPath(); g.arc(x, y, 10.5 * S, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(20,16,12,0.55)"; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = "rgb(28,29,28)";
    g.beginPath(); g.arc(x, y, 6.2 * S, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgb(166,163,151)"; g.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const a = spin + (i * Math.PI) / 3;
      line(x + Math.cos(a) * 6.4 * S, y + Math.sin(a) * 6.4 * S, x + Math.cos(a) * 3.2 * S, y + Math.sin(a) * 3.2 * S, "rgb(166,163,151)", 4.4);
    }
    // clear plastic cross-rib over the glass
    line(x - r, y + 15 * S, x + r, y + 15 * S, "rgba(170,185,180,0.16)", 2);
    if (mould) {
      // white mould creeping in from the outer edge
      patch(x - r * 0.55, y - r * 0.18, r * 0.42, r * 0.7, 190, [205, 208, 196], 0.14, 3, 12);
      patch(x - r * 0.25, y + r * 0.5, r * 0.45, r * 0.3, 60, [200, 204, 192], 0.11, 2, 9);
      for (let i = 0; i < 170; i++) {
        const t = rr(1.9, 4.4), q = rr(0.5, 1);
        soft(x + Math.cos(t) * q * r, y + Math.sin(t) * q * r, rr(1.2, 3), [218, 220, 208], rr(0.15, 0.42));
      }
    }
    // dust settled on the glass, thickest at the lower edge
    patch(x, y + r * 0.95, r * 0.9, r * 0.38, 70, DUST, 0.11, 5, 14);
    // shadow of the recess
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 6;
    g.beginPath(); g.arc(x, y + 2, r - 0.5, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    g.restore();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(0,0,0,0.8)";
    g.beginPath(); g.arc(x, y, r + 1, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "rgba(188,186,176,0.5)";
    g.beginPath(); g.arc(x, y, r + 3, Math.PI * 0.05, Math.PI * 0.95); g.stroke();
    g.strokeStyle = "rgba(188,186,176,0.2)";
    g.beginPath(); g.arc(x, y, r + 3, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  };
  windowAt(-WIN.x, WIN.z, 21.5, 0.3, true);
  windowAt(WIN.x, WIN.z, 14.5, 0.75, false);

  // hand lettering, as strokes with a shaky pen
  const F = {
    A: [[0,6, 2,0, 4,6], [1,4, 3,4]], D: [[0,0, 0,6, 2,6, 4,4, 4,2, 2,0, 0,0]],
    E: [[4,0, 0,0, 0,6, 4,6], [0,3, 3,3]], H: [[0,0, 0,6], [4,0, 4,6], [0,3, 4,3]],
    K: [[0,0, 0,6], [4,0, 0,3.5, 4,6]], L: [[0,0, 0,6, 3.5,6]],
    M: [[0,6, 0.3,0, 2,3.5, 3.7,0, 4,6]], N: [[0,6, 0,0, 4,6, 4,0]],
    O: [[1,0, 3,0, 4,2, 4,4, 3,6, 1,6, 0,4, 0,2, 1,0]],
    P: [[0,6, 0,0, 3,0, 4,1.5, 3,3, 0,3]],
    R: [[0,6, 0,0, 3,0, 4,1.5, 3,3, 0,3], [2,3, 4,6]],
    S: [[4,1, 3,0, 1,0, 0,1.5, 1,3, 3,3, 4,4.5, 3,6, 1,6, 0,5]],
    T: [[0,0, 4,0], [2,0, 2,6]], U: [[0,0, 0,4.5, 1,6, 3,6, 4,4.5, 4,0]],
    3: [[0,0.6, 2,0, 4,1.3, 2,3, 4,4.5, 2,6, 0,5.4]],
    9: [[4,2, 3,3.2, 1,3.2, 0,1.8, 1,0, 3,0, 4,2, 3.4,6]],
    "-": [[0.5,3.2, 3.5,2.8]],
  };
  const hand = (text, cx, y, hgt, lw) => {
    const u = hgt / 6, adv = u * 5.6;
    const widths = [...text].map((ch) => (ch === " " ? adv * 0.7 : adv));
    let x = cx - (widths.reduce((a, b) => a + b, 0) - u * 1.6) / 2;
    g.strokeStyle = rgba(INK, 0.95); g.lineWidth = lw; g.lineCap = "round"; g.lineJoin = "round";
    [...text].forEach((ch, i) => {
      const lift = rr(-1.2, 1.2);
      for (const s of F[ch] || []) {
        g.beginPath();
        for (let k = 0; k < s.length; k += 2) {
          const px = x + (s[k] + (6 - s[k + 1]) * 0.16) * u + rr(-0.6, 0.6);
          const py = y + s[k + 1] * u + lift + rr(-0.6, 0.6);
          k ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      }
      x += widths[i];
    });
  };

  // face label in its recess
  const lx = tx(-LAB.x), ly = tz(LAB.z0), lw = LAB.x * 2 * S, lh = (LAB.z1 - LAB.z0) * S;
  g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(lx - 4, ly - 4, lw + 8, lh + 8);
  line(lx - 4, ly + lh + 5, lx + lw + 4, ly + lh + 5, "rgba(195,192,182,0.45)", 2);
  material(lx, ly, lw, lh, PAPER);
  clipped(lx, ly, lw, lh, () => {
    g.fillStyle = "rgb(94,102,112)"; g.fillRect(lx, ly + 6, lw, 19);
    g.fillStyle = "rgb(130,86,70)"; g.fillRect(lx, ly + 27, lw, 4);
    g.fillStyle = rgba(PAPER); g.font = "bold 13px Arial, Helvetica, sans-serif";
    g.textAlign = "left"; g.fillText("ORVIK", lx + 9, ly + 16.5);
    g.textAlign = "right"; g.fillText("T-120", lx + lw - 9, ly + 16.5);
    for (const k of [58, 89, 116]) line(lx + 9, ly + k, lx + lw - 9, ly + k, "rgba(90,104,130,0.5)", 1.2);
    hand("THE LAKE", lx + lw / 2, ly + 37, 19, 3);
    hand("SUMMER 93", lx + lw / 2, ly + 68, 19, 3);
    hand("DO NOT ERASE", lx + lw / 2 - 22, ly + 100, 13, 2.2);
    // age: browned edges, a damp stain from one side, faded sun
    patch(lx + 3, ly + lh * 0.72, 30, 44, 150, STAIN, 0.14, 4, 14);
    patch(lx + 16, ly + lh - 6, 46, 18, 80, STAIN, 0.13, 4, 12);
    patch(lx + lw - 30, ly + 36, 24, 14, 40, STAIN, 0.08, 4, 10);
    patch(lx + 8, ly + lh - 20, 40, 34, 90, STAIN, 0.1, 6, 14);
    for (let i = 0; i < 420; i++) {          // ragged tide line at the edge of the damp
      const t = rr(-1.75, 0.35);
      const w = 1 + 0.13 * Math.sin(t * 5.3) + 0.09 * Math.sin(t * 11.7 + 2) + rr(-0.05, 0.05);
      soft(lx + 4 + Math.cos(t) * 50 * w, ly + lh + Math.sin(t) * 46 * w, rr(1.2, 3.4), [110, 82, 48], rr(0.08, 0.24));
    }
    for (let i = 0; i < 160; i++) {
      const k = rnd() * 2 * (lw + lh);
      const [px, py] = k < lw ? [k, 0] : k < lw * 2 ? [k - lw, lh] : k < lw * 2 + lh ? [0, k - lw * 2] : [lw, k - lw * 2 - lh];
      soft(lx + px, ly + py, rr(2, 7), GRIME, rr(0.12, 0.3));
    }
  });
  // bare, dirty glue where the corner has come up
  clipped(lx, ly, lw, lh, () => {
    g.save();
    g.beginPath();
    g.moveTo(tx(LAB.x - 27), tz(LAB.z1) + 1); g.lineTo(tx(LAB.x) + 1, tz(LAB.z1) + 1); g.lineTo(tx(LAB.x) + 1, tz(LAB.z1 - 21));
    g.closePath(); g.clip();
    g.fillStyle = "rgb(84,74,56)"; g.fillRect(tx(LAB.x - 28), tz(LAB.z1 - 22), 80, 62);
    patch(tx(LAB.x - 7), tz(LAB.z1 - 5), 24, 18, 90, [146, 128, 92], 0.18, 2, 7);
    patch(tx(LAB.x - 4), tz(LAB.z1 - 2), 18, 12, 40, [30, 26, 20], 0.2, 2, 6);
    g.restore();
  });

  // dust on the top: back edge, far right corner, along the step
  clipped(T.x, T.y, HW * 2 * S, HD * 2 * S, () => {
    patch(tx(55), tz(-42), 130, 30, 260, DUST, 0.075, 6, 20);
    patch(tx(84), tz(-22), 34, 66, 120, DUST, 0.075, 6, 18);
    patch(tx(-38), tz(-49), 90, 12, 90, DUST, 0.07, 4, 13);
    patch(tx(38), tz(36), 110, 6, 90, DUST, 0.1, 3, 8);
    patch(tx(-78), tz(-30), 30, 24, 50, DUST, 0.055, 5, 15);
    for (let i = 0; i < 700; i++) {
      const x = rr(-20, 92), z = rr(-50, -30) + Math.max(0, x - 60) * rr(0, 1.4);
      g.fillStyle = rgba(DUST, rr(0.12, 0.32)); g.fillRect(tx(x), tz(z), 1.4, 1.4);
    }
  });

  // ----- front face -----
  const Fr = R.front;
  const fx = (x) => Fr.x + (x + HW) * S, fy = (y) => Fr.y + (21 - y) * S;
  material(Fr.x, Fr.y, HW * 2 * S, 21 * S + 1, BLACK);
  line(fx(-HW), fy(20.6), fx(HW), fy(20.6), "rgba(205,202,194,0.32)", 2);
  g.strokeStyle = "rgba(190,187,178,0.42)"; g.lineWidth = 2.4;
  g.strokeRect(fx(-HOLE.x) - 1.5, fy(HOLE.y1) - 1.5, HOLE.x * 2 * S + 3, (HOLE.y1 - HOLE.y0) * S + 3);
  for (const s of [-1, 1]) {            // hinge pin sockets
    g.fillStyle = "rgb(14,14,13)"; g.beginPath(); g.arc(fx(s * 86.5), fy(16), 4.6, 0, 7); g.fill();
    g.strokeStyle = "rgba(180,177,168,0.4)"; g.lineWidth = 1.6; g.beginPath(); g.arc(fx(s * 86.5), fy(16), 6, 0.2, 2.9); g.stroke();
  }
  patch(fx(0), fy(1), 220, 5, 130, GRIME, 0.14, 2, 7);

  // ----- back face with spine label -----
  const B = R.back;
  const bx = (x) => B.x + (HW - x) * S, by = (y) => B.y + (23.5 - y) * S;
  material(B.x, B.y, HW * 2 * S, 23.5 * S + 1, BLACK);
  line(bx(HW), by(23), bx(-HW), by(23), "rgba(205,202,194,0.3)", 2);
  const sw = 146 * S, sh = 17 * S, sx = bx(73), sy = by(20);
  g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(sx - 3, sy - 3, sw + 6, sh + 6);
  material(sx, sy, sw, sh, PAPER);
  clipped(sx, sy, sw, sh, () => {
    g.fillStyle = "rgb(94,102,112)"; g.fillRect(sx, sy, 52, sh);
    g.fillStyle = rgba(PAPER); g.font = "bold 12px Arial, Helvetica, sans-serif"; g.textAlign = "center";
    g.fillText("T-120", sx + 26, sy + sh / 2);
    line(sx + 62, sy + sh - 9, sx + sw - 9, sy + sh - 9, "rgba(90,104,130,0.5)", 1.2);
    hand("LAKE - SUMMER 93", sx + sw / 2 + 22, sy + 10, 21, 3);
    patch(sx + sw - 24, sy + sh * 0.7, 44, 24, 130, STAIN, 0.13, 3, 11);
    patch(sx + sw * 0.5, sy + sh, sw * 0.5, 5, 90, GRIME, 0.18, 2, 6);
  });

  // ----- bottom: reel drive holes and five screws -----
  const Bt = R.bottom, s2 = Bt.s;
  const ux = (x) => Bt.x + (x + HW) * s2, uz = (z) => Bt.y + (HD - z) * s2;
  material(Bt.x, Bt.y, HW * 2 * s2, HD * 2 * s2, BLACK);
  const disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (const s of [-1, 1]) {
    disc(ux(s * 47), uz(-4), 17 * s2, "rgb(12,12,11)");
    disc(ux(s * 47), uz(-4), 12 * s2, "rgb(160,157,146)");
    disc(ux(s * 47), uz(-4), 7 * s2, "rgb(24,25,24)");
    for (let i = 0; i < 3; i++) line(ux(s * 47), uz(-4), ux(s * 47) + Math.cos(i * 2.09) * 7 * s2, uz(-4) + Math.sin(i * 2.09) * 7 * s2, "rgb(150,147,136)", 3);
  }
  for (const [x, z] of [[-84, 42], [84, 42], [-84, -42], [84, -42], [0, -20]]) {
    disc(ux(x), uz(z), 4 * s2, "rgb(12,12,11)"); disc(ux(x), uz(z), 2.2 * s2, "rgb(96,82,68)");
  }
  disc(ux(0), uz(18), 3.5 * s2, "rgb(12,12,11)");
  groove(ux(-88), uz(30), ux(88), uz(30));

  // ----- ends: parting line and finger grip ridges -----
  const E = R.end, s3 = E.s;
  material(E.x, E.y, HD * 2 * s3, H * s3, BLACK);
  line(E.x, E.y + 1, E.x + HD * 2 * s3, E.y + 1, "rgba(205,202,194,0.25)", 2);
  groove(E.x, E.y + 13 * s3, E.x + HD * 2 * s3, E.y + 13 * s3);
  for (let i = 0; i < 7; i++) {
    const x = E.x + 62 + i * 7;
    groove(x, E.y + 6, x, E.y + H * s3 - 6);
  }
  patch(E.x + HD * s3, E.y + H * s3, 80, 6, 60, GRIME, 0.16, 2, 7);

  // seam on front ends and back
  groove(fx(-HW), fy(12), fx(-HOLE.x - 2), fy(12));
  groove(fx(HOLE.x + 2), fy(12), fx(HW), fy(12));

  // ----- tape, inside, broken edge, peel, flap stub -----
  const Tp = R.tape;
  g.fillStyle = "rgb(46,35,29)"; g.fillRect(Tp.x - 2, Tp.y - 2, Tp.w + 4, Tp.h + 4);
  for (let i = 0; i < 60; i++) {
    soft(Tp.x + rnd() * Tp.w, Tp.y + rr(3, Tp.h - 3), rr(5, 13), rnd() < 0.5 ? [58, 45, 37] : [34, 25, 20], 0.2);
  }
  line(Tp.x - 2, Tp.y + 1.2, Tp.x + Tp.w + 2, Tp.y + 1.2, "rgba(132,110,94,0.7)", 2);
  line(Tp.x - 2, Tp.y + Tp.h - 1.2, Tp.x + Tp.w + 2, Tp.y + Tp.h - 1.2, "rgba(132,110,94,0.55)", 2);

  const I = R.inside;
  material(I.x - 2, I.y - 2, I.w + 4, I.h + 4, [21, 20, 18]);
  patch(I.x + I.w / 2, I.y + I.h, I.w / 2, 14, 80, DUST, 0.05, 3, 9);

  const P = R.pale;
  material(P.x - 2, P.y - 2, P.w + 4, P.h + 4, [104, 99, 89]);

  const Pa = R.paper;
  material(Pa.x - 2, Pa.y - 2, Pa.w + 4, Pa.h + 4, PAPER);
  patch(Pa.x + Pa.w * 0.6, Pa.y + Pa.h * 0.6, 16, 14, 40, STAIN, 0.13, 3, 9);

  const Pl = R.plastic;
  material(Pl.x - 2, Pl.y - 2, Pl.w + 4, Pl.h + 4, [47, 47, 46]);
  patch(Pl.x + Pl.w / 2, Pl.y + 3, Pl.w / 2, 5, 40, DUST, 0.08, 2, 7);
  const snap = [[93, 3], [83, 6], [77.5, 13.5], [65, 15.5], [58, 21.2]];
  for (let i = 1; i < snap.length; i++) {
    const [a, c] = [snap[i - 1], snap[i]].map(([x, y]) => [Pl.x + 4 + ((x - 56) / 38) * (Pl.w - 8), Pl.y + 3 + ((21.2 - y) / 19) * (Pl.h - 6)]);
    line(a[0], a[1], c[0], c[1], "rgba(156,151,138,0.6)", 2);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvPx = (px, py) => [px / 512, 1 - py / 512];

const UV = {
  top: (p) => uvPx((p.x + HW) * S, (p.z + HD) * S),
  front: (p) => uvPx((p.x + HW) * S, R.front.y + (21 - p.y) * S),
  back: (p) => uvPx((HW - p.x) * S, R.back.y + (23.5 - p.y) * S),
  bottom: (p) => uvPx((p.x + HW) * R.bottom.s, R.bottom.y + (HD - p.z) * R.bottom.s),
  endR: (p) => uvPx(R.end.x + (HD - p.z) * R.end.s, R.end.y + (H - p.y) * R.end.s),
  endL: (p) => uvPx(R.end.x + (p.z + HD) * R.end.s, R.end.y + (H - p.y) * R.end.s),
};
// flat mapping of a face into a patch of the atlas
const planar = (rect, a, b, lo, hi) => (p) =>
  uvPx(
    rect.x + 2 + ((p[a] - lo[0]) / (hi[0] - lo[0])) * (rect.w - 4),
    rect.y + rect.h - 2 - ((p[b] - lo[1]) / (hi[1] - lo[1])) * (rect.h - 4)
  );

function builder() {
  const pos = [], uv = [];
  // triangle wound so that its normal follows `out`
  const tri = (a, b, c, out, f) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(out) < 0) [b, c] = [c, b];
    for (const p of [a, b, c]) {
      pos.push(p.x / 1000, p.y / 1000, p.z / 1000);
      uv.push(...f(p));
    }
  };
  const quad = (a, b, c, d, out, f) => { tri(a, b, c, out, f); tri(a, c, d, out, f); };
  // flat polygon, with holes; `flat` gives 2D coords for triangulating
  const poly = (pts, holes, flat, out, f) => {
    const v2 = (p) => new THREE.Vector2(...flat(p));
    const faces = THREE.ShapeUtils.triangulateShape(pts.map(v2), holes.map((h) => h.map(v2)));
    const all = [pts, ...holes].flat();
    for (const [i, j, k] of faces) tri(all[i], all[j], all[k], out, f);
  };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    return m;
  };
  return { tri, quad, poly, mesh };
}

function shell(mat) {
  const b = builder();
  const up = V(0, 1, 0), down = V(0, -1, 0), fwd = V(0, 0, 1), aft = V(0, 0, -1);

  // chip out of the front right corner
  const chip = [
    V(HW, STRIP_Y, 39), V(81, STRIP_Y, 50),
    V(82, 21, HD), V(87.5, 12.5, HD), V(HW, 9, HD), V(HW, 17.5, 43),
  ];
  const [c1, c3, c4, c5, c6, c7] = chip;

  // top, step, flap seat, chamfers
  b.quad(V(-HW, H, -50), V(HW, H, -50), V(HW, H, 36), V(-HW, H, 36), up, UV.top);
  b.quad(V(-HW, H, 36), V(HW, H, 36), V(HW, STRIP_Y, 37.5), V(-HW, STRIP_Y, 37.5), V(0, 0.5, 1), UV.top);
  b.poly([V(-HW, STRIP_Y, 37.5), V(HW, STRIP_Y, 37.5), c1, c3, V(-HW, STRIP_Y, 50)], [], (p) => [p.x, p.z], up, UV.top);
  b.quad(V(-HW, STRIP_Y, 50), c3, c4, V(-HW, 21, HD), V(0, 1, 1), UV.front);
  b.quad(V(-HW, H, -50), V(HW, H, -50), V(HW, 23.5, -HD), V(-HW, 23.5, -HD), V(0, 1, -1), UV.back);
  b.quad(V(-HW, 23.5, -HD), V(HW, 23.5, -HD), V(HW, 0, -HD), V(-HW, 0, -HD), aft, UV.back);
  b.quad(V(-HW, 0, -HD), V(HW, 0, -HD), V(HW, 0, HD), V(-HW, 0, HD), down, UV.bottom);

  // front face with the open mouth
  const q = (x, y, z = HD) => V(x, y, z);
  b.poly(
    [q(-HW, 0), q(HW, 0), c6, c5, c4, q(-HW, 21)],
    [[q(-HOLE.x, HOLE.y0), q(-HOLE.x, HOLE.y1), q(HOLE.x, HOLE.y1), q(HOLE.x, HOLE.y0)]],
    (p) => [p.x, p.y], fwd, UV.front
  );
  const { x: hx, y0, y1, z: hz } = HOLE;
  const I = R.inside;
  b.quad(q(-hx, y0, hz), q(hx, y0, hz), q(hx, y1, hz), q(-hx, y1, hz), fwd, planar(I, "x", "y", [-hx, y0], [hx, y1]));
  b.quad(q(-hx, y0), q(hx, y0), q(hx, y0, hz), q(-hx, y0, hz), up, planar(I, "x", "z", [-hx, hz], [hx, HD]));
  b.quad(q(-hx, y1), q(hx, y1), q(hx, y1, hz), q(-hx, y1, hz), down, planar(I, "x", "z", [-hx, hz], [hx, HD]));
  for (const s of [-1, 1]) {
    b.quad(q(s * hx, y0), q(s * hx, y1), q(s * hx, y1, hz), q(s * hx, y0, hz), V(-s, 0, 0), planar(I, "z", "y", [hz, y0], [HD, y1]));
  }

  // end walls
  const prof = [[-HD, 0], [-HD, 23.5], [-50, H], [36, H], [37.5, STRIP_Y]];
  const zy = (p) => [p.z, p.y];
  b.poly([...prof.map(([z, y]) => V(HW, y, z)), c1, c7, c6, V(HW, 0, HD)], [], zy, V(1, 0, 0), UV.endR);
  b.poly([...prof, [50, STRIP_Y], [HD, 21], [HD, 0]].map(([z, y]) => V(-HW, y, z)), [], zy, V(-1, 0, 0), UV.endL);

  // the broken corner: pale wall thickness, then the dim inside
  const mid = chip.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(chip.length);
  const inward = V(-1, -1, -1).normalize();
  const deep = chip.map((p) => p.clone().lerp(mid, 0.2).addScaledVector(inward, 2.4));
  const hub = mid.clone().addScaledVector(inward, 5);
  // one winding for the whole hollow, taken from the rim
  const rim = V(0, 0, 0);
  chip.forEach((p, i) => rim.add(p.clone().sub(mid).cross(chip[(i + 1) % chip.length].clone().sub(mid))));
  const flip = rim.dot(V(1, 1, 1)) < 0;
  const emit = (a, c, d, f) => {
    const [u, v, w] = flip ? [a, d, c] : [a, c, d];
    b.tri(u, v, w, v.clone().sub(u).cross(w.clone().sub(u)), f);
  };
  const fp = (p) => uvPx(R.pale.x + 4 + ((HW - p.x) / 13) * 30, R.pale.y + 4 + (1 - (p.y - 8) / 16) * 26);
  const fi = (p) => uvPx(R.inside.x + 10 + (HW - p.x) * 2, R.inside.y + 8 + (25 - p.y));
  chip.forEach((p, i) => {
    const j = (i + 1) % chip.length;
    emit(p, chip[j], deep[j], fp);
    emit(p, deep[j], deep[i], fp);
    emit(deep[i], deep[j], hub, fi);
  });

  return b.mesh("shell", mat);
}

// what is left of the flap: a snapped piece still on its hinge at the left end
function flapStub(mat) {
  const b = builder();
  const HINGE = 21.2, OPEN = 0.27, THICK = 1.8;   // outline: x from the left end as +
  const outline = [[58, HINGE], [HW - 0.6, HINGE], [HW - 0.6, 3], [83, 6], [77.5, 13.5], [65, 15.5]];
  // swing a point of the flat flap out about the hinge line
  const at = (x, y, t) => {
    const d = HINGE - y;
    return V(-x, HINGE - d * Math.cos(OPEN) + t * Math.sin(OPEN), HD + d * Math.sin(OPEN) + t * Math.cos(OPEN));
  };
  const out = V(0, Math.sin(OPEN), Math.cos(OPEN));
  const P = R.plastic;
  const faces = THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(...p)), []);
  const f = (p) => uvPx(P.x + 4 + ((-p.x - 56) / 38) * (P.w - 8), P.y + 3 + Math.min(1, (HINGE - p.y) / 19) * (P.h - 6));
  for (const ids of faces) {
    b.tri(...ids.map((i) => at(...outline[i], THICK)), out, f);
    b.tri(...ids.map((i) => at(...outline[i], 0)), out.clone().negate(), f);
  }
  outline.forEach(([x, y], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length];
    // outward side of a loop that runs clockwise seen from the front
    const n = V(y2 - y, x2 - x, 0);
    const rect = i >= 2 ? R.pale : P;
    const a = at(x, y, 0), a2 = at(x2, y2, 0), c = at(x2, y2, THICK), d = at(x, y, THICK);
    const spot = new Map([[a, [6, 8]], [a2, [30, 8]], [c, [30, 24]], [d, [6, 24]]]);
    b.quad(a, a2, c, d, n, (p) => uvPx(rect.x + spot.get(p)[0], rect.y + spot.get(p)[1]));
  });
  return b.mesh("flap", mat);
}

// the label corner that has lifted
function labelPeel(mat) {
  const b = builder();
  const { x, z1 } = LAB;
  const a = V(x - 27, H + 0.08, z1), d = V(x, H + 0.08, z1 - 21);     // fold line
  const m1 = V(x - 11, H + 1.5, z1 - 0.6), m2 = V(x - 0.6, H + 1.8, z1 - 9);
  const tip = V(x - 5.5, H + 4.6, z1 - 5);
  const f = planar(R.paper, "x", "z", [x - 27, z1 - 21], [x, z1]);
  const up = V(0, 1, 0);
  b.quad(a, m1, m2, d, up, f);
  b.tri(m1, tip, m2, up, f);
  return b.mesh("label_peel", mat);
}

// one limp fold of tape out of the mouth, down to the floor and back
function tape(mat) {
  // centre point, then the direction across the tape
  const up = V(0, 1, 0);
  const loop = new THREE.CubicBezierCurve3(V(-45, 0, 49), V(-24, 0, 89), V(10, 0, 100), V(43, 0, 49));
  // cut the curve so every joint turns about as much as the next
  const marks = [0];
  for (let i = 1; i <= 200; i++) {
    const a = loop.getTangent((i - 1) / 200), c = loop.getTangent(i / 200);
    marks.push(marks[i - 1] + a.angleTo(c) + 0.004);
  }
  const path = [[[-HOLE.x, 10.8, 45.5], [0, 1, 0]]];
  for (let i = 0; i <= 8; i++) {
    const t = marks.findIndex((m) => m >= (marks[200] * i) / 8 - 1e-6) / 200;
    const arc = Math.sin((Math.PI * i) / 8);
    const lean = 1.52 * Math.pow(arc, 1.1);              // rolls from on edge to flat
    const p = loop.getPoint(t), tan = loop.getTangent(t);
    const across = V(tan.z, 0, -tan.x).multiplyScalar(Math.sin(lean)).addScaledVector(up, Math.cos(lean));
    p.y = 6.35 * Math.cos(lean) + 0.3 + 4.15 * Math.pow(1 - arc, 2);
    path.push([p.toArray(), across.toArray()]);
  }
  path.push([[HOLE.x, 10.8, 45.5], [0, 1, 0]]);
  const pos = [], uv = [], idx = [];
  let len = 0;
  const lens = path.map(([p], i) => (len += i ? V(...p).distanceTo(V(...path[i - 1][0])) : 0));
  path.forEach(([p, w], i) => {
    const c = V(...p), dir = V(...w).normalize().multiplyScalar(6.35);
    for (const s of [-1, 1]) {
      const v = c.clone().addScaledVector(dir, s);
      v.y = Math.max(0, v.y);
      pos.push(v.x / 1000, v.y / 1000, v.z / 1000);
      uv.push(...uvPx(R.tape.x + (lens[i] / len) * R.tape.w, R.tape.y + (s < 0 ? R.tape.h - 0.5 : 0.5)));
    }
    if (i) {
      const k = i * 2;
      idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.name = "tape";
  return m;
}

export default function make() {
  const map = makeTexture();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0 });
  const paper = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  const film = new THREE.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0, side: THREE.DoubleSide });
  plastic.name = "plastic"; paper.name = "paper"; film.name = "tape";

  const group = new THREE.Group();
  group.name = "vhs_tape";
  group.add(shell(plastic), flapStub(plastic), labelPeel(paper), tape(film));
  return group;
}
