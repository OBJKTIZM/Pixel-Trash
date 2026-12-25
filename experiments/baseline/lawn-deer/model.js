import * as THREE from "three";

// Lawn deer, baseline. The skin (body, neck, head and legs) is one welded shape with
// free corners, fitted to the detailed deer and mirrored left to right down to the
// tops of the legs. Everything thin is a small tube. Built along +X (head), then turned.

const TEX = 1024;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V3(1, 0, 0), Z = V3(0, 0, 1);

// corners: x, y, z in tenths of a millimetre, then the detailed surface's normal in hundredths
const SKIN_V = [
  -3064, 5440, 385, -96, 12, 26, -2713, 5926, 648, -54, 67, 51, -2896, 5992, 0, -72, 69, 0, -3064, 5440, -385, -96, 11, -26,
  -2713, 5926, -648, -54, 67, -51, -2809, 5238, 875, -71, 6, 70, -2809, 5238, -875, -68, 0, -74, -2834, 4644, 441, -83, -55, 8,
  -2827, 4644, -441, -77, -60, -22, -2936, 4626, 0, -77, -64, 0, -1900, 6240, 0, 5, 100, 0, -1904, 6115, 632, 4, 89, 45,
  -1904, 6115, -632, 4, 89, -45, -2039, 5602, 1135, -9, 41, 91, -2039, 5602, -1135, -10, 40, -91, -1960, 4180, 0, -24, -97, 0,
  -2093, 4305, 578, -42, -72, -55, -1819, 4305, -578, -31, -83, 46, -880, 5945, 0, 13, 99, 0, -911, 5729, 757, 11, 71, 69,
  -911, 5729, -757, 11, 71, -69, -910, 5020, 1000, 8, 3, 100, -910, 5020, -1000, 9, 8, -99, -1000, 4175, 481, 9, -98, 17,
  -617, 4175, -481, 9, -100, -2, -900, 4080, 0, -18, -98, 0, 99, 5830, 622, -13, 87, 47, 99, 5830, -622, -13, 87, -47,
  801, 5528, 1118, -8, 44, 89, 801, 5528, -1118, -8, 44, -89, 903, 4939, 1269, -2, 5, 100, 903, 4939, -1269, -3, 5, -100,
  -944, 4516, 835, 26, -43, 87, -865, 4516, -835, 58, -20, -79, 541, 3980, 860, -42, -68, 60, 721, 3980, -860, -39, -66, -64,
  999, 3633, 0, 2, -100, 0, 1629, 6295, 555, -34, 69, 64, 1460, 6390, 0, -57, 82, 1, 1629, 6295, -555, -34, 69, -64,
  200, 5945, 0, -15, 99, -1, 1200, 3720, 489, 5, -80, -59, 1380, 3720, -489, 0, -22, 97, 2082, 6296, 680, 12, 36, 93,
  2082, 6296, -680, 12, 36, -93, 1797, 5196, 1106, 38, 8, 92, 1797, 5196, -1106, 38, 9, -92, 1875, 4013, 558, 68, -71, 19,
  2055, 4013, -558, 81, -58, -6, 2000, 3860, 0, 54, -84, 0, 1859, 3980, 860, 82, -33, 47, 2039, 3980, -860, 97, -8, -24,
  2535, 5079, 552, 80, -20, 57, 2535, 5079, -552, 80, -20, -57, 2580, 4660, 0, 91, -41, 0, 2953, 7304, 269, 19, -39, 90,
  2953, 7304, -269, 19, -39, -90, 2979, 6672, 0, 99, -10, 0, 2305, 7595, 209, -59, 57, 57, 2305, 7595, -209, -59, 57, -57,
  2000, 7140, 0, -86, 50, -1, 2709, 7576, 318, -18, 11, 98, 2709, 7576, -318, -18, 11, -98, -2726, 4040, 880, -94, -33, 8,
  -2271, 4040, -880, -84, -50, -20, -1751, 4420, 1294, 8, -7, 99, -1589, 4420, -1294, -2, -3, -100, -1069, 4040, 880, 70, -49, 52,
  -614, 4040, -880, 98, -8, -17, -1892, 3780, 466, -6, -31, -95, -1448, 3780, -466, -11, -46, 88, -1920, 3360, 1109, 5, -29, 96,
  -1460, 3360, -1109, 5, -29, -96, -1460, 3360, 820, 79, -61, 2, -1000, 3360, -820, 80, -60, -1, -2380, 3360, 820, -100, 4, 1,
  -1920, 3360, -820, -100, 4, -1, -1920, 3360, 531, 4, -26, -96, -1460, 3360, -531, 4, -26, 96, 1247, 4360, 1231, 12, -17, 98,
  1333, 4360, -1231, 12, -16, -98, 1335, 3140, 1021, 0, -14, 99, 1515, 3140, -1021, 1, -17, -98, 1640, 3140, 780, 100, -7, -3,
  1820, 3140, -780, 99, -12, 2, 1030, 3140, 780, -94, -35, 4, 1210, 3140, -780, -93, -37, 3, 1335, 3140, 539, 1, -9, -100,
  1515, 3140, -539, 2, -12, 99, 2764, 8228, 0, -38, 92, 0, 2647, 8052, 239, -65, 54, 54, 3044, 8108, 304, 14, 71, 69,
  2647, 8052, -239, -65, 54, -54, 3044, 8108, -304, 14, 71, -69, 3114, 8220, 0, 34, 94, 0, 2873, 7840, 430, -20, 13, 97,
  2873, 7840, -430, -20, 13, -97, 3467, 7928, 0, 72, 70, 2, 3412, 7906, 347, 54, 48, 70, 3412, 7906, -347, 54, 48, -70,
  3223, 7606, 420, 13, -14, 98, 3223, 7606, -420, 13, -14, -98, 3647, 7428, 242, 44, 17, 88, 3647, 7428, -242, 44, 17, -88,
  3624, 7067, 167, -20, -66, 72, 3624, 7067, -167, -20, -66, -72, 2998, 7249, 0, 60, -80, -1, 3709, 7589, 0, 75, 66, 0,
  4225, 7002, 142, 79, -13, 60, 4271, 7055, 0, 99, 15, 0, 4225, 7002, -142, 79, -13, -60, 4134, 6858, 142, 43, -67, 60,
  4134, 6858, -142, 43, -67, -60, 4096, 6799, 0, 23, -97, 0, 2444, 7747, 0, -74, 67, 0, -2480, 2280, 780, 96, -27, -1,
  -2780, 2280, 973, -13, -7, 99, -3080, 2280, 780, -100, 0, 0, -2780, 2280, 587, -12, -4, -99, -2075, 2840, 800, 73, -68, -1,
  -2421, 1860, 780, 98, 17, 0, -2590, 1860, 938, 8, -5, 100, -2759, 1860, 780, -92, -39, 0, -2590, 1860, 622, 8, -5, -100,
  -2126, 500, 780, 96, 29, 0, -2310, 500, 957, 3, -4, 100, -2494, 500, 780, -93, -36, 0, -2310, 500, 603, 3, -4, -100,
  -1800, 0, 780, 80, 61, 0, -1960, 0, 988, 48, 43, 77, -2408, 0, 929, -81, 4, 58, -2408, 0, 631, -81, 4, -58,
  -1960, 0, 572, 48, 43, -77, -2020, 2280, -780, 96, -27, 1, -2320, 2280, -973, -13, -7, -99, -2620, 2280, -780, -100, 0, 0,
  -2320, 2280, -587, -12, -4, 99, -1615, 2840, -800, 73, -68, 1, -1961, 1860, -780, 98, 17, 0, -2130, 1860, -938, 8, -5, -100,
  -2299, 1860, -780, -92, -39, 0, -2130, 1860, -622, 8, -5, 100, -1666, 500, -780, 96, 29, 0, -1850, 500, -957, 3, -4, -100,
  -2034, 500, -780, -93, -36, 0, -1850, 500, -603, 3, -4, 100, -1340, 0, -780, 80, 61, 0, -1500, 0, -988, 48, 43, -77,
  -1948, 0, -929, -81, 4, -58, -1948, 0, -631, -81, 4, 58, -1500, 0, -572, 48, 43, 77, 1889, 2120, -780, 99, -15, 0,
  1600, 2120, -1021, 4, -13, -99, 1311, 2120, -780, -99, -12, 0, 1600, 2120, -539, 4, -13, 99, 1719, 1780, -780, 97, -24, 0,
  1550, 1780, -938, -2, -15, -99, 1381, 1780, -780, -100, -10, 0, 1550, 1780, -622, -2, -15, 99, 1774, 500, -780, 96, 27, 2,
  1590, 500, -957, -10, -11, -99, 1406, 500, -780, -95, -32, 0, 1590, 500, -603, -10, -11, 99, 2120, 0, -780, 80, 61, 0,
  1965, 0, -988, 49, 43, -76, 1531, 0, -929, -80, 1, -59, 1531, 0, -631, -80, 1, 59, 1965, 0, -572, 49, 43, 76,
  1725, 2360, 770, 90, 16, -40, 1500, 2570, 1051, 34, 16, 93, 1137, 2120, 943, -94, 2, 34, 1137, 1750, 597, -72, 3, -70,
  1500, 2000, 489, 1, 7, -100,
];
const SKIN_F = [
  0, 1, 2, 3, 2, 4, 0, 5, 1, 3, 4, 6, 0, 7, 5, 3, 6, 8, 0, 9, 7, 3, 8, 9, 2, 1, 10, 2, 10, 4,
  1, 11, 10, 4, 10, 12, 1, 13, 11, 4, 12, 14, 1, 5, 13, 4, 14, 6, 7, 9, 15, 8, 15, 9, 7, 15, 16, 8, 17, 15,
  10, 11, 18, 10, 18, 12, 11, 19, 18, 12, 18, 20, 11, 13, 19, 12, 20, 14, 13, 21, 19, 14, 20, 22, 16, 15, 23, 17, 24, 15,
  15, 25, 23, 15, 24, 25, 19, 26, 18, 20, 18, 27, 19, 28, 26, 20, 27, 29, 19, 21, 28, 20, 29, 22, 21, 30, 28, 22, 29, 31,
  21, 32, 30, 22, 31, 33, 32, 34, 30, 33, 31, 35, 32, 23, 34, 33, 35, 24, 25, 36, 23, 25, 24, 36, 26, 37, 38, 27, 38, 39,
  26, 38, 40, 27, 40, 38, 26, 28, 37, 27, 39, 29, 23, 36, 41, 24, 42, 36, 37, 28, 43, 39, 44, 29, 28, 30, 45, 29, 46, 31,
  28, 45, 43, 29, 44, 46, 41, 36, 47, 42, 48, 36, 36, 49, 47, 36, 48, 49, 45, 50, 47, 46, 48, 51, 45, 47, 52, 46, 53, 48,
  47, 49, 54, 48, 54, 49, 47, 54, 52, 48, 53, 54, 45, 52, 55, 46, 56, 53, 52, 54, 57, 53, 57, 54, 38, 37, 58, 38, 59, 39,
  38, 58, 60, 38, 60, 59, 37, 43, 61, 39, 62, 44, 37, 61, 58, 39, 59, 62, 45, 55, 43, 46, 44, 56, 43, 55, 61, 44, 62, 56,
  52, 57, 55, 53, 56, 57, 13, 5, 63, 14, 64, 6, 63, 65, 13, 64, 14, 66, 21, 13, 65, 22, 66, 14, 32, 21, 65, 33, 66, 22,
  65, 67, 32, 66, 33, 68, 23, 32, 67, 24, 68, 33, 67, 69, 23, 68, 24, 70, 16, 23, 69, 17, 70, 24, 69, 63, 16, 70, 17, 64,
  7, 16, 63, 8, 64, 17, 5, 7, 63, 6, 64, 8, 67, 65, 71, 68, 72, 66, 67, 71, 73, 68, 74, 72, 65, 63, 71, 66, 72, 64,
  63, 75, 71, 64, 72, 76, 63, 69, 77, 64, 78, 70, 63, 77, 75, 64, 76, 78, 69, 67, 77, 70, 78, 68, 67, 73, 77, 68, 78, 74,
  34, 79, 30, 35, 31, 80, 45, 30, 79, 46, 80, 31, 50, 45, 79, 51, 80, 46, 50, 41, 47, 51, 48, 42, 23, 41, 34, 24, 35, 42,
  50, 79, 81, 51, 82, 80, 50, 81, 83, 51, 84, 82, 79, 34, 81, 80, 82, 35, 34, 85, 81, 35, 82, 86, 34, 41, 87, 35, 88, 42,
  34, 87, 85, 35, 86, 88, 41, 50, 87, 42, 88, 51, 50, 83, 87, 51, 88, 84, 2, 9, 0, 2, 3, 9, 89, 90, 91, 89, 93, 92,
  89, 91, 94, 89, 94, 93, 90, 95, 91, 92, 93, 96, 90, 61, 95, 92, 96, 62, 94, 91, 97, 94, 97, 93, 91, 98, 97, 93, 97, 99,
  91, 95, 100, 93, 101, 96, 91, 100, 98, 93, 99, 101, 95, 61, 100, 96, 101, 62, 61, 55, 100, 62, 101, 56, 97, 98, 102, 97, 103, 99,
  98, 100, 102, 99, 103, 101, 100, 55, 102, 101, 103, 56, 55, 104, 102, 56, 103, 105, 55, 106, 104, 56, 105, 106, 97, 102, 107, 97, 107, 103,
  102, 108, 109, 103, 109, 110, 102, 104, 111, 103, 112, 105, 104, 106, 113, 105, 113, 106, 104, 113, 111, 105, 112, 113, 89, 114, 90, 89, 92, 114,
  109, 108, 111, 109, 112, 110, 58, 90, 114, 59, 114, 92, 58, 61, 90, 59, 92, 62, 55, 57, 106, 56, 106, 57, 26, 40, 18, 27, 18, 40,
  107, 102, 109, 107, 109, 103, 60, 58, 114, 60, 114, 59, 108, 102, 111, 110, 112, 103, 109, 111, 113, 109, 113, 112, 73, 71, 119, 71, 116, 119,
  119, 116, 115, 77, 73, 119, 77, 119, 118, 119, 115, 118, 71, 75, 116, 75, 117, 116, 75, 77, 118, 75, 118, 117, 115, 116, 121, 115, 121, 120,
  116, 117, 122, 116, 122, 121, 117, 118, 122, 118, 123, 122, 118, 115, 123, 115, 120, 123, 120, 121, 125, 120, 125, 124, 121, 122, 126, 121, 126, 125,
  122, 123, 126, 123, 127, 126, 123, 120, 127, 120, 124, 127, 124, 125, 129, 124, 129, 128, 125, 130, 129, 125, 126, 130, 126, 131, 130, 126, 127, 131,
  127, 132, 131, 127, 124, 132, 124, 128, 132, 128, 129, 130, 128, 130, 131, 128, 131, 132, 74, 137, 72, 72, 137, 134, 137, 133, 134, 78, 137, 74,
  78, 136, 137, 137, 136, 133, 72, 134, 76, 76, 134, 135, 76, 136, 78, 76, 135, 136, 133, 139, 134, 133, 138, 139, 134, 140, 135, 134, 139, 140,
  135, 140, 136, 136, 140, 141, 136, 141, 133, 133, 141, 138, 138, 143, 139, 138, 142, 143, 139, 144, 140, 139, 143, 144, 140, 144, 141, 141, 144, 145,
  141, 145, 138, 138, 145, 142, 142, 147, 143, 142, 146, 147, 143, 147, 148, 143, 148, 144, 144, 148, 149, 144, 149, 145, 145, 149, 150, 145, 150, 142,
  142, 150, 146, 146, 148, 147, 146, 149, 148, 146, 150, 149, 84, 152, 82, 84, 151, 152, 82, 153, 86, 82, 152, 153, 86, 153, 88, 88, 153, 154,
  88, 154, 84, 84, 154, 151, 151, 155, 152, 152, 155, 156, 152, 156, 153, 153, 156, 157, 153, 158, 154, 153, 157, 158, 154, 155, 151, 154, 158, 155,
  155, 160, 156, 155, 159, 160, 156, 161, 157, 156, 160, 161, 157, 161, 158, 158, 161, 162, 158, 162, 155, 155, 162, 159, 159, 164, 160, 159, 163, 164,
  160, 164, 165, 160, 165, 161, 161, 165, 166, 161, 166, 162, 162, 166, 167, 162, 167, 159, 159, 167, 163, 163, 165, 164, 163, 166, 165, 163, 167, 166,
  83, 169, 168, 83, 81, 169, 81, 170, 169, 81, 85, 170, 85, 171, 170, 85, 87, 171, 87, 172, 171, 87, 83, 172, 83, 168, 172,
];
const EDGE = [168, 169, 170, 171, 172];                       // the snapped leg's broken edge
const BREAK = { x: 0.140, z: 0.077, y: [0.236, 0.257, 0.212, 0.175, 0.200] };

