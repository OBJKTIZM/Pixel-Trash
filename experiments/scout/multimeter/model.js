import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// A hand multimeter lying on its back. Built in millimetres, scaled to metres.
// Local axes: x = along the meter (screen end -x, sockets +x), y = up, z = across.
// The finished group is turned so the sockets end faces +z and the print reads upright.

const MM = 0.001;
const TEX = 512;
const S = TEX / 176.6; // px per mm of the top-down region

let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- shape data

const HL = 87.5, HW = 42.5, CR = 17, WAIST = 39.3;

// plan outline, counter-clockwise seen from above; `torn` = tear height or null
function outline(inset) {
  const pts = [];
  const corner = (cx, cz, from, n, tears) => {
    const r = CR - inset;
    for (let i = 0; i <= n; i++) {
      const t = ((from + (90 * i) / n) * Math.PI) / 180;
      pts.push({ x: cx + r * Math.cos(t), z: cz - r * Math.sin(t), tear: tears ? tears[i] : null });
    }
  };
  corner(HL - CR, -(HW - CR), 0, 4, [null, 21, 18, 26, null]);
  pts.push({ x: 0, z: -(WAIST - inset), tear: null });
  corner(-(HL - CR), -(HW - CR), 90, 3);
  corner(-(HL - CR), HW - CR, 180, 3);
  pts.push({ x: 0, z: WAIST - inset, tear: null });
  corner(HL - CR, HW - CR, 270, 3);
  return pts;
}

// profile rings, bottom to face
const PROFILE = [[5, 0], [0, 8], [0, 33], [3.5, 41.3], [8, 42], [10, 38.2]];

function rings() {
  return PROFILE.map(([inset, y], k) => {
    const base = outline(inset);
    return base.map((p, i) => {
      if (p.tear !== null && k >= 2 && k <= 4) {
        const [ti, ty] = [[0, p.tear], [3.6, p.tear + 0.6], [7, 36.4]][k - 2];
        const q = outline(ti)[i];
        return new THREE.Vector3(q.x, ty, q.z);
      }
      return new THREE.Vector3(p.x, y, p.z);
    });
  });
}

// ---------------------------------------------------------------- texture

const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const topUV = (p) => uvPx((p.x + 88.3) * S, (p.z + 44) * S);

const PATCH = {
  bottom: [0, 456, 150, 56],
  inner: [154, 456, 60, 56],
  broken: [218, 456, 32, 56],
  dial: [254, 456, 60, 56],
  knob: [318, 456, 60, 56],
  cord: [382, 456, 34, 56],
  grip: [420, 456, 30, 56],
  steel: [454, 456, 58, 56],
};
const patchUV = (name, u, v) => {
  const [x, y, w, h] = PATCH[name];
  return uvPx(x + 2 + u * (w - 4), y + 2 + v * (h - 4));
};

const COL = {
  holster: "#525a4c",
  face: "#47474a",
  inner: "#4a4944",
  broken: "#636a5a",
  dial: "#38383a",
  red: "#6f3a33",
  black: "#393836",
  steel: "#6d6b67",
  print: "#c2b99f",
};

function dab(g, x, y, r, rgb, a) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(${rgb},${a})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

const GRIME = "50,41,28";
const DUST = "176,170,154";

