import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junk toaster: two-slot chrome body, black bakelite end plates, a lever, a
// browning dial, a crumb tray hanging open and a chewed-off cord.

function rng(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
}

// ---- atlas layout (512 x 512, one texture) -------------------------------
const S = 512;
const F = { x: 0, y: 0, w: 256, h: 160 }; // front of the body
const T = { x: 256, y: 0, w: 256, h: 170 }; // top
const B = { x: 0, y: 170, w: 256, h: 160 }; // back
const D = { x: 256, y: 180, w: 128, h: 128 }; // dial face
const CELL = {
  black: [384, 180],
  bakelite: [448, 180],
  cord: [384, 244],
  cream: [448, 244],
  dark: [256, 308],
  rust: [320, 308],
  tray: [384, 308],
  copper: [448, 308],
};
const cellPx = (name) => [CELL[name][0] + 32, CELL[name][1] + 32];

const X0 = -0.135, X1 = 0.135, Y0 = 0.02, Y1 = 0.19, ZH = 0.09;
const fx = (x) => F.x + ((x - X0) / (X1 - X0)) * F.w;
const fy = (y) => F.y + ((Y1 - y) / (Y1 - Y0)) * F.h;
const tx = (x) => T.x + ((x - X0) / (X1 - X0)) * T.w;
const tz = (z) => T.y + ((z + ZH) / (2 * ZH)) * T.h;
const bx = (x) => B.x + ((X1 - x) / (X1 - X0)) * B.w;
const by = (y) => B.y + ((Y1 - y) / (Y1 - Y0)) * B.h;

function paintTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const c = cv.getContext("2d");
  const r = rng(7);

  const clip = (reg, fn) => {
    c.save();
    c.beginPath();
    c.rect(reg.x, reg.y, reg.w, reg.h);
    c.clip();
    fn();
    c.restore();
  };

  const metal = (reg, top, bot) => {
    const g = c.createLinearGradient(0, reg.y, 0, reg.y + reg.h);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    c.fillStyle = g;
    c.fillRect(reg.x, reg.y, reg.w, reg.h);
    // vertical reflection bands
    for (const [p, wd, a] of [[0.12, 0.05, 0.16], [0.3, 0.12, 0.1], [0.58, 0.04, 0.2], [0.8, 0.1, 0.12], [0.93, 0.03, 0.18]]) {
      c.fillStyle = `rgba(235,232,220,${a})`;
      c.fillRect(reg.x + p * reg.w, reg.y, wd * reg.w, reg.h);
    }
    c.fillStyle = "rgba(30,25,20,0.12)";
    c.fillRect(reg.x + 0.42 * reg.w, reg.y, 0.06 * reg.w, reg.h);
  };

  const grime = (reg, n) => {
    for (let i = 0; i < n; i++) {
      const x = reg.x + r() * reg.w, y = reg.y + r() * reg.h * 0.6;
      c.fillStyle = `rgba(70,50,30,${0.05 + 0.1 * r()})`;
      c.fillRect(x, y, 1 + r() * 2, 8 + r() * 60);
    }
    for (let i = 0; i < n * 4; i++) {
      c.fillStyle = r() < 0.5 ? `rgba(40,30,20,${0.1 + 0.3 * r()})` : `rgba(240,235,220,${0.05 + 0.2 * r()})`;
      c.fillRect(reg.x + r() * reg.w, reg.y + r() * reg.h, 1, 1);
    }
  };

  // Rust grows from a source (an edge, seam, screw, chip): a ragged patch that is
  // orange at the rim and dark brown at the heart, pitted, with streaks running
  // down and fading into clean finish. sq squashes the patch (edges are thin).
  const rust = (cx, cy, rad, a, sq = 1, streaks = 4) => {
    const blobs = (n, rr, col) => {
      for (let i = 0; i < n; i++) {
        const an = r() * 6.283, d = Math.sqrt(r()) * rr;
        const w = 1 + r() * rr * 0.28, h = (1 + r() * rr * 0.28) * sq;
        c.fillStyle = col(r());
        c.fillRect(cx + Math.cos(an) * d - w / 2, cy + Math.sin(an) * d * sq - h / 2, w, h);
      }
    };
    blobs(rad * 2.2, rad, (q) => `rgba(205,110,40,${a * (0.12 + 0.25 * q)})`);
    blobs(rad * 1.8, rad * 0.7, (q) => `rgba(160,78,28,${a * (0.25 + 0.3 * q)})`);
    blobs(rad * 1.2, rad * 0.4, (q) => `rgba(78,36,16,${a * (0.5 + 0.4 * q)})`);
    // streaks running down from the patch, fading out
    for (let i = 0; i < streaks; i++) {
      const x = cx + (r() - 0.5) * rad * 1.5, y0 = cy + rad * sq * 0.2;
      const len = rad * (0.8 + r() * 2.4), wd = 0.8 + r() * 1.8;
      const g = c.createLinearGradient(0, y0, 0, y0 + len);
      g.addColorStop(0, `rgba(135,62,22,${a * 0.6})`);
      g.addColorStop(1, "rgba(150,80,30,0)");
      c.fillStyle = g;
      c.fillRect(x, y0, wd, len);
    }
    // pitting: dark pin holes, dense at the heart, and a few bright flecks
    for (let i = 0; i < rad * 1.6; i++) {
      const an = r() * 6.283, d = r() * r() * rad * 1.05;
      c.fillStyle = r() < 0.8 ? `rgba(40,18,8,${0.5 + 0.4 * r()})` : `rgba(225,140,60,${0.5 * a})`;
      c.fillRect(cx + Math.cos(an) * d, cy + Math.sin(an) * d * sq, 1, 1);
    }
  };
  // brown haze along an edge of a region on chrome, fine pitting, no blotches
  const haze = (x, y, w, h, vert, a) => {
    const g = vert ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(120,64,28,${a})`);
    g.addColorStop(1, "rgba(120,64,28,0)");
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
    for (let i = 0; i < w * h * 0.04 * a; i++) {
      const u = r() * r();
      const px = vert ? x + u * w : x + r() * w, py = vert ? y + r() * h : y + u * h;
      c.fillStyle = r() < 0.6 ? `rgba(70,35,15,${0.35 + 0.4 * r()})` : `rgba(190,105,45,${0.3 * r()})`;
      c.fillRect(px, py, 1, 1);
    }
  };
  // a chip in the finish: tiny bright scar with a rust bloom and a short run
  const chip = (x, y, a = 0.9) => {
    c.fillStyle = "rgba(45,22,10,0.8)";
    c.fillRect(x, y, 2, 2);
    rust(x + 1, y + 1, 5, a, 1, 2);
  };

  const scratches = (reg, n) => {
    for (let i = 0; i < n; i++) {
      const x = reg.x + r() * reg.w, y = reg.y + r() * reg.h;
      const a = (r() - 0.5) * 0.8, l = 10 + r() * 40;
      c.strokeStyle = r() < 0.6 ? "rgba(235,230,215,0.4)" : "rgba(40,30,20,0.35)";
      c.lineWidth = 0.7;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      c.stroke();
    }
  };

  c.fillStyle = "#222";
  c.fillRect(0, 0, S, S);

  // ---- front ----
  clip(F, () => {
    metal(F, "#bab7ad", "#7f7c72");
    // dark trim at the foot, and the crumb tray seam
    c.fillStyle = "#34312c";
    c.fillRect(F.x, fy(0.035), F.w, F.y + F.h - fy(0.035));
    c.fillStyle = "#0c0b0a";
    c.fillRect(fx(-0.1), fy(0.039), fx(0.1) - fx(-0.1), 3);
    // top highlight and a darker band under the top roll
    c.fillStyle = "rgba(255,252,240,0.25)";
    c.fillRect(F.x, fy(0.19), F.w, 6);
    c.fillStyle = "rgba(40,35,30,0.22)";
    c.fillRect(F.x, fy(0.152), F.w, 3);
    grime(F, 90);
    // haze at the foot and the ends where water sits, then patches from the bottom seam
    {
      const g = c.createLinearGradient(0, fy(0.095), 0, fy(0.035));
      g.addColorStop(0, "rgba(120,64,28,0)");
      g.addColorStop(1, "rgba(120,64,28,0.28)");
      c.fillStyle = g;
      c.fillRect(F.x, fy(0.095), F.w, fy(0.035) - fy(0.095));
    }
    haze(F.x, F.y, 14, F.h, true, 0.22);
    rust(fx(-0.115), fy(0.045), 26, 0.95, 0.9, 6);
    rust(fx(0.112), fy(0.047), 20, 0.9, 0.9, 5);
    rust(fx(0.03), fy(0.04), 9, 0.7, 0.6, 2);
    // round the dial boss and the lever slot
    rust(fx(-0.108), fy(0.1), 9, 0.6, 1, 3);
    rust(fx(0.1), fy(0.072), 8, 0.7, 1, 3);
    chip(fx(-0.01), fy(0.125));
    chip(fx(0.065), fy(0.15), 0.7);
    scratches(F, 40);

    // lever slot
    c.fillStyle = "#c9c5b8";
    c.fillRect(fx(0.092), fy(0.17), fx(0.108) - fx(0.092), fy(0.07) - fy(0.17));
    c.fillStyle = "#070605";
    c.fillRect(fx(0.095), fy(0.166), fx(0.105) - fx(0.095), fy(0.074) - fy(0.166));

    // dial scale
    const dcx = fx(-0.08), dcy = fy(0.1);
    for (let i = 0; i <= 7; i++) {
      const an = Math.PI * (1.12 + (i / 7) * 0.76) - Math.PI * 0.0;
      const a = Math.PI + 0.28 * Math.PI + (i / 7) * (-1.56 * Math.PI + 2 * Math.PI) * 0; // unused
      const ang = Math.PI * 1.08 + (i / 7) * Math.PI * 0.84;
      const r0 = 28, r1 = i % 2 ? 31 : 35;
      c.strokeStyle = i > 4 ? "#3b1d12" : "#1a1816";
      c.lineWidth = i % 2 ? 1 : 1.8;
      c.beginPath();
      c.moveTo(dcx + Math.cos(ang) * r0, dcy + Math.sin(ang) * r0);
      c.lineTo(dcx + Math.cos(ang) * r1, dcy + Math.sin(ang) * r1);
      c.stroke();
      void an; void a;
    }

    // made-up badge
    c.fillStyle = "#2b2825";
    c.fillRect(fx(-0.035), fy(0.142), fx(0.06) - fx(-0.035), fy(0.108) - fy(0.142));
    c.strokeStyle = "#cfa24a";
    c.lineWidth = 1;
    c.strokeRect(fx(-0.035) + 1.5, fy(0.142) + 1.5, fx(0.06) - fx(-0.035) - 3, fy(0.108) - fy(0.142) - 3);
    c.fillStyle = "#d8b45e";
    c.font = "bold 15px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("KRUMBO", (fx(-0.035) + fx(0.06)) / 2, (fy(0.142) + fy(0.108)) / 2 - 2);
    c.font = "7px Arial, sans-serif";
    c.fillStyle = "#b99a54";
    c.fillText("2 SLICE", (fx(-0.035) + fx(0.06)) / 2, (fy(0.142) + fy(0.108)) / 2 + 8);
    // scuffed over the badge
    c.fillStyle = "rgba(150,140,120,0.35)";
    c.fillRect(fx(0.01), fy(0.14), 28, 3);
    c.fillRect(fx(-0.03), fy(0.12), 12, 2);
  });

  // ---- top ----
  clip(T, () => {
    metal(T, "#a9a69b", "#8a877c");
    grime(T, 110);
    // haze and pitting in the front and back seams of the roof, and round the slots
    rust(tx(-0.105), tz(-0.078), 12, 0.8, 0.7, 3);
    rust(tx(0.112), tz(0.074), 11, 0.7, 0.7, 2);
    rust(tx(0.0), tz(0.0), 6, 0.6, 0.8, 1);
    // two slots, burnt crumbs around them
    for (const z of [-0.036, 0.036]) {
      const sx0 = tx(-0.11), sx1 = tx(0.11), sy0 = tz(z - 0.0135), sy1 = tz(z + 0.0135);
      c.fillStyle = "rgba(60,40,20,0.35)";
      c.fillRect(sx0 - 5, sy0 - 5, sx1 - sx0 + 10, sy1 - sy0 + 10);
      c.fillStyle = "rgba(25,15,8,0.35)";
      c.fillRect(sx0 - 2.5, sy0 - 2.5, sx1 - sx0 + 5, sy1 - sy0 + 5);
      c.fillStyle = "#cfcbbf";
      c.fillRect(sx0 - 1, sy0 - 1, sx1 - sx0 + 2, sy1 - sy0 + 2);
      c.fillStyle = "#040302";
      c.fillRect(sx0, sy0, sx1 - sx0, sy1 - sy0);
      // glowing element hint far down
      c.fillStyle = "#3a1608";
      c.fillRect(sx0 + 3, (sy0 + sy1) / 2 - 1, sx1 - sx0 - 6, 2);
    }
    // crumbs and char
    for (let i = 0; i < 70; i++) {
      c.fillStyle = r() < 0.5 ? "#2a1c10" : "#8a6a3a";
      c.fillRect(tx(-0.12 + r() * 0.24), tz(-0.08 + r() * 0.16), 1 + r() * 2.5, 1 + r() * 2.5);
    }
    scratches(T, 25);
  });

  // ---- back ----
  clip(B, () => {
    metal(B, "#9a978c", "#6e6b61");
    grime(B, 120);
    {
      const g = c.createLinearGradient(0, by(0.09), 0, by(0.035));
      g.addColorStop(0, "rgba(120,64,28,0)");
      g.addColorStop(1, "rgba(120,64,28,0.3)");
      c.fillStyle = g;
      c.fillRect(B.x, by(0.09), B.w, by(0.035) - by(0.09));
    }
    rust(B.x + 30, by(0.045), 22, 0.9, 0.9, 5);
    rust(B.x + 215, by(0.045), 17, 0.8, 0.9, 4);
    rust(bx(0.09), by(0.0665) , 7, 0.6, 1, 2);
    chip(B.x + 120, by(0.17), 0.6);
    scratches(B, 30);
    // faded rating label
    c.fillStyle = "#cfc7a8";
    c.fillRect(bx(0.05), by(0.15), bx(-0.06) - bx(0.05), by(0.09) - by(0.15));
    c.fillStyle = "#4a4638";
    c.font = "7px Arial, sans-serif";
    c.textAlign = "left";
    c.textBaseline = "top";
    c.fillText("KRUMBO MODEL 2K", bx(0.044), by(0.145));
    c.fillText("120V  ~  900W", bx(0.044), by(0.145) + 10);
    c.fillText("NOT FOR USE IN BATH", bx(0.044), by(0.145) + 20);
    c.fillStyle = "rgba(110,80,40,0.35)";
    c.fillRect(bx(0.05), by(0.12), 30, 14);
  });

  // ---- dial face ----
  clip(D, () => {
    c.fillStyle = "#2c211b";
    c.fillRect(D.x, D.y, D.w, D.h);
    const cx = D.x + 64, cy = D.y + 64;
    c.fillStyle = "#3b2d25";
    c.beginPath();
    c.arc(cx, cy, 52, 0, 6.283);
    c.fill();
    c.fillStyle = "#17110d";
    c.beginPath();
    c.arc(cx, cy, 18, 0, 6.283);
    c.fill();
    // pointer
    c.strokeStyle = "#d8cfae";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(cx + Math.cos(-1.0) * 22, cy + Math.sin(-1.0) * 22);
    c.lineTo(cx + Math.cos(-1.0) * 54, cy + Math.sin(-1.0) * 54);
    c.stroke();
    // grip notches
    for (let i = 0; i < 16; i++) {
      const an = (i / 16) * 6.283;
      c.strokeStyle = "rgba(0,0,0,0.5)";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(cx + Math.cos(an) * 56, cy + Math.sin(an) * 56);
      c.lineTo(cx + Math.cos(an) * 64, cy + Math.sin(an) * 64);
      c.stroke();
    }
    scratches(D, 12);
  });

  // ---- flat cells ----
  const flat = (name, col, speck) => {
    const [x, y] = CELL[name];
    c.fillStyle = col;
    c.fillRect(x, y, 64, 64);
    for (let i = 0; i < speck; i++) {
      c.fillStyle = r() < 0.5 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.15)";
      c.fillRect(x + r() * 64, y + r() * 64, 1 + r() * 2, 1 + r() * 2);
    }
  };
  flat("black", "#1f1d1a", 80);
  flat("bakelite", "#2a1f19", 120);
  flat("cord", "#17150f", 40);
  flat("cream", "#8f8266", 200);
  flat("dark", "#060504", 0);
  flat("rust", "#6b3a1c", 60);
  flat("tray", "#6f6e66", 260);
  flat("copper", "#b0683a", 30);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- helpers --------------------------------------------------------------
function setUV(geo, fn) {
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const [px, py] = fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
    uv[i * 2] = px / S;
    uv[i * 2 + 1] = 1 - py / S;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}
const solid = (name) => () => cellPx(name);
const nonIndexed = (g) => (g.index ? g.toNonIndexed() : g);

// side profile (shape x = depth, y = height), rounded roof, chamfered foot
function profile(hd, y0, y1, rt, rb, N) {
  const s = new THREE.Shape();
  const pts = [[-hd + rb, y0], [hd - rb, y0], [hd, y0 + rb], [hd, y1 - rt]];
  for (let k = 1; k <= N; k++) {
    const a = (k / N) * Math.PI / 2;
    pts.push([hd - rt + rt * Math.cos(a), y1 - rt + rt * Math.sin(a)]);
  }
  for (let k = 0; k <= N; k++) {
    const a = Math.PI / 2 + (k / N) * Math.PI / 2;
    pts.push([-hd + rt + rt * Math.cos(a), y1 - rt + rt * Math.sin(a)]);
  }
  pts.push([-hd, y0 + rb]);
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}
function extrudeX(shape, len, xStart) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 1 });
  g.rotateY(Math.PI / 2); // local z -> world x, local x -> world -z
  g.translate(xStart, 0, 0);
  return g;
}

export default function make() {
  const tex = paintTexture();
  const chrome = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.35, roughness: 0.5 });
  const plastic = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.0, roughness: 0.7 });

  const group = new THREE.Group();
  group.name = "toaster";

  // ---- chrome body ----
  const N = 3;
  const body = extrudeX(profile(0.088, Y0, Y1, 0.045, 0.012, N), X1 - X0, X0);
  setUV(body, (x, y, z, nx, ny, nz) => {
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (az >= ax && az > ay) return nz > 0 ? [fx(x), fy(y)] : [bx(x), by(y)];
    if (ay >= ax) return ny > 0 ? [tx(x), tz(z)] : cellPx("dark");
    return cellPx("dark");
  });
  const bodyMesh = new THREE.Mesh(body, chrome);
  bodyMesh.name = "body";
  group.add(bodyMesh);

  // ---- plastic parts, merged ----
  const parts = [];

  // end plates (the right one has come loose at the front)
  const plateShape = () => profile(0.092, 0.018, 0.192, 0.048, 0.013, N);
  const lp = extrudeX(plateShape(), 0.014, -0.15);
  const rp = extrudeX(plateShape(), 0.014, 0.136);
  {
    const m = new THREE.Matrix4()
      .makeTranslation(0.136, 0, -0.09)
      .multiply(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(4)))
      .multiply(new THREE.Matrix4().makeTranslation(-0.136, 0, 0.09));
    rp.applyMatrix4(m);
  }
  parts.push(setUV(lp, solid("bakelite")), setUV(rp, solid("bakelite")));

  // feet rails
  for (const z of [-0.06, 0.06]) {
    const g = new THREE.BoxGeometry(0.25, 0.02, 0.02);
    g.translate(0, 0.01, z);
    parts.push(setUV(g, solid("cord")));
  }

  // lever: stem + knob, left a little crooked
  {
    const stem = new THREE.BoxGeometry(0.01, 0.012, 0.01);
    stem.translate(0.1, 0.125, 0.093);
    parts.push(setUV(stem, solid("dark")));
    const knob = new THREE.BoxGeometry(0.042, 0.016, 0.024);
    knob.rotateZ(THREE.MathUtils.degToRad(-6));
    knob.translate(0.1, 0.134, 0.108);
    parts.push(setUV(knob, solid("cream")));
  }

  // browning dial
  {
    const rD = 0.024;
    const g = new THREE.CylinderGeometry(rD, rD, 0.016, 8, 1, true);
    const cap = new THREE.CircleGeometry(rD, 8);
    cap.rotateZ(Math.PI / 8);
    g.rotateX(Math.PI / 2);
    g.translate(-0.08, 0.1, 0.096);
    cap.translate(-0.08, 0.1, 0.104);
    setUV(g, solid("bakelite"));
    setUV(cap, (x, y) => [D.x + (0.5 + (x + 0.08) / (2 * rD)) * D.w, D.y + (0.5 - (y - 0.1) / (2 * rD)) * D.h]);
    parts.push(nonIndexed(g), nonIndexed(cap));
  }

  // crumb tray hanging open from the front
  {
    const L = 0.07;
    const g = new THREE.BoxGeometry(0.2, 0.004, L);
    g.translate(0, 0, L / 2);
    g.rotateX(THREE.MathUtils.degToRad(19));
    g.translate(0, 0.026, 0.085);
    parts.push(setUV(g, solid("tray")));
  }

  // chewed cord with two bare wires
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.09, 0.06, -0.09),
      new THREE.Vector3(0.09, 0.055, -0.125),
      new THREE.Vector3(0.105, 0.022, -0.155),
      new THREE.Vector3(0.1, 0.0055, -0.19),
      new THREE.Vector3(0.065, 0.0055, -0.222),
    ]);
    const tube = new THREE.TubeGeometry(curve, 5, 0.006, 4, false);
    parts.push(nonIndexed(setUV(tube, solid("cord"))));
    const end = new THREE.Vector3(0.065, 0.0065, -0.222);
    const dir = new THREE.Vector3(-0.035, 0, -0.032).normalize();
    for (const spl of [0.3, -0.35]) {
      const w = new THREE.CylinderGeometry(0.002, 0.002, 0.03, 3, 1, true);
      w.rotateX(Math.PI / 2);
      w.rotateY(Math.atan2(dir.x, dir.z) + spl);
      w.translate(end.x + dir.x * 0.012, end.y + (spl > 0 ? 0.002 : -0.001), end.z + dir.z * 0.012);
      parts.push(nonIndexed(setUV(w, solid("copper"))));
    }
  }

  const merged = mergeGeometries(parts.map(nonIndexed), false);
  const plasticMesh = new THREE.Mesh(merged, plastic);
  plasticMesh.name = "fittings";
  group.add(plasticMesh);

  return group;
}
