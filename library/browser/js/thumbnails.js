// Saved thumbnails (map part 6, proposed 2026-12-05): a picture of each object's default version, saved so
// the gallery shows pictures without building any 3D model. Until model files exist, they are drawn from the
// probes' builds and kept in thumbs/ under the export's names, with thumbs/index.json saying which is
// whose. thumbnails.mjs, beside this folder's server, makes them and makes them again when a probe's build
// or the spec changes.
// - thumbnailOf(id): draws one, for that script: a 512 px square WebP, see-through, from the hero angle.
// - savedThumbnail(object, small): the saved one's address, for the gallery (js/tile-pictures.js), or null. Small
//   asks for its 256 px copy (thumbs/256/, made from the 512 px one by thumbnails.mjs, 2026-12-09, the owner's
//   pick), for the smallest tiles; the 512 px one where there is no copy.
import { objectById } from './catalog.js';
import { modelFor, withViewer } from './models.js';
import { exportName } from './export.js';
import { savedThumbs } from './search.js';

export const DEFAULT_VERSION = { variant: 0, damage: 0, look: 0, state: null };

export async function thumbnailOf(id) {
  const object = objectById(id);
  if (!object) return null;
  const version = { object, ...DEFAULT_VERSION };
  const model = await modelFor(object, version);
  if (!model.source) return null;
  const data = await withViewer(viewer => viewer.stillOf(model.source, 'image/webp'));
  return data ? { file: exportName(object, version).replace(/\.glb$/, '.webp'), data } : null;
}

let index = null;
const savedIndex = () => (index ??= savedThumbs.then(found => found || {}));

export async function savedThumbnail(object, small = false) {
  const entry = (await savedIndex()).objects?.[object.id];
  if (!entry) return null;
  return new URL(`thumbs/${small && entry.small ? `${SMALL}/` : ''}${entry.file}`, document.baseURI).href;
}

// The small copy's size, and its folder's name in thumbs/: thumbnails.mjs reads it from here
export const SMALL = 256;

// A 512 px saved thumbnail made small, for thumbnails.mjs: a WebP at the same quality as the stills
export async function smallCopyOf(file) {
  const answer = await fetch(new URL(`thumbs/${file}`, document.baseURI), { cache: 'no-store' });
  if (!answer.ok) return null;
  const picture = await createImageBitmap(await answer.blob());
  const canvas = new OffscreenCanvas(SMALL, SMALL), drawer = canvas.getContext('2d');
  drawer.imageSmoothingQuality = 'high';
  drawer.drawImage(picture, 0, 0, SMALL, SMALL);
  const blob = await canvas.convertToBlob({ type: 'image/webp', quality: .9 });
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
