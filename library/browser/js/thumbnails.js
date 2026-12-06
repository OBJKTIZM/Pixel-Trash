// Saved thumbnails (map part 6, proposed 2026-12-05): a picture of each object's default version, saved so
// the gallery shows pictures without building any 3D model. Until model files exist, they are drawn from the
// probes' builds and kept in thumbs/ under the export's names, with thumbs/index.json saying which is
// whose. thumbnails.mjs, beside this folder's server, makes them and makes them again when a probe's build
// or the spec changes.
// - thumbnailOf(id): draws one, for that script: a 512 px square WebP, see-through, from the hero angle.
// - savedThumbnail(object): the saved one's address, for the gallery (js/tile-pictures.js), or null.
import { objectById } from './catalog.js';
import { modelFor, withViewer } from './models.js';
import { exportName } from './export.js';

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
const savedIndex = () => (index ??= fetch(new URL('thumbs/index.json', document.baseURI), { cache: 'no-store' })
  .then(answer => (answer.ok ? answer.json() : {}))
  .catch(() => ({})));

export async function savedThumbnail(object) {
  const entry = (await savedIndex()).objects?.[object.id];
  return entry ? new URL(`thumbs/${entry.file}`, document.baseURI).href : null;
}
