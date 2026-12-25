import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const S = 1024;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const lerp = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// texture areas [x, y, w, h]
const A = {
  top: [4, 4, 1016, 258], bot: [4, 274, 1016, 258], rim: [4, 544, 1016, 40],
  face: [4, 600, 128, 128], tread: [150, 600, 360, 90], metal: [530, 600, 220, 160], wood: [770, 600, 220, 90],
};
const uv = (a, u, v) => [(a[0] + u * a[2]) / S, 1 - (a[1] + (1 - v) * a[3]) / S];

function texture() {
  const c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d");
  const area = (a, base, grain, fn, cloudy = .035) => {
    g.save(); g.beginPath(); g.rect(a[0] - 4, a[1] - 4, a[2] + 8, a[3] + 8); g.clip();
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    // slow unevenness, then fine grain
    for (let i = 0; i < a[2] * a[3] / 500; i++) blob(a[0] + rnd() * a[2], a[1] + rnd() * a[3], 8 + rnd() * 30, rnd() < .5 ? "255,250,240" : "0,0,0", cloudy);
    for (let i = 0; i < a[2] * a[3] / 7; i++) {
      g.fillStyle = rnd() < .5 ? `rgba(255,250,235,${grain})` : `rgba(0,0,0,${grain * 1.4})`;
      g.fillRect(a[0] - 4 + rnd() * (a[2] + 8), a[1] - 4 + rnd() * (a[3] + 8), 1 + rnd() * 1.6, 1 + rnd() * 1.6);
    }
    fn && fn(...a); g.restore();
  };
  function blob(x, y, r, rgb, al) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${al})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const cloud = (cx, cy, rx, ry, rgb, n, r, al) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * 6.283, d = Math.sqrt(rnd());
      blob(cx + Math.cos(t) * rx * d, cy + Math.sin(t) * ry * d, r * (.4 + rnd()), rgb, al);
    }
  };
  const bolts = (x, y, w, h) => {
    for (const px of [-.21, .21]) for (const dx of [-.026, .026]) for (const dz of [-.019, .019]) {
      const bx = x + (px + dx + .395) / .79 * w, by = y + h / 2 + dz / .2 * h;
      g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.arc(bx, by + 1, 6, 0, 7); g.fill();
      g.fillStyle = "#6d6258"; g.beginPath(); g.arc(bx, by, 4.5, 0, 7); g.fill();
      g.fillStyle = "#3c332c"; g.fillRect(bx - 3, by - 1, 6, 2);
    }
  };
  // black grip, worn through to grey wood where feet stood
  area(A.top, "#1f1e1d", .055, (x, y, w, h) => {
    for (const [fx, fz, rx, ry] of [[.23, .54, 62, 82], [.72, .45, 54, 92]]) {
      const cx = x + fx * w, cy = y + fz * h;
      cloud(cx, cy, rx * 1.35, ry * 1.15, "88,80,68", 220, 12, .09);
      for (let k = 0; k < 6; k++) cloud(cx + (rnd() - .5) * rx * 1.1, cy + (rnd() - .5) * ry * 1.2, rx * (.3 + rnd() * .35), ry * (.2 + rnd() * .3), "112,101,85", 90, 9, .15);
      for (let i = 0; i < 90; i++) { // wood grain showing
        const t = rnd() * 6.283, d = Math.sqrt(rnd()) * .8, px = cx + Math.cos(t) * rx * d, py = cy + Math.sin(t) * ry * d, l = 8 + rnd() * 30;
        g.strokeStyle = rnd() < .6 ? "rgba(70,60,48,.35)" : "rgba(165,152,132,.2)"; g.lineWidth = 1;
        g.beginPath(); g.moveTo(px - l / 2, py); g.lineTo(px + l / 2, py + rnd() * 2 - 1); g.stroke();
      }
    }
    // pale dust lying along the edges
    const sx = w / .79;
    for (let i = 0; i < 900; i++) {
      let px = -.295 + rnd() * .59, pz = rnd() < .5 ? -.097 : .097;
      if (i % 3 == 0) { const t = (rnd() - .5) * 3.14, e = rnd() < .5 ? -1 : 1; px = e * (.295 + .096 * Math.cos(t)); pz = .096 * Math.sin(t); }
      blob(x + (px + .395) * sx, y + (.5 + pz / .2) * h, 4 + rnd() * 8, "140,130,110", .05);
    }
    bolts(x, y, w, h);
  }, 0);
  // faded dusty blue underside
  area(A.bot, "#4d5c6a", .06, (x, y, w, h) => {
    cloud(x + w * .5, y + h * .5, w * .3, h * .35, "135,143,148", 90, 30, .05);
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 92px Arial";
    g.fillStyle = "rgba(176,168,146,.6)"; g.fillText("No. 14", x + w / 2, y + h / 2);
    g.fillRect(x + w * .36, y + h * .76, w * .28, 9);
    cloud(x + w / 2, y + h / 2, 130, 45, "77,92,106", 90, 9, .2);
    cloud(x + w * .02, y + h * .5, 40, 100, "125,114,98", 120, 12, .2);
    bolts(x, y, w, h);
  });
  // seven plies round the edge
  area(A.rim, "#8a7a63", .06, (x, y, w, h) => {
    const cols = ["#4d5c6a", "#8c7a60", "#655440", "#8c7a60", "#655440", "#8c7a60", "#33302c"];
    const th = [1.7, 1, .9, .9, .9, .9, .7]; let yy = y + h;
    cols.forEach((col, i) => { const d = th[i] * h / 7; yy -= d; g.fillStyle = col; g.fillRect(x - 4, yy - (i == 6 ? 4 : 0), w + 8, d + (i == 0 || i == 6 ? 4 : 0)); });
    cloud(x + w / 2, y + h / 2, w / 2, h / 2, "40,32,24", 260, 9, .09);
  });
  area(A.face, "#827f76", .05, (x, y, w, h) => {
    const cx = x + w / 2, cy = y + h / 2;
    const disc = (r, f, dy = 0) => { g.fillStyle = f; g.beginPath(); g.arc(cx, cy + dy, r, 0, 7); g.fill(); };
    cloud(cx, cy, 55, 55, "70,68,62", 60, 12, .08);
    disc(29, "#a19e94", 2); disc(29, "#5e574b", -1); disc(27, "#777061"); // bearing recess
    disc(18, "#5c4b3e"); disc(12, "#77736b"); disc(6, "#4d3b30");
  });
  area(A.tread, "#807d74", .06, (x, y, w, h) => {
    for (let i = 0; i < 260; i++) blob(x + rnd() * w, y + h * (.5 + (rnd() - .5) * .5), 4 + rnd() * 12, "66,62,54", .09);
    g.fillStyle = "rgba(55,48,38,.25)"; g.fillRect(x - 4, y + h * .84, w + 8, 2);
    g.fillStyle = "rgba(205,202,192,.2)"; g.fillRect(x - 4, y + h * .84 + 2, w + 8, 2);
  });
  // bare grey steel under a brown rust film
  area(A.metal, "#77766f", .07, (x, y, w, h) => {
    for (let i = 0; i < 900; i++) { const v = Math.pow(rnd(), 1.7); blob(x + rnd() * w, y + h * (1 - v), 3 + rnd() * 13, rnd() < .7 ? "95,68,50" : "110,80,58", .17); }
  });
  area(A.wood, "#8a7a63", .08, (x, y, w, h) => {
    for (let i = 0; i < 70; i++) { g.fillStyle = rnd() < .5 ? "rgba(70,55,38,.3)" : "rgba(180,165,140,.2)"; g.fillRect(x + rnd() * w, y + rnd() * h, 20 + rnd() * 80, 1.5); }
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// triangle soup; each face turned away from "from"
function Part() {
  const p = [], u = [];
  const tri = (a, b, c, ua, ub, uc, out) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const v of [a, b, c]) p.push(v.x, v.y, v.z);
    u.push(...ua, ...ub, ...uc);
  };
  const quad = (a, b, c, d, t, out) => { tri(a, b, c, t[0], t[1], t[2], out); tri(a, c, d, t[0], t[2], t[3], out); };
  const geo = (crease) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
    g.computeVertexNormals();
    return toCreasedNormals(g, crease * Math.PI / 180);
  };
  return { tri, quad, geo };
}
const box = (a, x, y) => [uv(a, x[0], y[0]), uv(a, x[1], y[0]), uv(a, x[1], y[1]), uv(a, x[0], y[1])];

