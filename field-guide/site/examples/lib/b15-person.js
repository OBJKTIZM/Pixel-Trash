/* A shop mannequin, 1.75 m tall, dressed in plain clothes. Built from smooth tubes whose cross sections are listed below in metres.
   Neutral on purpose: it is a measure, not a character. */
import * as THREE from "three";

export const TALL = 1.75;
const TAU = Math.PI * 2;
// Cubic through four numbers
const spline = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/* rows: [x, y, z, half width, half depth in front, half depth behind]. The tube runs through the rows; its rings lie across `axis`. */
function tube(rows, { sides = 20, steps = 3, round = 1, flat = null, axis = "y" } = {}) {
  const list = [];
  for (let i = 0; i < rows.length - 1; i++) for (let s = 0; s < steps; s++) list.push(rows[i].map((_, k) => spline((rows[i - 1] ?? rows[i])[k], rows[i][k], rows[i + 1][k], (rows[i + 2] ?? rows[i + 1])[k], s / steps)));
  list.push(rows.at(-1));
  const pos = [], index = [];
  for (const [x, y, z, w, f, b] of list) for (let j = 0; j < sides; j++) {
    const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), u = Math.sign(c) * Math.abs(c) ** round * w, v = Math.sign(s) * Math.abs(s) ** round * (s > 0 ? f : b);
    if (axis === "y") pos.push(x + u, y, z + v);
    else pos.push(x + u, flat === null ? y + v : Math.max(flat, y + v), z);
  }
  const n = list.length, up = axis === "y" ? rows[0][1] < rows.at(-1)[1] : rows[0][2] > rows.at(-1)[2];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides; if (up) index.push(a, c, b, b, c, d); else index.push(a, b, c, b, d, c); }
  for (const i of [0, n - 1]) {            // closed ends
    const at = pos.length / 3, r = list[i];
    pos.push(r[0], axis === "z" && flat !== null ? Math.max(flat, r[1]) : r[1], r[2]);
    for (let j = 0; j < sides; j++) { const a = i * sides + j, b = i * sides + (j + 1) % sides; if ((i === 0) === up) index.push(at, a, b); else index.push(at, b, a); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const mirror = (rows) => rows.map(([x, ...r]) => [-x, ...r]);

const HEAD = [[0, 1.513, 0.034, 0.026, 0.026, 0.03], [0, 1.522, 0.03, 0.046, 0.05, 0.05], [0, 1.55, 0.016, 0.059, 0.078, 0.072], [0, 1.59, 0.004, 0.069, 0.094, 0.088], [0, 1.63, 0, 0.075, 0.094, 0.1], [0, 1.67, -0.004, 0.077, 0.092, 0.102], [0, 1.71, -0.006, 0.07, 0.08, 0.092], [0, 1.737, -0.008, 0.048, 0.055, 0.066], [0, 1.75, -0.01, 0.012, 0.014, 0.018]];
const NECK = [[0, 1.4, -0.026, 0.066, 0.056, 0.056], [0, 1.45, -0.018, 0.056, 0.052, 0.054], [0, 1.5, -0.008, 0.052, 0.05, 0.054], [0, 1.555, 0, 0.052, 0.05, 0.056]];
const SHIRT = [[0, 0.85, 0, 0.184, 0.122, 0.134], [0, 0.885, 0, 0.182, 0.12, 0.132], [0, 0.95, 0, 0.174, 0.116, 0.124], [0, 1.05, 0, 0.16, 0.114, 0.106], [0, 1.14, 0, 0.16, 0.118, 0.106], [0, 1.23, 0, 0.17, 0.124, 0.116], [0, 1.31, -0.004, 0.18, 0.12, 0.12], [0, 1.365, -0.01, 0.188, 0.1, 0.11], [0, 1.4, -0.014, 0.182, 0.08, 0.09], [0, 1.425, -0.018, 0.15, 0.066, 0.074], [0, 1.447, -0.02, 0.1, 0.06, 0.064], [0, 1.463, -0.02, 0.068, 0.056, 0.058]];
const LEG = [[0.104, 0.07, -0.008, 0.058, 0.066, 0.06], [0.104, 0.1, -0.01, 0.06, 0.066, 0.062], [0.103, 0.22, -0.014, 0.064, 0.066, 0.07], [0.102, 0.34, -0.014, 0.068, 0.068, 0.076], [0.1, 0.47, 0, 0.07, 0.074, 0.072], [0.097, 0.6, 0.002, 0.076, 0.082, 0.078], [0.092, 0.73, 0, 0.084, 0.093, 0.092], [0.087, 0.82, 0, 0.087, 0.1, 0.108], [0.083, 0.89, 0, 0.083, 0.098, 0.11]];
const HIPS = [[0, 0.79, 0, 0.1, 0.07, 0.09], [0, 0.82, 0, 0.164, 0.102, 0.116], [0, 0.87, 0, 0.17, 0.108, 0.12], [0, 0.94, 0, 0.16, 0.1, 0.11]];
const SLEEVE = [[0.244, 1.14, -0.022, 0.053, 0.06, 0.06], [0.238, 1.2, -0.02, 0.055, 0.062, 0.063], [0.222, 1.29, -0.016, 0.056, 0.066, 0.068], [0.2, 1.355, -0.014, 0.054, 0.066, 0.07], [0.178, 1.398, -0.014, 0.046, 0.054, 0.058], [0.16, 1.42, -0.016, 0.022, 0.03, 0.034]];
const ARM = [[0.232, 1.2, -0.02, 0.043, 0.047, 0.047], [0.246, 1.12, -0.022, 0.04, 0.044, 0.044], [0.252, 1.06, -0.018, 0.039, 0.042, 0.042], [0.257, 1.0, -0.008, 0.041, 0.044, 0.042], [0.264, 0.9, 0.014, 0.034, 0.037, 0.036], [0.269, 0.83, 0.03, 0.026, 0.031, 0.031], [0.271, 0.79, 0.038, 0.021, 0.033, 0.033]];
const HAND = [[0.27, 0.83, 0.03, 0.02, 0.026, 0.026], [0.271, 0.8, 0.036, 0.023, 0.034, 0.034], [0.273, 0.765, 0.044, 0.021, 0.042, 0.041], [0.272, 0.725, 0.051, 0.019, 0.042, 0.042], [0.267, 0.68, 0.057, 0.017, 0.038, 0.04], [0.26, 0.64, 0.06, 0.014, 0.032, 0.034], [0.255, 0.618, 0.06, 0.008, 0.02, 0.022]];
const THUMB = [[0.268, 0.785, 0.062, 0.014, 0.016, 0.016], [0.26, 0.735, 0.09, 0.013, 0.014, 0.014], [0.254, 0.7, 0.1, 0.011, 0.011, 0.011], [0.252, 0.685, 0.102, 0.005, 0.005, 0.005]];
// Shoes run from heel to toe: [x, y, z, half width, height above y, depth below y], cut flat at the sole
const SHOE = [[0.104, 0.05, -0.082, 0.022, 0.022, 0.03], [0.104, 0.052, -0.072, 0.04, 0.046, 0.06], [0.105, 0.055, -0.03, 0.045, 0.058, 0.07], [0.107, 0.05, 0.02, 0.044, 0.056, 0.07], [0.11, 0.04, 0.07, 0.046, 0.044, 0.06], [0.114, 0.034, 0.13, 0.05, 0.033, 0.06], [0.116, 0.03, 0.175, 0.044, 0.025, 0.05], [0.116, 0.027, 0.2, 0.026, 0.014, 0.04]];
const SOLE = SHOE.map(([x, , z, w]) => [x, 0.012, z * 1.02 + 0.001, w + 0.003, 0.012, 0.03]);

export function buildPerson() {
  const g = new THREE.Group(), m = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
  const skin = m(0xd9d2c5, 0.5), shirt = m(0x6f7f86, 0.95), trousers = m(0x2f3642, 0.95), shoe = m(0x4a3729, 0.7), sole = m(0x1d1c1a, 0.9);
  const add = (rows, material, opts, both) => { for (const r of both ? [rows, mirror(rows)] : [rows]) { const o = new THREE.Mesh(tube(r, opts), material); o.castShadow = o.receiveShadow = true; g.add(o); } };
  add(HEAD, skin, { sides: 24 });
  add(NECK, skin, {});
  add(SHIRT, shirt, { sides: 28, round: 0.86 });
  add(LEG, trousers, { round: 0.95 }, true);
  add(HIPS, trousers, { sides: 28, round: 0.86 });
  add(SLEEVE, shirt, {}, true);
  add(ARM, skin, { sides: 14 }, true);
  add(HAND, skin, { sides: 14, round: 0.8 }, true);
  add(THUMB, skin, { sides: 10 }, true);
  add(SHOE, shoe, { axis: "z", flat: 0.012 }, true);
  add(SOLE, sole, { axis: "z", flat: 0 }, true);
  return g;
}
