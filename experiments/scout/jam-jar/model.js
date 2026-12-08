import * as THREE from "three";

// Jam jar, found junk. About 7 cm across, 9 cm tall. Origin on the ground under the middle, front +Z.
// One 512 px atlas: label (top), lid side, lid top, jam. Glass is a plain tinted material.

const SEG = 14;
const R_GLASS = 0.035;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// Atlas regions in pixels (x0, y0, x1, y1)
const LABEL = [0, 0, 512, 216];
const LIDSIDE = [0, 216, 256, 280];
const LIDTOP = [256, 216, 384, 344];
const JAM = [0, 280, 256, 408];

function drawAtlas() {
  const W = 512;
  const c = makeCanvas(W, W);
  const g = c.getContext("2d");
  const rand = rng(7);
  g.fillStyle = "#777";
  g.fillRect(0, 0, W, W);

  // ---------- label ----------
  {
    const [x0, y0, x1, y1] = LABEL;
    const w = x1 - x0, h = y1 - y0;
    g.save();
    g.translate(x0, y0);
    g.fillStyle = "#e4d8b8";
    g.fillRect(0, 0, w, h);
    // paper mottling
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(${150 + rand() * 40},${120 + rand() * 40},${70 + rand() * 30},${0.04 + rand() * 0.06})`;
      g.beginPath();
      g.arc(rand() * w, rand() * h, 6 + rand() * 24, 0, 7);
      g.fill();
    }
    // outer border
    g.strokeStyle = "#5b1a33"; g.lineWidth = 6;
    g.strokeRect(150, 12, 212, h - 24);
    g.lineWidth = 2;
    g.strokeRect(158, 20, 196, h - 40);
    // plum band at top
    g.fillStyle = "#5b1a33";
    g.fillRect(158, 20, 196, 44);
    g.fillStyle = "#eadfc0";
    g.font = "bold 19px Georgia, serif";
    g.textAlign = "center";
    g.fillText("BRAMBLE & SON", 256, 49);
    // plum illustration
    const plums = [[226, 112, 26, "#6b2a6e"], [284, 118, 28, "#7a2f78"], [254, 92, 24, "#5a2260"]];
    for (const [px, py, pr, col] of plums) {
      const gr = g.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 2, px, py, pr);
      gr.addColorStop(0, "#b07ab0"); gr.addColorStop(0.35, col); gr.addColorStop(1, "#2c0f33");
      g.fillStyle = gr;
      g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill();
    }
    g.fillStyle = "#4b7a35";
    g.beginPath(); g.ellipse(262, 70, 16, 7, -0.5, 0, 7); g.fill();
    g.beginPath(); g.ellipse(240, 72, 14, 6, 0.5, 0, 7); g.fill();
    // text
    g.fillStyle = "#3a1226";
    g.font = "bold 30px Georgia, serif";
    g.fillText("Wild Plum", 256, 170);
    g.font = "16px Georgia, serif";
    g.fillText("PRESERVE", 256, 190);
    g.font = "11px Georgia, serif";
    g.fillText("340 g", 256, 206);
    // side panels: faint stripes / small print
    g.fillStyle = "rgba(91,26,51,0.5)";
    for (let i = 0; i < 9; i++) g.fillRect(20, 40 + i * 14, 100, 3);
    for (let i = 0; i < 9; i++) g.fillRect(392, 40 + i * 14, 100, 3);
    // stains
    for (let i = 0; i < 18; i++) {
      g.fillStyle = `rgba(70,40,15,${0.05 + rand() * 0.12})`;
      g.beginPath(); g.ellipse(rand() * w, rand() * h, 8 + rand() * 30, 6 + rand() * 18, rand() * 3, 0, 7); g.fill();
    }
    // sticky jam drip from the top, bottom grime
    g.fillStyle = "rgba(80,15,35,0.55)";
    g.fillRect(332, 0, 10, 40); g.beginPath(); g.arc(337, 40, 6, 0, 7); g.fill();
    const gg = g.createLinearGradient(0, h - 60, 0, h);
    gg.addColorStop(0, "rgba(50,35,20,0)"); gg.addColorStop(1, "rgba(50,35,20,0.6)");
    g.fillStyle = gg; g.fillRect(0, h - 60, w, 60);
    // crease
    g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(180, 0, 3, h);
    g.fillStyle = "rgba(0,0,0,0.2)"; g.fillRect(183, 0, 2, h);
    // foxing specks
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(90,50,20,${0.2 + rand() * 0.3})`;
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 2);
    }
    g.restore();
  }

  // ---------- lid side ----------
  {
    const [x0, y0, x1, y1] = LIDSIDE;
    const w = x1 - x0, h = y1 - y0;
    g.save(); g.translate(x0, y0);
    g.fillStyle = "#a8281f"; // red enamel
    g.fillRect(0, 0, w, h);
    // knurl lines
    for (let x = 0; x < w; x += 6) {
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x, 6, 2, h - 20);
      g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(x + 2, 6, 1, h - 20);
    }
    // rolled lip band at the bottom, top band
    g.fillStyle = "#8f9094"; g.fillRect(0, h - 12, w, 12);
    g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(0, h - 13, w, 1);
    // rust
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${110 + rand() * 40},${50 + rand() * 20},15,${0.3 + rand() * 0.5})`;
      g.beginPath(); g.ellipse(rand() * w, h - rand() * 24, 3 + rand() * 12, 2 + rand() * 5, 0, 0, 7); g.fill();
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(30,20,15,${0.1 + rand() * 0.25})`;
      g.fillRect(rand() * w, rand() * h, 6 + rand() * 20, 1 + rand() * 2);
    }
    g.restore();
  }

  // ---------- lid top ----------
  {
    const [x0, y0, x1, y1] = LIDTOP;
    const w = x1 - x0, h = y1 - y0;
    g.save(); g.translate(x0, y0);
    g.fillStyle = "#a8281f"; g.fillRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    // raised ring
    g.strokeStyle = "rgba(0,0,0,0.3)"; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, cy, 48, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 2;
    g.beginPath(); g.arc(cx, cy, 51, 0, 7); g.stroke();
    // little gold logo disc (invented)
    g.fillStyle = "#d3a93a"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = "#7a1812"; g.font = "bold 22px Georgia, serif"; g.textAlign = "center"; g.fillText("B&S", cx, cy + 7);
    // chips and rust, worst on the dent side
    for (let i = 0; i < 70; i++) {
      const a = rand() * 6.28, r = 30 + rand() * 34;
      g.fillStyle = `rgba(${100 + rand() * 50},${45 + rand() * 20},12,${0.2 + rand() * 0.35})`;
      g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + rand() * 9, 2 + rand() * 6, rand() * 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(150,150,155,${0.4 + rand() * 0.4})`;
      g.fillRect(cx + (rand() - 0.5) * 100, cy + (rand() - 0.5) * 100, 1 + rand() * 4, 1 + rand() * 3);
    }
    // dirt
    for (let i = 0; i < 20; i++) {
      g.fillStyle = `rgba(40,30,20,${0.08 + rand() * 0.15})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 4 + rand() * 14, 0, 7); g.fill();
    }
    g.restore();
  }

  // ---------- jam ----------
  {
    const [x0, y0, x1, y1] = JAM;
    const w = x1 - x0, h = y1 - y0;
    g.save(); g.translate(x0, y0);
    // canvas top = jam top (v near 1)
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#4a1424");   // dried crust
    gr.addColorStop(0.12, "#6a1c34");
    gr.addColorStop(0.3, "#9a2040");
    gr.addColorStop(1, "#b8243e");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const dark = rand() < 0.6;
      g.fillStyle = dark ? `rgba(30,0,10,${0.15 + rand() * 0.3})` : `rgba(200,70,90,${0.1 + rand() * 0.2})`;
      g.beginPath(); g.arc(rand() * w, rand() * h, 1 + rand() * 2.2, 0, 7); g.fill();
    }
    // plum skin bits
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(60,15,60,0.5)";
      g.beginPath(); g.ellipse(rand() * w, 20 + rand() * (h - 20), 2 + rand() * 5, 1 + rand() * 2.5, rand() * 3, 0, 7); g.fill();
    }
    g.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const uvOf = (reg) => {
  const [x0, y0, x1, y1] = reg;
  return (u, v) => [(x0 + u * (x1 - x0)) / 512, 1 - (y1 - v * (y1 - y0)) / 512];
};

