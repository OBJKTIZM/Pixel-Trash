// A flat steel bottle opener with one wood side gone. Built in mm, returned in metres.
import * as THREE from "three";

const WOOD_T = 3.2, BAR_T = 3.0;       // wood side 0..3.2, steel bar 3.2..6.2
const Y1 = WOOD_T, Y2 = WOOD_T + BAR_T;
const WOOD_END = 66;                   // u runs from the handle end (0) to the head tip (125), v is width

const mirror = (half) => [...half, ...half.slice().reverse().map(([u, v]) => [u, -v])];

// steel bar and head, one outline: tang end, neck, loop
const HEAD = [[81.5, 11.4], [90.5, 18], [100.5, 21], [110.5, 20.1], [118.8, 15.6], [123.6, 9]];
const TIP = [125.3, 0];
const HEAD_ROUND = [...HEAD, TIP, ...HEAD.slice().reverse().map(([u, v]) => [u, -v])];
const BAR = [[4.5, 5.9], [WOOD_END, 7.8], ...HEAD_ROUND, [WOOD_END, -7.8], [4.5, -5.9]];
// the loop's opening, with the catch tooth on the handle side pointing at the tip
const LOOP = mirror([[96.5, 2.3], [89.3, 4.6], [91.8, 11.4], [100.8, 14.2], [109.8, 11.9], [115.4, 4.4]]);
const HANG = Array.from({ length: 5 }, (_, i) => {
  const a = ((i + 0.5) / 5) * Math.PI * 2;
  return [11 + 3.2 * Math.cos(a), 3.2 * Math.sin(a)];
});
const WOOD = mirror([[WOOD_END, 7.8], [10, 11], [1, 6.6]]);
const RIVETS = [[25, 0], [52, 0]];

// ---------------------------------------------------------------- paint
const S = 256;
const TOP = (u, v) => [3 + u * 2, 48 + v * 2];          // steel faces, 2 px per mm
const WD = (u, v) => [3 + u * 2, 124 + v * 2];          // wood faces
const STRIP = { loop: [158, 14], bar: [178, 10], wood: [194, 10] }; // y, height
const HOLE = { x: 150, y: 104, w: 90, h: 24 };
const END = { x: 150, y: 134, w: 46, h: 12 };

function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((c, i) => c + (b[i] - c) * t);

function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
const loopDist = (p) => Math.min(...LOOP.map((a, i) => segDist(p, a, LOOP[(i + 1) % LOOP.length])));

const STEEL = [122, 121, 115], BRIGHT = [182, 179, 168];
const RUST = [104, 70, 48], RUST_DARK = [74, 49, 36], RUST_PALE = [128, 101, 76];
const WOODC = [70, 48, 33];