const H = .082; // deck underside at the middle
const kick = (x) => { const a = Math.abs(x); return a <= .235 ? 0 : a <= .295 ? (a - .235) / .06 * .012 : .012 + (a - .295) * .28; };

function deck() {
  // true half-round ends: station [x, half width]
  const end = [0, 1, 2, 3].map((k) => [.295 + .1 * Math.sin(k * Math.PI / 8), .1 * Math.cos(k * Math.PI / 8)]);
  const xs = [...end.slice().reverse().map(([x, w]) => [-x, w]), [-.235, .1], [.235, .1], ...end];
  const st = xs.map(([x, w]) => [[x, -w], [x, 0], [x, w]]);
  const tail = [-.395, 0], nose = [.395, 0];
  // the near tail corner ground to a straight slant, from the tip to the third point
  const P22 = [-end[1][0], end[1][1]];
  const on = (f) => [lerp(tail[0], P22[0], f), lerp(0, P22[1], f)];
  st[0][2] = on(1 / 3); st[1][2] = on(2 / 3);
  const C = [tail, st[0][2], st[1][2], st[2][2], st[3][2]];
  const y0 = ([x, z]) => H + kick(x) + .006 * Math.abs(z) / .1;
  const at = (s, top) => V(s[0], y0(s) + (top ? .011 : C.indexOf(s) > 0 && C.indexOf(s) < 4 ? .0035 : 0), s[1]);
  const P = Part(), up = V(0, 1, 0), dn = V(0, -1, 0);
  const t = (a, v, flip) => uv(a, (v.x + .395) / .79, flip ? .5 + v.z / .2 : .5 - v.z / .2);
  const last = st.length - 1;
  for (const top of [true, false]) {
    const a = top ? A.top : A.bot, o = top ? up : dn;
    for (let i = 0; i < last; i++) for (let j = 0; j < 2; j++) {
      const v = [st[i][j], st[i + 1][j], st[i + 1][j + 1], st[i][j + 1]].map((s) => at(s, top));
      P.quad(...v, v.map((w) => t(a, w, !top)), o);
    }
    for (const [tip, row] of [[tail, st[0]], [nose, st[last]]]) for (let j = 0; j < 2; j++) {
      const v = [at(tip, top), at(row[j], top), at(row[j + 1], top)];
      P.tri(...v, ...v.map((w) => t(a, w, !top)), o);
    }
  }
  const ring = [tail, ...st.map((s) => s[2]), nose, ...st.map((s) => s[0]).reverse()];
  const L = ring.map((s, i) => { const n = ring[(i + 1) % ring.length]; return Math.hypot(n[0] - s[0], n[1] - s[1]); });
  const total = L.reduce((a, b) => a + b);
  let len = 0;
  ring.forEach((s, i) => {
    const n = ring[(i + 1) % ring.length];
    const out = V(n[1] - s[1], 0, s[0] - n[0]);
    if (out.dot(V((s[0] + n[0]) / 2 * .2, 0, (s[1] + n[1]) / 2)) < 0) out.negate();
    P.quad(at(s), at(n), at(n, true), at(s, true), box(A.rim, [len / total, (len + L[i]) / total], [0, 1]), out);
    len += L[i];
  });
  // the two lowest plies split off along the slant, hinged inboard and drooping
  const hinge = [-.302, .045], hb = V(hinge[0], y0(hinge) - .0004, hinge[1]);
  const droop = [0, .011, .014, .01, 0];
  const sprung = C.map(([x, z], i) => (i > 0 && i < 4 ? [x - .004, z + .004] : [x, z]));
  const lo = C.map((c, i) => V(sprung[i][0], y0(c) - droop[i], sprung[i][1]));
  const hi = C.map((c, i) => V(sprung[i][0], y0(c) - droop[i] + (i > 0 && i < 4 ? .0035 : 0), sprung[i][1]));
  for (let i = 0; i < 4; i++) {
    const b = [lo[i], lo[i + 1], hb], u = [hi[i], hi[i + 1], hb];
    P.tri(...b, ...b.map((w) => t(A.bot, w, true)), dn);
    P.tri(...u, ...u.map((w) => uv(A.wood, (w.x + .4) / .12, w.z / .11)), up);
    const out = V(lo[i + 1].z - lo[i].z, 0, lo[i].x - lo[i + 1].x);
    if (out.z < 0) out.negate();
    const q = box(A.wood, [.1 + i * .2, .3 + i * .2], [.4, .55]);
    if (i == 0) P.tri(lo[0], lo[1], hi[1], q[0], q[1], q[2], out);
    else if (i == 3) P.tri(lo[3], lo[4], hi[3], q[0], q[1], q[3], out);
    else P.quad(lo[i], lo[i + 1], hi[i + 1], hi[i], q, out);
  }
  return P.geo(40);
}

