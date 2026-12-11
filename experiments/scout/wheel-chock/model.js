import * as THREE from "three";

// Wheel chock: a rubber wedge, 250 long (z), 150 wide (x), 130 tall (y).
// Tall end at -Z with a cast eyelet and a frayed rope; the curved ribbed slope faces +Z (the tire).
// Metres. Y up, origin on the ground under the middle.

const MM = 0.001;
const W = 512;
const PX = 1.1; // texture pixels per millimetre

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

// ---------- body profile ----------
const U = [0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1];
const Z0 = 125;
const LEN = 223;
const NK = U.length;
const zK = U.map((u) => Z0 - LEN * u);
const hK = U.map((u) => 14 + 116 * u * u);
const GROOVE = new Set([2, 4, 6]);
const sK = [];
{
  let s = 0;
  for (let k = 0; k < NK; k++) {
    if (k > 0) s += Math.hypot(zK[k - 1] - zK[k], hK[k] - hK[k - 1]);
    sK.push(s);
  }
}
const cK = hK.map((h) => Math.min(16, Math.max(4, h * 0.3)));
const ysK = hK.map((h, k) => h - cK[k]);

// ---------- atlas regions (canvas pixels) ----------
const RECT = {
  slope: { x: 0, y: 0, w: 166, h: 300 },
  sideR: { x: 171, y: 0, w: 300, h: 155 },
  sideL: { x: 168, y: 156, w: 303, h: 150 },
  back: { x: 0, y: 307, w: 166, h: 145 },
  base: { x: 171, y: 307, w: 166, h: 192 },
  rope: { x: 343, y: 307, w: 169, h: 205 },
};
const px2uv = (x, y) => [x / W, 1 - y / W];
const slopeUV = (x, s) => px2uv(82.5 + x * PX, 6 + s * PX);
const sideRX = (z) => 172 + (Z0 - z) * PX;
const sideRY = (y) => 150 - y * PX;
const sideLX = (z) => 200 + (z + 98) * PX;
const sideLY = (y) => 303 - y * PX;
const sideRUV = (z, y) => px2uv(sideRX(z), sideRY(y));
const sideLUV = (z, y) => px2uv(sideLX(z), sideLY(y));
const baseUV = (x, z) => px2uv(171 + 82.5 + x * PX, 307 + (Z0 - z) * 0.85);
const backUV = (x, y) => px2uv(82.5 - x * PX, 450 - PX * y);
const toeUV = (x, y) => px2uv(82.5 + x * PX, 450 - PX * y);
const ropeUV = (u, v) => px2uv(347 + u * 161, 311 + v * 197);