function paintTop(g) {
  g.save();
  g.beginPath();
  g.rect(0, 0, TEX, 256);
  g.clip();
  g.fillStyle = COL.holster;
  g.fillRect(0, 0, TEX, 256);

  const path = (inset) => {
    g.beginPath();
    outline(inset).forEach((p, i) => {
      const x = (p.x + 88.3) * S, y = (p.z + 44) * S;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.closePath();
  };
  // face plate
  path(9.6);
  g.fillStyle = COL.face;
  g.fill();

  // grime packed into the holster's inner edge
  const inner = outline(8.7);
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i], b = inner[(i + 1) % inner.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 0; d < len; d += 0.9) {
      const t = d / len;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const heavy = 0.55 + 0.45 * Math.sin(x * 0.07 + z * 0.11 + 1.3);
      dab(g, (x + 88.3) * S + (rnd() - 0.5) * 4, (z + 44) * S + (rnd() - 0.5) * 4,
        3 + rnd() * 6.5 * heavy, GRIME, 0.11 + 0.22 * heavy * rnd());
    }
  }
  // soft light on the lip crest
  g.lineJoin = "round";
  path(4.2);
  g.strokeStyle = "rgba(178,180,160,0.2)";
  g.lineWidth = 3.5;
  g.stroke();

  // portrait drawing frame: u to the right, v down toward the sockets (mm)
  g.setTransform(0, -S, S, 0, 88.3 * S, 44 * S);
  g.textAlign = "center";
  g.textBaseline = "middle";

  const rr = (x, y, w, h, r) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
  };
  const text = (s, u, v, size, color = COL.print) => {
    g.font = `bold ${size}px Arial, Helvetica, sans-serif`;
    g.fillStyle = color;
    g.fillText(s, u, v);
  };

  text("DT-40", -12, -72, 6);
  text("AUTO", 14, -72, 4.2, "#9d9682");

  // screen: bezel recess, then the glass
  rr(-27, -67, 54, 33, 3.5);
  g.fillStyle = "#2b2b2c";
  g.fill();
  g.strokeStyle = "rgba(190,185,170,0.4)";
  g.lineWidth = 0.7;
  g.beginPath();
  g.moveTo(-25, -33.6); g.lineTo(25, -33.6);
  g.moveTo(27.3, -63); g.lineTo(27.3, -37);
  g.stroke();
  rr(-23.5, -63.5, 47, 26, 1.5);
  const lcd = g.createLinearGradient(0, -63.5, 0, -37.5);
  lcd.addColorStop(0, "#747c6b");
  lcd.addColorStop(0.25, "#8b9381");
  lcd.addColorStop(1, "#959c89");
  g.fillStyle = lcd;
  g.fill();
  // faint dead segments
  g.strokeStyle = "rgba(52,60,48,0.17)";
  g.lineWidth = 1.7;
  g.lineCap = "round";
  for (let d = 0; d < 4; d++) {
    const x = -17 + d * 10.2, y = -58;
    const seg = (a, b, c, e) => { g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + e); g.stroke(); };
    seg(1, 0, 6, 0); seg(1, 8, 6, 8); seg(1, 16, 6, 16);
    seg(0, 1, 0, 7); seg(7, 1, 7, 7); seg(0, 9, 0, 15); seg(7, 9, 7, 15);
  }

  // dark bleed and cracks from the knocked corner
  g.save();
  rr(-23.5, -63.5, 47, 26, 1.5);
  g.clip();
  dab(g, -23, -63, 17, "24,24,28", 1);
  dab(g, -23, -63, 13, "20,20,24", 1);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * Math.PI * 0.5;
    const r = 7 + rnd() * 6 + 3 * Math.sin(a * 7);
    dab(g, -23.5 + Math.cos(a) * r, -63.5 + Math.sin(a) * r * 0.85, 1.2 + rnd() * 3, "26,26,32", 0.45);
  }
  g.restore();
  const crack = (pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const k = 1 - i / (pts.length - 1);
      g.strokeStyle = `rgba(206,210,194,${0.2 + 0.55 * k})`;
      g.lineWidth = w * (0.25 + 0.75 * k);
      g.beginPath();
      g.moveTo(...pts[i]);
      g.lineTo(...pts[i + 1]);
      g.stroke();
    }
  };
  crack([[-23.5, -63], [-15, -59], [-9, -57.5], [-1, -52], [5, -50.5], [12, -46]], 0.9);
  crack([[-23, -63], [-19, -54], [-15.5, -49], [-15, -43], [-11.5, -39]], 0.75);
  crack([[-15, -59], [-8, -61], [-3, -60.5], [3, -62]], 0.55);

  // dial well
  const DV = 3;
  g.beginPath();
  g.arc(0, DV, 21, 0, Math.PI * 2);
  g.fillStyle = "#2e2e30";
  g.fill();
  dab(g, 0, DV, 27, "20,18,16", 0.25);

  // marks round the dial; the right-hand side is rubbed away
  const marks = [["OFF", -96], ["AC", -62], ["DC", -30], ["LOW", 2], ["OHM", 36], ["BUZZ", 68], ["AMP", 98], ["BATT", 132], ["9V", 162], ["TEST", -135]];
  for (const [label, deg] of marks) {
    const a = (deg * Math.PI) / 180;
    const u = Math.sin(a) * 24.8, v = DV - Math.cos(a) * 25.5;
    text(label, u, v, label.length > 3 ? 4.1 : 4.7, label === "OFF" ? "#b8786a" : COL.print);
    g.strokeStyle = COL.print;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(Math.sin(a) * 21, DV - Math.cos(a) * 21);
    g.lineTo(Math.sin(a) * 22.2, DV - Math.cos(a) * 22.2);
    g.stroke();
  }
  // worn patch: print gone, ground a little paler, soft edges
  for (let i = 0; i < 260; i++) {
    const a = ((38 + rnd() * 92) * Math.PI) / 180;
    const r = 21 + rnd() * 8;
    const mid = 1 - Math.abs((a * 180) / Math.PI - 84) / 56;
    dab(g, Math.sin(a) * r, DV - Math.cos(a) * r, 1.5 + rnd() * 2.8, "77,76,76", 0.2 + 0.55 * mid);
  }

  // sockets
  const socket = (u, ring, label) => {
    const v = 61;
    g.beginPath(); g.arc(u, v, 7.6, 0, Math.PI * 2); g.fillStyle = "#2d2d2f"; g.fill();
    g.beginPath(); g.arc(u, v, 6.3, 0, Math.PI * 2); g.fillStyle = ring; g.fill();
    g.lineWidth = 1;
    g.strokeStyle = "rgba(215,205,180,0.35)";
    g.beginPath(); g.arc(u, v, 6, 0.1, Math.PI - 0.1); g.stroke();
    g.strokeStyle = "rgba(10,10,10,0.55)";
    g.beginPath(); g.arc(u, v, 6, Math.PI + 0.1, 2 * Math.PI - 0.1); g.stroke();
    g.beginPath(); g.arc(u, v, 3.3, 0, Math.PI * 2); g.fillStyle = "#151415"; g.fill();
    g.strokeStyle = "rgba(160,152,135,0.45)";
    g.lineWidth = 0.7;
    g.beginPath(); g.arc(u, v, 3.2, 0.2, Math.PI - 0.2); g.stroke();
    text(label, u, 48.5, 4.6);
  };
  g.strokeStyle = "rgba(190,183,165,0.65)";
  g.lineWidth = 0.7;
  rr(-27.5, 44, 55, 27, 2);
  g.stroke();
  socket(-18.5, "#4b4a49", "10A");
  socket(0, "#242425", "COM");
  socket(18.5, "#6f3a33", "V");
  text("600V", 0, 74.3, 3.6, "#9d9682");

  // thin dust, thicker against the lip's foot
  for (let i = 0; i < 46; i++) dab(g, (rnd() - 0.5) * 56, 72 + rnd() * 6, 3 + rnd() * 5, DUST, 0.07);
  g.restore();
}

