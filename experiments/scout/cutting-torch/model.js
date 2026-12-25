// Cutting torch, abandoned-garage set. Metres, Y up, front +Z, ground y = 0.
// Built in a torch frame (+X to the head, +Y lever side), then settled on its
// rear block edge and its tip, turned 15 degrees, and the hoses laid from it.
import * as THREE from "three";

const SIZE = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// pixel areas in the one texture: x, y, w, h
const R = {
  body: [4, 4, 340, 150], block: [352, 4, 80, 150], head: [440, 4, 68, 150],
  lever: [4, 162, 300, 60], tubes: [4, 230, 300, 48], tip: [312, 162, 128, 80],
  knobFace: [448, 162, 60, 60], knobRim: [312, 250, 192, 26],
  stem: [4, 286, 120, 40], nut: [132, 286, 120, 40],
  boreRed: [260, 286, 40, 40], boreGreen: [308, 286, 40, 40],
  tongue: [356, 286, 60, 40], thread: [424, 286, 24, 40], plain: [456, 286, 50, 40],
  hoseRed: [4, 334, 500, 50], hoseGreen: [4, 392, 500, 50],
};

// ---------- texture ----------
const hash = (x, y) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const vnoise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = xf * xf * (3 - 2 * xf), b = yf * yf * (3 - 2 * yf);
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(hash(xi, yi), hash(xi + 1, yi), a), l(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b);
};
const fbm = (x, y) => 0.55 * vnoise(x / 22, y / 22) + 0.3 * vnoise(x / 8, y / 8) + 0.15 * vnoise(x / 3, y / 3);
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const BRASS = rgb(0x5c5140), BRASS_DARK = rgb(0x554a3b), COPPER = rgb(0x5a4336);
const SOOT = rgb(0x2d2b28), BROWN = rgb(0x523a2a), RED = rgb(0x5a3530), GREEN = rgb(0x424c42);
const BORE = rgb(0x2c2724), FIBRE = rgb(0x665a4c), GRIME = rgb(0x4a443b);

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const ctx = cv.getContext("2d");
  ctx.fillStyle = "#5c5140";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const img = ctx.getImageData(0, 0, SIZE, SIZE);

  // plain old material: fine grain and a slow unevenness over every area
  const paint = (rect, base, fx) => {
    const [x0, y0, w, h] = rect;
    for (let py = y0 - 3; py < y0 + h + 3; py++) {
      for (let px = x0 - 3; px < x0 + w + 3; px++) {
        if (px < 0 || py < 0 || px >= SIZE || py >= SIZE) continue;
        const u = Math.min(1, Math.max(0, (px + 0.5 - x0) / w));
        const v = Math.min(1, Math.max(0, (py + 0.5 - y0) / h));
        let c = base.slice();
        const slow = 1 + (vnoise(px / 34 + 7, py / 34) - 0.5) * 0.16 + (vnoise(px / 13, py / 13 + 9) - 0.5) * 0.07;
        c = c.map((q) => q * slow);
        if (fx) c = fx(c, u, v, px, py);
        const g = 1 + (hash(px, py) - 0.5) * 0.07 + (vnoise(px / 2.2, py / 2.2) - 0.5) * 0.06;
        const i = (py * SIZE + px) * 4;
        for (let k = 0; k < 3; k++) img.data[i + k] = Math.max(0, Math.min(255, c[k] * g));
        img.data[i + 3] = 255;
      }
    }
  };
  // a machined groove: soft dark line with a soft light edge after it
  const groove = (c, d) => {
    const dark = Math.exp(-((d / 1.3) ** 2)), light = Math.exp(-(((d - 2.2) / 1.2) ** 2));
    return c.map((q) => q * (1 - 0.3 * dark + 0.17 * light));
  };

  // grip and front body: flutes on the grip, a few turned grooves
  const [, , bw, bh] = R.body;
  const L = BODY_LEN; // metres of profile across the body area
  const atS = (x) => (BODY_U(x)) * bw;
  paint(R.body, BRASS, (c, u, v, px, py) => {
    const s = u * bw;
    const x0 = atS(-0.150), x1 = atS(-0.046);
    if (s > x0 && s < x1) {
      const f = ((v * 14 + 0.5) % 1) * (bh / 14);
      const fade = smooth(x0, x0 + 5, s) * (1 - smooth(x1 - 5, x1, s));
      const crest = Math.exp(-(((f < bh / 28 ? f : f - bh / 14) / 2.4) ** 2));
      c = mix(c, groove(c, f - bh / 28).map((q) => q * (1 + 0.14 * crest)), fade);
    }
    for (const gx of [-0.160, -0.155, -0.037, -0.031, 0.012]) c = groove(c, s - atS(gx));
    return c;
  });

  // rear valve block: a parting seam down the middle of each side
  paint(R.block, BRASS, (c, u, v) => {
    c = groove(c, u * R.block[2] - 5);
    c = groove(c, u * R.block[2] - R.block[2] + 7);
    return c;
  });

  // head: soot film, thick low and forward, thinner on the rear top
  paint(R.head, BRASS, (c, u, v, px, py) => {
    c = groove(c, u * R.head[2] - 9);
    const a = smooth(0.0, 0.85, u + (vnoise(px / 26, py / 26) - 0.5) * 0.12);
    return mix(c, SOOT, 0.46 + 0.3 * a);
  });

  // tubes: the soot fades back from the head
  paint(R.tubes, BRASS, (c, u, v, px, py) => {
    const x = TUBE_X0 + u * (TUBE_X1 - TUBE_X0);
    const a = smooth(0.085, 0.232, x + (vnoise(px / 26, py / 26) - 0.5) * 0.012);
    return mix(c, SOOT, 0.74 * a);
  });

  // tip: brass nut, dull copper cone, soot on the nut and at the nose
  paint(R.tip, BRASS_DARK, (c, u, v, px, py) => {
    const cone = smooth(TIP_U - 0.015, TIP_U + 0.015, u);
    const slow = 1 + (vnoise(px / 17, py / 17) - 0.5) * 0.16;
    c = mix(c, COPPER.map((q) => q * slow), cone);
    c = groove(c, u * R.tip[2] - TIP_U * R.tip[2] + 1);
    const n = (vnoise(px / 18 + 90, py / 18) - 0.5) * 0.2;
    const a = Math.max(0.75 * (1 - smooth(0.12, 0.52, u + n * 0.5)), 0.82 * smooth(0.62, 0.98, u + n * 0.35));
    return mix(c, SOOT, a);
  });

  // lever: brown film from the hand end, about half of it
  paint(R.lever, BRASS_DARK, (c, u, v, px, py) => {
    const n = fbm(px * 0.9 + 40, py * 1.6);
    const a = smooth(0.28, 0.78, u + (n - 0.5) * 0.65);
    return mix(c, BROWN, 0.82 * a);
  });

  // knob: dished face with a centre nut, knurled rim
  paint(R.knobFace, BRASS_DARK, (c, u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * R.knobFace[2];
    c = groove(c, r - 20);
    if (r < 9) c = c.map((q) => q * (1.08 - 0.22 * smooth(2, 8, r)));
    c = groove(c, r - 9);
    if (r < 2.6) c = mix(c, SOOT, 0.55);
    return c;
  });
  paint(R.knobRim, BRASS_DARK, (c, u, v) => {
    const f = (u * 30) % 1;
    c = c.map((q) => q * (1 + 0.24 * Math.sin(f * Math.PI * 2)));
    return groove(groove(c, v * R.knobRim[3] - 3), v * R.knobRim[3] - R.knobRim[3] + 4);
  });
  paint(R.stem, BRASS, (c, u) => (u > 0.82 ? mix(c, SOOT, 0.45) : groove(c, u * R.stem[2] - 38)));
  paint(R.nut, BRASS_DARK, (c, u) => groove(groove(c, u * R.nut[2] - 14), u * R.nut[2] - R.nut[2] * 0.72));
  paint(R.plain, BRASS);

  // hoses
  const dirty = (c, u, v, px, py) => mix(c, GRIME, 0.14 + 0.34 * smooth(0.35, 0.8, vnoise(px / 46, py / 19 + 3)));
  paint(R.hoseRed, RED, dirty);
  paint(R.hoseGreen, GREEN, dirty);
  const bore = (col) => (c, u, v) => {
    const r = Math.hypot(u - 0.5, v - 0.5) * 2;
    const wall = c.map((q) => q * 1.08);
    return mix(BORE, wall, smooth(0.4, 0.52, r));
  };
  paint(R.boreRed, RED, bore(RED));
  paint(R.boreGreen, GREEN, bore(GREEN));
  // torn wall: rubber at the root, the cloth braid showing toward the tips
  paint(R.tongue, RED, (c, u, v, px, py) => {
    const a = smooth(0.45, 0.8, u + (vnoise(px / 9, py / 1.7) - 0.5) * 0.7);
    return mix(c, FIBRE, a * 0.8);
  });
  paint(R.thread, FIBRE);

  ctx.putImageData(img, 0, 0);

  // stamped marks on the top of the rear block, soft light under dark
  const [kx, ky, kw, kh] = R.block;
  ctx.font = "bold 12px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const stamp = (text, x, y) => {
    ctx.fillStyle = "rgba(146,132,105,0.55)";
    ctx.fillText(text, x + 1, y + 1);
    ctx.fillStyle = "rgba(30,26,20,0.82)";
    ctx.fillText(text, x, y);
  };
  const top = BLOCK_TOP_V; // [v of far edge, v of near edge] of the top flat
  stamp("OXY", kx + kw / 2, ky + kh * (top[0] + (top[1] - top[0]) * 0.27));
  stamp("GAS", kx + kw / 2, ky + kh * (top[0] + (top[1] - top[0]) * 0.75));

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
class Part {
  constructor() { this.p = []; this.n = []; this.t = []; }
  // vertices are {p, n, t:[px,py]}; winding is taken from the normals
  tri(a, b, c) {
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (face.lengthSq() < 1e-16) return;
    if (face.dot(a.n.clone().add(b.n).add(c.n)) < 0) [b, c] = [c, b];
    for (const q of [a, b, c]) {
      this.p.push(q.p.x, q.p.y, q.p.z);
      this.n.push(q.n.x, q.n.y, q.n.z);
      this.t.push(q.t[0] / SIZE, 1 - q.t[1] / SIZE);
    }
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // flat end with no centre point; uv laid flat inside the area
  cap(points, normal, rect) {
    const c = points.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(points.length);
    const rad = Math.max(...points.map((p) => p.distanceTo(c)));
    const e1 = points[0].clone().sub(c).normalize();
    const e2 = normal.clone().cross(e1).normalize();
    const vs = points.map((p) => {
      const d = p.clone().sub(c);
      return { p, n: normal, t: [rect[0] + rect[2] * (0.5 + 0.48 * d.dot(e1) / rad), rect[1] + rect[3] * (0.5 + 0.48 * d.dot(e2) / rad)] };
    });
    for (let i = 1; i < vs.length - 1; i++) this.tri(vs[0], vs[i], vs[i + 1]);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    return g;
  }
}

// turned shape along `axis`; profile rows are [s, r, hardEdge]
function lathe(part, origin, axis, profile, sides, rect, caps = {}) {
  const a = axis.clone().normalize();
  let D = V(0, -1, 0).addScaledVector(a, a.y);
  if (D.lengthSq() < 1e-6) D = V(1, 0, 0);
  D.normalize();
  const Q = a.clone().cross(D).normalize();
  if (Q.z > 0) Q.negate();
  const len = [0];
  for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const total = len[len.length - 1];
  const sn = (i) => {
    const ds = profile[i + 1][0] - profile[i][0], dr = profile[i + 1][1] - profile[i][1];
    const l = Math.hypot(ds, dr);
    return [-dr / l, ds / l];
  };
  const radial = (k) => {
    const f = (k / sides) * Math.PI * 2;
    return D.clone().multiplyScalar(Math.cos(f)).addScaledVector(Q, Math.sin(f));
  };
  const point = (i, k) => origin.clone().addScaledVector(a, profile[i][0]).addScaledVector(radial(k), profile[i][1]);
  for (let i = 0; i < profile.length - 1; i++) {
    const vert = (ring, k) => {
      let [na, nr] = sn(i);
      const other = ring === i ? i - 1 : i + 1;
      if (!profile[ring][2] && other >= 0 && other < profile.length - 1) {
        const [ma, mr] = sn(other);
        na += ma; nr += mr;
      }
      const n = radial(k).multiplyScalar(nr).addScaledVector(a, na).normalize();
      return { p: point(ring, k), n, t: [rect[0] + rect[2] * len[ring] / total, rect[1] + rect[3] * k / sides] };
    };
    for (let k = 0; k < sides; k++) part.quad(vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1));
  }
  const ring = (i) => Array.from({ length: sides }, (_, k) => point(i, k));
  if (caps.start) part.cap(ring(0), a.clone().negate(), caps.start);
  if (caps.end) part.cap(ring(profile.length - 1), a.clone(), caps.end);
}