// ---------------------------------------------------------------- mesh builder
const P = [];               // welded positions
let F = [];                 // faces {v:[a,b,c], tag, sm, mesh, n?}
const add = (p) => P.push(p.clone()) - 1;
const tri = (a, b, c, tag, mesh = "deer", sm = tag) => F.push({ v: [a, b, c], tag, mesh, sm });
const quad = (a, b, c, d, tag, mesh, sm) => {
  if (P[a].distanceTo(P[c]) <= P[b].distanceTo(P[d])) { tri(a, b, c, tag, mesh, sm); tri(a, c, d, tag, mesh, sm); }
  else { tri(a, b, d, tag, mesh, sm); tri(b, c, d, tag, mesh, sm); }
};
const ring = (c, e1, e2, r1, r2, n, turn = 0) => Array.from({ length: n }, (_, j) => {
  const a = (j / n) * Math.PI * 2 + turn;
  return add(c.clone().addScaledVector(e1, r1 * Math.cos(a)).addScaledVector(e2, r2 * Math.sin(a)));
});
const band = (A, B, tag, mesh, sm) => {
  const n = A.length;
  for (let j = 0; j < n; j++) quad(A[j], A[(j + 1) % n], B[(j + 1) % n], B[j], tag, mesh, sm);
};
const cap = (R, end, tag, mesh, sm) => {
  for (let k = 1; k < R.length - 1; k++) end ? tri(R[0], R[k], R[k + 1], tag, mesh, sm) : tri(R[0], R[k + 1], R[k], tag, mesh, sm);
};
// a radius of 0 at the end makes a point; radii are grown so that 3 or 4 sides look as wide as the round tube
const GROW = { 3: 1.2, 4: 1.1 };
function tube(pts, radii, n, tag, mesh, sm, opts = {}) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    if (radii[i] === 0) continue;
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(t.z) > 0.9 ? X : Z;
    const e1 = ref.clone().cross(t).normalize(), e2 = t.clone().cross(e1).normalize();
    rings.push(ring(pts[i], e1, e2, radii[i] * GROW[n], radii[i] * GROW[n], n, opts.turn));
  }
  for (let i = 0; i < rings.length - 1; i++) band(rings[i], rings[i + 1], tag, mesh, sm);
  const last = rings[rings.length - 1];
  if (radii[radii.length - 1] === 0) {
    const tip = add(pts[pts.length - 1]);
    for (let j = 0; j < n; j++) tri(last[j], last[(j + 1) % n], tip, tag, mesh, sm);
  } else if (opts.capEnd) cap(last, true, opts.capTag || tag, mesh, sm + "end");
  if (opts.capStart) cap(rings[0], false, tag, mesh, sm + "start");
  return rings;
}

