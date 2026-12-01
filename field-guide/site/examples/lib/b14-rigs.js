/* Three outdoor lighting rigs for one small item: noon, dusk and night. Each has its own sky, which also lights the
   scene and is reflected in it, a low brick wall, a paved floor and houses behind. Light is in arbitrary units that are
   the same in all three. Real daylight is far brighter than a street at night: the gap here is compressed. */
import * as THREE from "three";
import { contactPatch, disposeScene } from "./pilotb-booth.js";
import { brickMaterial, floorOf, wallOf } from "./b14-yard.js";

const V = (...a) => new THREE.Vector3(...a);
export const RIGS = [
  { id: "noon", name: "Noon", sky: [["#b9cfe8", 2.0], ["#8fb3e0", 1.9], ["#5d8ccd", 1.6]], ground: ["#8a8478", 1.2], env: 0.62,
    sun: { from: V(0.55, 1.6, 0.75), color: 0xfff3e0, power: 5.6 }, glow: null },
  { id: "dusk", name: "Dusk", sky: [["#f2a66a", 1.15], ["#b98aa0", 0.62], ["#56689c", 0.42]], ground: ["#4c464c", 0.3], env: 0.8,
    sun: { from: V(-1.5, 0.4, 0.16), color: 0xffa263, power: 1.9 }, glow: { at: V(-0.85, 0.05, -0.75), color: "#ffc07a", power: 2.6, wide: 0.5 } },
  { id: "night", name: "Night", sky: [["#2c3040", 0.07], ["#1a2136", 0.045], ["#0c1224", 0.025]], ground: ["#151414", 0.012], env: 1.1,
    sun: { from: V(-0.7, 1.2, -0.6), color: 0x9db4e8, power: 0.05 }, lamp: { at: V(0.75, 1.25, 0.3), color: 0xffb066, power: 1.9 }, glow: { at: V(0.5, 0.02, -1), color: "#8a5a30", power: 0.12, wide: 0.6 } },
];
function dome(rig, radius) {
  const g = new THREE.SphereGeometry(radius, 48, 32), p = g.attributes.position, out = [], c = new THREE.Color(), d = V();
  const stops = rig.sky.map(([hex, k]) => new THREE.Color(hex).multiplyScalar(k)), low = new THREE.Color(rig.ground[0]).multiplyScalar(rig.ground[1]), glow = rig.glow && new THREE.Color(rig.glow.color).multiplyScalar(rig.glow.power);
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    if (d.y < -0.02) c.copy(low);
    else if (d.y < 0.22) c.copy(stops[0]).lerp(stops[1], Math.max(0, d.y) / 0.22);
    else c.copy(stops[1]).lerp(stops[2], Math.min(1, (d.y - 0.22) / 0.5));
    if (glow && d.y > -0.05) { const a = d.angleTo(rig.glow.at.clone().normalize()) / rig.glow.wide; const k = Math.exp(-a * a * 2); c.r += glow.r * k; c.g += glow.g * k; c.b += glow.b * k; }
    out.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(out, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}
function houses(night) {
  const g = new THREE.Group(), walls = [0x9a8f80, 0x8a6a58, 0xa39a8c, 0x7d7468].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 })), roof = new THREE.MeshStandardMaterial({ color: 0x4a3a36, roughness: 0.9 });
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb765).multiplyScalar(0.35) }), glass = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.15 });
  const put = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  let x = -15.5;
  [5, 6.4, 4.6, 5.6, 6.2, 4.8].forEach((w, i) => {
    const h = [3.4, 3.1, 3.6, 3.2, 3.5, 3.1][i], rise = 1.9, z = -44 + (i % 2) * 2;
    put(new THREE.BoxGeometry(w, h, 5), walls[i % 4], x + w / 2, h / 2, z);
    // Alternate gables toward and across the street
    const across = i % 2 === 0, s = new THREE.Shape([[-(across ? 2.8 : w / 2 + 0.25), 0], [across ? 2.8 : w / 2 + 0.25, 0], [0, rise]].map((q) => new THREE.Vector2(...q))), top = put(new THREE.ExtrudeGeometry(s, { depth: across ? w + 0.5 : 5.4, bevelEnabled: false }), across ? roof : walls[i % 4], x + w / 2, h, z);
    if (across) { top.rotation.y = Math.PI / 2; top.position.x = x - 0.25; } else { top.position.z = z - 2.7; for (const k of [1, -1]) { const len = Math.hypot(w / 2 + 0.4, rise + 0.25), slab = put(new THREE.BoxGeometry(len, 0.16, 5.6), roof, x + w / 2 + (k * (w / 2 + 0.35)) / 2, h + rise / 2 + 0.02, z); slab.rotation.z = -k * Math.atan2(rise, w / 2 + 0.25); } }
    put(new THREE.BoxGeometry(0.7, 1.5, 0.7), walls[1], x + w * 0.78, h + rise * 0.8, z - 0.6);
    for (const [k, at] of [[0, 0.24], [1, 0.72]]) put(new THREE.PlaneGeometry(0.9, 1.1), night && (i * 2 + k) % 3 !== 0 ? lit : glass, x + w * at, h * 0.68, z + 2.51);
    x += w + 0.5;
  });
  return g;
}