// forged block: a chamfered section (d = toward the bottom, q = toward -q axis) pushed along `axis`
function prism(part, origin, axis, D, Q, section, s0, s1, rect, endRect) {
  const n = section.length;
  const edgeN = section.map((p, i) => {
    const q = section[(i + 1) % n];
    const dd = q[0] - p[0], dq = q[1] - p[1];
    const l = Math.hypot(dd, dq);
    let nd = dq / l, nq = -dd / l;
    if (nd * (p[0] + q[0]) + nq * (p[1] + q[1]) < 0) { nd = -nd; nq = -nq; }
    return [nd, nq];
  });
  const vn = section.map((_, i) => {
    const a = edgeN[(i + n - 1) % n], b = edgeN[i];
    return D.clone().multiplyScalar(a[0] + b[0]).addScaledVector(Q, a[1] + b[1]).normalize();
  });
  const at = (i, s) => origin.clone().addScaledVector(axis, s).addScaledVector(D, section[i % n][0]).addScaledVector(Q, section[i % n][1]);
  const per = [0];
  for (let i = 1; i <= n; i++) per.push(per[i - 1] + Math.hypot(section[i % n][0] - section[i - 1][0], section[i % n][1] - section[i - 1][1]));
  for (let i = 0; i < n; i++) {
    const vert = (k, s, u) => ({ p: at(k, s), n: vn[k % n], t: [rect[0] + rect[2] * u, rect[1] + rect[3] * per[k] / per[n]] });
    part.quad(vert(i, s0, 0), vert(i, s1, 1), vert(i + 1, s1, 1), vert(i + 1, s0, 0));
  }
  part.cap(section.map((_, i) => at(i, s0)), axis.clone().negate(), endRect);
  part.cap(section.map((_, i) => at(i, s1)), axis.clone(), endRect);
}