// ---------------------------------------------------------------- parts
function skin() {
  const n = [];
  for (let i = 0; i < SKIN_V.length; i += 6) {
    const [x, y, z, a, b, c] = SKIN_V.slice(i, i + 6);
    add(V3(x / 1e4, y / 1e4, z / 1e4)); n.push(V3(a, b, c).normalize());
  }
  for (let i = 0; i < SKIN_F.length; i += 3) {
    const v = SKIN_F.slice(i, i + 3);
    const c = v.reduce((s, k) => s.add(P[k]), V3(0, 0, 0)).divideScalar(3);
    const sole = v.every((k) => P[k].y === 0);
    const face = c.x > 0.255 && c.y > 0.72;
    F.push({ v, tag: face ? "head" : "skin", mesh: "deer", sm: "skin", n: sole ? v.map(() => V3(0, -1, 0)) : v.map((k) => n[k].clone()) });
  }
  // inside of the snapped leg: a dark hollow narrowing onto the rod
  const top = add(V3(0.140, 0.315, 0.078));
  for (let j = 0; j < 5; j++) tri(EDGE[j], EDGE[(j + 1) % 5], top, "cavity");
}

function ear(side) {   // a leaf folded along its middle, one skin each way
  const base = V3(0.270, 0.815, 0.031 * side), tip = V3(0.214, 0.893, 0.128 * side);
  const up = tip.clone().sub(base), len = up.length(); up.normalize();
  const face = V3(0.85, 0.15, 0.4 * side).normalize();   // the cup looks forward
  face.addScaledVector(up, -face.dot(up)).normalize();
  const wide = up.clone().cross(face).normalize();
  const at = (t, w, d) => add(base.clone().addScaledVector(up, len * t).addScaledVector(wide, w).addScaledVector(face, d));
  const o = [at(-0.16, 0, -0.018), at(0.36, 0.033, 0.005), at(0.74, 0.021, 0.003), at(1, 0, -0.002), at(0.74, -0.021, 0.003), at(0.36, -0.033, 0.005)];
  const flip = wide.clone().cross(up).dot(face) < 0;
  for (const [a, b, c] of [[0, 1, 3], [1, 2, 3], [0, 3, 5], [3, 4, 5]]) for (const back of [false, true]) {
    const t = [o[a], o[b], o[c]];
    if (back !== flip) t.reverse();
    tri(...t, back ? "ear" : "earIn", "deer", (back ? "earB" : "earF") + side);
  }
}

