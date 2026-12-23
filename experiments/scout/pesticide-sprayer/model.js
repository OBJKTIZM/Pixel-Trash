import * as THREE from "three";

// Hand-pumped garden sprayer, found as junk. Metres, Y up, front +Z.

const TEX = 1024;
const SIDES = 12;

// tank profile, foot to neck: [radius, height]
const TANK = [
  [0.104, 0.000], [0.104, 0.022], [0.091, 0.027], [0.0955, 0.052], [0.098, 0.130],
  [0.0955, 0.212], [0.086, 0.252], [0.068, 0.280], [0.047, 0.293],
];
const arc = [0];
for (let i = 1; i < TANK.length; i++)
  arc.push(arc[i - 1] + Math.hypot(TANK[i][0] - TANK[i - 1][0], TANK[i][1] - TANK[i - 1][1]));
const ARC = arc[arc.length - 1];
const TANK_PX = 640;                        // atlas rows 0..640 wrap the tank

// canvas row for a height on the tank wall
function rowAt(y) {
  for (let i = 1; i < TANK.length; i++) {
    const y0 = TANK[i - 1][1], y1 = TANK[i][1];
    if (y <= y1 && y1 > y0)
      return TANK_PX * (1 - (arc[i - 1] + (arc[i] - arc[i - 1]) * Math.max(0, (y - y0) / (y1 - y0))) / ARC);
  }
  return 0;
}
const colAt = (deg) => ((deg + 180) / 360) * TEX;   // 0 deg = front, + toward +X

