import * as THREE from "three";

// A laser printer's toner cartridge, junked. Millimetres while building.
// X along the cartridge, Y up, +Z is the roller side. Gears and cracked cap show.

const TEX = 512, K = 1.1; // texture size, pixels per millimetre

// Cross-sections, [z, y].
const BODY = [[26, 0], [-46, 0], [-55, 11], [-55, 58], [-45, 73], [-31, 78], [0, 78], [14, 61], [29, 55], [20, 46], [20, 9]];
const BODY_SOFT = [3, 4, 5];
const CAP = [[45, 0], [-47, 0], [-56, 12], [-56, 60], [-44, 77], [-2, 81], [18, 67], [55, 43], [55, 13]];
// the other cap has a bite broken out of its front slope
const CAP_BROKEN = [[45, 0], [-47, 0], [-56, 12], [-56, 60], [-44, 77], [-2, 81], [18, 67], [38, 46], [55, 43], [55, 13]];
const CAP_SOFT = [3, 4];

const BX0 = -154, BX1 = 146;           // body between the caps
const LEFT = [-170, -154], RIGHT = [146, 161];
const DRUM = { z: 36, y: 27, r: 17 };

// texture regions, pixels
const R = {
  body: { x: 0, y: 0 },                // 330 x 326
  drum: { x: 0, y: 330, h: 80 },
  flap: { x: 0, y: 413, h: 46 },
  wallL: { x: 0, y: 463, h: 20 },
  wallR: { x: 0, y: 487, h: 20 },
  capR: { x: 336, y: 0 },              // 122 x 90
  capL: { x: 336, y: 96 },
  gear: { x: 336, y: 192, s: 56 },
  cog: { x: 400, y: 192, s: 56 },
  plain: { x: 336, y: 256, w: 172, h: 70 },
  dusty: { x: 336, y: 332, w: 172, h: 70 },
};

