import * as THREE from "three";

// Blister pack, as found: a strip of ten, bent over a crease, eight bubbles
// crushed in with their foil torn out, two pills left. Authored in mm, scaled
// to metres at the end. Foil sheet at y=0, plastic flange 0.3 mm above it.

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const XC = 8.5;                         // crease line (mm along X)
const TH = (22 * Math.PI) / 180;        // fold angle, right part up
const COS = Math.cos(TH), SIN = Math.sin(TH);
const FLANGE_Y = 0.3;

// flat card coordinates -> bent world coordinates
function B(x, y, z) {
  const dx = x - XC;
  let X = x, Y = y;
  if (dx > 0) {
    X = XC + dx * COS - y * SIN;
    Y = dx * SIN + y * COS;
    Y += z * dx * 0.002 + (2.0 * Math.max(0, dx - 21.5)) / 20; // twist and end curl
  }
  Y += 3.5 * Math.max(0, (-28 - x) / 22) * ((z + 30) / 60);     // dog-eared corner
  return [X, Y, z];
}

// print coordinates (mm, origin at the region's top-left) of a flat point
const foilPrint = (x, z) => [x + 50, 30 - z];   // read from underneath
const topPrint = (x, z) => [x + 50, z + 30];
const RH = 256;                                  // region height in px
const PXMM = 512 / 100, PYMM = RH / 60;

function uvFoil(x, z) {
  const [px, py] = foilPrint(x, z);
  return [px / 100, 1 - (RH + py * PYMM) / 512];
}
function uvTop(x, z) {
  const [px, py] = topPrint(x, z);
  return [px / 100, 1 - (py * PYMM) / 512];
}

