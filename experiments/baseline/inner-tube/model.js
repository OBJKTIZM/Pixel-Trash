import * as THREE from "three";

// Inner tube, the baseline. The detailed tube is 24 columns of 12; here lines run round the ring, each with
// its own corners: nine of them on the plump half, six on the limp half. The old paint and the old
// shape's shading are baked onto the new faces. Built in millimetres, scaled at the end.

const N = 24; // sides round the ring
const M = 12; // sides round the section
const TWO_PI = Math.PI * 2;
const PHI_FULL = (270 * Math.PI) / 180; // the fat half is at the back (-Z), the limp half in front
// Column angles from the middle of the fat half, in degrees. Dense across the two short
// changeovers (about 74 to 100 degrees either side) and sparse on the long fat and flat runs.
const D = [-162, -142, -124, -110, -100, -92, -84, -74, -62, -44, -22, 0, 22, 44, 62, 74, 84, 92, 100, 110, 124, 142, 162, 180];
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (n) => {
  const s = Math.sin(n * 127.1 + 13.7) * 43758.5453;
  return s - Math.floor(s);
};
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// 1 on the fat half, 0 on the limp half, changing over a short stretch
const fullAt = (d) => 1 - sstep(74, 100, Math.abs(wrap180(d)));
// creases across the limp half, by column: how far the crown is pinched, and a kink in the outline
const PINCH = { 0: 0.8, 1: 0.5, 2: 0.85, 19: 0.85, 20: 0.45, 21: 0.8, 22: 0.62, 23: 0.85 };
const KINK = { 1: -9, 20: 8, 22: -7, 21: 3 };

/* ------------------------------------------------------------------ texture */

