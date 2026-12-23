// Specimen jar: a pickled frog, a third of its fluid dried away, found in a dead school's science room.
import * as THREE from "three";

const MM = 0.001;
const SIZE = 512;
const SIDES = 16;
const LEVEL = 91;       // fluid now
const OLD_LEVEL = 139;  // where it stood when the jar was full
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const R = (a, b) => a + (b - a) * rnd();
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------------------------------------------------------------- atlas layout (px)
const AT = {
  glass: [0, 0, 512, 240], fluid: [0, 244, 376, 72], pool: [382, 242, 76, 76], floor: [462, 242, 48, 48],
  frog: [2, 322, 176, 124], limb: [186, 322, 120, 124],
  label: [314, 322, 128, 92], back: [448, 322, 60, 60],
  lidSide: [2, 450, 300, 28], crust: [2, 482, 300, 28], lidTop: [310, 418, 92, 92],
};
const uvAt = (reg, s, t) => { // s across, t up, both 0..1
  const [x, y, w, h] = AT[reg];
  return [(x + s * w) / SIZE, 1 - (y + (1 - t) * h) / SIZE];
};

// ---------------------------------------------------------------- mesh builder
class Part {
  constructor() { this.p = []; this.f = []; }
  v(x, y, z) { this.p.push(V3(x, y, z)); return this.p.length - 1; }
  tri(a, b, c, ua, ub, uc) { this.f.push([[a, b, c], [ua, ub, uc]]); }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  geometry(origin = V3(0, 0, 0)) {
    const n = this.p.map(() => V3(0, 0, 0));
    const e1 = V3(0, 0, 0), e2 = V3(0, 0, 0);
    for (const [ids] of this.f) {
      const [a, b, c] = ids.map((i) => this.p[i]);
      const fn = e1.subVectors(b, a).cross(e2.subVectors(c, a)).clone();
      for (const i of ids) n[i].add(fn);
    }
    const pos = [], nor = [], uv = [];
    for (const [ids, uvs] of this.f) ids.forEach((i, k) => {
      const p = this.p[i].clone().sub(origin).multiplyScalar(MM);
      pos.push(p.x, p.y, p.z);
      const m = n[i].clone().normalize();
      nor.push(m.x, m.y, m.z);
      uv.push(...uvs[k]);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

const ang = (k) => -Math.PI + (k / SIDES) * Math.PI * 2; // k = SIDES/2 is the front
const ring = (part, r, y, jr = 0, jy = 0) => {
  const ids = [];
  for (let k = 0; k < SIDES; k++) {
    const a = ang(k), rr = r + R(-jr, jr);
    ids.push(part.v(Math.sin(a) * rr, y + R(-jy, jy), Math.cos(a) * rr));
  }
  return ids;
};
const band = (part, lo, hi, reg, t0, t1) => {
  for (let k = 0; k < SIDES; k++) {
    const j = (k + 1) % SIDES, s0 = k / SIDES, s1 = (k + 1) / SIDES;
    part.quad(lo[k], lo[j], hi[j], hi[k], uvAt(reg, s0, t0), uvAt(reg, s1, t0), uvAt(reg, s1, t1), uvAt(reg, s0, t1));
  }
};
const disc = (part, rim, centre, reg, up) => {
  const uvr = (k) => { const a = ang(k); return uvAt(reg, 0.5 + 0.49 * Math.sin(a), 0.5 - 0.49 * Math.cos(a)); };
  for (let k = 0; k < SIDES; k++) {
    const j = (k + 1) % SIDES, c = uvAt(reg, 0.5, 0.5);
    if (up) part.tri(centre, rim[k], rim[j], c, uvr(k), uvr(j));
    else part.tri(centre, rim[j], rim[k], c, uvr(j), uvr(k));
  }
};

// ---------------------------------------------------------------- glass
const PROFILE = [[41, 0], [47.5, 7], [47.5, 142], [44, 154], [33, 161.5], [33, 175]];
const arc = [0];
for (let i = 1; i < PROFILE.length; i++)
  arc.push(arc[i - 1] + Math.hypot(PROFILE[i][0] - PROFILE[i - 1][0], PROFILE[i][1] - PROFILE[i - 1][1]));
const glassT = (i) => arc[i] / arc[arc.length - 1];
const tOfY = (y) => { // height on the glass wall -> t in the glass strip
  for (let i = 1; i < PROFILE.length; i++) if (y <= PROFILE[i][1]) {
    const f = clamp((y - PROFILE[i - 1][1]) / (PROFILE[i][1] - PROFILE[i - 1][1]), 0, 1);
    return lerp(glassT(i - 1), glassT(i), f);
  }
  return 1;
};

function glassPart() {
  const g = new Part();
  const rings = PROFILE.map(([r, y]) => ring(g, r, y));
  for (let i = 1; i < rings.length; i++) band(g, rings[i - 1], rings[i], "glass", glassT(i - 1), glassT(i));
  disc(g, rings[0], g.v(0, 1.5, 0), "floor", false);
  disc(g, ring(g, 44.5, 8), g.v(0, 9, 0), "floor", true); // the thick bottom's inner face
  return g;
}

function fluidPart() {
  const f = new Part();
  const lo = ring(f, 45.6, 9), hi = ring(f, 45.6, LEVEL);
  band(f, lo, hi, "fluid", 0, 1);
  disc(f, ring(f, 45.6, LEVEL), f.v(0, LEVEL - 0.8, 0), "pool", true);
  return f;
}

// ---------------------------------------------------------------- frog: one skin, limbs drawn out of the trunk
const YAW = Math.PI + 0.3, SHIFT = V3(-3, 2.5, -5);
const F0 = 9, F1 = 130; // height range of the frog's texture
const vt = (y) => clamp((y - F0) / (F1 - F0), 0, 1);
//            y    cz   rx    rz  tip
const BODY = [
  [46, -3, 9, 6, 0], [56, -5, 17, 11, 0], [71, -2, 22, 14, 0], [83, -5, 17, 12, 0],
  [95, -3, 20, 12.5, 1], [106, 0, 24, 13, 3], [116, 3, 17, 11, 4.5], [124, 8, 8, 5, 3],
];
const phi = (k) => (k / 8) * Math.PI * 2; // 0 = belly, PI = back

function frogPart() {
  const m = new Part();
  const rings = BODY.map(([y, cz, rx, rz, tip], i) => {
    const ids = [];
    for (let k = 0; k < 8; k++) {
      const a = phi(k);
      let x = Math.sin(a) * rx, z = cz + Math.cos(a) * rz, yy = y - tip * Math.cos(a);
      if (i === 6 && (k === 3 || k === 5)) { x *= 1.34; z = cz + (z - cz) * 1.55; yy += 4; } // eyes
      if (i === 2 && k === 4) z -= 2.5;           // hunched back
      if (i === 4 && k === 4) z -= 3;
      if ((i === 3 || i === 4) && k === 4) x += 0.8;
      ids.push(m.v(x, yy, z));
    }
    return ids;
  });
  const bu = (k, i) => uvAt("frog", k / 8, vt(m.p[rings[i][k % 8]].y));
  const holes = [[0, 1], [0, 6], [3, 1], [3, 6]];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 8; k++) {
    if (holes.some(([a, b]) => a === i && b === k)) continue;
    const j = (k + 1) % 8;
    m.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k], bu(k, i), bu(k + 1, i), bu(k + 1, i + 1), bu(k, i + 1));
  }
  const bottom = m.v(0, 43, -3), snout = m.v(0, 124, 13), last = rings.length - 1;
  for (let k = 0; k < 8; k++) {
    const j = (k + 1) % 8;
    m.tri(bottom, rings[0][j], rings[0][k], uvAt("frog", (k + 0.5) / 8, vt(43)), bu(k + 1, 0), bu(k, 0));
    m.tri(rings[last][k], rings[last][j], snout, bu(k, last), bu(k + 1, last), uvAt("frog", (k + 0.5) / 8, vt(124)));
  }

  // limbs: start at the hole's four corners and carry that loop along the path
  const limb = ([i, k], path, toes) => {
    const j = (k + 1) % 8;
    let loop = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
    const mid = (ids) => ids.reduce((s, id) => s.add(m.p[id]), V3(0, 0, 0)).multiplyScalar(1 / ids.length);
    let centre = mid(loop);
    let offs = loop.map((id) => m.p[id].clone().sub(centre));
    let dir = offs[1].clone().sub(offs[0]).cross(offs[3].clone().sub(offs[0])).normalize(); // out of the hole
    path.forEach(([x, y, z, r], s) => {
      const c = V3(x, y, z);
      const into = c.clone().sub(centre).normalize();
      const next = s < path.length - 1 ? V3(...path[s + 1].slice(0, 3)).sub(c).normalize() : into;
      const newDir = into.clone().add(next).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(dir, newDir);
      offs = offs.map((o) => {
        o = o.clone().applyQuaternion(q);
        o.addScaledVector(newDir, -o.dot(newDir));
        return o.setLength(r);
      });
      const out = offs.map((o) => { const p = c.clone().add(o); return m.v(p.x, p.y, p.z); });
      for (let e = 0; e < 4; e++) {
        const f = (e + 1) % 4;
        const u = (id, col) => uvAt("limb", col / 4, vt(m.p[id].y));
        m.quad(loop[e], loop[f], out[f], out[e], u(loop[e], e), u(loop[f], e + 1), u(out[f], e + 1), u(out[e], e));
      }
      loop = out; centre = c; dir = newDir;
    });
    const lu = (id) => uvAt("limb", clamp(0.5 + (m.p[id].x - centre.x) / 24, 0, 1), vt(m.p[id].y));
    m.quad(loop[0], loop[1], loop[2], loop[3], lu(loop[0]), lu(loop[1]), lu(loop[2]), lu(loop[3]));
    // webbed foot: a thin splayed sheet off the two corners widest apart sideways
    const byX = [...loop].sort((a, b) => m.p[a].x - m.p[b].x);
    const a = byX[0], b = byX[3];
    const t = toes.map(([x, y, z]) => m.v(centre.x + x, centre.y + y, centre.z + z));
    const fan = [a, ...t, b];
    for (let n = 1; n < fan.length - 1; n++) m.tri(fan[0], fan[n], fan[n + 1], lu(fan[0]), lu(fan[n]), lu(fan[n + 1]));
  };

  // hind legs hang, knees out, the long feet trailing to just off the floor
  limb(holes[0], [[30, 39, 7, 6.6], [14, 26, -3, 3.8], [21, 18, 2, 2.6]],
    [[-7, -6, 1], [-2, -4, 2], [1, -9, 3], [4, -3.5, 3], [11, -5, 3]]);
  limb(holes[1], [[-27, 34, 6, 6.6], [-17, 23, -4, 3.8], [-20, 17, 1, 2.6]],
    [[-10, -4, 3], [-4, -3, 3], [-2, -8, 4], [2, -3, 3], [8, -6, 1]]);
  // arms
  limb(holes[2], [[32, 75, 3, 5], [28, 61, 13, 3]],
    [[-6, -7, 3], [-1, -4, 3], [1, -11, 3], [3, -4, 3], [9, -6, 2]]);
  limb(holes[3], [[-31, 72, 0, 5], [-29, 57, 9, 3]],
    [[-9, -6, 2], [-3, -4, 3], [-1, -11, 3], [2, -4, 3], [6, -7, 3]]);

  const q = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), YAW);
  for (const p of m.p) p.applyQuaternion(q).add(SHIFT);
  return m;
}