function drawTexture(holes, rnd) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const g = c.getContext("2d");

  function region(oy, isFoil) {
    g.save();
    g.beginPath(); g.rect(0, oy, 512, RH); g.clip();
    g.translate(0, oy);
    g.scale(PXMM, PYMM); // now in print mm: 100 x 60

    // base
    const grad = g.createLinearGradient(0, 0, 100, 60);
    if (isFoil) { grad.addColorStop(0, "#a9adb0"); grad.addColorStop(0.5, "#8f9498"); grad.addColorStop(1, "#9a9d9f"); }
    else { grad.addColorStop(0, "#a6aaa8"); grad.addColorStop(0.5, "#8e9496"); grad.addColorStop(1, "#999d9c"); }
    g.fillStyle = grad; g.fillRect(0, 0, 100, 60);

    // brushed lines
    for (let i = 0; i < 260; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)";
      g.fillRect(rnd() * 100, 0, 0.12 + rnd() * 0.15, 60);
    }

    const bubblePts = holes.all.map((h) => (isFoil ? foilPrint(h.x, h.z) : topPrint(h.x, h.z)));

    if (!isFoil) {
      // heat-seal cross-hatch on the flange
      g.save();
      g.beginPath(); g.rect(0, 0, 100, 60);
      bubblePts.forEach(([x, y]) => { g.moveTo(x + 7.6, y); g.arc(x, y, 7.6, 0, Math.PI * 2, true); });
      g.clip("evenodd");
      g.strokeStyle = "rgba(255,255,255,0.22)"; g.lineWidth = 0.18;
      for (let i = -60; i < 160; i += 0.9) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 60, 60); g.stroke();
        g.beginPath(); g.moveTo(i + 60, 0); g.lineTo(i, 60); g.stroke();
      }
      g.restore();
    }
    {
      // print (shows through the plastic from above, and on the foil's own side)
      g.fillStyle = "#8a2548"; g.fillRect(0, 0, 100, 3.4);
      g.fillStyle = "#16505e"; g.fillRect(0, 53.4, 100, 6.6);
      g.fillStyle = "#16505e";
      g.font = "bold 6.6px Arial, Helvetica, sans-serif"; g.textBaseline = "alphabetic";
      g.fillText("KELMORA", 5, 10.2);
      g.font = "bold 3.2px Arial, Helvetica, sans-serif";
      g.fillStyle = "#8a2548"; g.fillText("20 mg", 42, 10);
      g.fillStyle = "#e8e6dc"; g.font = "bold 2.6px Arial, Helvetica, sans-serif";
      g.fillText("10 TABLETS", 62, 9.6);
      g.fillText("LOT 4471K   EXP 03/27", 5, 57.6);
      g.fillText("KEEP DRY", 52, 57.6);
      g.lineWidth = 0.6; g.strokeStyle = "rgba(22,80,94,0.9)";
      bubblePts.forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 7.3, 0, Math.PI * 2); g.stroke(); });
      g.fillStyle = "#8a2548"; g.font = "bold 3px Arial, Helvetica, sans-serif"; g.textAlign = "center";
      ["MON", "TUE", "WED", "THU", "FRI"].forEach((d, i) => g.fillText(d, 16 + i * 17, 31));
      g.textAlign = "left";
      // arrow marks
      g.fillStyle = "rgba(28,85,96,0.8)";
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(14 + i * 17, 26.4); g.lineTo(18 + i * 17, 26.4); g.lineTo(16 + i * 17, 28.4); g.fill(); }
    }

    // fold crease: whitened line with a dark shadow beside it
    const cx = XC + 50;
    g.strokeStyle = "rgba(0,0,0,0.28)"; g.lineWidth = 0.5;
    g.beginPath(); for (let y = 0; y <= 60; y += 3) g.lineTo(cx + 0.5 + (rnd() - 0.5) * 0.3, y); g.stroke();
    g.strokeStyle = "rgba(245,245,240,0.8)"; g.lineWidth = 0.7;
    g.beginPath(); for (let y = 0; y <= 60; y += 3) g.lineTo(cx + (rnd() - 0.5) * 0.3, y); g.stroke();

    // grime: stains, speckle, scratches
    for (let i = 0; i < 16; i++) {
      const x = rnd() * 100, y = rnd() * 60, r = 3 + rnd() * 9;
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, i % 3 ? "rgba(88,66,40,0.3)" : "rgba(40,36,30,0.28)"); rg.addColorStop(1, "rgba(88,66,40,0)");
      g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = rnd() < 0.7 ? "rgba(40,34,26,0.22)" : "rgba(255,255,255,0.18)";
      const s = 0.1 + rnd() * 0.35; g.fillRect(rnd() * 100, rnd() * 60, s, s);
    }
    g.lineWidth = 0.1;
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = rnd() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(30,26,20,0.3)";
      const x = rnd() * 100, y = rnd() * 60, a = rnd() * Math.PI, l = 2 + rnd() * 8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }

    // holes: ragged bright rim, then cut out
    holes.all.forEach((h) => {
      const pf = isFoil ? foilPrint : topPrint;
      const poly = (isFoil ? h.tear : h.pass).map(([dx, dz]) => pf(h.x + dx, h.z + dz));
      g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
      if (isFoil && h.torn) { g.lineWidth = 1.0; g.strokeStyle = "rgba(232,232,228,0.9)"; g.stroke(); }
      if (h.torn) {
        g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.fill(); g.restore();
      }
    });

    // rounded corners and the torn-off corner, cut from the whole region
    g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
    const r = 3.2;
    const corner = (x, y, sx, sy) => {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * r, y);
      g.arc(x + sx * r, y + sy * r, r, sy > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, sx * sy > 0);
      g.closePath();
    };
    // simple square-minus-quarter-circle corner cut-outs
    const cut = (x, y, sx, sy) => {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + sx * r, y);
      g.quadraticCurveTo(x + sx * 0.35, y + sy * 0.35, x, y + sy * r); g.closePath(); g.fill();
    };
    void corner;
    // corners in print coordinates (same for both regions' four corners)
    cut(0, 0, 1, 1); cut(100, 0, -1, 1); cut(0, 60, 1, -1);
    // torn-off corner at world (+50, +30): foil prints it top-right, top region bottom-right
    const tcy = isFoil ? 0 : 60, sy = isFoil ? 1 : -1;
    g.beginPath(); g.moveTo(100, tcy); g.lineTo(88, tcy); g.lineTo(91, tcy + sy * 3.2); g.lineTo(95.5, tcy + sy * 5.5);
    g.lineTo(100, tcy + sy * 11); g.closePath(); g.fill();
    // the rounded corner at that spot is covered by the tear; the cut above handles the others
    g.restore();

    g.restore();
  }

  region(0, false);
  region(RH, true);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const rnd = mulberry32(23);

  // ---- bubble layout --------------------------------------------------
  const colX = [-34, -17, 0, 17, 34];
  const rowZ = [-12, 12];
  const bubbles = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) bubbles.push({ x: colX[i], z: rowZ[j], i, j });
  const pillA = bubbles.find((b) => b.i === 1 && b.j === 1);   // white tablet
  const pillB = bubbles.find((b) => b.i === 4 && b.j === 0);   // capsule
  pillA.kind = "tablet"; pillB.kind = "capsule";
  const slumped = bubbles.find((b) => b.i === 3 && b.j === 0); // half-collapsed
  slumped.tall = true;

  bubbles.forEach((b) => {
    b.torn = !b.kind;
    // ragged tear in the foil, and the smaller opening through the plastic
    b.tear = []; b.pass = [];
    const a0 = rnd() * 6.28;
    for (let k = 0; k < 8; k++) {
      const a = a0 + (k / 8) * 6.2832 + (rnd() - 0.5) * 0.3;
      const r = 3.9 + rnd() * 1.2;
      b.tear.push([Math.cos(a) * r, Math.sin(a) * r]);
      b.pass.push([Math.cos(a) * 3.2, Math.sin(a) * 3.2]);
    }
  });
  const tex = drawTexture({ all: bubbles }, rnd);

  // ---- geometry accumulators (mm) ------------------------------------
  const mk = () => ({ pos: [], uv: [], col: [] });
  const foil = mk(), flange = mk(), clear = mk(), crush = mk(), pill = mk();

  const addTri = (t, a, b, c, uvs, col) => {
    t.pos.push(...a, ...b, ...c);
    if (uvs) t.uv.push(...uvs[0], ...uvs[1], ...uvs[2]);
    if (col) t.col.push(...col, ...col, ...col);
  };

  // sheets: 4 x 2 grid of the flat card
  const xs = [-50, -28, XC, 30, 50], zs = [-30, 0, 30];
  const sheet = (t, y, uvf) => {
    const V = (x, z) => ({ p: B(x, y, z), uv: uvf(x, z) });
    for (let a = 0; a < 4; a++) for (let b = 0; b < 2; b++) {
      const p00 = V(xs[a], zs[b]), p10 = V(xs[a + 1], zs[b]), p01 = V(xs[a], zs[b + 1]), p11 = V(xs[a + 1], zs[b + 1]);
      addTri(t, p00.p, p11.p, p10.p, [p00.uv, p11.uv, p10.uv]);
      addTri(t, p00.p, p01.p, p11.p, [p00.uv, p01.uv, p11.uv]);
    }
  };
  sheet(foil, 0, uvFoil);
  sheet(flange, FLANGE_Y, uvTop);

  // ---- bubbles --------------------------------------------------------
  const ringPts = (cx, cz, n, rot, rBase, rVar, y, yVar, sx = 1, sz = 1) => {
    const out = [];
    for (let k = 0; k < n; k++) {
      const a = rot + (k / n) * Math.PI * 2 + (rVar ? (rnd() - 0.5) * 0.25 : 0);
      const r = rBase + (rVar ? (rnd() - 0.5) * rVar : 0);
      out.push([cx + Math.cos(a) * r * sx, FLANGE_Y + y + (yVar ? (rnd() - 0.5) * yVar : 0), cz + Math.sin(a) * r * sz]);
    }
    return out;
  };
  const T = (p) => B(p[0], p[1], p[2]);
  const wall = (t, lo, hi) => {
    const n = lo.length;
    for (let k = 0; k < n; k++) {
      const k2 = (k + 1) % n;
      addTri(t, T(lo[k]), T(lo[k2]), T(hi[k2]));
      addTri(t, T(lo[k]), T(hi[k2]), T(hi[k]));
    }
  };
  const fan = (t, ring, c, skip = []) => {
    for (let k = 0; k < ring.length; k++) if (!skip.includes(k)) addTri(t, T(c), T(ring[k]), T(ring[(k + 1) % ring.length]));
  };

  bubbles.forEach((b) => {
    if (b.kind) {
      // intact dome, 8 sides, flat-topped
      const lo = ringPts(b.x, b.z, 8, 0.39, 6.0, 0, 0, 0);
      const hi = ringPts(b.x, b.z, 8, 0.39, 3.9, 0, 4.8, 0);
      wall(clear, lo, hi);
      fan(clear, hi, [b.x, FLANGE_Y + 4.8, b.z]);
    } else {
      // pushed in: low irregular ring, crater in the middle
      const rot = rnd() * 6.28;
      const lo = ringPts(b.x, b.z, 6, rot, 6.3, 1.0, 0, 0);
      const topY = b.tall ? 3.2 : 1.5;
      const hi = ringPts(b.x, b.z, 6, rot + 0.2, b.tall ? 4.2 : 3.6, 1.4, topY, b.tall ? 1.4 : 1.6);
      wall(crush, lo, hi);
      const cy = b.tall ? 0.9 : -0.9 + rnd() * 0.5;
      const skip = b.tall ? [] : (b.i + b.j) % 3 === 0 ? [1, 2] : (b.i + b.j) % 3 === 1 ? [4] : [];
      fan(crush, hi, [b.x + (rnd() - 0.5) * 2.4, FLANGE_Y + cy, b.z + (rnd() - 0.5) * 2.4], skip);

      // foil petals folded out of the tear, hanging under the card
      const base = (k) => [b.x + b.tear[k][0], 0, b.z + b.tear[k][1]];
      const tipAt = (k) => [b.x + b.tear[k][0] * 0.35, -0.9, b.z + b.tear[k][1] * 0.35];
      [[0, 2, 1], [4, 6, 5]].forEach(([k0, k1, kt]) => {
        const ang = Math.atan2(b.tear[kt][1], b.tear[kt][0]);
        const uvp = uvFoil(b.x + Math.cos(ang) * 6.4, b.z + Math.sin(ang) * 6.4);
        addTri(foil, T(base(k0)), T(base(k1)), T(tipAt(kt)), [uvp, uvp, uvp]);
      });
    }
  });

  // pills inside the two whole bubbles (hexagonal bipyramids, tilted)
  const bip = (cx, cz, cy, rx, rz, h, yaw, tilt, colr) => {
    const rot = ([x, y, z]) => {
      // tilt about Z, then yaw about Y
      const x1 = x * Math.cos(tilt) - y * Math.sin(tilt), y1 = x * Math.sin(tilt) + y * Math.cos(tilt);
      const x2 = x1 * Math.cos(yaw) + z * Math.sin(yaw), z2 = -x1 * Math.sin(yaw) + z * Math.cos(yaw);
      return [cx + x2, cy + y1, cz + z2];
    };
    const ring = [];
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.2832; ring.push([Math.cos(a) * rx, 0, Math.sin(a) * rz]); }
    const top = [0, h, 0], bot = [0, -h, 0];
    for (let k = 0; k < 6; k++) {
      const a = ring[k], c = ring[(k + 1) % 6];
      addTri(pill, T(rot(a)), T(rot(c)), T(rot(top)), null, colr);
      addTri(pill, T(rot(c)), T(rot(a)), T(rot(bot)), null, colr);
    }
  };
  bip(pillA.x + 0.3, pillA.z - 0.2, FLANGE_Y + 1.9, 3.7, 3.7, 1.5, 0.4, 0.14, [0.92, 0.91, 0.86]);
  bip(pillB.x, pillB.z, FLANGE_Y + 1.9, 4.7, 2.2, 1.6, -0.35, -0.1, [0.80, 0.52, 0.22]);

  // ---- centre on the ground ------------------------------------------
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mnz = 1e9, mxz = -1e9;
  [foil, flange, clear, crush, pill].forEach((t) => {
    for (let i = 0; i < t.pos.length; i += 3) {
      mnx = Math.min(mnx, t.pos[i]); mxx = Math.max(mxx, t.pos[i]);
      mny = Math.min(mny, t.pos[i + 1]);
      mnz = Math.min(mnz, t.pos[i + 2]); mxz = Math.max(mxz, t.pos[i + 2]);
    }
  });
  const ox = -(mnx + mxx) / 2, oy = -mny, oz = -(mnz + mxz) / 2;

  const geo = (t) => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(t.pos.length);
    for (let i = 0; i < p.length; i += 3) {
      p[i] = (t.pos[i] + ox) * 0.001; p[i + 1] = (t.pos[i + 1] + oy) * 0.001; p[i + 2] = (t.pos[i + 2] + oz) * 0.001;
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    if (t.uv.length) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(t.uv), 2));
    if (t.col.length) g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(t.col), 3));
    g.computeVertexNormals();
    return g;
  };

  const foilMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2 });
  const flangeMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.05 });
  const clearMat = new THREE.MeshStandardMaterial({
    color: 0xb9d4dc, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide,
    roughness: 0.2, metalness: 0, flatShading: true,
  });
  const crushMat = new THREE.MeshStandardMaterial({ color: 0x9c9a8e, side: THREE.DoubleSide, roughness: 0.55, metalness: 0, flatShading: true });
  const pillMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0, flatShading: true });

  const group = new THREE.Group();
  group.name = "blister-pack";
  const add = (t, m, order = 0) => {
    const mesh = new THREE.Mesh(geo(t), m);
    mesh.renderOrder = order;
    group.add(mesh);
  };
  add(foil, foilMat);
  add(flange, flangeMat);
  add(crush, crushMat);
  add(pill, pillMat);
  add(clear, clearMat, 2);
  return group;
}
