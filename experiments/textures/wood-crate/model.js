import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";

// The wood crate (experiments/scout/wood-crate) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

// The boards take their places on the wood sheet by chance. This is where the original's chance stands after it has drawn its
// texture, so every board shows the same piece of the sheet as in the original.
const AFTER_TEXTURE = 1167771927;
let seed;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const R = (a, b) => a + (b - a) * rnd();

const D = 1365; // texels per metre
const REG = {
  wood: { x: 0, y: 0, w: 1024, h: 640 },
  dark: { x: 0, y: 640, w: 1024, h: 160 },
};

class Builder {
  constructor() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  quad(P, nrm, uvs) {
    const b = this.p.length / 3;
    for (let k = 0; k < 4; k++) { this.p.push(P[k].x, P[k].y, P[k].z); this.n.push(nrm.x, nrm.y, nrm.z); this.uv.push(uvs[k][0], uvs[k][1]); }
    const e1 = P[1].clone().sub(P[0]), e2 = P[2].clone().sub(P[0]);
    if (e1.cross(e2).dot(nrm) >= 0) this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    else this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
  }
  box(sx, sy, sz, m, reg = REG.wood) {
    const h = [sx / 2, sy / 2, sz / 2];
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const o = [(ax + 1) % 3, (ax + 2) % 3];
      let [ta, ba] = o; if (h[ba] > h[ta]) [ta, ba] = [ba, ta];
      const n = new THREE.Vector3(); n.setComponent(ax, sg);
      const mk = (s, t) => { const v = new THREE.Vector3(); v.setComponent(ax, sg * h[ax]); v.setComponent(ta, s * h[ta]); v.setComponent(ba, t * h[ba]); return v.applyMatrix4(m); };
      const P = [mk(-1, -1), mk(1, -1), mk(1, 1), mk(-1, 1)];
      let pa = h[ta] * 2 * D, pb = h[ba] * 2 * D;
      const k = Math.min(1, reg.w / pa, reg.h / pb); pa *= k; pb *= k;
      const u0 = reg.x + R(0, reg.w - pa), v0 = reg.y + R(0, reg.h - pb);
      const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => [(u0 + s * pa) / 1024, 1 - (v0 + t * pb) / 1024]);
      this.quad(P, n.applyMatrix3(nm).normalize(), uvs);
    }
  }
  plane(w, h, m, uvr) { // faces +Z locally
    const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => new THREE.Vector3(s * w / 2, t * h / 2, 0).applyMatrix4(m));
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const n = new THREE.Vector3(0, 0, 1).applyMatrix3(nm).normalize();
    const uvs = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => [(uvr.x + s * uvr.w) / 1024, 1 - (uvr.y + (1 - t) * uvr.h) / 1024]);
    this.quad(P, n, uvs);
  }
  extrude(shape, depth, m, vbase) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const pos = g.attributes.position, nor = g.attributes.normal;
    const idx = g.index ? g.index.array : [...Array(pos.count).keys()];
    const b = this.p.length / 3, nm = new THREE.Matrix3().getNormalMatrix(m);
    const u0 = R(0, 200);
    for (let k = 0; k < pos.count; k++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, k);
      const nn = new THREE.Vector3().fromBufferAttribute(nor, k).applyMatrix3(nm).normalize();
      this.uv.push((u0 + (v.x + .3) * D) / 1024, 1 - (vbase + (v.y + (v.z > 0 ? 0 : 0)) * D % 600 + 20) / 1024);
      v.applyMatrix4(m); this.p.push(v.x, v.y, v.z); this.n.push(nn.x, nn.y, nn.z);
    }
    for (const i of idx) this.i.push(b + i);
  }
  mesh(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return new THREE.Mesh(g, mat);
  }
}

const T = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const NAIL = { x: 994, y: 994, w: 28, h: 28 };