const uv = (px, py) => [px / TEX, 1 - py / TEX];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function arcs(pts) {
  const s = [0];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s.push(s[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  return s;
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d", { willReadFrequently: true });
  const rand = rng(41);
  const PLASTIC = "#2e2e32";
  g.fillStyle = PLASTIC;
  g.fillRect(0, 0, TEX, TEX);

  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  // one soft dab, no edge
  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // a ragged cloud of dabs
  const cloud = (x, y, rx, ry, n, r, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const t = rand() * Math.PI * 2, d = Math.pow(rand(), 0.7);
      dab(x + Math.cos(t) * d * rx, y + Math.sin(t) * d * ry, r * (0.5 + rand()), rgb, a * (0.5 + rand()));
    }
  };
  const TONER = "4,4,5", DUST = "150,147,138";

  // slow unevenness
  for (let i = 0; i < 200; i++) dab(rand() * TEX, rand() * TEX, 24 + rand() * 40, rand() < 0.5 ? "96,94,94" : "10,10,12", 0.045);

  // a moulded line: light edge above, dark below
  const groove = (x0, y0, x1, y1, a = 1) => {
    g.lineWidth = 1.3;
    g.strokeStyle = `rgba(150,150,156,${0.5 * a})`;
    g.beginPath(); g.moveTo(x0, y0 - 1.2); g.lineTo(x1, y1 - 1.2); g.stroke();
    g.strokeStyle = `rgba(5,5,7,${0.85 * a})`;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  };
  const screw = (x, y, r) => {
    g.fillStyle = "#141416"; g.beginPath(); g.arc(x, y, r + 1.8, 0, 7); g.fill();
    g.strokeStyle = "rgba(150,150,156,0.45)"; g.lineWidth = 1;
    g.beginPath(); g.arc(x, y, r + 2, 0.2, 2.9); g.stroke();
    g.fillStyle = "#6c6760"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    dab(x + 1, y + 1, r, "92,62,42", 0.6);
    g.strokeStyle = "#242220"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x - r * 0.7, y); g.lineTo(x + r * 0.7, y); g.moveTo(x, y - r * 0.7); g.lineTo(x, y + r * 0.7); g.stroke();
  };

  // ---------------- body ----------------
  const s = arcs(BODY), W = (BX1 - BX0) * K, H = s[BODY.length] * K;
  const Y = (i) => s[i] * K; // canvas y of profile point i
  clip(0, 0, W, H, () => {
    // edges that catch the light
    for (const i of [3, 6, 7, 8]) {
      g.fillStyle = "rgba(150,150,156,0.28)"; g.fillRect(0, Y(i) - 1.5, W, 2);
    }
    // shade inside the roller trough
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, Y(8), W, H - Y(8));
    // seams: the hopper halves at the back and along the front slope
    const seamBack = (Y(2) + Y(3)) / 2, seamFront = Y(6) + (Y(7) - Y(6)) * 0.62;
    groove(0, seamBack, W, seamBack);
    groove(0, seamFront, W, seamFront);
    // filler plug and ribs on the back
    for (let i = 0; i < 4; i++) groove(W - 70 + i * 12, seamBack - 22, W - 70 + i * 12, seamBack - 6, 0.8);
    g.strokeStyle = "rgba(8,8,10,0.8)"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(42, seamBack - 15, 9, 0, 7); g.stroke();
    g.strokeStyle = "rgba(150,150,156,0.4)";
    g.beginPath(); g.arc(42, seamBack - 15, 7.5, 3.4, 6); g.stroke();

    // grey dust, in two drifts on the top
    cloud(62, Y(5) + 2, 62, 12, 260, 4.5, DUST, 0.07);
    cloud(268, Y(5) + 6, 48, 16, 200, 4.5, DUST, 0.07);
    cloud(170, Y(4) + 4, 150, 6, 170, 3.5, DUST, 0.055);

    // torn label on the top
    const lx = 62, ly = Y(5) + 3, lw = 180, lh = (Y(6) - Y(5)) - 5;
    cloud(lx + lw + 10, ly + lh / 2, 24, lh / 2, 30, 5, "128,112,82", 0.16); // old glue
    g.save();
    g.beginPath();
    g.moveTo(lx, ly); g.lineTo(lx + lw - 6, ly);
    let tx = lx + lw - 6;
    for (let y = ly; y < ly + lh; y += 2.5) {
      tx += (rand() - 0.58) * 9;
      g.lineTo(tx, y);
    }
    g.lineTo(tx - 3, ly + lh); g.lineTo(lx, ly + lh); g.closePath();
    g.clip();
    g.fillStyle = "#b6b2a4"; g.fillRect(lx, ly, lw + 30, lh);
    g.fillStyle = "#4d6668"; g.fillRect(lx, ly, 46, lh);
    g.fillStyle = "#c2beb0";
    g.font = "bold 17px Arial, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center";
    g.fillText("K-4", lx + 23, ly + lh / 2 + 1);
    g.fillStyle = "#2c2c2e"; g.textAlign = "left";
    g.font = "bold 15px Arial, sans-serif"; g.fillText("ORVEL", lx + 53, ly + 10);
    g.font = "9px Arial, sans-serif"; g.fillText("TONER  BLACK", lx + 53, ly + 24);
    for (let x = lx + 130, i = 0; x < lx + 176; i++) {
      const w = 1 + ((i * 7) % 3);
      g.fillRect(x, ly + 6, w, 17); x += w + 1.6;
    }
    cloud(lx + 120, ly + lh / 2, 80, lh, 60, 8, "112,100,78", 0.1);
    cloud(lx + 6, ly + lh - 2, 30, 8, 30, 4, TONER, 0.16);
    g.restore();

    // powder spilled over the label's torn end
    cloud(258, Y(6) - 4, 30, 14, 130, 5.5, TONER, 0.24);
    cloud(236, Y(6) + 3, 34, 7, 60, 4, TONER, 0.22);
    cloud(282, seamFront - 4, 34, 15, 180, 6, TONER, 0.3);
    for (let i = 0; i < 260; i++) dab(W - Math.pow(rand(), 1.4) * 170, Y(6) + (rand() - 0.5) * 30, 0.8 + rand() * 1.6, TONER, 0.5);

    // toner powder: along the front seam, thick toward the right end
    for (let i = 0; i < 1100; i++) {
      const u = Math.pow(rand(), 1.8), x = W * (1 - u), spread = 3 + (1 - u) * 10;
      dab(x, seamFront + (rand() - 0.4) * spread * (0.5 + rand()), 2 + rand() * 5 * (1 - u * 0.5), TONER, 0.3 * (1 - u * 0.4));
    }
    cloud(W - 14, seamFront + 2, 52, 22, 260, 8, TONER, 0.26);
    cloud(W - 6, Y(6) - 10, 36, 28, 150, 8, TONER, 0.24);
    cloud(W - 8, seamBack, 46, 20, 130, 7, TONER, 0.24);
    for (let i = 0; i < 140; i++) dab(W - rand() * 130, seamBack + (rand() - 0.3) * 7, 2 + rand() * 3, TONER, 0.3);
    // faint dull bloom round the powder so black reads on black
    cloud(W - 66, seamFront - 10, 56, 6, 90, 4, DUST, 0.06);
  });

  // ---------------- roller ----------------
  clip(0, R.drum.y, W, R.drum.h, () => {
    const y0 = R.drum.y, h = R.drum.h;
    g.fillStyle = "#3f6966"; g.fillRect(0, y0, W, h);
    for (let i = 0; i < 90; i++) dab(rand() * W, y0 + rand() * h, 8 + rand() * 24, rand() < 0.5 ? "124,142,132" : "22,44,48", 0.16);
    // scratches round the roller, soft ended
    g.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const x = 30 + Math.pow(rand(), 0.8) * (W - 60) * (i < 24 ? 0.3 : 1) + (i < 24 ? W * 0.42 : 0);
      const y = y0 + rand() * h * 0.8, len = 8 + rand() * 34;
      const gr = g.createLinearGradient(x, y, x, y + len);
      gr.addColorStop(0, "rgba(170,188,180,0)");
      gr.addColorStop(0.5, `rgba(176,192,184,${0.3 + rand() * 0.4})`);
      gr.addColorStop(1, "rgba(170,188,180,0)");
      g.strokeStyle = gr; g.lineWidth = 1 + rand() * 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 7, y + len); g.stroke();
    }
    cloud(W * 0.6, y0 + h * 0.45, 46, 20, 60, 9, "128,134,124", 0.1); // rubbed dull
    cloud(W, y0 + h / 2, 34, h / 2, 130, 8, TONER, 0.24);
    cloud(0, y0 + h / 2, 14, h / 2, 40, 6, TONER, 0.16);
  });

  // ---------------- flap ----------------
  clip(0, R.flap.y, W, R.flap.h, () => {
    const y0 = R.flap.y, h = R.flap.h;
    g.fillStyle = "#343438"; g.fillRect(0, y0, W, h);
    for (let i = 0; i < 40; i++) dab(rand() * W, y0 + rand() * h, 10 + rand() * 18, rand() < 0.5 ? "96,94,94" : "10,10,12", 0.05);
    g.fillStyle = "rgba(155,155,160,0.4)"; g.fillRect(0, y0 + h - 3, W, 2);
    groove(8, y0 + h * 0.55, W - 8, y0 + h * 0.55);
    cloud(95, y0 + 8, 70, 7, 170, 3.5, DUST, 0.065);
    cloud(W - 34, y0 + h - 8, 44, 16, 90, 7, TONER, 0.24);
    cloud((125 - BX0) * K, y0 + h / 2, 8, h / 2, 34, 4, "146,144,138", 0.16); // stressed, whitened break
  });

  // ---------------- cap walls ----------------
  const wall = (reg, pts, toner, broken) => {
    const a = arcs(pts), len = a[pts.length] * K;
    clip(0, reg.y, len, reg.h, () => {
      g.fillStyle = PLASTIC; g.fillRect(0, reg.y, len, reg.h);
      g.fillStyle = "rgba(150,150,156,0.25)";
      g.fillRect(0, reg.y, len, 1.5); g.fillRect(0, reg.y + reg.h - 1.5, len, 1.5);
      // dust on the faces that look up
      for (let i = 0; i < pts.length; i++) {
        const [z0, y0] = pts[i], [z1, y1] = pts[(i + 1) % pts.length];
        if ((y0 + y1) / 2 > 68) cloud((a[i] + a[i + 1]) / 2 * K, reg.y + reg.h / 2, (a[i + 1] - a[i]) * K / 2, 8, 34, 3.5, DUST, 0.05);
      }
      if (toner) cloud(a[5] * K, reg.y + reg.h / 2, 60, 12, 110, 7, TONER, 0.2);
      if (broken) {
        // the broken faces of the bite, duller and paler than the skin, mottled
        g.fillStyle = "rgba(108,106,104,0.45)";
        g.fillRect(a[6] * K, reg.y, (a[8] - a[6]) * K, reg.h);
        cloud((a[6] + a[8]) / 2 * K, reg.y + reg.h / 2, (a[8] - a[6]) * K / 2, 8, 60, 3, "24,23,22", 0.3);
        // the crack carries on across the end of the cap
        g.strokeStyle = "rgba(3,3,4,0.9)"; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(a[8] * K, reg.y + reg.h); g.lineTo(a[8] * K + 9, reg.y + 11); g.lineTo(a[8] * K + 12, reg.y + 8); g.stroke();
        cloud(a[9] * K, reg.y + reg.h / 2, 28, 10, 70, 5, TONER, 0.24);
      }
    });
  };
  wall(R.wallL, CAP, false, false);
  wall(R.wallR, CAP_BROKEN, true, true);

  // ---------------- cap faces ----------------
  // right cap seen from +X: canvas right is -Z
  const rz = (z) => R.capR.x + (55 - z) * K, ry = (y) => R.capR.y + (81 - y) * K;
  clip(R.capR.x, R.capR.y, 122, 90, () => {
    groove(rz(50), ry(10), rz(-50), ry(10));
    groove(rz(-24), ry(10), rz(-24), ry(76));
    for (let i = 0; i < 4; i++) groove(rz(-30), ry(52 - i * 7), rz(-49), ry(52 - i * 7), 0.85);
    // recess the small gears sit in
    g.fillStyle = "rgba(6,6,8,0.55)";
    for (const [z, y, r] of [[36, 27, 23], [7, 42, 14], [1, 21, 10]]) { g.beginPath(); g.arc(rz(z), ry(y), r * K, 0, 7); g.fill(); }
    // a third, small gear, flat in its recess
    g.fillStyle = "#5d5b55";
    g.beginPath();
    for (let i = 0; i < 40; i++) {
      const t = (i / 40) * Math.PI * 2, r = (i % 4 < 2 ? 8.5 : 6.2) * K;
      g.lineTo(rz(1) + Math.cos(t) * r, ry(21) + Math.sin(t) * r);
    }
    g.fill();
    g.fillStyle = "#222224"; g.beginPath(); g.arc(rz(1), ry(21), 3, 0, 7); g.fill();
    screw(rz(-42), ry(65), 3.6);
    screw(rz(-42), ry(20), 3.6);
    cloud(rz(20), ry(62), 34, 18, 110, 7, TONER, 0.2);
    cloud(rz(8), ry(12), 40, 12, 110, 7, TONER, 0.24);
    cloud(rz(-20), ry(77), 40, 6, 80, 3.5, DUST, 0.06);
    
    // hairline crack from the broken bite, thinning to nothing
    const path = [[37, 47], [29, 55], [22, 58], [15, 62], [7, 63], [0, 66], [-9, 67]];
    for (let i = 0; i < path.length - 1; i++) {
      const f = 1 - i / (path.length - 1);
      g.lineCap = "round";
      g.strokeStyle = `rgba(3,3,4,${0.4 + 0.6 * f})`; g.lineWidth = 0.5 + 3 * f;
      g.beginPath(); g.moveTo(rz(path[i][0]), ry(path[i][1])); g.lineTo(rz(path[i + 1][0]), ry(path[i + 1][1])); g.stroke();
      g.strokeStyle = `rgba(172,170,166,${0.9 * f})`; g.lineWidth = 0.4 + 1.6 * f;
      g.beginPath(); g.moveTo(rz(path[i][0]) + 1.6, ry(path[i][1])); g.lineTo(rz(path[i + 1][0]) + 1.6, ry(path[i + 1][1])); g.stroke();
    }
  });
  // left cap seen from -X: canvas right is +Z
  const lz = (z) => R.capL.x + (z + 56) * K, ly_ = (y) => R.capL.y + (81 - y) * K;
  clip(R.capL.x, R.capL.y, 122, 90, () => {
    groove(lz(-50), ly_(10), lz(50), ly_(10));
    groove(lz(-10), ly_(10), lz(-10), ly_(74));
    for (let i = 0; i < 3; i++) groove(lz(-46), ly_(50 - i * 8), lz(-22), ly_(50 - i * 8), 0.85);
    g.fillStyle = "#151517"; g.beginPath(); g.arc(lz(36), ly_(27), 9, 0, 7); g.fill();
    g.fillStyle = "#6c6760"; g.beginPath(); g.arc(lz(36), ly_(27), 5, 0, 7); g.fill();
    screw(lz(8), ly_(62), 3.6);
    screw(lz(-40), ly_(16), 3.6);
    cloud(lz(20), ly_(10), 34, 8, 50, 5, "110,98,80", 0.09);
    cloud(lz(-10), ly_(77), 50, 6, 100, 3.5, DUST, 0.06);
  });

  // ---------------- gears ----------------
  const gearFace = (reg, teeth, painted) => {
    const cx = reg.x + reg.s / 2, cy = reg.y + reg.s / 2, h = reg.s / 2;
    clip(reg.x, reg.y, reg.s, reg.s, () => {
      g.fillStyle = painted ? "#2a2a2c" : "#66635b"; g.fillRect(reg.x, reg.y, reg.s, reg.s);
      if (painted) {
        g.fillStyle = "#66635b"; g.beginPath();
        for (let i = 0; i < teeth * 4; i++) {
          const t = (i / (teeth * 4)) * Math.PI * 2, r = h * (i % 4 < 2 ? 1.02 : 0.76);
          g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r);
        }
        g.fill();
      }
      g.strokeStyle = "rgba(20,20,20,0.75)"; g.lineWidth = 2.5;
      g.beginPath(); g.arc(cx, cy, h * 0.55, 0, 7); g.stroke();
      g.strokeStyle = "rgba(170,166,156,0.5)"; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy, h * 0.55 + 2, 0.3, 2.8); g.stroke();
      g.fillStyle = "#1c1c1e"; g.beginPath(); g.arc(cx, cy, h * 0.22, 0, 7); g.fill();
      cloud(cx + h * 0.2, cy + h * 0.4, h * 0.8, h * 0.6, 40, 5, TONER, 0.18);
    });
  };
  gearFace(R.gear, 6, false);
  gearFace(R.cog, 9, true);

  // ---------------- swatches ----------------
  const d = R.dusty;
  clip(d.x, d.y, d.w, d.h, () => {
    cloud(d.x + d.w * 0.3, d.y + d.h / 2, 60, 30, 300, 4, DUST, 0.06);
    cloud(d.x + d.w * 0.8, d.y + d.h / 2, 36, 26, 130, 4, DUST, 0.055);
  });
  
  // fine grain over everything
  const img = g.getImageData(0, 0, TEX, TEX), px = img.data, gr = rng(7);
  const coarse = new Float32Array(256 * 256).map(() => gr() - 0.5);
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const n = 1 + coarse[(y >> 1) * 256 + (x >> 1)] * 0.1 + (gr() - 0.5) * 0.05;
    const i = (y * TEX + x) * 4;
    px[i] *= n; px[i + 1] *= n; px[i + 2] *= n;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------- geometry ----------------
