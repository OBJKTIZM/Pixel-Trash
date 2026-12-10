import * as THREE from "three";

// A dried orange peel taken off in one spiral, lying. One lofted strip:
// skin outside, thick pale pith inside, curled at the edges and slumped.

const N = 34; // segments along the strip
const HALF = N / 2; // segments per texture row
const TURNS = 1.85;
const TEX = 512;
const ROW_H = 128;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function hash(ix, iy, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o = 3) {
  let a = 0.5, f = 1, t = 0, n = 0;
  for (let i = 0; i < o; i++) {
    t += a * vnoise(x * f, y * f, s + i * 17);
    n += a; a *= 0.5; f *= 2;
  }
  return t / n;
}
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- the strip's centre line and rings ----------
const RX = 56, RZ = 42, RY = 27;

function centre(t) {
  const lat = lerp(-1.02, 1.08, t);
  const ph = 0.4 + Math.PI * 2 * TURNS * t;
  const c = Math.cos(lat);
  const rn = 1 + 0.2 * (fbm(t * 5, 3.1, 5, 2) - 0.5) * 2;
  const sag = 1 - 0.18 * Math.sin(Math.PI * t); // slumped: the middle coils sink and spread
  const x = RX * c * Math.cos(ph) * rn * (1 + 0.1 * Math.sin(Math.PI * t));
  const z = RZ * c * Math.sin(ph) * rn;
  const tail = 5 * sstep(0.9, 1, t) * sstep(0.9, 1, t); // the free tail lifts and curls
  const y = RY * Math.sin(lat) * 0.88 * sag + 4 * (fbm(t * 6, 9.2, 7, 2) - 0.5) * 2 + tail;
  return new THREE.Vector3(x, y, z);
}

function buildRings() {
  const rings = [];
  for (let j = 0; j <= N; j++) {
    const t = j / N;
    const P = centre(t);
    const e = 0.004;
    const T = centre(Math.min(1, t + e)).sub(centre(Math.max(0, t - e))).normalize();
    const out = new THREE.Vector3(P.x / (RX * RX), P.y / (RY * RY), P.z / (RZ * RZ)).normalize();
    let B = new THREE.Vector3().crossVectors(T, out).normalize();
    let Nn = new THREE.Vector3().crossVectors(B, T).normalize();
    const roll = 0.8 * (fbm(t * 9, 1.7, 11, 2) - 0.5) * 2;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const B2 = B.clone().multiplyScalar(cr).addScaledVector(Nn, sr);
    const N2 = Nn.clone().multiplyScalar(cr).addScaledVector(B, -sr);

    // width: pointed tips, full in the middle, dried narrower than fresh
    let w = 15 * (0.22 + 0.78 * sstep(0.0, 0.1, t)) * (1 - 0.8 * sstep(0.86, 1.0, t));
    w *= 1 + 0.22 * (fbm(t * 11, 4.4, 3, 2) - 0.5) * 2;
    const cup = (5.8 + 3 * (fbm(t * 8, 7.7, 21, 2) - 0.5) * 2) * (0.5 + 0.5 * sstep(0, 0.15, t) * (1 - 0.6 * sstep(0.88, 1, t)));
    const nL = (fbm(t * 13, 2.2, 31, 2) - 0.5) * 2;
    const nR = (fbm(t * 13, 8.8, 37, 2) - 0.5) * 2;
    const wL = w * 0.5 * (1 + 0.2 * nL), wR = w * 0.5 * (1 + 0.2 * nR);
    const cupL = cup + 3.6 * nL, cupR = cup - 3.6 * nR;

    const lump = 0.7 * (fbm(t * 14, 5.5, 41, 2) - 0.5) * 2;
    const thickTop = (1.9 + lump) * (0.5 + 0.5 * sstep(0, 0.12, t) * (1 - 0.5 * sstep(0.9, 1, t)));
    const thickBot = (1.6 - 0.5 * lump) * (0.5 + 0.5 * sstep(0, 0.12, t) * (1 - 0.5 * sstep(0.9, 1, t)));

    const edgeL = P.clone().addScaledVector(B2, -wL).addScaledVector(N2, -cupL);
    const edgeR = P.clone().addScaledVector(B2, wR).addScaledVector(N2, -cupR);
    rings.push({
      top: [edgeL.clone(), P.clone().addScaledVector(N2, thickTop), edgeR.clone()],
      bot: [edgeL.clone(), P.clone().addScaledVector(N2, -thickBot), edgeR.clone()],
      N2,
    });
  }

  // real bumps where the mould blooms are biggest
  const blooms = [{ j: 9.5, s: 1.5, h: 2.0 }, { j: 26.5, s: 1.1, h: 1.3 }];
  for (const b of blooms) {
    for (let j = 0; j <= N; j++) {
      const k = Math.exp(-Math.pow((j - b.j) / b.s, 2));
      if (k < 0.02) continue;
      const r = rings[j];
      r.top[1].addScaledVector(r.N2, b.h * k);
      r.top[0].addScaledVector(r.N2, b.h * k * 0.45);
      r.top[2].addScaledVector(r.N2, b.h * k * 0.35);
    }
  }

  // sit it on the ground, centre the box
  const box = new THREE.Box3();
  for (const r of rings) for (const p of [...r.top, ...r.bot]) box.expandByPoint(p);
  const c = box.getCenter(new THREE.Vector3());
  const off = new THREE.Vector3(-c.x, -box.min.y, -c.z);
  for (const r of rings) for (const p of [...r.top, ...r.bot]) p.add(off);
  return rings;
}