function shape(mat) {
  seed = AFTER_TEXTURE;
  const group = new THREE.Group();
  const B = new Builder();

  const H = .38, nb = 3, bh = H / nb - .003; // board height
  const bandY = (i) => i * (H / nb) + (H / nb) / 2;
  const zo = .19; // side board centre z
  const L = .53;

  // floor
  B.box(.53, .02, .36, T(0, .01, 0));
  // end panels (3 boards each) and cleats around each end
  for (const s of [-1, 1]) {
    for (let i = 0; i < nb; i++) B.box(.02, bh, .4 - .004 * (i === 1), T(s * .275, bandY(i), 0));
    const cx = s * .2925;
    B.box(.015, H, .045, T(cx, H / 2, .1775)); // cleats: two uprights, top and bottom bars
    B.box(.015, H, .045, T(cx, H / 2, -.1775));
    B.box(.015, .05, .31, T(cx, H - .025, 0));
    B.box(.015, .05, .31, T(cx, .025, 0));
  }
  // side boards
  for (const s of [-1, 1]) for (let i = 0; i < nb; i++) {
    const y = bandY(i);
    if (s === 1 && i === 1) continue; // the split board is made below
    B.box(L, bh, .02, T(0, y, s * zo + 0, 0, 0, s < 0 ? R(-.004, .004) : 0));
    // nails near both ends
    for (const e of [-1, 1]) for (const dy of [-.03, .03]) {
      B.plane(.009, .009, T(e * .25, y + dy, s * (zo + .0101), 0, s < 0 ? Math.PI : 0, 0), NAIL);
    }
  }
  // the split board (front, middle): two pieces, jagged break, one sagging
  {
    const y0 = -bh / 2, y1 = bh / 2, c = .03;
    const A = new THREE.Shape();
    A.moveTo(-L / 2, y0); A.lineTo(c, y0); A.lineTo(c + .014, y0 + .03); A.lineTo(c - .012, y0 + .062);
    A.lineTo(c + .02, y0 + .092); A.lineTo(c - .004, y1); A.lineTo(-L / 2, y1); A.closePath();
    const Bp = new THREE.Shape();
    Bp.moveTo(c + .03, y0); Bp.lineTo(L / 2, y0); Bp.lineTo(L / 2, y1); Bp.lineTo(c + .012, y1);
    Bp.lineTo(c + .03, y0 + .066); Bp.lineTo(c + .004, y0 + .036); Bp.closePath();
    const y = bandY(1), z = zo - .01;
    B.extrude(A, .02, T(0, y, z, 0, 0, .006), 80);
    // piece B hangs from its far nails: pivot at the +X end
    const pv = new THREE.Vector3(L / 2, 0, 0), rz = -.045;
    const mB = T(0, y - .004, z).multiply(new THREE.Matrix4().makeTranslation(pv.x, 0, 0)).multiply(T(0, 0, 0, 0, 0, rz)).multiply(new THREE.Matrix4().makeTranslation(-pv.x, 0, 0));
    B.extrude(Bp, .02, mB, 220);
    for (const dy of [-.03, .03]) { B.plane(.009, .009, T(-.25, y + dy, zo + .0101), NAIL); B.plane(.009, .009, T(.25, y + dy - .012, zo + .0101), NAIL); }
    // a splinter sticking out of the break
    B.box(.05, .006, .008, T(c + .0, y + .005, zo + .011, 0, .25, .35));
  }
  // end nails through cleats
  for (const s of [-1, 1]) for (const zz of [-.1775, .1775]) for (const yy of [.06, .19, .32])
    B.plane(.009, .009, T(s * .3005, yy, zz, 0, s * Math.PI / 2, 0), NAIL);

  // inner liners: darker, grimy surface just inside the walls
  const dk = REG.dark, inset = .0006;
  B.plane(.53, .36, T(0, .0206, 0, -Math.PI / 2, 0, 0), dk);
  B.plane(.53, H - .02, T(0, .02 + (H - .02) / 2, -(zo - .01 - inset)), dk);
  B.plane(.53, H - .02, T(0, .02 + (H - .02) / 2, zo - .01 - inset, 0, Math.PI, 0), dk);
  B.plane(.36, H - .02, T(-(.265 - inset), .02 + (H - .02) / 2, 0, 0, Math.PI / 2, 0), dk);
  B.plane(.36, H - .02, T(.265 - inset, .02 + (H - .02) / 2, 0, 0, -Math.PI / 2, 0), dk);

  // stencil decals (faded print), front and back, one end
  const st = { x: 0, y: 800, w: 1024, h: 160 };
  B.plane(.40, .0625, T(.02, bandY(2) + .002, zo + .0105), st);
  B.plane(.30, .047, T(-.03, bandY(2) + .002, -(zo + .0105), 0, Math.PI, 0), st);
  B.plane(.25, .039, T(.3005 + .0005, bandY(1), 0, 0, Math.PI / 2, 0), st);

  group.add(B.mesh(mat));

  // lid: four boards on two battens, levered off at +X, resting on the -X rim
  const Lb = new Builder();
  const lw = .098;
  for (let i = 0; i < 4; i++) {
    const zc = -.15 + i * .1;
    let len = .6, x0 = 0;
    if (i === 2) { len = .57; x0 = .02; }
    Lb.box(len, .02, lw, T(x0 + len / 2, .01, zc + (i === 3 ? .002 : 0), 0, i === 1 ? .012 : 0, 0));
    for (const bx of [.1, .5]) if (bx > x0 + .02 && bx < x0 + len - .02)
      Lb.plane(.009, .009, T(bx, .0201, zc, -Math.PI / 2, 0, 0), NAIL);
  }
  for (const bx of [.1, .5]) Lb.box(.045, .025, .355, T(bx, -.0125, 0));
  const lid = Lb.mesh(mat);
  const pivot = new THREE.Group();
  pivot.add(lid);
  pivot.rotation.order = "YXZ";
  pivot.rotation.set(0, .15, .21);
  pivot.position.set(-.33, H + .0015, .03);
  group.add(pivot);

  return group;
}