function paintSides(g, P, split) {
  const rows = [258, 357], H = 96;
  for (const y of rows) {
    g.fillStyle = COL.holster;
    g.fillRect(0, y - 1, TEX, H + 2);
  }
  // v = 0 is the ground, going up the profile
  const py = (row, s) => rows[row] + H - (s / P.total) * H;
  for (let row = 0; row < 2; row++) {
    g.save();
    g.beginPath();
    g.rect(0, rows[row] - 1, TEX, H + 2);
    g.clip();
    // the upper edge is rubbed a little paler
    const up = g.createLinearGradient(0, py(row, P.total), 0, py(row, P.s[2] - 9));
    up.addColorStop(0, "rgba(156,160,136,0.34)");
    up.addColorStop(1, "rgba(156,160,136,0)");
    g.fillStyle = up;
    g.fillRect(0, rows[row] - 1, TEX, py(row, P.s[2] - 9) - rows[row] + 1);
    // moulded parting groove with its shadow and light edge
    const gy = py(row, P.s[1] + 15.5);
    g.fillStyle = "rgba(30,32,22,0.6)";
    g.fillRect(0, gy - 1.6, TEX, 3);
    g.fillStyle = "rgba(160,166,142,0.26)";
    g.fillRect(0, gy + 1.4, TEX, 1.8);
    // grip ribs at the waist of each long side
    const cx = row === 0 ? P.waist[0] : P.waist[1];
    for (let i = -3; i <= 3; i++) {
      const x = cx + i * 13;
      const top = py(row, P.s[1] + 24), bot = py(row, P.s[1] + 2);
      g.fillStyle = "rgba(30,32,22,0.55)";
      g.beginPath(); g.roundRect(x - 2.5, top, 5, bot - top, 2.5); g.fill();
      g.fillStyle = "rgba(160,166,142,0.28)";
      g.beginPath(); g.roundRect(x + 2, top + 2, 2.2, bot - top - 4, 1.1); g.fill();
      for (let k = 0; k < 6; k++) dab(g, x + (rnd() - 0.5) * 4, bot - rnd() * rnd() * 30, 2 + rnd() * 4, GRIME, 0.28);
    }
    // grime: a ragged band from the ground, and a line in the groove
    for (let x = 0; x < TEX; x += 1.6) {
      const h = 0.55 + 0.3 * Math.sin(x * 0.031 + row * 2) + 0.25 * Math.sin(x * 0.083 + 1);
      dab(g, x, py(row, rnd() * 6 * h), 4 + rnd() * 9 * h, GRIME, 0.22);
      if (rnd() < 0.75) dab(g, x, gy + (rnd() - 0.4) * 5, 2 + rnd() * 6 * h, GRIME, 0.32);
      if (rnd() < 0.3) dab(g, x, py(row, P.total - rnd() * 2), 2 + rnd() * 4, GRIME, 0.16);
    }
    g.restore();
  }
}

