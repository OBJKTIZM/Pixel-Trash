import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const RED = 0xb81c18;

function makeLabel() {
  const W = 1024, H = 366;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#b81c18";
  g.fillRect(0, 0, W, H);
  // speckle wear
  for (let i = 0; i < 900; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(60,0,0,0.12)" : "rgba(255,200,180,0.08)";
    g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 5, 2 + Math.random() * 3);
  }
  // yellow band top, black band bottom
  g.fillStyle = "#e8b920"; g.fillRect(0, 0, W, 26);
  g.fillStyle = "#1c1c1c"; g.fillRect(0, H - 22, W, 22);

  // front panel, centred at x = 512 (front, +Z)
  const fx = 512 - 240, fw = 480;
  g.fillStyle = "#f2efe4"; g.fillRect(fx, 48, fw, H - 96);
  g.strokeStyle = "#1c1c1c"; g.lineWidth = 5; g.strokeRect(fx, 48, fw, H - 96);
  // header
  g.fillStyle = "#b81c18"; g.fillRect(fx, 48, fw, 62);
  g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center";
  g.fillText("FIRE EXTINGUISHER", 512, 95, 270);
  // flame pictogram
  g.fillStyle = "#1c1c1c";
  g.beginPath();
  g.moveTo(512, 130); g.bezierCurveTo(560, 175, 575, 205, 545, 245);
  g.bezierCurveTo(535, 258, 490, 258, 480, 245);
  g.bezierCurveTo(455, 215, 480, 190, 495, 170);
  g.bezierCurveTo(497, 190, 505, 195, 512, 130);
  g.fill();
  g.fillStyle = "#e8b920";
  g.beginPath();
  g.moveTo(512, 195); g.bezierCurveTo(530, 215, 535, 232, 520, 246);
  g.bezierCurveTo(505, 252, 492, 240, 497, 226); g.bezierCurveTo(505, 232, 508, 220, 512, 195);
  g.fill();
  g.fillStyle = "#1c1c1c"; g.font = "bold 40px sans-serif";
  g.fillText("ABC DRY POWDER", 512, 290, 270);
  g.font = "bold 30px sans-serif"; g.fillText("6 kg   TYPE 6-A", 512, 322, 270);

  // back instruction panel, wraps the seam at x = 0 / 1024
  for (const ox of [0, W]) {
    g.fillStyle = "#f2efe4"; g.fillRect(ox - 130, 48, 260, H - 96);
    g.strokeStyle = "#1c1c1c"; g.lineWidth = 4; g.strokeRect(ox - 130, 48, 260, H - 96);
    g.fillStyle = "#1c1c1c"; g.font = "bold 34px sans-serif"; g.textAlign = "center";
    ["1 PULL PIN", "2 AIM LOW", "3 SQUEEZE", "4 SWEEP"].forEach((t, i) => g.fillText(t, ox, 105 + i * 62, 230));
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "fire extinguisher";

  const mats = {
    red: new THREE.MeshStandardMaterial({ color: RED, roughness: 0.45, metalness: 0.2 }),
    black: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.6, metalness: 0.3 }),
    metal: new THREE.MeshStandardMaterial({ color: 0xb8bbc0, roughness: 0.35, metalness: 0.85 }),
    white: new THREE.MeshStandardMaterial({ color: 0xeeece0, roughness: 0.5 }),
    green: new THREE.MeshStandardMaterial({ color: 0x2f9a3c, roughness: 0.5 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xe0b020, roughness: 0.5 }),
    label: new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeLabel(), roughness: 0.5, metalness: 0.1 }),
  };

  const buckets = {};
  function add(key, geo, pos = [0, 0, 0], rot = [0, 0, 0]) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
      new THREE.Vector3(1, 1, 1)
    );
    geo.applyMatrix4(m);
    (buckets[key] ||= []).push(geo);
  }

  // body: lathe profile (radius, height)
  const prof = [[0, 0.02], [0.058, 0.02], [0.072, 0.04], [0.075, 0.07], [0.075, 0.345],
    [0.069, 0.385], [0.048, 0.408], [0.03, 0.422], [0.027, 0.432]].map(([r, y]) => new THREE.Vector2(r, y));
  add("red", new THREE.LatheGeometry(prof, 16));
  // foot ring
  add("black", new THREE.CylinderGeometry(0.066, 0.07, 0.022, 16, 1, true), [0, 0.011, 0]);
  add("black", new THREE.CylinderGeometry(0.066, 0.066, 0.002, 16), [0, 0.001, 0]);

  // label sleeve (front at +Z: u = 0.5)
  add("label", new THREE.CylinderGeometry(0.0758, 0.0758, 0.2, 16, 1, true, Math.PI), [0, 0.2, 0]);
  // neck collar and valve body
  add("metal", new THREE.CylinderGeometry(0.03, 0.03, 0.012, 12), [0, 0.432, 0]);
  add("metal", new THREE.CylinderGeometry(0.034, 0.036, 0.034, 12), [0, 0.455, 0]);
  add("metal", new THREE.BoxGeometry(0.05, 0.02, 0.05), [0, 0.481, 0]);

  // fixed handle (top, runs back) and its supports
  add("black", new THREE.BoxGeometry(0.03, 0.012, 0.115), [0, 0.5, -0.03]);
  add("black", new THREE.BoxGeometry(0.03, 0.02, 0.014), [0, 0.49, 0.022]);
  // lever, hinged at front, rear end dips away from handle
  add("black", new THREE.BoxGeometry(0.028, 0.008, 0.13), [0, 0.476, -0.03], [-0.12, 0, 0]);
  // safety pin and ring
  add("metal", new THREE.CylinderGeometry(0.0028, 0.0028, 0.06, 5), [0.025, 0.486, -0.025], [0, 0, Math.PI / 2]);
  add("yellow", new THREE.TorusGeometry(0.016, 0.0028, 4, 10), [0.058, 0.486, -0.025], [0, Math.PI / 2, 0]);

  // pressure gauge on the front left of the valve
  add("black", new THREE.CylinderGeometry(0.02, 0.02, 0.016, 12), [-0.02, 0.458, 0.042], [Math.PI / 2, 0, 0]);
  add("white", new THREE.CircleGeometry(0.0165, 12), [-0.02, 0.458, 0.0505]);
  add("green", new THREE.CircleGeometry(0.0165, 4, Math.PI * 0.2, Math.PI * 0.4), [-0.02, 0.458, 0.0508]);
  add("black", new THREE.BoxGeometry(0.003, 0.014, 0.001), [-0.0195, 0.462, 0.0512], [0, 0, -0.25]);

  // hose out of the valve, round the front, nozzle clipped on the right
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.018, 0.452, 0.03),
    new THREE.Vector3(0.026, 0.452, 0.075),
    new THREE.Vector3(0.06, 0.425, 0.1),
    new THREE.Vector3(0.095, 0.37, 0.075),
    new THREE.Vector3(0.1, 0.31, 0.04),
    new THREE.Vector3(0.093, 0.28, 0.025),
  ]);
  add("black", new THREE.TubeGeometry(path, 22, 0.009, 6, false));
  add("metal", new THREE.CylinderGeometry(0.01, 0.01, 0.012, 6), [0.018, 0.452, 0.034], [Math.PI / 2, 0, 0]);
  // nozzle (flared horn) hanging below the hose
  add("black", new THREE.CylinderGeometry(0.011, 0.02, 0.07, 8, 1, true), [0.093, 0.245, 0.025]);
  // clip holding the nozzle to the body
  add("black", new THREE.BoxGeometry(0.022, 0.012, 0.03), [0.083, 0.3, 0.022]);

  for (const k of Object.keys(buckets)) {
    const mesh = new THREE.Mesh(mergeGeometries(buckets[k]), mats[k]);
    mesh.name = k;
    group.add(mesh);
  }
  return group;
}