function antlers() {
  tube([V3(0.292, 0.803, 0.017), V3(0.276, 0.872, 0.052), V3(0.270, 0.928, 0.089), V3(0.290, 0.970, 0.096), V3(0.326, 1.000, 0.083)],
    [0.0155, 0.012, 0.0105, 0.0075, 0], 3, "antler", "deer", "antler");
  tube([V3(0.274, 0.884, 0.062), V3(0.312, 0.918, 0.064), V3(0.334, 0.957, 0.054)], [0.0088, 0.0068, 0], 3, "antler", "deer", "tine");
  const R = tube([V3(0.292, 0.803, -0.017), V3(0.272, 0.902, -0.070)], [0.0155, 0.0115], 4, "antler", "deer", "snapped");
  P[R[1][0]].y += 0.012; P[R[1][1]].y += 0.004; P[R[1][2]].y -= 0.005;
  cap(R[1], true, "snap", "deer", "snapend");
}

function tail() {
  const at = (x, y, tx, ty, r1, r2) => ring(V3(x, y, 0), Z.clone().cross(V3(tx, ty, 0).normalize()), Z, r1, r2, 4);
  const A = at(-0.268, 0.584, -1, -0.45, 0.021, 0.030), B = at(-0.328, 0.558, -0.75, -0.66, 0.023, 0.039);
  band(A, B, "tail");
  const s = [add(V3(-0.354, 0.516, 0.027)), add(V3(-0.354, 0.516, -0.027))], tip = add(V3(-0.364, 0.478, 0));
  // the two side edges bend once more; front and back run straight to the tip
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    if (j % 2) { tri(B[j], B[k], s[j >> 1], "tail"); tri(s[j >> 1], B[k], tip, "tail"); }
    else { tri(B[j], B[k], s[k >> 1], "tail"); tri(B[j], s[k >> 1], tip, "tail"); }
  }
}