function paintPatches(g) {
  const fill = (name, color) => {
    const [x, y, w, h] = PATCH[name];
    g.fillStyle = color;
    g.fillRect(x, y - 2, w, h + 2);
  };
  fill("bottom", "#4a5145");
  fill("inner", COL.inner);
  fill("broken", COL.broken);
  fill("dial", COL.dial);
  fill("knob", "#3f3f41");
  fill("cord", COL.red);
  fill("grip", COL.black);
  fill("steel", COL.steel);

  // dirt at the foot of the exposed case
  {
    const [x, y, w, h] = PATCH.inner;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < 40; i++) dab(g, x + rnd() * w, y + h - rnd() * 14, 3 + rnd() * 7, GRIME, 0.22);
    g.restore();
  }
  // dial face: grease toward the rim
  {
    const [x, y, w, h] = PATCH.dial;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = "rgba(175,168,150,0.25)";
    g.lineWidth = 3;
    g.beginPath(); g.ellipse(x + w / 2, y + h / 2, w / 2 - 6, h / 2 - 6, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  // knob bar: pale pointer line at the tip end (u = 1)
  {
    const [x, y, w, h] = PATCH.knob;
    g.fillStyle = "#cbbfa2";
    g.fillRect(x + w * 0.56, y + h * 0.42, w * 0.42, h * 0.17);
    g.fillStyle = "rgba(200,192,170,0.16)";
    g.fillRect(x, y + 1, w, 5);
    g.fillRect(x, y + h - 7, w, 5);
  }
  // probe grip: moulded rings, grimed where held (v = distance from the cord end)
  {
    const [x, y, w, h] = PATCH.grip;
    for (const s of [22, 29, 36, 43]) {
      const py = y + 2 + (s / 67) * (h - 4);
      g.fillStyle = "rgba(12,12,11,0.6)";
      g.fillRect(x, py - 1.2, w, 2.2);
      g.fillStyle = "rgba(180,176,164,0.22)";
      g.fillRect(x, py + 1, w, 1.4);
    }
  }
}

function grain(g) {
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(TEX / cell) + 2;
    const v = Array.from({ length: n * n }, () => rnd() * 2 - 1);
    return (x, y) => {
      const gx = x / cell, gy = y / cell;
      const i = gx | 0, j = gy | 0;
      let fx = gx - i, fy = gy - j;
      fx = fx * fx * (3 - 2 * fx);
      fy = fy * fy * (3 - 2 * fy);
      const a = v[j * n + i], b = v[j * n + i + 1], c = v[(j + 1) * n + i], e = v[(j + 1) * n + i + 1];
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
    };
  };
  const soft = lattice(34), mid = lattice(11), fine = lattice(1.7);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const k = 1 + soft(x, y) * 0.055 + mid(x, y) * 0.025 + fine(x, y) * 0.06;
      const o = (y * TEX + x) * 4;
      d[o] *= k;
      d[o + 1] *= k;
      d[o + 2] *= k;
    }
  }
  g.putImageData(img, 0, 0);
}

