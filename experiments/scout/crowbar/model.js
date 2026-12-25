import * as THREE from "three";

// Crowbar: 610 mm of 22 mm six-sided bar. Built in millimetres: gooseneck at
// +X lying flat and hooking round towards +Z, flat slotted chisel at -X kicked
// up 20 degrees off its heel.

const R = 12.2, H = R * Math.sqrt(3) / 2;
const HOOK_R = 48, HOOK = 195, HOOK_SEGS = 11;
const rad = THREE.MathUtils.degToRad;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// ---- the centre line, walked from the chisel tip --------------------------
const SHANK_END = 552, KINK_A = 268, KINK_B = 312, BENT = 4.6;
const ARC = HOOK_R * rad(HOOK), HOOK_END = SHANK_END + ARC;
const CLAW_ROOT = HOOK_END + 14, CLAW_MID = CLAW_ROOT + 19, CLAW_TIP = CLAW_ROOT + 36;

const headings = [[0, 0], [KINK_A - 14, 0], [KINK_A + 14, -BENT / 2],
  [KINK_B - 14, -BENT / 2], [KINK_B + 14, -BENT], [SHANK_END, -BENT],
  [HOOK_END, HOOK - BENT], [CLAW_TIP, HOOK - BENT + 9]];
function yawAt(s) {
  for (let i = 1; i < headings.length; i++) {
    const [s0, a0] = headings[i - 1], [s1, a1] = headings[i];
    if (s <= s1) return rad(mix(a0, a1, clamp((s - s0) / (s1 - s0))));
  }
  return rad(headings[headings.length - 1][1]);
}
// the damage also lifts the bar a little where it kinked
const liftAt = s => s < 290 ? 6 * smooth(40, 330, s) : 6 * (1 - smooth(250, 545, s));

const line = [];
{
  let x = 0, z = 0;
  for (let s = 0; s <= CLAW_TIP + 1; s += 0.5) {
    line.push([x, z]);
    const a = yawAt(s + 0.25);
    x += Math.cos(a) * 0.5; z += Math.sin(a) * 0.5;
  }
}
function centre(s) {
  const i = clamp(s * 2, 0, line.length - 2), k = Math.floor(i), f = i - k;
  return new THREE.Vector3(mix(line[k][0], line[k + 1][0], f), liftAt(s), mix(line[k][1], line[k + 1][1], f));
}
const sideAt = s => { const a = yawAt(s); return new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)); };
const CHISEL_BEND = 20;
const pitchAt = s => rad(CHISEL_BEND) * (1 - smooth(54, 92, s));
function kickAt(s) {
  let y = 0;
  for (let u = s; u < 92; u += 1) y += Math.sin(pitchAt(u + 0.5)) * Math.min(1, 92 - u);
  return y;
}
function upAt(s) {
  const a = yawAt(s), p = pitchAt(s);
  return new THREE.Vector3(Math.cos(a) * Math.sin(p), Math.cos(p), Math.sin(a) * Math.sin(p));
}
const axis = s => centre(s).add(new THREE.Vector3(0, kickAt(s), 0));
const place = (s, n, b) => axis(s).addScaledVector(sideAt(s), n).addScaledVector(upAt(s), b);

// ---- cross sections -------------------------------------------------------
// hex corners, and where each goes as the bar is forged flat
const HEX = [[R, 0], [R / 2, H], [-R / 2, H], [-R, 0], [-R / 2, -H], [R / 2, -H]];
function ring(s, f = 0, t = R, w = H) {
  const flat = [[t, 0], [t, w], [-t, w], [-t, 0], [-t, -w], [t, -w]];
  return HEX.map((p, i) => place(s, mix(p[0], flat[i][0], f), mix(p[1], flat[i][1], f)));
}
// each station holds six facet edges [from, to]
function full(s, f, t, w) {
  const r = ring(s, f, t, w);
  return { s, c: axis(s), edges: r.map((p, i) => ({ a: p, b: r[(i + 1) % 6], sa: s, sb: s })) };
}
// a station in a slotted end: g is half the slot's width
function split(s, t, w, g) {
  const e = (n0, b0, n1, b1) => ({ a: place(s, n0, b0), b: place(s, n1, b1), sa: s, sb: s });
  return { s, c: axis(s), t, w, g, edges: [
    e(t, g, t, w), e(t, w, -t, w), e(-t, w, -t, g),
    e(-t, -g, -t, -w), e(-t, -w, t, -w), e(t, -w, t, -g)] };
}

