import * as THREE from "three";

// Car battery, worn out and left in the dirt. About 0.26 x 0.175 x 0.24 m.
// One 512 px atlas; every part maps into its own patch of it.
const S = 512;
// patches: [x, y, w, h] in canvas pixels
const P = {
  front: [0, 0, 256, 170],
  back: [0, 170, 256, 170],
  top: [0, 340, 256, 170],
  end: [256, 0, 170, 170],
  caps: [256, 175, 256, 40],
  plastic: [270, 230, 20, 20],
  lead: [300, 230, 20, 20],
  crust: [330, 230, 20, 20],
  cable: [360, 230, 20, 20],
  clamp: [390, 230, 20, 20],
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  g.fillStyle = "#2c2f31";
  g.fillRect(0, 0, S, S);

  const grime = (r, base, n, spread) => {
    const [x, y, w, h] = r;
    g.fillStyle = base;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const v = Math.floor(rnd() * spread);
      g.fillStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.12})`;
      g.fillRect(x + rnd() * w, y + rnd() * h, 2 + rnd() * 10, 1 + rnd() * 4);
    }
  };

  // --- front: the sticker, split by a crack
  grime(P.front, "#2d3032", 260, 90);
  let [fx, fy] = P.front;
  g.fillStyle = "#c28a2c";
  g.fillRect(fx + 16, fy + 26, 224, 112);
  g.fillStyle = "#1f1b16";
  g.fillRect(fx + 16, fy + 26, 224, 30);
  g.fillStyle = "#e3b250";
  g.font = "bold 24px sans-serif";
  g.textBaseline = "middle";
  g.fillText("NOVAVOLT", fx + 26, fy + 42);
  g.fillStyle = "#1f1b16";
  g.font = "bold 36px sans-serif";
  g.fillText("12V", fx + 26, fy + 80);
  g.font = "bold 16px sans-serif";
  g.fillText("60Ah  540A", fx + 96, fy + 74);
  g.font = "11px sans-serif";
  g.fillText("HEAVY DUTY  -  SEALED", fx + 24, fy + 100);
  g.fillRect(fx + 24, fy + 112, 150, 12); // barcode-ish
  g.fillStyle = "#c28a2c";
  for (let i = 0; i < 28; i++) g.fillRect(fx + 26 + i * 5.2, fy + 112, 1 + (i % 3), 12);
  // faded, peeled, stained sticker
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(60,40,20,${0.05 + rnd() * 0.15})`;
    g.fillRect(fx + 16 + rnd() * 224, fy + 26 + rnd() * 112, 3 + rnd() * 12, 2 + rnd() * 5);
  }
  g.fillStyle = "#2d3032"; // torn corner
  g.beginPath();
  g.moveTo(fx + 240, fy + 138);
  g.lineTo(fx + 196, fy + 138);
  g.lineTo(fx + 240, fy + 108);
  g.fill();
  // crack with acid crust and a rust streak
  g.strokeStyle = "#0c0c0c";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(fx + 150, fy + 4);
  g.lineTo(fx + 138, fy + 40);
  g.lineTo(fx + 158, fy + 80);
  g.lineTo(fx + 130, fy + 120);
  g.lineTo(fx + 140, fy + 168);
  g.stroke();
  g.strokeStyle = "#cfe3d6";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(fx + 152, fy + 4);
  g.lineTo(fx + 141, fy + 40);
  g.lineTo(fx + 160, fy + 80);
  g.stroke();
  g.fillStyle = "rgba(150,70,20,0.45)";
  g.fillRect(fx + 196, fy + 4, 14, 150);
  g.fillStyle = "rgba(200,225,210,0.5)";
  g.fillRect(fx + 118, fy + 130, 40, 20);
  g.fillStyle = "rgba(15,12,10,0.4)";
  g.fillRect(fx, fy + 150, 256, 20); // dirt along the bottom

  // --- back
  grime(P.back, "#2b2e30", 260, 90);
  const [bx, by] = P.back;
  g.fillStyle = "#b7b3a6";
  g.fillRect(bx + 140, by + 50, 100, 50);
  g.fillStyle = "#222";
  g.font = "bold 12px sans-serif";
  g.fillText("NOVAVOLT", bx + 148, by + 62);
  g.font = "10px sans-serif";
  g.fillText("B24-L  1187", bx + 148, by + 80);
  g.fillText("KEEP UPRIGHT", bx + 148, by + 92);
  g.fillStyle = "rgba(15,12,10,0.4)";
  g.fillRect(bx, by + 150, 256, 20);
  g.fillStyle = "rgba(150,70,20,0.35)";
  g.fillRect(bx + 40, by, 10, 120);

  // --- top (image top = back, image bottom = front)
  grime(P.top, "#34373a", 260, 110);
  const [tx, ty] = P.top;
  g.strokeStyle = "rgba(0,0,0,0.5)";
  g.lineWidth = 2;
  g.strokeRect(tx + 6, ty + 6, 244, 158);
  // crusty acid around both terminals
  const crustAt = (u, v, r) => {
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(${200 + rnd() * 40},${225 + rnd() * 25},${210 + rnd() * 20},${0.35 + rnd() * 0.4})`;
      const a = rnd() * 6.28, d = rnd() * r;
      g.fillRect(tx + u + Math.cos(a) * d, ty + v + Math.sin(a) * d, 3 + rnd() * 7, 3 + rnd() * 6);
    }
  };
  crustAt(38, 145, 22);
  crustAt(218, 145, 28);
  g.fillStyle = "#d9d2c2";
  g.font = "bold 22px sans-serif";
  g.textAlign = "center";
  g.fillText("-", tx + 38, ty + 114);
  g.fillText("+", tx + 218, ty + 114);
  g.textAlign = "left";
  g.fillStyle = "rgba(15,12,10,0.4)";
  g.fillRect(tx, ty, 256, 22);

  // --- ends
  grime(P.end, "#2b2e30", 200, 80);
  const [ex, ey] = P.end;
  g.strokeStyle = "rgba(0,0,0,0.45)";
  g.lineWidth = 3;
  g.strokeRect(ex + 14, ey + 14, 142, 142);
  g.fillStyle = "rgba(150,70,20,0.35)";
  g.fillRect(ex + 110, ey, 12, 90);
  g.fillStyle = "rgba(15,12,10,0.4)";
  g.fillRect(ex, ey + 148, 170, 22);

  // --- cell-cap strip: six caps
  const [cx, cy, cw, ch] = P.caps;
  g.fillStyle = "#1f2123";
  g.fillRect(cx, cy, cw, ch);
  for (let i = 0; i < 6; i++) {
    const px = cx + 21 + i * 43;
    g.fillStyle = "#4a4e51";
    g.beginPath();
    g.arc(px, cy + 20, 14, 0, 6.28);
    g.fill();
    g.fillStyle = "#15171a";
    g.beginPath();
    g.arc(px, cy + 20, 9, 0, 6.28);
    g.fill();
    g.fillStyle = "#4a4e51";
    g.fillRect(px - 8, cy + 18, 16, 4);
  }
  g.fillStyle = "rgba(200,225,210,0.45)";
  g.fillRect(cx + 150, cy + 6, 30, 10);

  // --- swatches
  grime(P.plastic, "#26282a", 30, 70);
  grime(P.lead, "#7e8184", 40, 200);
  g.fillStyle = "rgba(255,255,255,0.25)";
  g.fillRect(P.lead[0], P.lead[1], 6, 20);
  grime(P.crust, "#a9c9b8", 50, 255);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(60,150,150,${0.3 + rnd() * 0.4})`;
    g.fillRect(P.crust[0] + rnd() * 18, P.crust[1] + rnd() * 18, 4, 4);
  }
  grime(P.cable, "#15151a", 20, 60);
  grime(P.clamp, "#6d6962", 50, 160);
  g.fillStyle = "rgba(140,70,25,0.5)";
  g.fillRect(P.clamp[0], P.clamp[1] + 10, 20, 10);

  return c;
}