function paint() {
  const W = 1024;
  const H = 1024;
  const TH = 819; // rows for the tube; the valve has the rest
  const MMX = 1.44; // millimetres per pixel round the ring (about 2.8 px a degree at the tube's middle)
  const MMY = 360 / TH; // millimetres per pixel round the section
  const ASP = MMX / MMY; // how much taller than wide a round thing is in pixels
  const R = rng(20261211);

  const mk = () => {
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    return cv;
  };
  const cvC = mk();
  const cvH = mk();
  const c = cvC.getContext("2d");
  const h = cvH.getContext("2d");
  c.fillStyle = "#0b0a09";
  c.fillRect(0, 0, W, H);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, W, H);

  // texture x runs with the angle: x = 0 is column 0, 1024 is a full turn
  const xOf = (d) => ((((d - D[0]) / 360) % 1) + 1) % 1 * W;
  const dOf = (x) => D[0] + (x / W) * 360;
  const flatAt = (x) => 1 - fullAt(dOf(x));
  const wrapped = (fn) => {
    for (const dx of [-W, 0, W]) {
      c.save();
      h.save();
      c.translate(dx, 0);
      h.translate(dx, 0);
      fn();
      c.restore();
      h.restore();
    }
  };
  const blob = (ctx, x, y, rx, col, alpha, stretch = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(stretch, ASP);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${col},${alpha})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  };

  /* 1. base: smooth black butyl, a little paler where the sun lands on the crown */
  const grad = c.createLinearGradient(0, 0, 0, TH);
  grad.addColorStop(0, "#090908");
  grad.addColorStop(0.08, "#0e0d0c");
  grad.addColorStop(0.25, "#131211");
  grad.addColorStop(0.4, "#181614");
  grad.addColorStop(0.5, "#1a1816");
  grad.addColorStop(0.62, "#141312");
  grad.addColorStop(0.8, "#0e0d0c");
  grad.addColorStop(0.93, "#0b0a09");
  grad.addColorStop(1, "#090908");
  c.fillStyle = grad;
  c.fillRect(0, 0, W, TH);
  c.fillStyle = "#090908";
  c.fillRect(0, TH, W, 7);

  // broad soft blotches of fade and dirt
  const blots = [];
  for (let k = 0; k < 120; k++) {
    const light = R() < 0.5;
    const y = light ? 230 + R() * 320 : R() * TH;
    blots.push({ x: R() * W, y, rx: 30 + R() * 110, light, a: 0.03 + R() * 0.05 });
  }
  // grey dust that has settled on the top face, thicker on the limp half where it lies open
  for (let k = 0; k < 150; k++) {
    const x = R() * W;
    if (R() > 0.35 + flatAt(x) * 0.65) continue;
    blots.push({ x, y: 300 + R() * 200, rx: 20 + R() * 60, light: true, a: 0.03 + R() * 0.045, grey: true });
  }
  wrapped(() => {
    for (const b of blots) blob(c, b.x, b.y, b.rx, b.grey ? "110,110,106" : b.light ? "84,80,74" : "0,0,0", b.light ? b.a : b.a * 2.2);
  });
  // mud low down, on the lower flank and under
  const mud = [];
  for (let k = 0; k < 60; k++) {
    const low = R() < 0.5;
    mud.push({ x: R() * W, y: low ? R() * 170 : 640 + R() * 179, rx: 20 + R() * 70, a: 0.08 + R() * 0.16 });
  }
  wrapped(() => {
    for (const b of mud) blob(c, b.x, b.y, b.rx, "70,58,44", b.a);
  });

  /* 2. fine grain: neutral specks, light and dark, so no patch is flat */
  for (let k = 0; k < 30000; k++) {
    const x = R() * W;
    const y = R() * TH;
    const w = 1 + Math.floor(R() * 2);
    const hh = Math.max(1, Math.round(w * (1 + R() * 2)));
    c.fillStyle = R() < 0.45 ? `rgba(120,118,112,${0.03 + R() * 0.06})` : `rgba(0,0,0,${0.12 + R() * 0.2})`;
    c.fillRect(x, y, w, hh);
  }
  // dust specks on the crown
  for (let k = 0; k < 9000; k++) {
    const x = R() * W;
    const y = 280 + R() * 260;
    c.fillStyle = `rgba(120,118,112,${0.02 + R() * 0.05})`;
    c.fillRect(x, y, 1 + R() * 1.5, 1 + R() * 2.5);
  }

  /* 3. soft creases: where the limp half folds across, broad and rounded, not thin lines */
  const creaseD = [-142, 124, 162];
  const creases = [];
  for (const d of creaseD) {
    const x0 = xOf(d);
    for (let k = 0; k < 3; k++) {
      const pts = [];
      const off = (k - 1) * 7 + (R() - 0.5) * 4;
      const y0 = 150 + R() * 40;
      const y1 = 640 - R() * 40;
      for (let y = y0; y <= y1; y += 14) pts.push([x0 + off + Math.sin(y * 0.03 + k) * 3 + (R() - 0.5) * 2, y]);
      creases.push({ pts, wid: k === 1 ? 11 : 6, deep: k === 1 });
    }
  }
  // a few soft wrinkles on the limp half's top layer
  for (let k = 0; k < 40; k++) {
    const x = R() * W;
    if (R() > 0.05 + flatAt(x) * 0.9) continue;
    const pts = [];
    const y0 = 260 + R() * 220;
    const len = 36 + R() * 60;
    const tilt = (R() - 0.5) * 0.5;
    for (let q = 0; q <= 5; q++) pts.push([x + tilt * (len * q) / 5 + (R() - 0.5) * 3, y0 + (len * q) / 5]);
    creases.push({ pts, wid: 5 + R() * 4, deep: false });
  }
  const strokePath = (ctx, pts, ox) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + ox, pts[0][1]);
    for (let q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0] + ox, pts[q][1]);
    ctx.stroke();
  };
  wrapped(() => {
    for (const s of creases) {
      h.lineCap = "round";
      h.lineJoin = "round";
      h.lineWidth = s.wid;
      h.strokeStyle = s.deep ? "rgba(0,0,0,0.38)" : "rgba(0,0,0,0.22)";
      strokePath(h, s.pts, 0);
      h.lineWidth = s.wid * 0.9;
      h.strokeStyle = "rgba(255,255,255,0.14)";
      strokePath(h, s.pts, s.wid * 1.1);
      c.lineCap = "round";
      c.lineWidth = s.wid * 1.4;
      c.strokeStyle = s.deep ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.2)";
      strokePath(c, s.pts, 0);
    }
  });

  /* 4. short fine crazing, only where the rubber bends: at the creases, along the hard folds of the
        limp half's two edges, and across the changeovers. Pale-edged, a few pixels each, never long */
  const bendSpots = [];
  for (const d of creaseD) for (let k = 0; k < 40; k++) bendSpots.push([xOf(d) + (R() - 0.5) * 36, 170 + R() * 480]);
  for (let k = 0; k < 170; k++) {
    const x = R() * W;
    if (R() > flatAt(x) * 0.9 + 0.12) continue;
    const row = R() < 0.5 ? 205 : 614; // outer and inner fold lines
    bendSpots.push([x, row + (R() - 0.5) * 34]);
  }
  for (const d of [-87, 87]) for (let k = 0; k < 40; k++) bendSpots.push([xOf(d) + (R() - 0.5) * 50, 150 + R() * 520]);
  const cracks = [];
  for (const [x, y] of bendSpots) {
    const segs = [];
    let cx = x;
    let cy = y;
    let ang = R() * Math.PI;
    const n = 2 + Math.floor(R() * 3);
    for (let s = 0; s < n; s++) {
      ang += (R() - 0.5) * 1.4;
      const st = 1.5 + R() * 3;
      const nx = cx + Math.cos(ang) * st;
      const ny = cy + Math.sin(ang) * st * 2.2;
      segs.push([cx, cy, nx, ny]);
      cx = nx;
      cy = ny;
    }
    cracks.push(segs);
  }
  wrapped(() => {
    c.lineWidth = 1;
    for (const segs of cracks) {
      c.strokeStyle = "rgba(0,0,0,0.6)";
      c.beginPath();
      for (const [x0, y0, x1, y1] of segs) {
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
      }
      c.stroke();
      c.strokeStyle = "rgba(120,118,112,0.1)";
      c.beginPath();
      for (const [x0, y0, x1, y1] of segs) {
        c.moveTo(x0 + 1, y0);
        c.lineTo(x1 + 1, y1);
      }
      c.stroke();
    }
  });

  /* 5. moulded seam round the outer equator, a faint flash, worn a little pale in places */
  const seamY = 0.25 * TH;
  const seam = [];
  for (let x = 0; x <= W; x += 6) seam.push([x, seamY + Math.sin(x * 0.05) * 0.8 + (R() - 0.5) * 1.2]);
  h.strokeStyle = "rgba(255,255,255,0.4)";
  h.lineWidth = 3;
  strokePath(h, seam, 0);
  c.strokeStyle = "rgba(0,0,0,0.4)";
  c.lineWidth = 4;
  strokePath(c, seam, 0);
  for (let x = 0; x < W; ) {
    const len = 6 + R() * 30;
    if (R() < 0.4) {
      c.strokeStyle = `rgba(120,118,110,${0.1 + R() * 0.12})`;
      c.lineWidth = 1 + R();
      c.beginPath();
      c.moveTo(x, seamY + (R() - 0.5) * 1.5);
      c.lineTo(x + len, seamY + (R() - 0.5) * 1.5);
      c.stroke();
    }
    x += len + R() * 40;
  }

  /* 6. splice joint across the section, on the fat half */
  const sx = xOf(-47);
  const sp = [];
  for (let y = 0; y <= TH; y += 8) sp.push([sx + Math.sin(y * 0.07) * 1.5 + (R() - 0.5) * 1.5, y]);
  h.strokeStyle = "rgba(255,255,255,0.3)";
  h.lineWidth = 4;
  strokePath(h, sp, 3);
  h.strokeStyle = "rgba(0,0,0,0.45)";
  h.lineWidth = 2;
  strokePath(h, sp, -1);
  c.strokeStyle = "rgba(0,0,0,0.45)";
  c.lineWidth = 2;
  strokePath(c, sp, -1);

  /* 7. patches: buffed rough zone, red rubber disc with a feathered edge, glue ooze */
  const patches = [
    { x: xOf(-30), y: 385, rx: 15, ry: 50, rot: 0.05, peel: false }, // round, on the fat half
    { x: xOf(-130), y: 318, rx: 22, ry: 40, rot: -0.3, peel: true }, // oval, lifting, by a crease
  ];
  const patchWrapped = (p) => {
    for (const dx of [-W, 0, W]) {
      const x = p.x + dx;
      const buff = [];
      for (let k = 0; k < 90; k++) {
        const a = R() * TWO_PI;
        const rr = Math.sqrt(R()) * 1.55;
        buff.push([Math.cos(a) * rr * p.rx, Math.sin(a) * rr * p.ry, R() * Math.PI, 2 + R() * 4, R() < 0.5]);
      }
      c.save();
      h.save();
      for (const ctx of [c, h]) {
        ctx.translate(x, p.y);
        ctx.rotate(p.rot);
      }
      c.fillStyle = "rgba(90,88,82,0.16)";
      c.beginPath();
      c.ellipse(0, 0, p.rx * 1.55, p.ry * 1.55, 0, 0, TWO_PI);
      c.fill();
      for (const [bx, by, ba, bl, lite] of buff) {
        c.strokeStyle = lite ? "rgba(130,126,118,0.2)" : "rgba(0,0,0,0.25)";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(bx, by);
        c.lineTo(bx + Math.cos(ba) * bl * 0.5, by + Math.sin(ba) * bl * 1.5);
        c.stroke();
      }
      c.strokeStyle = "rgba(60,46,32,0.5)";
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(0, 0, p.rx * 1.12, p.ry * 1.12, 0, 0, TWO_PI);
      c.stroke();
      const g = c.createRadialGradient(0, 0, 0, 0, 0, Math.max(p.rx, p.ry));
      g.addColorStop(0, "#7a231a");
      g.addColorStop(0.75, "#681e17");
      g.addColorStop(1, "#4c150f");
      c.save();
      c.beginPath();
      c.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      c.clip();
      c.fillStyle = g;
      c.fillRect(-p.rx - 2, -p.ry - 2, p.rx * 2 + 4, p.ry * 2 + 4);
      c.fillStyle = "rgba(170,140,120,0.12)";
      c.fillRect(-p.rx, -p.ry, p.rx * 2, p.ry * 0.9);
      c.fillStyle = "rgba(20,12,8,0.3)";
      c.fillRect(-p.rx, p.ry * 0.3, p.rx * 2, p.ry);
      for (let k = 0; k < 140; k++) {
        c.fillStyle = R() < 0.5 ? `rgba(0,0,0,${0.15 + R() * 0.2})` : `rgba(200,180,165,${0.06 + R() * 0.1})`;
        c.fillRect((R() * 2 - 1) * p.rx, (R() * 2 - 1) * p.ry, 1 + R() * 2, 1 + R() * 3);
      }
      c.restore();
      c.lineWidth = 1.6;
      for (let a = 0; a < TWO_PI; a += 0.18) {
        if (R() < 0.5) continue;
        c.strokeStyle = `rgba(190,175,160,${0.2 + R() * 0.25})`;
        c.beginPath();
        c.ellipse(0, 0, p.rx, p.ry, 0, a, a + 0.16);
        c.stroke();
      }
      if (p.peel) {
        c.fillStyle = "rgba(8,6,5,0.75)";
        c.beginPath();
        c.ellipse(0, 0, p.rx * 0.98, p.ry * 0.98, 0, 0.2, 1.3);
        c.ellipse(0, 0, p.rx * 0.8, p.ry * 0.8, 0, 1.3, 0.2, true);
        c.fill();
      }
      h.fillStyle = "rgba(255,255,255,0.2)";
      h.beginPath();
      h.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      h.fill();
      h.strokeStyle = "rgba(255,255,255,0.35)";
      h.lineWidth = 2;
      h.beginPath();
      h.ellipse(0, 0, p.rx, p.ry, 0, 0, TWO_PI);
      h.stroke();
      h.strokeStyle = "rgba(0,0,0,0.3)";
      h.beginPath();
      h.ellipse(0, 0, p.rx * 1.1, p.ry * 1.1, 0, 0, TWO_PI);
      h.stroke();
      c.restore();
      h.restore();
    }
  };
  for (const p of patches) patchWrapped(p);

  /* 8. moulded lettering, 1 mm raised, the rubber's own colour, at real proportions */
  const moulded = (txt, x, y, size) => {
    for (const dx of [-W, 0, W]) {
      for (const [ctx, mode] of [[h, "h"], [c, "c"]]) {
        ctx.save();
        ctx.translate(x + dx, y);
        ctx.scale(1 / ASP, 1);
        ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (mode === "h") {
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillText(txt, 0, 0);
        } else {
          ctx.lineWidth = 3;
          ctx.strokeStyle = "rgba(112,110,104,0.28)";
          ctx.strokeText(txt, 0, 0);
          ctx.fillStyle = "rgba(20,19,18,0.9)";
          ctx.fillText(txt, 0, 0);
        }
        ctx.restore();
      }
    }
  };
  moulded("NORVEK  6.15-15  TUBE", xOf(0), 350, 26);
  moulded("BUTYL  MOULD 04", xOf(0), 515, 22);

  /* 9. talc-white smudges: soft finger-smears of powder, most in the creases and near the patches */
  const smears = [];
  const smearAt = (x, y, n) => {
    const ang = (R() - 0.5) * 0.6;
    for (let q = 0; q < n; q++) smears.push({ x: x + q * (9 + R() * 6) * Math.cos(ang), y: y + q * 6 * Math.sin(ang) * ASP * 0.4, rx: 9 + R() * 12, a: 0.05 + R() * 0.09 });
  };
  for (const d of creaseD) for (let k = 0; k < 3; k++) smearAt(xOf(d) + (R() - 0.5) * 50, 260 + R() * 220, 2 + Math.floor(R() * 3));
  for (const p of patches) smearAt(p.x + (R() - 0.5) * 30, p.y + (R() - 0.5) * 80, 3);
  for (let k = 0; k < 10; k++) smearAt(R() * W, 200 + R() * 360, 2 + Math.floor(R() * 3));
  smearAt(xOf(22) - 14, 560, 3); // by the valve's foot
  wrapped(() => {
    for (const s of smears) blob(c, s.x, s.y, s.rx, "214,212,204", s.a, 1.8);
  });

  /* 10. scuffs: short, low, pale on the rubber; a few dark */
  for (let k = 0; k < 90; k++) {
    const lowish = R() < 0.65;
    const x = R() * W;
    const y = lowish ? (R() < 0.5 ? R() * 260 : 640 + R() * 179) : R() * TH;
    const len = 3 + R() * 12;
    const ang = (R() - 0.5) * 1.6;
    const lite = R() < 0.7;
    c.strokeStyle = lite ? `rgba(130,126,118,${0.1 + R() * 0.2})` : `rgba(0,0,0,${0.3 + R() * 0.3})`;
    c.lineWidth = 1 + R();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len * 0.5);
    c.stroke();
  }
  for (let k = 0; k < 14; k++) blob(c, R() * W, 30 + R() * 50, 30 + R() * 40, "120,116,108", 0.06);

  /* the valve band, rows below the tube */
  const V0 = 826;
  c.fillStyle = "#121110";
  c.fillRect(0, V0, W, 912 - V0);
  c.fillStyle = "#34281f";
  c.fillRect(0, 912, W, 40);
  c.fillStyle = "#9a8638";
  c.fillRect(0, 952, W, H - 952);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, V0, W, H - V0);
  for (let k = 0; k < 7000; k++) {
    const x = R() * W;
    const y = V0 + R() * (912 - V0);
    const lowness = 1 - (y - V0) / (912 - V0);
    c.fillStyle = R() < 0.5 ? `rgba(130,126,118,${0.04 + R() * 0.1})` : `rgba(0,0,0,${0.15 + R() * 0.25})`;
    c.fillRect(x, y, 1 + R() * 2, 1 + R() * 3);
    if (R() < lowness * 0.5) {
      c.fillStyle = `rgba(80,66,50,${0.1 + R() * 0.2})`;
      c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
    }
  }
  for (let k = 0; k < 90; k++) {
    const x = R() * 512;
    const len = 12 + R() * 42;
    const g = c.createLinearGradient(0, 912, 0, 912 - len);
    g.addColorStop(0, `rgba(112,54,22,${0.25 + R() * 0.3})`);
    g.addColorStop(1, "rgba(112,54,22,0)");
    c.fillStyle = g;
    c.fillRect(x, 912 - len, 1 + R() * 3, len);
  }
  for (const [y, w, a] of [[858, 3, 0.4], [878, 2, 0.3], [896, 2, 0.3]]) {
    h.fillStyle = `rgba(255,255,255,${a})`;
    h.fillRect(0, y, W, w);
    c.fillStyle = "rgba(0,0,0,0.3)";
    c.fillRect(0, y + w, W, 1.5);
  }
  // nut: rusted steel, bare at the edges
  for (let k = 0; k < 5200; k++) {
    const x = R() * W;
    const y = 912 + R() * 40;
    const r = R();
    c.fillStyle =
      r < 0.4 ? `rgba(78,40,18,${0.2 + R() * 0.35})` : r < 0.7 ? `rgba(122,66,28,${0.15 + R() * 0.3})` : r < 0.9 ? `rgba(20,14,10,${0.2 + R() * 0.3})` : `rgba(176,96,36,${0.15 + R() * 0.25})`;
    c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
  }
  c.fillStyle = "rgba(150,142,126,0.55)";
  for (let x = 0; x < W; x += 6 + R() * 22) c.fillRect(x, 913, 8 + R() * 20, 2);
  for (let x = 0; x < W; x += 6 + R() * 22) c.fillRect(x, 949, 8 + R() * 20, 2);
  for (const y of [926, 934, 942]) {
    h.fillStyle = "rgba(0,0,0,0.3)";
    h.fillRect(0, y, W, 2);
  }
  // brass tip: bright where it is rubbed bare, patina and grime in the threads, a bright band that catches light
  for (let k = 0; k < 3600; k++) {
    const x = R() * W;
    const y = 952 + R() * 72;
    const r = R();
    c.fillStyle =
      r < 0.25 ? `rgba(70,100,80,${0.12 + R() * 0.22})` : r < 0.55 ? `rgba(226,200,110,${0.1 + R() * 0.25})` : r < 0.8 ? `rgba(24,20,14,${0.15 + R() * 0.25})` : `rgba(118,60,26,${0.12 + R() * 0.2})`;
    c.fillRect(x, y, 1 + R() * 3, 1 + R() * 3);
  }
  for (let x = 0; x < 512; x += 64) {
    const g = c.createLinearGradient(x, 0, x + 40, 0);
    g.addColorStop(0, "rgba(255,236,150,0)");
    g.addColorStop(0.5, "rgba(255,236,150,0.45)");
    g.addColorStop(1, "rgba(255,236,150,0)");
    c.fillStyle = g;
    c.fillRect(x, 952, 40, 66);
  }
  for (let y = 962; y < 1016; y += 4) {
    h.fillStyle = "rgba(255,255,255,0.35)";
    h.fillRect(0, y, W, 2);
    c.fillStyle = "rgba(20,16,10,0.3)";
    c.fillRect(0, y + 2, W, 1.5);
  }
  c.fillStyle = "#050403";
  c.fillRect(0, 1019, W, 5);

  /* dust where it collects: the broad hollows of the relief only, never a thin line */
  const hd = h.getImageData(0, 0, W, H);
  const hh = new Float32Array(W * H);
  const R2 = rng(99);
  for (let p = 0; p < W * H; p++) hh[p] = hd.data[p * 4] + (R2() - 0.5) * 5;
  const blur = (src, rx, ry) => {
    const tmp = new Float32Array(W * H);
    const out = new Float32Array(W * H);
    for (let y = 0; y < H; y++) {
      let acc = 0;
      for (let x = -rx; x <= rx; x++) acc += src[y * W + ((x + W) % W)];
      for (let x = 0; x < W; x++) {
        tmp[y * W + x] = acc / (2 * rx + 1);
        acc += src[y * W + ((x + rx + 1) % W)] - src[y * W + ((x - rx + W) % W)];
      }
    }
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        let acc = 0;
        for (let k = -ry; k <= ry; k++) acc += tmp[Math.min(H - 1, Math.max(0, y + k)) * W + x];
        out[y * W + x] = acc / (2 * ry + 1);
      }
    }
    return out;
  };
  const bl = blur(hh, 7, 14);
  const cd = c.getImageData(0, 0, W, H);
  for (let y = 0; y < TH; y++) {
    const top = Math.max(0, 1 - Math.abs(y - 400) / 260);
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const cav = bl[p] - hh[p];
      if (cav > 6) {
        const t = Math.min(1, (cav - 6) / 30) * (0.4 + 0.3 * top);
        const o = p * 4;
        cd.data[o] += (72 - cd.data[o]) * t;
        cd.data[o + 1] += (71 - cd.data[o + 1]) * t;
        cd.data[o + 2] += (67 - cd.data[o + 2]) * t;
      }
    }
  }
  c.putImageData(cd, 0, 0);

  /* normal map from the same relief */
  const RELIEF = 3.0; // mm for 255 levels
  const nCv = mk();
  const nc = nCv.getContext("2d");
  const nd = nc.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const yu = Math.max(0, y - 1);
    const yd = Math.min(H - 1, y + 1);
    const my = y >= V0 ? 0.35 : MMY;
    for (let x = 0; x < W; x++) {
      const xl = (x - 1 + W) % W;
      const xr = (x + 1) % W;
      const gx = ((hh[y * W + xr] - hh[y * W + xl]) / 255 * RELIEF) / (2 * MMX);
      const gy = ((hh[yd * W + x] - hh[yu * W + x]) / 255 * RELIEF) / (2 * my);
      let nx = -gx;
      let ny = gy;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const o = (y * W + x) * 4;
      nd.data[o] = (nx * 0.5 + 0.5) * 255;
      nd.data[o + 1] = (ny * 0.5 + 0.5) * 255;
      nd.data[o + 2] = (nz * 0.5 + 0.5) * 255;
      nd.data[o + 3] = 255;
    }
  }
  nc.putImageData(nd, 0, 0);
  return { color: cvC, normal: nCv };
}