// a chisel section: half thickness t, half width w, k sets the side bevel
function blade(s, t, w, k) {
  const r = [[w, 0], [w * k, t], [-w * k, t], [-w, 0], [-w * k, -t], [w * k, -t]].map(([n, b]) => place(s, n, b));
  return { s, c: axis(s), t, w, k, edges: r.map((p, i) => ({ a: p, b: r[(i + 1) % 6], sa: s, sb: s })) };
}
const CH_TIP = 0, CH_ROOT = 21, SLOT = 4.6;

function buildStations() {
  const chTip = blade(CH_TIP, 1.3, 13.2, 0.84), chRoot = blade(CH_ROOT, 2.6, 13.4, 0.82);
  const mid = [chRoot, blade(45, 4.4, 13, 0.76), blade(66, 7.4, 12.4, 0.64)];
  for (const s of [88, KINK_A, KINK_B]) mid.push(full(s, 0));
  for (let i = 0; i <= HOOK_SEGS; i++) {
    const s = SHANK_END + ARC * i / HOOK_SEGS;
    const f = smooth(0.62, 1.02, i / HOOK_SEGS);
    mid.push(full(s, f, mix(R, 6.8, f), mix(H, 14.4, f)));
  }
  mid.push(full(CLAW_ROOT, 1, 5.4, 16.6));
  const clRoot = split(CLAW_ROOT, 5.4, 16.6, 0);
  const lower = [clRoot, split(CLAW_MID, 3.5, 18.2, 4.8), split(CLAW_TIP, 1.5, 17.6, 8.4)];
  // the upper prong snapped off part way, on a slant
  const stub = split(CLAW_ROOT + 10.5, 4.4, 17.5, 2.7);
  const slant = [1.6, -1.2, 0.4, 2.6];
  const move = (edge, which, key, ds) => {
    const s = stub.s + ds, k = which === "a" ? "sa" : "sb";
    const p = edge[which].clone().add(centre(s).sub(centre(stub.s)));
    edge[which] = p; edge[k] = s;
  };
  // corners of the break: inner+, outer+, outer-, inner-
  move(stub.edges[0], "a", 0, slant[0]); move(stub.edges[0], "b", 1, slant[1]);
  move(stub.edges[1], "a", 1, slant[1]); move(stub.edges[1], "b", 2, slant[2]);
  move(stub.edges[2], "a", 2, slant[2]); move(stub.edges[2], "b", 3, slant[3]);
  return { chisel: [chTip, chRoot], mid, lower, upper: [clRoot, stub] };
}

// ---- texture atlas --------------------------------------------------------
const TS = 512, BAND = 26;
const STRIPS = [[0, KINK_A], [KINK_A, SHANK_END], [SHANK_END, CLAW_TIP]];
const stripOf = s => s < KINK_A ? 0 : s < SHANK_END ? 1 : 2;
const uvFacet = (strip, s, j, a) => {
  const [s0, s1] = STRIPS[strip];
  return [(2 + (s - s0) / (s1 - s0) * (TS - 4)) / TS, 1 - (strip * 6 * BAND + j * BAND + 0.6 + a * (BAND - 1.2)) / TS];
};
const SPARE_Y = 18 * BAND; // 468: slot walls, chisel edges, broken face
const uvSpare = (x0, x1, fx, fy) => [(x0 + 3 + fx * (x1 - x0 - 6)) / TS, 1 - (SPARE_Y + 4 + fy * 36) / TS];