// Move a geometry's 0..1 uvs into a patch of the atlas (one inset px against bleeding).
function toPatch(geo, rect, faceRects) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const r = faceRects ? faceRects[Math.floor(i / 4)] : rect;
    const [x, y, w, h] = r;
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x + 1 + u * (w - 2)) / S, 1 - (y + 1 + (1 - v) * (h - 2)) / S);
  }
  return geo;
}

function box(w, h, d, x, y, z, rect, faceRects) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return toPatch(g, rect, faceRects);
}

export default function make() {
  const tex = new THREE.CanvasTexture(drawTexture());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.0 });
  const metal = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "car battery";

  const add = (geo, mat, name) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
    return m;
  };

  const L = 0.26, D = 0.174;
  const P_ = P.plastic;
  // face order: +x, -x, +y, -y, +z, -z
  const plinth = box(0.268, 0.02, 0.182, 0, 0.01, 0, P_);
  add(plinth, plastic, "plinth");

  const body = box(L, 0.17, D, 0, 0.105, 0, null, [P.end, P.end, P.top, P_, P.front, P.back]);
  add(body, plastic, "case");

  const lid = box(0.248, 0.012, 0.162, 0, 0.196, 0, null, [P_, P_, P.top, P_, P_, P_]);
  add(lid, plastic, "lid");

  const strip = box(0.2, 0.008, 0.034, 0, 0.206, 0, null, [P_, P_, P.caps, P_, P_, P_]);
  add(strip, plastic, "cell caps");

  // terminals: tapered 8-sided posts, positive a little fatter. The bottom cap is dropped.
  const post = (rt, rb, h, x, z) => {
    const g = new THREE.CylinderGeometry(rt, rb, h, 8, 1, false);
    const keep = 18 + 17; // torso + top cap vertices; the bottom cap is dropped
    for (const k of ["position", "normal", "uv"]) {
      const a = g.attributes[k];
      g.setAttribute(k, new THREE.BufferAttribute(a.array.slice(0, keep * a.itemSize), a.itemSize));
    }
    g.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, 8 * 6 + 8 * 3), 1));
    g.clearGroups();
    g.translate(x, 0.202 + h / 2, z);
    return toPatch(g, P.lead);
  };
  add(post(0.0085, 0.0105, 0.026, -0.088, 0.058), metal, "negative terminal");
  add(post(0.0097, 0.012, 0.03, 0.088, 0.058), metal, "positive terminal");

  // acid crust: flattened rough blobs around each post base
  const crust = (r, x, z, sx) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.scale(sx, 0.4, sx * 0.95);
    g.rotateY(0.5);
    g.translate(x, 0.204, z);
    return toPatch(g, P.crust);
  };
  add(crust(0.0135, -0.088, 0.058, 1.15), plastic, "crust negative");
  add(crust(0.017, 0.088, 0.058, 1.2), plastic, "crust positive");

  // loose cable clamp on the positive post; the cable runs over the end and hangs down it
  add(box(0.03, 0.013, 0.026, 0.088, 0.212, 0.058, P.clamp), metal, "clamp");
  add(box(0.06, 0.011, 0.011, 0.118, 0.211, 0.058, P.cable), plastic, "cable top");
  const hang = box(0.011, 0.09, 0.011, 0, -0.045, 0, P.cable);
  hang.rotateZ(-0.18);
  hang.translate(0.141, 0.214, 0.058);
  add(hang, plastic, "cable hanging");

  // carry handle: a bridge near the back of the lid
  const hz = -0.06;
  add(box(0.014, 0.024, 0.014, -0.058, 0.214, hz, P_), plastic, "handle post a");
  add(box(0.014, 0.024, 0.014, 0.058, 0.214, hz, P_), plastic, "handle post b");
  add(box(0.136, 0.014, 0.016, 0, 0.233, hz, P_), plastic, "handle bar");

  // lift so the group sits on the ground; the origin is under the middle
  return group;
}