function rods() {
  // the bare rod, slightly bent, hanging out of the snapped leg to the ground
  const r = tube([V3(0.140, 0.285, 0.078), V3(0.142, 0.150, 0.077), V3(0.160, 0.0, 0.083)],
    [0.0075, 0.0075, 0.0075], 3, "rod", "rod", "legrod", { capEnd: true });
  for (const v of r[2]) P[v].y = 0;
  const x = -0.060, z = 0.006;
  tube([V3(x, 0.430, z), V3(x, 0.040, z), V3(x, 0.0, z)], [0.0085, 0.0085, 0], 3, "stake", "stake", "rod", { turn: 0.5 });
  tube([V3(x - 0.046, 0.058, z), V3(x + 0.046, 0.058, z)], [0.0062, 0.0062], 3, "stake", "stake", "tread", { capEnd: true, capStart: true });
  // the moulded socket round the stake, a cone that closes onto it
  const s = ring(V3(x, 0.428, z), X, Z, 0.025, 0.025, 5), t = add(V3(x, 0.350, z));
  for (let j = 0; j < 5; j++) tri(s[j], s[(j + 1) % 5], t, "socket");
}

// ---------------------------------------------------------------- paint, from the detailed model
const BODY = [ // back x, back y, under x, under y, half width
  [-0.298, 0.574, -0.304, 0.505, 0.044],
  [-0.268, 0.610, -0.284, 0.455, 0.090],
  [-0.190, 0.624, -0.196, 0.418, 0.118],   // haunch
  [-0.092, 0.596, -0.090, 0.408, 0.100],   // tucked belly
  [ 0.010, 0.596,  0.008, 0.382, 0.116],
  [ 0.098, 0.620,  0.108, 0.364, 0.128],   // deep chest
  [ 0.142, 0.638,  0.200, 0.386, 0.114],   // shoulders
  [ 0.172, 0.668,  0.258, 0.466, 0.084],
  [ 0.197, 0.712,  0.284, 0.594, 0.053],   // neck
  [ 0.226, 0.764,  0.300, 0.690, 0.039],
];
const HU = V3(0.845, -0.535, 0).normalize(), HV = V3(0.535, 0.845, 0).normalize();
const H0 = V3(0.262, 0.800, 0);
const headPt = (s, v, w) => H0.clone().addScaledVector(HU, s).addScaledVector(HV, v).addScaledVector(Z, w);
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (p, f) => {
  const x = p.x * f, y = p.y * f, z = p.z * f;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
           L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
};
const sm = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const COAT = hex(0x6b5a47), PALE = hex(0x8d7f68), BLEACH = hex(0xada08a), SPOT = hex(0x8f7e65);
const HOOF = hex(0x342e28), NOSE = hex(0x2c2723), EYE = hex(0x1c1713), SOIL = hex(0x493d30);
const ANT = hex(0x796c57), STEEL = hex(0x6b6965), RUST = hex(0x5f4636), DIM = hex(0x3b3228);