// section listed from the bottom, going to -z first, so print reads true on top and front
const chamfered = (hh, hw, c) => [
  [hh, hw - c], [hh - c, hw], [-hh + c, hw], [-hh, hw - c],
  [-hh, -hw + c], [-hh + c, -hw], [hh - c, -hw], [hh, -hw + c],
];
const BLOCK = chamfered(0.018, 0.024, 0.007);
const BLOCK_TOP_V = (() => {
  const per = [0];
  for (let i = 1; i <= 8; i++) per.push(per[i - 1] + Math.hypot(BLOCK[i % 8][0] - BLOCK[i - 1][0], BLOCK[i % 8][1] - BLOCK[i - 1][1]));
  return [per[3] / per[8], per[4] / per[8]];
})();

const BODY = [
  [-0.173, 0.0150, 1], [-0.100, 0.0172, 0], [-0.024, 0.0148, 1],
  [-0.022, 0.0190, 1], [0.034, 0.0188, 1],
];
const BODY_CUM = BODY.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - BODY[i - 1][0], p[1] - BODY[i - 1][1]) : 0), a), []);
const BODY_LEN = BODY_CUM[BODY_CUM.length - 1];
function BODY_U(x) {
  for (let i = 1; i < BODY.length; i++) {
    if (x <= BODY[i][0]) return (BODY_CUM[i - 1] + (BODY_CUM[i] - BODY_CUM[i - 1]) * (x - BODY[i - 1][0]) / (BODY[i][0] - BODY[i - 1][0])) / BODY_LEN;
  }
  return 1;
}
const TUBE_X0 = 0.033, TUBE_X1 = 0.232;
const TIP = [[0.012, 0.0122, 1], [0.028, 0.0118, 1], [0.0615, 0.0050, 1]];
const TIP_U = Math.hypot(0.016, 0.0004) / (Math.hypot(0.016, 0.0004) + Math.hypot(0.0335, 0.0068));

