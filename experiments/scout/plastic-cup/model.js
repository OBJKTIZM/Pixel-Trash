import * as THREE from "three";

// Plastic party cup, 18 oz, found as junk: faded red outside, white inside,
// squashed out of round, one dent, the rim split at the front.
// Metres. Y up, origin on the ground under the middle, split faces +Z.

const SIDES = 12;
const H = 0.12;

// Outer profile (radius, height): foot, three tapered bands, a ledge between each, the rim.
const OUT = [
  [0.027, 0.0],
  [0.030, 0.004],
  [0.0355, 0.045],
  [0.0378, 0.048],
  [0.0408, 0.085],
  [0.0432, 0.088],
  [0.0462, 0.1185],
  [0.0468, 0.12],
];
const RIM_IN = 0.0452; // inner radius at the rim
const FLOOR_R = 0.0275; // inner radius where the wall meets the floor
const FLOOR_Y = 0.004;

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- outside: top half, a 2:1 strip around the cup (circumference ~0.25 m by 0.12 m)
  g.fillStyle = "#a8473f";
  g.fillRect(0, 0, S, 256);
  // sun fade: paler in broad streaks
  for (let i = 0; i < 14; i++) {
    const x = rnd() * S;
    const w = 20 + rnd() * 60;
    const gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, "rgba(214,160,140,0)");
    gr.addColorStop(0.5, "rgba(214,160,140,0.22)");
    gr.addColorStop(1, "rgba(214,160,140,0)");
    g.fillStyle = gr;
    g.fillRect(x, 0, w, 256);
  }
  // the top: more bleached toward the rim (rim is at the top of the strip)
  const fade = g.createLinearGradient(0, 0, 0, 256);
  fade.addColorStop(0, "rgba(225,190,170,0.35)");
  fade.addColorStop(0.35, "rgba(225,190,170,0)");
  fade.addColorStop(1, "rgba(60,30,25,0.30)");
  g.fillStyle = fade;
  g.fillRect(0, 0, S, 256);
  // faint printed pattern: pale spots in a loose grid, mostly worn off
  g.fillStyle = "rgba(240,215,200,0.30)";
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 14; k++) {
      const x = ((k + (r % 2) * 0.5) / 14) * S;
      const y = 40 + r * 56;
      if (rnd() < 0.7) {
        g.beginPath();
        g.arc(x, y, 7, 0, 6.283);
        g.fill();
      }
    }
  }
  // scuffs, pale scratches and grime
  g.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = rnd() < 0.6 ? "rgba(235,215,200,0.4)" : "rgba(50,35,30,0.35)";
    const x = rnd() * S;
    const y = rnd() * 256;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (rnd() - 0.5) * 40, y + (rnd() - 0.5) * 14);
    g.stroke();
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(70,55,35,${0.05 + rnd() * 0.1})`;
    g.beginPath();
    g.arc(rnd() * S, 120 + rnd() * 136, 8 + rnd() * 22, 0, 6.283);
    g.fill();
  }
  // darker line at each ledge so the steps read
  const ledges = [48, 88]; // heights in mm from the base
  for (const mm of ledges) {
    const y = ((120 - mm) / 120) * 256;
    g.fillStyle = "rgba(40,18,15,0.28)";
    g.fillRect(0, y - 1, S, 3);
    g.fillStyle = "rgba(235,200,185,0.22)";
    g.fillRect(0, y - 4, S, 3);
  }

  // ---- inside: bottom half, white gone creamy, grimy toward the floor
  g.fillStyle = "#e6e0d0";
  g.fillRect(0, 256, S, 256);
  const ig = g.createLinearGradient(0, 256, 0, 512);
  ig.addColorStop(0, "rgba(255,255,250,0.35)");
  ig.addColorStop(1, "rgba(110,90,50,0.35)");
  g.fillStyle = ig;
  g.fillRect(0, 256, S, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(95,75,40,${0.04 + rnd() * 0.1})`;
    g.beginPath();
    g.arc(rnd() * S, 256 + rnd() * 256, 4 + rnd() * 12, 0, 6.283);
    g.fill();
  }
  // a pale tide line of dried drink
  g.strokeStyle = "rgba(120,80,50,0.25)";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 340);
  for (let x = 0; x <= S; x += 32) g.lineTo(x, 340 + Math.sin(x * 0.05) * 5);
  g.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// the squash: out of round, worse toward the rim, plus one dent
function shape(r, y, a) {
  const h = y / H;
  const squash = 1.02 + 0.04 * Math.cos(2 * (a - 1.3)) * (0.3 + 0.7 * h);
  let d = a - 4.2;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const dent = 1 - 0.13 * Math.exp(-(d * d) / 0.25) * h;
  return r * squash * dent;
}