// ---------------------------------------------------------------- geometry

function bag() {
  const pos = [], uv = [], nor = [];
  return {
    pos, uv, nor,
    tri(p, t, n) {
      for (let i = 0; i < 3; i++) {
        pos.push(p[i].x * MM, p[i].y * MM, p[i].z * MM);
        uv.push(...t[i]);
        if (n) nor.push(n[i].x, n[i].y, n[i].z);
      }
    },
    quad(p, t, n) {
      this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], n && [n[0], n[1], n[2]]);
      this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], n && [n[0], n[2], n[3]]);
    },
    geometry(crease) {
      let g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      if (crease) g = toCreasedNormals(g, (crease * Math.PI) / 180);
      else g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      return g;
    },
  };
}

function cap(b, pts, uvOf, up) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p.x, -p.z)), []);
  for (const t of tris) {
    let [i, j, k] = t;
    const a = pts[i], c = pts[j], d = pts[k];
    const ny = (c.z - a.z) * (d.x - a.x) - (c.x - a.x) * (d.z - a.z);
    if (ny > 0 !== up) [j, k] = [k, j];
    b.tri([pts[i], pts[j], pts[k]], [uvOf(pts[i]), uvOf(pts[j]), uvOf(pts[k])]);
  }
}

function holster(g2d) {
  const R = rings();
  const N = R[0].length;
  const tear = outline(0).map((p) => p.tear !== null);

  // side strip unwrap, in two rows
  const s = [0];
  for (let k = 0; k < 3; k++) {
    const [i0, y0] = PROFILE[k], [i1, y1] = PROFILE[k + 1];
    s.push(s[k] + Math.hypot(i1 - i0, y1 - y0));
  }
  const outer = outline(0);
  const cum = [0];
  for (let i = 0; i < N; i++) {
    const a = outer[i], c = outer[(i + 1) % N];
    cum.push(cum[i] + Math.hypot(c.x - a.x, c.z - a.z));
  }
  const split = 10; // first point of the third corner
  const half = Math.max(cum[split], cum[N] - cum[split]);
  const ppm = (TEX - 2) / half;
  const waist = [cum[5] * ppm, (cum[14] - cum[split]) * ppm];
  const P = { s, total: s[3], waist };
  const sideUV = (row, i, k, y) => {
    const u = (cum[i] - (row ? cum[split] : 0)) * ppm + 1;
    let v = s[k];
    if (tear[i % N] && k === 2) v = s[1] + Math.max(0, y - 8);
    return uvPx(u, [258, 357][row] + 96 - (v / s[3]) * 96);
  };

  const b = bag();
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const p = [R[k][i], R[k][j], R[k + 1][j], R[k + 1][i]];
      const torn = tear[i] || tear[j];
      let t;
      if (k < 2 || (k === 2 && !(tear[i] && tear[j]))) {
        const row = i < split ? 0 : 1;
        const e = i + 1; // may be N, to close the loop
        if (k === 2 && torn) {
          t = [sideUV(row, i, 2, p[0].y), sideUV(row, e, 2, p[1].y), sideUV(row, e, 3), sideUV(row, i, 3)];
          if (tear[j]) t[2] = sideUV(row, e, 2, p[2].y + 5);
          if (tear[i]) t[3] = sideUV(row, i, 2, p[3].y + 5);
        } else {
          t = [sideUV(row, i, k, p[0].y), sideUV(row, e, k, p[1].y), sideUV(row, e, k + 1, p[2].y), sideUV(row, i, k + 1, p[3].y)];
        }
      } else if (torn && k <= 4) {
        const name = k === 2 || (k === 3 && !(tear[i] && tear[j])) ? "broken" : "inner";
        const u0 = (i % 4) / 4, u1 = u0 + 0.25;
        const v = k === 2 ? [0.3, 0.2] : k === 3 ? [0.95, 0.35] : [0.35, 0.05];
        t = [patchUV(name, u0, v[0]), patchUV(name, u1, v[0]), patchUV(name, u1, v[1]), patchUV(name, u0, v[1])];
      } else {
        t = p.map(topUV);
      }
      b.quad(p, t);
    }
  }
  cap(b, R[5], topUV, true);
  cap(b, R[0], (p) => patchUV("bottom", (p.x + HL) / (2 * HL), (p.z + HW) / (2 * HW)), false);

  paintSides(g2d, P, split);
  return b.geometry(48);
}

