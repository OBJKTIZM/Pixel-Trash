import * as THREE from "three";

// Car telephone: handset lying in a deep cradle on a swivel stalk and a square
// mounting foot. Long axis along Z, mouthpiece and cord stub at the +Z end.

const MM = 0.001;
const TILT = THREE.MathUtils.degToRad(10); // earpiece end raised
const LIFT = 49;                           // cradle underside above ground, mm

// ---------------------------------------------------------------- texture ----
const S = 512;
// atlas regions, in pixels
const TOP = { cx: 76, cy: 256, k: 2.4 };               // handset face, from above
const SIDE = { cx: 336, y0: 96, kz: 1.6, ky: 1.9 };    // handset sides
const DUST = { cx: 232, cy: 280, k: 1.55 };            // cradle floor and rims
const PLAIN = { x: 314, y: 104, w: 198, h: 132 };      // black plastic
const SUN = { x: 314, y: 298, w: 70, h: 150 };         // sun-greyed plastic
const FOOT = { x: 388, y: 298, w: 124, h: 124 };       // foot top with screws
const WALL = { cx: 336, y0: 508, kz: 1.6, ky: 1.9 };   // cradle inner walls
const BREAK = { x: 390, y: 426, w: 58, h: 28 };        // snapped plastic
const CORD = { x: 314, y: 242, w: 196, h: 52 };  // length across, round the tube down
const COPPER = { x: 160, y: 2, w: 8, h: 8 };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(71);
  const rand = (a, b) => a + (b - a) * r();

  const dab = (x, y, rx, ry, rgb, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const clip = (x, y, w, h, fn) => {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    fn();
    g.restore();
  };
  const scatter = (x, y, w, h, n, rad, rgb, a) => {
    for (let i = 0; i < n; i++) {
      const s = rand(rad * 0.5, rad * 1.5);
      dab(x + r() * w, y + r() * h, s, s * rand(0.6, 1.4), rgb, a * rand(0.4, 1));
    }
  };

  // faded black plastic everywhere, with a slow unevenness
  g.fillStyle = "#353431";
  g.fillRect(0, 0, S, S);
  scatter(0, 0, S, S, 260, 30, "86,84,76", 0.13);
  scatter(0, 0, S, S, 220, 30, "18,18,18", 0.14);

  // --- sun-greyed handset face
  clip(0, 0, 156, S, () => {
    const gr = g.createLinearGradient(0, 0, 0, S);
    gr.addColorStop(0, "rgba(128,126,118,0.62)");
    gr.addColorStop(0.35, "rgba(122,120,112,0.38)");
    gr.addColorStop(0.75, "rgba(112,110,102,0.14)");
    gr.addColorStop(1, "rgba(120,118,108,0.34)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 156, S);
    scatter(20, 0, 136, 190, 70, 17, "146,143,132", 0.2);
    scatter(90, 0, 66, S, 60, 16, "142,139,127", 0.17);
    scatter(0, 200, 80, 312, 34, 22, "38,37,34", 0.2);
  });

  // --- cradle inner walls and floor: dust
  clip(160, 108, 150, 344, () => {
    g.fillStyle = "rgba(134,132,124,0.36)";
    g.fillRect(160, 108, 150, 344);
    scatter(160, 108, 150, 344, 240, 9, "160,157,147", 0.32);
    for (const x of [DUST.cx - 35 * DUST.k, DUST.cx + 35 * DUST.k])
      for (let i = 0; i < 120; i++)
        dab(x + rand(-5, 5), 110 + Math.pow(r(), 0.7) * 340, rand(3, 8), rand(4, 14), "160,157,147", rand(0.08, 0.34));
    scatter(160, 108, 150, 344, 60, 8, "48,47,43", 0.25);
    // the rims are only thinly filmed
    for (const x of [DUST.cx - 43 * DUST.k, DUST.cx + 43 * DUST.k])
      for (let i = 0; i < 34; i++) dab(x + rand(-4, 4), rand(108, 452), rand(5, 9), rand(8, 26), "46,45,41", rand(0.3, 0.75));
  });
  clip(160, 456, 352, 56, () => {
    const gr = g.createLinearGradient(0, 508, 0, 462);
    gr.addColorStop(0, "rgba(156,153,143,0.8)");
    gr.addColorStop(0.45, "rgba(138,135,126,0.4)");
    gr.addColorStop(1, "rgba(122,120,112,0.12)");
    g.fillStyle = gr;
    g.fillRect(160, 456, 352, 56);
    for (let i = 0; i < 220; i++)
      dab(rand(160, 512), 508 - Math.pow(r(), 2.2) * 34, rand(3, 9), rand(2, 6), "166,163,153", rand(0.1, 0.32));
  });

  // --- sun-greyed tops of lips and end walls
  clip(SUN.x, SUN.y, SUN.w, SUN.h, () => {
    g.fillStyle = "rgba(126,124,116,0.46)";
    g.fillRect(SUN.x, SUN.y, SUN.w, SUN.h);
    scatter(SUN.x, SUN.y, SUN.w, SUN.h, 46, 14, "146,144,135", 0.24);
    scatter(SUN.x, SUN.y, SUN.w, SUN.h, 20, 10, "48,46,41", 0.24);
  });

  // --- handset sides: mould seam, a little sun from above, volume rocker
  clip(166, 0, 346, 100, () => {
    const gr = g.createLinearGradient(0, 4, 0, 50);
    gr.addColorStop(0, "rgba(122,120,112,0.4)");
    gr.addColorStop(1, "rgba(122,120,112,0)");
    g.fillStyle = gr;
    g.fillRect(166, 0, 346, 56);
    const sy = SIDE.y0 - 24 * SIDE.ky;
    g.fillStyle = "rgba(10,10,9,0.8)";
    g.fillRect(166, sy, 346, 2);
    g.fillStyle = "rgba(150,144,128,0.35)";
    g.fillRect(166, sy - 2, 346, 2);
    scatter(166, sy - 3, 346, 8, 90, 4, "104,95,80", 0.22);
  });

  // --- keys and print on the face
  const px = (x) => TOP.cx + x * TOP.k;
  const pz = (z) => TOP.cy + z * TOP.k;
  const rr = (x, y, w, h, rad, fill) => {
    g.beginPath();
    g.roundRect(x, y, w, h, rad);
    g.fillStyle = fill;
    g.fill();
  };
  const text = (s, x, y, size, colour, weight = "bold") => {
    g.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = colour;
    g.fillText(s, x, y);
  };
  const key = (x, y, w, h, fill = "#aaa89d") => {
    dab(x, y + 1, w * 0.72, h * 0.85, "14,13,11", 0.55);
    rr(x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 4, 6, "#151513");
    rr(x - w / 2, y - h / 2, w, h, 5, fill);
    g.fillStyle = "rgba(224,220,204,0.7)";
    g.fillRect(x - w / 2 + 3, y - h / 2, w - 6, 2);
    g.fillStyle = "rgba(66,60,48,0.75)";
    g.fillRect(x - w / 2 + 3, y + h / 2 - 2, w - 6, 2);
    clip(x - w / 2, y - h / 2, w, h, () => {
      for (let i = 0; i < 4; i++)
        dab(x + rand(-w / 2, w / 2), y + (r() < 0.5 ? -1 : 1) * h * 0.45, rand(5, 11), rand(3, 7), "104,90,66", rand(0.15, 0.4));
    });
  };

  // grime settled between the keys, heaviest toward the thumb's end
  for (let i = 0; i < 90; i++)
    dab(TOP.cx + rand(-66, 66), pz(-42) + Math.pow(r(), 0.7) * (pz(42) - pz(-42)), rand(4, 9), rand(3, 7), "118,100,72", rand(0.1, 0.3));

  // earpiece: slots in a shallow oval
  rr(px(-19), pz(-95), 38 * TOP.k, 18 * TOP.k, 18, "rgba(24,23,21,0.35)");
  for (let i = 0; i < 4; i++) {
    const y = pz(-92) + i * 10.5;
    const half = i === 0 || i === 3 ? 27 : 36;
    rr(TOP.cx - half, y, half * 2, 5, 2.5, "#0e0e0d");
    g.fillStyle = "rgba(176,170,150,0.55)";
    g.fillRect(TOP.cx - half + 2, y + 5, half * 2 - 4, 1.5);
  }

  // thin display: dark glass, dust haze thickest at the lower edge
  const dx = px(-25), dy = pz(-62), dw = 50 * TOP.k, dh = 15 * TOP.k;
  rr(dx - 4, dy - 4, dw + 8, dh + 8, 6, "#171715");
  g.fillStyle = "rgba(160,154,136,0.6)";
  g.fillRect(dx - 2, dy + dh + 3, dw + 4, 2);
  rr(dx, dy, dw, dh, 3, "#26332f");
  clip(dx, dy, dw, dh, () => {
    const gr = g.createLinearGradient(0, dy, 0, dy + dh);
    gr.addColorStop(0, "rgba(138,142,132,0.06)");
    gr.addColorStop(0.6, "rgba(138,140,128,0.14)");
    gr.addColorStop(1, "rgba(152,150,138,0.55)");
    g.fillStyle = gr;
    g.fillRect(dx, dy, dw, dh);
    scatter(dx, dy + dh - 6, dw, 8, 30, 5, "158,156,144", 0.3);
  });

  // function row
  const small = ["RCL", "STO", "FCN"];
  small.forEach((s, i) => {
    const x = TOP.cx + (i - 1) * 43;
    key(x, pz(-37), 34, 17);
    text(s, x, pz(-37) + 1, 10, "#24231e");
  });
  // digits
  const digits = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"],
                  ["7", "PRS"], ["8", "TUV"], ["9", "WXY"], ["*", ""], ["0", "OPER"], ["#", ""]];
  digits.forEach(([d, l], i) => {
    const x = TOP.cx + ((i % 3) - 1) * 43;
    const y = pz(-22 + Math.floor(i / 3) * 14);
    key(x, y, 35, 26);
    const dxo = l ? -7 : 0;
    text(d, x + dxo, y + (d === "*" ? 4 : 1), d === "*" ? 24 : 20, "#201f1a");
    if (l) text(l, x + 8, y + 2, l.length > 3 ? 6 : 7, "#35332c");
  });
  // call row
  [["SEND", "#939c89"], ["END", "#a58b7d"], ["CLR", "#aaa89d"]].forEach(([s, c], i) => {
    const x = TOP.cx + (i - 1) * 43;
    key(x, pz(36), 36, 21, c);
    text(s, x, pz(36) + 1, 11, "#201f1a");
  });
  text("NORVOX", TOP.cx, pz(52), 17, "#a09c8c");
  text("CELLULAR", TOP.cx, pz(58.5), 9, "#8c887a", "normal");

  // mouthpiece holes
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5 - (j % 2); i++) {
      const x = TOP.cx + (i - (4 - (j % 2)) / 2) * 15;
      const y = pz(84) + j * 12;
      g.fillStyle = "rgba(176,170,150,0.55)";
      g.beginPath(); g.arc(x, y + 1.6, 3.4, 0, 7); g.fill();
      g.fillStyle = "#0e0e0d";
      g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill();
    }

  // seams of the raised pads and grime in them
  for (const [z, a] of [[-69, 0.8], [69, 0.8]]) {
    g.fillStyle = `rgba(12,12,10,${a})`;
    g.fillRect(8, pz(z), 136, 2);
    g.fillStyle = "rgba(160,154,136,0.4)";
    g.fillRect(8, pz(z) + 2, 136, 1.5);
    scatter(8, pz(z) - 4, 136, 9, 40, 4, "110,94,70", 0.24);
  }
  scatter(10, pz(-97), 132, 8, 24, 6, "104,90,68", 0.3);

  // --- foot: chamfer edge and four rusty screws
  const fk = FOOT.w / 80;
  clip(FOOT.x, FOOT.y, FOOT.w, FOOT.h, () => {
    scatter(FOOT.x, FOOT.y, FOOT.w, FOOT.h, 26, 14, "110,102,86", 0.16);
    for (const sx of [-29, 29])
      for (const sz of [-29, 29]) {
        const x = FOOT.x + FOOT.w / 2 + sx * fk;
        const y = FOOT.y + FOOT.h / 2 + sz * fk;
        // ragged stain round the head, bleeding outward
        for (let i = 0; i < 80; i++) {
          const a = rand(0, 6.283), d = 7 + Math.pow(r(), 2) * 9;
          dab(x + Math.cos(a) * d, y + Math.sin(a) * d, rand(2, 5.5), rand(2, 5.5), "108,73,48", rand(0.22, 0.6));
        }
        const ox = Math.sign(sx), oy = Math.sign(sz);
        for (let i = 0; i < 34; i++) {
          const t = r();
          dab(x + ox * t * 13 + rand(-3, 3), y + oy * t * 13 + rand(-3, 3), 5 * (1 - t * 0.6), 5 * (1 - t * 0.6), "100,69,46", 0.38);
        }
        g.fillStyle = "#1a1612";
        g.beginPath(); g.arc(x, y + 1, 9.5, 0, 7); g.fill();
        g.fillStyle = "#6b503c";
        g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
        clip(x - 8, y - 8, 16, 16, () => {
          scatter(x - 8, y - 8, 16, 16, 30, 2.5, "128,90,60", 0.6);
          scatter(x - 8, y - 8, 16, 16, 18, 2, "66,44,30", 0.6);
        });
        g.strokeStyle = "rgba(200,170,136,0.6)";
        g.lineWidth = 1.6;
        g.beginPath(); g.arc(x, y, 7, 3.5, 5.6); g.stroke();
        g.save();
        g.translate(x, y);
        g.rotate(rand(0, 1.5));
        g.fillStyle = "#24190f";
        g.fillRect(-5.5, -1.5, 11, 3);
        g.fillRect(-1.5, -5.5, 3, 11);
        g.restore();
      }
  });

  // --- snapped plastic: pale, dull edge
  g.fillStyle = "#88857a";
  g.fillRect(BREAK.x, BREAK.y, BREAK.w, BREAK.h);
  clip(BREAK.x, BREAK.y, BREAK.w, BREAK.h, () => {
    scatter(BREAK.x, BREAK.y, BREAK.w, BREAK.h, 30, 6, "184,180,166", 0.45);
    scatter(BREAK.x, BREAK.y, BREAK.w, BREAK.h, 22, 5, "96,86,68", 0.4);
  });
  clip(CORD.x - 2, CORD.y - 2, CORD.w + 4, CORD.h + 4, () => {
    g.fillStyle = "#363532";
    g.fillRect(CORD.x - 2, CORD.y - 2, CORD.w + 4, CORD.h + 4);
    const pitch = CORD.w / 8;
    const band = (x, w, fill) => {
      g.beginPath();
      g.moveTo(x, CORD.y);
      g.lineTo(x + w, CORD.y);
      g.lineTo(x + w + pitch, CORD.y + CORD.h);
      g.lineTo(x + pitch, CORD.y + CORD.h);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
    };
    for (let i = -2; i < 9; i++) {
      const x = CORD.x + i * pitch;
      band(x, pitch * 0.34, "#171715");
      band(x + pitch * 0.34, pitch * 0.26, "#55534c");
    }
    scatter(CORD.x, CORD.y, CORD.w, CORD.h, 16, 9, "112,102,84", 0.22);
  });

  // fine grain over everything
  const img = g.getImageData(0, 0, S, S);
  const n = new Float32Array(256 * 256).map(() => r() - 0.5);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const v = n[(y >> 1) * 256 + (x >> 1)] * 7 + (r() - 0.5) * 4;
      img.data[i] += v;
      img.data[i + 1] += v;
      img.data[i + 2] += v;
    }
  g.putImageData(img, 0, 0);
  g.fillStyle = "#8a5c3a";
  g.fillRect(COPPER.x, COPPER.y, COPPER.w, COPPER.h);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// --------------------------------------------------------------- geometry ----
