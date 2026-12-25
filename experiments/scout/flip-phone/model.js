import * as THREE from "three";

// Flip phone lying open on its back. Built in millimetres, scaled to metres at the end.
// Lower half (keypad) points +Z, upper half (screen) points -Z and leans up 20 degrees.

const S = 512;
const HINGE_Z = -3.5, HINGE_Y = 8, BARREL_R = 6.2, BARREL_HALF = 23;

// atlas regions, in pixels
const R_KEYS = { x: 0, y: 0, w: 192, h: 360 };
const R_SCREEN = { x: 192, y: 0, w: 192, h: 360 };
const R_SIDE = [0, 1, 2].map((i) => ({ x: 384 + i * 42.67, y: 0, w: 42.67, h: 360 }));
const R_BACK = { x: 0, y: 368, w: 256, h: 144 };
const R_BARREL = { x: 256, y: 368, w: 168, h: 144 };
const R_CAP = { x: 424, y: 368, w: 88, h: 88 };
const R_PIN = { x: 424, y: 464, w: 88, h: 48 };

/* ---------- the outline of one half ---------- */

// Points run: hinge-left, hinge-right, down the right side, round the tip, up the left side.
// a = distance from the hinge end towards the tip; each point has its own outward normal.
function outline(len) {
  const r = 11;
  const k = r * (1 - Math.SQRT1_2);
  const d = Math.SQRT1_2;
  return [
    { x: -24, a: 3, n: [-1, 0] },
    { x: -21, a: 0, n: [0, -1] },
    { x: 21, a: 0, n: [0, -1] },
    { x: 24, a: 3, n: [1, 0] },
    { x: 24, a: len - r, n: [1, 0] },
    { x: 24 - k, a: len - k, n: [d, d] },
    { x: 24 - r, a: len, n: [0.08, 1] },
    { x: 0, a: len + 1.5, n: [0, 1] },
    { x: -24 + r, a: len, n: [-0.08, 1] },
    { x: -24 + k, a: len - k, n: [-d, d] },
    { x: -24, a: len - r, n: [-1, 0] },
  ];
}

// which side strip each outline segment uses (segment i runs from point i to i+1)
const STRIP_SEGS = [
  [2, 3, 4, 5, 6], // right side
  [7, 8, 9, 10, 0], // left side
  [1], // hinge end
];

function segmentStrips(pts) {
  const out = [];
  STRIP_SEGS.forEach((segs, strip) => {
    let s = 0;
    for (const i of segs) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const l = Math.hypot(q.x - p.x, q.a - p.a);
      out[i] = { strip, s0: s, s1: s + l };
      s += l;
    }
    for (const i of segs) out[i].total = s;
  });
  return out;
}

/* ---------- geometry ---------- */

class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(v) {
    // v: three of [position, normal, uvPixels]; wound to agree with the normals
    const [a, b, c] = v;
    const e1 = new THREE.Vector3().subVectors(b[0], a[0]);
    const e2 = new THREE.Vector3().subVectors(c[0], a[0]);
    const f = e1.cross(e2);
    const hint = new THREE.Vector3().add(a[1]).add(b[1]).add(c[1]);
    const list = f.dot(hint) < 0 ? [a, c, b] : v;
    for (const [pos, nor, uv] of list) {
      this.p.push(pos.x, pos.y, pos.z);
      this.n.push(nor.x, nor.y, nor.z);
      this.t.push(uv[0] / S, 1 - uv[1] / S);
    }
  }
  quad(a, b, c, d) { this.tri([a, b, c]); this.tri([a, c, d]); }
  geometry(matrix) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    if (matrix) g.applyMatrix4(matrix);
    g.scale(0.001, 0.001, 0.001);
    return g;
  }
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/**
 * One slim half. z0 is the hinge end, dir the way to the tip (+1 or -1).
 * rings: [{y, inset}] from back to inner face.
 */
