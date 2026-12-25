// A game cartridge lying on its back, label up, slot toward +Z.
// Built in millimetres, output in metres.
import * as THREE from "three";

const SIZE = 512;
const S = 0.001;

// ---------- texture ----------
function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const R = (a, b) => a + rnd() * (b - a);

  const PLASTIC = [106, 107, 105];
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const fill = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const clipped = (x, y, w, h, fn) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore();
  };
  // a soft faint dab
  const dab = (x, y, rx, ry, c, a) => {
    g.save(); g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgb(c, a)); gr.addColorStop(1, rgb(c, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  // many small dabs scattered along a line: dirt with a ragged edge
  const grime = (x0, y0, x1, y1, spread, n, c, a, r = 4) => {
    for (let i = 0; i < n; i++) {
      const t = rnd();
      dab(x0 + (x1 - x0) * t + R(-spread, spread) * rnd(),
          y0 + (y1 - y0) * t + R(-spread, spread) * rnd(),
          R(r * 0.4, r), R(r * 0.4, r), c, R(a * 0.4, a));
    }
  };
  const DIRT = [68, 59, 46], DUST = [166, 164, 156];

  // slow unevenness, then fine grain
  const mottle = (x, y, w, h, n) => clipped(x, y, w, h, () => {
    for (let i = 0; i < n; i++)
      dab(R(x, x + w), R(y, y + h), R(14, 46), R(14, 40), rnd() < 0.5 ? [150, 150, 144] : [88, 90, 92], R(0.05, 0.11));
  });
  const grain = (x, y, w, h, amp) => {
    const im = g.getImageData(x, y, w, h), d = im.data;
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
      const v = (rnd() - 0.5) * amp;
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) {
        if (i + a >= w || j + b >= h) continue;
        const k = ((j + b) * w + i + a) * 4, f = v + (rnd() - 0.5) * amp * 0.5;
        d[k] += f; d[k + 1] += f; d[k + 2] += f;
      }
    }
    g.putImageData(im, x, y);
  };

  fill(rgb(PLASTIC), 0, 0, SIZE, SIZE);
  mottle(0, 0, 440, 360, 90);
  mottle(0, 362, 512, 150, 50);

  // ----- top face: x -55..55, z -45..45 at 4 px/mm -----
  const X = (x) => (x + 55) * 4, Z = (z) => (z + 45) * 4;
  const RIBS = [-28, -22, -16, -10, -4, 2, 8];

  clipped(0, 0, 440, 360, () => {
    // sun has bleached the top a touch
    const sun = g.createLinearGradient(440, 0, 0, 360);
    sun.addColorStop(0, "rgba(190,188,176,0.16)"); sun.addColorStop(0.7, "rgba(190,188,176,0.02)");
    fill(sun, 0, 0, 440, 360);

    // grip ribs down both margins
    for (const side of [-1, 1]) {
      const a = X(side < 0 ? -54 : 44.6), w = X(-44.6) - X(-54);
      for (const z of RIBS) {
        fill("rgba(38,37,34,0.62)", a, Z(z) - 5, w, 6);
        fill("rgba(38,37,34,0.28)", a, Z(z) + 1, w, 3);
        fill("rgba(196,194,184,0.4)", a, Z(z) + 4, w, 3);
        grime(a, Z(z) - 1, a + w, Z(z) - 1, 3, 24, DIRT, 0.68, 5);
        grime(side < 0 ? a + w : a, Z(z), side < 0 ? a + w : a, Z(z), 8, 9, DIRT, 0.6, 7);
        grime(a, Z(z) - 3, a + w, Z(z) - 3, 2, 3, DUST, 0.35, 4);
      }
    }

    // recess for the label
    const L = X(-42), T = Z(-36), W = 84 * 4, H = 50 * 4;
    const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    rr(L - 6, T - 6, W + 12, H + 12, 11); g.fillStyle = "rgba(82,82,79,1)"; g.fill();
    g.lineWidth = 4;
    g.strokeStyle = "rgba(42,40,36,0.75)";
    g.beginPath(); g.moveTo(L - 5, T + H); g.lineTo(L - 5, T - 5); g.lineTo(L + W, T - 5); g.stroke();
    g.strokeStyle = "rgba(190,188,178,0.45)";
    g.beginPath(); g.moveTo(L - 2, T + H + 6); g.lineTo(L + W + 5, T + H + 6); g.lineTo(L + W + 5, T - 2); g.stroke();

    // the label itself
    g.save(); rr(L, T, W, H, 8); g.clip();
    fill("#b7b2a1", L, T, W, H);                         // old paper border
    const ix = L + 9, iy = T + 9, iw = W - 18, ih = H - 18;
    clipped(ix, iy, iw, ih, () => {
      const sea = g.createLinearGradient(0, iy, 0, iy + ih);
      sea.addColorStop(0, "#466079"); sea.addColorStop(0.35, "#2b4260"); sea.addColorStop(1, "#162338");
      fill(sea, ix, iy, iw, ih);
      // faint light from the surface
      for (const [x, w, k] of [[70, 20, 30], [152, 12, 18], [226, 26, 40]]) {
        g.fillStyle = "rgba(160,188,196,0.075)";
        g.beginPath(); g.moveTo(ix + x, iy); g.lineTo(ix + x + w, iy);
        g.lineTo(ix + x + w + k * 1.4, iy + ih * 0.8); g.lineTo(ix + x + k, iy + ih * 0.8); g.fill();
      }
      const cx = ix + iw * 0.5, by = iy + ih - 30;
      // lamp glow
      dab(cx, by - 22, 112, 78, [196, 170, 108], 0.34);
      // sea floor
      g.fillStyle = "#101a27";
      g.beginPath(); g.moveTo(ix, iy + ih); g.lineTo(ix, by + 10);
      g.bezierCurveTo(ix + 50, by - 12, ix + 90, by + 8, cx - 60, by + 2);
      g.lineTo(cx + 66, by + 2);
      g.bezierCurveTo(cx + 100, by - 6, ix + iw - 60, by + 16, ix + iw, by - 6);
      g.lineTo(ix + iw, iy + ih); g.fill();
      // dome
      g.fillStyle = "#6f8b90";
      g.beginPath(); g.arc(cx, by, 52, Math.PI, 0); g.fill();
      const lamp = g.createRadialGradient(cx, by - 14, 4, cx, by - 8, 52);
      lamp.addColorStop(0, "#e0cd94"); lamp.addColorStop(0.6, "#a8955f"); lamp.addColorStop(1, "#56625a");
      g.fillStyle = lamp; g.beginPath(); g.arc(cx, by, 46, Math.PI, 0); g.fill();
      g.strokeStyle = "#2c3b45"; g.lineWidth = 3.5;
      for (const rx of [16, 33]) { g.beginPath(); g.ellipse(cx, by, rx, 46, 0, Math.PI, 0); g.stroke(); }
      g.beginPath(); g.moveTo(cx - 40, by - 23); g.lineTo(cx + 40, by - 23); g.stroke();
      // base ring, mast and lamp, side pod
      fill("#54676e", cx - 62, by - 4, 124, 11);
      fill("#54676e", cx - 2, by - 66, 4, 16);
      dab(cx, by - 68, 13, 13, [224, 205, 148], 0.75);
      fill("#d9c791", cx - 3, by - 70, 6, 6);
      fill("#54676e", cx + 56, by - 13, 34, 6);
      g.fillStyle = "#64797f"; g.beginPath(); g.arc(cx + 96, by - 9, 14, 0, 7); g.fill();
      g.fillStyle = "#c9b57c"; g.beginPath(); g.arc(cx + 96, by - 10, 5, 0, 7); g.fill();
      // bubbles
      g.strokeStyle = "rgba(182,202,204,0.55)"; g.lineWidth = 1.5;
      for (const [x, y, r] of [[-92, -20, 5], [-84, -38, 3], [-96, -52, 4]]) {
        g.beginPath(); g.arc(cx + x, by + y, r, 0, 7); g.stroke();
      }
      // title
      g.font = "900 39px 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = "#0f1a2a"; g.fillText("DEEP STATION", cx + 2, iy + 33, iw - 24);
      g.fillStyle = "#d2ccb6"; g.fillText("DEEP STATION", cx, iy + 30, iw - 24);
    });
    // faded all over, sun-bleached toward the left
    fill("rgba(142,142,132,0.17)", L, T, W, H);
    const bl = g.createLinearGradient(L + W * 0.62, 0, L, 0);
    bl.addColorStop(0, "rgba(176,174,160,0)"); bl.addColorStop(1, "rgba(176,174,160,0.42)");
    fill(bl, L, T, W, H);
    // rubbed along the left side, down to the paper
    for (let i = 0; i < 900; i++) {
      const x = L + Math.pow(rnd(), 1.5) * 66, y = T + H * 0.64 + (rnd() - 0.5) * H * 0.72 * (rnd() * 0.6 + 0.4);
      dab(x, y, R(5, 12), R(3, 7), [150, 148, 134], R(0.04, 0.13));
    }
    grime(L + 3, T + H * 0.4, L + 3, T + H, 4, 80, [168, 163, 146], 0.4, 6);
    grime(L, T + 3, L + W, T + 3, 8, 130, DIRT, 0.3, 6);
    grime(L + 3, T, L + 3, T + H, 7, 70, DIRT, 0.28, 6);
    grime(L, T + H - 2, L + W, T + H - 2, 6, 90, DIRT, 0.28, 6);
    grime(L + W, T, L + W - 30, T + 8, 12, 24, DIRT, 0.34, 10);
    g.restore();

    // torn corner: bare recess with old glue and scraps of paper
    g.save(); g.translate(440, 0); g.scale(-1, 1);       // lower right corner
    const c0 = [X(-42) - 1, Z(-4)], c1 = [X(-24), Z(14) + 1];
    g.save(); g.beginPath();
    g.moveTo(c0[0], c0[1]);
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      g.lineTo(c0[0] + (c1[0] - c0[0]) * t + R(-2.5, 2.5), c0[1] + (c1[1] - c0[1]) * t + R(-2.5, 2.5));
    }
    g.lineTo(c1[0], c1[1]); g.lineTo(X(-42) + 4, Z(14) + 1); g.quadraticCurveTo(X(-42) - 1, Z(14), X(-42) - 1, Z(14) - 5);
    g.closePath(); g.clip();
    fill("#74746c", c0[0] - 4, c0[1] - 4, 100, 100);
    for (let i = 0; i < 150; i++) dab(R(c0[0], c1[0]), R(c0[1], c1[1]), R(2, 8), R(2, 6), [128, 116, 90], R(0.12, 0.35));
    grime(c0[0], c1[1], c1[0], c1[1], 6, 30, DIRT, 0.35, 6);
    for (let i = 0; i < 26; i++) {                       // paper left stuck in the corner
      const x = X(-42) + 2 + Math.pow(rnd(), 1.6) * 32, y = Z(14) - 2 - Math.pow(rnd(), 1.6) * 28;
      dab(x, y, R(2, 6), R(2, 5), [160, 154, 134], R(0.3, 0.65));
    }
    g.restore();
    // shadow of the lifted paper
    grime(c0[0] + 4, c0[1] + 8, c1[0] - 8, c1[1] - 4, 4, 34, [36, 34, 30], 0.2, 8);
    g.restore();

    // arrow pressed into the shell
    const tri = (dy, col) => {
      g.fillStyle = col; g.beginPath();
      g.moveTo(X(-4), Z(15.6) + dy); g.lineTo(X(4), Z(15.6) + dy); g.lineTo(X(0), Z(19.6) + dy); g.fill();
    };
    tri(2.5, "rgba(216,214,204,0.7)"); tri(0, "rgba(52,50,46,0.8)");

    // step down to the foot
    fill("rgba(40,37,32,0.5)", X(-44), Z(22), 88 * 4, 4);
    grime(X(-44), Z(22) + 3, X(44), Z(22) + 3, 7, 150, DIRT, 0.34, 6);
    grime(X(-44), Z(22) + 3, X(-32), Z(22) + 3, 9, 30, DIRT, 0.4, 9);
    // thumb ledge lines on the foot
    for (const z of [27, 30.5]) {
      fill("rgba(48,46,42,0.55)", X(-22), Z(z), 176, 4);
      fill("rgba(216,214,204,0.5)", X(-22), Z(z) + 4, 176, 3);
      grime(X(-22), Z(z) + 1, X(22), Z(z) + 1, 2, 22, DIRT, 0.4, 4);
    }
    // grime round the foot's edges and the lip
    grime(X(-44), Z(22), X(-44), Z(45), 6, 60, DIRT, 0.36, 7);
    grime(X(-39), Z(36), X(34), Z(36), 4, 70, DIRT, 0.3, 5);
    // hairline running from the break
    g.lineCap = "round";
    const crack = [[39.8, 33], [35.4, 31.4], [33.2, 31.9], [29.6, 29.6], [27, 29.2]];
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = "rgba(38,35,30,0.7)"; g.lineWidth = 2 - i * 0.48;
      g.beginPath(); g.moveTo(X(crack[i][0]), Z(crack[i][1])); g.lineTo(X(crack[i + 1][0]), Z(crack[i + 1][1])); g.stroke();
    }
    // thin pale dust, thicker at the back
    const hz = g.createLinearGradient(0, 0, 0, 130);
    hz.addColorStop(0, "rgba(172,170,162,0.42)"); hz.addColorStop(1, "rgba(172,170,162,0)");
    fill(hz, 0, 0, 440, 130);
    grime(X(-52), Z(-44), X(52), Z(-44), 12, 80, DUST, 0.18, 12);
  });

  // ----- plain walls: row 362..438, 4 px per mm, foot of wall at 438 -----
  clipped(0, 362, 440, 76, () => {
    const gr = g.createLinearGradient(0, 362, 0, 438);
    gr.addColorStop(0, "rgba(190,188,178,0.1)"); gr.addColorStop(0.5, "rgba(120,120,118,0)");
    gr.addColorStop(1, "rgba(60,54,45,0.3)");
    fill(gr, 0, 362, 440, 76);
    fill("rgba(42,39,35,0.55)", 0, 400, 440, 2);       // seam between the two halves
    fill("rgba(212,210,200,0.4)", 0, 402, 440, 2);
    grime(0, 401, 440, 401, 3, 90, DIRT, 0.25, 4);
    grime(0, 437, 440, 437, 9, 260, DIRT, 0.32, 6);
  });

  // ----- ribbed sides: (0,442) 236 x 70, u = z + 39 at 3.85 px/mm -----
  clipped(0, 442, 236, 70, () => {
    for (const z of RIBS) {
      const x = (z + 39) * 3.85;
      fill("rgba(38,37,34,0.62)", x - 5, 442, 6, 70);
      fill("rgba(38,37,34,0.28)", x + 1, 442, 3, 70);
      fill("rgba(196,194,184,0.34)", x + 4, 442, 3, 70);
      grime(x - 1, 446, x - 1, 512, 2, 24, DIRT, 0.68, 5);
      grime(x, 512, x, 504, 6, 14, DIRT, 0.65, 8);
    }
    fill("rgba(42,39,35,0.45)", 0, 473, 236, 2);
    grime(0, 511, 236, 511, 8, 110, DIRT, 0.3, 6);
  });

  // ----- circuit board: (240,442) 272 x 70, x -39..39, z 24..44 -----
  const BX = (x) => 240 + (x + 39) * (272 / 78), BZ = (z) => 442 + (z - 24) * 3.5;
  clipped(240, 442, 272, 70, () => {
    fill("#43503b", 240, 442, 272, 70);
    for (let i = 0; i < 60; i++) dab(R(240, 512), R(442, 512), R(8, 22), R(6, 16), rnd() < 0.5 ? [92, 106, 72] : [42, 50, 38], 0.14);
    for (let i = 0; i < 17; i++) {
      const x = -33 + i * 4.12;
      fill("#2d3628", BX(x) - 6, BZ(33.4), 12, 40);
      fill("#8e7c50", BX(x) - 4.5, BZ(34), 9, BZ(43.2) - BZ(34));
      fill("#a5925f", BX(x) - 4.5, BZ(34), 3, BZ(43.2) - BZ(34));
      fill("#8d9466", BX(x) - 1, BZ(24), 2, 33);           // track running back
      dab(BX(x) + R(-3, 3), BZ(R(36, 42)), R(3, 6), R(3, 7), [78, 68, 46], R(0.25, 0.65));
    }
    grime(240, BZ(34), 512, BZ(34), 8, 90, [132, 126, 112], 0.3, 6);
    grime(240, BZ(26), 512, BZ(26), 10, 90, [132, 126, 112], 0.35, 9);
    grime(BX(-39), BZ(40), BX(-33), BZ(44), 8, 26, [146, 142, 130], 0.45, 8);
  });

  // ----- underside: (440,0) 72 x 88 -----
  clipped(440, 0, 72, 88, () => {
    mottle(440, 0, 72, 88, 10);
    for (const [x, y] of [[450, 14], [502, 14], [450, 62], [502, 62]]) {
      g.fillStyle = "#55544f"; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
    grime(440, 2, 512, 2, 6, 30, DIRT, 0.3, 6);
  });

  // ----- back of the label paper: (440,96) 72 x 72 -----
  clipped(440, 96, 72, 72, () => {
    fill("#a7a08b", 440, 96, 72, 72);
    const curl = g.createLinearGradient(0, 168, 0, 100);
    curl.addColorStop(0, "rgba(70,64,52,0.45)"); curl.addColorStop(0.35, "rgba(70,64,52,0)"); curl.addColorStop(1, "rgba(220,214,196,0.25)");
    fill(curl, 440, 96, 72, 72);
    for (let i = 0; i < 90; i++) dab(R(440, 512), R(96, 168), R(3, 12), R(3, 9), rnd() < 0.55 ? [150, 138, 110] : [186, 180, 162], R(0.12, 0.3));
  });

  // ----- broken wall: (440,176) 72 x 40 -----
  clipped(440, 176, 72, 40, () => {
    fill("#75746d", 440, 176, 72, 40);
    for (let i = 0; i < 80; i++) dab(R(440, 512), R(176, 216), R(2, 8), R(2, 5), rnd() < 0.6 ? [82, 75, 62] : [134, 132, 124], R(0.15, 0.35));
  });

  // ----- inside the shell: (440,224) 72 x 136, deeper to the right -----
  clipped(440, 224, 72, 136, () => {
    const gr = g.createLinearGradient(440, 0, 512, 0);
    gr.addColorStop(0, "#66645d"); gr.addColorStop(0.55, "#46443e"); gr.addColorStop(1, "#302e2a");
    fill(gr, 440, 224, 72, 136);
    for (let i = 0; i < 160; i++) dab(R(440, 500), R(224, 360), R(2, 9), R(2, 9), rnd() < 0.6 ? [132, 126, 112] : [48, 42, 32], R(0.1, 0.28));
    grime(446, 224, 446, 360, 9, 90, [138, 133, 120], 0.34, 8);
  });

  grain(0, 0, 440, 360, 11);
  grain(0, 362, 236, 150, 11);
  grain(236, 362, 204, 76, 11);
  grain(440, 0, 72, 360, 9);
  grain(240, 442, 272, 70, 9);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const v = (a) => new THREE.Vector3(...a);
  // one triangle: points in mm, uv in canvas pixels, turned to face `out`
  function tri(p, t, out, n) {
    const e = v(p[1]).sub(v(p[0])), f = v(p[2]).sub(v(p[0]));
    const fn = e.cross(f);
    if (fn.lengthSq() < 1e-9) return;
    fn.normalize();
    let order = [0, 1, 2];
    if (fn.dot(v(out)) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      pos.push(p[i][0] * S, p[i][1] * S, p[i][2] * S);
      const m = n ? v(n[i]).normalize() : fn;
      nor.push(m.x, m.y, m.z);
      uv.push(t[i][0] / SIZE, 1 - t[i][1] / SIZE);
    }
  }
  // a flat polygon, possibly hollow-sided
  function poly(pts, out, map) {
    const ax = out.map(Math.abs), drop = ax.indexOf(Math.max(...ax));
    const flat = pts.map((p) => {
      const q = p.filter((_, i) => i !== drop);
      return new THREE.Vector2(q[0], q[1]);
    });
    for (const f of THREE.ShapeUtils.triangulateShape(flat, []))
      tri(f.map((i) => pts[i]), f.map((i) => map(pts[i])), out);
  }
  function quad(p, t, out, n) {
    tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], out, n && [n[0], n[1], n[2]]);
    tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], out, n && [n[0], n[2], n[3]]);
  }
  function geometry() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  }
  return { tri, poly, quad, geometry };
}

