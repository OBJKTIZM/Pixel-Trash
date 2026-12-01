/* Grayscale value check: five items in color and as luminance, before and after two of them are given different light and dark. */
import * as THREE from "three";
import { contactPatch, el, makeBooth, sun } from "../../app/booth.js";
import { canvasOf, contrast, luminance, pct, readable, toByte, toLinear } from "../../examples/lib/b14-kit.js";
import { AT, NAMES, buildSet } from "../../examples/lib/b14-values.js";
import { brickMaterial, floorOf, wallOf } from "../../examples/lib/b14-yard.js";

const SIZE = [948, 500];       // the picture that is measured, in pixels
const WALLS = { green: "#6f9a70", pale: "#d8d4c6", dark: "#45484c" }, VERSIONS = [["first", "First version"], ["fixed", "Fixed version"]];

function makeScene(booth, version) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 12), items = buildSet(version), brick = brickMaterial("white");
  scene.environment = booth.env; scene.environmentIntensity = 0.6;
  const wall = wallOf(brick, 3.4, 1.8, -0.17), floor = floorOf("asphalt", 3.4, 1.6, { z: 0.62, tint: 0xd8d2c8 });
  scene.add(wall, floor, ...items);
  const light = sun(scene, { intensity: 2.1, span: 0.55, position: [-0.5, 1.1, 1.7], mapSize: 2048 });
  light.shadow.normalBias = 0.002; light.shadow.radius = 5;
  items.forEach((it, i) => { const p = contactPatch(0.15, 0.13, 0.6); p.position.set(AT[i], 0.001, 0); scene.add(p); it.userData.patch = p; });
  scene.updateMatrixWorld(true);
  const boxes = items.map((it) => new THREE.Box3().setFromObject(it, true)), corner = new THREE.Vector3();
  let view = null;        // the zoomed part of the window just drawn
  scene.onAfterRender = (r, s, cam) => { if (cam === camera) view = cam.view?.enabled ? { ...cam.view } : null; };
  return {
    scene, items, camera,
    paint(color) { brick.color.set(color); },
    aim(aspect, look) {
      const half = Math.tan((camera.fov * Math.PI) / 360), d = Math.max(0.135 / half, 0.375 / (half * aspect)) + 0.06;
      camera.position.set(Math.sin(look.yaw) * Math.cos(look.pitch) * d, 0.112 + Math.sin(look.pitch) * d, Math.cos(look.yaw) * Math.cos(look.pitch) * d);
      camera.lookAt(0, 0.112, 0); camera.aspect = aspect; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    draw(canvas) { booth.shoot(scene, camera, canvas); },
    // Where an item's foot is in a window, zoomed or not, as fractions.
    foot(i) {
      let left = 1, right = 0, low = 0;
      for (let k = 0; k < 8; k++) { corner.set(...[0, 1, 2].map((n) => boxes[i][k >> n & 1 ? "max" : "min"].getComponent(n))).project(camera); const x = corner.x / 2 + 0.5; left = Math.min(left, x); right = Math.max(right, x); low = Math.max(low, 0.5 - corner.y / 2); }
      const x = (left + right) / 2;
      return view ? [(x * view.fullWidth - view.offsetX) / view.width, (low * view.fullHeight - view.offsetY) / view.height] : [x, low];
    },
    // Which item and which part of its label each pixel shows: red is base, green is mark, blue holds the item's number.
    ids(canvas) {
      const keep = [], bg = scene.background, env = scene.environment;
      wall.visible = floor.visible = false;
      items.forEach((it, i) => { it.userData.patch.visible = false; it.traverse((o) => { if (!o.isMesh) return; keep.push([o, o.material]); o.material = new THREE.MeshBasicMaterial({ map: o.userData.ids ?? null, color: o.userData.ids ? 0xffffff : 0, toneMapped: false }); o.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <colorspace_fragment>", `gl_FragColor = vec4(step(.5, gl_FragColor.r), step(.5, gl_FragColor.g), ${((i + 1) * 40 / 255).toFixed(6)}, 1.);`); }; o.material.customProgramCacheKey = () => `b14-id-${i}`; }); });
      booth.shoot(scene, camera, canvas);
      for (const [o, m] of keep) { o.material.map = null; o.material.dispose(); o.material = m; }
      for (const it of items) it.userData.patch.visible = true;
      wall.visible = floor.visible = true; scene.background = bg; scene.environment = env;
    },
  };
}

/* Everything here is read from the finished picture.
   label  contrast between the average luminance of a label's base and of its mark
   edge   share of the item's outline where 3 pixels inside and 3 pixels outside differ by at least `need` */
function measure(picture, idCanvas, need) {
  const w = picture.width, h = picture.height, p = readable(picture).getImageData(0, 0, w, h).data, d = readable(idCanvas).getImageData(0, 0, w, h).data, n = NAMES.length;
  const sums = Array.from({ length: n }, () => ({ base: [0, 0], mark: [0, 0], x: [w, 0], y: 0, edge: 0, clear: 0 })), owner = new Uint8Array(w * h), lum = new Float32Array(w * h), add = (s, v) => { s[0] += v; s[1]++; };
  for (let i = 0; i < w * h; i++) {
    const k = i * 4, l = (lum[i] = luminance(p[k], p[k + 1], p[k + 2])), id = d[k + 2] / 40, q = Math.round(id);
    if (!d[k + 3]) continue;
    if (d[k + 3] < 250 || Math.abs(id - q) > 0.06 || !q || q > n) { owner[i] = 99; continue; }
    owner[i] = q;
    const s = sums[q - 1], x = i % w;
    s.x[0] = Math.min(s.x[0], x); s.x[1] = Math.max(s.x[1], x); s.y = Math.max(s.y, Math.floor(i / w));
    if (d[k] > 250 && d[k + 1] < 5) add(s.base, l); else if (d[k + 1] > 250 && d[k] < 5) add(s.mark, l);
  }
  // Average of a 3 × 3 patch, so one speck on the ground doesn't count
  const patch = (x, y) => { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += lum[(y + b) * w + x + a]; return s / 9; };
  for (let y = 5; y < h - 5; y++) for (let x = 5; x < w - 5; x++) {
    const o = owner[y * w + x];
    if (!o || o === 99) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = owner[(y + b) * w + x + a];
      if (next === o || owner[(y + 4 * b) * w + x + 4 * a] || owner[(y - 3 * b) * w + x - 3 * a] !== o) continue;
      sums[o - 1].edge++;
      if (contrast(patch(x - 3 * a, y - 3 * b), patch(x + 4 * a, y + 4 * b)) >= need) sums[o - 1].clear++;
      break;
    }
  }
  const mean = ([s, c]) => (c ? s / c : 0);
  return sums.map((s) => ({ label: contrast(mean(s.base), mean(s.mark)), edge: s.edge ? s.clear / s.edge : 0, x: (s.x[0] + s.x[1]) / 2 / w, y: s.y / h }));
}
function toGray(from, to) {
  const x = from.width, y = from.height, img = readable(from).getImageData(0, 0, x, y), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const g = toByte(0.2126 * toLinear[d[i]] + 0.7152 * toLinear[d[i + 1]] + 0.0722 * toLinear[d[i + 2]]); d[i] = d[i + 1] = d[i + 2] = g; }
  to.getContext("2d").putImageData(img, 0, 0);
}
const ratio = (v) => `${v.toFixed(2)}:1`;


export default {
  title: "Grayscale value check",
  intro: "Five items in color on the left and as luminance alone on the right. Below them is a second version, where two items keep their hues but change light and dark. The tags are the measured contrast of each label's mark.",
  about: "Bad light, distance and color blindness can all take color away, so items should still read by light and dark. Two hues that look far apart can be almost equally light, and then a mark vanishes in gray. Contrast with the background matters too, and an item can land on any ground.",
  notes: `Luminance is worked out per pixel from linear light (0.2126 red, 0.7152 green, 0.0722 blue) and shown as gray. A ratio is (lighter + 0.05) / (darker + 0.05), from the average of all a label's pixels in a ${SIZE[0]} × ${SIZE[1]} picture of this view. Outline clear: the share of an item's outline where the two sides reach the contrast needed. It passes at 50%. Only the soda can and the laundry bottle change between versions.`,
  tools: [
    { key: "need", label: "Contrast needed", type: "slider", min: 1.1, max: 3, step: 0.1, value: 1.5, format: (v) => `${v.toFixed(1)}:1` },
    { key: "wall", label: "Wall", type: "choice", value: "green", options: [["green", "Green"], ["pale", "Pale"], ["dark", "Dark"]] },
    { key: "tags", label: "Tags", type: "switch", value: true },
  ],
  start(state, kit) {
    const booth = makeBooth(), sets = VERSIONS.map(([v]) => makeScene(booth, v)), look = { yaw: 0, pitch: 0.12 }, plain = canvasOf(...SIZE), ids = canvasOf(...SIZE), kept = [null, null];
    const clear = (r) => Math.round(r.edge * 100) >= 50, strong = (r) => Number(r.label.toFixed(2)) >= state.need;
    // Measured again only when the view, the wall or the limit changed.
    function measured(k) {
      const key = [look.yaw, look.pitch, state.wall, state.need].join();
      if (kept[k]?.key !== key) {
        const s = sets[k];
        s.paint(WALLS[state.wall]);
        s.aim(SIZE[0] / SIZE[1], look);
        s.draw(plain);
        s.ids(ids);
        kept[k] = { key, list: measure(plain, ids, state.need) };
        kit.refresh();
      }
      return kept[k].list;
    }
    function draw(canvas, k, gray) {
      const s = sets[k], list = measured(k), x = gray ? readable(canvas) : canvas.getContext("2d");
      s.paint(WALLS[state.wall]);
      s.aim(canvas.width / canvas.height, look);
      s.draw(canvas);
      if (!gray) return;
      toGray(canvas, canvas);
      const dpr = Math.min(2, devicePixelRatio || 1), narrow = canvas.clientWidth < 300;
      if (!state.tags || canvas.clientHeight < 110) return;
      list.forEach((r, i) => {
        const [fx, fy] = s.foot(i), size = Math.max(10 * dpr, Math.round(Math.min(canvas.height * 0.066, canvas.width * 0.036, 22 * dpr))), X = fx * canvas.width, Y = Math.min(canvas.height - size, fy * canvas.height + size * (narrow && i % 2 ? 2.7 : 1.1)), t = ratio(r.label);
        if (fx < 0 || fx > 1) return;
        x.font = `700 ${size}px "IBM Plex Sans", Arial`;
        const wide = x.measureText(t).width + size;
        x.fillStyle = strong(r) ? "#14592c" : "#8f2413"; x.beginPath(); x.roundRect(X - wide / 2, Y - size * 0.75, wide, size * 1.5, size); x.fill();
        x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, X, Y + 1);
      });
    }
    const row = ([, title], k) => ({
      title: () => { const n = measured(k).filter((r) => !strong(r)).length; return [el("span", { textContent: title }), el("span", { className: `state ${n ? "no" : "ok"}`, textContent: n ? `${n} of ${NAMES.length} marks under ${state.need.toFixed(1)}:1` : "Every mark passes" })]; },
      windows: [["in color", false], ["luminance only", true]].map(([what, gray]) => ({ label: `${title}, ${what}`, aspect: 1.6, draw: (c) => draw(c, k, gray) })),
    });
    const word = (text, ok) => (ok ? `${text} pass` : { mark: `${text} fail` });
    return {
      groups: VERSIONS.map(row), look,
      turn(dx, dy) { look.yaw = Math.max(-0.45, Math.min(0.45, look.yaw - dx)); look.pitch = Math.max(0.02, Math.min(0.5, look.pitch + dy)); },
      numbers() {
        const both = [measured(0), measured(1)];
        return [["Outline clear", "First, fixed"], ...NAMES.map((n, i) => [n, both.map((l) => `${pct(l[i].edge)} ${clear(l[i]) ? "pass" : "fail"}`).join(", ")])];
      },
      table: () => ({ head: ["Measured", "Mark on label, first", "Mark on label, fixed", "Outline clear, first", "Outline clear, fixed"], rows: NAMES.map((n, i) => { const a = measured(0)[i], b = measured(1)[i]; return [n, word(ratio(a.label), strong(a)), word(ratio(b.label), strong(b)), word(pct(a.edge), clear(a)), word(pct(b.edge), clear(b))]; }) }),
    };
  },
};