const spotAt = (x, deg) => {          // a point on the flank of the body
  let i = 0; while (i < 4 && BODY[i + 1][0] < x) i++;
  const t = Math.min(1, Math.max(0, (x - BODY[i][0]) / (BODY[i + 1][0] - BODY[i][0])));
  const [, top, , bot, hw] = BODY[i].map((v, k) => v + (BODY[i + 1][k] - v) * t);
  const a = (deg * Math.PI) / 180;
  return V3(x, (top + bot) / 2 + ((top - bot) / 2) * Math.cos(a), hw * Math.sin(a) * 0.98);
};
const SPOTS = [[-0.228, 52, 15], [-0.176, 68, 12], [-0.150, 44, 16], [-0.102, 63, 11], [-0.064, 40, 13], [-0.010, 55, 15], [0.034, 38, 10],
  [-0.214, -48, 13], [-0.145, -64, 16], [-0.094, -42, 12], [-0.030, -60, 11], [0.040, -46, 14]]
  .map(([x, d, r]) => ({ p: spotAt(x, d + (d > 0 ? 14 : -14)), r: r / 850 }));
const EYES = [1, -1].map((s) => headPt(0.070, 0.015, 0.042 * s));

function paint(p, n, tag) {
  if (tag === "skin" || tag === "head") {      // told apart by place, so no line shows where faces meet
    const v = p.clone().sub(H0).dot(HV);
    tag = v > -0.052 && p.x > 0.235 && p.y > 0.66 ? "head" : p.y < 0.40 ? "leg" : p.y > 0.60 && p.x > 0.17 ? "neck" : "body";
  }
  const q = p.clone();
  const slow = noise(q, 13) - 0.5, mid = noise(q, 45) - 0.5, fine = noise(q, 160) - 0.5;
  const grain = hash(Math.floor(p.x * 520), Math.floor(p.y * 520), Math.floor(p.z * 520)) - 0.5;
  const ragged = mid * 0.9 + fine * 0.6;
  let c = COAT;

  if (tag === "antler" || tag === "snap") {
    c = mix(ANT, COAT, sm(0.875, 0.835, p.y));
    c = mix(c, hex(0x968a72), sm(0.955, 1.0, p.y) * 0.7);
    if (tag === "snap") {
      const d = Math.hypot(p.x - 0.272, p.z + 0.070);
      c = mix(DIM, hex(0x93846b), sm(0.0055, 0.0085, d + fine * 0.002));
    }
  } else if (tag === "cavity") {
    // the wall's pale broken edge is a line along the top of the inside
    const a = ((Math.atan2(p.z - BREAK.z, p.x - BREAK.x) * 180) / Math.PI + 360) % 360;
    const i = Math.floor(a / 72) % 5, e = BREAK.y[i] + (BREAK.y[(i + 1) % 5] - BREAK.y[i]) * (a / 72 - i);
    c = mix(hex(0x5a4c3b), DIM, sm(0.21, 0.275, p.y + fine * 0.01));
    c = mix(hex(0x9a896d), c, sm(0.004, 0.0065, p.y - e + fine * 0.002));
  } else if (tag === "stake" || tag === "rod") {
    c = STEEL;
    const film = tag === "stake"
      ? Math.max(sm(0.28, 0.42, p.y + ragged * 0.09), sm(0.13, 0.04, p.y + ragged * 0.08))
      : Math.max(sm(0.15, 0.235, p.y + ragged * 0.03), sm(0.13, 0.02, p.y + ragged * 0.025));
    c = mix(c, RUST, film * 0.85);
    c = mix(c, SOIL, sm(0.085, 0.02, p.y + ragged * 0.025) * 0.85);
  } else {
    // paler belly, throat, rump and muzzle
    const trunk = tag === "body" || tag === "leg" || tag === "neck";
    if (trunk) {
      const under = sm(-0.30, -0.78, n.y + ragged * 0.35) * sm(0.30, 0.37, p.y);
      c = mix(c, PALE, under);
      const inner = sm(0.35, 0.8, -n.z * Math.sign(p.z) + ragged * 0.3) * sm(0.19, 0.30, p.y) * sm(0.45, 0.39, p.y) * sm(0.035, 0.06, Math.abs(p.z));
      c = mix(c, PALE, inner * 0.8);
      const rump = sm(-0.35, -0.85, n.x + ragged * 0.3) * sm(-0.22, -0.28, p.x) * sm(0.44, 0.48, p.y);
      c = mix(c, PALE, rump);
    }
    if (tag === "neck" || tag === "head" || tag === "body") {
      const throat = sm(0.30, 0.80, n.x * 0.75 - n.y * 0.66 + ragged * 0.45) * sm(0.55, 0.63, p.y) * sm(0.13, 0.19, p.x);
      c = mix(c, PALE, throat);
    }
    if (tag === "tail") c = mix(c, PALE, sm(0.15, -0.45, n.x * 0.5 + n.y + ragged * 0.4));
    if (tag === "earIn") {
      const e = V3(0.244, 0.854, 0.078 * Math.sign(p.z));
      c = mix(c, hex(0x97856b), sm(0.040, 0.012, p.distanceTo(e) + ragged * 0.008));
      c = mix(c, hex(0x4d4032), sm(0.020, 0.0, p.distanceTo(V3(0.258, 0.836, 0.055 * Math.sign(p.z)))) * 0.6);
    }
    if (tag === "ear") c = mix(c, hex(0x4f4233), sm(0.868, 0.893, p.y + ragged * 0.015) * 0.75);

    // soft spots
    if (tag === "body") for (const s of SPOTS) {
      const d = p.distanceTo(s.p) * (1 + ragged * 0.7);
      if (d < s.r * 1.4) c = mix(c, SPOT, sm(s.r * 1.4, s.r * 0.4, d) * 0.7);
    }

    // face
    if (tag === "head") {
      const rel = p.clone().sub(H0), s = rel.dot(HU), v = rel.dot(HV);
      c = mix(c, hex(0x5d4c39), sm(0.0, 0.03, v + ragged * 0.012) * sm(0.075, 0.11, s) * 0.55);
      const ring = sm(0.116, 0.140, s + ragged * 0.012) * sm(0.176, 0.160, s);
      c = mix(c, hex(0xa29378), ring * 0.85);
      c = mix(c, PALE, sm(-0.012, -0.028, v + ragged * 0.01) * sm(0.085, 0.13, s));
      c = mix(c, NOSE, sm(0.162, 0.170, s + v * 0.22 + fine * 0.004));
      // mouth
      const mouth = sm(0.0022, 0.0008, Math.abs(v + 0.017 + (0.17 - s) * 0.08)) * sm(0.12, 0.14, s);
      c = mix(c, hex(0x473a2d), mouth * 0.8);
      for (const e of EYES) {
        const d = p.clone().sub(e);
        const du = d.dot(HU), dv = d.dot(HV), dz = d.z;
        if (Math.abs(dz) > 0.02) continue;
        const r = Math.hypot(du / 0.0145, (dv + du * 0.12) / 0.0088);
        c = mix(c, hex(0xa4957b), sm(2.0, 1.25, r) * 0.75);
        c = mix(c, hex(0x4a3c2e), sm(0.011, 0.0, Math.hypot(du * 0.55, dv - 0.012)) * 0.8);
        c = mix(c, EYE, sm(1.12, 0.86, r));
        c = mix(c, hex(0x8d8779), sm(0.0035, 0.0012, Math.hypot(du - 0.0035, dv - 0.0028)) * 0.55);
      }
    }

    // bleached along the back: one soft paler tone fading down the sides
    if (tag === "body" || tag === "neck" || tag === "tail") {
      const up = sm(0.15, 0.82, n.y + slow * 0.25);
      const along = sm(0.24, 0.10, p.x + slow * 0.05) * sm(0.50, 0.59, p.y + slow * 0.03);
      c = mix(c, BLEACH, up * along);
    }

    if (tag === "hoof" || p.y < 0.043) c = mix(c, HOOF, sm(0.043, 0.035, p.y + fine * 0.004));

    // mould seam down the middle: a faint dark line with a light edge
    if (Math.abs(p.z) < 0.008 && tag !== "socket") {
      c = mix(c, hex(0x3f3428), sm(0.0030, 0.0008, Math.abs(p.z)) * 0.32);
      c = mix(c, hex(0xc0b39a), sm(0.0026, 0.0006, Math.abs(p.z - 0.0042)) * 0.20);
    }

    // dry soil film on the lower legs
    if (p.y < 0.26 && tag !== "rod" && tag !== "cavity") {
      const h = p.y + ragged * 0.075 + slow * 0.05;
      const film = sm(0.205, 0.125, h) * 0.88 + sm(0.095, 0.04, h) * 0.12;
      const dab = 0.85 + noise(q, 90) * 0.3;
      c = mix(c, mix(SOIL, hex(0x5e5040), noise(q, 70)), Math.min(0.92, film * dab));
    }
    if (tag === "socket") c = mix(c, RUST, sm(0.45, 0.8, noise(q, 120)) * 0.4);
  }

  const k = 1 + slow * 0.13 + mid * 0.05 + grain * 0.075 + fine * 0.035;
  return [c[0] * k, c[1] * k, c[2] * k];
}