// points are [x, y, z] in mm; uvs are canvas pixels
class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; }
  tri(a, b, c, ua, ub, uc, ns) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
    const f = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
    [a, b, c].forEach((v, i) => {
      this.p.push(v[0] * MM, v[1] * MM, v[2] * MM);
      const m = ns ? ns[i] : f;
      this.n.push(m.x, m.y, m.z);
    });
    for (const u of [ua, ub, uc]) this.t.push(u[0] / S, 1 - u[1] / S);
  }
  // corners counter-clockwise seen from outside
  face(pts, uvf, idx) {
    const ids = idx || pts.slice(2).map((_, i) => [0, i + 1, i + 2]);
    for (const [i, j, k] of ids)
      this.tri(pts[i], pts[j], pts[k], uvf(pts[i]), uvf(pts[j]), uvf(pts[k]));
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    const m = new THREE.Mesh(g, material);
    m.name = name;
    return m;
  }
}

const wrap = (R, u, v) => [R.x + THREE.MathUtils.clamp(u, 0.02, 0.98) * R.w, R.y + THREE.MathUtils.clamp(v, 0.02, 0.98) * R.h];
const uvTop = (p) => [TOP.cx + p[0] * TOP.k, TOP.cy + p[2] * TOP.k];
const uvSide = (p) => [SIDE.cx + p[2] * SIDE.kz, SIDE.y0 - p[1] * SIDE.ky];
const uvDust = (p) => [DUST.cx + p[0] * DUST.k, DUST.cy + p[2] * DUST.k];
const uvWall = (p) => [WALL.cx + p[2] * WALL.kz, WALL.y0 - (p[1] - 8) * WALL.ky];
const uvPlain = (p) => wrap(PLAIN, (p[2] + 115) / 235, (p[1] + p[0] * 0.6 + 30) / 115);
const uvEnd = (p) => wrap(PLAIN, (p[0] + 46) / 92, (p[1] + 4) / 60);
const uvSun = (p) => wrap(SUN, (p[0] + 46) / 92, (p[2] + 115) / 230);
const uvBreak = (p) => wrap(BREAK, (p[2] + 24) / 50, (p[0] - 34) / 12);

