import * as THREE from "three";

// Baseline of hubcap take 2: the same spun shell with only the rings that show.
// Rim rings keep 20 sides, the dome has 10, the vents stay cut out in the texture.
// The painting code is the detailed model's, unchanged; its UVs are a plan view.

const N = 20; // sectors round (5 ribs x 4)
const SPAN = 0.4; // the texture square covers 0.4 m, centred on the origin
const S = 1024;
const K = S / SPAN;
const C = S / 2;
const A0 = (18 * Math.PI) / 180; // first rib
const BEND = (8 * 18 * Math.PI) / 180; // where the rim was struck (sector line 8)
const DENT = (13 * 18 * Math.PI) / 180; // dent on the raised ring (sector line 13)

function mulberry(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// vent outline in polar form: rib half width tapers toward the rim
// short teardrop vents, centred between the ribs: 50 mm long, about a third of the
// sector wide (27 mm at the inner end, 60 mm at the outer)
const V_IN = 0.09;
const V_OUT = 0.14;
const VH_IN = (9 * Math.PI) / 180;
const VH_OUT = (12.5 * Math.PI) / 180;
const halfA = (r) => VH_IN + ((r - V_IN) / (V_OUT - V_IN)) * (VH_OUT - VH_IN);
const ribHW = () => 0.008; // half width of the worn crest along each rib

function paintTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const rnd = mulberry(11);
  const P = (r, a) => [C + r * Math.cos(a) * K, C + r * Math.sin(a) * K];
  const circle = (r) => {
    g.beginPath();
    g.arc(C, C, r * K, 0, Math.PI * 2);
  };
  const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const lowN = (a) => 0.5 + 0.25 * Math.sin(a * 3 + 1.3) + 0.15 * Math.sin(a * 7 + 0.4) + 0.1 * Math.sin(a * 13 + 2);
  const dab = (x, y, r, col) => {
    g.fillStyle = col;
    g.fillRect(x - r / 2, y - r / 2, r, r);
  };
  const blob = (x, y, rr, col, a) => {
    const b = g.createRadialGradient(x, y, 0, x, y, rr);
    b.addColorStop(0, col.replace("A", a));
    b.addColorStop(1, col.replace("A", 0));
    g.fillStyle = b;
    g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  };
  const rustCols = ["rgba(62,30,14,A)", "rgba(92,46,20,A)", "rgba(118,60,26,A)", "rgba(150,78,32,A)"];
  const rustDab = (x, y) => {
    const q = rnd();
    const col = q < 0.4 ? rustCols[0] : q < 0.75 ? rustCols[1] : q < 0.95 ? rustCols[2] : rustCols[3];
    dab(x, y, 1 + rnd() * 3.5, col.replace("A", 0.35 + rnd() * 0.5));
  };
  // a ragged band of dabs along a ring, width and density wander with angle
  const ringBand = (r, w, n, fn, a0 = 0, a1 = Math.PI * 2) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + rnd() * (a1 - a0);
      const off = (rnd() + rnd() - 1) * w * (0.35 + 1.1 * lowN(a * 1.7 + r * 40));
      const [x, y] = P(r + off, a);
      fn(x, y);
    }
  };
  // a run: starts wide, thins and fades, along a radius
  const run = (r0, r1, a, wd, col, al) => {
    const [x0, y0] = P(r0, a);
    const [x1, y1] = P(r1, a + (rnd() - 0.5) * 0.04);
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, col.replace("A", al));
    gr.addColorStop(1, col.replace("A", 0));
    g.strokeStyle = gr;
    g.lineWidth = wd;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo((x0 + x1) / 2 + (rnd() - 0.5) * 4, (y0 + y1) / 2 + (rnd() - 0.5) * 4);
    g.lineTo(x1, y1);
    g.stroke();
  };

  // 1. base: dulled chrome, bluish grey, pale where the sun hits (upper left), dark rim
  const grad = g.createLinearGradient(0, 0, S, S);
  grad.addColorStop(0, "#8f9598");
  grad.addColorStop(0.5, "#767c7f");
  grad.addColorStop(1, "#5d6366");
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 220; i++) {
    const [x, y] = P(rnd() * 0.2, rnd() * 6.283);
    const q = rnd();
    blob(x, y, 20 + rnd() * 70, q < 0.25 ? "rgba(190,196,196,A)" : q < 0.75 ? "rgba(66,50,36,A)" : "rgba(46,52,56,A)", 0.15 + rnd() * 0.25);
  }
  // dome catches the sun: milky haze
  blob(C - 14, C - 14, 0.07 * K, "rgba(215,218,218,A)", 0.4);

  // 2. fine grain
  for (let i = 0; i < 32000; i++) {
    const l = rnd() < 0.5;
    dab(rnd() * S, rnd() * S, 1 + rnd() * 3, l ? `rgba(235,238,238,${0.05 + rnd() * 0.1})` : `rgba(20,20,22,${0.06 + rnd() * 0.12})`);
  }
  for (let i = 0; i < 9000; i++) dab(rnd() * S, rnd() * S, 1 + rnd() * 2.5, `rgba(150,128,98,${0.06 + rnd() * 0.12})`);
  // spun-metal circular scratches, hazed
  g.lineCap = "butt";
  for (let i = 0; i < 700; i++) {
    const r = 0.01 + rnd() * 0.18;
    const a0 = rnd() * 6.283;
    const len = (0.05 + rnd() * 1.2) / (1 + r * 6);
    g.strokeStyle = rnd() < 0.5 ? `rgba(240,240,240,${0.04 + rnd() * 0.08})` : `rgba(0,0,0,${0.04 + rnd() * 0.08})`;
    g.lineWidth = 0.6 + rnd();
    g.beginPath();
    g.arc(C, C, r * K, a0, a0 + len);
    g.stroke();
  }

  // pressed lines: ring crest, groove, rim seams
  g.lineWidth = 5;
  g.strokeStyle = "rgba(30,28,26,0.5)";
  circle(0.1445);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(235,235,230,0.4)";
  circle(0.1565);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(30,28,26,0.45)";
  circle(0.1745);
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = "rgba(30,26,22,0.5)";
  circle(0.0675);
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = "rgba(235,235,230,0.35)";
  circle(0.0605);
  g.stroke();

  // 3. grime where water stands: foot of the dome, foot of the ring, inside the lip, rib roots
  for (const [r, w, al] of [[0.07, 0.008, 0.55], [0.146, 0.007, 0.6], [0.168, 0.01, 0.4], [0.183, 0.007, 0.5], [0.085, 0.006, 0.4]]) {
    ringBand(r, w, 1500, (x, y) => dab(x, y, 1 + rnd() * 4, `rgba(44,36,26,${al * (0.2 + rnd() * 0.5)})`));
  }
  for (let i = 0; i < 70; i++) {
    const [x, y] = P(0.07 + rnd() * 0.125, rnd() * 6.283);
    blob(x, y, 12 + rnd() * 40, "rgba(55,44,30,A)", 0.12 + rnd() * 0.16);
  }
  // grime in the rib roots
  for (let k = 0; k < 5; k++) {
    const a = A0 + (k * 2 * Math.PI) / 5;
    for (let j = 0; j < 160; j++) {
      const r = 0.08 + rnd() * 0.06;
      const side = rnd() < 0.5 ? -1 : 1;
      const [x, y] = P(r, a + side * (ribHW(r) / r) * (0.95 + rnd() * 0.5));
      dab(x, y, 1 + rnd() * 3, `rgba(40,32,24,${0.2 + rnd() * 0.4})`);
    }
  }

  // 4. worn edges: the plating is gone from every crest, bare dull steel, in broken bands
  const bare = (x, y) => dab(x, y, 1 + rnd() * 3.5, rnd() < 0.7 ? `rgba(70,72,72,${0.4 + rnd() * 0.5})` : `rgba(40,38,36,${0.4 + rnd() * 0.4})`);
  ringBand(0.156, 0.005, 2600, bare);
  ringBand(0.19, 0.005, 3400, bare);
  ringBand(0.0605, 0.004, 1400, bare);
  ringBand(0.1745, 0.003, 700, bare);
  for (let k = 0; k < 5; k++) {
    const a = A0 + (k * 2 * Math.PI) / 5;
    for (let j = 0; j < 420; j++) {
      const r = 0.075 + rnd() * 0.08;
      const [x, y] = P(r, a + (rnd() - 0.5) * (0.016 / r) * (0.5 + rnd()));
      bare(x, y);
    }
  }
  // plating peeling in patches
  for (let i = 0; i < 26; i++) {
    const [cx, cy] = P(0.05 + rnd() * 0.15, rnd() * 6.283);
    for (let j = 0; j < 90; j++) {
      const rr = (rnd() + rnd() - 1) * 24;
      const aa = rnd() * 6.283;
      dab(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 1.5 + rnd() * 4, rnd() < 0.8 ? `rgba(78,80,80,${0.3 + rnd() * 0.4})` : "rgba(215,220,220,0.4)");
    }
  }

  // 5. rust: far along. lip mostly rust, ring crest and cap shoulder rusting through
  ringBand(0.1915, 0.0045, 9000, rustDab);
  ringBand(0.1865, 0.004, 3500, rustDab);
  ringBand(0.182, 0.005, 2600, rustDab);
  ringBand(0.156, 0.005, 2600, rustDab);
  ringBand(0.0605, 0.004, 1200, rustDab);
  ringBand(0.142, 0.006, 1400, rustDab);
  ringBand(0.084, 0.006, 900, rustDab);
  // the struck rim: rust and bare steel heavy
  ringBand(0.172, 0.016, 2600, rustDab, BEND - 0.75, BEND + 0.75);
  ringBand(0.19, 0.008, 2600, rustDab, BEND - 0.9, BEND + 0.9);
  // the dent: scraped to steel, rust in the scrape
  {
    const [dx, dy] = P(0.165, DENT);
    for (let j = 0; j < 520; j++) {
      const rr = (rnd() + rnd() - 1) * 30;
      const aa = rnd() * 6.283;
      const x = dx + Math.cos(aa) * rr;
      const y = dy + Math.sin(aa) * rr;
      if (rnd() < 0.5) bare(x, y);
      else rustDab(x, y);
    }
  }
  // vent edges: rust fringe, drawn before the cut
  // runs: from the lip, the ring crest, the vent ends and the cap foot, going downhill (outward)
  for (let i = 0; i < 230; i++) {
    const a = rnd() * 6.283;
    const src = rnd();
    if (src < 0.3) run(0.158, 0.158 + rnd() * 0.03, a, 1 + rnd() * 3, "rgba(95,48,22,A)", 0.35 + rnd() * 0.3);
    else if (src < 0.6) run(0.19, 0.19 - rnd() * 0.045, a, 1 + rnd() * 3, "rgba(85,42,18,A)", 0.6);
    else if (src < 0.8) run(0.144, 0.144 + rnd() * 0.03, a, 1 + rnd() * 2.5, "rgba(95,48,22,A)", 0.4);
    else run(0.067, 0.067 + rnd() * 0.04, a, 1 + rnd() * 2.5, "rgba(95,48,22,A)", 0.4);
  }
  // rust haze: browns gathered near edges
  for (let i = 0; i < 90; i++) {
    const rr = [0.19, 0.156, 0.0605, 0.142][i % 4];
    const [x, y] = P(rr + (rnd() - 0.5) * 0.01, rnd() * 6.283);
    blob(x, y, 10 + rnd() * 26, "rgba(110,56,24,A)", 0.12 + rnd() * 0.2);
  }

  // the dish is solid: rust haze and grime carried across it, thicker round the vents
  for (let i = 0; i < 120; i++) {
    const [x, y] = P(0.07 + rnd() * 0.09, rnd() * 6.283);
    blob(x, y, 8 + rnd() * 30, i % 3 ? "rgba(105,54,24,A)" : "rgba(50,40,30,A)", 0.1 + rnd() * 0.2);
  }
  for (let k = 0; k < 5; k++) {
    const ac = A0 + k * ((Math.PI * 2) / 5) + Math.PI / 5;
    for (let j = 0; j < 40; j++) run(V_OUT + 0.002, V_OUT + 0.012 + rnd() * 0.03, ac + (rnd() - 0.5) * 0.45, 1 + rnd() * 3, "rgba(85,42,18,A)", 0.5);
    for (let j = 0; j < 14; j++) run(V_IN - 0.002, V_IN - 0.015 - rnd() * 0.01, ac + (rnd() - 0.5) * 0.3, 1 + rnd() * 2, "rgba(85,42,18,A)", 0.4);
    ringBand(0.115, 0.03, 700, rustDab, ac - 0.4, ac + 0.4);
  }

  // 6. scratches and scuffs: pale on plating, dark on bare steel, most on the struck side
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) {
    const near = rnd() < 0.55;
    const a = near ? BEND + (rnd() - 0.5) * 2.4 : rnd() * 6.283;
    const r = near ? 0.1 + rnd() * 0.09 : 0.03 + rnd() * 0.165;
    const [x, y] = P(r, a);
    const ang = near ? a + 1.4 + (rnd() - 0.5) * 0.8 : rnd() * 6.283;
    const l = 5 + rnd() * 26;
    g.strokeStyle = rnd() < 0.55 ? `rgba(232,234,234,${0.25 + rnd() * 0.35})` : `rgba(25,24,24,${0.3 + rnd() * 0.4})`;
    g.lineWidth = 0.7 + rnd() * 1.3;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l);
    g.stroke();
  }

  // 7. print: a faded emblem on the cap, chipped all through
  g.lineWidth = 7;
  g.strokeStyle = "rgba(122,40,32,0.85)";
  circle(0.03);
  g.stroke();
  g.fillStyle = "rgba(122,40,32,0.85)";
  for (let k = 0; k < 4; k++) {
    g.save();
    g.translate(C, C);
    g.rotate((k * Math.PI) / 2 + Math.PI / 4);
    g.beginPath();
    g.moveTo(0, -0.004 * K);
    g.lineTo(0.0065 * K, -0.016 * K);
    g.lineTo(0, -0.024 * K);
    g.lineTo(-0.0065 * K, -0.016 * K);
    g.closePath();
    g.fill();
    g.restore();
  }
  for (let i = 0; i < 260; i++) {
    const [x, y] = P(rnd() * 0.036, rnd() * 6.283);
    dab(x, y, 1.5 + rnd() * 5, rnd() < 0.7 ? `rgba(150,154,154,${0.45 + rnd() * 0.4})` : `rgba(70,44,30,${0.3 + rnd() * 0.3})`);
  }
  for (let i = 0; i < 300; i++) {
    const [x, y] = P(rnd() * 0.04, rnd() * 6.283);
    dab(x, y, 1 + rnd() * 2, `rgba(200,204,204,${0.15 + rnd() * 0.2})`);
  }

  // 8. cut the vents: rust fringe round each, then the hole. The path is drawn
  // smaller by the corner radius and stroked wide, so the corners come out round.
  const CR = 0.0055;
  g.lineJoin = "round";
  for (let k = 0; k < 5; k++) {
    const ac = A0 + k * ((Math.PI * 2) / 5) + Math.PI / 5;
    const ang = (r, sgn) => ac + sgn * (halfA(r) - CR / r);
    const path = () => {
      g.beginPath();
      const rin = V_IN + CR;
      const rout = V_OUT - CR;
      let first = true;
      for (let s = 0; s <= 4; s++) {
        const [x, y] = P(rout, ac + ((s / 4) * 2 - 1) * (ang(rout, 1) - ac));
        first ? g.moveTo(x, y) : g.lineTo(x, y);
        first = false;
      }
      for (let s = 1; s <= 12; s++) {
        const r = rout - (s / 12) * (rout - rin);
        const [x, y] = P(r, ang(r, 1));
        g.lineTo(x, y);
      }
      for (let s = 0; s <= 3; s++) {
        const [x, y] = P(rin, ac + (1 - (s / 3) * 2) * (ang(rin, 1) - ac));
        g.lineTo(x, y);
      }
      for (let s = 1; s <= 12; s++) {
        const r = rin + (s / 12) * (rout - rin);
        const [x, y] = P(r, ang(r, -1));
        g.lineTo(x, y);
      }
      g.closePath();
    };
    path();
    g.lineWidth = CR * 2 * K + 16;
    g.strokeStyle = "rgba(98,50,22,0.28)";
    g.stroke();
    g.setLineDash([5, 9, 2, 13]);
    g.lineWidth = CR * 2 * K + 8;
    g.strokeStyle = "rgba(60,32,16,0.7)";
    g.stroke();
    g.setLineDash([]);
    // ragged rust gathered at the edge: dabs scattered outward from the outline
    for (let q = 0; q < 1800; q++) {
      const t = rnd();
      const side = rnd();
      let r;
      let aa;
      if (side < 0.12) {
        r = V_OUT;
        aa = ac + (t * 2 - 1) * (ang(V_OUT, 1) - ac);
      } else if (side < 0.24) {
        r = V_IN;
        aa = ac + (t * 2 - 1) * (ang(V_IN, 1) - ac);
      } else {
        r = V_IN + t * (V_OUT - V_IN);
        aa = ang(r, side < 0.62 ? 1 : -1);
      }
      const [px, py] = P(r, aa);
      const [cx, cy] = P((V_IN + V_OUT) / 2, ac);
      const dd = Math.hypot(px - cx, py - cy) || 1;
      const out = 3 + rnd() * rnd() * 16 + (rnd() < 0.15 ? rnd() * 22 : 0);
      rustDab(px + ((px - cx) / dd) * out * 0.6 + (rnd() - 0.5) * 6, py + ((py - cy) / dd) * out * 0.6 + (rnd() - 0.5) * 6);
    }
    g.globalCompositeOperation = "destination-out";
    g.fillStyle = "#000";
    g.strokeStyle = "#000";
    g.lineWidth = CR * 2 * K;
    path();
    g.fill();
    g.stroke();
    g.globalCompositeOperation = "source-over";
  }

  // corner patch used by the retaining clips: dark rust over steel
  g.fillStyle = "#4a3a30";
  g.fillRect(S - 90, S - 90, 90, 90);
  for (let i = 0; i < 1500; i++) rustDab(S - 90 + rnd() * 90, S - 90 + rnd() * 90);
  for (let i = 0; i < 500; i++) dab(S - 90 + rnd() * 90, S - 90 + rnd() * 90, 1 + rnd() * 2, `rgba(20,16,14,${0.2 + rnd() * 0.3})`);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make(step) {
  if (step === "under") return null;

  // the detailed model drew one random number per corner, ring by ring: keep the crumple
  const rnd = mulberry(5);
  const noise = Array.from({ length: 18 * N }, rnd);
  const nz = (j, i) => noise[j * N + i];

  // bend, dent, warp: the detailed model's own displacement
  function shape(r, y, a, n) {
    let x = r * Math.cos(a), z = r * Math.sin(a);
    const phi = Math.atan2(z, x);
    const rimW = smooth(0.12, 0.19, r);
    const d1 = Math.hypot(x - 0.165 * Math.cos(DENT), z - 0.165 * Math.sin(DENT));
    y -= 0.011 * Math.exp(-((d1 / 0.04) ** 2)) * (1 - smooth(0.175, 0.19, r));
    const dome = (54 * Math.PI) / 180;
    const d2 = Math.hypot(x - 0.046 * Math.cos(dome), z - 0.046 * Math.sin(dome));
    y -= 0.005 * Math.exp(-((d2 / 0.022) ** 2));
    let d = phi - BEND;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const w = Math.exp(-((d / 0.5) ** 2)) * smooth(0.11, 0.19, r);
    y += 0.042 * w * (0.7 + 0.3 * n);
    const f = 1 - 0.075 * w + (n - 0.5) * 0.05 * w;
    x *= f;
    z *= f;
    y += 0.002 * Math.sin(2 * phi + 0.5) * rimW;
    const e = 1 + 0.012 * Math.cos(2 * phi - 0.4) * rimW;
    return new THREE.Vector3(x * e, y, z * e);
  }
  const planUV = (r, a) => [(r * Math.cos(a) + SPAN / 2) / SPAN, 1 - (r * Math.sin(a) + SPAN / 2) / SPAN];

  // rings, centre out. sharp: the shading breaks there
  const ring = (r, y, sides, j, sharp = false, lift = 0, uvR = r) =>
    Array.from({ length: sides }, (_, k) => {
      const i = sides === N ? k : 2 * k + 1; // the dome's 10 corners sit on every other sector line
      const a = (i / N) * Math.PI * 2;
      return { p: shape(r, y + (i % 4 === 1 ? lift : 0), a, nz(j, i)), uv: planUV(uvR, a), sharp };
    });
  const top = ring(0.028, 0.079, 10, 1);
  const shoulder = ring(0.0585, 0.0635, 10, 3);
  const foot = ring(0.068, 0.047, 10, 4, true);
  const groove = ring(0.142, 0.033, N, 8, false, 0.004); // the ribs still rise to here
  const crest = ring(0.156, 0.0385, N, 9, true);
  const lip = ring(0.1945, 0.0095, N, 14);
  const under = ring(0.1905, 0.0016, N, 15, false, 0, 0.186);
  // where it was struck the detailed rim is humped just inside the lip: the lip corners take that height
  lip[7].p.y += 0.008;
  lip[8].p.y += 0.009;
  lip[9].p.y += 0.006;

  const tris = []; // [corner, corner, corner, band]
  const face = (a, b, c, out, band) => {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    tris.push(n.dot(out) < 0 ? [a, c, b, band] : [a, b, c, band]);
  };
  const up = new THREE.Vector3(0, 1, 0);
  // a small flat top: 10 corners, 8 triangles
  for (let k = 1; k < 9; k++) face(top[0], top[k], top[k + 1], up, 0);
  const outward = (k, sides, dr, dy) => {
    const i = sides === N ? k + 0.5 : 2 * k + 2;
    const a = (i / N) * Math.PI * 2;
    return new THREE.Vector3(-dy * Math.cos(a), dr, -dy * Math.sin(a));
  };
  const band = (inner, outer, dr, dy, id) => {
    const s = inner.length;
    for (let k = 0; k < s; k++) {
      const k2 = (k + 1) % s;
      const o = outward(k, s, dr, dy);
      face(inner[k], inner[k2], outer[k2], o, id);
      face(inner[k], outer[k2], outer[k], o, id);
    }
  };
  band(top, shoulder, 0.0305, -0.0159, 1);
  band(shoulder, foot, 0.0095, -0.0165, 2);
  // the dish: 10 corners inside, 20 outside
  for (let k = 0; k < 10; k++) {
    const k2 = (k + 1) % 10;
    const e = (m) => groove[(2 * k + m) % N];
    face(foot[k], e(1), e(2), up, 3);
    face(foot[k], e(2), foot[k2], up, 3);
    face(foot[k2], e(2), e(3), up, 3);
  }
  band(groove, crest, 0.014, 0.0055, 4);
  band(crest, lip, 0.0385, -0.029, 5);
  band(lip, under, -0.004, -0.0079, 6);

  // shading: round across smooth rings, broken at sharp ones
  const sums = new Map();
  const ids = new Map();
  const key = (v, band) => {
    if (!ids.has(v)) ids.set(v, ids.size);
    // the flat top shades as one with the band round it
    return ids.get(v) + (v.sharp ? ":" + band : "");
  };
  for (const [a, b, c, id] of tris) {
    const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    for (const v of [a, b, c]) {
      const k = key(v, id);
      if (!sums.has(k)) sums.set(k, new THREE.Vector3());
      sums.get(k).add(n);
    }
  }
  const pos = [], uv = [], nor = [], idx = [], seen = new Map();
  const put = (p, t, n, k) => {
    if (k !== undefined && seen.has(k)) return seen.get(k);
    const at = pos.length / 3;
    pos.push(p.x, p.y, p.z);
    uv.push(t[0], t[1]);
    nor.push(n.x, n.y, n.z);
    if (k !== undefined) seen.set(k, at);
    return at;
  };
  for (const [a, b, c, id] of tris)
    for (const v of [a, b, c]) {
      const k = key(v, id);
      idx.push(put(v.p, v.uv, sums.get(k).clone().normalize(), k));
    }
  const minY = Math.min(...under.map((v) => v.p.y));

  // height of the rim facet at this angle and radius
  const under_rim = (a, r) => {
    const t = (a / (Math.PI * 2)) * N, i = Math.floor(t), f = t - i;
    const at = (row) => row[i % N].p.y * (1 - f) + row[(i + 1) % N].p.y * f;
    const u = (r - 0.156) / (0.1945 - 0.156);
    return at(crest) * (1 - u) + at(lip) * u;
  };

  // the six retaining clips, one flat tab each: they show through the vents and from below
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) / 6) * Math.PI * 2 + 0.2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const rows = [[0.167, 0.029, 0.0075], [0.158, 0.006, 0.006]].map(([r, y, hw], s) =>
      [-hw, hw].map((o, e) => {
        const c = shape(r, y, a, 0.5);
        if (s === 0) c.y = under_rim(a, r) - 0.002; // tucked under the flat facet, not through it
        const p = new THREE.Vector3(c.x - Math.sin(a) * o, c.y, c.z + Math.cos(a) * o);
        const t = [(S - 45 + (k - 2.5) * 5) / S, 1 - (S - 45 - 20 + (s + e * 0.1) * 40) / S];
        return { p, t };
      }),
    );
    const q = [rows[0][0], rows[1][0], rows[1][1], rows[0][1]].map((v) => put(v.p, v.t, dir));
    idx.push(q[0], q[2], q[1], q[0], q[3], q[2]); // front side out, as the normal says
  }
  for (let v = 1; v < pos.length; v += 3) pos[v] -= minY;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);

  const mat = new THREE.MeshStandardMaterial({
    map: paintTexture(),
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    metalness: 0.5,
    roughness: 0.55,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "hubcap";
  const group = new THREE.Group();
  group.name = "hubcap take 2";
  group.add(mesh);
  return group;
}
