import * as THREE from "three";

// ---------- helpers ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const N = 12; // rope stations along its length
const SIDES = 5; // rope ring: 5 quads round (6 points, seam doubled for the uv)
const LEN = 0.9;
// three sheets spreading from the rope: [first station, last station, side (+z / -z)]
const SHEETS = [[0, 4, 1], [4, 8, -1], [8, 11, 1]];
// sheet profile: out from the rope, up, as a Z-fold with three layers (distance, height, wind)
const PROFILE = [
  [0, 0, 0],
  [0.065, 0.012, 0.25],
  [0.14, 0.02, 0.6], // first fold
  [0.085, 0.05, 0.75],
  [0.04, 0.052, 0.85], // second fold
  [0.12, 0.085, 1.0], // free end, lying over the top
];
const SU = [[0, 4 / 11], [4 / 11, 8 / 11], [8 / 11, 1]]; // each sheet's u range in the texture
const V0 = 0.34, V1 = 0.98; // sheet v range; rope sits below in v

// ---------- geometry ----------
function buildGeometry() {
  const R = rng(23);
  const pos = [], uv = [], red = [], idx = [];
  const H = Array.from({ length: N }, () => [R(), R(), R()]);
  const rope = []; // per station: centre and the ring points
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const x = (t - 0.5) * LEN + (H[i][0] - 0.5) * 0.012;
    const cz = 0.05 * Math.sin(Math.PI * 2 * t + 0.4);
    const cy = 0.024 + 0.014 * Math.sin(t * 17 + 1) + 0.016 * H[i][1];
    const r = 0.0185 + 0.006 * H[i][2];
    const tw = i * 0.62;
    const ring = [];
    for (let k = 0; k <= SIDES; k++) {
      const ang = (Math.PI * 2 * k) / SIDES;
      const a = Math.cos(ang) * r * 1.15, b = Math.sin(ang) * r * 0.8;
      const z = a * Math.cos(tw) - b * Math.sin(tw);
      const y = a * Math.sin(tw) + b * Math.cos(tw);
      ring.push([x, cy + y, cz + z]);
      pos.push(x, cy + y, cz + z);
      uv.push(t, 0.03 + 0.25 * (k / SIDES));
      red.push(0, 0, 0);
    }
    rope.push({ x, cy, cz, ring });
  }
  const W = SIDES + 1;
  for (let i = 0; i < N - 1; i++) {
    for (let k = 0; k < SIDES; k++) {
      const a = i * W + k, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // sheets: each spreads from the rope's side, creased over itself
  SHEETS.forEach(([s0, s1, side], si) => {
    const base = pos.length / 3;
    const cnt = s1 - s0 + 1;
    for (let q = 0; q < cnt; q++) {
      const i = s0 + q;
      const st = rope[i];
      // taper at both ends of the sheet
      const edgeF = q === 0 || q === cnt - 1 ? 0.55 : 1;
      const sc = edgeF * (0.85 + 0.35 * H[i][1]);
      const bump = 0.03 * Math.sin(i * 2.3 + si) * (edgeF > 0.9 ? 1 : 0.3) + 0.015 * H[i][0];
      // nearest ring point to the sheet's side
      let best = 0, bd = -9;
      for (let k = 0; k < SIDES; k++) {
        const d = (st.ring[k][2] - st.cz) * side;
        if (d > bd) { bd = d; best = k; }
      }
      const p0 = st.ring[best];
      const t = i / (N - 1);
      for (let j = 0; j < PROFILE.length; j++) {
        const [d, h, w] = PROFILE[j];
        let px, py, pz;
        if (j === 0) { px = p0[0]; py = p0[1]; pz = p0[2]; }
        else {
          const wob = Math.sin(i * 3.7 + j * 2.1 + si * 5);
          pz = st.cz + side * (d * sc + 0.012 * wob);
          py = Math.max(0.004, h * (0.8 + 0.6 * H[i][2]) + bump * (j / 5) + 0.012 * Math.sin(i * 1.9 + j * 2.9));
          px = st.x + 0.018 * Math.sin(i * 2.7 + j * 1.3 + si) * (j / 5);
        }
        pos.push(px, py, pz);
        uv.push(t, V0 + (V1 - V0) * (j / (PROFILE.length - 1)));
        red.push(w, 0, 0);
      }
    }
    const P = PROFILE.length;
    for (let q = 0; q < cnt - 1; q++) {
      for (let j = 0; j < P - 1; j++) {
        const a = base + q * P + j, b = a + 1, c = a + P, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(red, 3));
  g.setIndex(idx);
  g.computeBoundingBox();
  const bb = g.boundingBox;
  g.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  g.computeVertexNormals();
  return g;
}

// ---------- colour texture ----------
function makeColor() {
  const W = 1024;
  const cv = document.createElement("canvas");
  cv.width = cv.height = W;
  const x = cv.getContext("2d");
  const R = rng(5);
  const rnd = (a, b) => a + (b - a) * R();
  const yv = (v) => (1 - v) * W; // canvas y of a v
  const ySheetBottom = yv(V0) + 6; // sheets live above this
  const yRopeTop = yv(0.3);

  // 1. base: paler stretched film in the sheets (sun-bleached), dark grimy twist in the rope
  const g = x.createLinearGradient(0, 0, 0, ySheetBottom);
  g.addColorStop(0, "rgb(158,161,158)");
  g.addColorStop(1, "rgb(112,113,106)");
  x.fillStyle = g;
  x.fillRect(0, 0, W, W);
  x.fillStyle = "rgb(88,84,74)";
  x.fillRect(0, yRopeTop, W, W - yRopeTop);
  // broad soft blotches of fade and dirt, in both
  for (let i = 0; i < 80; i++) {
    const cx = R() * W, cy = R() * ySheetBottom, rad = rnd(60, 230);
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    const dark = R() < 0.55;
    const col = dark ? "60,52,38" : "225,230,228";
    gr.addColorStop(0, `rgba(${col},${rnd(0.18, 0.4)})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = gr;
    x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }

  // faded print on the sheets: pale blue bands and dashes, flaking
  for (const [u, vv] of [[0.04, 0.8], [0.4, 0.55], [0.77, 0.78]]) {
    x.save(); x.translate(u * W, yv(vv)); x.rotate(-0.1);
    x.fillStyle = "rgba(110,145,175,0.38)"; x.fillRect(0, -26, 200, 18);
    for (let k = 0; k < 9; k++) x.fillRect(k * 22, 6, 14, 34);
    x.restore();
  }

  // layers: patches where the film lies over itself, pale inside, dark dirty rim
  for (let i = 0; i < 30; i++) {
    const cx = R() * W, cy = rnd(20, ySheetBottom);
    const w = rnd(70, 200), h = rnd(60, 200), rot = rnd(-0.5, 0.5);
    x.save(); x.translate(cx, cy); x.rotate(rot);
    x.fillStyle = "rgba(235,238,236,0.22)"; x.fillRect(-w / 2, -h / 2, w, h);
    x.strokeStyle = "rgba(55,48,36,0.5)"; x.lineWidth = rnd(2, 5); x.strokeRect(-w / 2, -h / 2, w, h);
    x.restore();
  }
  // dirt packed along the two folds
  for (const f of [0.4, 0.8]) {
    const y = yv(V0 + (V1 - V0) * f);
    const gr = x.createLinearGradient(0, y - 34, 0, y + 34);
    gr.addColorStop(0, "rgba(50,42,30,0)"); gr.addColorStop(0.5, "rgba(50,42,30,0.6)"); gr.addColorStop(1, "rgba(50,42,30,0)");
    x.fillStyle = gr; x.fillRect(0, y - 34, W, 68);
  }
  // low edge of each sheet dirty, and the rope-side edge
  {
    const gr = x.createLinearGradient(0, ySheetBottom, 0, ySheetBottom - 90);
    gr.addColorStop(0, "rgba(55,46,34,0.6)"); gr.addColorStop(1, "rgba(55,46,34,0)");
    x.fillStyle = gr; x.fillRect(0, ySheetBottom - 90, W, 90);
  }

  // rope: spiralling light and dark bands (one full turn is 68 px along, so the seam joins)
  x.save();
  x.beginPath(); x.rect(0, yRopeTop, W, W - yRopeTop); x.clip();
  const P = 34, D = 68, bandH = W - yRopeTop;
  for (let k = -3; k < W / P + 4; k++) {
    const dark = k % 2 === 0;
    const x0 = k * P;
    x.fillStyle = dark ? "rgba(35,30,22,0.42)" : "rgba(205,210,208,0.34)";
    const wd = P * (0.3 + 0.25 * Math.sin(x0 * 0.021 + (dark ? 1 : 0)));
    x.beginPath();
    x.moveTo(x0, yRopeTop); x.lineTo(x0 + wd, yRopeTop);
    x.lineTo(x0 + wd + D, W); x.lineTo(x0 + D, W);
    x.closePath(); x.fill();
  }
  // thin sharp edges of each twist
  for (let k = -3; k < W / P + 4; k++) {
    x.strokeStyle = "rgba(25,20,14,0.5)"; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(k * P, yRopeTop); x.lineTo(k * P + D, W); x.stroke();
  }
  // grime in the twist, in patches
  for (let i = 0; i < 90; i++) {
    const cx = R() * W, cy = yRopeTop + R() * bandH, rad = rnd(20, 70);
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    gr.addColorStop(0, `rgba(28,22,14,${rnd(0.3, 0.55)})`); gr.addColorStop(1, "rgba(28,22,14,0)");
    x.fillStyle = gr; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
  }
  x.restore();

  // 2. fine grain, 1-4 px, everywhere
  for (let i = 0; i < 20000; i++) {
    const lt = R() < 0.5;
    x.fillStyle = lt ? `rgba(240,242,238,${rnd(0.1, 0.32)})` : `rgba(45,40,32,${rnd(0.1, 0.35)})`;
    x.fillRect(R() * W, R() * W, rnd(1, 4), rnd(1, 3));
  }
  x.lineWidth = 1;
  for (let i = 0; i < 800; i++) {
    const px = R() * W, py = R() * W, a = R() * 6.28, l = rnd(6, 26);
    x.strokeStyle = R() < 0.5 ? "rgba(235,238,232,0.3)" : "rgba(50,45,36,0.35)";
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // 3. creases with dirt in them
  for (let i = 0; i < 260; i++) {
    const px = R() * W, py = R() * ySheetBottom, a = R() * 6.28, l = rnd(20, 90);
    x.strokeStyle = `rgba(55,46,32,${rnd(0.25, 0.55)})`; x.lineWidth = rnd(1, 4);
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + rnd(-8, 8), py + Math.sin(a) * l * 0.5 + rnd(-8, 8), px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  // 5. water spots, pale centre and darker rim
  for (let i = 0; i < 24; i++) {
    const cx = R() * W, cy = R() * ySheetBottom, rad = rnd(10, 38);
    x.strokeStyle = "rgba(70,58,40,0.45)"; x.lineWidth = 2;
    x.beginPath(); x.arc(cx, cy, rad, 0, 6.28); x.stroke();
    x.fillStyle = "rgba(220,220,210,0.2)";
    x.beginPath(); x.arc(cx, cy, rad, 0, 6.28); x.fill();
  }
  // 6. scuffs: milky streaks
  for (let i = 0; i < 40; i++) {
    x.strokeStyle = `rgba(245,247,245,${rnd(0.15, 0.32)})`; x.lineWidth = rnd(3, 9);
    const px = R() * W, py = R() * W, a = rnd(-0.4, 0.4), l = rnd(40, 150);
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  // leaves and grit caught in the folds and the twist
  for (let i = 0; i < 14; i++) {
    const cx = R() * W, cy = i < 9 ? R() * ySheetBottom : yRopeTop + R() * bandH, l = rnd(14, 32);
    x.save(); x.translate(cx, cy); x.rotate(R() * 6.28);
    x.fillStyle = ["rgba(86,84,40,0.9)", "rgba(110,78,40,0.9)", "rgba(66,56,34,0.9)"][i % 3];
    x.beginPath(); x.ellipse(0, 0, l, l * 0.38, 0, 0, 6.28); x.fill();
    x.strokeStyle = "rgba(36,30,18,0.85)"; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(-l, 0); x.lineTo(l, 0); x.stroke();
    x.restore();
  }
  for (let i = 0; i < 320; i++) {
    x.fillStyle = `rgba(${rnd(34, 90) | 0},${rnd(28, 70) | 0},${rnd(18, 50) | 0},${rnd(0.5, 0.9)})`;
    x.fillRect(R() * W, R() * W, rnd(2, 5), rnd(2, 4));
  }
  // print flaking: speckles of base colour over it
  for (let i = 0; i < 500; i++) {
    x.fillStyle = `rgba(165,168,164,${rnd(0.4, 0.9)})`;
    for (const [u, vv] of [[0.04, 0.8], [0.4, 0.55], [0.77, 0.78]]) x.fillRect(u * W + R() * 210, yv(vv) - 30 + R() * 80, rnd(1, 4), rnd(1, 4));
  }

  // 4. broken edges and torn strips: cutouts, last, sheets only
  x.globalCompositeOperation = "destination-out";
  x.fillStyle = "#000";
  // free end (top of the canvas) sun-brittled and shredded
  for (let px = 0; px < W; px += 5) {
    const b = 25 + R() * 80 + (R() < 0.1 ? 90 : 0);
    x.beginPath(); x.moveTo(px, 0); x.lineTo(px + 5, 0); x.lineTo(px + 5, b * rnd(0.6, 1.1)); x.lineTo(px, b); x.closePath(); x.fill();
  }
  // sheet ends, left and right
  for (const [a, b] of SU) {
    for (let py = 0; py < ySheetBottom - 30; py += 6) {
      const d1 = rnd(3, 30) + (R() < 0.07 ? 40 : 0), d2 = rnd(3, 30) + (R() < 0.07 ? 40 : 0);
      x.fillRect(a * W, py, d1, 6);
      x.fillRect(b * W - d2, py, d2, 6);
    }
  }
  // long slits tearing the sheets into strips, running from the free end
  for (const [u, l, w] of [[0.05, 300, 5], [0.12, 240, 4], [0.19, 330, 6], [0.27, 200, 4], [0.42, 290, 5], [0.5, 210, 4], [0.59, 320, 6], [0.66, 240, 4], [0.77, 260, 5], [0.85, 330, 5], [0.92, 220, 4]]) {
    x.beginPath(); x.moveTo(u * W - w, 0); x.lineTo(u * W + w, 0); x.lineTo(u * W + 1, l); x.lineTo(u * W - 1, l); x.closePath(); x.fill();
  }
  for (let i = 0; i < 8; i++) {
    x.beginPath(); x.ellipse(R() * W, rnd(120, 560), rnd(8, 22), rnd(10, 36), R() * 3, 0, 6.28); x.fill();
  }
  x.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- normal map: crinkles ----------
function makeNormal() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const x = cv.getContext("2d");
  const R = rng(77);
  const rnd = (a, b) => a + (b - a) * R();
  x.fillStyle = "rgb(128,128,128)";
  x.fillRect(0, 0, S, S);
  x.filter = "blur(3px)";
  for (let i = 0; i < 70; i++) {
    const px = R() * S, py = R() * S, a = R() * 6.28, l = rnd(60, 190);
    x.strokeStyle = R() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)";
    x.lineWidth = rnd(4, 10);
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + rnd(-20, 20), py + Math.sin(a) * l * 0.5 + rnd(-20, 20), px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  x.filter = "blur(0.6px)";
  for (let i = 0; i < 1100; i++) {
    const px = R() * S, py = R() * S, a = R() * 6.28, l = rnd(8, 48);
    const hi = R() < 0.5;
    x.strokeStyle = hi ? `rgba(255,255,255,${rnd(0.3, 0.7)})` : `rgba(0,0,0,${rnd(0.3, 0.7)})`;
    x.lineWidth = rnd(1, 2.4);
    x.beginPath(); x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * l * 0.5 + rnd(-3, 3), py + Math.sin(a) * l * 0.5 + rnd(-3, 3));
    x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l);
    x.stroke();
  }
  x.filter = "none";
  const src = x.getImageData(0, 0, S, S).data;
  const Hh = (i, j) => src[(((j + S) % S) * S + ((i + S) % S)) * 4] / 255;
  const out = x.createImageData(S, S);
  const k = 2.6;
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (Hh(i + 1, j) - Hh(i - 1, j)) * k;
      const dy = (Hh(i, j + 1) - Hh(i, j - 1)) * k;
      const l = Math.hypot(dx, dy, 1);
      const o = (j * S + i) * 4;
      out.data[o] = (-dx / l * 0.5 + 0.5) * 255;
      out.data[o + 1] = (dy / l * 0.5 + 0.5) * 255;
      out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255;
      out.data[o + 3] = 255;
    }
  }
  x.putImageData(out, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const geo = buildGeometry();
  const mat = new THREE.MeshStandardMaterial({
    map: makeColor(),
    normalMap: makeNormal(),
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.6,
    metalness: 0.0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "shrink-wrap";
  const group = new THREE.Group();
  group.name = "shrink wrap";
  group.add(mesh);
  return group;
}
