import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/* ---------------- sizes (factory pose: upright, both wheels on) ---------- */
const TANK = { y: 0.238, r: 0.138, x0: -0.33, s0: -0.27, s1: 0.24, x1: 0.30 };
const PUMP_X = -0.135, SHAFT_Y = 0.466, BELT_Z = 0.12;
const MOTOR = { x: 0.058, y: 0.468, r: 0.08 };
const WHEEL = { x: 0.27, y: 0.11, z: 0.166, r: 0.11, h: 0.024 };

/* ---------------- texture atlas ---------------- */
const S = 1024;
const R = {
  tank: [0, 0, 640, 560],
  motor: [660, 0, 360, 190],
  motorEnd: [662, 204, 170, 170],
  steel: [846, 204, 172, 170],
  rim: [0, 572, 640, 76],
  red: [660, 390, 170, 170],
  pipe: [846, 390, 172, 170],
  iron: [0, 660, 390, 160],
  plate: [0, 834, 390, 186],
  tyre: [404, 660, 612, 96],
  wheel: [404, 768, 180, 180],
  rubber: [596, 768, 128, 128],
  gaugeA: [736, 768, 136, 136],
  gaugeB: [884, 768, 136, 136],
  dark: [596, 908, 128, 110],
};

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const rand = rng(7331);
  const between = (a, b) => a + rand() * (b - a);

  const inRegion = (reg, fn) => {
    const [x, y, w, h] = reg;
    g.save();
    g.beginPath();
    g.rect(x - 4, y - 4, w + 8, h + 8);
    g.clip();
    fn(x, y, w, h);
    g.restore();
  };

  const film = (x, y, rx, ry, a) => {
    dab(x, y, rx, ry, "27,21,16", a);
    dab(x, y, rx * 0.66, ry * 0.66, "27,21,16", a * 0.6);
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * TAU + between(-0.15, 0.15);
      dab(x + Math.cos(t) * rx * 0.62, y + Math.sin(t) * ry * 0.62,
        rx * between(0.2, 0.34), ry * between(0.2, 0.34), "27,21,16", a * 0.16);
    }
  };
  const dab = (x, y, rx, ry, rgb, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };

  // plain old surface: base, slow unevenness, fine grain
  const plain = (reg, base, k = 1) => inRegion(reg, (x, y, w, h) => {
    g.fillStyle = base;
    g.fillRect(x - 4, y - 4, w + 8, h + 8);
    const n = Math.ceil((w * h) / 2200);
    for (let i = 0; i < n; i++) {
      const r = between(18, 60);
      dab(x + rand() * w, y + rand() * h, r, r * between(0.5, 1),
        rand() < 0.5 ? "20,14,10" : "205,190,170", between(0.04, 0.085) * k);
    }
    const m = Math.ceil((w * h) / 9);
    for (let i = 0; i < m; i++) {
      g.fillStyle = rand() < 0.5 ? `rgba(0,0,0,${0.075 * k})` : `rgba(255,240,220,${0.055 * k * k})`;
      const s = between(1, k < 1 ? 1.8 : 2.6);
      g.fillRect(x - 3 + rand() * (w + 6), y - 3 + rand() * (h + 6), s, s);
    }
  });

  plain(R.tank, "#6a3731", 0.55);
  plain(R.red, "#66352f", 0.55);
  plain(R.motor, "#585b54");
  plain(R.motorEnd, "#55574f");
  plain(R.steel, "#696761");
  plain(R.pipe, "#6a675f");
  plain(R.rim, "#5b5852");
  plain(R.iron, "#4b4843");
  plain(R.plate, "#4f4b45");
  plain(R.tyre, "#2d2c2b");
  plain(R.wheel, "#302f2e");
  plain(R.rubber, "#2e2d2c");
  plain(R.dark, "#3b3a37");

  /* ---- tank: welds, bottom-seam rust, oil under the pump, print ---- */
  const tx = (x) => ((x - TANK.x0) / (TANK.x1 - TANK.x0)) * R.tank[2];
  const ty = (deg) => (deg / 360) * R.tank[3];
  inRegion(R.tank, () => {
    // circumferential welds where the domed ends are joined
    for (const x of [TANK.s0 + 0.004, TANK.s1 - 0.004]) {
      const u = tx(x);
      g.fillStyle = "rgba(20,8,5,0.45)";
      g.fillRect(u - 4, 0, 3, 560);
      g.fillStyle = "rgba(225,180,160,0.20)";
      g.fillRect(u - 1, 0, 3, 560);
      g.fillStyle = "rgba(20,8,5,0.28)";
      g.fillRect(u + 2, 0, 2, 560);
    }

    // one soft brown film, climbing from the bottom seam (180 deg) with a ragged edge
    const wobble = (count) => {
      const k = [];
      for (let i = 0; i <= count; i++) k.push(between(0, 1));
      return (u) => {
        const x = Math.min(count - 1e-3, Math.max(0, (u / 640) * count));
        const i = Math.floor(x), f = x - i, e = f * f * (3 - 2 * f);
        return k[i] * (1 - e) + k[i + 1] * e;
      };
    };
    const slow = wobble(11), quick = wobble(41), tone = wobble(17);
    const reach = (u) => {
      let d = 60 + 26 * slow(u) + 14 * quick(u);
      for (const x of [TANK.s0, TANK.s1]) d += 9 * Math.exp(-(((u - tx(x)) / 30) ** 2));
      return d; // degrees either side of the bottom
    };
    for (let u = 0; u <= 640; u += 3) {
      const d = reach(u);
      const k = 0.9 + 0.2 * tone(u);
      for (const side of [-1, 1]) {
        for (let i = 0; i < 13; i++) {
          const f = (i + rand()) / 13;
          dab(u + between(-5, 5), ty(180 + side * d * f * 0.93), between(7, 12), between(8, 13),
            f < 0.3 ? "80,55,37" : f < 0.6 ? "97,70,46" : "107,80,54",
            k * (f < 0.75 ? 0.26 : 0.26 * (1.08 - f) / 0.33));
        }
        for (let i = 0; i < 4; i++) {
          dab(u + between(-4, 4), ty(180 + side * d * between(0.86, 1.08)), between(2.5, 6), between(2.5, 6),
            "108,81,55", between(0.14, 0.34));
        }
      }
    }
    // tiny pits, only slightly darker
    for (let i = 0; i < 400; i++) {
      const u = rand() * 640;
      g.fillStyle = "rgba(45,28,18,0.24)";
      g.fillRect(u, ty(180 + between(-0.7, 0.7) * reach(u)), 2, 2);
    }
    // the seam itself
    g.fillStyle = "rgba(25,14,8,0.4)";
    g.fillRect(tx(TANK.s0), ty(180) - 2, tx(TANK.s1) - tx(TANK.s0), 3);

    // dull oil film on the tank below the pump
    const ox = tx(PUMP_X);
    film(ox, ty(48), 92, ty(62), 0.46);
    film(ox + 4, ty(350), 88, ty(52), 0.36);
    film(ox, ty(360 + 48), 92, ty(62), 0.46);

    // printed rating, on the front, reading along the tank
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lx = tx(0.075);
    g.fillStyle = "rgba(190,178,150,0.82)";
    g.font = "bold 44px Arial, sans-serif";
    g.fillText("24 L", lx, ty(42));
    g.font = "bold 21px Arial, sans-serif";
    g.fillText("MAX 8 BAR", lx, ty(65));
    g.font = "bold 14px Arial, sans-serif";
    g.fillText("DRAIN DAILY", lx, ty(78));
    g.fillRect(lx - 62, ty(53) - 2, 124, 3);
    // print worn thin in soft places
    for (let i = 0; i < 70; i++) {
      dab(lx + between(-75, 75), ty(between(32, 83)), between(3, 10), between(3, 8), "106,55,49", between(0.25, 0.6));
    }
  });

  /* ---- motor barrel: ribs and a rating plate. u = round, v = back to front ---- */
  inRegion(R.motor, (x, y, w, h) => {
    for (let i = 0; i < 24; i++) {
      const u = x + (i + 0.5) * (w / 24);
      if (i >= 5 && i <= 7) continue;
      g.fillStyle = "rgba(10,10,8,0.42)";
      g.fillRect(u - 3, y + 26, 4, h - 52);
      g.fillStyle = "rgba(215,215,200,0.17)";
      g.fillRect(u + 1, y + 26, 3, h - 52);
    }
    for (const v of [18, h - 20]) {
      g.fillStyle = "rgba(10,10,8,0.4)";
      g.fillRect(x, y + v, w, 3);
      g.fillStyle = "rgba(215,215,200,0.15)";
      g.fillRect(x, y + v + 3, w, 2);
    }
  });
  inRegion(R.motorEnd, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2;
    g.lineWidth = 4;
    g.strokeStyle = "rgba(10,10,8,0.4)";
    g.beginPath(); g.arc(cx, cy, 62, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(10,10,8,0.6)";
    g.lineCap = "round";
    g.lineWidth = 8;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30);
      g.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.78;
      dab(cx + Math.cos(a) * 71, cy + Math.sin(a) * 71, 7, 7, "20,18,14", 0.9);
    }
  });

  /* ---- big pulley rim: belt groove. v runs: front face, back slant, bore ---- */
  inRegion(R.rim, (x, y, w, h) => {
    g.fillStyle = "rgba(12,10,8,0.55)";
    g.fillRect(x, y + h * 0.5 - 6, w, 12);
    g.fillStyle = "rgba(220,212,195,0.2)";
    g.fillRect(x, y + h * 0.5 + 6, w, 3);
    g.fillStyle = "rgba(220,212,195,0.14)";
    g.fillRect(x, y + h * 0.5 - 10, w, 3);
  });

  /* ---- cast iron: oil toward the foot of the pump ---- */
  inRegion(R.iron, (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y + h, 0, y + h * 0.3);
    gr.addColorStop(0, "rgba(24,19,14,0.55)");
    gr.addColorStop(1, "rgba(24,19,14,0)");
    g.fillStyle = gr;
    g.fillRect(x - 4, y - 4, w + 8, h + 8);
  });

  /* ---- mounting plate, seen from above: oil film under the pump ---- */
  inRegion(R.plate, (x, y, w, h) => {
    film(x + w * 0.25, y + h * 0.6, 108, 100, 0.55);
    for (const [bx, by] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) {
      dab(x + bx + 1, y + by + 2, 11, 11, "10,9,7", 0.85);
      dab(x + bx - 1, y + by - 1, 7, 7, "140,134,122", 0.9);
    }
  });

  /* ---- tyre: two soft ribs round the tread and sidewalls ---- */
  inRegion(R.tyre, (x, y, w, h) => {
    for (const v of [0.22, 0.43, 0.57, 0.78]) {
      g.fillStyle = "rgba(0,0,0,0.55)";
      g.fillRect(x, y + h * v - 2, w, 4);
      g.fillStyle = "rgba(175,170,160,0.16)";
      g.fillRect(x, y + h * v + 2, w, 3);
    }
  });
  inRegion(R.wheel, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2;
    const disc = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); };
    disc(70, "#1f1e1d");
    disc(63, "#65635d");
    disc(52, "#57554f");
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      dab(cx + Math.cos(a) * 37, cy + Math.sin(a) * 37, 12, 12, "22,20,18", 0.95);
    }
    disc(21, "#34332f");
    disc(17, "#77746c");
    disc(8, "#45433e");
    for (let i = 0; i < 500; i++) {
      const a = rand() * TAU, r = Math.sqrt(rand()) * 62;
      g.fillStyle = rand() < 0.5 ? "rgba(0,0,0,0.12)" : "rgba(235,225,205,0.08)";
      g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 2);
    }
  });

  /* ---- gauges ---- */
  const gauge = (reg, broken) => inRegion(reg, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2;
    const disc = (r, fill, dx = 0, dy = 0) => { g.fillStyle = fill; g.beginPath(); g.arc(cx + dx, cy + dy, r, 0, TAU); g.fill(); };
    g.fillStyle = "#3d3c3a";
    g.fillRect(x - 4, y - 4, w + 8, h + 8);
    disc(66, "#77746d");
    disc(58, "#33322f");
    disc(54, broken ? "#968e78" : "#b7b099");
    g.strokeStyle = "#2b2925";
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * 0.75 + (i / 20) * Math.PI * 1.5;
      const big = i % 5 === 0;
      g.lineWidth = big ? 4 : 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (big ? 37 : 43), cy + Math.sin(a) * (big ? 37 : 43));
      g.lineTo(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50);
      g.stroke();
    }
    g.fillStyle = "#2b2925";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 15px Arial, sans-serif";
    [["0", 0.75], ["4", 1.25], ["8", 1.5], ["12", 2.25]].forEach(([t, k], i) => {
      const a = i === 2 ? Math.PI * 1.5 : Math.PI * k;
      g.fillText(t, cx + Math.cos(a) * 27, cy + Math.sin(a) * 27);
    });
    g.font = "bold 12px Arial, sans-serif";
    g.fillText("BAR", cx, cy + 25);
    const na = broken ? Math.PI * 0.68 : Math.PI * 0.9;
    g.strokeStyle = "#5e2a24";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(cx - Math.cos(na) * 10, cy - Math.sin(na) * 10);
    if (broken) g.quadraticCurveTo(cx + 12, cy + 8, cx + Math.cos(na) * 40, cy + Math.sin(na) * 40);
    else g.lineTo(cx + Math.cos(na) * 45, cy + Math.sin(na) * 45);
    g.stroke();
    disc(7, "#38362f");
    if (broken) {
      for (let i = 0; i < 90; i++) {
        const a = rand() * TAU, r = between(20, 54);
        dab(cx + Math.cos(a) * r, cy + 8 + Math.sin(a) * r * 0.8, between(6, 16), between(6, 14), "70,57,42", 0.13);
      }
      // shards left standing in the bezel
      const shard = (a0, a1, am, rm) => {
        g.fillStyle = "rgba(178,190,184,0.62)";
        g.beginPath();
        g.arc(cx, cy, 55, a0, a1);
        g.lineTo(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm);
        g.closePath();
        g.fill();
      };
      shard(3.5, 4.7, 3.95, 14);
      shard(4.75, 5.5, 5.25, 34);
      shard(0.3, 1.1, 0.55, 30);
      shard(1.6, 2.1, 1.95, 38);
    } else {
      // whole glass: one soft glint
      dab(cx - 18, cy - 22, 30, 15, "232,232,220", 0.3);
    }
  });
  gauge(R.gaugeA, false);
  gauge(R.gaugeB, true);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------------- mesh building ---------------- */