function half(B, { z0, dir, len, rings, faceRect, skipHingeWall }) {
  const pts = outline(len);
  const strips = segmentStrips(pts);
  const at = (i, ring) => {
    const p = pts[i];
    return V(p.x - p.n[0] * ring.inset, ring.y, z0 + dir * (p.a - p.n[1] * ring.inset));
  };
  const height = rings[rings.length - 1].y - rings[0].y;

  for (let i = 0; i < pts.length; i++) {
    if (skipHingeWall && i === 1) continue;
    const j = (i + 1) % pts.length;
    const seg = strips[i];
    const region = R_SIDE[seg.strip];
    for (let k = 0; k < rings.length - 1; k++) {
      const lo = rings[k], hi = rings[k + 1];
      const corner = (idx, ring, s) => {
        const p = pts[idx];
        let [nx, nz] = p.n;
        const dy = hi.y - lo.y;
        const nor = V(nx * dy, hi.inset - lo.inset, dir * nz * dy).normalize();
        const t = (ring.y - rings[0].y) / height;
        const uv = [region.x + 1 + t * (region.w - 2), region.y + (s / seg.total) * region.h];
        return [at(idx, ring), nor, uv];
      };
      B.quad(corner(i, lo, seg.s0), corner(j, lo, seg.s1), corner(j, hi, seg.s1), corner(i, hi, seg.s0));
    }
  }

  // back and inner faces: flat fans, no centre point
  const zTip = z0 + dir * 90;
  const zMin = Math.min(z0, zTip);
  const cap = (ring, ny, uvOf) => {
    const vs = pts.map((_, i) => {
      const pos = at(i, ring);
      return [pos, V(0, ny, 0), uvOf(pos)];
    });
    for (let i = 1; i < vs.length - 1; i++) B.tri([vs[0], vs[i], vs[i + 1]]);
  };
  cap(rings[rings.length - 1], 1, (p) => [
    faceRect.x + ((p.x + 24) / 48) * faceRect.w,
    faceRect.y + ((p.z - zMin) / 91.5) * faceRect.h,
  ]);
  cap(rings[0], -1, (p) => [
    R_BACK.x + ((Math.abs(p.z - z0)) / 91.5) * R_BACK.w,
    R_BACK.y + ((p.x + 24) / 48) * R_BACK.h,
  ]);
}

function barrel(B) {
  const N = 12, L = BARREL_HALF, r = BARREL_R;
  const ring = (i) => {
    const a = ((i + 0.5) / N) * Math.PI * 2 + Math.PI / 2; // seam underneath-back
    return [Math.cos(a), Math.sin(a)];
  };
  for (let i = 0; i < N; i++) {
    const [y0, z0] = ring(i), [y1, z1] = ring(i + 1);
    const v = (x, c, s, k) => [
      V(x, c * r, s * r), V(0, c, s),
      [R_BARREL.x + ((x + L) / (2 * L)) * R_BARREL.w, R_BARREL.y + (k / N) * R_BARREL.h],
    ];
    B.quad(v(-L, y0, z0, i), v(L, y0, z0, i), v(L, y1, z1, i + 1), v(-L, y1, z1, i + 1));
  }
  for (const side of [-1, 1]) {
    const vs = [];
    for (let i = 0; i < N; i++) {
      const [c, s] = ring(i);
      vs.push([V(side * L, c * r, s * r), V(side, 0, 0),
        [R_CAP.x + R_CAP.w * (0.5 + 0.48 * s), R_CAP.y + R_CAP.h * (0.5 - 0.48 * c)]]);
    }
    for (let i = 1; i < N - 1; i++) B.tri([vs[0], vs[i], vs[i + 1]]);
  }
}

