import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Backpack, found junk. Metres, Y up, origin on the ground under the middle, front +Z.
// One merged mesh, one 1024 px atlas drawn on a canvas.

const TEX = 1024;
const PAD = 3;
// atlas cells [x, y, w, h] in canvas pixels
const R = {
  body: [0, 0, 400, 400],
  pocket: [400, 0, 400, 400],
  spocket: [800, 0, 224, 224],
  flap: [0, 400, 400, 200],
  base: [400, 400, 300, 150],
  web: [700, 400, 324, 100],
  zip: [700, 500, 324, 60],
  pad: [0, 600, 400, 300],
  plastic: [400, 550, 100, 100],
  bottle: [500, 550, 100, 100],
  inside: [600, 550, 100, 100],
  lid: [400, 650, 400, 200],
};

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(n) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = n;
    c.height = n;
    return c;
  }
  return new OffscreenCanvas(n, n);
}

function makeTexture() {
  const rnd = mulberry(7);
  const cv = makeCanvas(TEX);
  const ctx = cv.getContext("2d", { willReadFrequently: true });

  const grain = (rect, amt, weave) => {
    const [x, y, w, h] = rect;
    const img = ctx.getImageData(x, y, w, h);
    const d = img.data;
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        const wv = weave ? ((((i >> 1) + (j >> 1)) & 1) ? weave : -weave) : 0;
        const s = wv + (rnd() - 0.5) * amt;
        d[k] += s;
        d[k + 1] += s;
        d[k + 2] += s;
      }
    }
    ctx.putImageData(img, x, y);
  };

  const blotches = (rect, n, dark, light) => {
    const [x, y, w, h] = rect;
    for (let i = 0; i < n; i++) {
      const cx = x + rnd() * w, cy = y + rnd() * h, r = 18 + rnd() * 80;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const c = rnd() < 0.6 ? dark : light;
      g.addColorStop(0, c);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
  };

  const grime = (rect, k = 1) => {
    const [x, y, w, h] = rect;
    const g = ctx.createLinearGradient(0, y + h * 0.55, 0, y + h);
    g.addColorStop(0, "rgba(50,36,20,0)");
    g.addColorStop(1, `rgba(50,36,20,${0.6 * k})`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    // dirt splats
    for (let i = 0; i < 26 * k; i++) {
      const cx = x + rnd() * w, cy = y + h * (0.3 + rnd() * 0.7), r = 4 + rnd() * 22;
      const gg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      gg.addColorStop(0, "rgba(60,44,26,0.22)");
      gg.addColorStop(1, "rgba(60,44,26,0)");
      ctx.fillStyle = gg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // rain streaks
    for (let i = 0; i < 24; i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h * 0.5, l = 30 + rnd() * 90;
      ctx.fillStyle = rnd() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(220,210,180,0.05)";
      ctx.fillRect(sx, sy, 1 + rnd() * 2, l);
    }
  };

  const edges = (rect, stitch = true) => {
    const [x, y, w, h] = rect;
    ctx.strokeStyle = "rgba(200,190,155,0.16)";
    ctx.lineWidth = 12;
    ctx.strokeRect(x, y, w, h);
    if (stitch) {
      ctx.strokeStyle = "rgba(25,22,14,0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);
      ctx.setLineDash([]);
    }
  };

  const fabric = (rect, base, o = {}) => {
    const [x, y, w, h] = rect;
    ctx.fillStyle = base;
    ctx.fillRect(x, y, w, h);
    grain(rect, o.grain ?? 14, o.weave ?? 3);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    blotches(rect, 34, "rgba(0,0,0,0.10)", "rgba(255,240,200,0.07)");
    grime(rect, o.dirt ?? 1);
    edges(rect, o.stitch ?? true);
    o.extra?.(x, y, w, h);
    ctx.restore();
  };

  // body: faded olive green
  fabric(R.body, "#5a6540");
  // pocket: darker olive, a tear and a patch
  fabric(R.pocket, "#4a5338", {
    extra: (x, y, w, h) => {
      // sewn-on patch
      ctx.fillStyle = "#7c4c2c";
      ctx.fillRect(x + w * 0.1, y + h * 0.42, w * 0.24, h * 0.22);
      ctx.strokeStyle = "rgba(20,15,10,0.7)";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(x + w * 0.1 + 6, y + h * 0.42 + 6, w * 0.24 - 12, h * 0.22 - 12);
      ctx.setLineDash([]);
      // tear: a diagonal slash with the lining showing
      const cx = x + w * 0.68, cy = y + h * 0.3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.45);
      const slash = [[-1, 0], [-0.55, -0.5], [-0.1, -0.2], [0.4, -0.65], [1, 0], [0.5, 0.5], [0.05, 0.22], [-0.5, 0.55]];
      const path = (k) => {
        ctx.beginPath();
        slash.forEach((p, i) => (i ? ctx.lineTo(p[0] * 110 * k, p[1] * 40 * k) : ctx.moveTo(p[0] * 110 * k, p[1] * 40 * k)));
        ctx.closePath();
      };
      path(1);
      ctx.fillStyle = "#4a4132";
      ctx.fill();
      path(0.72);
      ctx.fillStyle = "#0f0d09";
      ctx.fill();
      path(1);
      ctx.strokeStyle = "rgba(205,195,160,0.6)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.lineWidth = 1;
      for (let i = 0; i < 18; i++) {
        const px = (rnd() - 0.5) * 200, side = rnd() < 0.5 ? -1 : 1, l = 6 + rnd() * 12;
        ctx.beginPath();
        ctx.moveTo(px, side * 30);
        ctx.lineTo(px + (rnd() - 0.5) * 10, side * (30 + l));
        ctx.stroke();
      }
      ctx.restore();
    },
  });
  // side pocket: elastic band at top
  fabric(R.spocket, "#4c563a", {
    stitch: false,
    extra: (x, y, w, h) => {
      ctx.fillStyle = "#26271f";
      ctx.fillRect(x, y, w, h * 0.17);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      for (let i = 0; i < w; i += 7) {
        ctx.beginPath();
        ctx.moveTo(x + i, y);
        ctx.lineTo(x + i, y + h * 0.17);
        ctx.stroke();
      }
    },
  });
  // flap: faded brown with an emblem (a mountain badge, no letters)
  fabric(R.flap, "#6b4a34", {
    extra: (x, y, w, h) => {
      const cx = x + w / 2, cy = y + h * 0.46;
      ctx.fillStyle = "#222018";
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#b5a67a";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#b5a67a";
      ctx.beginPath();
      ctx.moveTo(cx - 28, cy + 22);
      ctx.lineTo(cx - 6, cy - 22);
      ctx.lineTo(cx + 6, cy - 2);
      ctx.lineTo(cx + 14, cy - 14);
      ctx.lineTo(cx + 30, cy + 22);
      ctx.closePath();
      ctx.fill();
    },
  });
  fabric(R.lid, "#68472f", { dirt: 0.8 });
  fabric(R.base, "#2a2a26", { dirt: 1.4, grain: 20 });

  // webbing
  {
    const [x, y, w, h] = R.web;
    ctx.fillStyle = "#35372c";
    ctx.fillRect(x, y, w, h);
    const img = ctx.getImageData(x, y, w, h);
    const d = img.data;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        const s = ((((i >> 2) + (j >> 1)) & 1) ? 7 : -7) + (rnd() - 0.5) * 12;
        d[k] += s; d[k + 1] += s; d[k + 2] += s;
      }
    ctx.putImageData(img, x, y);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    blotches(R.web, 18, "rgba(40,28,14,0.25)", "rgba(200,190,150,0.08)");
    ctx.strokeStyle = "rgba(10,10,6,0.6)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 5]);
    for (const f of [0.2, 0.8]) {
      ctx.beginPath();
      ctx.moveTo(x, y + h * f);
      ctx.lineTo(x + w, y + h * f);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }
  // zipper tape + teeth
  {
    const [x, y, w, h] = R.zip;
    ctx.fillStyle = "#1f1f1d";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#9a9a92";
    for (let i = 0; i < w; i += 6) ctx.fillRect(x + i, y + h * 0.3, 3, h * 0.4);
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(x, y + h * 0.3, w, 2);
  }
  // back pad: dark foam with mesh pattern
  {
    const [x, y, w, h] = R.pad;
    ctx.fillStyle = "#2b2d2d";
    ctx.fillRect(x, y, w, h);
    grain(R.pad, 18, 0);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.strokeStyle = "rgba(255,255,255,0.09)";
    ctx.lineWidth = 2;
    for (let i = -h; i < w; i += 14) {
      ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i + h, y + h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + i + h, y); ctx.lineTo(x + i, y + h); ctx.stroke();
    }
    blotches(R.pad, 22, "rgba(0,0,0,0.25)", "rgba(190,180,150,0.09)");
    grime(R.pad, 0.9);
    edges(R.pad, true);
    ctx.restore();
  }
  // plastic (faded orange)
  {
    const [x, y, w, h] = R.plastic;
    ctx.fillStyle = "#b45a20";
    ctx.fillRect(x, y, w, h);
    grain(R.plastic, 12, 0);
    ctx.strokeStyle = "rgba(255,230,200,0.3)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      const sx = x + rnd() * w, sy = y + rnd() * h;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (rnd() - 0.5) * 30, sy + (rnd() - 0.5) * 30); ctx.stroke();
    }
    ctx.fillStyle = "rgba(60,40,20,0.25)";
    ctx.fillRect(x, y + h * 0.7, w, h * 0.3);
  }
  // bottle: dirty blue
  {
    const [x, y, w, h] = R.bottle;
    ctx.fillStyle = "#3b7090";
    ctx.fillRect(x, y, w, h);
    grain(R.bottle, 10, 0);
    ctx.fillStyle = "rgba(230,230,220,0.85)";
    ctx.fillRect(x, y + h * 0.4, w, h * 0.22);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x + w * 0.2, y, w * 0.12, h);
    ctx.fillStyle = "rgba(60,44,26,0.3)";
    ctx.fillRect(x, y + h * 0.75, w, h * 0.25);
  }
  // inside
  {
    const [x, y, w, h] = R.inside;
    ctx.fillStyle = "#0f0e0a";
    ctx.fillRect(x, y, w, h);
    grain(R.inside, 8, 0);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------- geometry helpers ----------

function rectUV(rect, u, v) {
  const [x, y, w, h] = rect;
  const px = x + PAD + u * (w - 2 * PAD);
  const py = y + PAD + (1 - v) * (h - 2 * PAD);
  return [px / TEX, 1 - py / TEX];
}

const FACES = [
  ["px", [1, 0, 0], [0, 0, -1], [0, 1, 0]],
  ["nx", [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  ["py", [0, 1, 0], [1, 0, 0], [0, 0, -1]],
  ["ny", [0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ["pz", [0, 0, 1], [1, 0, 0], [0, 1, 0]],
  ["nz", [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
];
const AX = (v) => (v[0] ? 0 : v[1] ? 1 : 2);

function rbox(o) {
  const { w, h, d, r = 0.01, mode = "coarse", mid = false, skip = [], reg, deform, at = [0, 0, 0], rot = [0, 0, 0] } = o;
  const hs = [w / 2, h / 2, d / 2];
  const rE = mode === "min" ? 0 : Math.min(r, Math.min(...hs) * 0.98);
  const lines = (hh) => {
    if (rE <= 0) return [-hh, hh];
    if (mode === "fine") return [-hh, -hh + rE * 0.5, -hh + rE, hh - rE, hh - rE * 0.5, hh];
    return mid ? [-hh, -hh + rE, 0, hh - rE, hh] : [-hh, -hh + rE, hh - rE, hh];
  };
  const P = [], N = [], U = [], I = [];
  const tmp = new THREE.Vector3();
  const nrm = new THREE.Vector3();
  for (const [key, n, u, v] of FACES) {
    if (skip.includes(key)) continue;
    const ia = AX(n), iu = AX(u), iv = AX(v);
    const rect = reg[key] || reg.all;
    const lu = lines(hs[iu]), lv = lines(hs[iv]);
    const base = P.length / 3;
    for (let j = 0; j < lv.length; j++) {
      for (let i = 0; i < lu.length; i++) {
        const p = [0, 0, 0];
        p[ia] = n[ia] * hs[ia];
        p[iu] = u[iu] * lu[i];
        p[iv] = v[iv] * lv[j];
        const pos = new THREE.Vector3(...p);
        let nn = new THREE.Vector3(...n);
        if (rE > 0) {
          const inner = new THREE.Vector3(
            THREE.MathUtils.clamp(p[0], -hs[0] + rE, hs[0] - rE),
            THREE.MathUtils.clamp(p[1], -hs[1] + rE, hs[1] - rE),
            THREE.MathUtils.clamp(p[2], -hs[2] + rE, hs[2] - rE),
          );
          const dir = tmp.copy(pos).sub(inner);
          const len = dir.length();
          if (len > 1e-9) {
            nrm.copy(dir).divideScalar(len);
            pos.copy(inner).addScaledVector(nrm, rE);
            nn = nrm.clone();
          }
        }
        if (deform) {
          const e = 1e-4;
          const f = (q) => { const c = q.clone(); deform(c); return c; };
          const cols = [0, 1, 2].map((k) => {
            const a = pos.clone(), b = pos.clone();
            a.setComponent(k, a.getComponent(k) + e);
            b.setComponent(k, b.getComponent(k) - e);
            return f(a).sub(f(b)).divideScalar(2 * e);
          });
          const M = new THREE.Matrix3().set(
            cols[0].x, cols[1].x, cols[2].x,
            cols[0].y, cols[1].y, cols[2].y,
            cols[0].z, cols[1].z, cols[2].z,
          );
          M.invert().transpose();
          nn.applyMatrix3(M).normalize();
          deform(pos);
        }
        P.push(pos.x, pos.y, pos.z);
        N.push(nn.x, nn.y, nn.z);
        const uv = rectUV(rect, (lu[i] + hs[iu]) / (2 * hs[iu]), (lv[j] + hs[iv]) / (2 * hs[iv]));
        U.push(uv[0], uv[1]);
      }
    }
    for (let j = 0; j < lv.length - 1; j++)
      for (let i = 0; i < lu.length - 1; i++) {
        const a = base + j * lu.length + i, b = a + 1, c = a + lu.length + 1, dd = a + lu.length;
        I.push(a, b, c, a, c, dd);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(1, 1, 1),
  );
  g.applyMatrix4(m);
  return g;
}

function ribbon({ pts, w, t, n, ref = [1, 0, 0], reg = R.web }) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5);
  const len = curve.getLength();
  const refV = new THREE.Vector3(...ref);
  const P = [], N = [], U = [], I = [];
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const c = curve.getPoint(s);
    const T = curve.getTangent(s).normalize();
    const W = refV.clone().addScaledVector(T, -refV.dot(T)).normalize();
    const Nn = new THREE.Vector3().crossVectors(T, W);
    corners.forEach(([sw, sn], e) => {
      const p = c.clone().addScaledVector(W, (sw * w) / 2).addScaledVector(Nn, (sn * t) / 2);
      const nv = W.clone().multiplyScalar(sw * t).addScaledVector(Nn, sn * w * 0.5).normalize();
      P.push(p.x, p.y, p.z);
      N.push(nv.x, nv.y, nv.z);
      const uv = rectUV(reg, Math.min(1, (s * len) / 0.6), e === 0 || e === 3 ? 0.02 : 0.98);
      U.push(uv[0], uv[1]);
    });
  }
  for (let k = 0; k < n; k++)
    for (let e = 0; e < 4; e++) {
      const a = k * 4 + e, b = k * 4 + ((e + 1) % 4), c = (k + 1) * 4 + ((e + 1) % 4), d = (k + 1) * 4 + e;
      I.push(a, d, c, a, c, b);
    }
  // end caps (own vertices)
  const cap = (ring, flip) => {
    const base = P.length / 3;
    for (let e = 0; e < 4; e++) {
      const k = ring * 4 + e;
      P.push(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
      N.push(0, 0, 0);
      U.push(U[k * 2], U[k * 2 + 1]);
    }
    const T = curve.getTangent(ring === 0 ? 0 : 1).normalize().multiplyScalar(flip ? 1 : -1);
    for (let e = 0; e < 4; e++) {
      N[(base + e) * 3] = T.x; N[(base + e) * 3 + 1] = T.y; N[(base + e) * 3 + 2] = T.z;
    }
    if (flip) I.push(base, base + 2, base + 1, base, base + 3, base + 2);
    else I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  cap(0, false);
  cap(n, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

// ---------- the backpack ----------

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.0 });
  const G = [];
  const cl = THREE.MathUtils.clamp;

  // main body: bulges in the middle, narrows at the top, front sags forward
  G.push(rbox({
    w: 0.32, h: 0.43, d: 0.17, r: 0.045, mid: true, at: [0, 0.265, 0],
    skip: ["ny", "py"],
    reg: { all: R.body },
    deform: (v) => {
      const t = v.y / 0.215, k = 1 - t * t;
      v.x *= 1 + 0.05 * k - 0.05 * Math.max(0, t);
      const f = cl((v.z + 0.085) / 0.17, 0, 1);
      v.z += 0.022 * k * f * f + 0.003 * Math.sin(v.y * 55 + v.x * 17) * f;
    },
  }));

  // dark base
  G.push(rbox({
    w: 0.31, h: 0.07, d: 0.175, r: 0.03, at: [0, 0.035, 0],
    skip: ["ny", "py"], reg: { all: R.base },
  }));

  // lid
  G.push(rbox({
    w: 0.33, h: 0.06, d: 0.2, r: 0.025, at: [0, 0.485, -0.005],
    skip: ["ny"], reg: { all: R.lid },
    deform: (v) => {
      v.y -= 0.012 * cl(v.z / 0.1, 0, 1);
      v.y += 0.008 * (1 - (v.x / 0.165) ** 2) * cl(v.y / 0.03 + 0.5, 0, 1);
    },
  }));

  // flap hanging over the front, left lower corner curling up
  G.push(rbox({
    w: 0.3, h: 0.17, d: 0.03, r: 0.012, at: [0, 0.395, 0.112], rot: [-0.06, 0, 0],
    skip: ["nz"], reg: { all: R.lid, pz: R.flap },
    deform: (v) => {
      const c = cl((-v.x - 0.06) / 0.09, 0, 1) * cl(-v.y / 0.085, 0, 1);
      v.z += 0.028 * c * c + 0.008 * (1 - (v.x / 0.15) ** 2);
      v.y += 0.012 * c * c;
    },
  }));

  // front pocket, sagging at the bottom
  G.push(rbox({
    w: 0.27, h: 0.2, d: 0.06, r: 0.03, at: [0, 0.15, 0.12],
    skip: ["nz", "ny"], reg: { all: R.pocket },
    deform: (v) => {
      const bot = 0.5 - 0.5 * (v.y / 0.1);
      const fz = cl((v.z + 0.03) / 0.06, 0, 1);
      v.z += 0.018 * bot * fz;
      v.x *= 1 + 0.05 * bot;
    },
  }));
  // pocket zip and pull
  G.push(rbox({ w: 0.25, h: 0.012, d: 0.012, mode: "min", at: [0, 0.236, 0.147], rot: [0.4, 0, 0], reg: { all: R.zip } }));
  G.push(rbox({ w: 0.012, h: 0.04, d: 0.008, mode: "min", at: [0.09, 0.215, 0.158], rot: [0.1, 0, 0.05], reg: { all: R.plastic } }));

  // side pockets
  const sidePocket = (sx, damaged) => {
    const h = damaged ? 0.16 : 0.18;
    G.push(rbox({
      w: 0.075, h, d: 0.09, r: 0.03, at: [sx * (damaged ? 0.168 : 0.172), 0.115 + (damaged ? 0 : 0.01), 0.02],
      rot: [0, 0, damaged ? -sx * 0.16 : 0],
      skip: ["ny", sx > 0 ? "nx" : "px"],
      reg: { all: R.spocket, py: R.inside },
      deform: (v) => {
        const bot = 0.5 - 0.5 * (v.y / (h / 2));
        v.z *= 1 + 0.12 * bot;
        v.x *= 1 + 0.12 * bot;
        if (damaged && v.y > 0.03) v.y -= 0.035 * cl((v.z + 0.045) / 0.09, 0, 1);
      },
    }));
  };
  sidePocket(-1, false);
  sidePocket(1, true);
  // water bottle in the left pocket
  G.push(rbox({ w: 0.05, h: 0.14, d: 0.05, r: 0.022, at: [-0.176, 0.235, 0.022], rot: [0.05, 0, -0.04], skip: ["ny"], reg: { all: R.bottle } }));
  G.push(rbox({ w: 0.026, h: 0.02, d: 0.026, mode: "min", at: [-0.181, 0.314, 0.023], rot: [0.05, 0, -0.04], reg: { all: R.plastic } }));

  // back pads, two ridges
  for (const sx of [-1, 1]) {
    G.push(rbox({
      w: 0.105, h: 0.33, d: 0.03, r: 0.014, at: [sx * 0.062, 0.275, -0.1],
      skip: ["pz"], reg: { all: R.pad },
    }));
  }

  // shoulder straps
  G.push(ribbon({
    pts: [[0.07, 0.47, -0.09], [0.072, 0.44, -0.122], [0.082, 0.36, -0.13], [0.095, 0.24, -0.13], [0.105, 0.14, -0.127], [0.108, 0.085, -0.11], [0.105, 0.05, -0.09]],
    w: 0.05, t: 0.014, n: 10,
  }));
  // left strap: torn from the base, trailing to the ground
  G.push(ribbon({
    pts: [[-0.07, 0.47, -0.09], [-0.072, 0.44, -0.122], [-0.082, 0.36, -0.13], [-0.095, 0.25, -0.13], [-0.11, 0.17, -0.14], [-0.15, 0.1, -0.17], [-0.19, 0.04, -0.21], [-0.23, 0.01, -0.27]],
    w: 0.05, t: 0.014, n: 9,
  }));
  // strap sliders
  G.push(rbox({ w: 0.056, h: 0.02, d: 0.02, mode: "min", at: [0.095, 0.27, -0.136], reg: { all: R.plastic } }));
  G.push(rbox({ w: 0.056, h: 0.02, d: 0.02, mode: "min", at: [-0.095, 0.27, -0.136], reg: { all: R.plastic } }));

  // top handle
  G.push(ribbon({
    pts: [[-0.045, 0.5, -0.02], [-0.045, 0.54, -0.016], [-0.02, 0.56, -0.012], [0.02, 0.56, -0.012], [0.045, 0.54, -0.016], [0.045, 0.5, -0.02]],
    w: 0.028, t: 0.011, n: 8, ref: [0, 0, 1],
  }));

  // front straps, buckled right, loose left
  const fz = (y) => (y > 0.48 ? 0.02 : 0.14);
  G.push(ribbon({
    pts: [[0.085, 0.514, 0.03], [0.085, 0.513, 0.09], [0.085, 0.49, 0.135], [0.085, 0.40, 0.142], [0.085, 0.31, 0.146], [0.085, 0.265, 0.153], [0.085, 0.24, 0.158]],
    w: 0.034, t: 0.008, n: 9,
  }));
  G.push(ribbon({
    pts: [[-0.085, 0.514, 0.03], [-0.085, 0.513, 0.09], [-0.085, 0.49, 0.135], [-0.085, 0.40, 0.142], [-0.085, 0.32, 0.146]],
    w: 0.034, t: 0.008, n: 5,
  }));
  G.push(ribbon({
    pts: [[-0.085, 0.255, 0.156], [-0.085, 0.21, 0.166], [-0.09, 0.17, 0.172]],
    w: 0.034, t: 0.008, n: 3,
  }));
  // buckles
  G.push(rbox({ w: 0.042, h: 0.03, d: 0.012, mode: "min", at: [0.085, 0.31, 0.15], reg: { all: R.plastic } }));
  G.push(rbox({ w: 0.042, h: 0.03, d: 0.012, mode: "min", at: [-0.085, 0.322, 0.151], reg: { all: R.plastic } }));
  G.push(rbox({ w: 0.042, h: 0.03, d: 0.012, mode: "min", at: [0.085, 0.24, 0.163], reg: { all: R.plastic } }));
  G.push(rbox({ w: 0.042, h: 0.03, d: 0.012, mode: "min", at: [-0.09, 0.168, 0.178], rot: [0, 0, 0.25], reg: { all: R.plastic } }));

  const geo = mergeGeometries(G, false);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "backpack";
  const group = new THREE.Group();
  group.name = "backpack";
  group.add(mesh);
  return group;
}
