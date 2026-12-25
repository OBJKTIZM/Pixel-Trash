import * as THREE from "three";
import { toCreasedNormals, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Cordless handset in its wedge charging base. Units below are millimetres.
const MM = 0.001, SIZE = 512;
const LEAN = 18 * Math.PI / 180, SIN = Math.sin(LEAN), COS = Math.cos(LEAN);
const FLOOR_Y = 22, FLOOR_Z = -16;

// atlas regions: [canvas x, y, w, h, u0, u1, v0, v1] (v0 sits at the region's bottom)
const R = {
  front: [0, 0, 170, 490, -28, 28, -2, 160],
  back:  [172, 0, 140, 400, -28, 28, -2, 160],
  top:   [316, 0, 196, 245, -60, 60, 75, -75],
  side:  [316, 250, 58, 232, -22, 24, -2, 160],
  floor: [378, 250, 80, 170, -16, 16, 20, 88],
  wall:  [462, 250, 50, 170, 0, 8, 20, 88],
  shell: [172, 406, 140, 50, 0, 150, 0, 50],
  aerial:[172, 460, 80, 50, 0, 1, 0, 1],
  pocket:[256, 460, 56, 50, 0, 1, 0, 1],
  casing:[376, 424, 136, 88, 0, 150, 0, 50],
};
const uvIn = (r, u, v) => {
  const [x, y, w, h, u0, u1, v0, v1] = R[r];
  const a = Math.min(.995, Math.max(.005, (u - u0) / (u1 - u0)));
  const b = Math.min(.995, Math.max(.005, (v - v0) / (v1 - v0)));
  return [(x + a * w) / SIZE, 1 - (y + h - b * h) / SIZE];
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
function builder() {
  const pos = [], uv = [];
  // tri with its outward direction, so winding is never wrong
  const tri = (p, t, out) => {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
    const o = n.dot(out) < 0 ? [0, 2, 1] : [0, 1, 2];
    for (const i of o) { pos.push(p[i].x * MM, p[i].y * MM, p[i].z * MM); uv.push(...t[i]); }
  };
  const quad = (p, t, out) => {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out);
  };
  const done = (crease) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return toCreasedNormals(g, crease);
  };
  return { tri, quad, done };
}

/* ---------- handset ---------- */
const U = V(0, COS, -SIN), N = V(0, SIN, COS), X = V(1, 0, 0);
const H0 = V(0, FLOOR_Y, FLOOR_Z);
const local = (x, s, z) => H0.clone().addScaledVector(X, x).addScaledVector(U, s).addScaledVector(N, z);
const curve = (s) => 7.5 * ((s - 82) / 82) ** 2;
// s, half width, front, back
const STATIONS = [
  [0, 20.5, 8.5, -9], [6, 24.5, 11.5, -11.5], [22, 24.5, 11.5, -12.5], [54, 23, 11, -13],
  [86, 23.5, 11, -13], [120, 26, 11.5, -12.5], [149, 26, 11.5, -11.5], [158, 20, 8, -8],
];
const BW = 16;
const section = ([s, hw, f, b]) => {
  const c = curve(s);
  return [
    [-hw + 6, f + c], [hw - 6, f + c], [hw, f - 4.5 + c], [hw, b + 7 + c],
    [Math.min(BW, hw - 5), b + c], [-Math.min(BW, hw - 5), b + c], [-hw, b + 7 + c], [-hw, f - 4.5 + c],
  ].map(([x, z]) => ({ x, z, s, p: local(x, s, z) }));
};

