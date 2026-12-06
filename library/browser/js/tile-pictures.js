// Pictures on the tiles: a still of the model each tile stands for, from the same models as the picture (a
// probe's, or a test model). A gallery tile shows its saved thumbnail where there is one (js/thumbnails.js),
// with no 3D model built; otherwise, and on every version tile, the still is made on the fly. A tile with no
// model stays plain.
// - A version tile shows the version it would pick: the open version, with that one choice changed.
// - A gallery tile, in the main gallery, the search results or the full page's small gallery, shows the
//   object's first version.
import { state } from './state.js';
import { objectById } from './catalog.js';
import { modelFor, withViewer } from './models.js';
import { savedThumbnail } from './thumbnails.js';

const FIRST = { variant: 0, damage: 0, look: 0 };
const latest = new WeakMap();   // tile → its last request, so an old one can't land after a new one

// Gives every tile in this part of the page its picture.
export function pictureTiles(within) {
  if (!within) return;
  if (state.object) {
    within.querySelectorAll('.version-tile[data-axis]').forEach(tile =>
      paint(tile, state.object, { ...state.version, [tile.dataset.axis]: +tile.dataset.choice }));
  }
  within.querySelectorAll('.tile[data-object], .small-tile[data-object]').forEach(tile =>
    paint(tile.querySelector('.tile-picture, .small-picture'), objectById(tile.dataset.object), FIRST, true));
}

async function paint(where, object, version, saved = false) {
  if (!where || !object) return;
  const mine = {};
  latest.set(where, mine);
  let picture = saved ? await savedThumbnail(object) : null;
  if (!picture) {
    const model = await modelFor(object, version);
    picture = model.source ? await withViewer(viewer => viewer.stillOf(model.source)) : null;
  }
  if (latest.get(where) !== mine) return;
  let still = where.querySelector(':scope > .still');
  if (!picture) {
    still?.remove();
    return;
  }
  if (!still) {
    still = Object.assign(document.createElement('img'), { className: 'still', alt: '', draggable: false, loading: 'lazy' });   // a saved one loads once its tile is near the screen
    where.prepend(still);
  }
  if (still.getAttribute('src') !== picture) still.src = picture;
}