// dial: a low disc with a raised pointer bar. Built round its own centre.
function dial() {
  const b = bag();
  const n = 12, y0 = 38.2, y1 = 45;
  const ring = (r, y) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r, y, -Math.sin(a) * r);
  });
  const lo = ring(19.4, y0), hi = ring(18.3, y1);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    b.quad([lo[i], lo[j], hi[j], hi[i]], [
      patchUV("dial", i / n, 1), patchUV("dial", (i + 1) / n, 1),
      patchUV("dial", (i + 1) / n, 0.86), patchUV("dial", i / n, 0.86),
    ]);
  }
  cap(b, hi, (p) => patchUV("dial", 0.5 + p.x / 44, 0.5 + p.z / 44), true);

  // pointer bar, pointing at a mark; angle measured clockwise from the screen end
  const a = (-96 * Math.PI) / 180;
  const dir = new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a));
  const side = new THREE.Vector3(-dir.z, 0, dir.x);
  const plan = [[21, 0], [12, 5.6], [-17, 5.2], [-17, -5.2], [12, -5.6]];
  const at = ([f, w], y, k) => new THREE.Vector3().addScaledVector(dir, f * k).addScaledVector(side, w * k).setY(y);
  let bot = plan.map((p) => at(p, y1 - 0.1, 1));
  let top = plan.map((p, i) => at(p, i === 0 ? 50 : 52, i === 0 ? 0.95 : 0.93));
  let uvs = plan.map(([f, w]) => [(f + 17.5) / 39, 0.5 + w / 12]);
  // make sure the loop runs counter-clockwise seen from above
  let area = 0;
  for (let i = 0; i < bot.length; i++) {
    const p = bot[i], q = bot[(i + 1) % bot.length];
    area += p.x * -q.z - q.x * -p.z;
  }
  if (area < 0) { bot.reverse(); top.reverse(); uvs.reverse(); }
  for (let i = 0; i < 5; i++) {
    const j = (i + 1) % 5;
    b.quad([bot[i], bot[j], top[j], top[i]], [
      patchUV("knob", 0.05, 0.99), patchUV("knob", 0.45, 0.99),
      patchUV("knob", 0.45, 0.86), patchUV("knob", 0.05, 0.86),
    ]);
  }
  cap(b, top, (p) => {
    const i = top.indexOf(p);
    return patchUV("knob", uvs[i][0], uvs[i][1]);
  }, true);
  return b.geometry(40);
}

// a tube through ring centres; hard = separate normals on each strip
function sweep(b, centres, radii, sides, uvOf, hard) {
  const up = new THREE.Vector3(0, 1, 0);
  const tan = centres.map((c, i) => {
    const prev = centres[Math.max(i - 1, 0)], next = centres[Math.min(i + 1, centres.length - 1)];
    const t = new THREE.Vector3();
    if (i > 0) t.add(c.clone().sub(prev).normalize());
    if (i < centres.length - 1) t.add(next.clone().sub(c).normalize());
    return t.normalize();
  });
  let N = up.clone();
  if (Math.abs(tan[0].y) > 0.9) N = new THREE.Vector3(-1, 0, 0);
  const rings = centres.map((c, i) => {
    const T = tan[i];
    // keep one corner upright, so the cord and probe sit truly on the ground
    if (Math.abs(T.y) < 0.98) N = up.clone();
    N = N.clone().addScaledVector(T, -N.dot(T)).normalize();
    const B = new THREE.Vector3().crossVectors(T, N);
    return Array.from({ length: sides + 1 }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      const d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      return { p: c.clone().addScaledVector(d, radii[i]), d };
    });
  });
  for (let j = 0; j < centres.length - 1; j++) {
    const axis = centres[j + 1].clone().sub(centres[j]);
    const len = axis.length();
    axis.normalize();
    const slope = Math.atan2(radii[j] - radii[j + 1], len);
    const norm = (v) => hard
      ? v.d.clone().multiplyScalar(Math.cos(slope)).addScaledVector(axis, Math.sin(slope)).normalize()
      : v.d;
    for (let k = 0; k < sides; k++) {
      const q = [rings[j][k], rings[j][k + 1], rings[j + 1][k + 1], rings[j + 1][k]];
      const t = [uvOf(j, k), uvOf(j, k + 1), uvOf(j + 1, k + 1), uvOf(j + 1, k)];
      if (radii[j + 1] === 0) {
        b.tri([q[0].p, q[1].p, q[2].p], [t[0], t[1], t[2]], [norm(q[0]), norm(q[1]), norm(q[2])]);
      } else {
        b.quad(q.map((v) => v.p), t, q.map(norm));
      }
    }
  }
  return rings;
}

