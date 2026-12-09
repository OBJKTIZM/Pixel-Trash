import * as THREE from "three";

// Makeup compact, found as junk: round powder compact, 70 mm across, 15 mm thick
// closed. Lid open about 100 degrees on a back hinge, mirror cracked, powder worn
// down to the metal pan in the middle. Teal enamel lid, tarnished brass walls.

const MM = 0.001;
const SEGS = 12;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Atlas, 512 px: four 256 px squares.
// Q1 lid outside (top-left), Q2 mirror (top-right), Q3 pan (bottom-left), Q4 brass walls (bottom-right).
function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S;
  cv.height = S;
  const g = cv.getContext("2d");
  const R = rng(7);
  const K = 256 / 72; // px per mm in the planar squares

  const quad = (qx, qy, fn) => {
    g.save();
    g.beginPath();
    g.rect(qx, qy, 256, 256);
    g.clip();
    g.translate(qx + 128, qy + 128);
    g.scale(K, K);
    fn();
    g.restore();
  };
  const disc = (x, y, r, fill) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
  };

  // ---- Q1: lid outside
  quad(0, 0, () => {
    disc(0, 0, 40, "#8a7440");
    // brass shoulder, tarnished
    for (let i = 0; i < 160; i++) {
      const a = R() * 6.28, r = 31 + R() * 5;
      disc(Math.cos(a) * r, Math.sin(a) * r, 0.3 + R() * 0.8, `rgba(${R() < 0.5 ? "50,40,22" : "180,160,100"},0.35)`);
    }
    // enamel face
    const gr = g.createRadialGradient(-6, -8, 2, 0, 0, 31);
    gr.addColorStop(0, "#5d8d85");
    gr.addColorStop(1, "#3b6760");
    disc(0, 0, 31, gr);
    // grooves
    g.strokeStyle = "#b39a55";
    g.lineWidth = 0.5;
    for (const r of [29.2, 27.6]) { g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.stroke(); }
    // rosette: 8 petals
    for (let i = 0; i < 8; i++) {
      g.save();
      g.rotate((i / 8) * Math.PI * 2);
      g.translate(0, -12.5);
      g.beginPath();
      g.ellipse(0, 0, 4.2, 9.5, 0, 0, 6.29);
      g.fillStyle = "#79a89c";
      g.fill();
      g.strokeStyle = "#c2a95e";
      g.lineWidth = 0.55;
      g.stroke();
      g.beginPath();
      g.moveTo(0, 6); g.lineTo(0, -6);
      g.strokeStyle = "rgba(40,80,72,0.7)";
      g.lineWidth = 0.4;
      g.stroke();
      g.restore();
    }
    disc(0, 0, 5.2, "#b39a55");
    disc(0, 0, 3.4, "#4a7a72");
    disc(0, 0, 1.4, "#c8b068");
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283 + 0.2;
      disc(Math.cos(a) * 24.5, Math.sin(a) * 24.5, 0.8, "#c2a95e");
    }
    // wear: edge chips down to bare metal, rust, grime, scratches
    for (let i = 0; i < 90; i++) {
      const a = R() * 6.28, r = 22 + Math.pow(R(), 0.5) * 9;
      disc(Math.cos(a) * r, Math.sin(a) * r, 0.25 + R() * 0.9, R() < 0.6 ? "#aaa595" : "#7a4a2a");
    }
    for (let i = 0; i < 9; i++) {
      disc((R() - 0.5) * 50, (R() - 0.5) * 50, 2 + R() * 4, "rgba(30,28,22,0.18)");
    }
    g.strokeStyle = "rgba(200,195,180,0.55)";
    g.lineWidth = 0.18;
    for (let i = 0; i < 26; i++) {
      const x = (R() - 0.5) * 50, y = (R() - 0.5) * 50;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.3) * 14, y + (R() - 0.5) * 6); g.stroke();
    }
    // a dried drip of grime
    g.fillStyle = "rgba(55,40,25,0.5)";
    g.beginPath(); g.moveTo(-9, 16); g.lineTo(-6, 16); g.lineTo(-6.6, 31); g.lineTo(-8.4, 31); g.fill();
  });

  // ---- Q2: mirror, cracked
  quad(256, 0, () => {
    disc(0, 0, 40, "#8a7440");
    const gr = g.createLinearGradient(-30, -30, 30, 30);
    gr.addColorStop(0, "#c3cdd0");
    gr.addColorStop(0.5, "#98a4a7");
    gr.addColorStop(1, "#b2bcbf");
    disc(0, 0, 31, gr);
    // silvering lost in patches (dark backing shows)
    g.fillStyle = "rgba(78,64,52,0.85)";
    const flake = (cx, cy, rr) => {
      g.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283, r = rr * (0.5 + R() * 0.7);
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
    };
    flake(-18, 15, 4.5); flake(20, -17, 3); flake(-4, 25, 2.4); flake(24, 12, 2);
    // dust
    for (let i = 0; i < 18; i++) {
      disc((R() - 0.5) * 56, (R() - 0.5) * 56, 1.5 + R() * 4, "rgba(215,205,195,0.2)");
    }
    // soft highlight
    g.fillStyle = "rgba(255,255,255,0.22)";
    g.beginPath(); g.moveTo(-26, -8); g.lineTo(-12, -24); g.lineTo(-5, -22); g.lineTo(-22, -2); g.fill();
    // cracks: radial from an impact, plus rings
    const px = 7, py = 4;
    const crack = (pts, col, lw) => {
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.strokeStyle = col; g.lineWidth = lw; g.stroke();
    };
    const rays = [];
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283 + R() * 0.4;
      const pts = [[px, py]];
      let x = px, y = py, aa = a;
      for (let s = 0; s < 6; s++) {
        aa += (R() - 0.5) * 0.35;
        const l = 3 + R() * 6;
        x += Math.cos(aa) * l; y += Math.sin(aa) * l;
        pts.push([x, y]);
        if (Math.hypot(x, y) > 31) break;
      }
      rays.push(pts);
    }
    for (const pts of rays) { crack(pts, "rgba(25,30,32,0.9)", 0.3); }
    for (const pts of rays) { crack(pts.map((p) => [p[0] + 0.3, p[1] + 0.3]), "rgba(255,255,255,0.5)", 0.14); }
    for (const rr of [4.5, 9.5, 16]) {
      const pts = [];
      for (let i = 0; i <= 13; i++) {
        const a = (i / 13) * 6.283, r = rr * (0.85 + R() * 0.3);
        pts.push([px + Math.cos(a) * r, py + Math.sin(a) * r]);
      }
      crack(pts.slice(0, 10 + Math.floor(R() * 3)), "rgba(25,30,32,0.75)", 0.22);
    }
    g.strokeStyle = "#3a3a36"; g.lineWidth = 0.7;
    g.beginPath(); g.arc(0, 0, 30.5, 0, 6.29); g.stroke();
  });

  // ---- Q3: pan, worn powder
  quad(0, 256, () => {
    disc(0, 0, 40, "#8f7a45");
    disc(0, 0, 35, "#9a8450");
    // rim wear
    for (let i = 0; i < 120; i++) {
      const a = R() * 6.28, r = 29.5 + R() * 5.5;
      disc(Math.cos(a) * r, Math.sin(a) * r, 0.25 + R() * 0.6, R() < 0.5 ? "rgba(60,48,26,0.5)" : "rgba(210,190,130,0.4)");
    }
    // bevel
    g.beginPath(); g.arc(0, 0, 30.2, 0, 6.29);
    g.strokeStyle = "#6b5a30"; g.lineWidth = 1.6; g.stroke();
    // powder cake
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, 29.5);
    gr.addColorStop(0, "#c49a82");
    gr.addColorStop(0.5, "#d3b09a");
    gr.addColorStop(1, "#d9bda8");
    disc(0, 0, 29.5, gr);
    // worn swirls and cake cracks
    g.lineWidth = 0.4;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      g.arc((R() - 0.5) * 8, (R() - 0.5) * 8, 17 + R() * 10, R() * 6, R() * 6 + 1.6);
      g.strokeStyle = R() < 0.5 ? "rgba(255,240,230,0.35)" : "rgba(140,100,80,0.35)";
      g.stroke();
    }
    for (let i = 0; i < 200; i++) {
      const a = R() * 6.28, r = 13 + R() * 16;
      disc(Math.cos(a) * r, Math.sin(a) * r, 0.2 + R() * 0.7, R() < 0.5 ? "rgba(150,110,90,0.5)" : "rgba(245,225,210,0.5)");
    }
    // worn-through: crater slope, then bare metal pan
    disc(0, 0, 16.5, "#a77d68");
    disc(0, 0, 12.4, "#8c8a85");
    g.strokeStyle = "rgba(190,188,182,0.7)"; g.lineWidth = 0.35;
    for (const r of [3, 5.5, 8, 10.5]) { g.beginPath(); g.arc(0, 0, r, 0, 6.29); g.stroke(); }
    for (let i = 0; i < 40; i++) {
      const a = R() * 6.28, r = R() * 11;
      disc(Math.cos(a) * r, Math.sin(a) * r, 0.3 + R() * 1.2, R() < 0.8 ? "rgba(214,176,150,0.5)" : "rgba(110,104,98,0.4)");
    }
    disc(3, -4, 3.2, "rgba(120,80,60,0.45)");
  });

  // ---- Q4: tarnished brass walls (and hinge, underside)
  {
    const x0 = 256, y0 = 256;
    const gr = g.createLinearGradient(0, y0, 0, y0 + 256);
    gr.addColorStop(0, "#6e5d34");
    gr.addColorStop(0.35, "#8f7a45");
    gr.addColorStop(0.5, "#b09a5e");
    gr.addColorStop(0.65, "#8f7a45");
    gr.addColorStop(1, "#6e5d34");
    g.fillStyle = gr;
    g.fillRect(x0, y0, 256, 256);
    for (let i = 0; i < 700; i++) {
      const x = x0 + R() * 256, y = y0 + 90 + R() * 80;
      g.fillStyle = R() < 0.55 ? "rgba(45,36,20,0.35)" : "rgba(220,200,140,0.3)";
      g.fillRect(x, y, 1 + R() * 6, 1);
    }
    for (let i = 0; i < 10; i++) {
      g.fillStyle = "rgba(40,32,18,0.3)";
      g.fillRect(x0 + 10 + R() * 230, y0 + 90, 3 + R() * 12, 80);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(120,70,40,0.5)";
      g.fillRect(x0 + 10 + R() * 230, y0 + 100 + R() * 56, 1 + R() * 3, 1 + R() * 2);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- lathe-like surface with hard edges between bands, planar UVs on faces.
const QUAD = { 1: [0, 0.5], 2: [0.5, 0.5], 3: [0, 0], 4: [0.5, 0] };

function uvFor(mode, r, y, phi) {
  if (mode >= 1 && mode <= 4) {
    const lx = 0.5 + (r * Math.cos(phi)) / 72;
    const ly = 0.5 + (r * Math.sin(phi)) / 72;
    return [QUAD[mode][0] + lx * 0.5, QUAD[mode][1] + ly * 0.5];
  }
  if (mode === "wall") {
    return [0.5 + (phi / (Math.PI * 2)) * 0.49 + 0.005, 0.25 + (y - 4) * 0.02];
  }
  return [0.75, 0.25];
}

function revolve(pts, modes, mats, sgn) {
  const pos = [], nor = [], uv = [];
  const groups = [];
  for (let b = 0; b < pts.length - 1; b++) {
    const [ra, ya] = pts[b], [rb, yb] = pts[b + 1];
    const dr = rb - ra, dy = yb - ya;
    const len = Math.hypot(dr, dy);
    const nr = (sgn * dy) / len, ny = (sgn * -dr) / len;
    const start = pos.length / 3;
    const V = (r, y, i) => {
      const phi = (i / SEGS) * Math.PI * 2;
      return {
        p: [r * Math.cos(phi) * MM, y * MM, r * Math.sin(phi) * MM],
        n: [nr * Math.cos(phi), ny, nr * Math.sin(phi)],
        t: uvFor(modes[b], r, y, phi),
      };
    };
    const push = (a, b2, c) => {
      // orient so the face normal agrees with the vertex normals
      const e1 = [b2.p[0] - a.p[0], b2.p[1] - a.p[1], b2.p[2] - a.p[2]];
      const e2 = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
      const cx = e1[1] * e2[2] - e1[2] * e2[1];
      const cy = e1[2] * e2[0] - e1[0] * e2[2];
      const cz = e1[0] * e2[1] - e1[1] * e2[0];
      const nn = [a.n[0] + b2.n[0] + c.n[0], a.n[1] + b2.n[1] + c.n[1], a.n[2] + b2.n[2] + c.n[2]];
      const tri = cx * nn[0] + cy * nn[1] + cz * nn[2] >= 0 ? [a, b2, c] : [a, c, b2];
      for (const v of tri) { pos.push(...v.p); nor.push(...v.n); uv.push(...v.t); }
    };
    for (let i = 0; i < SEGS; i++) {
      const A0 = V(ra, ya, i), A1 = V(ra, ya, i + 1);
      const B0 = V(rb, yb, i), B1 = V(rb, yb, i + 1);
      if (ra === 0) push(A0, B0, B1);
      else if (rb === 0) push(A0, A1, B0);
      else { push(A0, A1, B1); push(A0, B1, B0); }
    }
    groups.push([start, pos.length / 3 - start, mats[b]]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  for (const [s, c, m] of groups) geo.addGroup(s, c, m);
  return geo;
}

export default function make() {
  const tex = makeTexture();
  const body = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.15 });
  const mirror = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.18, metalness: 0.1 });
  const mats = [body, mirror];

  const root = new THREE.Group();
  root.name = "makeup compact";

  // Base: pan with worn powder. Top at y = 8 mm.
  const baseGeo = revolve(
    [[0, 0], [35, 0], [35, 8], [31, 8], [29.5, 6.5], [16, 6], [12, 4.8], [0, 4.8]],
    ["flat", "wall", 3, 3, 3, 3, 3],
    [0, 0, 0, 0, 0, 0, 0],
    +1
  );
  const base = new THREE.Mesh(baseGeo, body);
  base.name = "base";
  root.add(base);

  // Lid, hinged at the back edge of the base, opened 100 degrees.
  const lidGeo = revolve(
    [[0, 7], [31, 7], [35, 6], [35, 0], [31, 0], [31, 1], [0, 1]],
    [1, 1, "wall", 4, "wall", 2],
    [0, 0, 0, 0, 0, 1],
    -1
  );
  const pivot = new THREE.Group();
  pivot.position.set(0, 8 * MM, -35 * MM);
  pivot.rotation.x = (-100 * Math.PI) / 180;
  const lid = new THREE.Mesh(lidGeo, mats);
  lid.name = "lid";
  lid.position.set(0, 0, 35 * MM);
  pivot.add(lid);
  root.add(pivot);

  // Hinge barrel
  const hg = new THREE.CylinderGeometry(2.6 * MM, 2.6 * MM, 24 * MM, 6, 1, false);
  hg.rotateZ(Math.PI / 2);
  const huv = hg.getAttribute("uv");
  for (let i = 0; i < huv.count; i++) huv.setXY(i, 0.75, 0.25);
  const hinge = new THREE.Mesh(hg, body);
  hinge.name = "hinge";
  hinge.position.set(0, 8 * MM, -35.5 * MM);
  root.add(hinge);

  // centre the whole open object over the origin
  const box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -box.min.y, -c.z);
  const outer = new THREE.Group();
  outer.name = "makeup compact";
  outer.add(root);
  return outer;
}