// the bare steel hinge pin, showing where the hinge has sprung
function pin(B, from, to) {
  const axis = new THREE.Vector3().subVectors(to, from).normalize();
  const u = new THREE.Vector3(1, 0, 0).cross(axis).normalize();
  const w = new THREE.Vector3().crossVectors(axis, u);
  const dirs = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
  });
  for (let i = 0; i < 3; i++) {
    const a = dirs[i], b = dirs[(i + 1) % 3];
    const v = (p, d, s, t) => [p.clone().addScaledVector(d, 1.5), d,
      [R_PIN.x + 4 + s * (R_PIN.w - 8), R_PIN.y + 4 + t * (R_PIN.h - 8)]];
    B.quad(v(from, a, 0, i / 3), v(to, a, 1, i / 3), v(to, b, 1, (i + 1) / 3), v(from, b, 0, (i + 1) / 3));
  }
}

/* ---------- texture ---------- */

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d", { willReadFrequently: true });

  let seed = 7411;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + rnd() * (b - a);

  const CASE = "#868883", BARE = "43,42,40", GRIME = "78,69,54";

  const dab = (x, y, r, rgb, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };
  // ragged soft patch made of many small dabs, densest in the middle
  const patch = (x, y, rx, ry, rgb, a, n, size = 1.1) => {
    for (let i = 0; i < n; i++) {
      const t = rnd() * Math.PI * 2, q = Math.pow(rnd(), 0.7);
      dab(x + Math.cos(t) * q * rx, y + Math.sin(t) * q * ry, between(0.45, 1.5) * size, rgb, a * between(0.5, 1));
    }
  };
  const rubbed = (x, y, rx, ry) => {
    patch(x, y, rx * 1.25, ry * 1.2, "58,56,52", 0.22, 70, 1.3); // dulled ring
    patch(x, y, rx * 0.75, ry * 0.8, BARE, 0.92, 130, 1.15);
    patch(x, y, rx * 1.15, ry * 1.15, BARE, 0.5, 120, 0.55);
  };
  const rrect = (x, y, w, h, r, fill) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = fill;
    g.fill();
  };
  // draw inside an atlas region using millimetres
  const region = (R, wmm, hmm, draw) => {
    g.save();
    g.beginPath();
    g.rect(R.x, R.y, R.w, R.h);
    g.clip();
    g.translate(R.x, R.y);
    g.scale(R.w / wmm, R.h / hmm);
    draw();
    g.restore();
  };

  g.fillStyle = CASE;
  g.fillRect(0, 0, S, S);

  // the slow yellowing of old plastic
  const yellow = (x, y, r, a) => dab(x, y, r, "170,140,72", a);

  /* lower half: keypad */
  region(R_KEYS, 48, 91.5, () => {
    yellow(40, 78, 46, 0.3);
    rrect(3.1, 3, 41.8, 82.4, [3, 3, 9, 9], "#333436");
    // a fine light edge below the recess, dark above
    g.lineWidth = 0.45;
    g.strokeStyle = "rgba(20,20,20,0.6)";
    g.beginPath(); g.moveTo(6, 3); g.lineTo(42, 3); g.stroke();
    g.strokeStyle = "rgba(190,190,180,0.3)";
    g.beginPath(); g.moveTo(12, 85.6); g.lineTo(36, 85.6); g.stroke();

    const key = (x, y, w, h, r, fill = "#7f807a") => {
      rrect(x - 0.45, y - 0.3, w + 0.9, h + 1.1, r + 0.4, "#141516"); // gap and shadow
      rrect(x, y, w, h, r, fill);
      rrect(x + 0.4, y + 0.15, w - 0.8, 0.55, 0.3, "rgba(232,230,214,0.65)");
      rrect(x + 0.4, y + h - 0.85, w - 0.8, 0.7, 0.3, "rgba(30,28,24,0.45)");
    };
    const text = (s, x, y, size, col, weight = "bold") => {
      g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = col;
      g.fillText(s, x, y);
    };

    key(5.2, 6, 11.3, 5.6, 2);
    key(31.5, 6, 11.3, 5.6, 2);
    g.fillStyle = "#2b2c2c";
    g.fillRect(8.6, 8.3, 4.6, 0.8);
    g.fillRect(34.8, 8.3, 4.6, 0.8);

    key(5.2, 16, 9, 7.4, 2.6);
    key(33.8, 16, 9, 7.4, 2.6);
    // call and hang-up marks
    const handset = (cx, cy, rot, col) => {
      g.save(); g.translate(cx, cy); g.rotate(rot);
      g.strokeStyle = col; g.lineWidth = 1.15; g.lineCap = "round";
      g.beginPath(); g.arc(0, 1.8, 2.8, Math.PI * 1.22, Math.PI * 1.78); g.stroke();
      rrect(-2.7, -0.5, 1.5, 1.6, 0.4, col);
      rrect(1.2, -0.5, 1.5, 1.6, 0.4, col);
      g.restore();
    };
    handset(9.7, 19.7, -0.7, "#3f6045");
    handset(38.3, 19.4, 0, "#804038");

    // round direction key
    const disc = (r, col, dy = 0) => {
      g.beginPath(); g.arc(24, 16.4 + dy, r, 0, Math.PI * 2);
      g.fillStyle = col; g.fill();
    };
    disc(8.3, "#111213", 0.45);
    disc(7.7, "#c4c2b4", -0.15);
    disc(7.7, "#55564f", 0.4);
    disc(7.35, "#85867f");
    disc(3.7, "#2a2b2b", -0.15);
    disc(3.1, "#c6c5b8", 0.2);
    disc(2.9, "#7b7c77");
    g.fillStyle = "#2e2f2f";
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate(24, 16.4); g.rotate((i * Math.PI) / 2);
      g.beginPath(); g.moveTo(0, -6.5); g.lineTo(1.3, -4.8); g.lineTo(-1.3, -4.8); g.fill();
      g.restore();
    }

    const labels = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"],
      ["7", "PQRS"], ["8", "TUV"], ["9", "WXYZ"], ["*", ""], ["0", "+"], ["#", ""]];
    labels.forEach(([d, l], i) => {
      const c = i % 3, r = Math.floor(i / 3);
      const x = 5.2 + c * 13.15, y = 27.6 + r * 11.6 + (c === 1 ? 0.9 : 0);
      key(x, y, 11.3, 8.6, 2.8);
      text(d, x + (l ? 3.6 : 5.65), y + (d === "*" ? 5.3 : 4.6), d === "*" ? 7 : 5.6, "#232424");
      if (l) text(l, x + 8.1, y + 5.3, l.length > 3 ? 1.9 : 2.2, "#323332");
    });

    // microphone slot
    rrect(20, 80.2, 8, 1.3, 0.65, "#0e0f10");
    rrect(20.3, 81.6, 7.4, 0.45, 0.2, "rgba(200,198,185,0.45)");

    // grime between the keys, gathered low and to the left
    for (let r = 0; r <= 4; r++) {
      const y = 26.6 + r * 11.6;
      for (let i = 0; i < 46; i++) {
        const x = between(4.5, 43.5);
        const heavy = 0.25 + 0.75 * (r / 4) * (1 - x / 70);
        dab(x, y + between(-0.9, 1.1), between(0.5, 1.5), "101,91,72", 0.55 * heavy);
      }
    }
    for (const x of [17.7, 30.9]) {
      for (let i = 0; i < 55; i++) dab(x + between(-0.9, 0.9), between(28, 73), between(0.4, 1.3), "101,91,72", 0.35);
    }
    for (let i = 0; i < 90; i++) {
      const t = between(-0.2, Math.PI + 0.2);
      dab(24 + Math.cos(t) * 8.4, 16.4 + Math.sin(t) * 8.4, between(0.5, 1.4), "101,91,72", 0.45);
    }
    patch(8, 68, 6, 9, GRIME, 0.3, 60);
    // thumbed-off shine on the middle key
    dab(23, 46, 4, "190,188,172", 0.3);

    // rubbed corners
    for (const [x, y, rx, ry] of [[1.6, 1.8, 3.2, 3.5], [46.4, 1.8, 3.2, 4.5], [4, 83.6, 5, 5.2], [44.4, 84, 4.2, 4.8]]) {
      rubbed(x, y, rx, ry);
    }
  });

  /* upper half: screen */
  region(R_SCREEN, 48, 91.5, () => {
    yellow(6, 6, 40, 0.26);
    // canvas top is the tip of the lid, bottom is the hinge
    rrect(3.1, 4.4, 41.8, 83.6, [9, 9, 3, 3], "#333436");

    // earpiece
    rrect(18, 7.6, 12, 2.4, 1.2, "#0f1011");
    rrect(18.6, 10.1, 10.8, 0.45, 0.2, "rgba(205,203,190,0.55)");
    for (let i = 0; i < 6; i++) rrect(19.6 + i * 1.6, 8.3, 0.7, 1, 0.3, "#55565a");

    // bezel step and glass
    rrect(4.6, 14.6, 38.8, 57.8, 2.2, "#121314");
    rrect(5.2, 72.2, 37.6, 0.6, 0.3, "rgba(200,198,185,0.45)");
    rrect(5.6, 15.6, 36.8, 55.8, 1.4, "#2c3834");
    g.save();
    g.beginPath(); g.rect(5.6, 15.6, 36.8, 55.8); g.clip();
    // dust haze, thicker along the bottom edge
    const haze = g.createLinearGradient(0, 36, 0, 71.4);
    haze.addColorStop(0, "rgba(136,134,118,0)");
    haze.addColorStop(0.65, "rgba(136,134,118,0.14)");
    haze.addColorStop(1, "rgba(136,134,118,0.5)");
    g.fillStyle = haze;
    g.fillRect(5.6, 15.6, 36.8, 55.8);
    for (let i = 0; i < 260; i++) dab(between(5.6, 42.4), 71.4 - Math.pow(rnd(), 2) * 8, between(0.5, 1.6), "134,130,112", 0.1);
    patch(24, 30, 18, 14, "140,140,128", 0.025, 40, 4);

    // cracks from the knocked upper right corner, thinning to nothing
    const crack = (pts, w) => {
      const all = [];
      for (let i = 0; i < pts.length - 1; i++) {
        for (let k = 0; k < 5; k++) {
          const t = k / 5;
          all.push([
            pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t + between(-0.14, 0.14),
            pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t + between(-0.14, 0.14)]);
        }
      }
      all.push(pts[pts.length - 1]);
      for (let i = 0; i < all.length - 1; i++) {
        const f = i / (all.length - 1);
        g.lineCap = "round";
        g.strokeStyle = `rgba(8,10,10,${0.75 * (1 - f * 0.7)})`;
        g.lineWidth = w * (1 - f) + 0.12;
        g.beginPath(); g.moveTo(all[i][0] + 0.35, all[i][1] + 0.35); g.lineTo(all[i + 1][0] + 0.35, all[i + 1][1] + 0.35); g.stroke();
        g.strokeStyle = `rgba(150,164,156,${0.9 * (1 - f * 0.7)})`;
        g.lineWidth = w * (1 - f) + 0.08;
        g.beginPath(); g.moveTo(all[i][0], all[i][1]); g.lineTo(all[i + 1][0], all[i + 1][1]); g.stroke();
      }
    };
    crack([[42.4, 15.6], [34, 24], [27, 27.5], [20, 37], [12, 43], [8, 52]], 0.55);
    crack([[42.4, 15.6], [39, 27], [36.5, 36], [37, 46], [33, 55]], 0.42);
    crack([[42.4, 15.6], [32, 18.5], [24, 17.5], [15, 21]], 0.36);
    crack([[27, 27.5], [28.5, 36], [25.5, 44]], 0.22);
    patch(41.6, 16.6, 2.2, 2.2, "150,162,154", 0.45, 22, 0.8);
    g.restore();

    // maker's name, invented
    g.font = "bold 3.7px Helvetica, Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#94958f";
    g.letterSpacing = "0.8px";
    g.fillText("TALVEK", 24.4, 80);
    g.letterSpacing = "0px";
    patch(27, 80, 2.6, 1.6, "51,52,54", 0.45, 14, 0.7);

    patch(10, 86, 9, 3, GRIME, 0.25, 40);
    for (const [x, y, rx, ry] of [[4.2, 6.2, 4.4, 4.6], [43.8, 5.8, 5, 5.6], [1.6, 89, 2.8, 3], [46.4, 89, 2.8, 4]]) {
      rubbed(x, y, rx, ry);
    }
  });

  /* side walls: u runs back -> inner face, v along the outline */
  R_SIDE.forEach((R, strip) => {
    const pts = outline(87.5);
    const segs = segmentStrips(pts);
    const total = segs[STRIP_SEGS[strip][0]].total;
    region(R, 10, total, () => {
      yellow(9, total * (strip === 0 ? 0.65 : 0.35), 26, strip === 0 ? 0.24 : 0.12);
      // the seam between the two shells
      g.fillStyle = "rgba(30,28,25,0.6)";
      g.fillRect(4.6, 0, 0.5, total);
      g.fillStyle = "rgba(225,222,206,0.4)";
      g.fillRect(5.1, 0, 0.4, total);
      for (let i = 0; i < 70; i++) dab(between(4, 5.6), between(0, total), between(0.4, 1.2), GRIME, 0.2);
      // wear where the outline turns: corners only
      const rub = (at, spread) => {
        rubbed(8.6, at, 3.4, spread * 1.1);
        rubbed(0.6, at + 1.5, 2.6, spread * 0.75);
        patch(5, at, 3, spread * 0.5, BARE, 0.4, 30, 0.6);
      };
      if (strip === 0) {
        rub(2, 4.5);
        rub(segs[5].s0 + 8, 10);
      } else if (strip === 1) {
        rub(segs[9].s0 + 4, 10);
        rub(total - 2, 4.5);
      } else {
        patch(8, 2, 3, 6, BARE, 0.6, 50);
        patch(8, total - 2, 3, 7, BARE, 0.6, 60);
        // empty hinge seat on the sprung side
        rrect(2, total - 10.5, 6.4, 8.5, 1.6, "#1d1c1a");
        patch(5, total - 8, 3.6, 5, "92,62,40", 0.35, 22, 0.8);
      }
    });
  });

  /* backs of both halves: plain silver, a small outer window */
  region(R_BACK, 91.5, 48, () => {
    yellow(66, 10, 34, 0.26);
    // small outer window on the lid back
    rrect(49, 13, 24, 22, 4, "#4a4b49");
    rrect(49.6, 35, 22.8, 0.7, 0.3, "rgba(225,222,206,0.5)");
    rrect(50.5, 14.5, 21, 19, 3, "#252e2c");
    patch(52, 24, 4, 9, "146,134,104", 0.14, 30, 1.4);
    for (const [x, y, r] of [[2, 3, 4], [2, 45, 4], [83.5, 5, 6], [83.5, 43, 5.5]]) rubbed(x, y, r * 1.2, r);
  });

  /* hinge barrel: u along the axis, v round it */
  region(R_BARREL, 46, 39, () => {
    yellow(30, 12, 22, 0.2);
    for (const x of [9, 37]) {
      g.fillStyle = "#24231f";
      g.fillRect(x - 0.45, 0, 0.9, 39);
      g.fillStyle = "rgba(225,222,206,0.55)";
      g.fillRect(x + 0.45, 0, 0.45, 39);
      for (let i = 0; i < 40; i++) dab(x + between(-1.6, 1.6), between(0, 39), between(0.5, 1.3), GRIME, 0.35);
    }
    rubbed(1, 18, 5, 18);
    rubbed(45, 20, 6, 20);
    patch(27, 16, 6, 4, BARE, 0.55, 70, 0.9);
    patch(23, 17, 11, 5, BARE, 0.28, 70, 1.1);
  });

  /* barrel end */
  region(R_CAP, 12, 12, () => {
    g.fillStyle = "#80817c";
    g.fillRect(0, 0, 12, 12);
    g.beginPath(); g.arc(6, 6, 3.7, 0, Math.PI * 2); g.fillStyle = "#2b2a27"; g.fill();
    g.beginPath(); g.arc(6, 6.2, 2.8, 0, Math.PI * 2); g.fillStyle = "#77736a"; g.fill();
    g.beginPath(); g.arc(6, 6, 2.5, 0, Math.PI * 2); g.fillStyle = "#55524c"; g.fill();
    patch(6, 6, 6, 6, BARE, 0.4, 60, 1);
    patch(6, 7, 2.4, 2, "112,76,48", 0.45, 24, 0.7);
  });

  /* bare steel pin, gone dull and brown */
  region(R_PIN, 20, 11, () => {
    g.fillStyle = "#8b877e";
    g.fillRect(0, 0, 20, 11);
    patch(4, 5, 7, 6, "108,74,48", 0.6, 70, 1.3);
    patch(17, 5, 5, 6, "108,74,48", 0.5, 40, 1.2);
  });

  // fine grain and a slow unevenness everywhere
  const img = g.getImageData(0, 0, S, S);
  const d = img.data;
  const lattice = (cell) => {
    const n = Math.ceil(S / cell) + 2;
    const v = Array.from({ length: n * n }, () => rnd() * 2 - 1);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy;
      tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const a = v[iy * n + ix], b = v[iy * n + ix + 1], c = v[(iy + 1) * n + ix], e = v[(iy + 1) * n + ix + 1];
      return a + (b - a) * tx + (c - a) * ty + (a - b - c + e) * tx * ty;
    };
  };
  const grain = lattice(1.7), mid = lattice(22), slow = lattice(61);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const m = 1 + grain(x, y) * 0.06 + mid(x, y) * 0.035 + slow(x, y) * 0.05;
      const warm = slow(y, x) * 3;
      d[i] = d[i] * m + warm;
      d[i + 1] = d[i + 1] * m + warm * 0.4;
      d[i + 2] = d[i + 2] * m - warm;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- assembly ---------- */

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.56, metalness: 0.22 });

  // the upper half: pitched up, and sprung on the +X side so it sits rolled and skewed
  const lift = THREE.MathUtils.degToRad(20);
  const roll = THREE.MathUtils.degToRad(10);
  const skew = THREE.MathUtils.degToRad(3);
  const lidMatrix = new THREE.Matrix4()
    .makeTranslation(-BARREL_HALF, HINGE_Y, HINGE_Z)
    .multiply(new THREE.Matrix4().makeRotationY(skew))
    .multiply(new THREE.Matrix4().makeRotationX(lift))
    .multiply(new THREE.Matrix4().makeRotationZ(roll))
    .multiply(new THREE.Matrix4().makeTranslation(BARREL_HALF, 0, 0));

  const lower = new Builder();
  half(lower, {
    z0: HINGE_Z + 5.6, dir: 1, len: 87.5, faceRect: R_KEYS,
    rings: [{ y: 0, inset: 2.6 }, { y: 9, inset: 0 }, { y: 11, inset: 1.7 }],
  });
  pin(lower, V(18.5, 7.5, HINGE_Z + 8.5), V(19.5, 0, 0).applyMatrix4(lidMatrix));

  const upper = new Builder();
  half(upper, {
    z0: -3, dir: -1, len: 87.5, faceRect: R_SCREEN, skipHingeWall: true,
    rings: [{ y: -4.4, inset: 2.8 }, { y: 2.6, inset: 0 }, { y: 4.4, inset: 1.6 }],
  });
  barrel(upper);

  const group = new THREE.Group();
  group.name = "flip_phone";
  const body = new THREE.Mesh(lower.geometry(), material);
  body.name = "body";
  const lid = new THREE.Mesh(upper.geometry(lidMatrix), material);
  lid.name = "lid";
  group.add(body, lid);
  return group;
}
