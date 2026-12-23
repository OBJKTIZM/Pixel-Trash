// Furnace clinker: a small heap of nine bubbled lumps fused on one low base. 340 x 280 x 80 mm.
// The mesh was made beforehand (rough lumps unioned, then reduced); units below are millimetres.
import * as THREE from "three";

const D = {"V":[[-15.5,0,-118.4],[-53.4,0,-113.6],[-19.7,60.8,-133.3],[-103.9,0,-130.7],[-143.3,40.1,-108.5],[-92.2,28.6,-128.3],[-46.6,42.6,-118],[-93.8,52.6,-98.8],[-133.8,0,-103.9],[34.4,15.7,-80.5],[0.4,66.9,-89],[40.9,48.3,-65.5],[53.1,0,-98.4],[101.7,48.6,-121.6],[101.2,0,-108.6],[47.3,17.8,-98.3],[57.9,63.4,-84.1],[-127.8,33.1,-79.7],[129.4,25.8,-70.1],[113.8,64.5,-36.4],[-89.7,67,-55.1],[-119.9,41.1,-54.3],[-95.9,39.1,-51.3],[-21.8,81.8,-59.8],[26.5,74.6,-27.8],[-83.4,74.2,-43.7],[128.4,9.4,-62.2],[34.4,21.2,-28.7],[59.3,59.6,-44.1],[116.2,0,-71.3],[123,3.7,-63.9],[116.5,0,-36.4],[-113.5,0,-49.2],[-48.8,75.7,-42.6],[45.1,75.1,-36.1],[109.6,58.4,-19.3],[-149.1,0,-35.5],[-172.3,37.5,-43.5],[-119,57.9,-29.8],[-161.5,40.2,-25.8],[-19.6,80,-20.1],[69,14.8,-27.1],[87.8,32.7,-19.4],[175.9,36.1,-12.9],[-63.5,49.5,-7.2],[171.6,0,-9.7],[22.7,15.9,-5.3],[-170.5,4.6,-1.1],[-152,59.5,-2.9],[85.2,12.6,-1],[26,40.9,-9.4],[80.7,50.6,10.4],[6.7,55.7,1.8],[-45.8,57.1,15],[-173.6,29,13.5],[-98.3,62.5,4.5],[136.2,56.6,28.5],[-130.9,58.2,35.9],[-8.9,51.6,23.4],[-45.4,15.9,23.6],[163,31,45],[-85.1,37.2,26.3],[-150.9,0,39.8],[-62.5,13.8,2.4],[68.1,66.6,19.8],[154.6,0,45.8],[-102.1,16.7,43.3],[31.1,75.4,38],[-105.6,68,42.3],[-9.7,13.1,23],[-80.3,42.4,48.4],[-48.8,36.3,36.4],[96.4,46.6,55],[116.7,44.9,61.8],[-106.9,0,47.2],[-26.5,16.7,59.4],[-23.1,38,77.9],[127.1,0,55.5],[-125.6,4.5,81.7],[-128.4,42.1,72.8],[-71.7,57.1,82.4],[103.3,51.1,91.9],[140.9,32.2,97.1],[19.5,19,93],[51,13.1,92.1],[131.1,0,122.8],[-123.6,38.3,95.1],[-74.3,0,114.4],[67.9,37.5,104.9],[-13.9,45.5,95.9],[-65.4,32.5,116.7],[115.5,33.7,129.3],[22.2,41.8,129],[80.4,0,109.7],[34.1,0,103.5],[-52,21.6,119.3],[-39.2,0,108.4],[-18.9,51.6,133.3],[-12.8,0,152.5]],"F":[[0,1,2],[3,4,5],[1,6,2],[5,6,3],[6,1,3],[7,6,4],[3,8,4],[6,5,4],[2,9,0],[10,11,2],[12,13,14],[12,15,13],[9,15,0],[15,12,0],[15,16,13],[15,9,16],[8,17,4],[14,13,18],[17,7,4],[13,19,18],[11,9,2],[13,16,19],[6,20,2],[8,21,17],[7,22,6],[23,24,2],[9,11,16],[7,21,22],[22,20,6],[20,25,2],[14,18,26],[17,21,7],[11,27,16],[16,28,19],[14,26,29],[29,30,31],[25,23,2],[26,31,30],[26,30,29],[8,32,21],[25,33,23],[11,10,34],[24,10,2],[19,35,18],[35,26,18],[34,10,24],[23,33,24],[32,36,21],[36,37,21],[20,22,25],[21,38,22],[27,28,16],[28,35,19],[27,11,34],[39,38,37],[33,40,24],[36,39,37],[41,42,27],[35,31,26],[31,35,43],[42,35,27],[38,21,37],[35,28,27],[22,44,25],[25,44,33],[31,43,45],[38,44,22],[24,46,34],[27,46,41],[36,47,39],[46,27,34],[39,48,38],[41,49,42],[24,50,46],[42,51,35],[52,24,40],[33,53,40],[47,54,39],[54,48,39],[50,24,52],[41,46,49],[55,44,38],[46,50,49],[44,53,33],[42,49,51],[51,56,35],[49,50,51],[56,43,35],[57,55,48],[55,38,48],[53,58,40],[53,44,59],[43,60,45],[55,61,44],[36,62,47],[62,54,47],[44,61,63],[44,63,59],[50,64,51],[60,43,56],[58,52,40],[45,60,65],[63,66,59],[61,66,63],[52,67,50],[57,68,55],[59,69,58],[53,59,58],[48,54,57],[61,55,68],[67,64,50],[66,70,59],[70,71,59],[67,72,64],[54,62,57],[72,51,64],[51,72,56],[61,68,66],[72,73,56],[62,74,66],[75,76,69],[62,66,68],[68,57,62],[58,67,52],[75,59,71],[76,58,69],[58,76,67],[69,59,75],[77,65,73],[60,56,73],[65,60,73],[74,78,66],[75,71,76],[66,79,70],[70,80,71],[78,79,66],[73,72,81],[77,73,82],[67,76,72],[83,84,76],[77,82,85],[81,82,73],[70,79,80],[78,86,79],[84,72,76],[74,87,78],[84,88,72],[71,80,76],[89,83,80],[83,76,80],[79,86,80],[90,80,86],[81,88,91],[78,87,86],[83,89,92],[88,81,72],[82,81,91],[90,89,80],[93,88,94],[87,90,86],[94,84,83],[88,84,94],[85,82,91],[89,90,95],[96,95,87],[94,83,92],[90,87,95],[88,93,91],[95,97,89],[89,97,92],[93,85,91],[96,98,95],[95,98,97],[97,98,92],[94,92,98],[77,85,93],[94,98,96],[31,45,65],[12,14,29],[74,62,36],[32,8,3],[32,3,1],[74,36,32],[96,87,74],[12,29,31],[77,93,94],[31,65,77],[31,77,94],[12,31,94],[12,94,96],[12,96,74],[12,74,32],[12,32,1],[12,1,0]],"B":[[0,-1,0,0],[0,1,0,15],[0.882,0.446,-0.156,113.268],[0.637,0.422,0.646,111.704],[0.255,0.398,0.881,106.007],[-0.213,0.397,0.893,103.507],[-0.613,0.42,0.669,103.796],[-0.867,0.444,0.225,111.196],[-0.88,0.446,-0.162,113.623],[-0.605,0.419,-0.677,109.494],[-0.108,0.394,-0.913,95.515],[0.383,0.404,-0.831,104.689],[0.655,0.423,-0.626,102.427]],"L":[{"p":[[-19.116,36.300000000000004,-52.32000000000001,64.99440000000001,43.56,54.936,1.9337518866796755],[-64.55898,55.979000000000006,-54.3474,22.864860000000004,20.735000000000003,26.890300000000003,2.45],[-24.245459999999998,42.669000000000004,-95.62570000000001,30.89358,26.983000000000004,33.0161,0.25],[23.5764,61.611000000000004,-42.379200000000004,18.09648,16.511000000000003,23.511300000000002,0.43],[-27.728820000000002,38.126,-9.4612,35.22654000000001,27.368000000000002,34.1497,0.08]],"g":0,"c":null},{"p":[[82.836,29.700000000000003,-63.220000000000006,45.878400000000006,33.660000000000004,43.164,1.4509771538576937],[53.2062,27.929000000000002,-34.422200000000004,14.89986,11.385,13.407000000000002,1.05],[96.17472000000001,36.377,-98.754,18.34074,16.72,16.8296,2.66],[106.34868,45.661,-39.9812,17.10882,16.269000000000002,17.036700000000003,2.81]],"g":0,"c":null},{"p":[[38.232,31.900000000000002,54.50000000000001,63.0828,41.580000000000005,52.974000000000004,0.9682024210357119],[3.28158,42.031000000000006,87.9848,25.944660000000002,17.039,26.7922,2.79],[9.20754,40.469,18.6935,28.440360000000002,19.635,21.9417,1.93],[88.52832000000001,46.84900000000001,67.5473,25.243740000000003,18.568,19.4674,2.05]],"g":0,"c":[0.1,0.662,0.743,81.076]},{"p":[[-118.944,28.6,-2.18,51.613200000000006,33.660000000000004,47.08800000000001,0.48542768821373006],[-112.81626000000001,43.879000000000005,27.566100000000002,19.753200000000003,22.55,23.369600000000002,1.39],[-148.06404,37.565000000000005,-35.1961,17.29998,12.639000000000001,16.7206,1.2],[-74.04264,36.685,-9.897200000000002,17.3106,13.651000000000002,21.167800000000003,1.29]],"g":1,"c":null},{"p":[[-67.968,23.1,76.30000000000001,43.9668,29.700000000000003,39.24,2.6598782225697666],[-35.05662,30.855000000000004,90.034,20.68776,17.446,21.5711,1.73],[-102.40866000000001,30.965,78.97050000000002,23.831280000000003,19.228,24.1217,2.88],[-53.76906,23.078000000000003,44.570100000000004,15.292800000000002,14.124,16.186500000000002,2.91]],"g":0,"c":null},{"p":[[123.19200000000001,25.3,15.260000000000002,43.9668,30.690000000000005,47.08800000000001,1.694328756925803],[158.52474,25.696,-4.905,17.523,15.631000000000002,16.2955,2.06],[107.65494000000001,35.266000000000005,47.7965,23.7888,15.169,17.5054,1.42],[106.77348,41.503,-8.120500000000002,22.66308,16.918000000000003,20.7754,1.38]],"g":1,"c":null},{"p":[[-97.70400000000001,20.900000000000002,-91.56,40.143600000000006,27.720000000000002,35.316,1.2115540241038212],[-70.52742,28.556000000000004,-105.49020000000002,21.40992,16.599,15.608800000000002,0.66],[-84.32280000000002,31.999000000000002,-66.22840000000001,11.384640000000001,11.110000000000001,15.1074,0.69],[-123.42564,32.923,-100.934,17.289360000000002,13.849,17.3637,0.62]],"g":0,"c":null},{"p":[[-8.496,20.900000000000002,117.72000000000001,30.585600000000003,26.730000000000004,26.487000000000002,0.24600455845985772]],"g":0,"c":null},{"p":[[108.32400000000001,22,91.56,34.4088,28.710000000000004,32.373000000000005,1.9376803599939125],[80.94564,23.969,95.41860000000001,20.4435,15.224,19.5437,3.08]],"g":0,"c":null}]};
const SIZE = 512;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(p, s) {
  const x = p[0] / s, y = p[1] / s, z = p[2] / s;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}

