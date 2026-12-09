import * as THREE from "three";

// A 12 oz foam cup found as junk: 90 mm rim, 57 mm base, 105 mm tall, rolled bead rim.
// As found: yellowed and pebbled, coffee-stained inside, a bite out of the bead, a chip, a dent.

const N = 14; // sides round the cup

// Profile rings, bottom to top. r, y in metres. v is the pixel row (from the top) of the wall strip in the texture.
// bite: how much the bitten patch pulls this ring down (0 to 1).
const R = {
  A: { r: 0.0272, y: 0.0, v: 0, bite: 0 },        // base edge
  B: { r: 0.0285, y: 0.0035, v: 10, bite: 0 },    // top of the little foot
  C: { r: 0.0358, y: 0.05, v: 95, bite: 0, dent: 1 }, // outer wall, middle
  D: { r: 0.0432, y: 0.0945, v: 180, bite: 0.6 }, // outer wall, under the bead
  E: { r: 0.0452, y: 0.0995, v: 190, bite: 1 },   // bead, widest
  F: { r: 0.0432, y: 0.104, v: 200, bite: 1 },    // bead, top outside
  G: { r: 0.0398, y: 0.104, v: 210, bite: 1 },    // bead, top inside
  H: { r: 0.0384, y: 0.099, v: 216, bite: 0.8 },  // inside, under the bead
  I: { r: 0.0341, y: 0.05, v: 300, bite: 0, dent: 1 }, // inner wall, middle
  J: { r: 0.0268, y: 0.006, v: 384, bite: 0 },    // inner floor edge
};

const BITE_I = 2; // index of the bitten spot (front right)
const CHIP_I = 9; // a smaller chip
const DENT_I = 11; // a push-in on the wall

function biteWeight(i) {
  const d = Math.min(Math.abs(i - BITE_I), N - Math.abs(i - BITE_I));
  return d === 0 ? 1 : d === 1 ? 0.75 : d === 2 ? 0.12 : 0;
}
function chipWeight(i) {
  const d = Math.min(Math.abs(i - CHIP_I), N - Math.abs(i - CHIP_I));
  return d === 0 ? 1 : d === 1 ? 0.3 : 0;
}
function dentWeight(i) {
  const d = Math.min(Math.abs(i - DENT_I), N - Math.abs(i - DENT_I));
  return d === 0 ? 1 : d === 1 ? 0.5 : 0;
}