function handset() {
  const B = builder();
  const rings = STATIONS.map(section);
  const mapF = (q) => uvIn("front", q.x, q.s);
  const mapB = (q) => uvIn("back", -q.x, q.s);
  const mapS = (sign) => (q) => uvIn("side", sign * q.z, q.s);
  const faces = [ // edge start, map, outward in local x,z
    [0, mapF, 0, 1], [1, mapF, 1, 1], [2, mapS(-1), 1, 0], [3, mapB, 1, -1],
    [4, mapB, 0, -1], [5, mapB, -1, -1], [6, mapS(1), -1, 0], [7, mapF, -1, 1],
  ];
  for (let j = 0; j < rings.length - 1; j++) {
    const a = rings[j], b = rings[j + 1];
    for (const [i, map, ox, oz] of faces) {
      if (i === 4 && (j === 2 || j === 3)) continue; // battery bay
      const q = [a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]];
      B.quad(q.map((v) => v.p), q.map(map), V(ox, 0, 0).addScaledVector(N, oz));
    }
  }
  // ends
  for (const [ring, dir] of [[rings[0], -1], [rings[rings.length - 1], 1]]) {
    const out = U.clone().multiplyScalar(dir);
    const t = (q) => uvIn("shell", q.x + 75, q.z + 25);
    for (let i = 1; i < 7; i++) B.tri([ring[0].p, ring[i].p, ring[i + 1].p], [t(ring[0]), t(ring[i]), t(ring[i + 1])], out);
  }
  // empty battery bay: walls 8 mm deep and a floor
  const D = 8;
  const deep = (q) => ({ ...q, z: q.z + D, p: local(q.x, q.s, q.z + D) });
  for (const j of [2, 3]) {
    const r0 = rings[j], r1 = rings[j + 1];
    const a = r0[4], b = r0[5], c = r1[5], d = r1[4];
    const fl = [deep(a), deep(b), deep(c), deep(d)];
    B.quad(fl.map((q) => q.p), fl.map((q) => uvIn("floor", -q.x, q.s)), N.clone().negate());
    for (const [e0, e1, side] of [[a, d, -1], [b, c, 1]]) {
      const q = [e0, e1, deep(e1), deep(e0)];
      const t = [uvIn("wall", 0, e0.s), uvIn("wall", 0, e1.s), uvIn("wall", 8, e1.s), uvIn("wall", 8, e0.s)];
      B.quad(q.map((v) => v.p), t, V(side, 0, 0));
    }
  }
  for (const [ring, dir] of [[rings[2], 1], [rings[4], -1]]) {
    const a = ring[4], b = ring[5];
    const q = [a, b, deep(b), deep(a)];
    const t = [uvIn("wall", 0, 22), uvIn("wall", 0, 50), uvIn("wall", 8, 50), uvIn("wall", 8, 22)];
    B.quad(q.map((v) => v.p), t, U.clone().multiplyScalar(dir));
  }
  return B.done(0.9);
}

/* ---------- aerial with its tip bent ---------- */
function aerial() {
  const B = builder();
  const top = curve(158);
  const path = [local(13, 156, top), local(13, 167, top), local(13.5, 183, top), local(21.5, 192.5, top - 3)];
  const radii = [7, 5.4, 5.1, 4.6], n = 7;
  const rings = path.map((p, k) => {
    const d = path[Math.min(k + 1, 3)].clone().sub(path[Math.max(k - 1, 0)]).normalize();
    const e1 = N.clone().addScaledVector(d, -N.dot(d)).normalize();
    const e2 = d.clone().cross(e1);
    return Array.from({ length: n }, (_, i) => {
      const a = i / n * Math.PI * 2;
      const o = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
      return { p: p.clone().addScaledVector(o, radii[k]), o, d };
    });
  });
  const vv = [0, .32, .7, 1];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    B.quad([rings[k][i].p, rings[k][j].p, rings[k + 1][j].p, rings[k + 1][i].p],
      [uvIn("aerial", i / n, vv[k]), uvIn("aerial", (i + 1) / n, vv[k]), uvIn("aerial", (i + 1) / n, vv[k + 1]), uvIn("aerial", i / n, vv[k + 1])],
      rings[k][i].o.clone().add(rings[k][j].o));
  }
  const end = rings[3];
  for (let i = 1; i < n - 1; i++)
    B.tri([end[0].p, end[i].p, end[i + 1].p], [uvIn("aerial", .4, .97), uvIn("aerial", .5, .97), uvIn("aerial", .6, .99)], end[0].d);
  return B.done(0.95);
}

