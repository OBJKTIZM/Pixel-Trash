// Riding mower, left to the weeds: faded grey-green body, one flat front tyre,
// torn seat, one lamp gone. One 1024 px texture painted in code.
import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TS = 1024;

/* ---------- atlas regions: [x, y, w, h] in canvas pixels ---------- */
const R = {
  bonnet: [4, 4, 288, 460], tub: [304, 4, 268, 400], nose: [584, 4, 184, 141],
  dash: [780, 4, 184, 172], back: [584, 154, 156, 90], rim: [752, 154, 90, 90],
  lens: [854, 184, 60, 60], hole: [928, 184, 60, 60], black: [976, 8, 40, 40],
  steel: [976, 60, 40, 40], fender: [584, 256, 328, 104], foam: [924, 256, 92, 80],
  board: [584, 370, 240, 160], chute: [836, 370, 180, 92], seat: [836, 476, 180, 190],
  back2: [304, 414, 200, 250], edge: [516, 540, 300, 60], deck: [4, 474, 286, 208],
  skirt: [4, 696, 1016, 80], tyre: [0, 792, 1024, 190],
};

/* ---------- geometry builder ---------- */
class Part {
  constructor() { this.t = []; }
  tri(a, b, c, ua, ub, uc) { this.t.push({ p: [a, b, c], u: [ua, ub, uc] }); }
  quad(a, b, c, d, ua, ub, uc, ud) { this.tri(a, b, c, ua, ub, uc); this.tri(a, c, d, ua, uc, ud); }
  fan(pts, uvs) { for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0], pts[i], pts[i + 1], uvs[0], uvs[i], uvs[i + 1]); }
  geometry(crease = 40) {
    const cos = Math.cos(crease * Math.PI / 180);
    const key = v => `${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`;
    const at = new Map();
    const fn = this.t.map(f => V().subVectors(f.p[1], f.p[0]).cross(V().subVectors(f.p[2], f.p[0])));
    this.t.forEach((f, i) => f.p.forEach(v => { const k = key(v); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
    const pos = [], nor = [], uv = [];
    this.t.forEach((f, i) => {
      const own = fn[i].clone().normalize();
      f.p.forEach((v, j) => {
        const n = V();
        for (const o of at.get(key(v))) if (fn[o].clone().normalize().dot(own) >= cos) n.add(fn[o]);
        n.normalize();
        pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(f.u[j][0] / TS, 1 - f.u[j][1] / TS);
      });
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}
// planar uv: a and b are 0..1 inside a region
const at = (r, a, b) => [r[0] + Math.min(1, Math.max(0, a)) * r[2], r[1] + Math.min(1, Math.max(0, b)) * r[3]];
const mid = r => at(r, .5, .5);

// box from 8 corners; faces: list of "+x","-x","+y","-y","+z","-z" to keep
function box(part, x0, x1, y0, y1, z0, z1, reg, skip = [], map) {
  const c = (x, y, z) => map ? map(V(x, y, z)) : V(x, y, z);
  const q = {
    "+x": [c(x1, y0, z1), c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, z1)],
    "-x": [c(x0, y0, z0), c(x0, y0, z1), c(x0, y1, z1), c(x0, y1, z0)],
    "+y": [c(x0, y1, z1), c(x1, y1, z1), c(x1, y1, z0), c(x0, y1, z0)],
    "-y": [c(x0, y0, z0), c(x1, y0, z0), c(x1, y0, z1), c(x0, y0, z1)],
    "+z": [c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)],
    "-z": [c(x1, y0, z0), c(x0, y0, z0), c(x0, y1, z0), c(x1, y1, z0)],
  };
  for (const k in q) {
    if (skip.includes(k)) continue;
    const r = typeof reg === "function" ? reg(k) : reg;
    part.quad(...q[k], at(r, 0, 1), at(r, 1, 1), at(r, 1, 0), at(r, 0, 0));
  }
}
// rod with n sides between two points
function rod(part, a, b, r, n, reg, capB = false) {
  const d = V().subVectors(b, a).normalize();
  const s = Math.abs(d.x) < .9 ? V(1, 0, 0) : V(0, 0, 1);
  const u = V().crossVectors(d, s).normalize(), w = V().crossVectors(d, u);
  const ring = p => Array.from({ length: n }, (_, i) => {
    const t = i / n * Math.PI * 2;
    return p.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r);
  });
  const A = ring(a), B = ring(b);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    part.quad(A[i], A[j], B[j], B[i], at(reg, i / n, 1), at(reg, (i + 1) / n, 1), at(reg, (i + 1) / n, 0), at(reg, i / n, 0));
  }
  if (capB) part.fan(B, B.map((_, i) => at(reg, .5 + .45 * Math.cos(i / n * 6.283), .5 + .45 * Math.sin(i / n * 6.283))));
}
const arc = pts => { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return s.map(v => v / s[s.length - 1]); };
// loft of cross sections along z; uv: u = z, v = way round
function loft(part, secs, reg, z0, z1, ref) {
  const v = arc(ref);
  for (let k = 0; k < secs.length - 1; k++) {
    const A = secs[k], B = secs[k + 1];
    const ua = (A.z - z0) / (z1 - z0), ub = (B.z - z0) / (z1 - z0);
    for (let i = 0; i < ref.length - 1; i++) {
      part.quad(V(...A.p[i], A.z), V(...B.p[i], B.z), V(...B.p[i + 1], B.z), V(...A.p[i + 1], A.z),
        at(reg, ua, v[i]), at(reg, ub, v[i]), at(reg, ub, v[i + 1]), at(reg, ua, v[i + 1]));
    }
  }
}

/* ---------- texture ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function hash(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647 | 0); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, s = 1) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const PAINT = 0x4b5347, RUBBER = 0x2d2c2a, SEAT = 0x403b37;

function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  let img, D;
  const begin = () => { img = g.getImageData(0, 0, TS, TS); D = img.data; };
  const end = () => g.putImageData(img, 0, 0);
  const each = (r, pad, fn) => {
    for (let y = Math.max(0, r[1] - pad); y < Math.min(TS, r[1] + r[3] + pad); y++)
      for (let x = Math.max(0, r[0] - pad); x < Math.min(TS, r[0] + r[2] + pad); x++)
        fn(x, y, x - r[0], y - r[1], (y * TS + x) * 4);
  };
  const mix = (i, c, a) => { for (let k = 0; k < 3; k++) D[i + k] += (c[k] - D[i + k]) * a; };
  // plain: fine low grain over a slow soft unevenness
  const plain = (r, col, soft = .1, fine = .075) => each(r, 4, (x, y, _a, _b, i) => {
    const slow = noise(x / 55, y / 55, 3) - .5 + (noise(x / 19, y / 19, 4) - .5) * .5;
    const f = 1 + slow * soft + (noise(x / 1.7, y / 1.7, 7) - .5) * fine;
    const c = rgb(col);
    D[i] = c[0] * f; D[i + 1] = c[1] * f * (1 + (noise(x / 80, y / 80, 9) - .5) * .02); D[i + 2] = c[2] * f; D[i + 3] = 255;
  });

  g.fillStyle = "#4b5347"; g.fillRect(0, 0, TS, TS);
  begin();
  for (const k of ["bonnet", "tub", "nose", "dash", "back", "fender", "board", "chute", "deck", "skirt", "edge"]) plain(R[k], PAINT);
  plain(R.rim, 0x767771); plain(R.lens, 0x747674, .06, .04); plain(R.hole, 0x2a2724);
  plain(R.black, 0x2a2927); plain(R.steel, 0x53534f); plain(R.foam, 0x6b6253, .06, .2);
  plain(R.seat, SEAT, .015, .08); plain(R.back2, SEAT, .015, .08); plain(R.tyre, RUBBER, .1, .1);
  end();

  // seams: a dark line with a pale lip beside it
  const seam = (pts, w = 2.5) => {
    g.lineJoin = g.lineCap = "round";
    for (const [dx, col, lw] of [[0, "rgba(24,27,20,.6)", w], [w * .8, "rgba(162,168,160,.26)", w * .7]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath();
      pts.forEach(([x, y], i) => i ? g.lineTo(x + dx, y + dx) : g.moveTo(x + dx, y + dx)); g.stroke();
    }
  };
  const round = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

  // bonnet: u to the front, v from left foot over the top to the right foot
  const bn = R.bonnet, v = arc(BON_REF);
  const vy = f => bn[1] + f * bn[3];
  for (const f of [v[2], v[5]]) seam([[bn[0] + 8, vy(f)], [bn[0] + bn[2] - 26, vy(f)]]);
  seam([[bn[0] + bn[2] - 26, vy(v[2])], [bn[0] + bn[2] - 26, vy(v[5])]]);
  for (const side of [0, 1]) {
    const cy = vy(side ? (v[5] + 1) / 2 + .012 : v[2] / 2 - .012);
    g.save(); g.translate(bn[0] + 118, cy); g.scale(side ? -1 : 1, side ? 1 : -1);
    for (let i = 0; i < 6; i++) { // engine vents, towards the dash
      const x = -92 + i * 15;
      round(x + 1.5, -25, 7, 50, 3.5, "rgba(166,172,164,.32)");
      round(x, -26, 7, 50, 3.5, "rgba(22,25,19,.82)");
    }
    round(14, -18, 98, 36, 5, "rgba(150,151,143,.85)");
    g.fillStyle = "#2f3229"; g.font = "bold 27px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("12 HP", 63, 1.5);
    g.restore();
  }
  // nose: grille under the lamps
  const n = R.nose;
  round(n[0] + 26, n[1] + 79, 134, 50, 9, "#1f211d");
  for (let i = 0; i < 5; i++) {
    round(n[0] + 32, n[1] + 84 + i * 9, 122, 4, 2, "#666a63");
    round(n[0] + 32, n[1] + 88 + i * 9, 122, 1.5, 1, "#141512");
  }
  seam([[n[0] + 22, n[1] + 76], [n[0] + 164, n[1] + 76]], 2);
  // dash: panel, one dial and a key
  const d = R.dash;
  round(d[0] + 30, d[1] + 14, 124, 58, 9, "#33352f");
  g.fillStyle = "#8a8b87"; g.beginPath(); g.arc(d[0] + 64, d[1] + 43, 19, 0, 7); g.fill();
  g.strokeStyle = "#2b2a26"; g.lineWidth = 3; g.beginPath(); g.moveTo(d[0] + 64, d[1] + 43); g.lineTo(d[0] + 75, d[1] + 33); g.stroke();
  g.fillStyle = "#767772"; g.beginPath(); g.arc(d[0] + 124, d[1] + 43, 8, 0, 7); g.fill();
  // tail panel
  const bk = R.back;
  seam([[bk[0] + 18, bk[1] + 18], [bk[0] + 136, bk[1] + 18], [bk[0] + 136, bk[1] + 62], [bk[0] + 18, bk[1] + 62], [bk[0] + 18, bk[1] + 18]], 2);
  // tub: side panel seams
  const tb = R.tub, tv = arc(TUB_REF);
  for (const f of [tv[2], tv[5]]) seam([[tb[0] + 26, tb[1] + f * tb[3]], [tb[0] + tb[2] - 24, tb[1] + f * tb[3]]]);
  // boards: raised tread strips where the feet go
  const bd = R.board;
  for (const x0 of [8, 176]) for (let i = 0; i < 7; i++) {
    round(bd[0] + x0, bd[1] + 22 + i * 18, 56, 7, 3, "rgba(28,31,23,.6)");
    round(bd[0] + x0, bd[1] + 20 + i * 18, 56, 3, 1.5, "rgba(154,160,152,.32)");
  }
  // deck top: two spindle covers and a belt guard
  const dk = R.deck;
  for (const x of [66, 220]) {
    g.lineWidth = 4; g.strokeStyle = "rgba(24,27,20,.6)"; g.beginPath(); g.arc(dk[0] + x, dk[1] + 118, 38, 0, 7); g.stroke();
    g.strokeStyle = "rgba(158,164,156,.3)"; g.lineWidth = 2; g.beginPath(); g.arc(dk[0] + x, dk[1] + 118, 34, 0, 7); g.stroke();
  }
  // rim: a pressed dish with four nuts
  const rm = mid(R.rim);
  for (const [r, col, lw] of [[37, "rgba(30,28,22,.6)", 5], [33, "rgba(178,180,174,.35)", 3], [20, "rgba(30,28,22,.45)", 4]]) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(rm[0], rm[1], r, 0, 7); g.stroke();
  }
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + .5; g.fillStyle = "#3d3b33"; g.beginPath(); g.arc(rm[0] + Math.cos(a) * 26, rm[1] + Math.sin(a) * 26, 4, 0, 7); g.fill(); }
  // lamp lens
  const ln = mid(R.lens);
  const lg = g.createRadialGradient(ln[0] - 7, ln[1] - 8, 2, ln[0], ln[1], 30);
  lg.addColorStop(0, "#8f918f"); lg.addColorStop(.7, "#6a6c6b"); lg.addColorStop(1, "#464846");
  g.fillStyle = lg; g.fillRect(R.lens[0], R.lens[1], 60, 60);
  g.strokeStyle = "rgba(60,58,50,.35)"; g.lineWidth = 2;
  for (let x = -21; x <= 21; x += 7) { g.beginPath(); g.moveTo(ln[0] + x, ln[1] - 24); g.lineTo(ln[0] + x, ln[1] + 24); g.stroke(); }
  // inside of the empty lamp: socket and two stubs of wire
  const h = mid(R.hole);
  g.fillStyle = "#65625d"; g.beginPath(); g.arc(h[0] + 3, h[1] + 4, 10, 0, 7); g.fill();
  g.fillStyle = "#1d1b19"; g.beginPath(); g.arc(h[0] + 3, h[1] + 4, 4.5, 0, 7); g.fill();
  g.strokeStyle = "#5e3c33"; g.lineWidth = 3; g.beginPath(); g.moveTo(h[0] - 2, h[1] + 8); g.quadraticCurveTo(h[0] - 14, h[1] + 14, h[0] - 9, h[1] + 24); g.stroke();
  // tyre: shoulders, grooves and angled lugs
  const ty = R.tyre, T = ty[1];
  for (const [y, hh] of [[62, 4], [124, 4]]) { round(0, T + y, TS, hh, 1, "rgba(8,8,7,.55)"); round(0, T + y + hh, TS, 2, 1, "rgba(140,138,132,.2)"); }
  const N = 18;
  for (let i = -1; i <= N; i++) {
    const x = i * TS / N;
    for (const [y0, y1] of [[66, 95], [124, 95]]) {
      for (const [dx, col, lw] of [[0, "rgba(6,6,5,.85)", 17], [13, "rgba(118,116,108,.38)", 5]]) {
        g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "butt"; g.beginPath(); g.moveTo(x + dx, T + y0); g.lineTo(x + 26 + dx, T + y1); g.stroke();
      }
    }
  }
  for (const y of [30, 160]) { round(0, T + y, TS, 3, 1, "rgba(8,8,7,.4)"); round(0, T + y + 3, TS, 2, 1, "rgba(140,138,132,.22)"); }
  // seat: stitched welt
  const sb = R.back2;
  g.setLineDash([]);
  g.lineWidth = 4; g.strokeStyle = "rgba(10,9,8,.6)"; g.beginPath(); g.roundRect(sb[0] + 26, sb[1] + 20, 148, 214, 30); g.stroke();
  g.lineWidth = 2; g.strokeStyle = "rgba(128,120,112,.35)"; g.beginPath(); g.roundRect(sb[0] + 29, sb[1] + 23, 142, 208, 28); g.stroke();
  for (const y of [86, 150]) { g.lineWidth = 4; g.strokeStyle = "rgba(10,9,8,.45)"; g.beginPath(); g.moveTo(sb[0] + 30, sb[1] + y); g.quadraticCurveTo(sb[0] + 100, sb[1] + y + 7, sb[0] + 170, sb[1] + y); g.stroke(); }

  /* ----- age, in a few places ----- */
  begin();
  // the tear: opens from the top edge down the back, dull foam inside
  const tear = (px, py) => {
    const t = (py - 2) / 132;
    if (t < -.1 || t > 1) return 99;
    const cx = 126 - t * 44 + (noise(py / 24, 1.3, 31) - .5) * 16;
    const half = t < .42 ? 13 + t * 52 : 35 * (1 - (t - .42) / .58);
    return Math.abs(px - cx) - half + (noise(px / 8, py / 8, 33) - .5) * 9;
  };
  each(R.back2, 4, (x, y, px, py, i) => {
    const dd = tear(px, py);
    if (dd < 0) {
      const f = .92 + noise(x / 5, y / 5, 34) * .14 + (noise(x / 1.6, y / 1.6, 35) - .5) * .24;
      mix(i, [108 * f, 98 * f, 83 * f], clamp(-dd));
      if (tear(px - 7, py - 6) > 0) mix(i, [36, 31, 27], .6); // shade under the upper lip
    } else if (dd < 4) mix(i, [104, 96, 86], (1 - dd / 4) * .65);
  });

  // rust: one continuous ragged film running in from an edge
  const rust = (r, dist, depth, s, str = .93) => each(r, 4, (x, y, px, py, i) => {
    const [dd, along] = dist(px, py);
    const hh = depth * (.35 + noise(along / 38, s, s) * 1.0 + noise(along / 11, s + .5, s) * .45);
    const q = dd + (noise(x / 6, y / 6, s + 1) - .5) * depth * .7 + (noise(x / 2.2, y / 2.2, s + 2) - .5) * 6;
    const a = clamp((hh - q) / (hh * .65)) * str;
    if (a <= 0) return;
    const t = noise(x / 14, y / 14, s + 3), f = 1 + (noise(x / 2, y / 2, s + 4) - .5) * .2;
    mix(i, [(77 + 10 * t) * f, (63 + 8 * t) * f, (53 + 6 * t) * f], a);
    if (noise(x / 2.4, y / 2.4, s + 5) > .76) mix(i, [56, 46, 40], a * .4);
  });
  const feet = r => (px, py) => [Math.min(py, r[3] - py), px + (py > r[3] / 2 ? 700 : 0)];
  rust(R.bonnet, feet(R.bonnet), 40, 41);
  rust(R.tub, feet(R.tub), 36, 47);
  rust(R.nose, (px, py) => [R.nose[3] - py, px], 17, 53);
  rust(R.back, (px, py) => [R.back[3] - py, px], 26, 59);
  rust(R.dash, (px, py) => [R.dash[3] - py, px], 30, 61);
  rust(R.fender, (px, py) => [Math.min(px, R.fender[2] - px), py], 46, 67);
  rust(R.fender, (px, py) => [R.fender[3] - py, px], 13, 71);
  rust(R.board, (px, py) => [Math.min(px, R.board[2] - px, py, R.board[3] - py), px + py], 10, 73);
  rust(R.edge, (px, py) => [R.edge[3] - py, px], 40, 79);
  rust(R.chute, (px, py) => [R.chute[2] - px, py], 30, 83);
  rust(R.rim, (px, py) => [Math.hypot(px - 45, py - 45) - 3, Math.atan2(py - 45, px - 45) * 30], 16, 89, .7);

  rust(R.steel, (px, py) => [R.steel[3] - py, px * 6], 14, 95, .75);
  // deck edge: paint worn back to dull steel along the lip
  each(R.skirt, 4, (x, y, px, py, i) => {
    const q = R.skirt[3] - py + (noise(x / 9, y / 9, 91) - .5) * 9;
    const f = 1 + (noise(x / 1.8, y / 1.8, 92) - .5) * .12;
    mix(i, [106 * f, 108 * f, 104 * f], clamp((34 - q) / 6));
  });
  rust(R.skirt, (px, py) => [Math.abs(py - 47), px], 11, 93, .8);
  // dry grass crust: thickest low down, fading upward, fine and crumbly
  const crust = (r, dist, depth, s) => each(r, 4, (x, y, px, py, i) => {
    const [dd, along] = dist(px, py);
    const hh = depth * (.3 + noise(along / 47, s, s) * 1.1 + noise(along / 13, s + .3, s) * .4);
    const q = dd + (noise(x / 5, y / 5, s + 1) - .5) * 16 + (noise(x / 2, y / 2, s + 2) - .5) * 10;
    const a = clamp((hh - q) / (hh * .55)) * .95;
    if (a <= 0) return;
    const f = .72 + noise(x / 2.2, y / 2.2, s + 3) * .55, t = noise(x / 16, y / 16, s + 4);
    mix(i, [(88 + 20 * t) * f, (79 + 18 * t) * f, (68 + 16 * t) * f], a);
  });
  crust(R.skirt, (px, py) => [R.skirt[3] - py, px], 38, 101);
  crust(R.deck, (px, py) => [Math.min(px, R.deck[2] - px, py * 1.6, R.deck[3] - py), px + py], 30, 107);
  crust(R.chute, (px, py) => [R.chute[2] - px, py], 40, 109);
  // dust on the tyres
  each(R.tyre, 4, (x, y, px, py, i) => {
    const k = clamp((noise(x / 60, y / 40, 111) - .3) * 1.4) * (py > 50 && py < 140 ? .3 : .16);
    mix(i, [94, 87, 77], k * (.5 + noise(x / 2.5, y / 2.5, 112)));
  });
  end();

  // a few dry blades stuck in the crust
  const rand = rng(77);
  g.lineCap = "round";
  for (let i = 0; i < 210; i++) {
    const x = R.skirt[0] + 4 + rand() * (R.skirt[2] - 8), y = R.skirt[1] + R.skirt[3] - 4 - rand() * rand() * 34;
    const a = (rand() - .5) * 1.3, l = 5 + rand() * 11;
    g.strokeStyle = rand() < .6 ? "rgba(118,108,93,.75)" : "rgba(66,58,48,.7)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, Math.min(R.skirt[1] + R.skirt[3] - 1, y + Math.sin(a) * l)); g.stroke();
  }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- cross sections ---------- */
const bonSec = (z, w, t, b = .33) => ({ z, p: [[-w, b], [-w, t - .10], [-w * .84, t - .025], [-w * .46, t], [w * .46, t], [w * .84, t - .025], [w, t - .10], [w, b]] });
const BON_REF = bonSec(0, .23, .73).p;
const TUB_REF = bonSec(0, .235, .60, .31).p;

export default function make() {
  const map = texture();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: .74, metalness: .08 });
  const thin = new THREE.MeshStandardMaterial({ map, roughness: .74, metalness: .08, side: THREE.DoubleSide });
  const rubber = new THREE.MeshStandardMaterial({ map, roughness: .9, metalness: 0 });

  const root = new THREE.Group(); root.name = "riding_mower";
  const yard = new THREE.Group(); yard.rotation.y = 15 * Math.PI / 180; root.add(yard);
  const add = (parent, part, name, m = mat, crease = 40) => {
    const mesh = new THREE.Mesh(part.geometry(crease), m);
    mesh.name = name; parent.add(mesh); return mesh;
  };

  const REAR = { r: .262, w: .215, x: .355, z: -.52, n: 16 };
  const FRONT = { r: .172, w: .13, x: .345, z: .58, n: 14 };
  REAR.y = REAR.r * Math.cos(Math.PI / REAR.n);
  FRONT.y = FRONT.r * Math.cos(Math.PI / FRONT.n);
  const SINK = .040, FLAT_Y = FRONT.y - SINK, DROP = SINK / 2;

  // body hangs from the rear axle and dips its nose onto the flat tyre
  const body = new THREE.Group();
  body.position.set(0, REAR.y, REAR.z);
  body.rotation.x = Math.atan(DROP / (FRONT.z - REAR.z));
  body.rotation.z = -Math.atan(DROP / FRONT.x); // and leans to that corner
  yard.add(body);
  const inBody = new THREE.Group(); inBody.position.set(0, -REAR.y, -REAR.z); body.add(inBody);

  /* bonnet */
  const bon = new Part();
  const bs = [bonSec(.11, .228, .762), bonSec(.42, .228, .728), bonSec(.69, .216, .672), bonSec(.80, .200, .612), bonSec(.84, .172, .572, .345)];
  loft(bon, bs, R.bonnet, .11, .84, BON_REF);
  const capUV = (r, pts, w, y0, y1, flip) => pts.map(([x, y]) => at(r, (flip ? -x : x) / (2 * w) + .5, (y1 - y) / (y1 - y0)));
  const nose = bs[4].p.slice().reverse();
  bon.fan(nose.map(p => V(...p, .84)), capUV(R.nose, nose, .172, .345, .572));
  const dp = bs[0].p;
  bon.fan(dp.map(p => V(...p, .11)), capUV(R.dash, dp, .228, .33, .762, true));
  add(inBody, bon, "bonnet", mat, 50);

  /* rear body */
  const tub = new Part();
  const ts = [bonSec(-.84, .205, .545, .325), bonSec(-.775, .235, .60, .31), bonSec(-.245, .235, .60, .31), bonSec(-.19, .222, .535, .31)];
  loft(tub, ts, R.tub, -.84, -.19, TUB_REF);
  tub.fan(ts[0].p.map(p => V(...p, -.84)), capUV(R.back, ts[0].p, .205, .325, .545, true));
  const tf = ts[3].p.slice().reverse();
  tub.fan(tf.map(p => V(...p, -.19)), capUV(R.back, tf, .222, .31, .535));
  add(inBody, tub, "rear_body", mat, 50);

  /* mudguards */
  const fen = new Part();
  for (const s of [-1, 1]) {
    const A = [12, 40, 66, 90, 116, 142, 164];
    const prof = [[.228, .305], [.452, .305], [.488, .272]];
    const pv = [0, .8, 1];
    const P = (a, [x, r]) => V(s * x, REAR.y + r * Math.sin(a * Math.PI / 180), REAR.z + r * Math.cos(a * Math.PI / 180));
    for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < 2; j++) {
      const u0 = (A[i] - 12) / 152, u1 = (A[i + 1] - 12) / 152;
      const q = [P(A[i], prof[j]), P(A[i + 1], prof[j]), P(A[i + 1], prof[j + 1]), P(A[i], prof[j + 1])];
      const u = [at(R.fender, u0, pv[j]), at(R.fender, u1, pv[j]), at(R.fender, u1, pv[j + 1]), at(R.fender, u0, pv[j + 1])];
      if (s > 0) fen.quad(q[0], q[3], q[2], q[1], u[0], u[3], u[2], u[1]);
      else fen.quad(q[0], q[1], q[2], q[3], u[0], u[1], u[2], u[3]);
    }
  }
  add(inBody, fen, "mudguards", thin, 50);

  /* floor boards, frame, bumpers */
  const fr = new Part();
  box(fr, -.315, .315, .295, .332, -.228, .29, k => k === "+y" || k === "-y" ? R.board : R.edge);
  box(fr, -.13, .13, .205, .34, -.70, .72, R.steel, ["+y"]);
  box(fr, -.27, .27, REAR.y - .025, REAR.y + .025, REAR.z - .025, REAR.z + .025, R.steel, ["+x", "-x"]);
  box(fr, -.045, .045, .12, .21, FRONT.z - .035, FRONT.z + .035, R.steel, ["+y"]);
  box(fr, -.19, .19, .298, .348, .835, .875, R.steel, ["-z"]);       // front bumper
  box(fr, -.10, .10, .29, .345, -.875, -.82, R.steel, ["+z"]);          // tow plate
  add(inBody, fr, "frame", mat, 30);

  /* lamps: one is gone and leaves its round bezel empty */
  const lamps = new Part();
  const ring = (cx, cy, r, z, n = 8) => Array.from({ length: n }, (_, i) => {
    const a = i / n * Math.PI * 2; return V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
  });
  const disc = (reg, k) => Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.2832; return at(reg, .5 + Math.cos(a) * k, .5 - Math.sin(a) * k); });
  const band = (A, B, reg) => { for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; lamps.quad(A[i], A[j], B[j], B[i], at(reg, 0, 1), at(reg, 1, 1), at(reg, 1, 0), at(reg, 0, 0)); } };
  for (const s of [-1, 1]) {
    const cx = s * .088, cy = .495;
    const back = ring(cx, cy, .058, .838), lip = ring(cx, cy, .054, .868);
    band(back, lip, R.steel);
    if (s > 0) {
      const tip = V(cx, cy, .886), uv = disc(R.lens, .48);
      for (let i = 0; i < 8; i++) lamps.tri(lip[i], lip[(i + 1) % 8], tip, uv[i], uv[(i + 1) % 8], mid(R.lens));
    } else {
      const inner = ring(cx, cy, .043, .868), deep = ring(cx, cy, .037, .842);
      band(lip, inner, R.rim);
      band(inner, deep, R.hole);
      lamps.fan(deep, disc(R.hole, .48));
    }
  }
  add(inBody, lamps, "lamps", mat, 35);

  /* seat */
  const seat = new Part();
  const pan = (z, w, t) => ({ z, p: [[-w * .94, .592], [-w, .655], [-w * .72, t], [w * .72, t], [w, .655], [w * .94, .592]] });
  const ps = [pan(-.60, .17, .682), pan(-.54, .19, .69), pan(-.34, .19, .675), pan(-.285, .155, .648)];
  const PREF = ps[1].p;
  loft(seat, ps, R.seat, -.60, -.285, PREF);
  const pf = ps[3].p.slice().reverse();
  seat.fan(pf.map(p => V(...p, -.285)), capUV(R.seat, pf, .19, .55, .70));
  seat.fan(ps[0].p.map(p => V(...p, -.60)), capUV(R.seat, ps[0].p, .19, .55, .70, true));
  // back: rounded outline, stacked bottom to top, leaning away
  const BY0 = .64, BY1 = 1.10;
  const backRing = (y, w, z, th) => [[-w * .7, th], [w * .7, th], [w, th * .25], [w * .82, -th], [-w * .82, -th], [-w, th * .25]].map(([x, dz]) => V(x, y, z + dz));
  const br = [backRing(.64, .165, -.575, .04), backRing(.76, .19, -.592, .045), backRing(1.01, .178, -.645, .038), backRing(1.085, .125, -.662, .028)];
  const buv = p => at(R.back2, p.x / .40 + .5, (BY1 - p.y) / (BY1 - BY0));
  for (let k = 0; k < br.length - 1; k++) for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, A = br[k], B = br[k + 1];
    const frontish = i === 0 || i === 1 || i === 5;
    const u = frontish ? [buv(A[i]), buv(A[j]), buv(B[j]), buv(B[i])]
      : [at(R.seat, i / 6, 1 - k / 3), at(R.seat, (i + 1) / 6, 1 - k / 3), at(R.seat, (i + 1) / 6, 1 - (k + 1) / 3), at(R.seat, i / 6, 1 - (k + 1) / 3)];
    seat.quad(A[i], A[j], B[j], B[i], ...u);
  }
  seat.fan(br[3], br[3].map(p => at(R.seat, p.x / .4 + .5, (p.z + .70) / .12)));
  // a lip of foam pushing out of the tear
  const fz = y => THREE.MathUtils.lerp(-.547, -.607, (y - .76) / .25);
  const F = [V(.018, 1.02, fz(1.02) - .004), V(-.018, .975, fz(.975)), V(-.006, .925, fz(.925)), V(.034, .972, fz(.972))];
  const top = V(.004, .965, fz(.965) + .02);
  for (let i = 0; i < 4; i++) seat.tri(F[i], F[(i + 1) % 4], top, at(R.foam, i / 4, 1), at(R.foam, (i + 1) / 4, 1), at(R.foam, .5, 0));
  add(inBody, seat, "seat", mat, 55);

  /* steering column, wheel and a gear lever */
  const st = new Part();
  const tilt = 40 * Math.PI / 180;
  const C = V(0, .972, -.045), ax = V(0, Math.cos(tilt), -Math.sin(tilt)), e1 = V(1, 0, 0), e2 = V(0, Math.sin(tilt), Math.cos(tilt));
  rod(st, V(0, .72, .165), C, .024, 4, R.black);
  const wp = (a, r, h) => C.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r).addScaledVector(ax, h);
  const RW = .152, rt = .019, MA = 12;
  const sec = a => [wp(a, RW + rt, 0), wp(a, RW - rt * .6, rt), wp(a, RW - rt * .6, -rt)];
  for (let i = 0; i < MA; i++) {
    const a = sec(i / MA * 6.2832), b = sec((i + 1) / MA * 6.2832);
    for (let j = 0; j < 3; j++) {
      const k = (j + 1) % 3;
      // counter-clockwise seen from outside the tube
      st.quad(a[j], b[j], b[k], a[k], at(R.black, i / MA, j / 3), at(R.black, (i + 1) / MA, j / 3), at(R.black, (i + 1) / MA, (j + 1) / 3), at(R.black, i / MA, (j + 1) / 3));
    }
  }
  for (const a of [Math.PI / 2 + Math.PI, Math.PI / 6, 5 * Math.PI / 6]) rod(st, C.clone(), wp(a, RW - .008, 0), .011, 3, R.black);
  const hub = Array.from({ length: 6 }, (_, i) => wp(i / 6 * 6.2832, .046, -.004));
  for (let i = 0; i < 6; i++) st.tri(hub[i], hub[(i + 1) % 6], wp(0, 0, .028), mid(R.black), mid(R.black), mid(R.black));
  add(inBody, st, "steering_wheel", mat, 50);

  const lever = new Part();
  rod(lever, V(-.175, .585, -.255), V(-.21, .775, -.22), .011, 4, R.steel);
  rod(lever, V(-.209, .767, -.2215), V(-.217, .815, -.213), .028, 5, R.black, true);
  add(inBody, lever, "lever", mat, 50);

  /* mowing deck */
  const deck = new Part();
  const O = [[-.455, -.135], [-.455, .19], [-.385, .32], [-.22, .398], [.22, .398], [.385, .32], [.455, .19], [.455, -.135], [.39, -.215], [.25, -.243], [-.25, -.243], [-.39, -.215]];
  const inset = ([x, z]) => [x * .91, (z - .075) * .89 + .075];
  const L = [O.map(([x, z]) => V(x, .066, z)), O.map(([x, z]) => V(x, .158, z)), O.map(inset).map(([x, z]) => V(x, .198, z))];
  const per = arc([...O, O[0]]);
  for (let k = 0; k < 2; k++) for (let i = 0; i < O.length; i++) {
    const j = (i + 1) % O.length, v0 = k ? .41 : 1, v1 = k ? 0 : .41;
    deck.quad(L[k][i], L[k][j], L[k + 1][j], L[k + 1][i], at(R.skirt, per[i], v0), at(R.skirt, per[i + 1], v0), at(R.skirt, per[i + 1], v1), at(R.skirt, per[i], v1));
  }
  const duv = p => at(R.deck, p.x / .91 + .5, (p.z + .242) / .637);
  deck.fan(L[2], L[2].map(duv));
  const und = L[0].slice().reverse();
  deck.fan(und, und.map(() => mid(R.steel)));
  // hangers up to the frame
  for (const s of [-1, 1]) box(deck, s * .2 - .016, s * .2 + .016, .19, .30, -.03, .07, R.steel, ["+y", "-y"]);
  add(inBody, deck, "deck", mat, 45);

  /* side chute: a sloping hood, open underneath and at the mouth */
  const ch = new Part();
  const a = [V(.43, .172, -.09), V(.43, .172, .17)], b = [V(.55, .128, -.125), V(.55, .128, .215)];
  const af = [V(.45, .075, -.09), V(.45, .075, .17)], bf = [V(.565, .07, -.125), V(.565, .07, .215)];
  const cu = (u, v) => at(R.chute, u, v);
  ch.quad(a[0], a[1], b[1], b[0], cu(0, 0), cu(0, 1), cu(1, 1), cu(1, 0));
  ch.quad(a[0], b[0], bf[0], af[0], cu(0, 0), cu(1, 0), cu(1, 1), cu(0, 1));
  ch.quad(a[1], af[1], bf[1], b[1], cu(0, 0), cu(0, 1), cu(1, 1), cu(1, 0));
  add(inBody, ch, "chute", thin, 30);

  /* front axle: rocks on its pivot, low on the flat side */
  const ax1 = new Part();
  const yl = FRONT.y, yr = FLAT_Y;
  box(ax1, -.29, .29, -.022, .022, -.022, .022, R.steel, [], p => V(p.x, p.y + (yl + yr) / 2 + p.x / (2 * FRONT.x) * (yr - yl), p.z + FRONT.z));
  add(yard, ax1, "front_axle", mat, 30);

  /* wheels */
  function wheel(W, s, cy, name, flat) {
    const t = new Part(), h = new Part();
    const n = W.n, step = Math.PI * 2 / n;
    const pt = (i, x, r) => {
      const th = i * step + step / 2;
      return V(s * x, -Math.cos(th) * r, Math.sin(th) * r);
    };
    const settle = p => {
      p.add(V(s * W.x, cy, W.z));
      if (flat && Math.hypot(p.y - cy, p.z - W.z) > W.r * .7) {
        const low = clamp((cy - p.y) / W.r), out = p.x - s * W.x;
        const belly = out * s > 0 && Math.hypot(p.y - cy, p.z - W.z) < W.r * .92 ? .066 : .024; // the sidewall bellies out most
        p.x += Math.sign(out) * Math.min(.66, low * low * 1.15) * belly;
        if (p.y < cy) p.y = Math.max(0, cy + (p.y - cy) * .83);
        p.z = W.z + (p.z - W.z) * (1 + low * .07);
      }
      return p;
    };
    const rimR = W.r * .56;
    // [across, radius, v]
    const prof = [[W.w * .34, rimR, 0], [W.w * .50, W.r * .86, 40], [W.w * .33, W.r, 64], [-W.w * .47, W.r * .97, 128]];
    const ty = R.tyre;
    for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) {
      const P = prof[k], Q = prof[k + 1];
      const A = settle(pt(i, P[0], P[1])), B = settle(pt(i + 1, P[0], P[1])), C = settle(pt(i + 1, Q[0], Q[1])), D = settle(pt(i, Q[0], Q[1]));
      const u0 = ty[0] + i / n * ty[2], u1 = ty[0] + (i + 1) / n * ty[2];
      const uv = [[u0, ty[1] + P[2]], [u1, ty[1] + P[2]], [u1, ty[1] + Q[2]], [u0, ty[1] + Q[2]]];
      if (s > 0) t.quad(A, B, C, D, ...uv);
      else t.quad(A, D, C, B, uv[0], uv[3], uv[2], uv[1]);
    }
    const ringAt = (x, r) => Array.from({ length: n }, (_, i) => settle(pt(i, x, r)));
    const circ = (reg, k) => Array.from({ length: n }, (_, i) => { const th = i * step + step / 2; return at(reg, .5 - s * Math.sin(th) * k, .5 + Math.cos(th) * k); });
    // inner wall of the tyre
    const inner = ringAt(-W.w * .47, W.r * .97);
    const iuv = inner.map((_, i) => [ty[0] + 400 + Math.cos(i * step) * 20, ty[1] + 168 + Math.sin(i * step) * 12]);
    if (s > 0) t.fan(inner, iuv); else t.fan(inner.slice().reverse(), iuv.slice().reverse());
    // pressed rim, sunk inside the tyre
    const rim = ringAt(W.w * .34, rimR), ruv = circ(R.rim, .49);
    if (s > 0) h.fan(rim.slice().reverse(), ruv.slice().reverse()); else h.fan(rim, ruv);
    // hub cap: a low six-sided boss
    const hx = s * (W.x + W.w * .34);
    const cap = Array.from({ length: 6 }, (_, i) => { const th = i * 1.0472; return V(hx, cy + Math.cos(th) * W.r * .2, W.z + Math.sin(th) * W.r * .2); });
    const tip = V(hx + s * W.w * .2, cy, W.z), su = mid(R.steel);
    for (let i = 0; i < 6; i++) {
      const A = cap[i], B = cap[(i + 1) % 6];
      if (s > 0) h.tri(A, B, tip, at(R.steel, 0, 1), at(R.steel, 1, 1), su); else h.tri(B, A, tip, at(R.steel, 1, 1), at(R.steel, 0, 1), su);
    }
    const g = new THREE.Group(); g.name = name; yard.add(g);
    add(g, t, name + "_tyre", rubber, 50);
    add(g, h, name + "_rim", mat, 30);
  }
  wheel(REAR, -1, REAR.y, "wheel_rear_left");
  wheel(REAR, 1, REAR.y, "wheel_rear_right");
  wheel(FRONT, -1, FRONT.y, "wheel_front_left");
  wheel(FRONT, 1, FLAT_Y, "wheel_front_flat", true);

  // stand it on the origin
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(root, true);
  yard.position.set(-(bb.min.x + bb.max.x) / 2, 0, -(bb.min.z + bb.max.z) / 2);
  return root;
}