// ---------- texture ----------
function paintTexture(rings) {
  const canvas = document.createElement("canvas");
  canvas.width = TEX; canvas.height = TEX;
  const ctx = canvas.getContext("2d");

  // row lengths in mm, and ground contact along the rings (edge L, centre, edge R)
  const rowLen = [0, 0];
  for (let j = 0; j < N; j++) rowLen[j < HALF ? 0 : 1] += rings[j].top[1].distanceTo(rings[j + 1].top[1]);
  const contact = rings.map((r) => {
    const f = (p) => clamp(1 - p.y / 6, 0, 1);
    return [f(r.top[0]), f(r.top[1]), f(r.top[2])];
  });
  const contactAt = (jf, sf) => {
    jf = clamp(jf, 0, N - 0.001);
    const j = Math.floor(jf), fj = jf - j;
    const g = (k) => (sf < 0.5 ? lerp(contact[k][0], contact[k][1], sf * 2) : lerp(contact[k][1], contact[k][2], (sf - 0.5) * 2));
    return lerp(g(j), g(j + 1), fj);
  };

  const img = ctx.createImageData(TEX, TEX);
  const d = img.data;
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  for (let y = 0; y < TEX; y++) {
    const row = Math.floor(y / ROW_H);
    const skin = row < 2;
    const rr = skin ? row : row - 2;
    const sf = (y - row * ROW_H) / ROW_H;
    const Y = sf * 16; // mm across
    const edge = Math.abs(sf - 0.5) * 2;
    for (let x = 0; x < TEX; x++) {
      const u = x / TEX;
      const Xmm = u * rowLen[rr] + rr * 250;
      const jf = rr * HALF + u * HALF;
      const con = contactAt(jf, sf);
      let c;
      const g = hash(x, y, 99);
      if (skin) {
        const n1 = fbm(Xmm * 0.05, Y * 0.12, 3);
        c = mix([190, 100, 26], [138, 72, 24], sstep(0.3, 0.7, n1));
        // mid grain: oil-gland mottling
        const n2 = fbm(Xmm * 0.7, Y * 0.7, 8, 3);
        const k = 0.82 + 0.36 * n2;
        c = [c[0] * k, c[1] * k, c[2] * k];
        // dried edges darken
        c = mix(c, [92, 46, 18], 0.55 * sstep(0.6, 1.0, edge));
        // browning patches
        const n3 = fbm(Xmm * 0.07, Y * 0.2, 13);
        c = mix(c, [112, 56, 20], 0.6 * sstep(0.58, 0.74, n3));
        // dull pale dusty bloom
        const n4 = fbm(Xmm * 0.1, Y * 0.3, 41);
        c = mix(c, [200, 140, 70], 0.2 * sstep(0.62, 0.8, n4));
        // wrinkles across the strip
        const wv = Math.sin(Xmm * 0.42 + fbm(Xmm * 0.05, Y * 0.2, 5) * 9 + Y * 0.08);
        const crease = Math.pow(1 - Math.abs(wv), 9);
        c = mix(c, [40, 26, 14], 0.55 * crease * (0.5 + 0.5 * fbm(Xmm * 0.2, Y * 0.5, 6)));
        // long dry cracks along the length
        const cv = Math.pow(1 - Math.abs(Math.sin(Y * 0.55 + fbm(Xmm * 0.04, 1, 9) * 8)), 14);
        c = mix(c, [46, 30, 16], 0.3 * cv * sstep(0.4, 0.8, fbm(Xmm * 0.06, Y * 0.3, 17)));
        // dirt and the wet dark line where it lay
        const dirt = fbm(Xmm * 0.5, Y * 0.5, 23, 3);
        c = mix(c, [84, 52, 28], clamp(con * (0.4 + 0.5 * dirt), 0, 0.65));
        c = mix(c, [36, 26, 18], 0.5 * sstep(0.6, 1, con) * sstep(0.4, 0.7, fbm(Xmm * 0.2, Y * 0.4, 29)));
        c = mix(c, [96, 72, 48], 0.22 * edge * edge * sstep(0.5, 0.8, fbm(Xmm * 0.4, Y * 0.8, 33)));
      } else {
        const n1 = fbm(Xmm * 0.05, Y * 0.12, 51);
        c = mix([236, 200, 118], [200, 152, 70], sstep(0.3, 0.75, n1));
        // yellowed patches
        const ny = fbm(Xmm * 0.08, Y * 0.2, 53);
        c = mix(c, [226, 168, 52], 0.45 * sstep(0.5, 0.72, ny));
        // fibres run along the strip
        const fib = fbm(Xmm * 0.12, Y * 3.2, 57, 3);
        const fk = 0.78 + 0.5 * fib;
        c = [c[0] * fk, c[1] * fk, c[2] * fk];
        const fib2 = fbm(Xmm * 0.5, Y * 6, 59, 2);
        c = mix(c, [236, 218, 160], 0.25 * sstep(0.62, 0.8, fib2));
        // spongy mottling
        const sp = fbm(Xmm * 0.9, Y * 0.9, 61, 2);
        c = [c[0] * (0.88 + 0.24 * sp), c[1] * (0.88 + 0.24 * sp), c[2] * (0.88 + 0.24 * sp)];
        // browning from the cut edges and the crease
        c = mix(c, [140, 84, 30], 0.7 * sstep(0.74, 1.0, edge));
        c = mix(c, [190, 126, 50], 0.4 * sstep(0.5, 0.8, edge));
        const nb = fbm(Xmm * 0.07, Y * 0.2, 65);
        c = mix(c, [160, 100, 36], 0.5 * sstep(0.6, 0.76, nb));
        // dirt lies in the crease down the middle
        const mid = Math.exp(-Math.pow((sf - 0.5) / 0.12, 2));
        c = mix(c, [120, 80, 36], 0.4 * mid * (0.4 + 0.8 * fbm(Xmm * 0.3, Y * 1, 67)));
        // wrinkle creases
        const wv = Math.sin(Xmm * 0.5 + fbm(Xmm * 0.05, Y * 0.2, 7) * 8);
        c = mix(c, [86, 60, 30], 0.4 * Math.pow(1 - Math.abs(wv), 10));
        const dirt = fbm(Xmm * 0.5, Y * 0.5, 71, 3);
        c = mix(c, [96, 66, 36], clamp(con * 0.3 * (0.5 + dirt), 0, 0.5));
      }
      // 1px grain everywhere
      const gk = 0.9 + 0.2 * g;
      const o = (y * TEX + x) * 4;
      d[o] = clamp(c[0] * gk, 0, 255);
      d[o + 1] = clamp(c[1] * gk, 0, 255);
      d[o + 2] = clamp(c[2] * gk, 0, 255);
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // ----- overlays: dabs in mm-space ellipses (2 px/mm along, 8 px/mm across) -----
  const rnd = mulberry(7);
  const PXM_X = TEX / 250, PXM_Y = ROW_H / 16;
  const inRow = (row, fn) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(0, row * ROW_H, TEX, ROW_H); ctx.clip();
    fn();
    ctx.restore();
  };
  const dab = (row, u, sf, rmm, rgb, alpha, soft = 0.55) => {
    const x = u * TEX, y = (row + sf) * ROW_H;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(PXM_X * rmm, PXM_Y * rmm);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`);
    gr.addColorStop(soft, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha * 0.55})`);
    gr.addColorStop(1, `rgba(${rgb[0]},${rgb[1]},${rgb[2]},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  // skin dimples (oil-gland pits) with a lit rim
  for (let row = 0; row < 2; row++) {
    inRow(row, () => {
      for (let i = 0; i < 620; i++) {
        const u = rnd(), sf = 0.04 + 0.92 * rnd();
        const r = 0.55 + rnd() * 0.7;
        dab(row, u, sf, r * 1.2, [226, 140, 56], 0.18, 0.3);
        dab(row, u, sf + 0.006, r, [84, 38, 12], 0.26 + rnd() * 0.12, 0.5);
      }
      // dried fine pits and specks
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = rnd() < 0.7 ? "rgba(48,30,16,0.22)" : "rgba(190,146,96,0.2)";
        ctx.beginPath();
        ctx.ellipse(rnd() * TEX, (row + rnd()) * ROW_H, 0.8 + rnd() * 1.2, 1.5 + rnd() * 3, 0, 0, 6.3);
        ctx.fill();
      }
    });
  }

  // big soft stains: dark wet browning and pale dusty drying on the skin and pith
  for (let row = 0; row < 4; row++) {
    inRow(row, () => {
      for (let i = 0; i < 26; i++) {
        const u = rnd(), sf = rnd();
        dab(row, u, sf, 2 + rnd() * 6, row < 2 ? [78, 36, 12] : [130, 80, 28], 0.3 + rnd() * 0.2, 0.3);
      }
      for (let i = 0; i < 16; i++) {
        const u = rnd(), sf = rnd();
        dab(row, u, sf, 1.5 + rnd() * 3.5, row < 2 ? [214, 140, 60] : [240, 216, 150], 0.25, 0.3);
      }
    });
  }

  // grit stuck to the low edges and underside
  const grit = (row, rr, count) => {
    inRow(row, () => {
      for (let i = 0; i < count; i++) {
        const u = rnd(), sf = rnd();
        const jf = rr * HALF + u * HALF;
        const w = contactAt(jf, sf) * 0.8 + Math.pow(Math.abs(sf - 0.5) * 2, 3) * 0.5;
        if (rnd() > w) continue;
        const v = rnd();
        ctx.fillStyle = v < 0.5 ? "rgba(34,26,20,0.6)" : v < 0.8 ? "rgba(110,96,78,0.6)" : "rgba(150,138,118,0.55)";
        const s = 0.7 + rnd() * 1.4;
        ctx.beginPath();
        ctx.ellipse(u * TEX, (row + sf) * ROW_H, s, s * 2.6, 0, 0, 6.3);
        ctx.fill();
      }
    });
  };
  grit(0, 0, 1500); grit(1, 1, 1500); grit(2, 0, 900); grit(3, 1, 900);

  // mould: many soft dabs, a damp brown halo, black spots, white heart
  const mould = (row, rr, jc, sfc, spreadMM, count, scale = 1) => {
    const uc = (jc - rr * HALF) / HALF;
    const sx = spreadMM / rowLen[rr], sy = (spreadMM * 0.42) / 16;
    inRow(row, () => {
      dab(row, uc, sfc, spreadMM * 1.3 * scale, [84, 54, 24], 0.28, 0.5);
      for (let i = 0; i < count; i++) {
        const du = gauss() * sx * 1.2, ds = gauss() * sy * 1.2;
        const dist = Math.hypot(du / sx, ds / sy);
        if (rnd() < dist * 0.25) continue;
        const k = rnd();
        const r = (0.5 + rnd() * 1.4) * scale;
        let col, a;
        if (k < 0.26) { col = [214, 214, 196]; a = 0.3 + rnd() * 0.25; }
        else if (k < 0.56) { col = [112, 128, 92]; a = 0.4 + rnd() * 0.3; }
        else if (k < 0.78) { col = [88, 112, 100]; a = 0.35 + rnd() * 0.25; }
        else if (k < 0.88) { col = [176, 180, 162]; a = 0.4; }
        else { col = [22, 24, 20]; a = 0.75; }
        dab(row, uc + du, sfc + ds, k >= 0.88 ? r * 0.55 : r, col, a, 0.4);
      }
      // pale rim fuzz
      for (let i = 0; i < count * 0.4; i++) {
        const ang = rnd() * 6.28, rad = 0.9 + rnd() * 0.5;
        dab(row, uc + Math.cos(ang) * sx * rad * 1.1, sfc + Math.sin(ang) * sy * rad * 1.1, 0.5 * scale + rnd() * 0.5, [214, 218, 200], 0.25, 0.3);
      }
    });
  };
  mould(0, 0, 9.5, 0.5, 14, 400);
  mould(0, 0, 4.2, 0.78, 6, 90, 0.8);
  mould(0, 0, 14.5, 0.2, 5, 70, 0.8);
  mould(1, 1, 26.5, 0.45, 11, 260);
  mould(1, 1, 31, 0.2, 5, 70, 0.7);
  // a little on the pith side, damp in the crease
  mould(2, 0, 12.5, 0.5, 7, 150, 1);
  mould(3, 1, 22.5, 0.5, 6, 130, 1);
  mould(3, 1, 29, 0.7, 3.5, 40, 0.7);

  // wet dark patches where it touched the ground (a few glossy-looking smears)
  for (let row = 0; row < 4; row++) {
    const rr = row % 2;
    inRow(row, () => {
      for (let i = 0; i < 60; i++) {
        const u = rnd(), sf = rnd();
        const con = contactAt(rr * HALF + u * HALF, sf);
        if (rnd() > con * 0.9) continue;
        dab(row, u, sf, 1.2 + rnd() * 2.2, [52, 28, 12], 0.24, 0.4);
      }
    });
  }

  // pith fibres: thin pale and dark threads along the strip
  for (let row = 2; row < 4; row++) {
    inRow(row, () => {
      for (let i = 0; i < 260; i++) {
        const x = rnd() * TEX, y = (row + 0.04 + 0.92 * rnd()) * ROW_H, len = 14 + rnd() * 60;
        ctx.strokeStyle = rnd() < 0.55 ? "rgba(238,222,170,0.3)" : "rgba(104,76,36,0.28)";
        ctx.lineWidth = 1 + rnd();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len, y + (rnd() - 0.5) * 3);
        ctx.stroke();
      }
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry ----------
function buildGeometry(rings) {
  // ring-level indexed mesh for smooth normals
  const rid = (j, s, c) => (j * 2 + s) * 3 + c;
  const pos = [];
  for (let j = 0; j <= N; j++) {
    for (const arr of [rings[j].top, rings[j].bot]) for (const p of arr) pos.push(p.x, p.y, p.z);
  }
  const tris = []; // {i, a, b, c} each as [j, s, col]
  for (let i = 0; i < N; i++) {
    for (let s = 0; s < 2; s++) {
      for (let c = 0; c < 2; c++) {
        const a0 = [i, s, c], a1 = [i, s, c + 1], b0 = [i + 1, s, c], b1 = [i + 1, s, c + 1];
        if (s === 0) {
          tris.push({ i, v: [a0, b1, b0] }, { i, v: [a0, a1, b1] });
        } else {
          tris.push({ i, v: [a0, b0, b1] }, { i, v: [a0, b1, a1] });
        }
      }
    }
  }
  const tmp = new THREE.BufferGeometry();
  tmp.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  tmp.setIndex(tris.flatMap((t) => t.v.map(([j, s, c]) => rid(j, s, c))));
  tmp.computeVertexNormals();
  const nrm = tmp.getAttribute("normal");

  const P = [], Nn = [], UV = [];
  for (const t of tris) {
    for (const [j, s, c] of t.v) {
      const k = rid(j, s, c);
      P.push(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]);
      Nn.push(nrm.getX(k), nrm.getY(k), nrm.getZ(k));
      const half = t.i < HALF ? 0 : 1;
      const row = s === 0 ? half : 2 + half;
      const u = clamp((j - half * HALF) / HALF, 0, 1) * 0.994 + 0.003;
      const sf = c / 2;
      const v = 1 - (row + 0.04 + 0.92 * sf) / 4;
      UV.push(u, v);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  return g;
}

export default function make() {
  const rings = buildRings();
  const geo = buildGeometry(rings);
  const map = paintTexture(rings);
  const mat = new THREE.MeshStandardMaterial({
    map,
    roughness: 0.86,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "orange peel";
  const group = new THREE.Group();
  group.name = "orange-peel";
  // convert mm to metres
  mesh.scale.setScalar(0.001);
  group.add(mesh);
  return group;
}