// outline in XY (counter-clockwise seen from +Z), extruded along Z
function prism(b, outline, z0, z1, { side, front, back, skip = [] }) {
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % n];
    b.face([[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]], side(i));
  }
  const v2 = outline.map(([x, y]) => new THREE.Vector2(x, y));
  const tris = THREE.ShapeUtils.triangulateShape(v2, []).map(([i, j, k]) => {
    const [a, c, d] = [v2[i], v2[j], v2[k]];
    return (c.x - a.x) * (d.y - a.y) - (c.y - a.y) * (d.x - a.x) > 0 ? [i, j, k] : [i, k, j];
  });
  if (front) b.face(outline.map(([x, y]) => [x, y, z1]), front, tris);
  if (back) b.face(outline.map(([x, y]) => [x, y, z0]), back, tris.map(([i, j, k]) => [i, k, j]));
}

function handsetGeo(b) {
  const W = 31, C = 6, Y = 8; // half width, chamfer, rest height on the cradle floor
  // z, underside, face
  const st = [[-103.5, 6, 40], [-97, 0, 48], [-74, 0, 48], [-63, 0, 38], [63, 0, 38], [76, 0, 44], [103.5, 0, 42]];
  const ring = ([z, yb, yt]) => [
    [-W, Y + yb, z], [W, Y + yb, z], [W, Y + yt - C, z],
    [W - C, Y + yt, z], [-W + C, Y + yt, z], [-W, Y + yt - C, z]];
  const side = (p) => uvSide([p[0], p[1] - Y, p[2]]);
  const uvs = [uvPlain, side, uvTop, uvTop, uvTop, side];
  for (let s = 0; s < st.length - 1; s++) {
    const a = ring(st[s]), c = ring(st[s + 1]);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      b.face([a[i], a[j], c[j], c[i]], uvs[i]);
    }
  }
  b.face(ring(st[st.length - 1]), uvEnd);
  b.face(ring(st[0]).reverse(), uvEnd);
}