/* ------------------------------------------------------------------ the detailed shape, as a reference */

const W = 1024;
const H = 1024;
const TH = 819; // texture rows for the tube; the valve has the rest
const JB = 1; // the texture's seam runs along the outer foot line, underneath
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a, b, t) => a + (b - a) * t;

// column number and fraction at an angle from the middle of the plump half
const colAt = (d) => {
  let x = d;
  while (x < D[0]) x += 360;
  while (x >= D[0] + 360) x -= 360;
  let i = N - 1;
  while (D[i] > x) i--;
  const next = i === N - 1 ? D[0] + 360 : D[i + 1];
  return [i, (x - D[i]) / (next - D[i])];
};
// a point on the detailed shape: d round the ring in degrees, j round the section (0 under, 3 out, 6 top, 9 in)
function skin(d, j, kx = 1, ky = 1) {
  const [i, q] = colAt(d);
  const k = (i + 1) % N;
  const mix = (fn) => lerp(fn(i), fn(k), q);
  const w1 = mix((n) => hash(n * 3.1 + 1));
  const w2 = mix((n) => hash(n * 5.7 + 9));
  const w3 = mix((n) => hash(n * 7.3 + 4));
  const pinch = mix((n) => PINCH[n] ?? 1);
  const kink = mix((n) => KINK[n] ?? 0);
  const phi = PHI_FULL + (d * Math.PI) / 180;
  const f = fullAt(d);
  const flat = 1 - f;
  const b = lerp(9 + 3 * w1, 42, f);
  const a = 68 + 24 * flat;
  const e = 0.5 + 0.35 * f;
  const outer = 310 + 8 * flat + 7 * Math.sin(2 * phi + 0.8) + 4 * flat * Math.sin(3 * phi + 2.1) + kink;
  const t = -Math.PI / 2 + (TWO_PI * j) / M;
  const c = Math.cos(t);
  const s = Math.sin(t);
  let xs = a * Math.sign(c) * Math.pow(Math.abs(c), e) * lerp(1, kx, f);
  let ys = b + b * Math.sign(s) * Math.pow(Math.abs(s), e) * lerp(1, ky, f);
  if (s > 0) {
    ys = b + (ys - b) * pinch + flat * (w1 - 0.5) * 7 * Math.pow(s, 0.8);
    xs += flat * 5 * s;
  }
  if (c < -0.3) xs += (w2 - 0.5) * flat * 10 * -c;
  if (c > 0.3) xs += (w3 - 0.5) * flat * 8 * c;
  const r = outer - a + xs;
  return [r * Math.cos(phi), Math.max(0, ys), r * Math.sin(phi)];
}
// the detailed mesh's own corners and smooth normals, by column and row
function detailed() {
  const P = [];
  for (let i = 0; i < N; i++) P.push(Array.from({ length: M }, (_, j) => skin(D[i], j)));
  const Nn = P.map((col, i) =>
    col.map((_, j) => {
      const u = sub(P[(i + 1) % N][j], P[(i + N - 1) % N][j]);
      const v = sub(P[i][(j + 1) % M], P[i][(j + M - 1) % M]);
      return norm(cross(v, u));
    })
  );
  // outward: the crown looks up
  if (Nn[0][6][1] < 0) for (const col of Nn) for (const n of col) for (let q = 0; q < 3; q++) n[q] = -n[q];
  const normalAt = (d, j) => {
    const [i, q] = colAt(d);
    const k = (i + 1) % N;
    const jj = ((j % M) + M) % M;
    const j0 = Math.floor(jj) % M;
    const j1 = (j0 + 1) % M;
    const s = jj - Math.floor(jj);
    return norm([0, 1, 2].map((x) => lerp(lerp(Nn[i][j0][x], Nn[k][j0][x], q), lerp(Nn[i][j1][x], Nn[k][j1][x], q), s)));
  };
  return { P, normalAt };
}