/* ---------- wedge base with cradle ---------- */
const topY = (z) => 35 - z * 22 / 150;
const oct = (x, z0, z1, c) => [
  [-x + c, z1], [x - c, z1], [x, z1 - c], [x, z0 + c], [x - c, z0], [-x + c, z0], [-x, z0 + c], [-x, z1 - c],
];
function base() {
  const B = builder();
  const foot = oct(60, -75, 75, 11);
  const low = foot.map(([x, z]) => V(x, 0, z));
  const mid = foot.map(([x, z]) => V(x, topY(z) - 4.5, z));
  const lip = oct(55.5, -70.5, 70.5, 9.5).map(([x, z]) => V(x, topY(z), z));
  const cOut = oct(41, -50, 12, 12).map(([x, z]) => V(x, topY(z), z));
  const rimY = (z) => topY(z) + 5 + (10 - z) / 56 * 14;
  const rimOut = oct(37, -46, 8, 11).map(([x, z]) => V(x, rimY(z), z));
  // pocket: an outline around the handset, slid along its lean
  const hole = [[-19, 18.5], [19, 18.5], [27, 12], [27, -7], [20, -13.5], [-20, -13.5], [-27, -7], [-27, 12]];
  const floor = hole.map(([x, z]) => local(x, 0, z));
  const rimIn = hole.map(([x, z]) => {
    let s = 20;
    for (let k = 0; k < 8; k++) { const p = local(x, s, z); s += (rimY(p.z) - p.y) / 1.0; }
    return local(x, s, z);
  });
  const topUV = (p) => uvIn("top", p.x, p.z);
  const wallUV = (p, q) => {
    const along = Math.abs(q.x - p.x) > Math.abs(q.z - p.z);
    return (v) => uvIn("casing", (along ? v.x : v.z) + 75, v.y);
  };
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const out = V(foot[i][0] + foot[j][0], 0, foot[i][1] + foot[j][1]);
    const w = wallUV(low[i], low[j]);
    B.quad([low[i], low[j], mid[j], mid[i]], [low[i], low[j], mid[j], mid[i]].map(w), out);
    B.quad([mid[i], mid[j], lip[j], lip[i]], [mid[i], mid[j], lip[j], lip[i]].map(topUV), out.clone().setY(40));
    B.quad([lip[i], lip[j], cOut[j], cOut[i]], [lip[i], lip[j], cOut[j], cOut[i]].map(topUV), V(0, 1, 0));
    const c = V(rimOut[i].x + rimOut[j].x, 0, rimOut[i].z + rimOut[j].z + 38);
    // cradle walls: plain charcoal, mapped by their own height so nothing streaks
    const cw = [cOut[i], cOut[j], rimOut[j], rimOut[i]];
    const side = Math.abs(cOut[j].x - cOut[i].x) > Math.abs(cOut[j].z - cOut[i].z);
    B.quad(cw, cw.map((v) => uvIn("casing", (side ? v.x : v.z) + 75, 22 + v.y - topY(v.z))), c.clone().setY(30));
    B.quad([rimOut[i], rimOut[j], rimIn[j], rimIn[i]], [rimOut[i], rimOut[j], rimIn[j], rimIn[i]].map(topUV), V(0, 1, 0));
    const inward = V(-(hole[i][0] + hole[j][0]), 0, 0).addScaledVector(N, -(hole[i][1] + hole[j][1] - 5));
    const t = [uvIn("pocket", i / 8, 1), uvIn("pocket", j / 8, 1), uvIn("pocket", j / 8, 0), uvIn("pocket", i / 8, 0)];
    B.quad([rimIn[i], rimIn[j], floor[j], floor[i]], t, inward);
  }
  for (let i = 1; i < 7; i++) {
    B.tri([floor[0], floor[i], floor[i + 1]], [uvIn("pocket", .5, 0), uvIn("pocket", .6, .1), uvIn("pocket", .4, .1)], U);
    const t = (p) => uvIn("shell", p.x + 75, p.z * .3 + 25);
    B.tri([low[0], low[i], low[i + 1]], [t(low[0]), t(low[i]), t(low[i + 1])], V(0, -1, 0));
  }
  return B.done(0.72);
}