export default function make() {
  const tex = makeTexture();
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, metalness: 0.36 });
  const rubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, metalness: 0.0, side: THREE.DoubleSide });

  const X = V(1, 0, 0), DOWN = V(0, -1, 0), BACK = V(0, 0, -1);
  const body = new Part(), lever = new Part(), knob = new Part(), tip = new Part();

  // rear valve block, grip, front body
  prism(body, V(0, 0, 0), X, DOWN, BACK, BLOCK, -0.215, -0.172, R.block, R.plain);
  lathe(body, V(0, 0, 0), X, BODY, 10, R.body, { end: R.plain });

  // two hose unions
  for (const z of [0.0118, -0.0118]) {
    lathe(body, V(0, 0, z), V(-1, 0, 0), [[0.214, 0.0112, 1], [0.231, 0.0080, 1]], 6, R.nut);
  }

  // three tubes: two below side by side, the cutting-oxygen tube above
  const tubeRect = (i) => [R.tubes[0], R.tubes[1] + i * 16 + 1, R.tubes[2], 14];
  [[-0.0078, 0.0086, 0.0047], [-0.0078, -0.0086, 0.0047], [0.0122, 0, 0.0052]].forEach(([y, z, r], i) => {
    const x1 = TUBE_X1 - y * 0.268;
    lathe(body, V(0, y, z), X, [[TUBE_X0, r, 1], [x1, r, 1]], 5, tubeRect(i));
  });

  // head block, turned down 75 degrees
  const a75 = THREE.MathUtils.degToRad(75);
  const d = V(Math.cos(a75), -Math.sin(a75), 0), e = V(Math.sin(a75), Math.cos(a75), 0);
  const H = V(TUBE_X1, 0, 0);
  // section: first = depth (toward front), second = width
  prism(body, H, d, e, BACK, chamfered(0.0130, 0.0160, 0.006), -0.030, 0.014, R.head, [R.head[0] + 18, R.head[1] + 100, 40, 40]);
  lathe(tip, H, d, TIP, 10, R.tip, { end: [R.tip[0] + 96, R.tip[1] + 24, 30, 30] });

  // lever: a real flat bar, pivoted on the front body
  {
    const st = [[0.027, 0.0245], [0.001, 0.0350], [-0.138, 0.0355], [-0.158, 0.0300]];
    const th = 0.0046, hw = 0.0068;
    const dirs = st.slice(1).map((p, i) => new THREE.Vector2(p[0] - st[i][0], p[1] - st[i][1]).normalize());
    const lens = [0];
    for (let i = 1; i < st.length; i++) lens.push(lens[i - 1] + Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]));
    const ups = st.map((_, i) => {
      const a = dirs[Math.max(0, i - 1)], b = dirs[Math.min(dirs.length - 1, i)];
      const t = a.clone().add(b).normalize();
      const up = V(t.y, -t.x, 0); // the run is toward -x, so this points up
      return up.multiplyScalar(1 / Math.max(0.8, t.dot(a)));
    });
    const corner = (i, top, side) => V(st[i][0], st[i][1], side * hw).addScaledVector(ups[i], (top ? 0.5 : -0.5) * th);
    const uvAt = (i, band, f) => [R.lever[0] + R.lever[2] * lens[i] / lens[lens.length - 1], R.lever[1] + band * 15 + 2 + f * 11];
    for (let i = 0; i < st.length - 1; i++) {
      const faces = [
        [[1, -1], [1, 1], (j) => ups[j].clone().normalize()],
        [[1, 1], [0, 1], () => V(0, 0, 1)],
        [[0, 1], [0, -1], (j) => ups[j].clone().normalize().negate()],
        [[0, -1], [1, -1], () => V(0, 0, -1)],
      ];
      faces.forEach(([c0, c1, nf], band) => {
        const vert = (j, c, f) => ({ p: corner(j, c[0], c[1]), n: nf(j), t: uvAt(j, band, f) });
        lever.quad(vert(i, c0, 0), vert(i + 1, c0, 0), vert(i + 1, c1, 1), vert(i, c1, 1));
      });
    }
    const end = (i, sign) => lever.cap([corner(i, 1, -1), corner(i, 1, 1), corner(i, 0, 1), corner(i, 0, -1)],
      V(dirs[Math.min(i, dirs.length - 1)].x, dirs[Math.min(i, dirs.length - 1)].y, 0).multiplyScalar(sign), R.plain);
    end(0, -1);
    end(st.length - 1, 1);

    // pivot lug between body and lever
    const lug = (x, y, z) => V(x, y, z);
    const lo = [lug(0.0115, 0.0180, 0.0048), lug(0.0285, 0.0180, 0.0048), lug(0.0285, 0.0180, -0.0048), lug(0.0115, 0.0180, -0.0048)];
    const hi = [lug(0.0150, 0.0283, 0.0048), lug(0.0265, 0.0238, 0.0048), lug(0.0265, 0.0238, -0.0048), lug(0.0150, 0.0283, -0.0048)];
    const ns = [V(0, 0, 1), V(1, 0.2, 0).normalize(), V(0, 0, -1), V(-1, 0.3, 0).normalize()];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, n = ns[i];
      const w = (p, u, v) => ({ p, n, t: [R.plain[0] + 8 + u * 30, R.plain[1] + 8 + v * 22] });
      body.quad(w(lo[i], 0, 1), w(lo[j], 1, 1), w(hi[j], 1, 0), w(hi[i], 0, 0));
    }
  }

  // valve knobs: the far one is still there, the near one is gone to its stem
  const tilt = THREE.MathUtils.degToRad(46);
  const O = V(-0.194, 0, 0);
  const far = V(0, Math.sin(tilt), -Math.cos(tilt)), near = V(0, Math.sin(tilt), Math.cos(tilt));
  lathe(body, O, far, [[0.019, 0.0050, 1], [0.035, 0.0050, 1]], 5, R.stem);
  lathe(knob, O, far, [[0.0345, 0.0165, 1], [0.0475, 0.0165, 1]], 10, R.knobRim, { start: R.knobFace, end: R.knobFace });
  lathe(body, O, near, [[0.019, 0.0082, 1], [0.030, 0.0047, 1], [0.050, 0.0047, 1]], 5, R.stem,
    { end: [R.stem[0] + 98, R.stem[1] + 8, 20, 24] });

  // ---------- settle on the rear block's edge and the tip ----------
  const parts = [["body", body], ["lever", lever], ["valve knob", knob], ["tip", tip]];
  const low = (th, pick) => {
    let m = Infinity;
    for (const [, part] of parts) {
      for (let i = 0; i < part.p.length; i += 3) {
        const x = part.p[i];
        if (pick(x)) m = Math.min(m, x * Math.sin(th) + part.p[i + 1] * Math.cos(th));
      }
    }
    return m;
  };
  let lo = -0.4, hi = 0.4;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (low(mid, (x) => x > 0.1) < low(mid, (x) => x < -0.15)) lo = mid; else hi = mid;
  }
  const pitch = lo;
  const yaw = THREE.MathUtils.degToRad(-15);
  const M = new THREE.Matrix4().makeRotationY(yaw)
    .multiply(new THREE.Matrix4().makeTranslation(0, -low(pitch, () => true), 0))
    .multiply(new THREE.Matrix4().makeRotationZ(pitch));

  const group = new THREE.Group();
  group.name = "cutting torch";
  for (const [name, part] of parts) {
    const mesh = new THREE.Mesh(part.geometry().applyMatrix4(M), metal);
    mesh.name = name;
    group.add(mesh);
  }

  // ---------- hoses: out of the back, down to the ground, one soft curve ----------
  const HR = 0.0076, SIDES = 5;
  const mid0 = V(-0.2272, 0, 0).applyMatrix4(M);
  const head = V(-1, 0, 0).transformDirection(M).setY(0).normalize();
  const bend = V(0.259, 0, -0.966);
  const C = mid0.clone().addScaledVector(bend, 0.120);

  const hose = (z, length, fractions, rect, frayed, name) => {
    const part = new Part();
    const P0 = V(-0.2272, 0, z).applyMatrix4(M);
    const w = V(P0.x - C.x, 0, P0.z - C.z);
    const rad = w.length();
    const sense = -w.z * head.x + w.x * head.z > 0 ? 1 : -1;
    const at = (s) => {
      const an = (sense * s) / rad;
      const q = V(C.x + w.x * Math.cos(an) - w.z * Math.sin(an), 0, C.z + w.x * Math.sin(an) + w.z * Math.cos(an));
      const L0 = 0.055, k = Math.min(1, s / L0);
      const h00 = 2 * k ** 3 - 3 * k ** 2 + 1, h10 = k ** 3 - 2 * k ** 2 + k, h01 = -2 * k ** 3 + 3 * k ** 2;
      q.y = h00 * P0.y + h10 * L0 * Math.sin(-pitch) + h01 * HR;
      return q;
    };
    const rings = fractions.map((f) => {
      const s = f * length, p = at(s);
      const T = at(s + 0.0005).sub(at(Math.max(0, s - 0.0005))).normalize();
      const D = V(0, -1, 0).addScaledVector(T, T.y).normalize();
      const Q = T.clone().cross(D).normalize();
      const radial = Array.from({ length: SIDES }, (_, k) => {
        const a = (k / SIDES) * Math.PI * 2;
        return D.clone().multiplyScalar(Math.cos(a)).addScaledVector(Q, Math.sin(a));
      });
      return { p, T, radial, pts: radial.map((r) => p.clone().addScaledVector(r, HR)), u: f };
    });
    const last = rings[rings.length - 1];
    // the cut was not square
    if (!frayed) last.pts.forEach((p, k) => p.addScaledVector(last.T, last.radial[k].dot(V(0, 1, 0)) * 0.0045));
    for (let i = 0; i < rings.length - 1; i++) {
      const vert = (j, k) => ({ p: rings[j].pts[k % SIDES], n: rings[j].radial[k % SIDES], t: [rect[0] + rect[2] * rings[j].u, rect[1] + rect[3] * k / SIDES] });
      for (let k = 0; k < SIDES; k++) part.quad(vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1));
    }
    part.cap(last.pts, last.T.clone(), frayed ? R.boreRed : R.boreGreen);

    if (frayed) {
      // split wall peeled back into five uneven tongues, braid threads poking out
      const lens = [0.011, 0.015, 0.008, 0.016, 0.012];
      const flare = [0.003, 0.007, 0.008, 0.006, 0.005];
      for (let k = 0; k < SIDES; k++) {
        const a = last.pts[k], b = last.pts[(k + 1) % SIDES];
        const out = last.radial[k].clone().add(last.radial[(k + 1) % SIDES]).normalize();
        const tipAt = a.clone().add(b).multiplyScalar(0.5).addScaledVector(last.T, lens[k]).addScaledVector(out, flare[k]);
        const side = b.clone().sub(a).multiplyScalar(0.22 + 0.06 * (k % 3));
        const c = tipAt.clone().addScaledVector(side, 0.9), e2 = tipAt.clone().addScaledVector(side, -0.6).addScaledVector(last.T, -0.004);
        c.y = Math.max(0.0004, c.y); e2.y = Math.max(0.0004, e2.y);
        const n = out.clone();
        const q = (p, u, v) => ({ p, n, t: [R.tongue[0] + R.tongue[2] * u, R.tongue[1] + R.tongue[3] * v] });
        part.quad(q(a, 0.04, 0.1), q(b, 0.04, 0.9), q(c, 0.96, 0.75), q(e2, 0.82, 0.25));
      }
      const side = last.radial[1].clone().setY(0).normalize();
      [[0.004, 0.021, 0.007], [-0.002, 0.018, -0.006], [0.000, 0.023, 0.001]].forEach(([off, len, sway], i) => {
        const base = last.p.clone().addScaledVector(side, off);
        const end = last.p.clone().addScaledVector(last.T, len).addScaledVector(side, sway);
        end.y = [0.0165, 0.001, 0.006][i];
        const n = V(0, 1, 0);
        const t = (u, v) => [R.thread[0] + u * R.thread[2], R.thread[1] + v * R.thread[3]];
        part.tri({ p: base.clone().addScaledVector(side, 0.0017), n, t: t(0.1, 0.9) }, { p: base.clone().addScaledVector(side, -0.0017), n, t: t(0.9, 0.9) }, { p: end, n, t: t(0.5, 0.1) });
      });
    }
    const mesh = new THREE.Mesh(part.geometry(), rubber);
    mesh.name = name;
    group.add(mesh);
  };
  hose(0.0118, 0.224, [0, 0.095, 0.195, 0.305, 0.43, 0.56, 0.7, 0.85, 1], R.hoseRed, true, "red hose");
  hose(-0.0118, 0.178, [0, 0.125, 0.25, 0.385, 0.53, 0.68, 0.84, 1], R.hoseGreen, false, "green hose");

  // origin under the middle
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(V(0, 0, 0));
  for (const m of group.children) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