// ---- geometry -------------------------------------------------------------
function buildGeometry(st) {
  const pos = [], nor = [], uv = [];
  const v = new THREE.Vector3(), u = new THREE.Vector3();
  const faceNormal = (a, b, c) => new THREE.Vector3().crossVectors(v.subVectors(b, a), u.subVectors(c, a)).normalize();
  function tri(p, n, t, inside) {
    const fn = faceNormal(p[0], p[1], p[2]);
    const mid = p[0].clone().add(p[1]).add(p[2]).divideScalar(3);
    const order = fn.dot(mid.sub(inside)) < 0 ? [0, 2, 1] : [0, 1, 2];
    const sign = order[1] === 2 ? -1 : 1;
    for (const i of order) {
      const nn = n ? n[i] : fn.clone().multiplyScalar(sign);
      pos.push(p[i].x, p[i].y, p[i].z); nor.push(nn.x, nn.y, nn.z); uv.push(...t[i]);
    }
  }
  const inner = (x, y) => x.c.clone().add(y.c).multiplyScalar(0.5);

  // six long facets, smooth along the bar, hard between the flats
  for (let j = 0; j < 6; j++) {
    const claw = j < 3 ? st.upper : st.lower;
    const col = [...st.chisel, ...st.mid.slice(1), ...claw.slice(1)];
    const faces = [];
    for (let i = 0; i + 1 < col.length; i++) {
      const p = col[i].edges[j], q = col[i + 1].edges[j];
      const n = new THREE.Vector3().crossVectors(v.subVectors(q.b, p.a), u.subVectors(q.a, p.b)).normalize();
      const out = p.a.clone().add(p.b).add(q.a).add(q.b).multiplyScalar(0.25).sub(inner(col[i], col[i + 1]));
      // inside a slotted prong the section centre lies in the slot; use the facet's own side
      const a = yawAt((col[i].s + col[i + 1].s) / 2), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      const want = [side.clone().add(new THREE.Vector3(0, 0.6, 0)), new THREE.Vector3(0, 1, 0), side.clone().negate().add(new THREE.Vector3(0, 0.6, 0)),
        side.clone().negate().add(new THREE.Vector3(0, -0.6, 0)), new THREE.Vector3(0, -1, 0), side.clone().add(new THREE.Vector3(0, -0.6, 0))][j];
      if (n.dot(want) < 0) n.negate();
      faces.push(n);
    }
    const norms = col.map((_, i) => {
      const n = new THREE.Vector3();
      if (i > 0) n.add(faces[i - 1]);
      if (i < faces.length) n.add(faces[i]);
      return n.normalize();
    });
    for (let i = 0; i + 1 < col.length; i++) {
      const p = col[i].edges[j], q = col[i + 1].edges[j];
      const strip = stripOf((col[i].s + col[i + 1].s) / 2);
      const P = [p.a, p.b, q.b, q.a];
      const T = [uvFacet(strip, p.sa, j, 0), uvFacet(strip, p.sb, j, 1), uvFacet(strip, q.sb, j, 1), uvFacet(strip, q.sa, j, 0)];
      const N = [norms[i], norms[i], norms[i + 1], norms[i + 1]];
      const c = p.a.clone().add(p.b).add(q.a).add(q.b).multiplyScalar(0.25).addScaledVector(faces[i], -2);
      if (i < 2 && (j === 1 || j === 4)) {
        // the slot parts the two broad faces; at its root both halves meet in one point
        const lerp = (e, a) => e.a.clone().lerp(e.b, a);
        if (i === 0) {
          const g = SLOT / p.a.distanceTo(p.b); // half the slot, as a share of the face
          for (const [a0, a1, b0, b1] of [[0, 0.5 - g, 0, 0.5], [0.5 + g, 1, 0.5, 1]]) {
            const Q = [lerp(p, a0), lerp(p, a1), lerp(q, b1), lerp(q, b0)];
            const Ta = [uvFacet(strip, p.sa, j, a0), uvFacet(strip, p.sa, j, a1), uvFacet(strip, q.sa, j, b1), uvFacet(strip, q.sa, j, b0)];
            tri([Q[0], Q[1], Q[2]], [norms[i], norms[i], norms[i + 1]], [Ta[0], Ta[1], Ta[2]], c);
            tri([Q[0], Q[2], Q[3]], [norms[i], norms[i], norms[i + 1]], [Ta[0], Ta[2], Ta[3]], c);
          }
        } else {
          const M = lerp(p, 0.5), Tm = uvFacet(strip, p.sa, j, 0.5);
          tri([P[0], M, P[3]], [N[0], N[0], N[3]], [T[0], Tm, T[3]], c);
          tri([M, P[2], P[3]], [N[0], N[2], N[3]], [Tm, T[2], T[3]], c);
          tri([M, P[1], P[2]], [N[0], N[1], N[2]], [Tm, T[1], T[2]], c);
        }
        continue;
      }
      tri([P[0], P[1], P[2]], [N[0], N[1], N[2]], [T[0], T[1], T[2]], c);
      tri([P[0], P[2], P[3]], [N[0], N[2], N[3]], [T[0], T[2], T[3]], c);
    }
  }

  // walls of the two slots
  for (const [list, up] of [[st.upper, 1], [st.lower, -1]]) {
    for (let i = 0; i + 1 < list.length; i++) {
      const wall = x => up > 0 ? [x.edges[0].a, x.edges[2].b, x.edges[0].sa, x.edges[2].sb]
        : [x.edges[5].b, x.edges[3].a, x.edges[5].sb, x.edges[3].sa];
      const [a, b] = wall(list[i]), [d, c] = wall(list[i + 1]);
      const into = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
      into.y += up * 3; // the prong's own metal is above the upper slot wall, below the lower
      const k0 = i / (list.length - 1), k1 = (i + 1) / (list.length - 1);
      const T = [uvSpare(0, 170, k0, 0), uvSpare(0, 170, k0, 1), uvSpare(0, 170, k1, 1), uvSpare(0, 170, k1, 0)];
      tri([a, b, c], null, [T[0], T[1], T[2]], into);
      tri([a, c, d], null, [T[0], T[2], T[3]], into);
    }
  }

  // the chisel's V: two walls and the two tips
  {
    const [tip, root] = st.chisel;
    for (const side of [1, -1]) {
      const g = side * SLOT;
      const a = place(tip.s, g, tip.t), b = place(tip.s, g, -tip.t), c = place(root.s, 0, -root.t), d = place(root.s, 0, root.t);
      const into = a.clone().add(b).add(c).add(d).multiplyScalar(0.25).addScaledVector(sideAt(10), side * 3);
      const T = [uvSpare(0, 170, 0, 0), uvSpare(0, 170, 0, 1), uvSpare(0, 170, 1, 1), uvSpare(0, 170, 1, 0)];
      tri([a, b, c], null, [T[0], T[1], T[2]], into);
      tri([a, c, d], null, [T[0], T[2], T[3]], into);
      const e = [a, place(tip.s, side * tip.w * tip.k, tip.t), place(tip.s, side * tip.w, 0), place(tip.s, side * tip.w * tip.k, -tip.t), b];
      const inside = place(tip.s + 5, side * 8, 0);
      const Te = [[0, 0], [0.7, 0], [1, 0.5], [0.7, 1], [0, 1]].map(([x, y]) => uvSpare(170, 340, x, y));
      for (let i = 1; i < 4; i++) tri([e[0], e[i], e[i + 1]], null, [Te[0], Te[i], Te[i + 1]], inside);
    }
  }
  // claw prong end
  const loopUp = x => [x.edges[0].a, x.edges[0].b, x.edges[1].b, x.edges[2].b];
  const loopDown = x => [x.edges[5].b, x.edges[5].a, x.edges[4].a, x.edges[3].a];
  const box = [[0, 0], [1, 0], [1, 1], [0, 1]];
  {
    const x = st.lower[2], p = loopDown(x);
    const a = yawAt(x.s), back = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(-4);
    const inside = p[0].clone().add(p[2]).multiplyScalar(0.5).add(back);
    const T = box.map(([fx, fy]) => uvSpare(170, 340, fx, fy));
    tri([p[0], p[1], p[2]], null, [T[0], T[1], T[2]], inside);
    tri([p[0], p[2], p[3]], null, [T[0], T[2], T[3]], inside);
  }
  // the broken face, a little torn
  {
    const stub = st.upper[1], p = loopUp(stub);
    const a = yawAt(stub.s), ahead = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const mid = p[0].clone().add(p[1]).add(p[2]).add(p[3]).multiplyScalar(0.25);
    const inside = mid.clone().addScaledVector(ahead, -8);
    mid.addScaledVector(ahead, 2.4);
    const T = box.map(([fx, fy]) => uvSpare(340, 512, fx, fy)), Tm = uvSpare(340, 512, 0.45, 0.55);
    for (let i = 0; i < 4; i++) tri([p[i], p[(i + 1) % 4], mid], null, [T[i], T[(i + 1) % 4], Tm], inside);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// ---- paint ----------------------------------------------------------------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647 - 56);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(p, size, seed = 0) {
  const x = p.x / size + seed * 17.3, y = p.y / size + seed * 5.1, z = p.z / size + seed * 9.7;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = t => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k);
  const h = (dx, dy, dz) => hash(i + dx, j + dy, k + dz);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), a), mix(h(0, 1, 0), h(1, 1, 0), a), b),
    mix(mix(h(0, 0, 1), h(1, 0, 1), a), mix(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
const rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
const PAINT = rgb(0x374351), FADED = rgb(0x465262), STEEL = rgb(0x66645f), BRIGHT = rgb(0x78756f),
  DARKSTEEL = rgb(0x55534e), RUST = rgb(0x574236), RUSTLIGHT = rgb(0x6a503e);
const blend = (c, d, t) => { c[0] = mix(c[0], d[0], t); c[1] = mix(c[1], d[1], t); c[2] = mix(c[2], d[2], t); };

function stampMask() {
  const c = document.createElement("canvas");
  c.width = 400; c.height = 48; // 4 px to the mm: 100 x 12
  const g = c.getContext("2d");
  g.font = "bold 31px Arial, Helvetica, sans-serif";
  g.textBaseline = "middle"; g.textAlign = "center";
  if ("letterSpacing" in g) g.letterSpacing = "3px";
  g.fillStyle = "#fff";
  g.fillText("FORGED  600", 200, 25, 390);
  const d = g.getImageData(0, 0, 400, 48).data;
  return (mm, n) => {
    const x = Math.round(mm * 4), y = Math.round(n * 4 + 24);
    return x < 0 || y < 0 || x >= 400 || y >= 48 ? 0 : d[(y * 400 + x) * 4 + 3] / 255;
  };
}

// colour of a point on one of the six long faces
function surface(p, s, j, a, stamp) {
  const q = new THREE.Vector3();
  const corner = Math.min(a, 1 - a) * R;          // mm to the nearest hex edge
  const soft = noise(p, 46, 1) - 0.5, fine = noise(p, 1.3, 2) - 0.5;
  const ragged = (noise(p, 17, 3) - 0.5) * 0.9 + (noise(p, 6, 4) - 0.5) * 0.55 + (noise(p, 2.4, 5) - 0.5) * 0.25;

  const col = PAINT.slice();
  blend(col, FADED, clamp((noise(p, 70, 6) - 0.42) * 1.5 + (j === 1 ? 0.22 : 0), 0, 0.65));

  // how hard this spot has been rubbed: both ends and the grip
  const chisel = 1 - smooth(42, 118, s);
  const claw = smooth(HOOK_END - 75, HOOK_END + 8, s);
  const grip = 1 - smooth(28, 92, Math.abs(s - 352));
  const end = Math.max(chisel, claw);
  const edge = 1 - smooth(0.4, 3.6, corner + ragged * 3);
  const atEnd = end * 1.25 + edge * smooth(0, 0.5, end) * 0.5 + ragged * 0.75 * smooth(0, 0.25, end);
  // the hand's wear is gentler: mostly thinned paint, steel along the corners
  const drawn = noise(q.set(p.x / 4, p.y, p.z), 6, 16) - 0.5; // drawn out along the bar
  const atGrip = grip * (0.58 + edge * 0.34) + (soft * 0.35 + drawn * 0.55 + ragged * 0.12) * smooth(0, 0.4, grip);
  const thin = Math.max(smooth(0.28, 0.62, atEnd), smooth(0.14, 0.62, atGrip));
  const bare = Math.max(smooth(0.52, 0.72, atEnd), smooth(0.42, 0.86, atGrip));
  const steel = STEEL.slice();
  blend(steel, DARKSTEEL, clamp((0.55 - noise(p, 23, 7)) * 1.6) * (1 - grip * 0.75) * 0.5);
  blend(steel, BRIGHT, Math.max(1 - smooth(4, 26, s + ragged * 14), smooth(CLAW_TIP - 26, CLAW_TIP - 3, s + ragged * 14)) * 0.85);
  blend(col, DARKSTEEL, thin * 0.3);
  blend(col, steel, bare);

  // brown film inside the hook: a soft core of 80 mm, thinning out past it both ways
  const drift = (noise(p, 15, 17) - 0.5) * 34 + (noise(p, 6, 18) - 0.5) * 12;
  const along = smooth(SHANK_END - 34, SHANK_END + 30, s + drift) * (1 - smooth(SHANK_END + 72, SHANK_END + 140, s + drift));
  if (along > 0) {
    const n = HEX[j][0] * (1 - a) + HEX[(j + 1) % 6][0] * a; // + is the inside of the curve
    const film = smooth(-0.75, 0.55, n / R + ragged * 0.75 + (along - 1) * 1.1) * smooth(0, 0.5, along);
    const rust = RUST.slice();
    blend(rust, RUSTLIGHT, clamp((noise(p, 9, 8) - 0.45) * 2.4));
    blend(rust, DARKSTEEL, clamp((noise(p, 2.1, 9) - 0.68) * 2.2));
    blend(col, rust, film * (0.8 + (noise(p, 4, 10) - 0.5) * 0.36));
  }

  // maker's stamp on the top flat
  if (j === 1 && s > 128 && s < 232) {
    const n = mix(R / 2, -R / 2, a), mm = s - 130;
    const worn = 0.55 + 0.45 * smooth(0.25, 0.6, noise(p, 11, 11));
    const cut = stamp(mm, n), lip = stamp(mm - 0.55, n - 0.65);
    blend(col, [13, 18, 27], cut * 0.8 * worn);
    blend(col, STEEL, clamp(lip - cut) * 0.75 * worn);
  }

  const k = 1 + fine * 0.14 + soft * 0.13 + (noise(p, 14, 12) - 0.5) * 0.07;
  return col.map(c => c * k);
}

function paint(st) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TS;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TS, TS);
  const put = (x, y, c) => {
    const i = (y * TS + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  };
  const stamp = stampMask();
  const col = [...st.chisel, ...st.mid.slice(1), ...st.lower.slice(1)];
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let strip = 0; strip < 3; strip++) {
    const [s0, s1] = STRIPS[strip];
    for (let x = 0; x < TS; x++) {
      const s = clamp(s0 + (x + 0.5 - 2) / (TS - 4) * (s1 - s0), 0, CLAW_TIP);
      let i = 0;
      while (i + 2 < col.length && col[i + 1].s < s) i++;
      const A = col[i], B = col[i + 1], f = clamp((s - A.s) / (B.s - A.s || 1));
      for (let j = 0; j < 6; j++) for (let y = 0; y < BAND; y++) {
        const a = clamp((y + 0.5 - 0.6) / (BAND - 1.2));
        p.lerpVectors(A.edges[j].a, A.edges[j].b, a);
        q.lerpVectors(B.edges[j].a, B.edges[j].b, a);
        p.lerp(q, f);
        put(x, strip * 6 * BAND + j * BAND + y, surface(p, s, j, a, stamp));
      }
    }
  }
  // spare patches: slot walls, chisel and claw edges, the break
  for (let y = SPARE_Y; y < TS; y++) for (let x = 0; x < TS; x++) {
    p.set(x * 0.5, y * 0.5, 3);
    const base = (x < 170 ? DARKSTEEL : x < 340 ? BRIGHT : STEEL).slice();
    let k = 1 + (noise(p, 1.2, 13) - 0.5) * 0.14 + (noise(p, 9, 14) - 0.5) * 0.16;
    if (x >= 340) { blend(base, BRIGHT, 0.55); k += (noise(p, 2.6, 15) - 0.5) * 0.28; }
    put(x, y, base.map(c => c * k));
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---- let it settle on the ground -----------------------------------------
function settle(geo) {
  const P = geo.attributes.position;
  const pts = [], com = new THREE.Vector3();
  let total = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length();
    com.addScaledVector(a.clone().add(b).add(c), area / 3); total += area;
    pts.push(a.clone(), b.clone(), c.clone());
  }
  com.divideScalar(total);
  // height of the centre of weight over the lowest point, for a small roll and pitch
  const height = (rx, rz) => {
    const up = new THREE.Vector3(Math.sin(rz), Math.cos(rz) * Math.cos(rx), -Math.cos(rz) * Math.sin(rx));
    let low = Infinity;
    for (const p of pts) low = Math.min(low, p.dot(up));
    return { h: com.dot(up) - low, up };
  };
  let rx = 0, rz = 0, step = rad(1);
  let best = height(0, 0);
  while (step > rad(0.001)) {
    let moved = false;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const t = height(rx + dx * step, rz + dz * step);
      if (t.h < best.h - 1e-7 && Math.abs(rx + dx * step) < 0.2 && Math.abs(rz + dz * step) < 0.2) {
        best = t; rx += dx * step; rz += dz * step; moved = true;
      }
    }
    if (!moved) step /= 2;
  }
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(best.up.normalize(), new THREE.Vector3(0, 1, 0)));
}

export default function make() {
  const st = buildStations();
  const geo = buildGeometry(st);
  const map = paint(st);
  settle(geo);
  geo.rotateY(rad(-15));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.35 }));
  mesh.name = "crowbar";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "crowbar";
  group.add(mesh);
  return group;
}