class Mesher {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // corners [pos, uv, normal?]; `out` says which way the face must look
  tri(a, b, c, out) {
    const va = new THREE.Vector3(...a[0]), vb = new THREE.Vector3(...b[0]), vc = new THREE.Vector3(...c[0]);
    const f = vb.sub(va).cross(vc.sub(va)).normalize();
    if (f.dot(new THREE.Vector3(...out)) < 0) { [b, c] = [c, b]; f.negate(); }
    for (const v of [a, b, c]) {
      this.p.push(v[0][0] / 1000, v[0][1] / 1000, v[0][2] / 1000);
      this.t.push(...v[1]);
      this.n.push(...(v[2] || f.toArray()));
    }
  }
  quad(a, b, c, d, out) { this.tri(a, b, c, out); this.tri(a, c, d, out); }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = m.receiveShadow = true;
    return m;
  }
}

function outlineNormals(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sg = area > 0 ? 1 : -1;
  return pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy);
    return [(sg * dy) / l, (-sg * dz) / l];
  });
}

// the side walls of a cross-section drawn out along X
function walls(m, pts, soft, x0, x1, uvAt) {
  const en = outlineNormals(pts), s = arcs(pts), N = pts.length;
  const vn = (vert, edge) => {
    let [z, y] = en[edge];
    if (soft.includes(vert)) {
      const a = en[(vert + N - 1) % N], b = en[vert];
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      z = (a[0] + b[0]) / l; y = (a[1] + b[1]) / l;
    }
    return [0, y, z];
  };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, a = pts[i], b = pts[j];
    const na = vn(i, i), nb = vn(j, i);
    m.quad(
      [[x0, a[1], a[0]], uvAt(x0, s[i]), na], [[x1, a[1], a[0]], uvAt(x1, s[i]), na],
      [[x1, b[1], b[0]], uvAt(x1, s[i + 1]), nb], [[x0, b[1], b[0]], uvAt(x0, s[i + 1]), nb],
      [0, en[i][1], en[i][0]]);
  }
}