function setUV(geo, fn) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = fn(p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "jam-jar";
  const tex = drawAtlas();

  // ---- glass body ----
  const glassPts = [
    [0.0, 0.0], [0.031, 0.0], [0.0345, 0.004], [R_GLASS, 0.010], [R_GLASS, 0.062],
    [0.0335, 0.069], [0.0305, 0.073], [0.0305, 0.077],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const glassGeo = new THREE.LatheGeometry(glassPts, SEG);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xc7e6dc, roughness: 0.06, metalness: 0.0,
    transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.name = "glass"; glass.renderOrder = 2;
  group.add(glass);

  // ---- jam, about two thirds full, dried crust on top ----
  const jamPts = [[0.0335, 0.007], [0.0335, 0.050], [0.015, 0.0488], [0.0, 0.0478]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const jamGeo = new THREE.LatheGeometry(jamPts, SEG);
  const jamUV = uvOf(JAM);
  setUV(jamGeo, (x, y, z, u) => {
    const r = Math.hypot(x, z);
    let v;
    if (y < 0.0495 && r > 0.03) v = 0.12 + ((y - 0.007) / 0.043) * 0.55; // side
    else v = 0.96; // top crust
    return jamUV(u, v);
  });
  const jamMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.0 });
  const jam = new THREE.Mesh(jamGeo, jamMat);
  jam.name = "jam";
  group.add(jam);

  // ---- paper label: front 150 degrees, torn corner, one lifting corner ----
  {
    const N = 12, span = (150 * Math.PI) / 180, yb = 0.017, yt = 0.056, R = 0.0358;
    const pos = [], uvs = [], idx = [];
    const lu = uvOf(LABEL);
    for (let i = 0; i <= N; i++) {
      const t = i / N, th = (t - 0.5) * span;
      for (let j = 0; j <= 1; j++) {
        let r = R, y = j ? yt : yb;
        if (i >= N - 1 && !j) y += i === N ? 0.022 : 0.009;      // torn bottom right
        if (i <= 1 && j) { r += i === 0 ? 0.0035 : 0.0012; }       // top left peeling
        if (i === 0 && j) y -= 0.003;
        pos.push(Math.sin(th) * r, y, Math.cos(th) * r);
        uvs.push(...lu(t, j));
      }
    }
    for (let i = 0; i < N; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    lg.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    lg.setIndex(idx);
    lg.computeVertexNormals();
    const labelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide });
    const label = new THREE.Mesh(lg, labelMat);
    label.name = "label";
    group.add(label);
  }

  // ---- metal lid (red enamel, rusty, dented) ----
  const lidMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.55 });
  {
    const pts = [[0.0335, 0.0760], [0.0335, 0.0776], [0.0322, 0.0788], [0.0322, 0.0886], [0.0302, 0.0905]]
      .map(([r, y]) => new THREE.Vector2(r, y));
    const sg = new THREE.LatheGeometry(pts, SEG);
    const su = uvOf(LIDSIDE);
    setUV(sg, (x, y, z, u, v) => su(u, v));
    const side = new THREE.Mesh(sg, lidMat);
    side.name = "lid-side";
    group.add(side);

    const cg = new THREE.LatheGeometry(
      [new THREE.Vector2(0.0302, 0.0905), new THREE.Vector2(0.0, 0.0890)], SEG);
    // push the middle off-centre for a dent
    const p = cg.attributes.position;
    for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 1e-6) { p.setX(i, 0.004); p.setZ(i, -0.003); }
    cg.computeVertexNormals();
    const tu = uvOf(LIDTOP);
    setUV(cg, (x, y, z) => tu(0.5 + x / 0.0604, 0.5 - z / 0.0604));
    const cap = new THREE.Mesh(cg, lidMat);
    cap.name = "lid-top";
    group.add(cap);
  }

  return group;
}