function cordGeo(b) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // the path is laid out as it hangs (above ground), then taken into the tilted mount
  const local = (v) => v.clone().sub(V(0, LIFT, 0)).applyAxisAngle(V(1, 0, 0), -TILT);
  const path = [V(0, 60.6, 103.5), V(0, 59.5, 114), V(0, 52, 119.5), V(0.6, 36, 120), V(2, 20, 118.5)].map(local);
  const SIDES = 5, R = 5.4, END = path.length - 1;
  const len = [0];
  for (let i = 1; i <= END; i++) len.push(len[i - 1] + path[i].distanceTo(path[i - 1]));
  const axes = path.map((o, i) => path[Math.min(i + 1, END)].clone().sub(path[Math.max(i - 1, 0)]).normalize());
  const rings = path.map((o, i) => {
    const d = axes[i];
    const e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), e2 = d.clone().cross(e1);
    return [...Array(SIDES)].map((_, k) => {
      const t = (k / SIDES) * Math.PI * 2 + 0.3;
      const nrm = e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t));
      const p = o.clone().addScaledVector(nrm, R);
      // the sheath tore unevenly
      if (i === END) p.addScaledVector(d, [2.6, -1.8, 1.2, -2.6, 0.6][k]);
      return { p: p.toArray(), n: nrm };
    });
  });
  const uvc = (i, k) => [CORD.x + (CORD.w * len[i]) / len[END], CORD.y + (CORD.h * k) / SIDES];
  for (let i = 0; i < END; i++)
    for (let k = 0; k < SIDES; k++) {
      const j = (k + 1) % SIDES;
      const [p, q, s, t] = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
      b.tri(p.p, q.p, s.p, uvc(i, k), uvc(i, k + 1), uvc(i + 1, k + 1), [p.n, q.n, s.n]);
      b.tri(p.p, s.p, t.p, uvc(i, k), uvc(i + 1, k + 1), uvc(i + 1, k), [p.n, s.n, t.n]);
    }
  b.face(rings[END].map((v) => v.p), () => [CORD.x + 3, CORD.y + 8]);

  // frayed wires: thin three-sided whiskers out of the torn end
  const d = axes[END];
  const e1 = V(1, 0, 0).addScaledVector(d, -d.x).normalize(), e2 = d.clone().cross(e1);
  const copper = [COPPER.x + 4, COPPER.y + 4], pale = [BREAK.x + 20, BREAK.y + 14];
  for (const [a, lean, long, uv] of [[0.4, 5, 8, copper], [2.6, 6.5, 6, pale], [4.5, 3.5, 10, copper]]) {
    const out = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const root = path[END].clone().addScaledVector(out, 2);
    const tip = root.clone().addScaledVector(d, long).addScaledVector(out, lean).toArray();
    const base = [0, 1, 2].map((k) => {
      const t = (k / 3) * Math.PI * 2;
      return root.clone().addScaledVector(e1, Math.cos(t) * 1.6).addScaledVector(e2, Math.sin(t) * 1.6).toArray();
    });
    for (let k = 0; k < 3; k++) b.tri(base[k], base[(k + 1) % 3], tip, uv, uv, uv);
  }
}