export default function make() {
  const pos = [];
  const nor = [];
  const uv = [];

  // one vertex, with its crack offset at the front seam (i = 0 and i = SIDES)
  function P(r, y, i) {
    const a = (i / SIDES) * Math.PI * 2;
    const rr = shape(r, y, a);
    let x = rr * Math.sin(a);
    let z = rr * Math.cos(a);
    let yy = y;
    const k = Math.max(0, (y - 0.082) / 0.038); // 0 at the lower ledge, 1 at the rim
    if (k > 0 && i === SIDES) {
      x -= 0.002 * k;
      z += 0.003 * k;
      yy -= 0.0025 * k;
    } else if (k > 0 && i === 0) {
      x += 0.002 * k;
      z -= 0.001 * k;
    }
    return [x, yy, z];
  }

  function tri(a, b, c, na, nb, nc, ua, ub, uc) {
    pos.push(...a, ...b, ...c);
    nor.push(...na, ...nb, ...nc);
    uv.push(...ua, ...ub, ...uc);
  }

  function nAt(nr, ny, i) {
    const a = (i / SIDES) * Math.PI * 2;
    return [nr * Math.sin(a), ny, nr * Math.cos(a)];
  }

  // ring uv: u around, v by height, outside in the top half, inside in the bottom half
  const uOf = (i) => i / SIDES;
  const vOut = (y) => 0.5 + 0.5 * (y / H);
  const vIn = (y) => 0.5 * (y / H) * 0.98;

  // outside wall: each band and ledge keeps its own normal, smooth around
  for (let s = 0; s < OUT.length - 1; s++) {
    const [r0, y0] = OUT[s];
    const [r1, y1] = OUT[s + 1];
    const dr = r1 - r0;
    const dy = y1 - y0;
    const len = Math.hypot(dr, dy);
    const nr = dy / len;
    const ny = -dr / len;
    for (let i = 0; i < SIDES; i++) {
      const p00 = P(r0, y0, i), p10 = P(r0, y0, i + 1);
      const p11 = P(r1, y1, i + 1), p01 = P(r1, y1, i);
      const n0 = nAt(nr, ny, i), n1 = nAt(nr, ny, i + 1);
      const u0 = [uOf(i), vOut(y0)], u1 = [uOf(i + 1), vOut(y0)];
      const u2 = [uOf(i + 1), vOut(y1)], u3 = [uOf(i), vOut(y1)];
      tri(p00, p10, p11, n0, n1, n1, u0, u1, u2);
      tri(p00, p11, p01, n0, n1, n0, u0, u2, u3);
    }
  }

  // rim top, facing up
  {
    const [ro, yo] = OUT[OUT.length - 1];
    for (let i = 0; i < SIDES; i++) {
      const o0 = P(ro, yo, i), o1 = P(ro, yo, i + 1);
      const n0 = P(RIM_IN, yo, i), n1 = P(RIM_IN, yo, i + 1);
      const up = [0, 1, 0];
      const uo0 = [uOf(i), 0.995], uo1 = [uOf(i + 1), 0.995];
      tri(o0, o1, n1, up, up, up, uo0, uo1, uo1);
      tri(o0, n1, n0, up, up, up, uo0, uo1, uo0);
    }
  }

  // inside wall, facing in, in two pieces so the split only moves the upper one
  {
    const YM = 0.08;
    const RM = FLOOR_R + ((YM - FLOOR_Y) / (H - FLOOR_Y)) * (RIM_IN - FLOOR_R);
    const dr = RIM_IN - FLOOR_R;
    const dy = H - FLOOR_Y;
    const len = Math.hypot(dr, dy);
    // normal points to the axis and up
    const nr = -dy / len;
    const ny = dr / len;
    const rows = [[FLOOR_R, FLOOR_Y], [RM, YM], [RIM_IN, H]];
    for (let s = 0; s < 2; s++) {
      const [r0, y0] = rows[s];
      const [r1, y1] = rows[s + 1];
      for (let i = 0; i < SIDES; i++) {
        const a0 = P(r0, y0, i), a1 = P(r0, y0, i + 1);
        const b1 = P(r1, y1, i + 1), b0 = P(r1, y1, i);
        const n0 = nAt(nr, ny, i), n1 = nAt(nr, ny, i + 1);
        const ua0 = [uOf(i), vIn(y0)], ua1 = [uOf(i + 1), vIn(y0)];
        const ub1 = [uOf(i + 1), vIn(y1)], ub0 = [uOf(i), vIn(y1)];
        tri(a0, b1, a1, n0, n1, n1, ua0, ub1, ua1);
        tri(a0, b0, b1, n0, n0, n1, ua0, ub0, ub1);
      }
    }
  }

  // inside floor, facing up, and outside underside, facing down; each a fan
  {
    const cIn = [0, FLOOR_Y, 0];
    const cOut = [0, 0, 0];
    const up = [0, 1, 0], dn = [0, -1, 0];
    const uIn = [0.25, 0.08]; // a flat patch of the inside colour
    const uBot = [0.25, 0.62]; // a flat patch of the outside colour
    for (let i = 0; i < SIDES; i++) {
      const a = P(FLOOR_R, FLOOR_Y, i), b = P(FLOOR_R, FLOOR_Y, i + 1);
      tri(cIn, a, b, up, up, up, uIn, uIn, uIn);
      const c = P(OUT[0][0], 0, i), d = P(OUT[0][0], 0, i + 1);
      tri(cOut, d, c, dn, dn, dn, uBot, uBot, uBot);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.55,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "plastic cup";
  const group = new THREE.Group();
  group.name = "plastic cup";
  group.add(mesh);
  return group;
}