export function makeRig(booth, rig) {
  const scene = new THREE.Scene(), spot = new THREE.Group(), camera = new THREE.PerspectiveCamera(26, 1, 0.02, 120), pmrem = new THREE.PMREMGenerator(booth.renderer);
  const skyScene = new THREE.Scene(), sky1 = dome(rig, 20);
  skyScene.add(sky1);
  const env = pmrem.fromScene(skyScene, 0, 0.1, 100);
  pmrem.dispose();
  const sky = dome(rig, 90);
  scene.environment = env.texture; scene.environmentIntensity = rig.env;
  const brick = brickMaterial("red"), wall = wallOf(brick, 12, 0.32, -2.2), cope = new THREE.Mesh(new THREE.BoxGeometry(12, 0.045, 0.16), new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.9 })), floor = floorOf("asphalt", 12, 7, { z: 0.9, tint: 0xe4dccf });
  cope.position.set(0, 0.342, -2.23); cope.castShadow = cope.receiveShadow = true; wall.castShadow = true;
  scene.add(sky, wall, cope, floor, houses(rig.id === "night"), spot);
  const light = new THREE.DirectionalLight(rig.sun.color, rig.sun.power);
  scene.add(light, light.target);
  light.castShadow = rig.id !== "night"; light.shadow.mapSize.set(2048, 2048); light.shadow.radius = 1.5;
  let lamp = null;
  if (rig.lamp) { lamp = new THREE.SpotLight(rig.lamp.color, rig.lamp.power, 0, 0.42, 1, 2); lamp.position.copy(rig.lamp.at); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 1.5; lamp.shadow.camera.near = 0.5; lamp.shadow.camera.far = 3.5; scene.add(lamp, lamp.target); const far = new THREE.PointLight(rig.lamp.color, 0.5, 0, 2); far.position.set(-0.9, 1, -1.3); scene.add(far); }
  let view = { reach: 0.1, rise: 0.1 }, patch = null, object = null;
  const set = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); };
  return {
    scene, spot, rig,
    show(next) {                       // next shares geometry and materials with the kept model: it is only taken out, never freed here
      if (object) spot.remove(object);
      if (patch) { scene.remove(patch); patch.geometry.dispose(); patch.material.map.dispose(); patch.material.dispose(); }
      object = next; set(next);
      spot.rotation.y = 0; spot.add(next); spot.updateMatrixWorld(true);
      const size = new THREE.Box3().setFromObject(next, true).getSize(V());
      view = { reach: Math.hypot(size.x, size.z) / 2, rise: size.y / 2 };
      patch = contactPatch(Math.max(size.x, size.z) * 1.35, Math.max(size.x, size.z) * 1.35, 0.6); patch.position.y = 0.0015; scene.add(patch);
      const span = Math.max(view.reach * 2, size.y) * 1.5 + 0.25;
      light.position.copy(rig.sun.from).multiplyScalar(2).add(V(0, size.y / 2, 0)); light.target.position.set(0, size.y / 2, -0.1);
      Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.05, far: 9 }); light.shadow.camera.updateProjectionMatrix(); light.shadow.normalBias = 0.002; light.shadow.bias = -0.0003;
      if (lamp) { lamp.target.position.set(0, size.y * 0.4, 0); lamp.shadow.normalBias = 0.006; lamp.shadow.bias = -0.003; }
    },
    aim(w, h, look) {
      const half = Math.tan((camera.fov * Math.PI) / 360), aspect = w / h, pad = 1.5, d = Math.max((view.rise * pad) / half, (view.reach * pad) / (half * aspect)) + view.reach * 0.5, y = view.rise * 1.3;
      spot.rotation.y = look.yaw;
      camera.position.set(0, y + Math.sin(look.pitch) * d, Math.cos(look.pitch) * d);
      camera.lookAt(0, y, 0); camera.aspect = aspect; camera.near = d / 30; camera.far = 120; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    draw(canvas, exposure, w = canvas.width, h = canvas.height) { const r = booth.renderer, keep = r.toneMappingExposure; r.toneMappingExposure = exposure; booth.shoot(scene, camera, canvas, w, h); r.toneMappingExposure = keep; },
    // Only the item, for its outline
    mask(canvas, w, h) {
      const flat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), hidden = scene.children.filter((c) => c !== spot && c.visible);
      for (const c of hidden) c.visible = false;
      scene.overrideMaterial = flat; booth.shoot(scene, camera, canvas, w, h); scene.overrideMaterial = null; flat.dispose();
      for (const c of hidden) c.visible = true;
    },
    /* How bright the item would be if it were plain mid gray, before exposure: average linear luminance of its pixels. */
    level() {
      const r = booth.renderer, N = 64, t = new THREE.WebGLRenderTarget(N, N, { type: THREE.FloatType }), keep = [], hidden = scene.children.filter((c) => c !== spot && !c.isLight && c.visible && c !== light.target), card = new THREE.MeshStandardMaterial({ color: new THREE.Color().setRGB(0.18, 0.18, 0.18), roughness: 1, side: THREE.DoubleSide });
      object.traverse((o) => { if (o.isMesh) { keep.push([o, o.material]); o.material = card; } });
      for (const c of hidden) c.visible = false;
      this.aim(N, N, { yaw: 0.5, pitch: 0.2 });
      const tone = r.toneMapping, sc = r.getScissorTest();
      r.toneMapping = THREE.NoToneMapping; r.setScissorTest(false);
      r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(scene, camera);
      const px = new Float32Array(N * N * 4); r.readRenderTargetPixels(t, 0, 0, N, N, px);
      r.setRenderTarget(null); r.toneMapping = tone; r.setScissorTest(sc);
      for (const c of hidden) c.visible = true;
      for (const [o, m] of keep) o.material = m;
      card.dispose(); t.dispose();
      let s = 0, n = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 0.99) { s += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; n++; }
      return n ? s / n : 0;
    },
    free() { if (object) spot.remove(object); disposeScene(scene); disposeScene(skyScene); env.dispose(); },
  };
}