function cradleGeo(b) {
  // deep U channel
  const U = [[-44, 32], [-44, 7], [-37, 0], [37, 0], [44, 7], [44, 32], [36, 32], [36, 8], [-36, 8], [-36, 32]];
  const uvU = [uvPlain, uvPlain, uvPlain, uvPlain, uvPlain, uvDust, uvWall, uvDust, uvWall, uvDust];
  prism(b, U, -104, 104, { side: (i) => uvU[i] });

  // back end wall, taller, under the earpiece
  const back = [[-44, 0], [44, 0], [44, 39], [37, 45], [-37, 45], [-44, 39]];
  prism(b, back, -111, -104, { side: (i) => (i >= 2 && i <= 4 ? uvSun : uvPlain), front: uvEnd, back: uvEnd });
  // low front lip, and the side walls rounding down into it
  const front = [[-37, 0], [37, 0], [44, 7], [44, 12], [-44, 12], [-44, 7]];
  prism(b, front, 104, 110, { side: (i) => (i === 3 ? uvSun : uvPlain), front: uvEnd, back: uvEnd });
  const round = [[32, 104], [26.5, 108.2], [12, 110]]; // y, z
  for (const [x0, x1] of [[-44, -36], [36, 44]]) {
    for (let i = 0; i < 2; i++) {
      const [y0, z0] = round[i], [y1, z1] = round[i + 1];
      b.face([[x0, y1, z1], [x1, y1, z1], [x1, y0, z0], [x0, y0, z0]], uvSun);
    }
    const flank = (x) => [[x, 12, 104], ...round.map(([y, z]) => [x, y, z]).reverse()];
    b.face(flank(x0), uvPlain);
    b.face(flank(x1).reverse(), uvPlain);
  }

  // the lip that is left (-X): hooks over the handset's edge
  const lip = [[-44, 32], [-37, 32], [-36, 46.5], [-27, 46.5], [-30, 50], [-44, 49.5]];
  prism(b, lip, -13, 19, {
    side: (i) => (i === 3 || i === 4 ? uvSun : uvPlain),
    front: uvEnd, back: uvEnd, skip: [0],
  });

  // the snapped one (+X): a low ragged stub, its 3 mm pale broken edge showing
  const prof = [[-14, 32], [-12, 39], [-2, 34.5], [12, 36.5], [20, 32]]; // z, y
  const xo = 44, xi = 40.5;
  for (let i = 0; i < prof.length - 1; i++) {
    const [z0, y0] = prof[i], [z1, y1] = prof[i + 1];
    b.face([[xo, y0, z0], [xi, y0, z0], [xi, y1, z1], [xo, y1, z1]], uvBreak);
  }
  const v2 = prof.map(([z, y]) => new THREE.Vector2(-z, y));
  const tris = THREE.ShapeUtils.triangulateShape(v2, []).map(([i, j, k]) => {
    const [a, c, d] = [v2[i], v2[j], v2[k]];
    return (c.x - a.x) * (d.y - a.y) - (c.y - a.y) * (d.x - a.x) > 0 ? [i, j, k] : [i, k, j];
  });
  b.face(prof.map(([z, y]) => [xo, y, z]), uvPlain, tris);
  b.face(prof.map(([z, y]) => [xi, y, z]), uvPlain, tris.map(([i, j, k]) => [i, k, j]));
}