/* ---------------------------------------------------------------- texture */

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// smooth noise that wraps once round the tank
function ring(rand, octaves) {
  const waves = octaves.map(([f, a]) => [f, a, rand() * 6.283]);
  return (x) => waves.reduce((s, [f, a, p]) => s + a * Math.sin((x / TEX) * 6.283 * f + p), 0);
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(41);

  const dab = (x, y, r, rgb, a, sy = 1) => {
    g.save();
    g.translate(x, y);
    g.scale(1, sy);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  };
  // same dab on both sides of the tank's seam
  const wdab = (x, y, r, rgb, a, sy) => {
    x = ((x % TEX) + TEX) % TEX;
    dab(x, y, r, rgb, a, sy);
    if (x < r) dab(x + TEX, y, r, rgb, a, sy);
    if (x > TEX - r) dab(x - TEX, y, r, rgb, a, sy);
  };
  const clip = (x, y, w, h, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn();
    g.restore();
  };

  /* ---- tank: yellowed milky plastic ---- */
  clip(0, 0, TEX, TANK_PX, () => {
    g.fillStyle = "#d3c9a4";
    g.fillRect(0, 0, TEX, TANK_PX);
    for (let i = 0; i < 260; i++)
      wdab(R() * TEX, R() * TANK_PX, 40 + R() * 90, R() < 0.5 ? "232,226,200" : "183,164,112", 0.07 + R() * 0.08);
    // sun-yellowed patch round one side
    for (let i = 0; i < 40; i++)
      wdab(colAt(120) + (R() - 0.5) * 260, rowAt(0.16) + (R() - 0.5) * 260, 60 + R() * 60, "190,154,78", 0.07);

    // one dried tide line: uneven in strength and broken in places
    const tide = ring(R, [[1, 7], [2, 5], [5, 2.5], [11, 1.2]]);
    const tideRow = (x) => rowAt(0.083) + tide(x);
    const swell = ring(R, [[2, 0.3], [3, 0.25], [7, 0.2], [13, 0.12]]);
    const breaks = [[-152, 15], [-68, 8], [14, 7], [58, 5], [131, 18]];   // [deg, half width]
    const strength = (x) => {
      let s = Math.min(1, Math.max(0.12, 0.6 + swell(x)));
      for (const [deg, half] of breaks) {
        let off = Math.abs(x - colAt(deg));
        off = Math.min(off, TEX - off) / ((half / 360) * TEX);
        if (off < 1.6) s *= Math.min(1, Math.max(0, (off - 0.5) / 1.1));
      }
      return s;
    };

    // soft stain fading below the line, then sediment thickening to the foot
    const floor = TANK_PX * (1 - arc[2] / ARC);
    for (let x = 0; x < TEX; x += 2) {
      const top = tideRow(x) - 2, s = strength(x);
      const gr = g.createLinearGradient(0, top, 0, floor);
      gr.addColorStop(0, "rgba(139,104,60,0)");
      gr.addColorStop(0.07, `rgba(136,100,58,${0.08 + 0.38 * s})`);
      gr.addColorStop(0.42, `rgba(139,108,62,${0.07 + 0.11 * s})`);
      gr.addColorStop(0.7, "rgba(122,93,52,0.38)");
      gr.addColorStop(1, "rgba(91,69,40,0.74)");
      g.fillStyle = gr;
      g.fillRect(x, top, 2, floor - top);
    }
    for (let i = 0; i < 3200; i++) {
      const x = R() * TEX;
      const s = strength(x);
      if (s < 0.04) continue;
      wdab(x, tideRow(x) + Math.pow(R(), 2) * 9 * s + (R() - 0.5) * 3, 1.5 + R() * 4 * s, "104,72,38", 0.03 + 0.24 * s * s);
    }
    // settled silt: a soft ragged bank
    const silt = ring(R, [[1, 9], [3, 6], [7, 3], [17, 1.5]]);
    clip(0, 0, TEX, floor, () => {
      for (let i = 0; i < 2200; i++) {
        const x = R() * TEX;
        const top = rowAt(0.047) + silt(x);
        const y = top + Math.pow(R(), 0.8) * Math.max(4, floor - top);
        wdab(x, y, 4 + R() * 9, R() < 0.75 ? "96,72,40" : "70,52,31", 0.12);
      }
    });

    // foot ring: the same smooth plastic, soft brown dirt in the corner and along the ground
    const inCorner = ring(R, [[1, 0.2], [2, 0.18], [5, 0.12], [9, 0.07]]);
    const onGround = ring(R, [[1, 0.18], [3, 0.2], [4, 0.12], [11, 0.07]]);
    for (let x = 0; x < TEX; x += 2) {
      const a = Math.min(1, Math.max(0.35, 0.8 + inCorner(x)));
      const b = Math.min(1, Math.max(0.35, 0.8 + onGround(x)));
      // the tank's bulge hides the inner ledge, so the dirt runs right across it
      let gr = g.createLinearGradient(0, floor - 3, 0, floor + 36 + 14 * a);
      gr.addColorStop(0, `rgba(80,58,32,${0.94 * a})`);
      gr.addColorStop(0.6, `rgba(98,72,40,${0.84 * a})`);
      gr.addColorStop(1, "rgba(122,96,58,0)");
      g.fillStyle = gr;
      g.fillRect(x, floor - 3, 2, 39 + 14 * a);
      const top = TANK_PX - 24 - 16 * b;
      gr = g.createLinearGradient(0, top, 0, TANK_PX);
      gr.addColorStop(0, "rgba(122,96,58,0)");
      gr.addColorStop(0.5, `rgba(106,80,46,${0.66 * b})`);
      gr.addColorStop(1, `rgba(72,54,32,${0.95 * b})`);
      g.fillStyle = gr;
      g.fillRect(x, top, 2, TANK_PX - top);
    }

    // shoulder: a thin soft haze of dust, thicker against the collar (which hides the first rows)
    const shLow = rowAt(0.222);
    const drift = ring(R, [[1, 0.16], [2, 0.14], [5, 0.09], [8, 0.05]]);
    for (let x = 0; x < TEX; x += 2) {
      const w = Math.min(1, Math.max(0.45, 0.8 + drift(x)));
      const low = shLow * (0.8 + 0.25 * w);
      const gr = g.createLinearGradient(0, 0, 0, low);
      gr.addColorStop(0, `rgba(88,68,42,${0.95 * w})`);
      gr.addColorStop(0.25, `rgba(94,74,46,${0.94 * w})`);
      gr.addColorStop(0.5, `rgba(108,88,58,${0.72 * w})`);
      gr.addColorStop(0.75, `rgba(122,102,68,${0.4 * w})`);
      gr.addColorStop(1, "rgba(134,114,78,0)");
      g.fillStyle = gr;
      g.fillRect(x, 0, 2, low);
    }
    // a few runs off the shoulder
    for (const [deg, len] of [[-128, 70], [-112, 40], [68, 85], [150, 55], [57, 36]]) {
      let x = colAt(deg);
      for (let i = 0; i < len; i++) {
        x += (R() - 0.5) * 1.6;
        const f = 1 - i / len;
        dab(x, shLow - 16 + i * 1.3, 2 + 4 * f, "112,88,52", 0.17 * f + 0.03);
      }
    }

    /* moulded details: light above, shade below */
    const groove = (x, y, w) => {
      g.fillStyle = "rgba(92,76,46,0.7)";
      g.fillRect(x, y, w, 2.5);
      g.fillStyle = "rgba(245,239,214,0.75)";
      g.fillRect(x, y + 2.5, w, 2);
    };
    g.globalAlpha = 0.45;
    groove(0, rowAt(0.248), TEX);
    g.globalAlpha = 1;
    // litre marks on the left flank
    g.font = "bold 23px sans-serif";
    g.textAlign = "left";
    g.textBaseline = "middle";
    const sx = colAt(-92);
    for (let l = 1; l <= 5; l++) {
      const y = rowAt(0.062 + l * 0.031);
      groove(sx, y, 30);
      if (l < 5) groove(sx, rowAt(0.062 + (l + 0.5) * 0.031), 16);
      g.fillStyle = "rgba(245,239,214,0.8)";
      g.fillText(l === 5 ? "5 L" : String(l), sx + 38, y + 2);
      g.fillStyle = "rgba(92,76,46,0.95)";
      g.fillText(l === 5 ? "5 L" : String(l), sx + 37, y);
    }

    /* warning label, bleached nearly blank; drawn in millimetres */
    const pxmmX = TEX / (2 * Math.PI * 97), pxmmY = TANK_PX / (ARC * 1000);
    const LW = 124, LH = 112;
    g.save();
    g.translate(colAt(-4), rowAt(0.163));
    g.scale(pxmmX, pxmmY);
    g.rotate(-0.012);
    g.translate(-LW / 2, -LH / 2);
    const shape = () => {
      g.beginPath();
      g.moveTo(3, 0);
      g.lineTo(LW - 3, 0);
      g.quadraticCurveTo(LW, 0, LW, 3);
      g.lineTo(LW, LH - 17);
      g.lineTo(LW - 5, LH - 11);          // torn corner
      g.lineTo(LW - 7, LH - 6);
      g.lineTo(LW - 13, LH - 5);
      g.lineTo(LW - 17, LH);
      g.lineTo(3, LH);
      g.quadraticCurveTo(0, LH, 0, LH - 3);
      g.lineTo(0, 3);
      g.quadraticCurveTo(0, 0, 3, 0);
    };
    shape();
    g.fillStyle = "#e2dcc3";
    g.fill();
    g.lineWidth = 1.1;
    g.strokeStyle = "rgba(128,110,72,0.6)";
    g.stroke();
    g.save();
    shape();
    g.clip();
    // small print, mostly gone
    g.textAlign = "left";
    g.font = "bold 8.5px sans-serif";
    g.fillStyle = "rgba(96,84,60,0.38)";
    g.fillText("GARDEN PESTICIDE", 51, 44);
    g.font = "6px sans-serif";
    ["Harmful if swallowed.", "Do not breathe mist.", "Rinse tank after use.", "Keep from children."].forEach((s, i) => {
      g.fillStyle = `rgba(96,84,60,${[0.34, 0.27, 0.16, 0.22][i]})`;
      g.fillText(s, 51, 53 + i * 7.5);
    });
    g.fillStyle = "rgba(112,120,92,0.30)";
    g.fillRect(8, 84, LW - 16, 1.4);
    g.textAlign = "center";
    g.font = "bold 11px sans-serif";
    g.fillText("MOSSGATE  No. 5", LW / 2, 96);
    // bleach: the sun has taken most of the print, the lower half worst
    g.fillStyle = "rgba(227,221,199,0.40)";
    g.fillRect(0, 0, LW, LH);
    for (let i = 0; i < 46; i++) dab(LW * (0.15 + R() * 0.95), LH * (0.15 + R() * 0.85), 8 + R() * 18, "230,224,202", 0.28 + R() * 0.3);
    // what still reads: the faded heading and the hazard mark
    g.textAlign = "center";
    g.fillStyle = "rgba(166,92,58,0.40)";
    g.fillRect(0, 7, LW, 24);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "rgba(240,234,212,0.95)";
    g.font = "bold 17px sans-serif";
    g.fillText("WARNING", LW / 2, 19.5);
    // hazard triangle with its mark
    g.strokeStyle = "rgba(92,80,58,0.48)";
    g.lineWidth = 3.8;
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(27, 41);
    g.lineTo(45, 72);
    g.lineTo(9, 72);
    g.closePath();
    g.stroke();
    g.fillStyle = "rgba(92,80,58,0.48)";
    g.fillRect(25.4, 51, 3.2, 11);
    g.fillRect(25.4, 65, 3.2, 3.2);
    // thin patchy fading over the survivors
    for (let i = 0; i < 12; i++) dab(R() * LW, 6 + R() * 66, 6 + R() * 12, "230,224,202", 0.22);
    // old water stain at the lower edge
    for (let i = 0; i < 90; i++) dab(R() * R() * LW * 0.7, LH - R() * R() * 24, 2 + R() * 6, "148,116,70", 0.10);
    g.restore();
    g.restore();
  });

  /* ---- black plastic ---- */
  clip(0, 644, 768, 248, () => {
    g.fillStyle = "#33322f";
    g.fillRect(0, 644, 768, 248);
    for (let i = 0; i < 240; i++)
      dab(R() * 768, 644 + R() * 248, 18 + R() * 46, R() < 0.5 ? "72,70,64" : "18,18,17", 0.16);
    for (let i = 0; i < 45; i++)                      // chalky dust in a few drifts
      dab(R() * 768, 644 + R() * 248, 12 + R() * 26, "128,112,86", 0.11);
  });

  /* ---- collar: knurled screw ring ---- */
  clip(0, 892, 768, 100, () => {
    g.fillStyle = "#31302d";
    g.fillRect(0, 892, 768, 100);
    for (let i = 0; i < 36; i++) {
      const x = (i + 0.5) * (768 / 36);
      g.fillStyle = "rgba(8,8,7,0.62)";
      g.fillRect(x - 5, 910, 5, 66);
      g.fillStyle = "rgba(150,146,134,0.34)";
      g.fillRect(x, 910, 3, 66);
    }
    for (let i = 0; i < 70; i++) dab(R() * 768, 892 + R() * 100, 8 + R() * 22, "128,112,86", 0.14);
  });

  /* ---- underside ---- */
  clip(772, 652, 240, 240, () => {
    g.fillStyle = "#b7aa83";
    g.fillRect(772, 652, 240, 240);
    for (let i = 0; i < 420; i++) {
      const a = R() * 6.283, r = 50 + Math.sqrt(R()) * 66;
      dab(892 + Math.cos(a) * r, 772 + Math.sin(a) * r, 5 + R() * 17, "96,77,50", 0.14);
    }
    for (const [r, col] of [[84, "rgba(78,62,38,0.55)"], [80.5, "rgba(230,220,188,0.5)"]]) {
      g.strokeStyle = col;
      g.lineWidth = 4;
      g.beginPath();
      g.arc(892, 772, r, 0, 6.283);
      g.stroke();
    }
  });

  /* ---- brass, and the dark inside the hose ---- */
  clip(776, 896, 120, 100, () => {
    g.fillStyle = "#9a8148";
    g.fillRect(776, 896, 120, 100);
    for (let i = 0; i < 90; i++)
      dab(776 + R() * 120, 896 + R() * 100, 6 + R() * 16, R() < 0.55 ? "87,72,44" : "181,158,98", 0.2);
    for (let i = 0; i < 25; i++) dab(776 + R() * 120, 896 + R() * 100, 4 + R() * 8, "92,108,82", 0.16);
  });
  g.fillStyle = "#11100e";
  g.fillRect(904, 896, 100, 100);

  /* ---- fine grain over everything ---- */
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const G = rng(7);
  for (let y = 0; y < TEX; y += 2)
    for (let x = 0; x < TEX; x += 2) {
      const n = (G() - 0.5) * 11;
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const k = ((y + j) * TEX + x + i) * 4;
          d[k] += n;
          d[k + 1] += n;
          d[k + 2] += n;
        }
    }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* --------------------------------------------------------------- geometry */

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const uvPx = (x, y) => [x / TEX, 1 - y / TEX];
// cylindrical placement: angle from the front toward +X
const cyl = (deg, rho, y) => {
  const a = (deg * Math.PI) / 180;
  return V(rho * Math.sin(a), y, rho * Math.cos(a));
};