// ---------------------------------------------------------------- label: paper on the glass, one corner come away
function labelPart() {
  const l = new Part();
  const cols = [27, 45, 67.5, 86];
  const y0 = 16, y1 = 54;
  const onGlass = (deg, lift) => {
    const step = 22.5, local = ((deg % step) + step) % step;
    const r = 47.5 * Math.cos(Math.PI / SIDES) / Math.cos((local - step / 2) * Math.PI / 180) + lift;
    const a = deg * Math.PI / 180;
    return [Math.sin(a) * r, Math.cos(a) * r];
  };
  for (const [face, lift] of [["label", 0.6], ["back", 0.3]]) {
    const pts = cols.map((deg, i) => [y0, y1].map((y, top) => {
      const peel = i === cols.length - 1 && top ? 7 : i === cols.length - 2 && top ? 0.8 : 0;
      const [x, z] = onGlass(deg, lift + peel);
      return [l.v(x, y - (peel > 2 ? 4 : 0) + (deg - 56) * 0.035, z), uvAt(face, (deg - cols[0]) / (cols[cols.length - 1] - cols[0]), top)];
    }));
    for (let i = 0; i < cols.length - 1; i++) {
      const [a, d] = pts[i], [b, c] = pts[i + 1];
      if (face === "label") l.quad(a[0], b[0], c[0], d[0], a[1], b[1], c[1], d[1]);
      else l.quad(b[0], a[0], d[0], c[0], b[1], a[1], d[1], c[1]);
    }
  }
  return l;
}