/* ------------------------------------------------------------------ the tube */

const both = (list) => [...list.slice().reverse().map((d) => -d), 0, ...list];
function buildTube(src) {
  const verts = []; // { d, j, p, n }
  const add = (d, j, p) => verts.push({ d, j, p, n: src.normalAt(d, j) }) - 1;
  const again = (v, dd, dj) => verts.push({ ...verts[v], d: verts[v].d + dd, j: verts[v].j + dj }) - 1;
  // one line round the ring: its angles, its row on the plump and on the limp half
  const line = (ds, jFull, jFlat, kx = 1, ky = 1) =>
    ds.map((d) => {
      const j = lerp(jFlat, jFull, fullAt(d));
      return add(d, j, skin(d, j, kx, ky));
    });
  // the foot lines, further out under the limp half so its edge stays blunt. It rests on the limp half's inner
  // one; the rest stand 2.5 mm up, as the rounded underside did, or the ground eats their edge from a distance
  const foot = (ds, j, jFull, jFlat, yFlat) =>
    ds.map((d) => {
      const p = skin(d, lerp(jFlat, jFull, fullAt(d)));
      p[1] = lerp(yFlat, 2.5, fullAt(d));
      return add(d, j, p);
    });
  const closed = (l) => [...l, again(l[0], 360, 0)];

  const footOut = closed(foot([...both([30, 60, 84, 106, 124, 142, 162]), 180], JB, 0.9, 1.95, 2.5));
  // the outer edge: one line on the limp half, opening into three on the plump half
  const edgeA = line([-162, -142, -124, -108, -92], 3, 3);
  const edgeB = line([92, 108, 124, 142, 162, 180], 3, 3);
  const mid = line(both([20, 40, 60, 77]), 3, 3);
  const low = line(both([28, 54, 76]), 1.95, 2.6);
  const high = line(both([28, 54, 76]), 4.1, 3.4);
  const edgeEnd = again(edgeA[0], 360, 0);
  const lowAll = [...edgeA, ...low, ...edgeB, edgeEnd];
  const highAll = [...edgeA, ...high, ...edgeB, edgeEnd];
  const between = (l) => [edgeA[4], ...l, edgeB[0]];
  const topOut = closed(line([...both([26, 52, 72, 82, 92, 103, 124, 142, 162]), 180], 5.35, 4.35, 1, 1.05));
  const topIn = closed(line([...both([30, 56, 72, 82, 92, 103, 124, 142, 162]), 180], 6.75, 7.65, 1, 1.06));
  // one more line on the plump half's inner shoulder
  const topInA = topIn.slice(0, 4); // -162 to -103
  const topInB = topIn.slice(15); // 103 round to the end
  const shoulder = line(both([28, 54, 74, 88]), 8, 7.9, 1.03, 1.03);
  const shoulderAll = [...topInA, ...shoulder, ...topInB];
  const inner = closed(line([...both([22, 44, 66, 84, 98, 110, 124, 142, 162]), 180], 9.2, 9, 1));
  const footIn = closed(foot([...both([36, 70, 96, 124, 154]), 180], 11, 11.15, 10.6, 0));
  const footOut2 = footOut.map((v) => again(v, 0, M));

  const tris = [];
  // wound the same way all over, by place round the ring and the section
  const put = (a, b, c) => {
    const [p, q, r] = [verts[a], verts[b], verts[c]];
    tris.push((q.d - p.d) * (r.j - p.j) - (r.d - p.d) * (q.j - p.j) > 0 ? [a, c, b] : [a, b, c]);
  };
  // join two lines, choosing the diagonals that lie closest to the detailed shape
  const zip = (A, B) => {
    const cost = (a, b) => {
      if (A[a] === B[b]) return 0;
      const u = verts[A[a]];
      const v = verts[B[b]];
      const m = skin((u.d + v.d) / 2, (u.j + v.j) / 2);
      return Math.hypot(...[0, 1, 2].map((x) => (u.p[x] + v.p[x]) / 2 - m[x])) + 0.35 * Math.abs(u.d - v.d);
    };
    const best = A.map(() => B.map(() => [Infinity, 0]));
    best[0][0] = [0, 0];
    for (let a = 0; a < A.length; a++)
      for (let b = 0; b < B.length; b++) {
        if (!a && !b) continue;
        const c = cost(a, b);
        const fa = a ? best[a - 1][b][0] : Infinity;
        const fb = b ? best[a][b - 1][0] : Infinity;
        best[a][b] = fa < fb ? [fa + c, 1] : [fb + c, 2];
      }
    let a = A.length - 1;
    let b = B.length - 1;
    while (a || b) {
      const [pa, pb] = best[a][b][1] === 1 ? [a - 1, b] : [a, b - 1];
      const t = pa < a ? [A[pa], A[a], B[b]] : [A[a], B[pb], B[b]];
      if (new Set(t).size === 3) put(...t);
      a = pa;
      b = pb;
    }
  };
  zip(footOut, lowAll);
  zip(between(low), between(mid));
  zip(between(mid), between(high));
  zip(highAll, topOut);
  zip(topOut, topIn);
  zip(topIn.slice(3, 16), [topIn[3], ...shoulder, topIn[15]]);
  zip(shoulderAll, inner);
  zip(inner, footIn);
  zip(footIn, footOut2);

  for (const v of verts) v.uv = [(v.d - D[0]) / 360, 1 - ((v.j - JB) / M) * (TH / H)];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.p), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.n), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(verts.flatMap((v) => v.uv), 2));
  g.setIndex(tris.flat());
  return { g, verts, tris };
}