export default function make() {
  const tex = paint();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0 });
  const group = new THREE.Group();
  group.name = "game cartridge";
  const b = builder();

  const top = ([x, , z]) => [(x + 55) * 4, (z + 45) * 4];
  const under = ([x, , z]) => [440 + (z + 45) * 0.8, (x + 55) * 0.8];
  const wall = (s, y) => [s * 4, 438 - y * 4];
  const side = (z, y) => [(z + 39) * 3.85, 512 - y * 3.8];

  // ----- main body -----
  const H = 20, E = 18.4;
  // x, z, inset x, inset z, outward normal (for the rounded corners)
  const O = [
    [-55, 22, -53.4, 20.4],
    [-55, -39, -53.4, -38.7, [-1, 0]],
    [-53.2, -43.2, -52, -42, [-0.7, -0.7]],
    [-49, -45, -48.7, -43.4, [0, -1]],
    [49, -45, 48.7, -43.4, [0, -1]],
    [53.2, -43.2, 52, -42, [0.7, -0.7]],
    [55, -39, 53.4, -38.7, [1, 0]],
    [55, 22, 53.4, 20.4],
    [44, 22, 44, 20.4],
    [-44, 22, -44, 20.4],
  ];
  b.poly(O.map((o) => [o[2], H, o[3]]), [0, 1, 0], top);
  b.poly(O.map((o) => [o[0], 0, o[1]]), [0, -1, 0], under);

  let run = 0;
  for (let i = 0; i < O.length; i++) {
    const p = O[i], q = O[(i + 1) % O.length];
    const dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz);
    // outward: away from the middle of the body
    let nx = dz / len, nz = -dx / len;
    const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    if (nx * mx + nz * (mz + 11) < 0) { nx = -nx; nz = -nz; }
    const smooth = p[4] && q[4];
    const n2 = smooth ? [p[4], q[4]] : [[nx, nz], [nx, nz]];
    const ribbed = Math.abs(dx) < 0.01;                  // the two long sides
    const front = i === 8;                               // above the foot
    const y0 = front ? 17 : 0;
    const s0 = front || len > 60 ? 4 : (run % 80) + 4;
    const mapW = (pt, s) => (ribbed ? side(pt[2], pt[1]) : wall(s, pt[1]));
    const w = [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], E, q[1]], [p[0], E, p[1]]];
    const n3 = [[n2[0][0], 0, n2[0][1]], [n2[1][0], 0, n2[1][1]], [n2[1][0], 0, n2[1][1]], [n2[0][0], 0, n2[0][1]]];
    if (i === 7 || i === 9) {
      // step faces beside the foot, with a point where the foot's top meets
      const xf = i === 7 ? 44 : -44, xo = i === 7 ? 55 : -55;
      b.poly([[xo, 0, 22], [xf, 0, 22], [xf, 17, 22], [xf, E, 22], [xo, E, 22]], [0, 0, 1],
        ([x, y]) => wall(Math.abs(x - xf) + 8, y));
    } else {
      b.quad(w, [mapW(w[0], s0), mapW(w[1], s0 + len), mapW(w[2], s0 + len), mapW(w[3], s0)], [nx, 0, nz], n3);
    }
    // chamfer up to the top face
    const c = [[p[0], E, p[1]], [q[0], E, q[1]], [q[2], H, q[3]], [p[2], H, p[3]]];
    const cn = [[n2[0][0], 1, n2[0][1]], [n2[1][0], 1, n2[1][1]], [n2[1][0], 1, n2[1][1]], [n2[0][0], 1, n2[0][1]]];
    const t = ribbed
      ? c.map((pt) => [(Math.max(-39, Math.min(22, pt[2])) + 39) * 3.85, pt[1] === E ? 451 : 442])
      : [wall(s0, 15.6), wall(s0 + len, 15.6), wall(s0 + len, 18), wall(s0, 18)];
    b.quad(c, t, [nx, 1, nz], cn);
    run += len;
  }

  // ----- the foot, with its open slot and broken corner -----
  const F = 17, C = 14.5, G = 2.5, XI = 39;
  const inSide = ([, y, z]) => [440 + (45 - z) * 1.7 + 14, 232 + y * 1.74];
  const inFlat = ([x, , z]) => [440 + (45 - z) * 1.7, 224 + (x + 39) * 1.74];
  const dim = (k) => ([x, y]) => [492 + y * 0.6, 228 + (x + 39) * 1.6 + k];

  // top, running forward along the unbroken cheek
  b.poly([[-44, F, 22], [44, F, 22], [44, F, 25], [37.5, F, 28.5], [40, F, 33], [33.5, F, 36],
    [-XI, F, 36], [-XI, F, 45], [-44, F, 45]], [0, 1, 0], top);
  b.poly([[-44, 0, 22], [44, 0, 22], [44, 0, 45], [-44, 0, 45]], [0, -1, 0], under);
  // outer sides
  b.poly([[-44, 0, 22], [-44, 0, 45], [-44, F, 45], [-44, F, 22]], [-1, 0, 0], ([, y, z]) => wall(z + 30, y));
  // the broken outline, from the top edge down to the floor
  const BRK = [[17, 25], [10.5, 26.8], [11.6, 32.5], [4.8, 35], [5.8, 40], [2.5, 43]]; // y, z
  b.poly([[44, 0, 22], [44, 0, 45], [44, G, 45], ...BRK.slice().reverse().map(([y, z]) => [44, y, z]), [44, F, 22]],
    [1, 0, 0], ([, y, z]) => wall(z + 52, y));
  // mouth end
  b.poly([[-44, 0, 45], [44, 0, 45], [44, G, 45], [XI, G, 45], [-XI, G, 45], [-XI, F, 45], [-44, F, 45]],
    [0, 0, 1], ([x, y]) => wall(x + 44, y));
  // lip above the slot
  b.quad([[-XI, C, 36], [33.5, C, 36], [33.5, F, 36], [-XI, F, 36]],
    [wall(5, 9), wall(78, 9), wall(78, 11.5), wall(5, 11.5)], [0, 0, 1]);
  // inside: left wall, right wall, floor, back, roof
  b.poly([[-XI, G, 24], [-XI, G, 45], [-XI, F, 45], [-XI, F, 36], [-XI, C, 36], [-XI, C, 24]], [1, 0, 0], inSide);
  const inner = BRK.map(([y, z]) => [XI, Math.min(y, C), z]);
  b.poly([[XI, G, 24], [XI, G, 45], ...inner.slice().reverse(), [XI, C, 24]], [-1, 0, 0], inSide);
  b.poly([[-XI, G, 24], [XI, G, 24], [XI, G, 45], [-XI, G, 45]], [0, 1, 0], inFlat);
  b.poly([[-XI, G, 24], [XI, G, 24], [XI, C, 24], [-XI, C, 24]], [0, 0, 1], dim(0));
  const U = [inner[0], [36.8, C, 28.5], [39, C, 33], [33.5, C, 36]];
  b.poly([[-XI, C, 24], [XI, C, 24], ...U, [-XI, C, 36]], [0, -1, 0], inFlat);

  // broken wall thickness: side, then top
  const edge = (i, v) => [442 + ((i * 17) % 60), 180 + v * 30];
  for (let i = 0; i < BRK.length - 1; i++) {
    const [y0, z0] = BRK[i], [y1, z1] = BRK[i + 1];
    b.quad([[44, y0, z0], [44, y1, z1], inner[i + 1], inner[i]],
      [edge(i, 0), edge(i + 1, 0), edge(i + 1, 1), edge(i, 1)], [0, 1, 0.6]);
  }
  b.quad([[44, G, 43], [44, G, 45], [XI, G, 45], [XI, G, 43]],
    [edge(5, 0), edge(6, 0), edge(6, 1), edge(5, 1)], [0, 1, 0]);
  const T = [[44, F, 25], [37.5, F, 28.5], [40, F, 33], [33.5, F, 36]];
  for (let i = 0; i < 3; i++)
    b.quad([T[i], T[i + 1], U[i + 1], U[i]],
      [edge(i + 2, 0), edge(i + 3, 0), edge(i + 3, 1), edge(i + 2, 1)], [1, 0, 1]);

  const shell = new THREE.Mesh(b.geometry(), mat);
  shell.name = "shell";
  group.add(shell);

  // ----- circuit board in the slot -----
  const c = builder();
  const BY = 7.6, BT = 9.4, Z1 = 43.6;
  const brd = ([x, , z]) => [240 + (x + 39) * (272 / 78), 442 + (z - 24) * 3.5];
  c.poly([[-XI, BT, 24], [XI, BT, 24], [XI, BT, Z1], [-XI, BT, Z1]], [0, 1, 0], brd);
  c.quad([[-XI, BY, Z1], [XI, BY, Z1], [XI, BT, Z1], [-XI, BT, Z1]],
    [[242, 505], [510, 505], [510, 511], [242, 511]], [0, 0, 1]);
  c.quad([[XI, BY, 33], [XI, BY, Z1], [XI, BT, Z1], [XI, BT, 33]],
    [[242, 443], [280, 443], [280, 449], [242, 449]], [1, 0, 0]);
  c.poly([[-XI, BY, 24], [XI, BY, 24], [XI, BY, Z1], [-XI, BY, Z1]], [0, -1, 0], brd);
  const board = new THREE.Mesh(c.geometry(), mat);
  board.name = "circuit board";
  group.add(board);

  // ----- the label corner, torn and curling back -----
  const f = builder();
  const f0 = new THREE.Vector2(42, -4), f1 = new THREE.Vector2(24, 14);
  const along = f1.clone().sub(f0);
  const out = new THREE.Vector2(along.y, -along.x).normalize();   // toward the corner
  const RAD = 3.7;
  const at = (t, s) => {
    const base = f0.clone().addScaledVector(along, t);
    const th = s / RAD;
    base.addScaledVector(out, RAD * Math.sin(th));
    const y = H + 0.12 + RAD * (1 - Math.cos(th));
    const n = [-out.x * Math.sin(th), Math.cos(th), -out.y * Math.sin(th)];
    return { p: [base.x, y, base.y], n, t: [444 + t * 62, 164 - s * 5] };
  };
  const rows = [
    [at(0, 0), at(0.5, 0), at(1, 0)],
    [at(0.1, 3.5), at(0.52, 4), at(0.91, 3.5)],
    [at(0.23, 7), at(0.47, 7.5), at(0.76, 6.6)],
    [at(0.33, 10), at(0.5, 8.9), at(0.63, 11.2)],
  ];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    const a = rows[j][i], d = rows[j][i + 1], e = rows[j + 1][i + 1], g = rows[j + 1][i];
    for (const k of [[a, d, e], [a, e, g]])
      f.tri(k.map((q) => q.p), k.map((q) => q.t), k[0].n.map((v, m) => v + k[1].n[m] + k[2].n[m]), k.map((q) => q.n));
  }
  const paper = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const flap = new THREE.Mesh(f.geometry(), paper);
  flap.name = "label corner";
  group.add(flap);

  return group;
}