const planesD = (pl, p) => { let m = -1e9; for (const q of pl) m = Math.max(m, q[0] * p[0] + q[1] * p[1] + q[2] * p[2] - q[3]); return m; };
function blob(b, p) {
  const co = Math.cos(b[6]), si = Math.sin(b[6]), dx = p[0] - b[0], dy = p[1] - b[1], dz = p[2] - b[2];
  const x = (dx * co - dz * si) / b[3], y = dy / b[4], z = (dx * si + dz * co) / b[5];
  const k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / b[3], y / b[4], z / b[5]);
  return k1 ? (k0 * (k0 - 1)) / k1 : -Math.min(b[3], b[4], b[5]);
}
function lumpD(l, p) {
  let m = 1e9;
  for (const b of l.p) m = Math.min(m, blob(b, p));
  m += (noise(p, 21) - 0.5) * 11 + (noise(p, 11) - 0.5) * 3;
  if (l.c) m = Math.max(m, l.c[0] * p[0] + l.c[1] * p[1] + l.c[2] * p[2] - l.c[3]);
  return m;
}
// which lump a point belongs to, and how close the next one is (small gap = a hollow between two)
function owner(p) {
  let a = 1e9, b = 1e9, id = -1;
  for (let i = -1; i < D.L.length; i++) {
    const d = i < 0 ? planesD(D.B, p) + 1.5 : lumpD(D.L[i], p);
    if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d;
  }
  return { id, gap: b - a };
}