function face(m, pts, x, dir, uvAt) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const t of tris) {
    const [a, b, c] = t.map((i) => [[x, pts[i][1], pts[i][0]], uvAt(pts[i][0], pts[i][1])]);
    m.tri(a, b, c, [dir, 0, 0]);
  }
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const sheet = mat.clone();
  sheet.side = THREE.DoubleSide;

  const group = new THREE.Group();
  group.name = "toner cartridge";
  const body = new Mesher();

  // hopper and trough
  walls(body, BODY, BODY_SOFT, BX0, BX1, (x, s) => uv((x - BX0) * K, s * K));

  // end caps
  const plainAt = (z, y) => uv(R.plain.x + (z + 56) * 1.0 + 20, R.plain.y + 4 + y * 0.75);
  const capWall = (reg, x0) => (x, s) => uv(s * K, reg.y + 1 + ((x - x0) / 16) * (reg.h - 2));
  walls(body, CAP, CAP_SOFT, LEFT[0], LEFT[1], capWall(R.wallL, LEFT[0]));
  face(body, CAP, LEFT[0], -1, (z, y) => uv(R.capL.x + (z + 56) * K, R.capL.y + (81 - y) * K));
  face(body, CAP, LEFT[1], 1, plainAt);
  walls(body, CAP_BROKEN, CAP_SOFT, RIGHT[0], RIGHT[1], capWall(R.wallR, RIGHT[0]));
  face(body, CAP_BROKEN, RIGHT[1], 1, (z, y) => uv(R.capR.x + (55 - z) * K, R.capR.y + (81 - y) * K));
  face(body, CAP_BROKEN, RIGHT[0], -1, plainAt);

  // grip: a bar standing on two sloped feet
  const outer = [[-96, 74], [-80, 90], [70, 90], [86, 74]];
  const inner = [[-70, 74], [-62, 83.5], [52, 83.5], [60, 74]];
  const gz0 = -40, gz1 = -27;
  const gf = (p, z) => [[p[0], p[1], z], uv(R.plain.x + (p[0] + 96) * 0.93, R.plain.y + 8 + (90 - p[1]) * 1.1)];
  const gt = (p, z) => [[p[0], p[1], z], uv(R.dusty.x + (p[0] + 96) * 0.93, R.dusty.y + 20 + (z - gz0) * 1.2)];
  for (let i = 0; i < 3; i++) {
    const o0 = outer[i], o1 = outer[i + 1], i0 = inner[i], i1 = inner[i + 1];
    body.quad(gf(o0, gz1), gf(o1, gz1), gf(i1, gz1), gf(i0, gz1), [0, 0, 1]);
    body.quad(gf(o0, gz0), gf(o1, gz0), gf(i1, gz0), gf(i0, gz0), [0, 0, -1]);
    body.quad(gt(o0, gz0), gt(o1, gz0), gt(o1, gz1), gt(o0, gz1), [[-1, 1, 0], [0, 1, 0], [1, 1, 0]][i]);
    body.quad(gf(i0, gz0), gf(i1, gz0), gf(i1, gz1), gf(i0, gz1), [[1, -1, 0], [0, -1, 0], [-1, -1, 0]][i]);
  }
  group.add(body.mesh("cartridge", mat));

  // the roller; the faces turned into the trough are left out
  const drum = new Mesher(), SIDES = 12;
  for (let i = 0; i < SIDES; i++) {
    const t0 = (i / SIDES) * Math.PI * 2, t1 = ((i + 1) / SIDES) * Math.PI * 2;
    const mid = (t0 + t1) / 2;
    if (Math.cos(mid) < -0.6) continue;
    const v = (x, t) => {
      // angle from +Z towards +Y; the painted strip runs from the top, round the front, to underneath
      let a = t > Math.PI ? t - Math.PI * 2 : t;
      if (i === SIDES / 2 - 1 || i === SIDES / 2) a = t;
      return [[x, DRUM.y + Math.sin(t) * DRUM.r, DRUM.z + Math.cos(t) * DRUM.r],
        uv((x - BX0) * K, R.drum.y + R.drum.h / 2 - (a / Math.PI) * (R.drum.h / 2 - 1)),
        [0, Math.sin(t), Math.cos(t)]];
    };
    drum.quad(v(BX0, t0), v(BX1, t0), v(BX1, t1), v(BX0, t1), [0, Math.sin(mid), Math.cos(mid)]);
  }
  group.add(drum.mesh("roller", mat));

  // the flap: still hinged on the left, snapped off on the right and hanging
  const flap = new Mesher();
  const cols = [
    { x: -151, p: [[28.5, 55.5], [47, 53.5], [56, 42]] },
    { x: -52, p: [[30, 55], [49, 51], [56.5, 38]] },
    { x: 46, p: [[36.5, 53], [53.5, 43], [57, 27]] },
    { x: 126, xs: [119, 132, 125], p: [[48.5, 42.5], [56.5, 24], [57.5, 3]] },
  ];
  const fv = (c, r) => {
    const x = c.xs ? c.xs[r] : c.x;
    return [[x, c.p[r][1], c.p[r][0]], uv((x - BX0) * K, R.flap.y + 1 + r * (R.flap.h - 2) / 2)];
  };
  for (let i = 0; i < cols.length - 1; i++)
    for (let r = 0; r < 2; r++)
      flap.quad(fv(cols[i + 1], r), fv(cols[i + 1], r + 1), fv(cols[i], r + 1), fv(cols[i], r), [0, 1, 1]);
  // the piece of flap left on the other hinge
  const sv = (x, y, z, px, py) => [[x, y, z], uv(px, R.flap.y + py)];
  flap.tri(sv(133, 55, 28.5, 316, 1), sv(146, 55, 28.5, 329, 1), sv(146, 51, 39, 329, 16), [0, 1, 1]);
  const fm = flap.mesh("flap", sheet);
  group.add(fm);

  // gears on the right end
  const gears = new Mesher();
  const gear = (pts, cz, cy, x0, x1, reg, rmax) => {
    const at = (z, y) => uv(reg.x + reg.s / 2 - ((z - cz) / rmax) * (reg.s / 2), reg.y + reg.s / 2 - ((y - cy) / rmax) * (reg.s / 2));
    face(gears, pts, x1, 1, at);
    const en = outlineNormals(pts);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const side = (p, x) => [[x, p[1], p[0]], uv(R.plain.x + 100 + (x - x0) * 2, R.plain.y + 20 + (i % 3) * 6 + (p === a ? 0 : 5))];
      gears.quad(side(a, x0), side(a, x1), side(b, x1), side(b, x0), [0, en[i][1], en[i][0]]);
    }
  };
  const big = [], TEETH = 6, step = (Math.PI * 2) / TEETH;
  for (let i = 0; i < TEETH; i++) {
    for (const [d, r] of [[-0.17, 21], [0.17, 21], [0.5, 14.5]]) {
      const t = i * step + 0.25 + d * step;
      big.push([DRUM.z + Math.cos(t) * r, DRUM.y + Math.sin(t) * r]);
    }
  }
  gear(big, DRUM.z, DRUM.y, RIGHT[1], 170, R.gear, 21);
  const small = [];
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    small.push([7 + Math.cos(t) * 12, 42 + Math.sin(t) * 12]);
  }
  gear(small, 7, 42, RIGHT[1], 167, R.cog, 12);
  group.add(gears.mesh("gears", mat));

  return group;
}