// ---------------------------------------------------------------- normals, atlas, texture
function finish() {
  const fn = F.map((f) => P[f.v[1]].clone().sub(P[f.v[0]]).cross(P[f.v[2]].clone().sub(P[f.v[0]])).normalize());
  const acc = new Map();
  F.forEach((f, i) => {
    for (let k = 0; k < 3; k++) {
      const a = P[f.v[k]];
      const e1 = P[f.v[(k + 1) % 3]].clone().sub(a), e2 = P[f.v[(k + 2) % 3]].clone().sub(a);
      const key = f.v[k] + "|" + f.sm;
      if (!acc.has(key)) acc.set(key, V3(0, 0, 0));
      acc.get(key).addScaledVector(fn[i], e1.angleTo(e2));
    }
  });
  F.forEach((f) => { if (!f.n) f.n = f.v.map((v) => acc.get(v + "|" + f.sm).clone().normalize()); });

  // charts: connected faces that share a main direction, projected flat
  const dirOf = (n) => {
    const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const k = a[2] >= a[0] && a[2] >= a[1] ? 2 : a[1] >= a[0] ? 1 : 0;
    return k * 2 + (n.getComponent(k) < 0 ? 1 : 0);
  };
  const parent = F.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const edges = new Map();
  F.forEach((f, i) => {
    f.d = dirOf(fn[i]);
    for (let k = 0; k < 3; k++) {
      const a = f.v[k], b = f.v[(k + 1) % 3], key = Math.min(a, b) + "," + Math.max(a, b) + "," + f.d + f.tag;
      if (edges.has(key)) parent[find(i)] = find(edges.get(key)); else edges.set(key, i);
    }
  });
  const charts = new Map();
  F.forEach((f, i) => {
    const r = find(i);
    if (!charts.has(r)) charts.set(r, { faces: [], d: f.d });
    const c = charts.get(r);
    const ax = f.d >> 1;
    f.q = f.v.map((v) => { const p = P[v]; return ax === 0 ? [p.z, p.y] : ax === 1 ? [p.x, p.z] : [p.x, p.y]; });
    c.faces.push(f);
  });
  const list = [...charts.values()];
  for (const c of list) {
    const xs = c.faces.flatMap((f) => f.q.map((q) => q[0])), ys = c.faces.flatMap((f) => f.q.map((q) => q[1]));
    c.x0 = Math.min(...xs); c.y0 = Math.min(...ys);
    c.w = Math.max(...xs) - c.x0; c.h = Math.max(...ys) - c.y0;
    // small but important parts get more texels
    const t = c.faces[0].tag;
    c.boost = t === "head" ? 1.7 : t === "earIn" || t === "snap" || t === "cavity" ? 1.4 : 1;
  }
  list.sort((a, b) => b.h * b.boost - a.h * a.boost);
  const PAD = 4;
  const pack = (s) => {
    let x = 0, y = 0, row = 0;
    for (const c of list) {
      const w = Math.ceil(c.w * s * c.boost) + PAD * 2, h = Math.ceil(c.h * s * c.boost) + PAD * 2;
      if (x + w > TEX) { x = 0; y += row; row = 0; }
      if (w > TEX) return false;
      c.px = x + PAD; c.py = y + PAD; c.s = s * c.boost;
      x += w; row = Math.max(row, h);
    }
    return y + row <= TEX;
  };
  let lo = 100, hi = 4000;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);
  for (const c of list) for (const f of c.faces) f.t = f.q.map(([u, v]) => [c.px + (u - c.x0) * c.s, c.py + (v - c.y0) * c.s]);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  for (let i = 0; i < TEX * TEX; i++) img.data.set([...COAT, 255], i * 4);
  const best = new Float32Array(TEX * TEX).fill(1e9);
  const p = V3(0, 0, 0), n = V3(0, 0, 0);
  for (const f of F) {
    const [[ax, ay], [bx, by], [cx, cy]] = f.t;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 3), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx)) + 3);
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 3), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy)) + 3);
    // distance in texels from a point to the triangle's edges
    const seg = (x, y, x2, y2, px, py) => {
      const dx = x2 - x, dy = y2 - y, t = Math.min(1, Math.max(0, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(px - x - dx * t, py - y - dy * t);
    };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
      const v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
      const w = 1 - u - v;
      const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
      const d = inside ? 0 : Math.min(seg(ax, ay, bx, by, px, py), seg(bx, by, cx, cy, px, py), seg(cx, cy, ax, ay, px, py));
      const k = y * TEX + x;
      if (d > 3 || d >= best[k]) continue;
      best[k] = d;
      p.set(0, 0, 0).addScaledVector(P[f.v[0]], u).addScaledVector(P[f.v[1]], v).addScaledVector(P[f.v[2]], w);
      n.set(0, 0, 0).addScaledVector(f.n[0], u).addScaledVector(f.n[1], v).addScaledVector(f.n[2], w).normalize();
      const col = paint(p, n, f.tag);
      img.data[k * 4] = col[0]; img.data[k * 4 + 1] = col[1]; img.data[k * 4 + 2] = col[2];
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export default function make(step) {
  if (step === "under") return null;
  P.length = 0; F = [];
  skin();              // first: its corners are numbered from 0
  ear(1); ear(-1);
  antlers();
  tail();
  rods();

  const map = finish();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "lawn deer";
  for (const name of ["deer", "rod", "stake"]) {
    const pos = [], nor = [], uv = [];
    for (const f of F) {
      if (f.mesh !== name) continue;
      for (let k = 0; k < 3; k++) {
        const p = P[f.v[k]];
        pos.push(p.x - 0.029, p.y, p.z);   // origin under the middle
        nor.push(f.n[k].x, f.n[k].y, f.n[k].z);
        uv.push(f.t[k][0] / TEX, 1 - f.t[k][1] / TEX);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, name === "deer" ? plastic : steel);
    mesh.name = name;
    mesh.rotation.y = -THREE.MathUtils.degToRad(22);   // head to the right and a little nearer
    group.add(mesh);
  }
  return group;
}