// lathe round an axis parallel to z through (cx, cy)
function lathe(P, cx, cy, prof, n, ua, vs, capA, capB) {
  const pt = (k, [z, r]) => V(cx + r * Math.sin(k / n * 6.2832), cy - r * Math.cos(k / n * 6.2832), z);
  for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < n; k++) {
    const m = (k + .5) / n * 6.2832;
    P.quad(pt(k, prof[i]), pt(k + 1, prof[i]), pt(k + 1, prof[i + 1]), pt(k, prof[i + 1]),
      box(ua, [k / n, (k + 1) / n], [vs[i], vs[i + 1]]), V(Math.sin(m), -Math.cos(m), 0));
  }
  for (const [ring, cap] of [[prof[0], capA], [prof[prof.length - 1], capB]]) {
    if (!cap) continue;
    const dir = V(0, 0, cap[0]), R = ring[1];
    const t = (v) => uv(cap[1], .5 + (v.x - cx) / R * .48 * cap[0], .5 + (v.y - cy) / R * .48);
    for (let k = 1; k < n - 1; k++) { const a = pt(0, ring), b = pt(k, ring), c = pt(k + 1, ring); P.tri(a, b, c, t(a), t(b), t(c), dir); }
  }
}

const R = .034, AX = .21;

function truck(x, bare) {
  const P = Part(), s = Math.sign(x);
  const hexa = (lo, hi, v = [0, 1], floor = true) => { // lo/hi: 4 corners each
    const c = [...lo, ...hi].reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(8);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, f = [lo[i], lo[j], hi[j], hi[i]];
      P.quad(...f, box(A.metal, [i / 4, (i + 1) / 4], v), f.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(4).sub(c));
    }
    if (floor) P.quad(...lo, box(A.metal, [.2, .7], [.2, .6]), V(0, -1, 0));
  };
  const rect = (cx, y, hx, hz) => [V(cx - hx, y, -hz), V(cx + hx, y, -hz), V(cx + hx, y, hz), V(cx - hx, y, hz)];
  hexa(rect(x, H - .009, .035, .027), rect(x, H + .002, .035, .027), [.3, 1]); // base plate
  hexa(rect(x, R + .006, .011, .048), rect(x - s * .008, H - .008, .019, .019), [0, .8], false); // hanger
  lathe(P, x, R, [[-.066, .0105], [.066, .0105]], 6, A.metal, [0, .7]);
  if (bare) {
    lathe(P, x, R, [[.07, .0058], [.104, .0058]], 5, A.metal, [.1, .5], null, [1, A.metal]);
    lathe(P, x, R, [[.064, .011], [.071, .011]], 6, A.metal, [.2, .5], null, [1, A.metal]);
  }
  return P.geo(40);
}