// small fixed wobble so it is not a perfect lathe
const wob = [0.0, 0.4, -0.3, 0.2, 0.5, -0.2, -0.5, 0.1, 0.3, -0.4, 0.0, 0.4, -0.3, 0.2];

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // base foam, slightly yellowed
  g.fillStyle = "#e9e4d6";
  g.fillRect(0, 0, S, S);

  // pebbled foam: many small beads, drawn again at the edges so the strip wraps
  function pebble(x, y, rad, light) {
    for (const dx of [-S, 0, S]) {
      const cx = x + dx;
      if (cx < -8 || cx > S + 8) continue;
      g.fillStyle = light ? "rgba(255,252,242,0.4)" : "rgba(120,110,90,0.16)";
      g.beginPath(); g.arc(cx + (light ? -0.6 : 0.8), y + (light ? -0.6 : 0.8), rad, 0, 7); g.fill();
    }
  }
  for (let k = 0; k < 9000; k++) {
    const x = rnd() * S, y = rnd() * S;
    const rad = 0.7 + rnd() * 1.5;
    pebble(x, y, rad, false);
    pebble(x, y, rad * 0.8, true);
  }

  // outer wall (rows 10 to 180): faint grime, a seam line, smudges
  for (let k = 0; k < 14; k++) {
    const x = rnd() * S, y = 14 + rnd() * 160, rad = 14 + rnd() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(120,100,60,0.16)"); gr.addColorStop(1, "rgba(120,100,60,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.fillStyle = "rgba(110,95,70,0.35)"; // glued seam, up the back
  g.fillRect(S * 0.5 - 1, 10, 2, 170);
  g.fillStyle = "rgba(255,255,255,0.35)";
  g.fillRect(S * 0.5 + 1, 10, 1.5, 170);
  // darker dirt toward the base
  const gb = g.createLinearGradient(0, 10, 0, 90);
  gb.addColorStop(0, "rgba(90,75,50,0.28)"); gb.addColorStop(1, "rgba(90,75,50,0)");
  g.fillStyle = gb; g.fillRect(0, 10, S, 80);

  // bead (rows 180 to 216): greyer, grubby
  g.fillStyle = "rgba(130,115,85,0.22)"; g.fillRect(0, 180, S, 36);
  for (let k = 0; k < 40; k++) {
    g.fillStyle = "rgba(70,55,35,0.25)";
    g.fillRect(rnd() * S, 182 + rnd() * 32, 2 + rnd() * 5, 1 + rnd() * 2);
  }
  // torn foam where the bite is (u = 2/14)
  const bx = (BITE_I / N) * S;
  for (let k = 0; k < 160; k++) {
    const x = bx + (rnd() - 0.5) * 80, y = 180 + rnd() * 36;
    g.fillStyle = rnd() < 0.5 ? "rgba(140,120,80,0.5)" : "rgba(250,245,230,0.7)";
    g.beginPath(); g.arc(x, y, 1 + rnd() * 2.5, 0, 7); g.fill();
  }
  const cx2 = (CHIP_I / N) * S;
  for (let k = 0; k < 50; k++) {
    const x = cx2 + (rnd() - 0.5) * 45, y = 180 + rnd() * 36;
    g.fillStyle = rnd() < 0.5 ? "rgba(140,120,80,0.45)" : "rgba(250,245,230,0.6)";
    g.beginPath(); g.arc(x, y, 1 + rnd() * 2, 0, 7); g.fill();
  }

  // inner wall (rows 216 to 384): coffee tide line and drips
  const tide = (x) => 292 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11 + 1) * 5;
  g.beginPath(); g.moveTo(0, 384);
  for (let x = 0; x <= S; x += 4) g.lineTo(x, tide(x));
  g.lineTo(S, 384); g.closePath();
  g.fillStyle = "rgba(150,100,45,0.5)"; g.fill();
  g.beginPath(); // darker tide edge
  for (let x = 0; x <= S; x += 4) (x ? g.lineTo(x, tide(x)) : g.moveTo(x, tide(x)));
  g.strokeStyle = "rgba(95,60,25,0.6)"; g.lineWidth = 3; g.stroke();
  for (let k = 0; k < 16; k++) { // drips above the line
    const x = rnd() * S, len = 10 + rnd() * 50;
    g.fillStyle = "rgba(140,95,45,0.2)"; g.fillRect(x, tide(x) - len, 1.5 + rnd() * 2, len * 0.6);
  }
  const gi = g.createLinearGradient(0, 330, 0, 384);
  gi.addColorStop(0, "rgba(90,55,20,0)"); gi.addColorStop(1, "rgba(90,55,20,0.5)");
  g.fillStyle = gi; g.fillRect(0, 330, S, 54);

  // discs at the bottom of the sheet: inner floor (centre 64,448), outer base (centre 192,448), radius 60
  const floorG = g.createRadialGradient(64, 448, 0, 64, 448, 60);
  floorG.addColorStop(0, "#5a4028"); floorG.addColorStop(0.6, "#76593a"); floorG.addColorStop(1, "#8d6c45");
  g.fillStyle = floorG; g.beginPath(); g.arc(64, 448, 62, 0, 7); g.fill();
  g.fillStyle = "#e0d9c6"; g.beginPath(); g.arc(192, 448, 62, 0, 7); g.fill();
  for (let k = 0; k < 120; k++) {
    const a = rnd() * 7, rr = Math.sqrt(rnd()) * 56;
    g.fillStyle = "rgba(120,110,90,0.22)";
    g.beginPath(); g.arc(192 + Math.cos(a) * rr, 448 + Math.sin(a) * rr, 1.5 + rnd() * 2, 0, 7); g.fill();
  }
  g.strokeStyle = "rgba(100,90,70,0.4)"; g.lineWidth = 2;
  g.beginPath(); g.arc(192, 448, 48, 0, 7); g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const pos = [], uv = [], idx = [];
  const S = 512;

  // a ring of N+1 vertices (the seam is doubled) with its deformation
  function ring(k, uvFn) {
    const p = R[k];
    const first = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const m = i % N;
      const a = (m / N) * Math.PI * 2;
      let r = p.r + wob[m] * 0.0005;
      let y = p.y;
      // bite, chip: the bead is pulled down and in
      const bw = biteWeight(m) * p.bite;
      const cw = chipWeight(m) * p.bite;
      y -= bw * 0.008 + cw * 0.004;
      r -= bw * 0.003 + cw * 0.0008;
      // dent: the wall pushed in
      if (p.dent) r -= dentWeight(m) * 0.0035;
      // a little out of round
      const x = Math.cos(a) * r * 1.0;
      const z = Math.sin(a) * r * 0.98;
      pos.push(x, y, z);
      uv.push(...uvFn(i, a));
    }
    return first;
  }
  const strip = (k) => (i) => [i / N, 1 - R[k].v / S];
  const disc = (cx, cy, rad) => (i, a) => [(cx + Math.cos(a) * rad) / S, 1 - (cy + Math.sin(a) * rad) / S];

  // join two rings; "up" says which way the face looks
  function band(a, b, flip) {
    for (let i = 0; i < N; i++) {
      const a0 = a + i, a1 = a + i + 1, b0 = b + i, b1 = b + i + 1;
      if (flip) idx.push(a0, b0, a1, a1, b0, b1);
      else idx.push(a0, a1, b0, a1, b1, b0);
    }
  }
  function fan(centreXYZ, centreUV, r, flip) {
    const c = pos.length / 3;
    pos.push(...centreXYZ); uv.push(...centreUV);
    for (let i = 0; i < N; i++) idx.push(c, flip ? r + i : r + i + 1, flip ? r + i + 1 : r + i);
  }

  // the wall strip, one shared ring per step so the shading runs on smoothly
  const names = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  const rings = {};
  for (const k of names) rings[k] = ring(k, strip(k));
  // outside faces outward for A to G, the bead top and inside faces in
  for (let n = 0; n < names.length - 1; n++) band(rings[names[n]], rings[names[n + 1]], true);

  // base underside and inner floor, with their own vertices and a hard edge
  const baseRing = ring("A", disc(192, 448, 60));
  fan([0, 0, 0], [192 / S, 1 - 448 / S], baseRing, true);
  const floorRing = ring("J", disc(64, 448, 60));
  fan([0, R.J.y, 0], [64 / S, 1 - 448 / S], floorRing, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // match the normals across the doubled seam
  const nrm = geo.getAttribute("normal");
  const starts = [...names.map((k) => rings[k]), baseRing, floorRing];
  for (const s of starts) {
    const a = s, b = s + N;
    const nx = nrm.getX(a) + nrm.getX(b), ny = nrm.getY(a) + nrm.getY(b), nz = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(nx, ny, nz) || 1;
    nrm.setXYZ(a, nx / l, ny / l, nz / l);
    nrm.setXYZ(b, nx / l, ny / l, nz / l);
  }

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.95,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "foam cup";

  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
