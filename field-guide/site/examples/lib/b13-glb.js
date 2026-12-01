/* Shared by the b13 cards: reads the real GLB files byte by byte, with no loader in between, so every number comes from the file. */
export const ASSETS = new URL("../../../assets/", import.meta.url).href;
export const num = (v) => Math.round(v).toLocaleString("en-US");
export const kb = (n) => `${n < 10240 ? (n / 1024).toFixed(1) : Math.round(n / 1024).toLocaleString("en-US")} KB`;
export const onPhone = () => matchMedia("(max-width:700px)").matches;
export const frame = () => new Promise((r) => setTimeout(r));

// id, name, file, longest side in cm that the item should have (a guess, not a spec).
export const MODELS = [
  ["can", "Drinks can", "test/a-drinks-can", [10, 17]],
  ["crushed", "Crushed can", "test/a-drinks-can-crushed", [3, 14]],
  ["parcel", "Parcel", "test/b-parcel", [20, 60]],
  ["packet", "Crisp packet", "test/c-crisp-packet", [14, 24]],
  ["bear", "Teddy bear", "test/d-teddy-bear", [20, 45]],
  ["aerosol", "Aerosol can", "test/e-aerosol-can", [15, 24]],
  ["jar", "Jam jar", "test/f-jam-jar", [9, 15]],
  ["tin", "Tin can", "extra/tin-can_01", [8, 13]],
  ["cig", "Cigarette packet", "extra/cigarette-packet_01", [8, 9.5]],
  ["cereal", "Cereal box", "extra/cereal-box_01", [25, 36]],
  ["milk", "Milk carton", "extra/milk-carton_01", [17, 26]],
  ["egg", "Egg carton", "extra/egg-carton_01", [15, 32]],
  ["pizza", "Pizza box", "extra/pizza-box", [24, 46]],
  ["cup", "Coffee cup", "extra/coffee-cup_01", [8, 17]],
  ["glass", "Glass bottle", "extra/glass-bottle_02", [20, 34]],
  ["plastic", "Plastic bottle", "extra/plastic-bottle_01", [18, 36]],
  ["spray", "Spray bottle", "extra/spray-bottle_01", [20, 32]],
  ["paint", "Paint tin", "extra/paint-tin_02", [10, 24]],
  ["mug", "Broken mug", "extra/broken-mug_02", [8, 13]],
  ["shoe", "Old shoe", "extra/old-shoe_01", [24, 34]],
  ["paper", "Newspaper", "extra/newspaper", [18, 42]],
  ["bag", "Rubbish bag", "extra/rubbish-bag_01", [45, 95]],
  ["tyre", "Tire", "extra/tyre", [55, 70]],
  ["chair", "Garden chair", "extra/garden-chair", [75, 115]],
  ["trolley", "Shopping trolley", "extra/shopping-trolley", [85, 115]],
  ["tv", "Television", "extra/television", [40, 95]],
  ["drum", "Oil drum", "extra/oil-drum", [80, 95]],
  ["packet2", "Crisp packet 2", "extra/crisp-packet_02", [14, 24]],
  ["aerosol2", "Aerosol can 2", "extra/aerosol-can_02", [15, 24]],
  ["aerosol3", "Aerosol can 3", "extra/aerosol-can_03", [15, 24]],
  ["aerosol4", "Aerosol can 4", "extra/aerosol-can_04", [15, 24]],
  ["aerosol5", "Aerosol can 5", "extra/aerosol-can_05", [15, 24]],
].map(([id, name, file, cm]) => ({ id, name, file: `${file}.glb`, cm, url: `${ASSETS}${file}.glb` }));
export const model = (id) => MODELS.find((m) => m.id === id);

const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

/* { bytes, json, prims: [{ pos, nrm, uv, index, material, double }], images: [{ mime, w, h, bytes }] }
   Every file here has its nodes at the origin, unturned. `moved` counts nodes that don't. */
export function parseGlb(buffer) {
  const view = new DataView(buffer), head = view.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, head))), start = 28 + head;
  const read = (i) => {
    if (i === undefined) return null;
    const a = json.accessors[i], v = json.bufferViews[a.bufferView], n = WIDE[a.type], T = TYPES[a.componentType], step = v.byteStride || n * T.BYTES_PER_ELEMENT, at = start + (v.byteOffset || 0) + (a.byteOffset || 0);
    const out = new T(a.count * n);
    for (let k = 0; k < a.count; k++) out.set(new T(buffer.slice(at + k * step, at + k * step + n * T.BYTES_PER_ELEMENT)), k * n);
    return out;
  };
  const prims = json.meshes.flatMap((m) => m.primitives.map((p) => {
    const pos = read(p.attributes.POSITION), raw = read(p.indices), material = json.materials?.[p.material] ?? {};
    return { pos, nrm: read(p.attributes.NORMAL), uv: read(p.attributes.TEXCOORD_0), index: raw ? Uint32Array.from(raw) : Uint32Array.from({ length: pos.length / 3 }, (_, i) => i), material, materialIndex: p.material, rawIndex: raw };
  }));
  const images = (json.images ?? []).map((im) => {
    const v = json.bufferViews[im.bufferView], bytes = new Uint8Array(buffer, start + (v.byteOffset || 0), v.byteLength).slice(), d = new DataView(bytes.buffer);
    const png = bytes[0] === 0x89;
    return { mime: im.mimeType, bytes, w: png ? d.getUint32(16) : 0, h: png ? d.getUint32(20) : 0 };
  });
  const moved = (json.nodes ?? []).filter((n) => n.matrix || n.translation || n.rotation || n.scale).length;
  return { bytes: new Uint8Array(buffer), json, prims, images, moved };
}
const kept = new Map();
export function readGlb(url) {
  if (!kept.has(url)) kept.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Couldn't read ${url}`); return r.arrayBuffer(); }).then(parseGlb).catch((e) => { kept.delete(url); throw e; }));
  return kept.get(url);
}
// All primitives as one list of positions, normals and triangles.
export function joined({ prims }) {
  let nv = 0, ni = 0;
  for (const p of prims) { nv += p.pos.length / 3; ni += p.index.length; }
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), index = new Uint32Array(ni), part = new Uint16Array(ni / 3);
  let v = 0, i = 0;
  prims.forEach((p, k) => {
    pos.set(p.pos, v * 3);
    if (p.nrm) nrm.set(p.nrm, v * 3);
    part.fill(k, i / 3, (i + p.index.length) / 3);
    for (const q of p.index) index[i++] = q + v;
    v += p.pos.length / 3;
  });
  return { pos, nrm, index, part };
}
export function bounds(pos) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { const k = i % 3; if (pos[i] < lo[k]) lo[k] = pos[i]; if (pos[i] > hi[k]) hi[k] = pos[i]; }
  return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
}

// Draws an embedded picture and returns its pixels.
export async function pixelsOf(image) {
  const bmp = await createImageBitmap(new Blob([image.bytes], { type: image.mime }), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const c = new OffscreenCanvas(bmp.width, bmp.height), x = c.getContext("2d", { willReadFrequently: true });
  x.drawImage(bmp, 0, 0);
  bmp.close();
  return x.getImageData(0, 0, c.width, c.height);
}
export async function packSize(bytes, format = "gzip") {
  return (await packed(bytes, format)).byteLength;
}
export async function packed(bytes, format = "gzip") {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream(format))).arrayBuffer());
}