function standGeo(b) {
  // square foot with a chamfered top edge, screws painted on
  const H = 40, c = 2.5, T = 10;
  const sq = (h, y) => [[-h, y, h], [h, y, h], [h, y, -h], [-h, y, -h]];
  const lo = sq(H, 0), mid = sq(H, T - c), top = sq(H - c, T);
  const uvFoot = (p) => [FOOT.x + FOOT.w * (0.5 + p[0] / 80), FOOT.y + FOOT.h * (0.5 + p[2] / 80)];
  const uvEdge = (p) => wrap(PLAIN, (p[0] + p[2] + 80) / 160, (p[1] + 2) / 60);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.face([lo[i], lo[j], mid[j], mid[i]], uvEdge);
    b.face([mid[i], mid[j], top[j], top[i]], i === 0 || i === 1 ? uvSun : uvEdge);
  }
  b.face(top, uvFoot);
  b.face([...lo].reverse(), uvEdge);

  // swivel stalk and ball joint
  const N = 10;
  const prof = [[12, T], [7, 23], [14.5, 33], [8, LIFT + 3]]; // radius, height
  const ring = ([r, y]) => [...Array(N)].map((_, k) => {
    const t = (k / N) * Math.PI * 2;
    return [Math.sin(t) * r, y, Math.cos(t) * r];
  });
  for (let s = 0; s < prof.length - 1; s++) {
    const [r0, y0] = prof[s], [r1, y1] = prof[s + 1];
    const lo2 = ring(prof[s]), hi = ring(prof[s + 1]);
    const nl = Math.hypot(y1 - y0, r0 - r1);
    const nr = (y1 - y0) / nl, ny = (r0 - r1) / nl;
    const nAt = (k) => {
      const t = (k / N) * Math.PI * 2;
      return new THREE.Vector3(Math.sin(t) * nr, ny, Math.cos(t) * nr);
    };
    for (let k = 0; k < N; k++) {
      const j = (k + 1) % N;
      const uv = (kk, y) => wrap(PLAIN, kk / N, 0.1 + y / 80);
      b.tri(lo2[k], lo2[j], hi[j], uv(k, y0), uv(k + 1, y0), uv(k + 1, y1), [nAt(k), nAt(k + 1), nAt(k + 1)]);
      b.tri(lo2[k], hi[j], hi[k], uv(k, y0), uv(k + 1, y1), uv(k, y1), [nAt(k), nAt(k + 1), nAt(k)]);
    }
  }
}

export default function make() {
  const map = paint();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.0 });

  const group = new THREE.Group();
  group.name = "car phone";

  const sb = new Builder();
  standGeo(sb);
  group.add(sb.mesh("stand", mat));

  const mount = new THREE.Group();
  mount.name = "mount";
  mount.position.set(0, LIFT * MM, 0);
  mount.rotation.x = TILT;
  group.add(mount);

  const cb = new Builder();
  cradleGeo(cb);
  mount.add(cb.mesh("cradle", mat));

  const hb = new Builder();
  handsetGeo(hb);
  cordGeo(hb);
  mount.add(hb.mesh("handset", mat));

  return group;
}