function steelAt(x, y) {
  const k = 1 + (noise(x / 1.6, y / 1.6, 1) - 0.5) * 0.09 + (noise(x / 23, y / 19, 2) - 0.5) * 0.15
    + (noise(x / 8, y / 8, 3) - 0.5) * 0.05;
  return STEEL.map((c) => c * k);
}
function rustAt(x, y) {
  let c = mix(RUST, RUST_DARK, smooth(0.45, 0.8, noise(x / 5, y / 5, 11)));
  c = mix(c, RUST_PALE, smooth(0.55, 0.85, noise(x / 3, y / 3, 12)) * 0.7);
  const k = 1 + (noise(x / 1.3, y / 1.3, 13) - 0.5) * 0.28;
  return c.map((v) => v * k);
}
function woodAt(x, y) {
  const g = noise(x / 26, y / 2.1, 21) - 0.5, f = noise(x / 9, y / 1.2, 22) - 0.5;
  const k = 1 + g * 0.34 + f * 0.16 + (noise(x / 30, y / 24, 23) - 0.5) * 0.2 + (noise(x / 1.4, y / 1.4, 24) - 0.5) * 0.08;
  return WOODC.map((c) => c * k);
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  const img = g.createImageData(S, S);

  // arc lengths of the loop wall, to find the tooth on its strip
  const lens = LOOP.map((a, i) => { const b = LOOP[(i + 1) % LOOP.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); });
  const total = lens.reduce((s, l) => s + l, 0);
  // the strip starts half way round, so the three tooth faces sit together in its middle
  const toothAt = total / 2 - lens[11] / 2, toothHalf = lens[0] + lens[11] / 2;
  const tooth0 = toothAt - toothHalf, tooth1 = toothAt + toothHalf;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let c;
      if (y < 97) {
        // steel faces
        const u = (x + 0.5 - 3) / 2, v = (y + 0.5 - 48) / 2;
        c = steelAt(x, y);
        // rivet holes: dark socket, shaded upper lip, lit lower lip
        for (const [ru, rv] of RIVETS) {
          const d = Math.hypot(u - ru, v - rv);
          if (d < 4.2) {
            const low = clamp((v - rv) / 3 * 0.5 + 0.5);
            const lip = smooth(4.2, 3.1, d) * smooth(1.9, 2.5, d);
            c = mix(c, mix([74, 70, 63], [148, 145, 136], low), lip * 0.7);
            c = mix(c, mix([20, 17, 14], [46, 38, 30], low), smooth(2.6, 2.0, d));
          }
        }
        // rust: one ragged band round the opening
        if (u > 78) {
          const d = loopDist([u, v]);
          const reach = 0.8 + smooth(0.2, 0.85, noise(u / 8, v / 8, 31)) * 3.6 + (noise(u / 2.4, v / 2.4, 36) - 0.5) * 1.8
            + (noise(u / 1.2, v / 1.2, 32) - 0.5) * 1.2 + smooth(-14, 14, v) * 0.7;
          const a = smooth(reach + 0.9, reach - 0.8, d);
          c = mix(c, mix(rustAt(x, y), [112, 98, 82], smooth(reach - 2, reach, d) * 0.55), a * 0.96);
          if (a > 0.6 && hash(x, y, 33) > 0.93) c = mix(c, RUST_DARK, 0.55);
          // the tooth is rubbed bright where it takes the cap
          const t = Math.hypot((u - 96) / 1.2, v / 1.0) + (noise(u / 1.4, v / 1.4, 34) - 0.5) * 2;
          c = mix(c, BRIGHT.map((q) => q * (0.95 + noise(x / 1.2, y / 4, 35) * 0.1)), smooth(4.6, 1.2, t) * 0.92);
        }
      } else if (y < 152 && x < 146) {
        // wood faces
        const u = (x + 0.5 - 3) / 2, v = (y + 0.5 - 124) / 2;
        c = woodAt(x, y);
        // greasy dirt packed against the bar, and a rubbed outer edge
        const bar = 5.9 + (u - 4.5) / 61.5 * 1.9, edge = u < 10 ? 6.6 + (u - 1) / 9 * 4.4 : 11 - (u - 10) / 56 * 3.2;
        c = mix(c, [34, 25, 19], smooth(1.3, 0, Math.abs(Math.abs(v) - bar)) * 0.45);
        c = mix(c, [112, 82, 56], smooth(edge - 1.5, edge, Math.abs(v)) * 0.4);
        // the two rivet heads on the side that is left (seen from underneath)
        for (const [ru, rv] of RIVETS) {
          const d = Math.hypot(u - ru, v - rv);
          c = mix(c, [35, 26, 20], smooth(4.2, 3.0, d) * 0.7);
          c = mix(c, mix([160, 150, 128], [92, 84, 70], clamp((v - rv) / 4 + 0.5)), smooth(3.1, 2.4, d));
        }
      } else if (y >= HOLE.y && y < HOLE.y + HOLE.h && x >= HOLE.x - 4) {
        // the hanging hole: steel above, wood below
        c = y < HOLE.y + HOLE.h * BAR_T / (BAR_T + WOOD_T) ? steelAt(x, y).map((q) => q * 0.68) : woodAt(x, y).map((q) => q * 0.72);
      } else if (y >= END.y - 4 && y < 152) {
        // cut end of the wood side
        c = woodAt(x * 3, y).map((q) => q * (0.82 + (noise(x / 1.3, y / 1.3, 41) - 0.5) * 0.3));
        c = mix(c, [118, 88, 60], smooth(END.y + 3, END.y, y) * 0.4);
      } else if (y >= 154 && y < 175) {
        // wall of the opening: rusty all round, bright on the tooth
        const s = (x + 0.5 - 2) / 252 * total;
        const top = smooth(STRIP.loop[0] + 4, STRIP.loop[0], y);
        c = mix(rustAt(x, y), RUST_PALE, top * 0.4);
        const n = (noise(x / 3, y / 3, 42) - 0.5) * 3.2;
        const w = smooth(tooth0 - 1.5, tooth0 + 3.5, s + n) * smooth(tooth1 + 1.5, tooth1 - 3.5, s + n);
        c = mix(c, BRIGHT.map((q) => q * (0.7 + noise(x / 1.2, y / 5, 43) * 0.18)), w * 0.9);
      } else if (y >= 175 && y < 191) {
        c = steelAt(x, y).map((q) => q * 0.93);
        c = mix(c, [178, 175, 165], smooth(STRIP.bar[0] + 2.5, STRIP.bar[0], y) * 0.35);
      } else {
        c = woodAt(x, y);
        c = mix(c, [116, 86, 58], smooth(STRIP.wood[0] + 3, STRIP.wood[0], y) * 0.4);
        c = mix(c, [32, 23, 17], smooth(STRIP.wood[0] + 6, STRIP.wood[0] + 10, y) * 0.35);
      }
      const i = (y * S + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- mesh
class Builder {
  constructor() { this.pos = []; this.nor = []; this.uv = []; }
  tri(p, uv, n, want) {
    const a = new THREE.Vector3(...p[1]).sub(new THREE.Vector3(...p[0]));
    const b = new THREE.Vector3(...p[2]).sub(new THREE.Vector3(...p[0]));
    const order = a.cross(b).dot(new THREE.Vector3(...want)) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) {
      this.pos.push(...p[i]);
      this.nor.push(...n[i]);
      this.uv.push(uv[i][0] / S, 1 - uv[i][1] / S);
    }
  }
  // a flat face at height y, from an outline with holes
  face(outline, holes, y, up, map) {
    const vec = (l) => l.map(([u, v]) => new THREE.Vector2(u, v));
    const all = [outline, ...holes].flat();
    const n = [0, up, 0];
    for (const t of THREE.ShapeUtils.triangulateShape(vec(outline), holes.map(vec))) {
      const q = t.map((i) => all[i]);
      this.tri(q.map(([u, v]) => [u, y, v]), q.map(([u, v]) => map(u, v)), [n, n, n], n);
    }
  }
  // walls round a loop; smooth over gentle bends, hard at real corners
  wall(loop, y0, y1, hole, strip, skip = () => false, start = 0) {
    const N = loop.length;
    let area = 0;
    loop.forEach((a, i) => { const b = loop[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; });
    const sign = (area > 0 ? 1 : -1) * (hole ? -1 : 1);
    const lens = loop.map((a, i) => Math.hypot(loop[(i + 1) % N][0] - a[0], loop[(i + 1) % N][1] - a[1]));
    const total = lens.reduce((s, l) => s + l, 0);
    const en = loop.map((a, i) => { const b = loop[(i + 1) % N]; return [sign * (b[1] - a[1]) / lens[i], -sign * (b[0] - a[0]) / lens[i]]; });
    const vn = (edge, other) => {
      const a = en[edge], b = en[other];
      if (a[0] * b[0] + a[1] * b[1] < Math.cos(THREE.MathUtils.degToRad(48))) return [a[0], 0, a[1]];
      const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z);
      return [x / l, 0, z / l];
    };
    let s = 0;
    for (let k = 0; k < N; k++) {
      const i = (k + start) % N;
      const s0 = s; s += lens[i];
      if (skip(i)) continue;
      const a = loop[i], b = loop[(i + 1) % N];
      const na = vn(i, (i + N - 1) % N), nb = vn(i, (i + 1) % N);
      const want = [en[i][0], 0, en[i][1]];
      const [ua, ub] = strip.u ? strip.u(i) : [2 + s0 / total * 252, 2 + s / total * 252];
      const p = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
      const t = [[ua, strip.y + strip.h], [ub, strip.y + strip.h], [ub, strip.y], [ua, strip.y]];
      const n = [na, nb, nb, na];
      for (const k of [[0, 1, 2], [0, 2, 3]]) this.tri(k.map((j) => p[j]), k.map((j) => t[j]), k.map((j) => n[j]), want);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return g;
  }
}

export default function make() {
  const bar = new Builder(), wood = new Builder();
  const e = 7.8;

  bar.face(BAR, [LOOP, HANG], Y2, 1, TOP);
  // underside of the bar only where the wood does not cover it
  bar.face([[WOOD_END, e], ...HEAD_ROUND, [WOOD_END, -e]], [LOOP], Y1, -1, TOP);
  bar.wall(BAR, Y1, Y2, false, { y: STRIP.bar[0], h: STRIP.bar[1] });
  bar.wall(LOOP, Y1, Y2, true, { y: STRIP.loop[0], h: STRIP.loop[1] }, undefined, 6);

  // the hanging hole runs through bar and wood in one wall
  const hu = (i) => [HOLE.x + i * HOLE.w / 5, HOLE.x + (i + 1) * HOLE.w / 5];
  wood.wall(HANG, 0, Y2, true, { y: HOLE.y, h: HOLE.h, u: hu });

  // the one wood side left: the ledge that shows round the bar, its underside and edges
  const tang = [[4.5, -5.9], [4.5, 5.9]];
  wood.face([...WOOD, ...tang], [], Y1, 1, WD);
  wood.face(WOOD, [HANG], 0, -1, WD);
  const last = WOOD.length - 1; // the edge across the head end is built below
  wood.wall(WOOD, 0, Y1, false, { y: STRIP.wood[0], h: STRIP.wood[1] }, (i) => i === last);
  const nx = [1, 0, 0];
  const P = [[-e, 0], [e, 0], [e, Y1], [-e, Y1]]; // v, y
  const PT = [[END.x, END.y + END.h], [END.x + END.w, END.y + END.h], [END.x + END.w, END.y], [END.x, END.y]];
  for (const t of [[0, 1, 2], [0, 2, 3]]) {
    wood.tri(t.map((i) => [WOOD_END, P[i][1], P[i][0]]), t.map((i) => PT[i]), [nx, nx, nx], nx);
  }

  // It balances past the end of the wood, so the loop's tip drops to the ground.
  const tilt = Math.atan(Y1 / (125 - WOOD_END));
  const tex = paint();
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.45, roughness: 0.5 });
  const woodMat = new THREE.MeshStandardMaterial({ map: tex, metalness: 0, roughness: 0.55 });
  const group = new THREE.Group();
  group.name = "bottle opener";
  for (const [b, mat, name] of [[bar, steelMat, "bar"], [wood, woodMat, "wood side"]]) {
    const geo = b.geometry();
    geo.translate(-WOOD_END, 0, 0);
    geo.rotateZ(-tilt);
    geo.translate(WOOD_END - 62.7, 0, 0);
    geo.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