/* ------------------------------------------------------------------ the old paint and shading, on the new faces */

function bake({ verts, tris }, src, old) {
  const oc = old.color.getContext("2d").getImageData(0, 0, W, H);
  const on = old.normal.getContext("2d").getImageData(0, 0, W, H);
  // the valve's rows stay as they were
  const nc = new ImageData(new Uint8ClampedArray(oc.data), W, H);
  const nn = new ImageData(new Uint8ClampedArray(on.data), W, H);
  // the frame a viewer builds from positions and texture coordinates
  const frame = (T, B) => {
    const k = 1 / Math.sqrt(Math.max(dot(T, T), dot(B, B), 1e-12));
    return [T.map((x) => x * k), B.map((x) => x * k)];
  };
  const read = (img, x, y, ch) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const at = (xx, yy) => img.data[((((yy % TH) + TH) % TH) * W + (((xx % W) + W) % W)) * 4 + ch];
    return lerp(lerp(at(x0, y0), at(x0 + 1, y0), fx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx), fy);
  };
  for (const t of tris) {
    const [a, b, c] = t.map((v) => verts[v]);
    const X = (v) => v.uv[0] * W;
    const Y = (v) => (1 - v.uv[1]) * H;
    const area = (X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a));
    if (Math.abs(area) < 1e-6) continue;
    const e1 = sub(b.p, a.p);
    const e2 = sub(c.p, a.p);
    const s1 = [b.uv[0] - a.uv[0], b.uv[1] - a.uv[1]];
    const s2 = [c.uv[0] - a.uv[0], c.uv[1] - a.uv[1]];
    const y0 = Math.max(0, Math.floor(Math.min(Y(a), Y(b), Y(c)) - 1));
    const y1 = Math.min(TH + 5, Math.ceil(Math.max(Y(a), Y(b), Y(c)) + (Math.max(Y(a), Y(b), Y(c)) > TH - 1 ? 6 : 1)));
    const x0 = Math.floor(Math.min(X(a), X(b), X(c)) - 1);
    const x1 = Math.ceil(Math.max(X(a), X(b), X(c)) + 1);
    for (let y = y0; y <= y1; y++) {
      const py = Math.min(y + 0.5, TH - 0.01);
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5;
        const wb = ((px - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (py - Y(a))) / area;
        const wc = ((X(b) - X(a)) * (py - Y(a)) - (px - X(a)) * (Y(b) - Y(a))) / area;
        const wa = 1 - wb - wc;
        if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
        const mix = (k) => [0, 1, 2].map((q) => a[k][q] * wa + b[k][q] * wb + c[k][q] * wc);
        const p = mix("p");
        const n = norm(mix("n"));
        // the nearest place on the detailed mesh, at the same angle round the ring
        const d = ((Math.atan2(p[2], p[0]) - PHI_FULL) * 180) / Math.PI;
        const [i, q] = colAt(d);
        const k = (i + 1) % N;
        const r = Math.hypot(p[0], p[2]);
        const j = JB + (py / TH) * M;
        let near = Infinity;
        let jn = j;
        let r0 = 0;
        let h0 = 0;
        for (let m = Math.floor(j) - 2; m <= Math.floor(j) + 3; m++) {
          const mm = ((m % M) + M) % M;
          const A = src.P[i][mm];
          const B = src.P[k][mm];
          const rr = Math.hypot(lerp(A[0], B[0], q), lerp(A[2], B[2], q));
          const hh = lerp(A[1], B[1], q);
          if (m > Math.floor(j) - 2) {
            const dr = rr - r0;
            const dh = hh - h0;
            const s = Math.min(1, Math.max(0, ((r - r0) * dr + (p[1] - h0) * dh) / (dr * dr + dh * dh || 1)));
            const far = Math.hypot(r0 + dr * s - r, h0 + dh * s - p[1]);
            if (far < near) {
              near = far;
              jn = m - 1 + s;
            }
          }
          r0 = rr;
          h0 = hh;
        }
        jn = ((jn % M) + M) % M;
        const sx = ((i === N - 1 ? lerp(D[i], D[0] + 360, q) : lerp(D[i], D[i + 1], q)) - D[0]) / 360 * W - 0.5;
        const sy = (jn / M) * TH - 0.5;
        // the detailed surface's normal there, relief and all
        const jj = Math.floor(jn) % M;
        const j2 = (jj + 1) % M;
        const js = jn - Math.floor(jn);
        const Pu = [0, 1, 2].map((z) => lerp(src.P[k][jj][z] - src.P[i][jj][z], src.P[k][j2][z] - src.P[i][j2][z], js));
        const Pv = [0, 1, 2].map((z) => lerp(src.P[i][jj][z] - src.P[i][j2][z], src.P[k][jj][z] - src.P[k][j2][z], q));
        const du = ((k ? D[k] : D[0] + 360) - D[i]) / 360;
        const dv = TH / H / M;
        const sn = src.normalAt(d, jn);
        const sg = Math.sign(dot(cross(Pu, Pv), sn)) || 1;
        const [sT, sB] = frame(cross(Pv, sn).map((z) => z * sg * du), cross(sn, Pu).map((z) => z * sg * dv));
        const m = [0, 1, 2].map((ch) => (read(on, sx, sy, ch) / 255) * 2 - 1);
        const want = norm([0, 1, 2].map((z) => sT[z] * m[0] + sB[z] * m[1] + sn[z] * m[2]));
        // written in the new face's frame
        const p2 = cross(e2, n);
        const p1 = cross(n, e1);
        const [T, B] = frame([0, 1, 2].map((z) => p2[z] * s1[0] + p1[z] * s2[0]), [0, 1, 2].map((z) => p2[z] * s1[1] + p1[z] * s2[1]));
        const TB = cross(T, B);
        const det = dot(TB, n) || 1e-9;
        let out = [dot(want, cross(B, n)) / det, dot(want, cross(n, T)) / det, Math.max(0.15, dot(want, TB) / det)];
        out = norm(out);
        const o = (y * W + (((x % W) + W) % W)) * 4;
        for (let ch = 0; ch < 3; ch++) {
          nc.data[o + ch] = read(oc, sx, sy, ch);
          nn.data[o + ch] = (out[ch] * 0.5 + 0.5) * 255;
        }
      }
    }
  }
  old.color.getContext("2d").putImageData(nc, 0, 0);
  old.normal.getContext("2d").putImageData(nn, 0, 0);
}