export default function make() {
  const V = D.V, F = D.F;
  const fn = F.map(([a, b, c]) => cross(sub(V[b], V[a]), sub(V[c], V[a])));
  const fN = fn.map(norm);
  const cent = F.map((f) => mul(add(add(V[f[0]], V[f[1]]), V[f[2]]), 1 / 3));
  const cut = D.L[2].c;
  const isBottom = F.map((f, i) => fN[i][1] < -0.9 && f.every((v) => V[v][1] === 0));
  const isCut = F.map((f, i) => !isBottom[i] && dot(fN[i], cut) > 0.985 && f.every((v) => Math.abs(dot(V[v], cut) - cut[3]) < 2.5));
  const lumpOf = F.map((f, i) => (isBottom[i] ? -1 : isCut[i] ? 2 : owner(cent[i]).id));

  // ---- shading normals: soft inside a lump, hard at real folds
  const vf = V.map(() => []);
  F.forEach((f, i) => f.forEach((v) => vf[v].push(i)));
  const cornerN = (i, v) => {
    let n = [0, 0, 0];
    for (const j of vf[v]) {
      if (isBottom[i] !== isBottom[j] || isCut[i] !== isCut[j]) continue;
      const lim = lumpOf[i] === lumpOf[j] ? 0.5 : 0.8;
      if (dot(fN[i], fN[j]) > lim) n = add(n, fn[j]);
    }
    return norm(n);
  };

  // ---- unwrap: flat-projected charts of neighbouring faces
  const edge = new Map();
  F.forEach((f, i) => { for (let k = 0; k < 3; k++) { const a = f[k], b = f[(k + 1) % 3], key = a < b ? a + "_" + b : b + "_" + a; (edge.get(key) || edge.set(key, []).get(key)).push(i); } });
  const adj = F.map(() => []);
  for (const [x, y] of edge.values()) { adj[x].push(y); adj[y].push(x); }
  const chartOf = new Int32Array(F.length).fill(-1), charts = [];
  const order = F.map((_, i) => i).sort((a, b) => Math.hypot(...fn[b]) - Math.hypot(...fn[a]));
  for (const s of order) {
    if (chartOf[s] >= 0) continue;
    const c = { faces: [s], axis: fN[s] };
    chartOf[s] = charts.length;
    for (let h = 0; h < c.faces.length; h++) for (const j of adj[c.faces[h]]) {
      if (chartOf[j] >= 0 || isBottom[j] !== isBottom[s] || isCut[j] !== isCut[s] || dot(fN[j], c.axis) < 0.6) continue;
      chartOf[j] = charts.length; c.faces.push(j);
    }
    charts.push(c);
  }
  for (const c of charts) {
    let n = [0, 0, 0];
    for (const i of c.faces) n = add(n, fn[i]);
    n = norm(n);
    const up = Math.abs(n[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0];
    c.T = norm(cross(up, n)); c.B = cross(n, c.T);
    const dens = isBottom[c.faces[0]] ? 0.3 : isCut[c.faces[0]] ? 1.9 : n[2] > -0.2 ? 1.08 : 0.9;
    c.d = dens;
    // turn the chart to its tightest box
    let best = null;
    for (let a = 0; a < 90; a += 5) {
      const co = Math.cos(a * Math.PI / 180), si = Math.sin(a * Math.PI / 180);
      const T = add(mul(c.T, co), mul(c.B, si)), B = add(mul(c.T, -si), mul(c.B, co));
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const i of c.faces) for (const v of F[i]) { const x = dot(V[v], T), y = dot(V[v], B); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const area = (x1 - x0) * (y1 - y0);
      if (!best || area < best.area) best = { area, T, B, x0, y0, w: x1 - x0, h: y1 - y0 };
    }
    if (best.h > best.w) best = { area: best.area, T: best.B, B: mul(best.T, -1), x0: best.y0, y0: -(best.x0 + best.w), w: best.h, h: best.w };
    Object.assign(c, best);
  }
  // shelf packing, as large as will fit
  const PAD = 3;
  const sorted = [...charts].sort((a, b) => b.h * b.d - a.h * a.d);
  const pack = (s) => {
    const shelves = []; let top = 0;
    for (const c of sorted) {
      const w = Math.ceil(c.w * c.d * s) + PAD * 2, h = Math.ceil(c.h * c.d * s) + PAD * 2;
      if (w > SIZE) return false;
      let sh = shelves.find((q) => q.h >= h && q.x + w <= SIZE);
      if (!sh) { if (top + h > SIZE) return false; sh = { x: 0, y: top, h }; top += h; shelves.push(sh); }
      c.px = sh.x + PAD; c.py = sh.y + PAD; sh.x += w;
    }
    return true;
  };
  let lo = 0.2, hi = 3;
  for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);
  const uvPx = F.map((f, i) => { const c = charts[chartOf[i]], s = lo * c.d; return f.map((v) => [c.px + (dot(V[v], c.T) - c.x0) * s, SIZE - (c.py + (dot(V[v], c.B) - c.y0) * s)]); });

  // ---- bubbles: balls that bite the surface, so each shows as a round pit
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const CELL = 18, grid = new Map(), bubbles = [];
  const put = (b) => {
    bubbles.push(b);
    const R = b.r * 1.4;
    for (let i = Math.floor((b.c[0] - R) / CELL); i <= Math.floor((b.c[0] + R) / CELL); i++)
      for (let j = Math.floor((b.c[1] - R) / CELL); j <= Math.floor((b.c[1] + R) / CELL); j++)
        for (let k = Math.floor((b.c[2] - R) / CELL); k <= Math.floor((b.c[2] + R) / CELL); k++) {
          const key = i + "," + j + "," + k; (grid.get(key) || grid.set(key, []).get(key)).push(b);
        }
  };
  const onFace = (i) => {
    let a = rnd(), b = rnd(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
    const [p, q, r] = F[i].map((v) => V[v]);
    return add(p, add(mul(sub(q, p), a), mul(sub(r, p), b)));
  };
  const areas = F.map((_, i) => (isBottom[i] ? 0 : Math.hypot(...fn[i]) / 2));
  const total = areas.reduce((a, b) => a + b);
  const pick = () => { let t = rnd() * total; for (let i = 0; i < F.length; i++) if ((t -= areas[i]) <= 0) return i; return 0; };
  // the broken face: big ones first, never running into each other
  const cutFaces = F.map((_, i) => i).filter((i) => isCut[i]);
  const placed = [];
  for (const [r, n] of [[14, 2], [9, 3], [6, 7], [3.8, 18], [2.3, 34]]) {
    for (let got = 0, tries = 0; got < n && tries < 600; tries++) {
      const i = cutFaces[Math.floor(rnd() * cutFaces.length)], c = onFace(i), rr = r * (0.85 + rnd() * 0.3);
      // keep a skin of solid slag round the rim
      let inside = true;
      const ex = norm(cross([0, 1, 0], cut)), ey = cross(cut, ex);
      for (let a = 0; a < 6.2; a += 0.8) {
        const q = add(c, add(mul(ex, Math.cos(a) * (rr + 3)), mul(ey, Math.sin(a) * (rr + 3))));
        if (D.L[2].p.every((b) => blob(b, q) > -1)) inside = false;
      }
      if (!inside || placed.some((o) => Math.hypot(...sub(o.c, c)) < o.r + rr + 0.9)) continue;
      const b = { c, r: rr, cut: true, ash: rnd() < 0.25 }; placed.push(b); put(b); got++;
    }
  }
  // the skins: gathered in patches, the rest left plain
  for (let n = 0, tries = 0; n < 430 && tries < 9000; tries++) {
    const i = pick(); if (isCut[i]) continue;
    const c = onFace(i), l = lumpOf[i];
    const glass = l >= 0 && D.L[l].g;
    if (noise(c, 46) < (glass ? 0.66 : 0.53)) continue;
    const r = 1.6 + Math.pow(rnd(), 2.6) * 6;
    if (placed.some((o) => Math.hypot(...sub(o.c, c)) < (o.r + r) * 0.9)) continue;
    const b = { c, r, ash: rnd() < 0.16 }; placed.push(b); put(b); n++;
  }
  for (let l = 0; l < D.L.length; l++) {
    const mine = F.map((_, i) => i).filter((i) => lumpOf[i] === l && !isCut[i] && fN[i][1] > -0.1);
    if (!mine.length) continue;
    const front = mine.reduce((a, i) => (dot(fN[i], [0, 0.6, 0.8]) > dot(fN[a], [0, 0.6, 0.8]) ? i : a));
    const hub = cent[front];
    for (let got = 0, tries = 0; got < (D.L[l].g ? 4 : 11) && tries < 600; tries++) {
      const c = onFace(mine[Math.floor(rnd() * mine.length)]);
      if (Math.hypot(...sub(c, hub)) > 24) continue;
      const r = 1.5 + Math.pow(rnd(), 2.2) * 4.5;
      if (placed.some((o) => Math.hypot(...sub(o.c, c)) < (o.r + r) * 0.9)) continue;
      const b = { c, r }; placed.push(b); put(b); got++;
    }
  }
  const near = (p) => grid.get(Math.floor(p[0] / CELL) + "," + Math.floor(p[1] / CELL) + "," + Math.floor(p[2] / CELL)) || [];

  // pull the pits a little out of round
  const warp = (p, onCut) => {
    const a = onCut ? 2.2 : 4;
    return [p[0] + (noise(p, 6) - 0.5) * a, p[1] + (noise([p[0] + 31, p[1], p[2]], 6) - 0.5) * a, p[2] + (noise([p[0], p[1] + 47, p[2]], 6) - 0.5) * a];
  };
  // melted skin that ran and set in soft folds, on the big back lump
  const ropes = (p, l) => {
    if (l !== 0 && l !== 4) return 0;
    const w = noise(p, 38) * 26 + noise(p, 13) * 5;
    const u = (l === 0 ? p[0] * 0.55 + p[2] * 0.85 : p[0] * 0.9 - p[2] * 0.3) + w;
    const fade = smooth(0.38, 0.62, noise(p, 52));
    return Math.pow(Math.abs(Math.sin(u / 4.4)), 0.6) * fade * 1.5;
  };
  const height = (p, l, onCut) => {
    let h = noise(p, 7) * (onCut ? 0.7 : 1.5) + (onCut ? 0 : noise(p, 13) * 2.2) + noise(p, 2.6) * 0.45 + (onCut ? 0 : ropes(p, l));
    const w = warp(p, onCut);
    for (const b of near(p)) {
      if (!!b.cut !== onCut) continue;
      const d = Math.hypot(w[0] - b.c[0], w[1] - b.c[1], w[2] - b.c[2]) / b.r;
      if (d < 1) h -= Math.sqrt(1 - d * d * 0.86) * b.r * 0.55 - 0.1 * b.r;
      else if (d < 1.35) h += Math.sin((d - 1) / 0.35 * Math.PI) * b.r * 0.06;
    }
    return h;
  };

  // ---- paint
  const colour = new Uint8ClampedArray(SIZE * SIZE * 4), bump = new Uint8ClampedArray(SIZE * SIZE * 4), done = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) { colour.set([78, 68, 66, 255], i * 4); bump.set([128, 128, 255, 255], i * 4); }
  const MAIN = [88, 73, 71], GREY = [76, 73, 72], PLUM = [92, 68, 70], RUST = [112, 78, 60], ASH = [156, 147, 134], GLAZE = [52, 46, 52];
  const tint = [0.45, 0.15, 0.8, 0.25, 0.9, 0.5, 0.2, 0.75, 0.55]; // per lump: grey .. purple-brown
  const shade = (p, i) => {
    const c = charts[chartOf[i]], onCut = isCut[i];
    const o = isBottom[i] ? { id: -1, gap: 99 } : owner(p);
    const l = onCut ? 2 : o.id;
    const t = clamp((l < 0 ? 0.4 : tint[l]) + (noise(p, 60) - 0.5) * 0.9);
    let col = t < 0.5 ? mix(GREY, MAIN, t * 2) : mix(MAIN, PLUM, t * 2 - 1);
    // rusty iron patches, gathered low on a few lumps
    const rusty = [1, 4, 7, 8, 0].includes(l) ? 1 : 0;
    const rm = rusty * smooth(0.5, 0.72, noise(p, 34) * 0.7 + noise(p, 9) * 0.3 + (1 - clamp(p[1] / 60)) * 0.14);
    col = mix(col, RUST, rm * 0.8);
    const glass = l >= 0 && D.L[l].g && !onCut;
    let glaze = 0;
    if (glass) {
      glaze = smooth(0.3, 0.55, noise(p, 30) * 0.7 + noise(p, 8) * 0.3 + clamp(p[1] / 80) * 0.25);
      col = mix(col, GLAZE, glaze * 0.85);
      col = mix(col, [104, 98, 108], glaze * smooth(0.6, 0.85, noise([p[0] * 2.2, p[1], p[2]], 17)) * 0.55);
    }
    let h = height(p, l, onCut);
    if (onCut) {
      col = mix([86, 74, 76], [70, 66, 69], noise(p, 22));
      // oxidised skin round the outside of the break
      let inn = -1e9;
      for (const b of D.L[2].p) inn = Math.max(inn, -blob(b, p));
      col = mix(col, RUST, 1 - smooth(2, 10, inn + (noise(p, 6) - 0.5) * 9));
    }
    // soft unevenness and fine grain
    const u = 1 + (noise(p, 26) - 0.5) * 0.2 + (noise(p, 2.4) - 0.5) * 0.15 + (noise(p, 1.1) - 0.5) * 0.09;
    col = mul(col, u);
    // bubbles
    let ashIn = 0;
    const w = warp(p, onCut);
    for (const b of near(p)) {
      if (!!b.cut !== onCut) continue;
      const d = Math.hypot(w[0] - b.c[0], w[1] - b.c[1], w[2] - b.c[2]) / b.r;
      if (d < 1.25) {
        const up = (p[1] - b.c[1]) / b.r; // the roof of a pit is in shadow, its floor catches light
        if (d < 1) {
          const inPit = 1 - smooth(0.72, 1, d);
          col = mul(col, 1 - inPit * clamp((onCut ? 0.52 : 0.22) + up * (onCut ? 0.34 : 0.24), 0.04, 0.8));
          if (b.ash) ashIn = Math.max(ashIn, inPit * smooth(0.15, -0.6, up) * 0.75);
        }
        const rim = Math.max(0, 1 - Math.abs(d - 1.02) / 0.2);
        col = mix(col, [150, 134, 128], rim * clamp(0.12 - up * 0.32) * (onCut ? 1.1 : 0.7));
      }
    }
    // pale ash lying in the hollows
    const n = fN[i];
    const hollow = onCut || isBottom[i] ? 0 : 1 - smooth(0, 13, o.gap + (noise(p, 8) - 0.5) * 12 + (noise(p, 2.5) - 0.5) * 8);
    const ash = clamp(Math.max(hollow * smooth(-0.35, 0.55, n[1]) * smooth(0.22, 0.55, noise(p, 33)) * (0.5 + noise(p, 4) * 0.9), ashIn));
    col = mix(col, mul(ASH, 0.84 + noise(p, 1.8) * 0.2 + noise(p, 6) * 0.12), ash * 0.86);
    // dirt and shade at the foot
    col = mul(col, 0.8 + 0.2 * smooth(0, 16, p[1] + (noise(p, 7) - 0.5) * 8));
    // relief as a normal map, in the chart's own directions
    const e = 0.9;
    const gx = (height(add(p, mul(c.T, e)), l, onCut) - height(add(p, mul(c.T, -e)), l, onCut)) / (2 * e);
    const gy = (height(add(p, mul(c.B, e)), l, onCut) - height(add(p, mul(c.B, -e)), l, onCut)) / (2 * e);
    const k = (1 - ash * 0.7) * (glaze ? 0.75 : 1);
    const nn = norm([-gx * k, -gy * k, 1]);
    return { col, nn };
  };
  const raster = (i, grow) => {
    const [a, b, c] = uvPx[i].map(([x, y]) => [x, y]), P = F[i].map((v) => V[v]);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - grow)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + grow));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - grow)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + grow));
    const hs = [[b, c], [c, a], [a, b]].map(([p, q]) => Math.abs(den) / (Math.hypot(p[0] - q[0], p[1] - q[1]) || 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const q = y * SIZE + x;
      let w0 = ((b[1] - c[1]) * (x + 0.5 - c[0]) + (c[0] - b[0]) * (y + 0.5 - c[1])) / den;
      let w1 = ((c[1] - a[1]) * (x + 0.5 - c[0]) + (a[0] - c[0]) * (y + 0.5 - c[1])) / den;
      let w2 = 1 - w0 - w1;
      const out = Math.max(-w0 * hs[0], -w1 * hs[1], -w2 * hs[2]);
      if (grow ? out > grow || out <= 0 || done[q] : out > 0) continue;
      const p = [0, 1, 2].map((k) => P[0][k] * w0 + P[1][k] * w1 + P[2][k] * w2);
      const s = shade(p, i);
      colour.set([s.col[0], s.col[1], s.col[2], 255], q * 4);
      bump.set([128 + s.nn[0] * 127, 128 + s.nn[1] * 127, 128 + s.nn[2] * 127, 255], q * 4);
      done[q] = 1;
    }
  };
  for (let i = 0; i < F.length; i++) raster(i, 0);
  for (let i = 0; i < F.length; i++) raster(i, 3);

  const texture = (data) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
    cv.getContext("2d").putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t;
  };
  const map = texture(colour); map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = texture(bump);

  // ---- geometry: matte faces first, then the two glazed lumps
  const gl = (i) => (lumpOf[i] >= 0 && D.L[lumpOf[i]].g ? 1 : 0);
  const pos = [], nor = [], uv = [], tan = [];
  const list = F.map((_, i) => i).sort((a, b) => gl(a) - gl(b));
  for (const i of list) F[i].forEach((v, k) => {
    const c = charts[chartOf[i]];
    const n = cornerN(i, v), T = norm(sub(c.T, mul(n, dot(c.T, n))));
    pos.push(V[v][0] / 1000, V[v][1] / 1000, V[v][2] / 1000);
    nor.push(...n);
    uv.push(uvPx[i][k][0] / SIZE, 1 - uvPx[i][k][1] / SIZE);
    tan.push(...T, dot(cross(n, T), c.B) < 0 ? -1 : 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("tangent", new THREE.Float32BufferAttribute(tan, 4));
  const matte = list.filter((i) => !gl(i)).length;
  g.addGroup(0, matte * 3, 0);
  g.addGroup(matte * 3, (F.length - matte) * 3, 1);

  const mat = new THREE.MeshStandardMaterial({ name: "clinker", map, normalMap, roughness: 0.95, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({ name: "glaze", map, normalMap, roughness: 0.27, metalness: 0.1 });
  const mesh = new THREE.Mesh(g, [mat, glass]);
  mesh.name = "cinders";
  const group = new THREE.Group();
  group.name = "cinders";
  group.add(mesh);
  return group;
}
