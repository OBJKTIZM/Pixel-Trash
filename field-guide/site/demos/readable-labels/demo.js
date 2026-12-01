/* Readable labels: one oil drum with two labels, rendered as it would appear on a 1080-line screen at 2, 10 and 30 m. */
import * as THREE from "three";
import { contactPatch, el, makeBooth, sun } from "../../app/booth.js";
import { tarmac } from "../../examples/lib/b06-kit.js";
import { HEIGHT, RADIUS, READABLE, drumGeometry, drumMaterial, paintDrum } from "../../examples/lib/b06-drum.js";

const SCREEN = [1920, 1080], FOV = 60, FAR = [2, 10, 30], EYE = 1.6;
// Screen pixels per meter, for something facing the camera at this distance.
const perMeter = (d) => SCREEN[1] / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * d);

function makeScene(booth) {
  const scene = new THREE.Scene(), material = drumMaterial(el("canvas", { width: 4, height: 4 })), drum = new THREE.Mesh(drumGeometry(), material);
  scene.environment = booth.env;
  scene.environmentIntensity = 0.7;
  scene.background = new THREE.Color(0xb9bdbd);
  scene.fog = new THREE.Fog(0xb9bdbd, 30, 90);
  drum.castShadow = drum.receiveShadow = true;
  sun(scene, { span: 1.4, position: [-1.6, 3.2, 2.6], intensity: 1.9 });
  scene.add(drum, tarmac(160, { color: "#75736f" }), contactPatch(0.85, 0.85, 0.6));
  const camera = new THREE.PerspectiveCamera(FOV, SCREEN[0] / SCREEN[1], 0.1, 200), small = el("canvas"), v = new THREE.Vector3();
  return {
    paint(canvas) { material.map.dispose(); material.map.image = canvas; material.map.needsUpdate = true; },
    // The player stands d meters away and looks at the drum.
    stand(d) {
      camera.position.set(0, EYE, d);
      camera.lookAt(0, HEIGHT / 2, 0);
      camera.aspect = SCREEN[0] / SCREEN[1];
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
    },
    // Height on screen of the name's capitals, from where their top and bottom land in the frame.
    nameHeight(d, { y, cap }) {
      this.stand(d);
      const low = v.set(0, y, RADIUS).project(camera).y, high = v.set(0, y + cap, RADIUS).project(camera).y;
      return ((high - low) / 2) * SCREEN[1];
    },
    // Renders part of a 1920 × 1080 frame: w × h pixels around the label.
    frame(d, w, h) {
      this.stand(d);
      v.set(0, HEIGHT / 2, RADIUS).project(camera);
      const x = Math.round(((v.x + 1) / 2) * SCREEN[0] - w / 2), y = Math.round(((1 - v.y) / 2) * SCREEN[1] - h / 2);
      // Same numbers as setViewOffset(1920, 1080, x, y, w, h), whatever the shape of the crop.
      const top = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * camera.near, px = (2 * top) / SCREEN[1], left = -px * SCREEN[0] / 2;
      camera.projectionMatrix.makePerspective(left + x * px, left + (x + w) * px, top - y * px, top - (y + h) * px, camera.near, camera.far);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.aspect = w / h;                                // so the booth leaves the projection alone
      small.width = w; small.height = h;
      booth.shoot(scene, camera, small);
      return small;
    },
  };
}

// Draws a flat picture with the booth, so it can be zoomed like the other windows. It keeps its shape and fills what it can.
function makeFlat(booth, { sharp = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), map = new THREE.CanvasTexture(document.createElement("canvas"));
  map.colorSpace = THREE.SRGBColorSpace;
  if (sharp) { map.minFilter = map.magFilter = THREE.NearestFilter; map.generateMipmaps = false; }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  sheet.position.z = -1;
  scene.add(sheet);
  return {
    set(picture) { map.dispose(); map.image = picture; map.needsUpdate = true; },
    draw(c) {
      const k = (map.image.width / map.image.height) * (c.height / c.width);
      sheet.scale.set(Math.min(1, k), Math.min(1, 1 / k), 1);
      booth.shoot(scene, camera, c);
    },
  };
}