// ---------- mesh builder with smoothing groups ----------
class Builder {
  constructor() {
    this.t = [];
  }
  tri(a, b, c, want, key, uv) {
    this.t.push({ p: [a, b, c], uv, want, key });
  }
  quad(a, b, c, d, want, key, uva, uvb, uvc, uvd) {
    this.tri(a, b, c, want, key, [uva, uvb, uvc]);
    this.tri(a, c, d, want, key, [uva, uvc, uvd]);
  }
  build() {
    const acc = new Map();
    const faces = this.t.map((f, i) => {
      let [a, b, c] = f.p;
      let uv = f.uv;
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [
        e1[1] * e2[2] - e1[2] * e2[1],
        e1[2] * e2[0] - e1[0] * e2[2],
        e1[0] * e2[1] - e1[1] * e2[0],
      ];
      if (f.want && n[0] * f.want[0] + n[1] * f.want[1] + n[2] * f.want[2] < 0) {
        [b, c] = [c, b];
        uv = [uv[0], uv[2], uv[1]];
        n = n.map((v) => -v);
      }
      const key = f.key || "f" + i;
      const ks = [a, b, c].map((p) => key + "|" + p.map((v) => v.toFixed(2)).join(","));
      ks.forEach((k) => {
        const m = acc.get(k) || [0, 0, 0];
        m[0] += n[0]; m[1] += n[1]; m[2] += n[2];
        acc.set(k, m);
      });
      return { p: [a, b, c], uv, ks };
    });
    const pos = [], nor = [], uvs = [];
    for (const f of faces) {
      for (let j = 0; j < 3; j++) {
        const p = f.p[j];
        pos.push(p[0] * MM, p[1] * MM, p[2] * MM);
        const m = acc.get(f.ks[j]);
        const l = Math.hypot(m[0], m[1], m[2]) || 1;
        nor.push(m[0] / l, m[1] / l, m[2] / l);
        uvs.push(f.uv[j][0], f.uv[j][1]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return g;
  }
}

// ---------- the texture ----------
function paintTextures() {
  const R = rng(20261211);
  const rnd = (a, b) => a + (b - a) * R();
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = c.height = W;
    return c;
  };
  const cc = mk();
  const hc = mk();
  const c = cc.getContext("2d");
  const h = hc.getContext("2d");
  c.fillStyle = "#1a1918";
  c.fillRect(0, 0, W, W);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, W, W);

  const clip = (ctx, r, fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    fn();
    ctx.restore();
  };
  const blot = (ctx, x, y, r, rgb, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const base = (r, sun) => {
    const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, `rgb(${30 + 18 * sun | 0},${28 + 17 * sun | 0},${26 + 14 * sun | 0})`);
    g.addColorStop(1, "rgb(17,16,15)");
    c.fillStyle = g;
    c.fillRect(r.x, r.y, r.w, r.h);
    for (let i = 0; i < 60; i++) {
      const x = r.x + R() * r.w, y = r.y + R() * r.h;
      if (R() < 0.55) blot(c, x, y, rnd(14, 52), "118,108,94", rnd(0.05, 0.14) * (0.4 + sun));
      else blot(c, x, y, rnd(10, 40), "0,0,0", rnd(0.2, 0.4));
    }
    for (let i = 0; i < 14; i++) blot(c, r.x + R() * r.w, r.y + R() * r.h, rnd(20, 50), "92,70,48", rnd(0.04, 0.09));
  };
  const grain = (r, n) => {
    for (let i = 0; i < n; i++) {
      const x = r.x + R() * r.w, y = r.y + R() * r.h, s = 1 + (R() * 2.2 | 0);
      c.fillStyle = R() < 0.5
        ? `rgba(${200 + R() * 40 | 0},${190 + R() * 40 | 0},${170 + R() * 40 | 0},${0.03 + R() * 0.07})`
        : `rgba(0,0,0,${0.15 + R() * 0.25})`;
      c.fillRect(x, y, s, s);
      if (R() < 0.3) {
        h.fillStyle = `rgba(${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},${R() < 0.5 ? 255 : 0},0.07)`;
      }
    }
  };
  const grime = (r, frac, amt) => {
    const y0 = r.y + r.h * (1 - frac);
    const g = c.createLinearGradient(0, y0, 0, r.y + r.h);
    g.addColorStop(0, "rgba(104,88,64,0)");
    g.addColorStop(1, `rgba(104,88,64,${amt})`);
    c.fillStyle = g;
    c.fillRect(r.x, y0, r.w, r.y + r.h - y0);
    for (let i = 0; i < 36; i++) {
      blot(c, r.x + R() * r.w, y0 + R() * (r.y + r.h - y0) + 6, rnd(6, 20), R() < 0.5 ? "96,78,56" : "58,50,40", rnd(0.1, 0.28));
    }
  };
  const wear = (pts, wd, a, dens) => {
    // matte grey bloom along an edge, rubbed smooth: soft blots plus a faint smooth sheen line
    let d = 0;
    const ph1 = R() * 6, ph2 = R() * 6;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const L = Math.hypot(x1 - x0, y1 - y0);
      for (let t = 0; t < L; t += 2) {
        d += 2;
        if (Math.sin(d * 0.11 + ph1) + Math.sin(d * 0.037 + ph2) < -0.5) continue;
        if (R() > dens) continue;
        const x = x0 + (x1 - x0) * (t / L), y = y0 + (y1 - y0) * (t / L);
        const off = (R() - 0.5) * wd;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        blot(c, x - Math.sin(ang) * off, y + Math.cos(ang) * off, rnd(3, 7), "104,100,92", a * rnd(0.2, 0.5));
      }
    }
  };
  const scratches = (r, n, bias) => {
    for (let i = 0; i < n; i++) {
      const x = r.x + R() * r.w, y = r.y + r.h * (1 - Math.pow(R(), bias));
      const a = rnd(-0.4, 0.4) + (R() < 0.3 ? 1.5 : 0), l = rnd(5, 15);
      c.strokeStyle = R() < 0.7 ? `rgba(120,116,108,${rnd(0.1, 0.22)})` : `rgba(0,0,0,${rnd(0.3, 0.5)})`;
      c.lineWidth = rnd(0.8, 2);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  };
  const runs = (r, y0fn, n, maxLen) => {
    for (let i = 0; i < n; i++) {
      const x = r.x + R() * r.w;
      const y = y0fn(x);
      const l = rnd(10, maxLen);
      const g = c.createLinearGradient(0, y, 0, y + l);
      g.addColorStop(0, `rgba(${R() < 0.6 ? "120,104,80" : "96,64,40"},${rnd(0.1, 0.24)})`);
      g.addColorStop(1, "rgba(100,90,76,0)");
      c.fillStyle = g;
      c.fillRect(x, y, rnd(1, 3.2), l);
    }
  };

  // ===== slope (x by arc length) =====
  const SL = RECT.slope;
  clip(c, SL, () => {
    base(SL, 1.0);
    // tire scuff and rubber transfer in the middle
    for (let i = 0; i < 30; i++) {
      const y = rnd(10, 285);
      c.fillStyle = `rgba(${90 + R() * 30 | 0},${84 + R() * 26 | 0},${76 + R() * 20 | 0},${rnd(0.04, 0.12)})`;
      c.fillRect(rnd(20, 60), y, rnd(40, 110), rnd(1, 4));
    }
    grain(SL, 8500);
  });
  // ribs: height and colour
  const ribY = [];
  for (let i = 0; i < 10; i++) ribY.push(36 + i * 25);
  clip(h, SL, () => {
    for (const ry of ribY) {
      const g = h.createLinearGradient(0, ry - 7, 0, ry + 7);
      g.addColorStop(0, "rgb(128,128,128)");
      g.addColorStop(0.25, "rgb(225,225,225)");
      g.addColorStop(0.75, "rgb(225,225,225)");
      g.addColorStop(1, "rgb(70,70,70)");
      h.fillStyle = g;
      h.fillRect(26, ry - 7, 114, 14);
      // rounded ends
      h.fillStyle = "rgb(128,128,128)";
      h.fillRect(26, ry - 7, 3, 14);
      h.fillRect(137, ry - 7, 3, 14);
    }
    // ribs worn flat low on the slope where the tire sat, and one dragged smear
    for (let i = 0; i < 40; i++) {
      h.fillStyle = `rgba(128,128,128,${rnd(0.1, 0.25)})`;
      h.fillRect(rnd(20, 100), rnd(20, 100), rnd(10, 60), rnd(4, 18));
    }
    h.fillStyle = "rgba(128,128,128,0.45)";
    h.fillRect(26, 30, 114, 50);
  });
  clip(c, SL, () => {
    for (const ry of ribY) {
      // trough: dark grime; rib top: rubber's own charcoal with a light worn edge
      c.fillStyle = "rgba(0,0,0,0.4)";
      c.fillRect(24, ry + 6, 118, 5);
      c.fillStyle = `rgba(150,146,138,${rnd(0.2, 0.34)})`;
      c.fillRect(26, ry - 7, 114, 1.5);
      c.fillStyle = "rgba(60,58,54,0.25)";
      c.fillRect(26, ry - 5, 114, 8);
      for (let i = 0; i < 22; i++) blot(c, rnd(26, 140), ry + 9 + rnd(-2, 2), rnd(3, 8), R() < 0.6 ? "24,20,16" : "70,60,46", rnd(0.3, 0.6));
    }
    grime(SL, 0.25, 0.32);
    // yellow stripe across the slope: mostly solid, faded, grimy
    const y0 = 6 + 128 * PX, y1 = 6 + 163 * PX;
    for (let yy = y0; yy < y1; yy += 1) {
      c.fillStyle = `rgba(${170 + R() * 10 | 0},${140 + R() * 10 | 0},${42 + R() * 6 | 0},1)`;
      c.fillRect(0, yy, 166, 1.4);
    }
    // sun fade and dust films over it
    for (let i = 0; i < 30; i++) blot(c, rnd(0, 166), rnd(y0, y1), rnd(10, 30), R() < 0.5 ? "150,132,96" : "60,52,38", rnd(0.18, 0.34));
    for (let i = 0; i < 400; i++) {
      c.fillStyle = R() < 0.5 ? `rgba(220,200,130,${rnd(0.08, 0.18)})` : `rgba(40,32,18,${rnd(0.12, 0.3)})`;
      c.fillRect(rnd(0, 166), rnd(y0, y1), rnd(1, 2.5), rnd(1, 2.5));
    }
    // worn through along the toe-side edge: ragged chewed band
    for (let x = 0; x < 166; x += 2) {
      const dep = 3 + 7 * Math.pow(R(), 1.6) + 3 * Math.sin(x * 0.09);
      c.fillStyle = "rgba(30,28,25,0.95)";
      c.fillRect(x, y0 - 1, 2.4, dep);
      if (R() < 0.5) {
        c.fillStyle = "rgba(30,28,25,0.8)";
        c.fillRect(x + rnd(-1, 2), y0 + dep, rnd(2, 4), rnd(1, 4));
      }
    }
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = "rgba(226,206,140,0.45)";
      c.lineWidth = 0.8;
      c.beginPath();
      const x = rnd(0, 160);
      c.moveTo(x, y0 + rnd(7, 12));
      c.lineTo(x + rnd(3, 9), y0 + rnd(7, 12));
      c.stroke();
    }
    // where tires rubbed the middle: yellow scrubbed thin, black streaks along x
    for (let i = 0; i < 70; i++) {
      const y = rnd(y0 + 10, y1 - 8), x = rnd(30, 100);
      c.fillStyle = `rgba(28,26,23,${rnd(0.3, 0.7)})`;
      c.fillRect(x, y, rnd(14, 50), rnd(1, 3));
    }
    blot(c, 80, (y0 + y1) / 2, 34, "30,28,25", 0.4);
    // rib marks through the paint
    for (const ry of ribY) {
      if (ry > y0 - 10 && ry < y1 + 10) {
        c.fillStyle = "rgba(20,16,10,0.45)";
        c.fillRect(26, ry + 6, 114, 4);
      }
    }
    // grime over everything
    for (let i = 0; i < 30; i++) blot(c, rnd(0, 166), rnd(y0 - 6, y1 + 6), rnd(6, 16), "40,34,24", rnd(0.12, 0.25));
    // worn edges where the slope turns down the sides
    wear([[28, 2], [28, 292]], 14, 0.9, 0.8);
    wear([[138, 2], [138, 292]], 14, 0.9, 0.8);
    wear([[2, 2], [164, 2]], 6, 0.8, 0.8);
    wear([[2, 296], [164, 296]], 6, 0.8, 0.8);
    scratches(SL, 18, 1.4);
    // gouged bite at the right back corner: pale torn rubber
    clip(c, { x: 100, y: 190, w: 66, h: 110 }, () => {
      for (let i = 0; i < 40; i++) blot(c, rnd(104, 166), rnd(194, 300), rnd(6, 18), "128,116,100", rnd(0.4, 0.7));
      for (let i = 0; i < 60; i++) {
        const x = rnd(100, 166), y = rnd(192, 300);
        c.strokeStyle = R() < 0.6 ? "rgba(10,10,9,0.8)" : "rgba(120,112,98,0.5)";
        c.lineWidth = rnd(0.8, 2);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + rnd(-8, 8), y + rnd(-8, 8));
        c.stroke();
      }
    });
  });

  // ===== sides =====
  const sidePaint = (r, X, Y, right) => {
    clip(c, r, () => {
      base(r, 0.7);
      grain(r, 9500);
    });
    clip(c, r, () => {
      grime(r, 0.34, 0.4);
      // top edge line along the slope
      const top = [];
      for (let k = 0; k < NK; k++) top.push([X(zK[k]), Y(ysK[k])]);
      // runs down from the top edge
      runs(r, (x) => {
        let y = Y(ysK[0]);
        for (let k = 0; k < NK - 1; k++) {
          const xa = X(zK[k]), xb = X(zK[k + 1]);
          if ((x - xa) * (x - xb) <= 0) y = top[k][1] + (top[k + 1][1] - top[k][1]) * ((x - xa) / (xb - xa));
        }
        return y + 2;
      }, 46, 70);
      // moulded lettering is drawn into the height canvas below; dust gathers at its lower edge here
      wear(top, 8, 0.9, 0.8);
      wear([[X(zK[0]), Y(0)], [X(zK[0]), Y(ysK[0])]], 4, 0.8, 0.8);
      wear([[X(zK[NK - 1]), Y(0)], [X(zK[NK - 1]), Y(ysK[NK - 1])]], 5, 0.8, 0.8);
      wear([[X(zK[0]), Y(0.5)], [X(zK[NK - 1]), Y(0.5)]], 5, 0.7, 0.7);
      scratches(r, 22, 1.8);
      // yellow stripe wrapping round from the slope: a wedge band parallel to the slope, mostly gone
      const sa = zK[5], sb = zK[6];
      c.save();
      c.beginPath();
      c.moveTo(X(sa), Y(ysK[5]));
      c.lineTo(X(sb), Y(ysK[6]));
      c.lineTo(X(sb), Y(ysK[6] - 18));
      c.lineTo(X(sa), Y(ysK[5] - 18));
      c.closePath();
      c.clip();
      c.fillStyle = "rgba(176,142,34,0.6)";
      c.fillRect(Math.min(X(sa), X(sb)) - 2, 0, 80, 320);
      for (let i = 0; i < 70; i++) blot(c, rnd(X(sb), X(sa)), rnd(Y(ysK[6]) - 4, Y(ysK[5] - 18)), rnd(3, 8), "20,19,18", rnd(0.5, 0.9));
      c.restore();
    });
    // moulded text, in height
    clip(h, r, () => {
      h.font = "bold 13px Arial, Helvetica, sans-serif";
      h.textBaseline = "alphabetic";
      h.fillStyle = "rgb(215,215,215)";
      const tx = right ? X(-8) : X(-85);
      h.fillText("HOLDFAST", tx, Y(34));
      h.font = "bold 9px Arial, Helvetica, sans-serif";
      h.fillText("WHEEL STOP", tx + 1, Y(23));
    });
    clip(c, r, () => {
      const tx = right ? X(-27) : X(-90);
      c.font = "bold 13px Arial, Helvetica, sans-serif";
      c.fillStyle = "rgba(125,116,102,0.18)";
      c.fillText("HOLDFAST", tx, Y(34) + 1);
      c.font = "bold 9px Arial, Helvetica, sans-serif";
      c.fillText("WHEEL STOP", tx + 1, Y(23) + 1);
    });
  };
  sidePaint(RECT.sideR, sideRX, sideRY, true);
  sidePaint(RECT.sideL, sideLX, sideLY, false);
  // the chewed corner on the right side
  clip(c, RECT.sideR, () => {
    for (let i = 0; i < 30; i++) blot(c, rnd(sideRX(-100), sideRX(-10)), rnd(sideRY(125), sideRY(40)), rnd(4, 14), "126,114,98", rnd(0.4, 0.7));
    for (let i = 0; i < 80; i++) {
      const x = rnd(sideRX(-100), sideRX(-10)), y = rnd(sideRY(125), sideRY(40));
      c.strokeStyle = R() < 0.5 ? "rgba(12,11,10,0.8)" : "rgba(130,120,106,0.55)";
      c.lineWidth = rnd(0.8, 2);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + rnd(-9, 9), y + rnd(-9, 9));
      c.stroke();
    }
  });

  // ===== back face =====
  const BK = RECT.back;
  clip(c, BK, () => {
    base(BK, 0.35);
    grain(BK, 6500);
    grime(BK, 0.4, 0.42);
    // drips under the eyelet
    for (let i = 0; i < 24; i++) {
      const x = 82.5 + rnd(-14, 14), y = 307 + 52;
      const l = rnd(20, 70);
      const g = c.createLinearGradient(0, y, 0, y + l);
      g.addColorStop(0, `rgba(${R() < 0.5 ? "110,84,56" : "70,56,42"},${rnd(0.15, 0.32)})`);
      g.addColorStop(1, "rgba(80,70,60,0)");
      c.fillStyle = g;
      c.fillRect(x, y, rnd(1, 3), l);
    }
    blot(c, 82.5, 307 + 66, 20, "30,26,22", 0.5);
    wear([[3, 309], [163, 309]], 6, 0.8, 0.8);
    wear([[3, 309], [3, 449]], 5, 0.8, 0.8);
    wear([[163, 309], [163, 449]], 5, 0.8, 0.8);
    wear([[3, 448], [163, 448]], 4, 0.8, 0.8);
    scratches(BK, 14, 1.6);
  });

  // ===== base =====
  const BS = RECT.base;
  clip(c, BS, () => {
    c.fillStyle = "#1c1a18";
    c.fillRect(BS.x, BS.y, BS.w, BS.h);
    for (let i = 0; i < 70; i++) blot(c, BS.x + R() * BS.w, BS.y + R() * BS.h, rnd(8, 34), R() < 0.5 ? "82,66,48" : "40,34,28", rnd(0.18, 0.4));
    grain(BS, 6000);
    for (const k of [2, 4, 6]) {
      const y = 307 + (Z0 - zK[k]) * 0.85;
      c.fillStyle = "rgba(112,96,72,0.3)";
      c.fillRect(BS.x, y - 3, BS.w, 6);
      c.fillStyle = "rgba(0,0,0,0.5)";
      c.fillRect(BS.x, y - 1, BS.w, 2);
    }
    scratches(BS, 20, 1);
  });
  clip(h, BS, () => {
    for (const k of [2, 4, 6]) {
      const y = 307 + (Z0 - zK[k]) * 0.85;
      h.fillStyle = "rgb(60,60,60)";
      h.fillRect(BS.x, y - 4, BS.w, 8);
    }
  });

  // ===== rope =====
  const RP = RECT.rope;
  clip(c, RP, () => {
    c.fillStyle = "#6e5f40";
    c.fillRect(RP.x, RP.y, RP.w, RP.h);
    for (let i = 0; i < 40; i++) blot(c, RP.x + R() * RP.w, RP.y + R() * RP.h, rnd(10, 36), R() < 0.5 ? "150,136,104" : "50,42,32", rnd(0.15, 0.32));
    // twist strands, diagonal
    for (let i = -20; i < 80; i++) {
      const x0 = RP.x + i * 7;
      c.strokeStyle = i % 2 ? "rgba(40,32,22,0.55)" : "rgba(176,160,122,0.35)";
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(x0, RP.y);
      c.lineTo(x0 + 105, RP.y + RP.h);
      c.stroke();
    }
    for (let i = 0; i < 2600; i++) {
      const x = RP.x + R() * RP.w, y = RP.y + R() * RP.h;
      c.fillStyle = R() < 0.5 ? `rgba(200,186,150,${rnd(0.1, 0.3)})` : `rgba(30,24,16,${rnd(0.2, 0.5)})`;
      c.fillRect(x, y, 1, rnd(1, 4));
    }
    // dirt and old grease
    for (let i = 0; i < 40; i++) blot(c, RP.x + R() * RP.w, RP.y + R() * RP.h, rnd(8, 26), R() < 0.4 ? "110,110,104" : "30,25,18", rnd(0.2, 0.45));
  });
  clip(h, RP, () => {
    for (let i = -20; i < 80; i++) {
      const x0 = RP.x + i * 7;
      h.strokeStyle = i % 2 ? "rgb(70,70,70)" : "rgb(190,190,190)";
      h.lineWidth = 3;
      h.beginPath();
      h.moveTo(x0, RP.y);
      h.lineTo(x0 + 105, RP.y + RP.h);
      h.stroke();
    }
  });

  // ---- finish the height canvas: moulded text edge dust, micro grain on rubber ----
  const hd = h.getImageData(0, 0, W, W);
  const hv = new Float32Array(W * W);
  for (let i = 0; i < W * W; i++) hv[i] = hd.data[i * 4];
  // fine rubber grain and a few larger ripples
  const rubber = (r) => {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) hv[y * W + x] += (R() - 0.5) * 12;
  };
  rubber(RECT.slope); rubber(RECT.sideR); rubber(RECT.sideL); rubber(RECT.back); rubber(RECT.base);
  // the torn bite: rougher
  const rough = (x0, y0, x1, y1, a) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hv[y * W + x] += (R() - 0.5) * a;
  };
  rough(100, 190, 166, 300, 70);
  rough(Math.floor(sideRX(-100)), Math.floor(sideRY(125)), Math.floor(sideRX(-10)), Math.floor(sideRY(40)), 70);
  const nd = new ImageData(W, W);
  const S = 5.5;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const g = (xx, yy) => hv[Math.min(W - 1, Math.max(0, yy)) * W + Math.min(W - 1, Math.max(0, xx))];
      const dx = (g(x + 1, y) - g(x - 1, y)) / 255;
      const dy = (g(x, y + 1) - g(x, y - 1)) / 255;
      let nx = -dx * S, ny = dy * S, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l; ny /= l; nz /= l;
      const i = (y * W + x) * 4;
      nd.data[i] = (nx * 0.5 + 0.5) * 255;
      nd.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      nd.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      nd.data[i + 3] = 255;
    }
  }
  const nc = mk();
  nc.getContext("2d").putImageData(nd, 0, 0);

  // dust caught in the raised lettering and rib edges, drawn last on colour
  // (light on the lit edge of the moulded text)
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