function wheel(x, side) {
  const P = Part();
  const prof = [[.064, R], [.103, R], [.111, R - .008]].map(([z, r]) => [z * side, r]);
  lathe(P, x, R, prof, 10, A.tread, [0, .8, 1], null, [side, A.face]);
  return P.geo(50);
}

export default function make() {
  seed = 7;
  const mat = new THREE.MeshStandardMaterial({ map: texture(), roughness: .78, metalness: .12, side: THREE.DoubleSide });
  const board = new THREE.Group();
  const add = (geo, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; board.add(m); };
  add(deck(), "deck");
  add(truck(-AX, false), "truck_back");
  add(truck(AX, true), "truck_front");
  add(wheel(-AX, 1), "wheel_back_near");
  add(wheel(-AX, -1), "wheel_back_far");
  add(wheel(AX, -1), "wheel_front_far");

  // three wheels left: it tips on their diagonal until the bare axle end touches
  const a = V(-AX, 0, .088), axis = V(AX, 0, -.088).sub(a).normalize();
  const end = V(AX, R - .0058, .104);
  const q = new THREE.Quaternion();
  let lo = -.5, hi = .5;
  const yAt = (g) => end.clone().sub(a).applyQuaternion(q.setFromAxisAngle(axis, g)).y;
  const sgn = yAt(.01) < yAt(0) ? 1 : -1;
  lo = 0; hi = .5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; yAt(sgn * m) > 0 ? (lo = m) : (hi = m); }
  q.setFromAxisAngle(axis, sgn * lo);
  board.quaternion.copy(q);
  board.position.copy(a).sub(a.clone().applyQuaternion(q));

  const turn = new THREE.Group(); turn.add(board); turn.rotation.y = .3;
  turn.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(turn, true);
  turn.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  const root = new THREE.Group(); root.add(turn);
  return root;
}
