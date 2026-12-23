import * as THREE from "three";

// 14 oz grease gun cartridge, lying along X: metal end at -X, open squashed end at +X.
const L = 0.235, R = 0.0272, SIDES = 12;
const X0 = -L / 2, X1 = L / 2;
const CY = R * Math.cos(Math.PI / SIDES);      // a flat face rests on the ground
const XM = X1 - 0.052;                         // where the squash starts
const XG = X1 - 0.010;                         // grease surface

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const span = (a, b) => a + (b - a) * rnd();

/* ---------- texture ---------- */
// outer wrap: cols 0..512 = -X to +X, rows 0..360 = degrees round (row = 225 - angle, angle 0 = front, 90 = top)
// bottom strip: metal end disc, grease disc, inner wall
function paint() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");

  const dab = (x, y, rx, ry, col, a) => {
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${col},${a})`);
    gr.addColorStop(0.55, `rgba(${col},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${col},0)`);
    g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const clip = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };

  const GREEN = "#5d7355", CREAM = "#bdae86", METAL = "#85857f";
  const DARK = "34,25,13", BROWN = "62,44,22", RUST = "104,66,38", DUST = "158,138,104";

  /* outer wrap */
  clip(0, 0, 512, 360, () => {
    g.fillStyle = GREEN; g.fillRect(0, 0, 512, 360);
    // cream band, with two thin rules
    g.fillStyle = CREAM; g.fillRect(137, 0, 232, 360);
    g.fillStyle = CREAM; g.fillRect(124, 0, 5, 360); g.fillRect(377, 0, 5, 360);

    // print, centred on the face that looks up and forward (row 180)
    const text = (s, x, y, size, col, w, font = "Arial Narrow, Arial, sans-serif") => {
      g.font = `900 ${size}px ${font}`; g.fillStyle = col;
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y, w);
    };
    const printSide = (y) => {
      g.fillStyle = "#44583f"; g.fillRect(148, y - 34, 210, 47);
      text("TORVALD", 253, y - 9, 44, CREAM, 194, "Impact, Arial Black, sans-serif");
      text("MULTI-PURPOSE GREASE", 253, y + 27, 22, "#3a3426", 214);
      text("LITHIUM  •  No. 2  •  HIGH TEMP", 253, y + 49, 14, "#6d3f2e", 210);
      text("14 OZ  (397 g)", 436, y + 30, 15, CREAM, 82);
      // oil drop mark
      g.fillStyle = "rgba(189,174,134,0.8)"; g.beginPath(); g.moveTo(436, y - 16);
      g.bezierCurveTo(441, y - 7, 447, y - 2, 447, y + 3);
      g.arc(436, y + 3, 11, 0, Math.PI);
      g.bezierCurveTo(425, y - 2, 431, y - 7, 436, y - 16); g.fill();
    };
    printSide(178);
    // back: small block of directions
    g.fillStyle = "rgba(58,52,38,0.6)";
    for (let k = 0; k < 6; k++) {
      let x = 180; const y = 30 + k * 7;
      while (x < 326) { const w = span(5, 17); g.fillRect(x, y, Math.min(w, 328 - x), 2.5); x += w + 3; }
    }
    // spiral-wound card seam
    g.lineWidth = 1.5;
    g.strokeStyle = "rgba(40,35,20,0.22)"; g.beginPath(); g.moveTo(20, 305); g.lineTo(505, 275); g.stroke();
    g.strokeStyle = "rgba(230,220,190,0.16)"; g.beginPath(); g.moveTo(20, 307); g.lineTo(505, 277); g.stroke();

    // sun fade on the top side, grime on the under side
    for (let k = 0; k < 90; k++) dab(span(20, 480), span(90, 170), span(20, 55), span(12, 30), "186,178,146", 0.035);
    for (let k = 0; k < 120; k++) dab(span(0, 512), span(285, 345), span(14, 45), span(8, 22), "70,58,36", 0.05);

    // grease soaked into the card round the open end: ragged, deepest at the edge
    const reach = [];
    for (let y = 0; y <= 360; y += 1) reach.push(0);
    const bumps = Array.from({ length: 9 }, () => [span(0, 360), span(14, 34), span(10, 42)]);
    const reachAt = (y) => 22 + bumps.reduce((s, [p, w, h]) => {
      const d = Math.min(Math.abs(y - p), 360 - Math.abs(y - p)); return s + h * Math.exp(-((d / w) ** 2));
    }, 0);
    for (let k = 0; k < 2100; k++) {
      const y = span(-6, 366), r = reachAt((y + 360) % 360), t = rnd() ** 1.5;
      dab(512 - t * r + span(-3, 3), y, span(3, 10), span(3, 10), rnd() < 0.7 ? DARK : BROWN, 0.2 * (1 - t * 0.6));
    }
    for (let k = 0; k < 420; k++) dab(span(494, 514), span(0, 360), span(4, 10), span(5, 14), DARK, 0.28);

    // wiped along the front side, dragged back from the mouth
    for (let k = 0; k < 1100; k++) {
      const t = rnd() ** 1.25, x = 505 - t * 215;
      const mid = 214 + t * 26, half = 36 * (1 - t * 0.65);
      const y = mid + (rnd() + rnd() - 1) * half;
      dab(x, y, span(7, 22) * (1 - t * 0.4), span(2, 6), rnd() < 0.7 ? DARK : BROWN, 0.21 * (1 - t * 0.55));
    }
    // dust stuck in the wipe
    for (let n = 0; n < 26; n++) {
      const t = rnd() ** 1.4, cx = 498 - t * 165, cy = 217 + t * 22 + (rnd() + rnd() - 1) * 27 * (1 - t * 0.5), s = span(3, 9) * (1 - t * 0.4);
      dab(cx, cy, s * 1.5, s * 0.8, DUST, 0.2);
      for (let k = 0; k < 11; k++) dab(cx + (rnd() + rnd() - 1) * s * 2.4, cy + (rnd() + rnd() - 1) * s, span(0.9, 2.2), span(0.8, 1.8), DUST, span(0.2, 0.45));
    }
    for (let k = 0; k < 70; k++) dab(span(420, 500), 220 + (rnd() + rnd() - 1) * 34, span(4, 11), span(3, 7), DUST, 0.17);

    // creases where the end is crushed: short tapered folds
    const crease = (x, y, len, ang) => {
      for (let i = 0; i < 40; i++) {
        const t = i / 39, w = Math.sin(t * Math.PI);
        const px = x + Math.cos(ang) * len * t + span(-0.6, 0.6), py = y + Math.sin(ang) * len * t + span(-0.6, 0.6);
        dab(px, py, 1 + 2.2 * w, 1 + 1.6 * w, "22,18,8", 0.2 * w);
        dab(px + 1, py - 2.6, 1 + 1.8 * w, 1 + 1.2 * w, "220,208,170", 0.17 * w);
      }
    };
    crease(505, 132, 78, Math.PI * 0.93);
    crease(506, 152, 52, Math.PI * 1.09);
    crease(504, 196, 62, Math.PI * 0.89);
    crease(500, 100, 44, Math.PI * 1.04);

    // bare card at the torn mouth
    for (let y = 0; y < 360; y += 2) dab(511, y, span(2, 3.6), 3, "164,138,96", span(0.35, 0.8));

    // crimped metal end wrapping onto the card
    g.fillStyle = METAL; g.fillRect(0, 0, 14, 360);
    g.fillStyle = "rgba(235,235,225,0.35)"; g.fillRect(4, 0, 3, 360);
    g.fillStyle = "rgba(30,28,22,0.55)"; g.fillRect(12, 0, 3, 360);
    g.fillStyle = "rgba(225,215,185,0.25)"; g.fillRect(15, 0, 2, 360);
    // rust on its edge, bleeding a little into the card
    const spots = Array.from({ length: 13 }, () => [span(0, 360), span(8, 30)]);
    for (const [p, s] of spots) {
      for (let k = 0; k < s * 6; k++) {
        const y = p + (rnd() + rnd() - 1) * s;
        dab((rnd() < 0.55 ? span(0, 5) : span(10, 16)) + span(-1, 3), y, span(1.5, 4.5), span(2, 5), rnd() < 0.75 ? RUST : "66,40,24", span(0.25, 0.55));
      }
      for (let k = 0; k < s * 1.6; k++) dab(14 + rnd() ** 2 * s * 1.3, p + (rnd() + rnd() - 1) * s * 0.7, span(2, 6), span(2, 4), RUST, 0.13);
    }
  });

  /* metal end disc: centre (74,438), 70 px = R */
  clip(0, 362, 148, 150, () => {
    g.fillStyle = METAL; g.fillRect(0, 362, 148, 150);
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(74, 438, r, 0, 7); g.stroke(); };
    for (let k = 0; k < 60; k++) dab(span(10, 138), span(374, 502), span(10, 30), span(10, 30), rnd() < 0.5 ? "150,150,142" : "66,64,56", 0.11);
    ring(68, 5, "rgba(215,215,205,0.55)");
    ring(57, 4, "rgba(32,30,24,0.6)");
    ring(52, 3, "rgba(220,220,210,0.4)");
    // pressed stiffening ring, lit from above
    const lg = g.createLinearGradient(0, 402, 0, 474);
    lg.addColorStop(0, "rgba(232,232,222,0.6)"); lg.addColorStop(1, "rgba(35,33,26,0.6)");
    ring(34, 5, lg);
    const lg2 = g.createLinearGradient(0, 406, 0, 470);
    lg2.addColorStop(0, "rgba(35,33,26,0.5)"); lg2.addColorStop(1, "rgba(232,232,222,0.45)");
    ring(29, 4, lg2);
    // rust round the edge, heavier low down, running down
    for (let k = 0; k < 850; k++) {
      let a = span(0, Math.PI * 2);
      if (rnd() < 0.45) a = Math.PI / 2 + (rnd() + rnd() - 1) * 1.3;
      const patch = 0.5 + 0.5 * Math.sin(a * 3 + 1.3) * Math.sin(a * 5 + 0.4);
      if (rnd() > 0.25 + patch) continue;
      const r = 70 - rnd() ** 2 * (8 + 16 * patch);
      dab(74 + Math.cos(a) * r, 438 + Math.sin(a) * r, span(2, 5.5), span(2, 5.5), rnd() < 0.7 ? RUST : "62,38,22", span(0.2, 0.5));
    }
    for (let k = 0; k < 90; k++) dab(74 + span(-22, 26), 486 + rnd() ** 2 * 18, span(2, 5), span(4, 9), RUST, 0.16);
  });

  /* grease surface: centre (222,438) */
  clip(148, 362, 148, 150, () => {
    g.fillStyle = "#261604"; g.fillRect(148, 362, 148, 150);
    for (let k = 0; k < 220; k++) dab(span(150, 294), span(366, 510), span(5, 20), span(4, 14), rnd() < 0.55 ? "84,54,14" : "8,5,2", span(0.15, 0.4));
    // smeared swirl where a finger or the plunger left it
    for (let i = 0; i < 70; i++) {
      const t = i / 69, a = 2.6 + t * 3.6, r = 34 - t * 20;
      dab(222 + Math.cos(a) * r, 438 + Math.sin(a) * r, 4 + 4 * Math.sin(t * 3.14), 3 + 3 * Math.sin(t * 3.14), "172,120,40", 0.34 * Math.sin(t * 3.14));
    }
    for (let k = 0; k < 16; k++) dab(span(184, 260), span(400, 476), span(0.8, 1.6), span(0.8, 1.4), DUST, 0.25);
  });

  /* inner wall: cols 298..512, row 364 = mouth, 436 = at the grease */
  clip(296, 362, 216, 150, () => {
    g.fillStyle = "#8c744a"; g.fillRect(296, 362, 216, 150);
    for (let k = 0; k < 500; k++) {
      const t = rnd() ** 0.6;
      dab(span(296, 512), 368 + t * 72, span(3, 11), span(4, 14), rnd() < 0.7 ? DARK : "80,52,18", 0.05 + 0.14 * t);
    }
    const lg = g.createLinearGradient(0, 414, 0, 436);
    lg.addColorStop(0, "rgba(30,20,9,0)"); lg.addColorStop(1, "rgba(22,14,6,0.8)");
    g.fillStyle = lg; g.fillRect(296, 414, 216, 98);
    g.fillStyle = "#a8926a"; g.fillRect(296, 362, 216, 8);   // cut edge of the card
    for (let k = 0; k < 110; k++) dab(span(296, 512), span(362, 372), span(2, 7), span(2, 5), DARK, span(0.15, 0.55));
  });

  /* fine grain and slow unevenness over everything */
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  const grid = (n) => {
    const v = Array.from({ length: (n + 1) * (n + 1) }, rnd);
    return (x, y) => {
      const fx = (x / 512) * n, fy = (y / 512) * n, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy; tx *= tx * (3 - 2 * tx); ty *= ty * (3 - 2 * ty);
      const at = (i, j) => v[j * (n + 1) + i];
      return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty - 0.5;
    };
  };
  const slow = grid(9), mid = grid(34), fine = grid(256);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 4;
    const m = 1 + slow(x, y) * 0.15 + mid(x, y) * 0.07 + fine(x, y) * 0.09 + (rnd() - 0.5) * 0.05;
    d[i] *= m; d[i + 1] *= m; d[i + 2] *= m;
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- shape ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const angle = (i) => THREE.MathUtils.degToRad(225 - 30 * i);
const roundRing = (x, r) => Array.from({ length: SIDES }, (_, i) => V(x, CY + r * Math.sin(angle(i)), r * Math.cos(angle(i))));

// the open end: pressed out of round, leaning a little, one dent on the top
function crushedRing() {
  const tilt = -0.55;
  const chew = [0, -0.6, -0.2, 0.3, -0.8, -2.6, -1.4, 0.2, -0.5, 0, 0.2, -0.3];
  const p = Array.from({ length: SIDES }, (_, i) => {
    const a = angle(i);
    let y = R * Math.sin(a) * 0.67, z = R * Math.cos(a) * 1.22;
    return V(X1 + chew[i] * 0.001, z * Math.sin(tilt) + y * Math.cos(tilt), z * Math.cos(tilt) - y * Math.sin(tilt));
  });
  // dent: the vertex at 75 degrees (top, toward the front) is pushed in toward the middle
  p[5].y -= 0.0082; p[5].z -= 0.0045; p[4].y -= 0.0012; p[6].y -= 0.0015;
  const low = Math.min(...p.map((v) => v.y));
  p.forEach((v) => (v.y -= low));
  return p;
}

export default function make() {
  seed = 11;
  const map = paint();
  const pos = [], nor = [], uv = [];

  // a smoothing group: triangles of { p: Vector3, k: smoothing key, t: [col,row] }, each facing roughly `out`
  function group(tris) {
    const sum = new Map();
    for (const tri of tris) {
      const [a, b, c] = tri.v;
      let n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
      if (n.dot(tri.out) < 0) { tri.v = [a, c, b]; n.negate(); }
      for (const v of tri.v) sum.set(v.k, (sum.get(v.k) || V(0, 0, 0)).add(n));
    }
    for (const tri of tris) for (const v of tri.v) {
      const n = sum.get(v.k).clone().normalize();
      pos.push(v.p.x, v.p.y, v.p.z); nor.push(n.x, n.y, n.z);
      uv.push(v.t[0] / 512, 1 - v.t[1] / 512);
    }
  }
  const centre = (ring) => ring.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(ring.length);
  // skin between two rings; dir +1 faces outward, -1 faces the axis
  // `flip` turns that quad's diagonal the other way, so it does not fold down into the dent
  function skin(A, B, tA, tB, dir, flip = -1) {
    const tris = [];
    const axis = centre(A).add(centre(B)).multiplyScalar(0.5);
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      const a0 = { p: A[i], k: "a" + i, t: tA(A[i], i) }, a1 = { p: A[j], k: "a" + j, t: tA(A[j], i + 1) };
      const b0 = { p: B[i], k: "b" + i, t: tB(B[i], i) }, b1 = { p: B[j], k: "b" + j, t: tB(B[j], i + 1) };
      const out = A[i].clone().add(A[j]).add(B[i]).add(B[j]).multiplyScalar(0.25).sub(axis);
      out.x = 0; out.multiplyScalar(dir);
      if (i === flip) tris.push({ v: [a0, a1, b0], out }, { v: [a1, b1, b0], out: out.clone() });
      else tris.push({ v: [a0, a1, b1], out }, { v: [a0, b1, b0], out: out.clone() });
    }
    return tris;
  }

  const metal = roundRing(X0, R);
  const mid = roundRing(XM, R);
  const mouth = crushedRing();
  const wrap = (p, i) => [Math.min(511.5, Math.max(0.5, ((p.x - X0) / L) * 512)), Math.min(359.5, Math.max(0.5, i * 30))];

  // card tube (one smooth skin over both bands)
  const share = (tris, a, b) => tris.forEach((t) => t.v.forEach((v) => (v.k = (v.k[0] === "a" ? a : b) + v.k.slice(1))));
  const t1 = skin(metal, mid, wrap, wrap, 1), t2 = skin(mid, mouth, wrap, wrap, 1, 4);
  share(t1, "p", "q"); share(t2, "q", "r");
  group([...t1, ...t2]);

  // pressed metal end: a sloping lip down to a sunk face
  const sunk = roundRing(X0 + 0.0045, R - 0.0046);
  const disc = (p) => [74 + (p.z / R) * 70, 438 - ((p.y - CY) / R) * 70];
  group(skin(metal, sunk, disc, disc, -1));
  const face = [];
  for (let i = 1; i < SIDES - 1; i++)
    face.push({ v: [0, i, i + 1].map((j) => ({ p: sunk[j], k: "d", t: disc(sunk[j]) })), out: V(-1, 0, 0) });
  group(face);

  // inside of the card, down to the grease
  // the grease has slumped: high against the back wall, low at the front, so it shows from the front
  const goo = mid.map((m, i) => {
    const x = Math.min(XG - mouth[i].z * 0.26 - (mouth[i].y - CY) * 0.08, mouth[i].x - 0.0035);
    return m.clone().lerp(mouth[i], (x - XM) / (mouth[i].x - XM));
  });
  const c = centre(goo);
  goo.forEach((q) => {
    q.y = Math.max(c.y + (q.y - c.y) * 0.91, 0.0012);
    q.z = c.z + (q.z - c.z) * 0.91;
  });
  group(skin(goo, mouth, (p, i) => [298.5 + i * (213 / SIDES), 436], (p, i) => [298.5 + i * (213 / SIDES), 364.5], -1, 4));
  const wallEnd = pos.length / 3;

  // grease surface, with a soft lump
  const gc = centre(goo); gc.x += 0.0045; gc.y -= 0.002; gc.z -= 0.002;
  const gt = (p) => [222 - (p.z / R) * 57, 438 - ((p.y - CY) / R) * 57];
  group(goo.map((p, i) => {
    const j = (i + 1) % SIDES;
    return { v: [{ p, k: "g" + i, t: gt(p) }, { p: goo[j], k: "g" + j, t: gt(goo[j]) }, { p: gc, k: "gc", t: gt(gc) }], out: V(1, 0, 0) };
  }));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.addGroup(0, wallEnd, 0);
  geo.addGroup(wallEnd, pos.length / 3 - wallEnd, 1);

  const card = new THREE.MeshStandardMaterial({ name: "card and metal", map, roughness: 0.78, metalness: 0.05 });
  const grease = new THREE.MeshStandardMaterial({ name: "grease", map, roughness: 0.42, metalness: 0 });
  const mesh = new THREE.Mesh(geo, [card, grease]);
  mesh.name = "cartridge";

  const g = new THREE.Group();
  g.name = "grease cartridge";
  g.add(mesh);
  return g;
}