/* ------------------------------------------------------------------ the valve */

// a five-sided boot and stalk with the rusty nut painted on, and a four-sided brass tip standing in it
function buildValve(src) {
  const base = skin(22, 9);
  const nrm = src.normalAt(22, 9);
  const d = norm([nrm[0], nrm[1] + 1.2, nrm[2]]);
  const phi = PHI_FULL + (22 * Math.PI) / 180;
  const u1 = norm(cross(d, [-Math.sin(phi), 0, Math.cos(phi)]));
  const u2 = norm(cross(d, u1));
  const pos = [];
  const nor = [];
  const uv = [];
  const idx = [];
  const dir = (th) => [0, 1, 2].map((x) => u1[x] * Math.cos(th) + u2[x] * Math.sin(th));
  const vert = (p, n, u, row) => {
    pos.push(...p);
    nor.push(...n);
    uv.push(u, 1 - row / H);
    return pos.length / 3 - 1;
  };
  const at = (z, r, th) => {
    const o = dir(th);
    return [0, 1, 2].map((x) => base[x] + d[x] * z + o[x] * r);
  };
  const tri = (a, b, c) => {
    const p = [a, b, c].map((v) => pos.slice(v * 3, v * 3 + 3));
    const n = nor.slice(a * 3, a * 3 + 3);
    idx.push(...(dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), n) < 0 ? [a, c, b] : [a, b, c]));
  };
  // boot, stalk and nut
  const S = 5;
  const rings = [
    [2, 25, 828, 0.6],
    [14, 11.8, 866, 0.25],
    [38, 14, 942, -0.05],
  ].map(([z, r, row, up], k) =>
    Array.from({ length: S + 1 }, (_, m) => {
      const th = (TWO_PI * (m % S)) / S;
      let p = at(z, r, th);
      if (k === 0) {
        // the boot's foot sits just inside the tube's wall
        const off = dot(sub(p, base), nrm) + 2;
        p = p.map((x, q) => x - nrm[q] * off);
      }
      return vert(p, norm(dir(th).map((x, q) => x + d[q] * up)), (0.5 * m) / S, row);
    })
  );
  for (let k = 0; k < 2; k++)
    for (let m = 0; m < S; m++) {
      tri(rings[k][m], rings[k][m + 1], rings[k + 1][m + 1]);
      tri(rings[k][m], rings[k + 1][m + 1], rings[k + 1][m]);
    }
  const lid = Array.from({ length: S }, (_, m) => {
    const th = (TWO_PI * m) / S;
    return vert(at(38, 14, th), d, 0.2 + 0.03 * Math.cos(th), 931 + 14 * Math.sin(th));
  });
  for (let m = 1; m < S - 1; m++) tri(lid[0], lid[m], lid[m + 1]);
  // brass tip
  const R = 7.9;
  for (let m = 0; m < 4; m++) {
    const t0 = (TWO_PI * (m + 0.5)) / 4;
    const t1 = t0 + TWO_PI / 4;
    const mid = dir((t0 + t1) / 2);
    const lean = (th) => norm(dir(th).map((x, q) => x * 0.65 + mid[q] * 0.35));
    const [a, b, c, e] = [
      vert(at(37, R, t0), lean(t0), m / 8, 953),
      vert(at(37, R, t1), lean(t1), (m + 1) / 8, 953),
      vert(at(56.5, R - 0.4, t1), lean(t1), (m + 1) / 8, 1018),
      vert(at(56.5, R - 0.4, t0), lean(t0), m / 8, 1018),
    ];
    tri(a, b, c);
    tri(a, c, e);
  }
  const cap = Array.from({ length: 4 }, (_, m) => {
    const th = (TWO_PI * (m + 0.5)) / 4;
    return vert(at(56.5, R - 0.4, th), d, 0.3 + 0.02 * Math.cos(th), 1008 + 19 * Math.sin(th));
  });
  tri(cap[0], cap[1], cap[2]);
  tri(cap[0], cap[2], cap[3]);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* ------------------------------------------------------------------ model */

export default function make(step) {
  if (step === "under") return null;
  const src = detailed();
  const built = buildTube(src);
  const canvases = paint();
  bake(built, src, canvases);
  const texture = (cv, space) => {
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = space;
    t.anisotropy = 8;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  const map = texture(canvases.color, THREE.SRGBColorSpace);
  const normalMap = texture(canvases.normal, THREE.NoColorSpace);
  const tube = new THREE.Mesh(built.g, new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.62, metalness: 0 }));
  tube.name = "tube";
  const valve = new THREE.Mesh(buildValve(src), new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.42, metalness: 0.3 }));
  valve.name = "valve";
  const group = new THREE.Group();
  group.name = "inner-tube";
  group.add(tube, valve);
  group.scale.setScalar(0.001);
  return group;
}