class Part {
  constructor() { this.p = []; this.n = []; this.u = []; }
  // flat triangle unless normals are given
  tri(a, b, c, ua, ub, uc, na, nb, nc) {
    if (!na) {
      na = nb = nc = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a)).normalize();
    }
    for (const [v, t, n] of [[a, ua, na], [b, ub, nb], [c, uc, nc]]) {
      this.p.push(v.x, v.y, v.z);
      this.u.push(t[0], t[1]);
      this.n.push(n.x, n.y, n.z);
    }
  }
  // surface of revolution; rows of [r, y], smooth across sides, creased where the profile folds
  lathe(profile, sides, uvf) {
    const dirs = [];
    for (let i = 1; i < profile.length; i++) {
      const dr = profile[i][0] - profile[i - 1][0], dy = profile[i][1] - profile[i - 1][1];
      const l = Math.hypot(dr, dy);
      dirs.push([dy / l, -dr / l]);              // outward normal in (radial, up)
    }
    const nAt = (band, ring) => {
      const me = dirs[band];
      const other = dirs[ring === band ? band - 1 : band + 1];
      if (!other || me[0] * other[0] + me[1] * other[1] < Math.cos(0.75)) return me;
      const x = me[0] + other[0], y = me[1] + other[1], l = Math.hypot(x, y);
      return [x / l, y / l];
    };
    const ang = (i) => -Math.PI + (i / sides) * Math.PI * 2;
    const pt = (j, i) => V(profile[j][0] * Math.sin(ang(i)), profile[j][1], profile[j][0] * Math.cos(ang(i)));
    const nv = (n, i) => V(n[0] * Math.sin(ang(i)), n[1], n[0] * Math.cos(ang(i)));
    for (let j = 0; j < profile.length - 1; j++) {
      const lo = nAt(j, j), hi = nAt(j, j + 1);
      for (let i = 0; i < sides; i++) {
        const a = pt(j, i), b = pt(j, i + 1), c = pt(j + 1, i + 1), d = pt(j + 1, i);
        const ua = uvf(i / sides, j), ub = uvf((i + 1) / sides, j);
        const uc = uvf((i + 1) / sides, j + 1), ud = uvf(i / sides, j + 1);
        this.tri(a, b, c, ua, ub, uc, nv(lo, i), nv(lo, i + 1), nv(hi, i + 1));
        this.tri(a, c, d, ua, uc, ud, nv(lo, i), nv(hi, i + 1), nv(hi, i));
      }
    }
  }
  // a tube along a path; returns its end rings so ends can be capped or torn
  tube(path, radii, sides, { closed = false, off = [0, 0], squash = 1, roll = 0 } = {}) {
    const n = path.length;
    const rad = (j) => (Array.isArray(radii) ? radii[j] : radii);
    const tan = path.map((_, j) => {
      const a = closed ? path[(j - 1 + n) % n] : path[Math.max(0, j - 1)];
      const b = closed ? path[(j + 1) % n] : path[Math.min(n - 1, j + 1)];
      return V(0, 0, 0).subVectors(b, a).normalize();
    });
    let ref = Math.abs(tan[0].z) < 0.9 ? V(0, 0, 1) : V(1, 0, 0);
    const rings = [], norms = [];
    for (let j = 0; j < n; j++) {
      const t = tan[j];
      ref = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
      const bi = V(0, 0, 0).crossVectors(t, ref);
      const r = [], m = [];
      for (let k = 0; k < sides; k++) {
        const a = roll + (k / sides) * Math.PI * 2;
        const dir = ref.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
        m.push(dir);
        const q = path[j].clone().addScaledVector(dir, rad(j));
        if (squash !== 1) q.z = path[j].z + (q.z - path[j].z) * squash;
        r.push(q);
      }
      rings.push(r);
      norms.push(m);
    }
    const len = [0];
    for (let j = 1; j <= n; j++) len.push(len[j - 1] + path[j % n].distanceTo(path[j - 1]));
    const segs = closed ? n : n - 1;
    const total = len[segs];
    const vs = Math.min(1.7, 0.74 / total) * 1000;            // px per metre along the swatch
    const uv = (j, k) => uvPx(8 + off[0] + len[j] * vs, 652 + off[1] + (k / sides) * Math.PI * 2 * rad(j % n) * 1700);
    for (let j = 0; j < segs; j++)
      for (let k = 0; k < sides; k++) {
        const j1 = (j + 1) % n, k1 = (k + 1) % sides;
        const a = rings[j][k], b = rings[j][k1], c = rings[j1][k1], d = rings[j1][k];
        this.tri(a, b, c, uv(j, k), uv(j, k + 1), uv(j + 1, k + 1), norms[j][k], norms[j][k1], norms[j1][k1]);
        this.tri(a, c, d, uv(j, k), uv(j + 1, k + 1), uv(j + 1, k), norms[j][k], norms[j1][k1], norms[j1][k]);
      }
    return { rings, tan, norms };
  }
  cap(ringPts, start, uvc = [300, 760], scale = 1700) {
    const pts = start ? [...ringPts].reverse() : ringPts;
    const o = pts[0];
    const ax = V(0, 0, 0).subVectors(pts[1], o).normalize();
    const nrm = V(0, 0, 0).subVectors(pts[1], o).cross(V(0, 0, 0).subVectors(pts[2], o)).normalize();
    const ay = V(0, 0, 0).crossVectors(nrm, ax);
    const uv = (q) => {
      const d = V(0, 0, 0).subVectors(q, o);
      return uvPx(uvc[0] + d.dot(ax) * scale, uvc[1] - d.dot(ay) * scale);
    };
    for (let i = 1; i < pts.length - 1; i++) this.tri(o, pts[i], pts[i + 1], uv(o), uv(pts[i]), uv(pts[i + 1]));
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/* ------------------------------------------------------------------ model */

export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0 });
  const rubber = new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0, side: THREE.DoubleSide });
  const brass = new THREE.MeshStandardMaterial({ map, roughness: 0.48, metalness: 0.45 });
  const group = new THREE.Group();
  group.name = "pesticide sprayer";

  /* tank and its underside */
  const tank = new Part();
  tank.lathe(TANK, SIDES, (u, j) => uvPx(u * TEX, TANK_PX * (1 - arc[j] / ARC)));
  const base = [];
  for (let i = 0; i < SIDES; i++) {
    const a = -Math.PI + (i / SIDES) * Math.PI * 2;
    base.push(V(TANK[0][0] * Math.sin(a), 0, TANK[0][0] * Math.cos(a)));
  }
  {
    const uv = (q) => uvPx(892 + q.x * 1100, 772 - q.z * 1100);
    for (let i = 1; i < SIDES - 1; i++)
      tank.tri(base[0], base[i + 1], base[i], uv(base[0]), uv(base[i + 1]), uv(base[i]));
  }
  group.add(tank.mesh("tank", plastic));

  /* screw collar */
  const collar = new Part();
  const COL = [[0.047, 0.293], [0.056, 0.295], [0.056, 0.329], [0.048, 0.337]];
  const rows = [[960, 0], [976, 0], [910, 0], [896, 0]];
  collar.lathe(COL, SIDES, (u, j) => uvPx(u * 768, rows[j][0]));
  const lidTop = [];
  for (let i = 0; i < SIDES; i++) {
    const a = -Math.PI + (i / SIDES) * Math.PI * 2;
    lidTop.push(V(0.048 * Math.sin(a), 0.337, 0.048 * Math.cos(a)));
  }
  {
    const uv = (q) => uvPx(520 + q.x * 1700, 760 + q.z * 1700);
    for (let i = 1; i < SIDES - 1; i++)
      collar.tri(lidTop[0], lidTop[i], lidTop[i + 1], uv(lidTop[0]), uv(lidTop[i]), uv(lidTop[i + 1]));
  }
  group.add(collar.mesh("lid", plastic));

  /* pump: boss, rod and D handle, stopped part way up */
  const pump = new Part();
  const boss = pump.tube([V(0, 0.337, 0), V(0, 0.355, 0)], [0.021, 0.018], 6, { off: [60, 30] });
  pump.cap(boss.rings[1], false, [620, 700]);
  pump.tube([V(0, 0.355, 0), V(0, 0.428, 0)], 0.0075, 4, { off: [200, 120] });
  const D = [
    [-0.030, 0.428], [0.030, 0.428], [0.052, 0.440], [0.050, 0.459],
    [0.031, 0.472], [-0.031, 0.472], [-0.050, 0.459], [-0.052, 0.440],
  ];
  const yaw = -0.3;
  pump.tube(D.map(([x, y]) => V(x * Math.cos(yaw), y, -x * Math.sin(yaw))),
    [0.0078, 0.0078, 0.0082, 0.0088, 0.0098, 0.0098, 0.0088, 0.0082], 4,
    { closed: true, off: [20, 60], roll: Math.PI / 4 });
  group.add(pump.mesh("pump handle", plastic));

  /* outlet on the shoulder, with the torn-off stub still on it */
  const AT = 42;
  const outN = cyl(AT, 0.87, 0.49).normalize();
  const root = cyl(AT, 0.0752, 0.262);
  const fit = new Part();
  const nip = fit.tube(
    [root, root.clone().addScaledVector(outN, 0.022)],
    [0.0145, 0.0115], 6, { off: [300, 150] });
  fit.cap(nip.rings[1], false, [640, 820]);
  group.add(fit.mesh("outlet", plastic));

  const hose = new Part();
  {
    // what is left of the hose on the outlet: a short sleeve and a torn flap hanging down
    const stub = hose.tube(
      [root.clone().addScaledVector(outN, 0.020), root.clone().addScaledVector(outN, 0.041)],
      [0.0090, 0.0086], 5, { off: [420, 180], roll: 0.6 });
    const r = stub.rings[1];
    let low = 0;
    for (let k = 1; k < 5; k++) if (r[k].y + r[(k + 1) % 5].y < r[low].y + r[(low + 1) % 5].y) low = k;
    for (let k = 0; k < 5; k++) {
      const a = r[k], b = r[(k + 1) % 5];
      const tip = a.clone().add(b).multiplyScalar(0.5);
      if (k === low) tip.addScaledVector(outN, 0.006).add(V(0, -0.034, 0));
      else if (k === (low + 2) % 5) tip.addScaledVector(outN, 0.008);
      else continue;
      hose.tri(a, b, tip, uvPx(500, 700), uvPx(520, 700), uvPx(510, 735));
    }
    hose.cap(r, false, [950, 940], 500);
  }

  /* hose: from the grip, down round a loop and back up to lean on the tank */
  const GA = 92, GR = 0.119;
  const path = [
    cyl(GA, GR, 0.108), cyl(GA - 1, 0.130, 0.055), cyl(82, 0.141, 0.018),
    cyl(68, 0.147, 0.0085), cyl(52, 0.138, 0.022), cyl(39, 0.117, 0.078),
    cyl(33, 0.1045, 0.163), cyl(31, 0.1045, 0.190),
  ];
  const main = hose.tube(path, 0.0078, 5, { off: [0, 10] });
  {
    // split end: two tongues peeled apart, two short teeth
    const end = main.rings[path.length - 1];
    const t = main.tan[path.length - 1];
    const centre = path[path.length - 1];
    const reach = [0.028, 0.004, 0.019, 0.003, 0.010];
    const out = cyl(31, 1, 0);
    for (let k = 0; k < 5; k++) {
      const a = end[k], b = end[(k + 1) % 5];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const spread = mid.clone().sub(centre);
      const tip = mid.addScaledVector(t, reach[k]).addScaledVector(spread, k % 2 ? 0 : 0.9);
      // keep the tongues on or outside the tank wall
      const depth = tip.x * out.x + tip.z * out.z;
      if (depth < 0.097) tip.addScaledVector(out, 0.097 - depth);
      hose.tri(a, b, tip, uvPx(560 + k * 20, 700), uvPx(576 + k * 20, 700), uvPx(568 + k * 20, 748));
    }
    // dark mouth, a little way inside
    const inner = end.map((q) => q.clone().sub(centre).multiplyScalar(0.92).add(centre).addScaledVector(t, -0.002));
    hose.cap(inner, false, [950, 940], 500);
  }
  group.add(hose.mesh("hose", rubber));

  /* wand: trigger grip, thin lance, brass nozzle */
  const wand = new Part();
  const at = (dr, y, dz = 0) => cyl(GA, GR + dr, y).add(V(0, 0, dz));
  const grip = wand.tube(
    [at(0, 0.108), at(0, 0.122), at(0.001, 0.178), at(0, 0.198)],
    [0.0095, 0.0165, 0.0155, 0.0085], 6, { off: [100, 90], squash: 0.82 });
  wand.cap(grip.rings[0], true, [660, 740]);
  wand.cap(grip.rings[3], false, [680, 790]);
  const lance = [at(0, 0.198), at(-0.001, 0.412), at(0.008, 0.433), at(0.022, 0.443)];
  wand.tube(lance, 0.0056, 4, { off: [30, 200] });
  const trig = wand.tube(
    [at(0.010, 0.189), at(0.039, 0.174), at(0.031, 0.126)],
    [0.0058, 0.0058, 0.0042], 3, { off: [250, 40], roll: Math.PI });
  wand.cap(trig.rings[2], false, [700, 700]);
  group.add(wand.mesh("wand", plastic));

  const noz = new Part();
  const dir = V(0, 0, 0).subVectors(lance[3], lance[2]).normalize();
  const p0 = lance[3].clone();
  const p = (s) => p0.clone().addScaledVector(dir, s);
  const nz = noz.tube([p(-0.002), p(0.027)], [0.0096, 0.0068], 6);
  {
    // move the nozzle onto the brass swatch
    for (let i = 0; i < noz.u.length; i += 2) {
      const px = noz.u[i] * TEX, py = (1 - noz.u[i + 1]) * TEX;
      noz.u[i] = (780 + ((px - 8) % 110) * 0.9) / TEX;
      noz.u[i + 1] = 1 - (900 + (py - 652) * 0.9) / TEX;
    }
  }
  noz.cap(nz.rings[1], false, [830, 945], 1500);
  noz.cap(nz.rings[0], true, [860, 945], 1500);
  group.add(noz.mesh("nozzle", brass));

  /* clip holding the lance to the shoulder; its back face is against the tank */
  const clipP = new Part();
  {
    const x0 = 0.085, x1 = 0.128, y0 = 0.235, y1 = 0.250, z = 0.010;
    const cz = at(0, 0).z;
    const v = (x, y, s) => V(x, y, cz + s * z);
    const face = (a, b, c, d) => {
      const w = a.distanceTo(b) * 1700, h = b.distanceTo(c) * 1700;
      const u0 = uvPx(430, 800), u1 = uvPx(430 + w, 800), u2 = uvPx(430 + w, 800 - h), u3 = uvPx(430, 800 - h);
      clipP.tri(a, b, c, u0, u1, u2);
      clipP.tri(a, c, d, u0, u2, u3);
    };
    face(v(x1, y0, 1), v(x1, y0, -1), v(x1, y1, -1), v(x1, y1, 1));
    face(v(x0, y0, 1), v(x1, y0, 1), v(x1, y1, 1), v(x0, y1, 1));
    face(v(x1, y0, -1), v(x0, y0, -1), v(x0, y1, -1), v(x1, y1, -1));
    face(v(x0, y1, 1), v(x1, y1, 1), v(x1, y1, -1), v(x0, y1, -1));
    face(v(x0, y0, -1), v(x1, y0, -1), v(x1, y0, 1), v(x0, y0, 1));
  }
  group.add(clipP.mesh("clip", plastic));

  return group;
}