/* ---------- paint ---------- */
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  let seed = 41;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lattice = Array.from({ length: 4096 }, rnd);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
    const at = (i, j) => lattice[((i & 63) + (j & 63) * 64)];
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - sx) + at(xi + 1, yi) * sx) * (1 - sy) + (at(xi, yi + 1) * (1 - sx) + at(xi + 1, yi + 1) * sx) * sy;
  };
  const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.3 + 9, y * 2.3 + 4) * .3 + noise(x * 5.1, y * 5.1) * .15;

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const clip = (name, fn) => {
    const [x, y, w, h] = R[name];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(x, y, w, h); g.restore();
  };

  // charcoal plastic everywhere, slow unevenness and a little old yellow-brown
  g.fillStyle = "#4b4c4c";
  g.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 420; i++) {
    const tone = rnd() < .5 ? "102,102,98" : "46,47,49";
    dab(rnd() * SIZE, rnd() * SIZE, 14 + rnd() * 34, tone, .16);
  }
  for (const n of ["front", "back", "side"]) clip(n, (x, y, w, h) => {
    for (let i = 0; i < 14; i++) dab(x + rnd() * w, y + rnd() * h * .4, 30 + rnd() * 40, "112,96,66", .1);
  });

  const at = (name, u, v) => {
    const [x, y, w, h, u0, u1, v0, v1] = R[name];
    return [x + (u - u0) / (u1 - u0) * w, y + h - (v - v0) / (v1 - v0) * h];
  };
  const rrect = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  // raised or sunk plate with a soft light edge above and dark edge below
  const plate = (cx, cy, w, h, r, fill, sunk = false) => {
    g.fillStyle = sunk ? "rgba(150,150,142,.5)" : "rgba(14,13,12,.75)";
    rrect(cx - w / 2, cy - h / 2 + 2, w, h, r); g.fill();
    g.fillStyle = sunk ? "rgba(14,13,12,.75)" : "rgba(212,209,194,.7)";
    rrect(cx - w / 2, cy - h / 2 - 1.3, w, h, r); g.fill();
    g.fillStyle = fill; rrect(cx - w / 2, cy - h / 2, w, h, r); g.fill();
  };
  const text = (s, x, y, size, color, bold = true) => {
    g.fillStyle = color;
    g.font = `${bold ? "bold " : ""}${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(s, x, y);
  };

  /* handset front */
  clip("front", () => {
    const P = (x, s) => at("front", x, s);
    const K = 3;
    // face panel seam
    g.strokeStyle = "rgba(20,19,18,.6)"; g.lineWidth = 2;
    let [ax, ay] = P(-20, 155);
    rrect(ax, ay, 40 * K, (155 - 24) * K, 22); g.stroke();
    g.strokeStyle = "rgba(160,158,148,.35)"; g.lineWidth = 1;
    rrect(ax + 1.5, ay + 2, 40 * K - 3, (155 - 24) * K - 3, 21); g.stroke();
    // earpiece
    for (let i = 0; i < 4; i++) {
      const [x, y] = P(0, 152 - i * 3.2);
      plate(x, y, (i === 0 || i === 3 ? 14 : 20) * K, 3.6, 2, "#1d1c1b", true);
    }
    let [x, y] = P(0, 137);
    text("O R V A N E", x, y, 11, "rgba(190,187,172,.85)");
    // dark display with dust settled along its lower edge
    [x, y] = P(0, 122);
    plate(x, y, 37 * K, 22 * K, 8, "#2b2c2c", true);
    const sw = 32 * K, sh = 17 * K;
    const gr = g.createLinearGradient(0, y - sh / 2, 0, y + sh / 2);
    gr.addColorStop(0, "#17221f"); gr.addColorStop(.55, "#202d28"); gr.addColorStop(1, "#4a5248");
    g.fillStyle = gr; rrect(x - sw / 2, y - sh / 2, sw, sh, 4); g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 90; i++) dab(x + (rnd() - .5) * sw, y + sh / 2 - rnd() ** 2.4 * sh * .6, 2 + rnd() * 6, "140,136,114", .16);
    g.restore();
    // keys: a function row and the twelve numbers
    const key = (kx, ks, w, h, label, size, wear) => {
      const [cx, cy] = P(kx, ks);
      dab(cx, cy + 1, w * K * .85, "52,42,30", .55);
      plate(cx, cy, w * K, h * K, h * K * .45, "#b5b09d");
      for (let i = 0; i < 6; i++) dab(cx + (rnd() - .5) * w * K * .7, cy + (rnd() - .5) * h * K * .6, 5 + rnd() * 6, "134,120,90", .3);
      text(label, cx, cy + .5, size, "rgba(36,34,32,.92)");
      // rubbed away in patches
      for (let i = 0; i < wear; i++)
        dab(cx + (rnd() - .5) * size * .8, cy + (rnd() - .5) * size * .8, size * (.22 + rnd() * .22), "178,172,152", .95);
    };
    key(-13, 102.5, 11, 6.5, "TALK", 9, 2);
    key(0, 102.5, 11, 6.5, "MEM", 9, 1);
    key(13, 102.5, 11, 6.5, "END", 9, 3);
    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
    const wear = [3, 6, 2, 5, 7, 3, 2, 5, 3, 1, 6, 2];
    digits.forEach((d, i) => key(-12.6 + (i % 3) * 12.6, 89 - Math.floor(i / 3) * 12.6, 10, 8.4, d, 18, wear[i]));
    // microphone holes
    for (let i = -2; i <= 2; i++) {
      [x, y] = P(i * 3.4, 39.5);
      plate(x, y, 5, 5, 2.5, "#171615", true);
    }
    // charging contacts with their greenish crust
    for (const sx of [-10, 10]) {
      [x, y] = P(sx, 29.5);
      plate(x, y, 12 * K, 8 * K, 4, "#2a2927", true);
      plate(x, y, 9.5 * K, 5.6 * K, 2, "#8e8566");
      for (let i = 0; i < 90; i++) {
        const a = rnd() * 6.28, d = Math.sqrt(rnd());
        const px = x + Math.cos(a) * d * 14 - (sx < 0 ? 3 : -2), py = y + Math.sin(a) * d * 9 + 3;
        dab(px, py, 1.5 + rnd() * 4, rnd() < .55 ? "86,116,88" : rnd() < .6 ? "128,143,108" : "52,72,54", .75);
      }
      for (let i = 0; i < 14; i++) dab(x + (rnd() - .5) * 12, y + 10 + rnd() * 16, 2 + rnd() * 3, "88,112,86", .28);
    }
  });

  /* handset back: the opening's pale broken-off edge and the clip slots */
  clip("back", () => {
    const [x0, y0] = at("back", -16, 86), [x1, y1] = at("back", 16, 22);
    g.strokeStyle = "#8b8a82"; g.lineWidth = 7; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = "rgba(20,19,18,.55)"; g.lineWidth = 1.5; g.strokeRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
    let [x, y] = at("back", -8, 92); plate(x, y, 14, 7, 2, "#1b1a19", true);
    [x, y] = at("back", 8, 92); plate(x, y, 14, 7, 2, "#1b1a19", true);
    [x, y] = at("back", 0, 130); text("ORVANE  CL-40", x, y, 11, "rgba(172,169,156,.7)");
    [x, y] = at("back", 0, 122); text("MADE FOR HOME USE", x, y, 8, "rgba(172,169,156,.55)", false);
  });

  /* bay inside: dim, dusty, two spring tabs and a faded note */
  clip("floor", (x, y, w, h) => {
    g.fillStyle = "#302e2a"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 160; i++) dab(x + rnd() * w, y + h * (1 - rnd() ** 1.8), 4 + rnd() * 10, "128,118,96", .14);
    for (const [s, label] of [[81, "+"], [27, "−"]]) {
      const [, cy] = at("floor", 0, s);
      for (const dx of [-16, 16]) plate(x + w / 2 + dx, cy, 16, 9, 2, "#85827a");
      text(label, x + w / 2, cy, 14, "#aaa595");
    }
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-Math.PI / 2);
    text("3.6V  300mAh", 0, 0, 12, "rgba(175,168,146,.6)");
    g.restore();
  });
  clip("wall", (x, y, w, h) => {
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "#9a988e"); gr.addColorStop(.28, "#85837a"); gr.addColorStop(.36, "#45433e"); gr.addColorStop(1, "#2a2825");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  });
  clip("pocket", (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "#3a3a39"); gr.addColorStop(1, "#1f1e1d");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  });

  /* aerial: rubber sleeve with a collar */
  clip("aerial", (x, y, w, h) => {
    g.fillStyle = "#383838"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 70; i++) dab(x + rnd() * w, y + rnd() * h, 3 + rnd() * 8, rnd() < .5 ? "92,90,84" : "26,26,26", .3);
    g.fillStyle = "rgba(170,166,150,.45)"; g.fillRect(x, y + h * .66, w, 2);
    g.fillStyle = "rgba(12,12,12,.8)"; g.fillRect(x, y + h * .66 + 2, w, 3);
  });

  /* base walls: a parting seam, grime low down */
  clip("shell", (x, y, w, h) => {
    g.fillStyle = "rgba(160,158,148,.3)"; g.fillRect(x, y + h * .64, w, 1);
    g.fillStyle = "rgba(16,15,14,.65)"; g.fillRect(x, y + h * .64 + 1, w, 1.6);
    for (let i = 0; i < 90; i++) dab(x + rnd() * w, y + h - rnd() ** 2 * 12, 3 + rnd() * 8, "98,86,64", .16);
  });

  /* the base's own plastic: the handset's charcoal, only gently uneven */
  let seed2 = 7;
  const rnd2 = () => (seed2 = (seed2 * 16807) % 2147483647) / 2147483647;
  const plain = (x, y, w, h) => {
    g.fillStyle = "#4b4c4c"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 40; i++) dab(x + rnd2() * w, y + rnd2() * h, 18 + rnd2() * 30, rnd2() < .5 ? "94,95,93" : "54,55,57", .1);
  };
  /* walls: clean but for a thin line of grime in the parting seam */
  clip("casing", (x, y, w, h) => {
    plain(x, y, w, h);
    const sy = Math.round(y + h * .64);
    g.fillStyle = "rgba(160,158,148,.35)"; g.fillRect(x, sy - 1, w, 1);
    g.fillStyle = "rgba(18,17,16,.75)"; g.fillRect(x, sy, w, 2);
    for (let i = 0; i < 160; i++) dab(x + rnd2() * w, sy + 1 + rnd2() * 1.5, 1.2 + rnd2() * 2, "104,94,74", .4);
  });

  /* base top: bare plastic and its controls */
  clip("top", (x0, y0, w, h) => {
    plain(x0, y0, w, h);
    const P = (x, z) => at("top", x, z);
    let [x, y] = P(-28, 41); plate(x, y, 24, 24, 12, "#6e6d67");
    [x, y] = P(-28, 55); text("PAGE", x, y, 12, "#d0ccba");
    [x, y] = P(30, 40); plate(x, y, 14, 14, 7, "#6a3128", true);
    [x, y] = P(30, 55); text("CHARGE", x, y, 11, "#d0ccba");
    for (let i = 0; i < 4; i++) { [x, y] = P(0, 30 + i * 6); plate(x, y, 36, 4, 2, "#1d1c1b", true); }
    [x, y] = P(0, 62); text("ORVANE", x, y, 14, "#d0ccba");
  });
  // how far a point on the top lies outside the cradle's foot, in mm
  const rim = oct(41, -50, 12, 12);
  const outside = (px, pz) => {
    let near = 1e9, out = false;
    for (let i = 0; i < 8; i++) {
      const [ax, az] = rim[i], [bx, bz] = rim[(i + 1) % 8];
      const ex = bx - ax, ez = bz - az;
      const k = Math.min(1, Math.max(0, ((px - ax) * ex + (pz - az) * ez) / (ex * ex + ez * ez)));
      near = Math.min(near, Math.hypot(px - ax - ex * k, pz - az - ez * k));
      // a positive cross on any edge means the point is outside
      if (ex * (pz - az) - ez * (px - ax) > 0) out = true;
    }
    return out ? near : -near;
  };
  // grain on all the plain plastic
  const img = g.getImageData(0, 0, SIZE, SIZE), d = img.data;
  const [tx, ty, tw, th] = R.top;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    let k = (noise(x * .72, y * .72) - .5) * 15 + (rnd() - .5) * 7;
    const soft = (fbm(x * .035, y * .035) - .5) * 14;
    d[i] += k + soft; d[i + 1] += k + soft; d[i + 2] += k + soft * .85;
    if (x >= tx && x < tx + tw && y >= ty && y < ty + th) {
      // dust: a thin pale grey haze, behind the cradle and along its foot
      const mx = -60 + (x - tx) / tw * 120, mz = -75 + (y - ty) / th * 150;
      const t = Math.min(1, Math.max(0, (8 - mz) / 70));
      const back = t * t * (3 - 2 * t);
      const off = outside(mx, mz);
      const foot = off > 0 ? Math.exp(-off / 6) * (mz > 0 ? .42 : .66) : 0;
      const haze = off > 0 ? 1 - (1 - back * .66) * (1 - foot) : back * .4;
      const fine = (rnd() - .5) * 8;
      d[i] += (152 + fine - d[i]) * haze;
      d[i + 1] += (153 + fine - d[i + 1]) * haze;
      d[i + 2] += (151 + fine - d[i + 2]) * haze;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.68, metalness: 0.04 });
  const group = new THREE.Group();
  group.name = "cordless phone";
  const b = new THREE.Mesh(base(), mat);
  b.name = "base";
  const h = new THREE.Mesh(mergeGeometries([handset(), aerial()]), mat);
  h.name = "handset";
  group.add(b, h);
  return group;
}