function lead() {
  const b = bag();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // right-angle plug standing in the V socket
  const plug = [V(61, 38.2, -18.5), V(61.5, 54, -18.5), V(78, 54.5, -18.5)];
  const pr = [6.2, 6.4, 3.8];
  const pRings = sweep(b, plug, pr, 6, (j, k) => patchUV("cord", k / 6, [0.95, 0.5, 0.1][j]), false);
  const end = pRings[2].slice(0, 6).map((v) => v.p);
  const axis = plug[2].clone().sub(plug[1]).normalize();
  for (let k = 1; k < 5; k++) {
    b.tri([end[0], end[k], end[k + 1]],
      [patchUV("cord", 0.2, 0.2), patchUV("cord", 0.5, 0.2), patchUV("cord", 0.5, 0.5)],
      [axis, axis, axis]);
  }

  // probe: rests on its grip end and its finger guard
  const start = V(8, 0, -66);
  const flat = V(-1, 0, 0.08).normalize();
  const along = (s) => start.clone().addScaledVector(flat, s).setY(5.5 + ((s - 16) * 3.5) / 47);
  const R = 2.4;

  // one soft curve of cord, about 220 mm, from plug to probe
  const g = R / 2;
  const curve = new THREE.CatmullRomCurve3([
    V(77.5, 54.5, -18.5), V(92, 49, -19), V(107, 23, -22), V(117, 4, -30), V(119, g, -46),
    V(110, g, -62), V(92, g, -72), V(68, g, -74), V(42, g, -71), V(20, 2.6, -68), along(0),
  ], false, "centripetal");
  const n = 14;
  const fineP = curve.getSpacedPoints(200);
  const weight = [0];
  for (let i = 1; i < fineP.length; i++) {
    const a = fineP[i].clone().sub(fineP[i - 1]);
    const c = fineP[Math.min(i + 1, fineP.length - 1)].clone().sub(fineP[i]);
    const turn = c.lengthSq() ? a.angleTo(c) : 0;
    weight.push(weight[i - 1] + a.length() + turn * 250);
  }
  const pts = [];
  for (let k = 0, i = 0; k <= n; k++) {
    const want = (weight[200] * k) / n;
    while (i < 199 && weight[i + 1] < want) i++;
    pts.push(fineP[i].clone().lerp(fineP[i + 1], Math.min(1, (want - weight[i]) / (weight[i + 1] - weight[i]))));
  }
  for (const p of pts) if (p.y < g) p.y = g;
  sweep(b, pts, pts.map(() => R), 3, (j, k) => patchUV("cord", k / 3, (j % 2) * 0.8 + 0.1), false);

  const S0 = [0, 16, 60, 63, 67];
  const centres = S0.map(along);
  sweep(b, centres, [2.6, 5.5, 5.5, 9, 3], 6, (j, k) => patchUV("grip", k / 6, S0[j] / 67), true);
  sweep(b, [along(67), along(97)], [3, 0], 6, (j, k) => patchUV("steel", k / 6, j ? 0.05 : 0.95), true);
  return b.geometry(0);
}

// ----------------------------------------------------------------

export default function make() {
  seed = 7;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = COL.holster;
  g.fillRect(0, 0, TEX, TEX);

  paintTop(g);
  paintPatches(g);
  const body = holster(g);
  grain(g);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0 });

  const inner = new THREE.Group();
  const add = (geo, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    inner.add(m);
    return m;
  };
  add(body, "body");
  add(dial(), "dial").position.set(3 * MM, 0, 0);
  add(lead(), "lead");

  inner.rotation.y = (-80 * Math.PI) / 180;
  inner.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(inner, true);
  const c = box.getCenter(new THREE.Vector3());
  inner.position.set(-c.x, -box.min.y, -c.z);

  const group = new THREE.Group();
  group.name = "multimeter";
  group.add(inner);
  return group;
}