// ---------------------------------------------------------------- lid and its crust
const LID_Y = 172;
function lidPart() {
  const l = new Part();
  const climb = ring(l, 37.5, 178.5), top = ring(l, 36.9, 189.6);
  // one knock in the rim
  for (const [id, pull, drop] of [[top[9], 0.92, 2.4], [top[8], 0.975, 0.9], [top[10], 0.975, 0.9]]) {
    l.p[id].x *= pull; l.p[id].z *= pull; l.p[id].y -= drop;
  }
  band(l, climb, top, "lidSide", 6.5 / 18, 1);
  disc(l, top, l.v(1, 189.3, 0), "lidTop", true);
  const under = ring(l, 33.2, 164.5, 0, 2), lump = ring(l, 38.2, 172.5, 1, 1.6);
  band(l, under, lump, "crust", 0, 0.45);
  band(l, lump, climb, "crust", 0.45, 1);
  return l;
}

// ---------------------------------------------------------------- painting
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  g.clearRect(0, 0, SIZE, SIZE);

  const inRegion = (name, fn) => {
    const [x, y, w, h] = AT[name];
    g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip(); g.translate(x, y);
    fn(w, h);
    g.restore();
  };
  const dab = (x, y, rx, ry, col, a, rot = 0) => {
    g.fillStyle = `rgba(${col},${a})`;
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill();
  };
  const soft = (x, y, rx, ry, col, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(0.55, `rgba(${col},${a * 0.6})`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const specks = (w, h, n, cols, a, s0 = 0.6, s1 = 1.8) => {
    for (let i = 0; i < n; i++) dab(R(0, w), R(0, h), R(s0, s1), R(s0, s1), cols[i % cols.length], R(a * 0.4, a));
  };
  const line = (pts, col, a, width) => {
    g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = width; g.lineCap = "round";
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  };

  // ---- glass: clear, clouded, scummed
  inRegion("glass", (w, h) => {
    const Y = (mm) => h * (1 - tOfY(mm));
    g.fillStyle = "rgba(176,188,170,0.11)"; g.fillRect(0, 0, w, h);
    const wrap = (fn, x) => { fn(x); if (x < 60) fn(x + w); if (x > w - 60) fn(x - w); };
    for (let i = 0; i < 46; i++) { // clouding
      const x = R(0, w), y = R(0, h), rx = R(14, 50), ry = R(10, 36), a = R(0.04, 0.12);
      wrap((xx) => soft(xx, y, rx, ry, i % 3 ? "196,192,166" : "150,136,100", a), x);
    }
    // dust settled on the shoulder
    for (let i = 0; i < 70; i++) wrap((xx) => soft(xx, R(Y(160), Y(145)), R(8, 24), R(3, 7), "158,142,112", 0.16), R(0, w));
    // grime toward the foot
    for (let i = 0; i < 60; i++) wrap((xx) => soft(xx, R(Y(30), Y(6)), R(8, 26), R(5, 14), "110,94,60", 0.12), R(0, w));
    // thick heel and foot
    const gr = g.createLinearGradient(0, Y(16), 0, h);
    gr.addColorStop(0, "rgba(110,128,104,0)"); gr.addColorStop(0.5, "rgba(98,116,92,0.42)"); gr.addColorStop(1, "rgba(76,90,70,0.6)");
    g.fillStyle = gr; g.fillRect(0, Y(16), w, h - Y(16));
    line([[0, Y(9.5)], [w, Y(9.5)]], "214,222,200", 0.4, 1.6);
    // neck
    g.fillStyle = "rgba(112,130,106,0.36)"; g.fillRect(0, 0, w, Y(161));
    for (let i = 0; i < 420; i++) { const x = R(0, w), d = Math.abs(R(-1, 1) * R(0, 1)); dab(x, Y(168) + d * 22 + Math.sin(x / 19) * 3, R(1, 3.5), R(0.8, 2.4), "214,210,192", R(0.15, 0.55) * (1 - d * 0.6)); }
    line([[0, Y(161)], [w, Y(161)]], "70,84,62", 0.35, 2);
    // scum where the fluid once stood, then fainter rings as it dried
    const tide = (mm, n, a, thick) => {
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w + R(-2, 2);
        const y = Y(mm) + Math.sin(x / w * Math.PI * 6 + mm) * 1.2 + R(-thick, thick);
        dab(x, y, R(2, 5), R(0.7, 2.2), i % 4 ? "122,96,42" : "186,166,108", R(a * 0.5, a));
      }
    };
    tide(OLD_LEVEL + 1, 420, 0.55, 2);
    tide(OLD_LEVEL - 4, 140, 0.28, 3);
    tide(123, 90, 0.2, 1.4);
    tide(109, 70, 0.18, 1.2);
    tide(LEVEL + 1.5, 320, 0.5, 1.3);
    for (let i = 0; i < 46; i++) { // runs down from the scum
      const x = R(0, w), y = Y(OLD_LEVEL) + R(0, 3), len = R(6, i % 6 ? 26 : 58);
      for (let s = 0; s < len; s += 2) dab(x + Math.sin(s / 9) * 1.2, y + s, R(0.8, 1.6), 1.8, "140,112,50", 0.34 * (1 - s / len));
    }
    // wiped smears and finger marks
    for (let i = 0; i < 6; i++) {
      const x = w * 0.5 + R(-110, 80), y = Y(R(62, 125));
      for (let s = 0; s < 4; s++) line([[x + s * 4, y + s * 2], [x + 16 + s * 4, y - 9 + s * 2], [x + 30 + s * 4, y - 11 + s * 2]], "205,204,188", 0.07, 2.6);
    }
    // soft glints, fading out top and bottom
    for (const [u, wd, a, lo, hi] of [[0.33, 9, 0.42, 30, 136], [0.365, 3, 0.36, 50, 120], [0.69, 5, 0.26, 62, 138], [0.06, 8, 0.26, 36, 128], [0.86, 5, 0.22, 40, 110]])
      soft(u * w, Y((lo + hi) / 2), wd, (Y(lo) - Y(hi)) / 2, "236,242,230", a);
  });

  // ---- the thick bottom
  inRegion("floor", (w, h) => {
    g.fillStyle = "rgba(104,110,78,0.34)"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 160; i++) { const a = R(0, 6.3), r = R(0.55, 1) * w / 2; dab(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, R(1, 4), R(1, 3), "112,90,42", R(0.15, 0.4)); }
    g.strokeStyle = "rgba(70,82,56,0.55)"; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 3, 0, 7); g.stroke();
  });

  // ---- cloudy yellow fluid
  inRegion("fluid", (w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "rgba(206,174,62,0.15)"); gr.addColorStop(0.65, "rgba(180,146,44,0.21)"); gr.addColorStop(1, "rgba(128,100,34,0.55)");
    g.fillStyle = gr; g.fillRect(0, -2, w, h + 4);
    for (let i = 0; i < 60; i++) soft(R(0, w), R(0, h), R(10, 34), R(6, 20), i % 2 ? "216,194,104" : "140,110,32", R(0.06, 0.15));
    for (let i = 0; i < 260; i++) dab(R(0, w), h - Math.abs(R(-1, 1) * R(0, 1)) * 18, R(1, 3.5), R(0.6, 2), "108,84,36", R(0.1, 0.4));
    for (let i = 0; i < 220; i++) dab((i / 220) * w, R(0.5, 2.5), R(2, 4), R(0.8, 1.6), i % 3 ? "112,86,28" : "226,208,130", R(0.4, 0.75));
  });
  inRegion("pool", (w, h) => {
    g.fillStyle = "rgba(188,156,52,0.34)"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 26; i++) soft(R(0, w), R(0, h), R(5, 18), R(3, 10), "210,192,122", 0.28);
    for (let i = 0; i < 260; i++) { const a = R(0, 6.3), r = R(0.8, 1) * w / 2; dab(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, R(1, 3), R(1, 2.5), i % 4 ? "110,84,30" : "214,200,140", R(0.25, 0.55)); }
  });

  // ---- frog skin: pale and pickled below the line, dried and darker above it
  const skin = (name, backU) => inRegion(name, (w, h) => {
    const Y = (mm) => h * (1 - vt(mm));
    g.fillStyle = "#d3cba9"; g.fillRect(-2, -2, w + 4, h + 4);
    if (backU) {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, "rgba(140,138,92,0)"); gr.addColorStop(0.18, "rgba(140,138,92,0.05)");
      gr.addColorStop(0.36, "rgba(108,112,66,0.93)"); gr.addColorStop(0.5, "rgba(92,96,56,0.95)");
      gr.addColorStop(0.64, "rgba(108,112,66,0.93)"); gr.addColorStop(0.82, "rgba(140,138,92,0.05)"); gr.addColorStop(1, "rgba(140,138,92,0)");
      g.fillStyle = gr; g.fillRect(-2, -2, w + 4, h + 4);
    } else {
      for (let i = 0; i < 26; i++) soft(R(0, w), R(0, h), R(6, 16), R(5, 14), "136,132,84", 0.45);
    }
    for (let i = 0; i < 34; i++) soft(R(0, w), R(0, h), R(6, 20), R(5, 18), i % 2 ? "238,230,198" : "150,128,88", R(0.15, 0.32));
    for (let i = 0; i < (backU ? 46 : 30); i++) { // blotches
      const x = backU ? w * R(0.26, 0.74) : R(0, w), y = R(0, h), rx = R(2, 6), ry = R(2, 5);
      for (let k = 0; k < 7; k++) dab(x + R(-rx, rx) * 0.6, y + R(-ry, ry) * 0.6, R(1, rx * 0.7), R(1, ry * 0.7), "48,44,24", R(0.25, 0.55));
    }
    specks(w, h, 1000, ["92,86,52", "244,238,212", "124,104,70"], 0.5, 0.5, 1.4);
    if (backU) for (const u of [0.385, 0.615]) { // two pale folds down the back
      for (let y = Y(112); y < Y(50); y += 2.5) dab(u * w + Math.sin(y / 11) * 1.5 + R(-0.8, 0.8), y, R(1.2, 2.2), 2, "214,200,144", 0.62);
    }
    // dried part: tan, leathery, wrinkled
    const top = Y(LEVEL - 2.5);
    const dry = g.createLinearGradient(0, 0, 0, top);
    dry.addColorStop(0, "rgba(104,70,36,0.54)"); dry.addColorStop(1, "rgba(134,96,52,0.38)");
    g.fillStyle = dry; g.fillRect(-2, -2, w + 4, top + 2);
    for (let i = 0; i < 90; i++) {
      const x = R(0, w), y = R(0, top), d = R(3, 9);
      line([[x, y], [x + d * 0.5, y + R(-2, 2)], [x + d, y + R(-2, 2)]], "82,58,34", R(0.2, 0.5), 0.9);
      line([[x, y + 1.3], [x + d, y + 1.3]], "232,214,170", 0.22, 0.8);
    }
    for (let i = 0; i < 90; i++) dab(i / 90 * w, top + R(-1.2, 1.2), R(1.5, 3.5), R(0.8, 1.6), "96,72,30", R(0.35, 0.7));
    soft(w * 0.5, h, w * 0.7, h * 0.14, "132,108,58", 0.5);
  });
  skin("frog", true);
  skin("limb", false);
  inRegion("limb", (w, h) => { // banded legs, dark toes
    for (let mm = 20; mm < 84; mm += 10) for (let i = 0; i < 40; i++) dab(R(0, w), h * (1 - vt(mm + R(-1.6, 1.6))), R(2, 5), R(1, 2.2), "92,86,48", R(0.2, 0.45));
    soft(w / 2, h, w, h * 0.09, "126,98,58", 0.55);
  });
  inRegion("frog", (w, h) => { // face
    const Y = (mm) => h * (1 - vt(mm));
    for (const side of [1, -1]) {
      const X = (u) => (side > 0 ? u : 1 - u) * w;
      line([[X(0), Y(116)], [X(0.09), Y(113.5)], [X(0.19), Y(108.5)], [X(0.28), Y(106)]], "74,52,32", 0.9, 2.2);
      line([[X(0.02), Y(113.5)], [X(0.18), Y(105.5)]], "240,232,204", 0.55, 2);
      // eye: swollen lid, sunk clouded ball, slit
      const ex = X(0.375), ey = Y(119.5);
      dab(ex, ey, 11, 8, "176,156,96", 0.95);
      dab(ex, ey, 8.2, 5.8, "56,44,30", 1);
      dab(ex, ey, 6.2, 4.2, "128,128,112", 0.8);
      dab(ex, ey, 4.6, 1.5, "30,24,18", 0.9);
      dab(ex - 2, ey - 2, 1.6, 1.2, "232,232,214", 0.9);
      // eardrum
      dab(X(0.34), Y(108), 4.2, 3.4, "92,70,40", 0.75); dab(X(0.34), Y(108), 2.2, 1.8, "168,146,96", 0.8);
      dab(X(0.06), Y(123), 1.3, 1.1, "58,42,26", 0.9); // nostril
    }
  });

  // ---- label
  inRegion("label", (w, h) => {
    const edge = [];
    const seg = (x0, y0, x1, y1, n, j) => { for (let i = 0; i < n; i++) edge.push([lerp(x0, x1, i / n) + R(-j, j), lerp(y0, y1, i / n) + R(-j, j)]); };
    seg(3, 4, w - 34, 3, 12, 1.2);
    seg(w - 34, 3, w - 25, 14, 3, 2); seg(w - 25, 14, w - 3, 19, 4, 2.4); // torn corner
    seg(w - 3, 19, w - 4, h - 4, 9, 1.4); seg(w - 4, h - 4, 4, h - 3, 16, 1.3); seg(4, h - 3, 3, 4, 10, 1.4);
    g.save();
    g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip();
    g.fillStyle = "#d9ca9d"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24; i++) soft(R(0, w), R(0, h), R(8, 30), R(6, 22), i % 3 ? "150,112,56" : "240,234,208", R(0.15, 0.4));
    specks(w, h, 500, ["126,94,52", "240,232,204"], 0.45, 0.4, 1.2);
    for (let i = 0; i < 40; i++) dab(R(0, w), R(0, h), R(0.8, 2.4), R(0.8, 2.2), "128,76,32", R(0.25, 0.6)); // foxing
    g.strokeStyle = "rgba(128,52,40,0.6)"; g.lineWidth = 2; g.strokeRect(8, 9, w - 16, h - 18);
    const hand = (text, x, y, px, rot) => {
      g.save(); g.translate(x, y); g.rotate(rot);
      g.font = `italic 600 ${px}px "Bradley Hand", "Segoe Script", cursive`; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "rgba(38,34,58,0.92)"; g.fillText(text, 0, 0, w - 22);
      g.restore();
    };
    hand("Frog, adult", w * 0.47, 30, 22, -0.02);
    hand("Room 4  no. 17", w * 0.5, 53, 17, -0.015);
    hand("do not shake!", w * 0.52, 72, 14, -0.04);
    for (let i = 0; i < 4; i++) line([[w * R(0.1, 0.8), R(14, h - 14)], [w * R(0.2, 0.9), R(14, h - 14)]], "226,214,176", 0.5, R(1, 2)); // scuffs
    // fluid stain that made the ink run
    for (let i = 0; i < 260; i++) { const a = R(0, 6.3), r = Math.sqrt(rnd()); dab(w * 0.9 + Math.cos(a) * r * 30, h * 0.9 + Math.sin(a) * r * 24, R(1.5, 4), R(1.5, 4), "152,108,36", r > 0.8 ? 0.4 : 0.12); }
    for (let x = 22; x < w - 14; x += R(14, 30)) for (let s = 0; s < 14; s++) dab(x, 58 + s, 1, 1.4, "58,46,58", 0.22 * (1 - s / 14));
    line(edge.concat([edge[0]]), "112,80,40", 0.7, 5);
    g.restore();
  });
  inRegion("back", (w, h) => {
    g.fillStyle = "#b9a675"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 18; i++) soft(R(0, w), R(0, h), R(8, 20), R(6, 16), i % 2 ? "110,80,38" : "220,206,160", R(0.2, 0.45));
    specks(w, h, 260, ["104,76,40", "226,214,176"], 0.5);
  });

  // ---- black lid: ridges, chips to rust, dust
  const rustChip = (x, y, s) => {
    for (let i = 0; i < 9; i++) dab(x + R(-s, s), y + R(-s, s) * 0.6, R(0.8, s * 0.8), R(0.6, s * 0.6), "132,128,116", 0.6);
    for (let i = 0; i < 8; i++) dab(x + R(-s, s) * 0.7, y + R(-s, s) * 0.4, R(0.8, s * 0.7), R(0.6, s * 0.5), i % 4 ? "84,48,26" : "164,92,38", R(0.7, 0.95));
  };
  inRegion("lidSide", (w, h) => {
    g.fillStyle = "#232224"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 40; i++) soft(R(0, w), R(0, h), R(8, 30), R(4, 14), i % 3 ? "96,88,72" : "8,8,10", R(0.2, 0.45));
    for (let x = 0; x < w; x += w / 48) { // moulded ridges
      g.fillStyle = "rgba(150,148,146,0.55)"; g.fillRect(x, 4, 1.8, h - 4);
      g.fillStyle = "rgba(0,0,0,0.75)"; g.fillRect(x + 2.6, 4, 2.2, h - 4);
    }
    g.fillStyle = "rgba(128,122,108,0.45)"; g.fillRect(0, 2.5, w, 1.5);
    specks(w, h, 900, ["140,130,108", "0,0,0", "112,100,78"], 0.55, 0.4, 1.3);
    for (let i = 0; i < 48; i++) rustChip(R(0, w), i % 3 ? R(1, 6) : R(10, h), R(1.5, 4));
    for (let i = 0; i < 60; i++) { const x = R(0, w), y = R(0, h); line([[x, y], [x + R(-7, 7), y + R(-3, 3)]], "170,166,156", R(0.2, 0.6), 0.8); }
    for (let i = 0; i < 70; i++) dab(R(0, w), R(h - 7, h), R(2, 6), R(1, 3), "212,206,188", R(0.15, 0.5));
  });
  inRegion("lidTop", (w, h) => {
    g.fillStyle = "#2a2929"; g.fillRect(-2, -2, w + 4, h + 4);
    for (let i = 0; i < 46; i++) soft(R(0, w), R(0, h), R(6, 24), R(5, 18), i % 4 ? "134,122,98" : "6,6,8", R(0.2, 0.5));
    specks(w, h, 1100, ["164,152,126", "8,8,10", "126,112,86"], 0.55, 0.4, 1.3);
    for (const [r, c, a] of [[0.34, "0,0,0", 0.7], [0.31, "144,140,130", 0.4]]) { g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h / 2, w * r, 0, 7); g.stroke(); }
    for (let i = 0; i < 70; i++) { const a = R(0, 6.3); rustChip(w / 2 + Math.cos(a) * w * R(0.41, 0.49), h / 2 + Math.sin(a) * w * R(0.41, 0.49), R(1, 3.5)); }
    for (let i = 0; i < 4; i++) rustChip(R(20, w - 20), R(20, h - 20), R(2, 5));
    for (let i = 0; i < 90; i++) { const x = R(8, w - 8), y = R(8, h - 8); line([[x, y], [x + R(-10, 10), y + R(-10, 10)]], "176,170,158", R(0.15, 0.5), 0.8); }
  });

  // ---- white crust creeping out from under the lid
  inRegion("crust", (w, h) => {
    g.save(); g.beginPath(); g.moveTo(0, h);
    for (let x = 0; x <= w; x += 5) g.lineTo(x, x === 0 || x >= w - 4 ? 12 : clamp(11 + Math.sin(x / 23) * 6 + R(-7, 7), 1, 20));
    g.lineTo(w, h); g.closePath(); g.clip();
    g.fillStyle = "#bcb59b"; g.fillRect(0, 0, w, h);
    const shade = g.createLinearGradient(0, h * 0.45, 0, h);
    shade.addColorStop(0, "rgba(96,82,52,0)"); shade.addColorStop(1, "rgba(96,82,52,0.5)");
    g.fillStyle = shade; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) soft(R(0, w), R(0, h), R(5, 16), R(3, 9), i % 2 ? "124,104,66" : "238,236,224", R(0.35, 0.7));
    for (let i = 0; i < 150; i++) { const x = R(0, w), y = R(4, h - 5), r = R(1.2, 2.8); dab(x, y + 1.2, r, r * 0.8, "84,72,48", 0.45); dab(x, y, r, r * 0.8, "232,229,214", 0.8); }
    specks(w, h, 1100, ["250,248,240", "142,128,96", "230,226,210"], 0.8, 0.6, 1.9);
    for (let i = 0; i < 90; i++) dab(R(0, w), R(h - 8, h), R(1, 5), R(0.8, 2.5), "112,90,50", R(0.2, 0.6));
    g.restore();
  });

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  seed = 7;
  const map = paint();
  const mat = (o) => new THREE.MeshStandardMaterial({ map, metalness: 0, ...o });
  const clear = { transparent: true, side: THREE.DoubleSide, depthWrite: false };

  const group = new THREE.Group();
  group.name = "specimen jar";
  const add = (name, part, material, order = 0, origin) => {
    const mesh = new THREE.Mesh(part.geometry(origin), material);
    mesh.name = name; mesh.renderOrder = order;
    group.add(mesh);
    return mesh;
  };
  add("specimen", frogPart(), mat({ roughness: 0.55, side: THREE.DoubleSide }));
  add("label", labelPart(), mat({ roughness: 0.9, alphaTest: 0.5 }));
  add("fluid", fluidPart(), mat({ roughness: 0.15, ...clear }), 1);
  add("jar", glassPart(), mat({ roughness: 0.1, ...clear }), 2);
  const lid = add("lid", lidPart(), mat({ roughness: 0.5, metalness: 0.15, alphaTest: 0.5 }), 0, V3(0, LID_Y, 0));
  lid.position.y = LID_Y * MM;
  lid.rotation.z = -0.035; // screwed on crooked
  return group;
}
