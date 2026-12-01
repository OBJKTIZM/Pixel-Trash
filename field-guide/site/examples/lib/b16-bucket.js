/* A 12 liter bucket, exported the way the specs ask: meters, Y up, pivot at the bottom center, tangents, and color, ORM and normal maps.
   The shape and paint come from b08-bucket. Textures are 512 pixels, the right way up, with v running down as glTF asks. */
import * as THREE from "three";
import { computeMikkTSpaceTangents, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import * as MikkTSpace from "three/addons/libs/mikktspace.module.js";
import { bucketGeometry, bucketMaps } from "./b08-bucket.js";
import { toByte, toLinear } from "./b14-kit.js";
import { canvasOf } from "./b16-kit.js";
import { makeGlb } from "./b16-glb.js";

export const MAP = 512, TINT = [0.62, 0.075, 0.05];      // linear color of the plastic
export const mikk = (g) => computeMikkTSpaceTangents(g, MikkTSpace);
export function bucketShape() {
  let g = bucketGeometry();
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const b = new THREE.Box3().setFromBufferAttribute(g.attributes.position);
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  g = mergeVertices(mikk(g));
  return g;
}
function shrink(c) { const o = canvasOf(MAP), x = o.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, MAP, MAP); return o; }
function colorMap({ color, mask }) {
  const out = shrink(color), x = out.getContext("2d"), img = x.getImageData(0, 0, MAP, MAP), m = shrink(mask).getContext("2d").getImageData(0, 0, MAP, MAP).data;
  for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) img.data[i + k] = toByte(toLinear[img.data[i + k]] * (1 + (TINT[k] - 1) * (m[i] / 255)));
  x.putImageData(img, 0, 0);
  return out;
}
let kept = null;
// { glb, maps: { color, orm, normal } canvases, geometry }. Made once.
export const loadBucket = () => (kept ??= (async () => {
  const src = bucketMaps(), maps = { color: colorMap(src), orm: shrink(src.orm), normal: shrink(src.normal) }, geometry = bucketShape();
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const orm = tex(maps.orm), material = new THREE.MeshStandardMaterial({ map: tex(maps.color, true), roughnessMap: orm, metalnessMap: orm, normalMap: tex(maps.normal), roughness: 1, metalness: 1, side: THREE.DoubleSide, name: "bucket" });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "bucket-12l";
  const glb = await makeGlb(mesh);
  for (const t of [material.map, orm, material.normalMap]) t.dispose();
  material.dispose();
  return { glb, maps, geometry };
})().catch((e) => { kept = null; throw e; }));