const uvAt = (reg, fu, fv) => [(reg[0] + fu * reg[2]) / S, 1 - (reg[1] + fv * reg[3]) / S];

class Part {
  constructor() { this.p = []; this.uv = []; }
  tri(a, b, c, ua, ub, uc) {
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    this.uv.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud) {
    this.tri(a, b, c, ua, ub, uc);
    this.tri(a, c, d, ua, uc, ud);
  }
  mesh(name, material, crease = 38) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(toCreasedNormals(g, THREE.MathUtils.degToRad(crease)), material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  // flat polygon, counter-clockwise seen from its outside
  face(pts, reg, o = {}) {
    const n = new THREE.Vector3().subVectors(pts[1], pts[0])
      .cross(new THREE.Vector3().subVectors(pts[2], pts[0])).normalize();
    let u = o.u;
    if (!u) u = Math.abs(n.y) > 0.8 ? X.clone() : new THREE.Vector3().crossVectors(Y, n).normalize();
    const v = new THREE.Vector3().crossVectors(n, u).normalize();
    const q = pts.map((p) => [p.dot(u), p.dot(v)]);
    const lo = [0, 1].map((k) => Math.min(...q.map((e) => e[k])));
    const hi = [0, 1].map((k) => Math.max(...q.map((e) => e[k])));
    const size = [hi[0] - lo[0], hi[1] - lo[1]];
    let uvs;
    if (o.stretch) {
      uvs = q.map((e) => uvAt(reg, (e[0] - lo[0]) / size[0], 1 - (e[1] - lo[1]) / size[1]));
    } else {
      // same scale both ways, centred in the region
      const s = Math.min(900, (reg[2] - 6) / size[0], (reg[3] - 6) / size[1]);
      uvs = q.map((e) => uvAt(reg,
        0.5 + ((e[0] - lo[0] - size[0] / 2) * s) / reg[2],
        0.5 - ((e[1] - lo[1] - size[1] / 2) * s) / reg[3]));
    }
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], uvs[0], uvs[i], uvs[i + 1]);
  }

  // rings of equal length, turning counter-clockwise about the direction of travel
  loft(rings, reg, vs) {
    const n = rings[0].length;
    if (!vs) {
      let d = [0];
      for (let i = 1; i < rings.length; i++) d.push(d[i - 1] + rings[i][0].distanceTo(rings[i - 1][0]));
      vs = d.map((e) => e / d[d.length - 1]);
    }
    for (let i = 0; i < rings.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const k = (j + 1) % n;
        const a = rings[i][j], b = rings[i][k], c = rings[i + 1][k], d = rings[i + 1][j];
        const ua = uvAt(reg, j / n, vs[i]), ub = uvAt(reg, (j + 1) / n, vs[i]);
        const uc = uvAt(reg, (j + 1) / n, vs[i + 1]), ud = uvAt(reg, j / n, vs[i + 1]);
        if (a.distanceToSquared(b) < 1e-12) this.tri(a, c, d, uvAt(reg, (j + 0.5) / n, vs[i]), uc, ud);
        else if (c.distanceToSquared(d) < 1e-12) this.tri(a, b, c, ua, ub, uvAt(reg, (j + 0.5) / n, vs[i + 1]));
        else this.quad(a, b, c, d, ua, ub, uc, ud);
      }
    }
  }

  box(cx, cy, cz, sx, sy, sz, reg, skip = "", o = {}) {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    const f = {
      f: [V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)],
      b: [V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0)],
      r: [V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)],
      l: [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)],
      t: [V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)],
      u: [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)],
    };
    for (const k in f) if (!skip.includes(k)) this.face(f[k], (o.regs && o.regs[k]) || reg, o.stretch && o.stretch.includes(k) ? { stretch: true } : {});
  }

  tube(path, r, sides, reg, o = {}) {
    const rings = [];
    const dirs = [];
    for (let i = 0; i < path.length - 1; i++) dirs.push(path[i + 1].clone().sub(path[i]).normalize());
    let ref = o.ref ? o.ref.clone() : Math.abs(dirs[0].y) > 0.9 ? X.clone() : Y.clone();
    for (let i = 0; i < path.length; i++) {
      const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)];
      const t = a.clone().add(b).normalize();
      const u = ref.clone().addScaledVector(t, -ref.dot(t)).normalize();
      const v = new THREE.Vector3().crossVectors(t, u);
      const miter = Math.min(1.5, 1 / Math.max(0.3, t.dot(b)));
      const bend = new THREE.Vector3().subVectors(b, a).normalize();
      const ring = [];
      for (let j = 0; j < sides; j++) {
        const g = (j / sides) * TAU;
        const off = u.clone().multiplyScalar(Math.cos(g) * r).addScaledVector(v, Math.sin(g) * r);
        if (miter > 1.001) off.addScaledVector(bend, off.dot(bend) * (miter - 1));
        ring.push(path[i].clone().add(off));
      }
      rings.push(ring);
      ref = u;
    }
    this.loft(rings, reg);
    if (o.cap0) this.face([...rings[0]].reverse(), reg);
    if (o.cap1) this.face(rings[rings.length - 1], reg);
  }
}