// ---------- The kit's patches, in mm: one sheet of board wood that every plank is cut from, the dark inside, the print, a nail ----------
const S = 1024, MM = 1000 / D, box = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]], WIDE = S * MM, TALL = 640 * MM;
const KNOTS = [[96, 60], [250, 318], [330, 152], [452, 402], [560, 88], [655, 250], [120, 420], [700, 420]];
const knots = (c, x, y) => {   // a knot is how the wood grew, so it goes in with the clean wood
  for (const [a, b] of KNOTS) { const d = Math.hypot((x - a) / 1.8, (y - b) / 0.8); if (d < 13) { const k = d < 3.2 ? 0.5 : 0.8 + 0.2 * Math.min(1, Math.abs(((d / 3) % 1) - 0.5) * 3 + d / 26); return c.map((v) => v * k); } }
  return c;
};
function stencil() {
  const c = document.createElement("canvas"); c.width = S; c.height = 160; const g = c.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 92px Impact, 'Arial Black', sans-serif"; g.fillText("HALVERSON DRY GOODS", 512, 50);
  g.font = "bold 50px Impact, 'Arial Black', sans-serif"; g.fillText("THIS SIDE UP   \u2022   NO. 40", 512, 128); g.clearRect(0, 78, S, 3);
  return g.getImageData(0, 0, S, 160).data;
}
const INK = [44, 41, 36];
const patches = (ink) => ({
  wood: { outline: box(WIDE, TALL), material: "wood", colour: "#968769", grain: [1, 0], coarse: 0.7, paint: knots, features: Object.fromEntries(KNOTS.map(([x, y], i) => [`knot${i + 1}`, { at: [x, y], r: 4 }])) },
  inside: { outline: box(WIDE, 160 * MM), material: "wood", colour: "#7d6e56", grain: [1, 0], coarse: 0.7 },
  print: { outline: box(WIDE, 160 * MM), material: "wood", coarse: 0.8, paint: (c, x, y) => (ink[4 * (Math.min(159, Math.floor(y / MM)) * S + Math.min(S - 1, Math.floor(x / MM))) + 3] > 127 ? INK : c), features: { letters: { area: [[30, 8], [WIDE - 30, 8], [WIDE - 30, 108], [30, 108]] } } },
  nail: { outline: box(9, 9), material: "bare steel", colour: "#7f8280", features: { head: { at: [4.5, 4.5], r: 1 } } },
});
// It lived outdoors: a packing crate stacked in a yard for years. The sun turned the outside grey and never reached the inside, the boards cracked at their
// knots, the nails rusted, and handling scuffed the boards and the print.
const story = [
  { cause: "outdoors", patch: "wood", from: "all", reach: 1, colour: "#7d776c" },
  ...[["knot1", 170], ["knot2", 110], ["knot3", 200], ["knot4", 150], ["knot6", 130], ["knot7", 180]].map(([from, length]) => ({ cause: "split", patch: "wood", from, length, both: true, wide: 2.2, fork: 0 })),
  { cause: "knocked", patch: "wood", on: "all", count: 6, size: 8, colour: ["#948a79", "#575047"] },   // old knocks, gone grey with the rest
  { cause: "dragged", patch: "wood", on: "all", count: 16, long: 60 },
  { cause: "stood", patch: "nail", from: "outline", deep: 6, colour: ["#6a5446", "#4d382d", "#5c3b25", "#3d3029", "#2a1f19"] },
  { cause: "knocked", patch: "print", on: "letters", count: 60, size: 11 },
];

const made = new Map();
function paintCrate(age) {
  if (made.has(age)) return made.get(age);
  const kit = weather(patches(stencil()), { age, seed: 4, lived: "outdoors", aged: 0, marks: story }, MM), ink = stencil();
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = S; const g = canvas.getContext("2d"), image = g.createImageData(S, S), P = image.data;
  const put = (px, py, c, a = 255) => { const i = 4 * (py * S + px); P[i] = c[0]; P[i + 1] = c[1]; P[i + 2] = c[2]; P[i + 3] = a; };
  for (let py = 0; py < 960; py++) for (let px = 0; px < S; px++) {
    const x = (px + 0.5) * MM, name = py < 640 ? "wood" : py < 800 ? "inside" : "print", y = (py + 0.5 - { wood: 0, inside: 640, print: 800 }[name]) * MM;
    const lettered = name !== "print" || ink[4 * ((py - 800) * S + px) + 3] > 127; if (!lettered) { put(px, py, INK, 0); continue; }
    const c = kit.at(name, x, y);
    if (name === "print") put(px, py, INK, Math.hypot(c[0] - INK[0], c[1] - INK[1], c[2] - INK[2]) < 40 ? 255 : 0);   // where the kit chipped the print, the sticker is cut out
    else put(px, py, name === "inside" ? c.map((v) => v * 0.7) : c);
  }
  for (let py = 992; py < S; py++) for (let px = 992; px < S; px++) { const x = px + 0.5 - 1008, y = py + 0.5 - 1008; if (Math.hypot(x, y) < 14) put(px, py, kit.at("nail", ((x + 14) / 28) * 9, ((y + 14) / 28) * 9)); }
  g.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) { return shape(paintCrate(clean ? 0 : age)); }
