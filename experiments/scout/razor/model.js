import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Double-edge safety razor, lying on its side, head toward +X, top cap up.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  // Region A (0..256 x 0..256): worn chrome for head parts.
  // Region B (256..512 x 0..256): blade steel, dark and rusty.
  // Region C (0..512 x 256..512): handle, tarnished knurled chrome.
  const metal = (x, y, w, h, base, rustAmt, vertical) => {
    g.fillStyle = base; g.fillRect(x, y, w, h);
    // brushed streaks
    for (let i = 0; i < 260; i++) {
      const l = 20 + r() * 80, a = r() * 0.18;
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      if (vertical) g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, l);
      else g.fillRect(x + r() * w, y + r() * h, l, 1 + r() * 2);
    }
    // rust patches
    for (let i = 0; i < rustAmt; i++) {
      const px = x + r() * w, py = y + r() * h, rad = 4 + r() * 22;
      const gr = g.createRadialGradient(px, py, 0, px, py, rad);
      const col = r() < 0.25 ? "150,78,32" : r() < 0.5 ? "105,56,28" : "70,48,36";
      gr.addColorStop(0, `rgba(${col},0.85)`);
      gr.addColorStop(0.6, `rgba(${col},0.4)`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr; g.beginPath(); g.rect(x, y, w, h); g.save(); g.clip();
      g.fillRect(px - rad, py - rad, rad * 2, rad * 2); g.restore();
    }
    // pits
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(40,25,15,${0.3 + r() * 0.5})`;
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  };
  metal(0, 0, 256, 256, "#a09f98", 60, false);
  metal(256, 0, 256, 256, "#85847f", 60, false);
  // blade: sharp edge highlight bands at top and bottom of region B
  g.fillStyle = "#a8a8a2"; g.fillRect(256, 0, 256, 20); g.fillRect(256, 236, 256, 20);
  g.fillStyle = "rgba(110,50,22,0.8)"; g.fillRect(256, 0, 256, 6);
  // blade slots (dark)
  g.fillStyle = "#2c2a28";
  g.fillRect(330, 100, 110, 22);
  g.beginPath(); g.arc(330, 111, 11, 0, 7); g.arc(440, 111, 11, 0, 7); g.fill();
  // handle: tarnished chrome, long axis along u(around) horizontal, v along
  metal(0, 256, 512, 256, "#968f86", 120, true);
  // knurl bands
  for (let i = 0; i < 512; i += 8) {
    g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(i, 256, 2, 256);
  }
  // grime at ends
  const gg = g.createLinearGradient(0, 256, 0, 512);
  gg.addColorStop(0, "rgba(60,35,18,0.55)"); gg.addColorStop(0.2, "rgba(60,35,18,0)");
  gg.addColorStop(0.8, "rgba(60,35,18,0)"); gg.addColorStop(1, "rgba(50,28,14,0.55)");
  g.fillStyle = gg; g.fillRect(0, 256, 512, 256);
  // make seams invisible: nothing else
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// map a geometry's 0..1 uvs into a region of the atlas (canvas y down -> v up)
function region(geo, x0, y0, x1, y1) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x0 + u * (x1 - x0)) / 512, 1 - (y0 + (1 - v) * (y1 - y0)) / 512);
  }
  return geo;
}

export default function make() {
  const parts = [];
  const AY = 0.0058; // handle axis height

  // Handle: lathe, 8 sides, knurled rings and swelling toward the head
  const prof = [
    [0.0, -0.052], [0.0050, -0.052], [0.0062, -0.047], [0.0046, -0.040],
    [0.0062, -0.034], [0.0046, -0.028], [0.0060, -0.021], [0.0050, 0.000], [0.0062, 0.018], [0.0040, 0.036],
  ].map(([r, x]) => new THREE.Vector2(r, x));
  let handle = new THREE.LatheGeometry(prof, 8);
  handle.rotateZ(-Math.PI / 2);
  handle.rotateX(Math.PI / 8);
  handle.translate(0, AY, 0);
  handle = handle.toNonIndexed();
  parts.push(region(handle, 0, 260, 512, 508));

  // Neck: thin tube from handle to head
  let neck = new THREE.CylinderGeometry(0.0028, 0.0034, 0.016, 6, 1, true);
  neck.rotateZ(-Math.PI / 2);
  neck.translate(0.043, AY, 0);
  parts.push(region(neck.toNonIndexed(), 0, 0, 256, 256));

  // Baseplate with guard bar: flat plate, slightly wider than the cap
  let base = new THREE.BoxGeometry(0.032, 0.0030, 0.044);
  base.translate(0.058, AY - 0.0030, 0);
  parts.push(region(base, 0, 0, 256, 256));

  // Blade: thin steel sheet, long edges stick out beyond the cap
  let blade = new THREE.BoxGeometry(0.0265, 0.0008, 0.0435);
  blade.translate(0.058, AY - 0.0006, 0);
  parts.push(region(blade, 256, 0, 512, 256));

  // Top cap: rounded bar along Z, flattened octagon section
  let cap = new THREE.CylinderGeometry(1, 1, 0.044, 8, 1, false);
  cap.rotateX(Math.PI / 2);
  cap.rotateZ(Math.PI / 8);
  cap.scale(0.0088, 0.0040, 1);
  cap.translate(0.058, AY + 0.0030, 0);
  parts.push(region(cap.toNonIndexed(), 0, 0, 256, 256));

  // Stud: the screw top poking through the cap
  let knob = new THREE.CylinderGeometry(0.0028, 0.0034, 0.0045, 6);
  knob.translate(0.058, AY + 0.0075, 0);
  parts.push(region(knob.toNonIndexed(), 0, 0, 256, 256));

  // the head got knocked askew: turn everything past the handle a few degrees
  const bend = new THREE.Matrix4().makeTranslation(0.036, 0, 0)
    .multiply(new THREE.Matrix4().makeRotationY(0.1))
    .multiply(new THREE.Matrix4().makeTranslation(-0.036, 0, 0));
  for (let i = 1; i < parts.length; i++) parts[i].applyMatrix4(bend);

  const geo = mergeGeometries(parts.map((p) => {
    const q = p.index ? p.toNonIndexed() : p;
    q.deleteAttribute("normal");
    q.computeVertexNormals();
    return q;
  }));

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), metalness: 0.55, roughness: 0.55,
  });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  // center along X so origin is under the middle
  const box = new THREE.Box3().setFromObject(group);
  mesh.position.x = -(box.min.x + box.max.x) / 2;
  mesh.position.y = -box.min.y;
  return group;
}