// circle of n points about an axis (u x v = axis)
function circle(c, u, v, r, n, phase = 0) {
  const out = [];
  for (let j = 0; j < n; j++) {
    const a = phase + (j / n) * TAU;
    out.push(c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r));
  }
  return out;
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.18 });
  mat.name = "compressor";

  const body = new Part();

  /* ---- tank: 18 sides, domed ends, lies along X ---- */
  {
    const r = TANK.r;
    const prof = [
      [0, TANK.x0], [r * 0.82, TANK.x0 + 0.021], [r, TANK.s0],
      [r, TANK.s1], [r * 0.82, TANK.x1 - 0.021], [0, TANK.x1],
    ];
    const rings = prof.map(([rr, x]) => circle(V(x, TANK.y, 0), Y, Z, rr, 18));
    body.loft(rings, R.tank, prof.map(([, x]) => (x - TANK.x0) / (TANK.x1 - TANK.x0)));
    // the tank's picture runs x across and angle down: swap the loft's u and v
    const [tx0, ty0, tw, th] = R.tank;
    for (let i = 0; i < body.uv.length; i += 2) {
      const fu = (body.uv[i] * S - tx0) / tw;
      const fv = ((1 - body.uv[i + 1]) * S - ty0) / th;
      body.uv[i] = (tx0 + fv * tw) / S;
      body.uv[i + 1] = 1 - (ty0 + fu * th) / S;
    }
  }

  /* ---- mounting plate on top ---- */
  body.box(-0.047, 0.381, -0.005, 0.37, 0.014, 0.176, R.red, "", { regs: { t: R.plate }, stretch: "t" });

  /* ---- front foot: flat bar and rubber block ---- */
  body.box(-0.19, 0.072, 0, 0.014, 0.088, 0.07, R.red, "tu");
  body.box(-0.19, 0.015, 0, 0.056, 0.03, 0.082, R.rubber);

  /* ---- axle: a gusset each side under the tank, a short stub past it ---- */
  for (const z of [-0.084, 0.084]) {
    const at = (x, y, dz) => V(WHEEL.x + x, y, z + dz);
    const out = [at(-0.038, 0.084, 0.009), at(0.032, 0.084, 0.009), at(0.006, 0.146, 0.009), at(-0.09, 0.146, 0.009)];
    const inn = out.map((p) => p.clone().setZ(z - 0.009));
    body.face(out, R.red);
    body.face([...inn].reverse(), R.red);
    for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) body.face([inn[i], inn[j], out[j], out[i]], R.red);
  }
  body.tube([V(WHEEL.x, WHEEL.y, -WHEEL.z), V(WHEEL.x, WHEEL.y, 0.114)], 0.02, 5, R.dark);
  {
    const c0 = circle(V(WHEEL.x, WHEEL.y, 0.111), X, Y, 0.03, 8, Math.PI / 8);
    const c1 = circle(V(WHEEL.x, WHEEL.y, 0.129), X, Y, 0.03, 8, Math.PI / 8);
    body.loft([c0, c1], R.steel);
    body.face(c1, R.steel);
    body.face([...c0].reverse(), R.steel);
  }

  /* ---- pump: crankcase, finned cylinder ---- */
  const pump = new Part();
  {
    const cross = [[-0.066, 0.387], [0.066, 0.387], [0.066, 0.486], [0.038, 0.528], [-0.038, 0.528], [-0.066, 0.486]];
    const ring = (z) => cross.map(([x, y]) => V(PUMP_X + x, y, z));
    const back = ring(-0.066), front = ring(0.058);
    pump.loft([back, front], R.iron);
    pump.p.splice(0, 18); // no face under the crankcase: it sits on the plate
    pump.uv.splice(0, 12);
    pump.face(front, R.iron);
    pump.face([...back].reverse(), R.iron);
    // barrel, two fins and the head: one skin, flat under each fin, sloped on top
    const sq = (y, hx, hz) => [[hx, -hz], [-hx, -hz], [-hx, hz], [hx, hz]]
      .map(([x, z]) => V(PUMP_X + x, y, -0.008 + z));
    const core = [0.035, 0.034];
    const rings = [
      sq(0.527, ...core), sq(0.544, ...core), sq(0.544, 0.072, 0.062), sq(0.557, 0.072, 0.062),
      sq(0.576, ...core), sq(0.576, 0.072, 0.062), sq(0.589, 0.072, 0.062),
      sq(0.61, ...core), sq(0.61, 0.078, 0.067), sq(0.627, 0.078, 0.067), sq(0.652, 0.05, 0.044),
    ];
    pump.loft(rings, R.iron);
    pump.face(rings[rings.length - 1], R.iron);
  }

  /* ---- big spoked pulley ---- */
  const pulley = new Part();
  {
    const n = 14, c = V(PUMP_X, SHAFT_Y, 0);
    const at = (r, z) => circle(V(c.x, c.y, z), X, Y, r, n, Math.PI / 2);
    // triangle section: back slant, flat front face, bore
    const a = at(0.083, 0.132), b = at(0.117, 0.132), d = at(0.111, 0.104);
    pulley.loft([d, b], R.rim, [0.66, 0.34]);
    pulley.loft([b, a], R.rim, [0.34, 0.04]);
    pulley.loft([a, d], R.rim, [0.96, 0.66]);
    for (let i = 0; i < 5; i++) {
      const g = Math.PI / 2 + (i / 5) * TAU + 0.31;
      const dir = V(Math.cos(g), Math.sin(g), 0), side = V(-Math.sin(g), Math.cos(g), 0);
      const p = (r, s, z) => c.clone().addScaledVector(dir, r).addScaledVector(side, s).setZ(z);
      const r0 = 0.022, r1 = 0.09, w0 = 0.016, w1 = 0.012, zf = 0.128, zb = 0.108;
      pulley.face([p(r0, -w0, zf), p(r1, -w1, zf), p(r1, w1, zf), p(r0, w0, zf)], R.steel);
      pulley.face([p(r0, w0, zf), p(r1, w1, zf), p(r1, 0, zb), p(r0, 0, zb)], R.steel);
      pulley.face([p(r0, 0, zb), p(r1, 0, zb), p(r1, -w1, zf), p(r0, -w0, zf)], R.steel);
    }
    const h0 = circle(V(c.x, c.y, 0.057), X, Y, 0.024, 6), h1 = circle(V(c.x, c.y, 0.138), X, Y, 0.024, 6);
    pulley.loft([h0, h1], R.pipe);
    pulley.face(h1, R.dark);
  }

  /* ---- wire guard: hoop, three bars, two stays ---- */
  const guard = new Part();
  {
    const c = V(PUMP_X, SHAFT_Y, 0.158), rr = 0.135, wr = 0.0075, n = 14;
    const sec = [[wr, 0], [-wr * 0.5, wr * 0.87], [-wr * 0.5, -wr * 0.87]];
    const rings = [];
    for (let i = 0; i <= n; i++) {
      const a = Math.PI / 2 + (i / n) * TAU;
      const d = V(Math.cos(a), Math.sin(a), 0);
      rings.push(sec.map(([o, z]) => c.clone().addScaledVector(d, rr + o).addScaledVector(Z, z)));
    }
    // the section is listed reversed so the hoop faces outward
    guard.loft(rings.map((r) => [r[0], r[2], r[1]]), R.red);
    for (const dy of [-0.05, 0.052]) {
      const half = Math.sqrt(rr * rr - dy * dy) - 0.002;
      guard.tube([V(c.x - half, c.y + dy, c.z), V(c.x + half, c.y + dy, c.z)], 0.0052, 3, R.red);
    }
    guard.tube([V(c.x, c.y - rr, c.z), V(c.x, 0.34, 0.088)], 0.0075, 3, R.red);
  }

  /* ---- motor with its small pulley ---- */
  const motor = new Part();
  {
    const c = (z) => V(MOTOR.x, MOTOR.y, z);
    const at = (r, z) => circle(c(z), X, Y, r, 14, -Math.PI / 2);
    const back = at(MOTOR.r, -0.112), front = at(MOTOR.r, 0.064);
    motor.loft([back, front], R.motor);
    motor.face(front, R.motorEnd, { u: X });
    motor.face([...back].reverse(), R.motorEnd);
    motor.box(MOTOR.x + 0.008, MOTOR.y + MOTOR.r + 0.008, -0.036, 0.07, 0.034, 0.066, R.dark, "u");
    motor.tube([c(0.063), c(0.107)], 0.012, 4, R.steel);
    const p0 = circle(c(0.106), X, Y, 0.043, 8, Math.PI / 8), p1 = circle(c(0.134), X, Y, 0.043, 8, Math.PI / 8);
    motor.loft([p0, p1], R.rim);
    motor.face(p1, R.wheel);
    motor.face([...p0].reverse(), R.dark);
  }

  /* ---- manifold and the two gauges ---- */
  body.box(0.193, 0.383, 0.066, 0.036, 0.09, 0.03, R.dark, "ut");
  body.box(0.193, 0.437, 0.068, 0.11, 0.022, 0.032, R.dark);
  const gauges = [];
  for (const [name, x, reg] of [["gauge_left", 0.145, R.gaugeA], ["gauge_broken", 0.243, R.gaugeB]]) {
    const part = new Part();
    const at = (r, z) => circle(V(x, 0.437, z), X, Y, r, 10, Math.PI / 2);
    const back = at(0.035, 0.084), lip = at(0.035, 0.114);
    part.loft([back, lip], R.dark);
    part.face([...back].reverse(), R.dark);
    if (reg === R.gaugeB) {
      // glass gone: an open bezel with the dial set back inside it
      const dial = at(0.029, 0.104);
      part.loft([lip, dial], R.steel);
      part.face(dial, reg, { u: X, stretch: true });
    } else {
      part.face(lip, reg, { u: X, stretch: true });
    }
    gauges.push([name, part]);
  }

  /* ---- push handle ---- */
  const handle = new Part();
  {
    const hz = 0.092;
    const side = (z) => [V(-0.235, 0.33, z), V(-0.33, 0.392, z), V(-0.366, 0.505, z)];
    handle.tube(side(hz), 0.012, 3, R.red, { ref: Z });
    handle.tube(side(-hz), 0.012, 3, R.red, { ref: Z });
    handle.tube([V(-0.366, 0.505, -hz - 0.016), V(-0.366, 0.505, hz + 0.016)], 0.019, 6, R.rubber, { cap0: true, cap1: true });
  }

  /* ---- the one wheel left, on the far side ---- */
  const wheel = new Part();
  {
    const zc = -WHEEL.z, r = WHEEL.r, h = WHEEL.h;
    const at = (rr, z) => circle(V(WHEEL.x, WHEEL.y, zc + z), X, Y, rr, 14, -Math.PI / 2);
    const a = at(r * 0.74, -h), b = at(r, -h * 0.45), d = at(r, h);
    wheel.loft([a, b, d], R.tyre);
    wheel.face([...a].reverse(), R.wheel, { stretch: true });
    wheel.face(d, R.wheel, { u: X, stretch: true });
  }

  /* ---- assemble, then let it settle where the lost wheel was ---- */
  const root = new THREE.Group();
  root.name = "air_compressor";
  const tilt = new THREE.Group();
  const bodyMesh = body.mesh("tank", mat, 50);
  const wheelMesh = wheel.mesh("wheel", mat, 45);
  tilt.add(
    bodyMesh, pump.mesh("pump", mat), pulley.mesh("pulley", mat, 40), guard.mesh("guard", mat, 50),
    motor.mesh("motor", mat, 40), ...gauges.map(([n, p]) => p.mesh(n, mat)), handle.mesh("handle", mat, 50), wheelMesh,
  );

  // three contacts: the foot, the far wheel, the bare axle end
  const points = (mesh, keep) => {
    const a = mesh.geometry.attributes.position, out = [];
    for (let i = 0; i < a.count; i++) {
      const p = V(a.getX(i), a.getY(i), a.getZ(i));
      if (!keep || keep(p)) out.push(p);
    }
    return out;
  };
  const sets = [
    points(bodyMesh, (p) => p.x < -0.13 && p.y < 0.031),
    points(wheelMesh),
    points(bodyMesh, (p) => p.x > 0.2 && p.z > 0.11 && p.y < 0.13),
  ];
  const q = new THREE.Quaternion();
  for (let pass = 0; pass < 8; pass++) {
    const [a, b, c] = sets.map((s) => s.map((p) => p.clone().applyQuaternion(q)).reduce((m, p) => (p.y < m.y ? p : m)));
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (n.y < 0) n.negate();
    q.premultiply(new THREE.Quaternion().setFromUnitVectors(n, Y));
  }
  tilt.quaternion.copy(q);

  const yaw = new THREE.Group();
  yaw.rotation.y = THREE.MathUtils.degToRad(15);
  yaw.add(tilt);
  root.add(yaw);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root, true);
  const mid = box.getCenter(new THREE.Vector3());
  yaw.position.set(-mid.x, -box.min.y, -mid.z);
  return root;
}