export default function make() {
  const { map, normalMap } = paintTextures();
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  const frayMat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });

  // ---------- body ----------
  const rings = [];
  for (let k = 0; k < NK; k++) {
    const wf = 0.9 + 0.1 * U[k];
    const yb = GROOVE.has(k) ? 9 : 0;
    const z = zK[k];
    rings.push([
      [-69 * wf, yb, z],
      [69 * wf, yb, z],
      [67 * wf, ysK[k], z],
      [53 * wf, hK[k], z],
      [-53 * wf, hK[k], z],
      [-67 * wf, ysK[k], z],
    ]);
  }
  // the chewed corner: the top right of the tall end gnawed away, a big scooped bite in steps
  rings[8][3] = [20, 92, zK[8]];
  rings[8][2] = [62, 64, zK[8]];
  rings[7][3] = [32, 70, zK[7]];
  rings[7][2] = [65, 52, zK[7]];
  rings[6][3] = [44, 58, zK[6]];
  rings[6][2] = [67, 46, zK[6]];
  rings[5][3] = [51, 54, zK[5]];

  const wants = [[0, -1, 0], [1, 0, 0], [0.7, 0.7, 0], [0, 1, 0], [-0.7, 0.7, 0], [-1, 0, 0]];
  const body = new Builder();
  const uvOf = (i, p, k) => {
    if (i === 0) return baseUV(p[0], p[2]);
    if (i === 1) return sideRUV(p[2], p[1]);
    if (i === 5) return sideLUV(p[2], p[1]);
    return slopeUV(p[0], sK[k]);
  };
  for (let k = 0; k < NK - 1; k++) {
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      const a = rings[k][i], b = rings[k][j], c2 = rings[k + 1][j], d = rings[k + 1][i];
      const key = i === 0 ? "bot" + k : "g" + i;
      body.quad(a, b, c2, d, wants[i], key, uvOf(i, a, k), uvOf(i, b, k), uvOf(i, c2, k + 1), uvOf(i, d, k + 1));
    }
  }
  for (let i = 1; i < 5; i++) {
    const r0 = rings[0];
    body.tri(r0[0], r0[i], r0[i + 1], [0, 0, 1], "toe", [toeUV(r0[0][0], r0[0][1]), toeUV(r0[i][0], r0[i][1]), toeUV(r0[i + 1][0], r0[i + 1][1])]);
    const r8 = rings[NK - 1];
    body.tri(r8[0], r8[i], r8[i + 1], [0, 0, -1], "back", [backUV(r8[0][0], r8[0][1]), backUV(r8[i][0], r8[i][1]), backUV(r8[i + 1][0], r8[i + 1][1])]);
  }
  const bodyMesh = new THREE.Mesh(body.build(), mat);
  bodyMesh.name = "body";

  // ---------- eyelet ----------
  const lug = new Builder();
  const LY = 95, LZ = -107, RO = 18, RI = 8.5, HX = 10, N = 8;
  const ring = (r, i, x) => {
    const a = (i / N) * Math.PI * 2 + Math.PI / N;
    return [x, LY + r * Math.sin(a), LZ + r * Math.cos(a)];
  };
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const am = ((i + 0.5) / N) * Math.PI * 2 + Math.PI / N;
    const radial = [0, Math.sin(am), Math.cos(am)];
    const inward = radial.map((v) => -v);
    for (const sx of [HX, -HX]) {
      const o0 = ring(RO, i, sx), o1 = ring(RO, j, sx), i0 = ring(RI, i, sx), i1 = ring(RI, j, sx);
      const uvf = sx > 0 ? sideRUV : sideLUV;
      lug.quad(o0, o1, i1, i0, [Math.sign(sx), 0, 0], "lug" + sx, uvf(o0[2], o0[1]), uvf(o1[2], o1[1]), uvf(i1[2], i1[1]), uvf(i0[2], i0[1]));
    }
    {
      const o0 = ring(RO, i, HX), o1 = ring(RO, j, HX), p0 = ring(RO, i, -HX), p1 = ring(RO, j, -HX);
      lug.quad(o0, o1, p1, p0, radial, "lugO", sideRUV(o0[2], o0[1]), sideRUV(o1[2], o1[1]), sideRUV(p1[2], p1[1]), sideRUV(p0[2], p0[1]));
      const q0 = ring(RI, i, HX), q1 = ring(RI, j, HX), s0 = ring(RI, i, -HX), s1 = ring(RI, j, -HX);
      lug.quad(q0, q1, s1, s0, inward, "lugI", sideRUV(q0[2], q0[1]), sideRUV(q1[2], q1[1]), sideRUV(s1[2], s1[1]), sideRUV(s0[2], s0[1]));
    }
  }
  const lugMesh = new THREE.Mesh(lug.build(), mat);
  lugMesh.name = "eyelet";

  // ---------- rope ----------
  // through the eyelet, along the back, round the corner and down the right side to the ground
  const P = [
    [-12, 95, -107],
    [12, 95, -107],
    [36, 93, -109],
    [62, 84, -106],
    [75, 66, -98],
    [76, 38, -90],
    [76, 10, -82],
    [77, 6, -58],
  ];
  const rope = new Builder();
  const RR = 6, NS = 5;
  const frames = [];
  {
    let n = new THREE.Vector3(0, 0, 1);
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)];
      const T = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      n = n.clone().sub(T.clone().multiplyScalar(n.dot(T))).normalize();
      const bn = new THREE.Vector3().crossVectors(T, n);
      const pts = [];
      for (let j = 0; j < NS; j++) {
        const ang = Math.PI / 2 + (j * Math.PI * 2) / NS;
        const v = n.clone().multiplyScalar(Math.cos(ang) * RR).add(bn.clone().multiplyScalar(Math.sin(ang) * RR));
        pts.push([p[0] + v.x, p[1] + v.y, p[2] + v.z]);
      }
      frames.push({ c: p, pts, T: T.clone(), n: n.clone(), bn });
    });
  }
  let total = 0;
  const cum = [0];
  for (let i = 1; i < P.length; i++) {
    total += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
    cum.push(total);
  }
  for (let i = 0; i < P.length - 1; i++) {
    for (let j = 0; j < NS; j++) {
      const j2 = (j + 1) % NS;
      const a = frames[i].pts[j], b = frames[i].pts[j2], c2 = frames[i + 1].pts[j2], d = frames[i + 1].pts[j];
      const mid = [0, 1, 2].map((q) => (a[q] + b[q] + c2[q] + d[q]) / 4 - (frames[i].c[q] + frames[i + 1].c[q]) / 2);
      const v0 = cum[i] / total, v1 = cum[i + 1] / total;
      rope.quad(a, b, c2, d, mid, "rope", ropeUV(j / NS, v0), ropeUV((j + 1) / NS, v0), ropeUV((j + 1) / NS, v1), ropeUV(j / NS, v1));
    }
  }
  // end cap at the frayed end
  {
    const f = frames[P.length - 1];
    const dir = [f.T.x, f.T.y, f.T.z];
    for (let j = 1; j < NS - 1; j++) rope.tri(f.pts[0], f.pts[j], f.pts[j + 1], dir, "cap", [ropeUV(0, 1), ropeUV(0.4, 1), ropeUV(0.7, 1)]);
  }
  // the stopper knot on the left of the eyelet: a fat lump too big for the hole
  {
    const c0 = [-18, 95, -107];
    const kx = 8, ky = 10, kz = 10;
    const pts = [
      [c0[0] + kx, c0[1], c0[2]], [c0[0] - kx, c0[1], c0[2]],
      [c0[0], c0[1] + ky, c0[2]], [c0[0], c0[1] - ky, c0[2]],
      [c0[0], c0[1], c0[2] + kz], [c0[0], c0[1], c0[2] - kz],
    ];
    const faces = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
    for (const f of faces) {
      const a = pts[f[0]], b = pts[f[1]], c2 = pts[f[2]];
      const m = [0, 1, 2].map((q) => (a[q] + b[q] + c2[q]) / 3 - c0[q]);
      rope.tri(a, b, c2, m, "knot", [ropeUV(0.1, 0.4), ropeUV(0.5, 0.4), ropeUV(0.3, 0.5)]);
    }
  }
  const ropeMesh = new THREE.Mesh(rope.build(), mat);
  ropeMesh.name = "rope";

  // frayed end: loose strands fanning out along the ground
  const fray = new Builder();
  {
    const f = frames[P.length - 1];
    const e = P[P.length - 1];
    const at = (t, u, w) => [e[0] + f.T.x * t + f.n.x * u + f.bn.x * w, e[1] + f.T.y * t + f.n.y * u + f.bn.y * w, e[2] + f.T.z * t + f.n.z * u + f.bn.z * w];
    const strands = [
      [[0, -3, 0], [0, 3, 0], [18, -6, -7]],
      [[0, 3, 0], [0, 0, 3], [20, 4, 3]],
      [[0, 0, 3], [0, -3, 0], [15, -2, 9]],
      [[0, 2, -2], [0, -2, 2], [13, 7, -5]],
    ];
    for (const st of strands) {
      fray.tri(at(...st[0]), at(...st[1]), at(...st[2]), null, null, [ropeUV(0.3, 0.9), ropeUV(0.5, 0.9), ropeUV(0.4, 0.99)]);
    }
  }
  const frayMesh = new THREE.Mesh(fray.build(), frayMat);
  frayMesh.name = "fray";

  const g = new THREE.Group();
  g.name = "wheel-chock";
  g.add(bodyMesh, lugMesh, ropeMesh, frayMesh);
  return g;
}