export default {
  title: "Readable labels",
  intro: "One oil drum, two labels, at three distances. Each true-size picture is cut from a 1920 × 1080 frame with a 60 degree view, one game pixel to one page pixel, and the enlarged copies show the same pixels.",
  about: "At game distance a label covers only a few pixels, so lettering size, contrast, style and amount of detail decide whether it can be read. Farther away the words become a mark, and a strong mark can still identify the item. The tools change these one at a time on the second label.",
  notes: "Contrast compares the name's two colors as painted, before light and dirt. There is no motion blur, sharpening or upscaling, and a screen with more lines would show more. Zooming in enlarges the same pixels.",
  tools: [
    { key: "big", label: "Second label: big name", type: "switch", value: false },
    { key: "contrast", label: "Second label: strong contrast", type: "switch", value: false },
    { key: "plain", label: "Second label: plain bold capitals", type: "switch", value: false },
    { key: "few", label: "Second label: less detail", type: "switch", value: false },
  ],
  start(state) {
    const booth = makeBooth(), shot = makeScene(booth), labels = [paintDrum(READABLE), paintDrum(state)];
    const tile = (k, d, i) => {
      const flat = makeFlat(booth, { sharp: true }), size = el("span", { textContent: i ? "Left: true size. Right: enlarged" : "True size" });
      return {
        label: `${d} m`, aspect: i ? 1.3 : 0.8,
        lines() {
          const cap = shot.nameHeight(d, labels[k]);
          return [el("span", {}, "Name is ", el("strong", { textContent: `${cap < 10 ? cap.toFixed(1) : Math.round(cap)} px` }), " tall"), size];
        },
        draw(c) {
          const sheet = el("canvas", { width: c.width, height: c.height }), k1 = Math.max(1, Math.round(c.width / (c.clientWidth || c.width))), x = sheet.getContext("2d");
          shot.paint(labels[k].canvas);
          x.imageSmoothingEnabled = false;
          const w = Math.floor(c.width / k1), h = Math.floor(c.height / k1);
          if (i === 0) {
            // A window too narrow for the label shows the frame shrunk, and says so.
            const fit = Math.min(1, w / 240);
            x.imageSmoothingEnabled = fit < 1;
            x.drawImage(shot.frame(d, Math.round(w / fit), Math.round(h / fit)), 0, 0, w * k1, h * k1);
            size.textContent = fit < 1 ? `Shrunk to ${Math.round(fit * 100)}% to fit` : "True size";
          } else {
            // A true-size strip on the left, and the same pixels enlarged by a whole number on the right.
            const strip = w < 200 ? 50 : 84, rest = w - strip, zoom = Math.max(1, Math.floor((w < 200 ? rest : rest * 0.92) / (0.57 * perMeter(d)))), fw = Math.ceil(rest / zoom) + 1, fh = Math.ceil(h / zoom) + 1;
            x.drawImage(shot.frame(d, strip, h), 0, 0, strip * k1, h * k1);
            x.save();
            x.beginPath(); x.rect(strip * k1, 0, rest * k1, h * k1); x.clip();
            x.drawImage(shot.frame(d, fw, fh), (strip + Math.round((rest - fw * zoom) / 2)) * k1, Math.round((h - fh * zoom) / 2) * k1, fw * zoom * k1, fh * zoom * k1);
            x.restore();
            x.fillStyle = "#fff"; x.fillRect((strip - 1) * k1, 0, 2 * k1, h * k1);
            size.textContent = `Left: true size. Right: ${zoom}×`;
          }
          flat.set(sheet);
          flat.draw(c);
        },
      };
    };
    const name = (k) => { const on = ["big", "contrast", "plain", "few"].filter((f) => state[f]).length; return !k ? "Readable" : on === 4 ? "Fussy, with all four fixes" : on ? `Fussy, with ${on} ${on > 1 ? "fixes" : "fix"}` : "Fussy"; };
    return {
      groups: [0, 1].map((k) => ({ title: () => `${name(k)}: name ${(labels[k].cap * 1000).toFixed(0)} mm tall, contrast ${labels[k].contrast.toFixed(1)} to 1`, windows: FAR.map((d, i) => tile(k, d, i)) })),
      update() { labels[1] = paintDrum(state); },
    };
  },
};
