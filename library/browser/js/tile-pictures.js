// Pictures on the tiles: a still of the model each tile stands for, from the same models as the picture (a
// probe's, or a test model). A gallery tile shows its saved thumbnail where there is one (js/thumbnails.js),
// with no 3D model built; otherwise, and on every version tile, the still is made on the fly. A tile with no
// model stays plain.
// - A version tile shows the version it would pick: the open version, with that one choice changed.
// - A gallery tile, in the main gallery, the search results or the full page's small gallery, shows the
//   object's first version.
//
// A still made on the fly waits until its tile is within half a screen of being seen, and they are made two at a
// time, so the page never builds every model at once: on a phone the experiment's 42 alone would take
// seconds and fetch megabytes (README, "Experiment models"). Each still is made once per page load and kept,
// for every tile that shows the same thing (the viewer keeps them by model; the experiment's, whose models
// never change, are also kept here by object, so a tile drawn again needn't wait for the screen).
//
// Only a tile that could get a still is watched for coming near the screen. A gallery tile whose object has no
// model at all, which is most of the library until its models are made, is left plain at once: the probes'
// list says so (js/models.js, mayHaveModel). Until 2026-12-09 every tile with no saved thumbnail was watched,
// about 1,700 in the gallery and as many in the small one, and the browser checked them all on every frame.
//
// The smallest tiles show the saved thumbnail's 256 px copy (2026-12-09, the owner's pick): the full page's small
// gallery, and the gallery and search results while the pictures are Small. At about 110 to 150 px, even on a
// sharp screen, it looks all but the same and weighs 40% as much. Medium and Large show the 512 px one; a change
// of size swaps the address of every saved picture already on the page (smallSize).
import { state } from './state.js';
import { objectById } from './catalog.js';
import { modelFor, mayHaveModel, withViewer } from './models.js';
import { savedThumbnail } from './thumbnails.js';

const FIRST = { variant: 0, damage: 0, look: 0 };
const latest = new WeakMap();   // tile → its last request, so an old one can't land after a new one
const made = new Map();         // key → the still being made or made (a promise of its address, or null)

// Gives every tile in this part of the page its picture.
export function pictureTiles(within) {
  if (!within) return;
  if (state.object) {
    // A version's strip scrolls sideways by itself, so each of its tiles finds its own scrolling box
    within.querySelectorAll('.version-tile[data-axis]').forEach(tile =>
      paint(tile, state.object, { ...state.version, [tile.dataset.axis]: +tile.dataset.choice }, scrollerOf));
  }
  // A gallery's tiles all scroll in one box: it is looked for once, by the first tile that has to be watched
  let box;
  const galleryBox = where => (box === undefined ? (box = scrollerOf(where)) : box);
  within.querySelectorAll('.tile[data-object], .small-tile[data-object]').forEach(tile =>
    paint(tile.querySelector('.tile-picture, .small-picture'), objectById(tile.dataset.object), FIRST, galleryBox, true));
}

// "boxOf" finds the box that scrolls the tile; "gallery" is a gallery's tile, which shows the object's saved
// thumbnail where there is one, and stays plain, unwatched, where the object has no model.
async function paint(where, object, version, boxOf, gallery = false) {
  if (!where || !object) return;
  const mine = {};
  latest.set(where, mine);
  const small = gallery && smallSize(where);
  let picture = gallery ? await savedThumbnail(object, small) : null;
  const saved = !!picture;
  if (!picture && (!gallery || await mayHaveModel(object))) picture = await stillOf(where, object, version, mine, boxOf);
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
  if (saved) still.dataset.saved = object.id;
  else delete still.dataset.saved;
}

// Whether a gallery tile is one of the smallest: the small gallery's always, the others while the pictures are Small
const smallSize = where => where.classList.contains('small-picture') || document.documentElement.dataset.tiles === 'small';
document.addEventListener('tiles-changed', () =>
  document.querySelectorAll('.tile-picture > .still[data-saved]').forEach(async still => {
    const picture = await savedThumbnail(objectById(still.dataset.saved), smallSize(still.parentElement));
    if (picture && still.getAttribute('src') !== picture) still.src = picture;
  }));

// The still for a tile, made once its tile is near the screen. Null when the tile has gone or been asked for
// something else first, or there is no model. An experiment's object, whose model never changes, keeps its
// still here, so a tile drawn again shows it at once; a library object's model can change for the same version
// (a tint chosen), so it is asked for again, and the viewer answers at once with a still it has made.
const SKIPPED = Symbol('skipped');
async function stillOf(where, object, version, mine, boxOf) {
  const kept = object.experiment ? `${object.id}|${version.look ?? 0}` : null;   // a pack model's looks differ
  for (;;) {
    if (kept && made.has(kept)) {
      const picture = await made.get(kept);
      if (picture !== SKIPPED) return done(where, mine, picture);
    }
    await nearScreen(where, boxOf);
    if (latest.get(where) !== mine || !where.isConnected) return done(where, mine, null);
    if (kept && made.has(kept)) continue;
    const turn = inTurn(async () => {
      if (!near.has(where)) return SKIPPED;   // scrolled away while it waited its turn: made when it comes back
      const model = await modelFor(object, version);
      return model.source ? withViewer(viewer => viewer.stillOf(model.source)) : null;
    });
    if (kept) {
      made.set(kept, turn);
      turn.then(picture => { if (picture === SKIPPED && made.get(kept) === turn) made.delete(kept); });
    }
    const picture = await turn;
    if (picture !== SKIPPED) return done(where, mine, picture);
  }
}
function done(where, mine, picture) {
  if (latest.get(where) !== mine) return null;   // a newer request has the tile, and its watching
  unwatch(where);
  return picture;
}

// ---- Near the screen: within half a screen of the part of the page that scrolls it (the gallery, the results, the
// small gallery), above or below.
const near = new WeakSet();
const waiting = new Map();      // tile → what to call once it is near
const watchers = new Map();     // the box that scrolls → its IntersectionObserver
const watching = new Map();     // tile → its watcher

function scrollerOf(element) {
  for (let box = element.parentElement; box && box !== document.body; box = box.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(box).overflowY + getComputedStyle(box).overflowX)) return box;
  }
  return null;
}

function nearScreen(where, boxOf) {
  if (near.has(where)) return Promise.resolve();
  return new Promise(done => {
    waiting.set(where, done);
    if (watching.has(where)) return;
    const root = boxOf(where);
    if (!watchers.has(root)) {
      watchers.set(root, new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return near.delete(target);
        near.add(target);
        waiting.get(target)?.();
        waiting.delete(target);
      }), { root, rootMargin: '50% 50%' }));
    }
    watching.set(where, watchers.get(root));
    watchers.get(root).observe(where);
  });
}

function unwatch(where) {
  watching.get(where)?.unobserve(where);
  watching.delete(where);
  near.delete(where);
}

// ---- Two at a time, with a breath between, so the page keeps scrolling while models are built. And none
// while a panel is on its way in (the peek sliding, a phone's sheet rising, the picture flying to the full
// page): a still builds a model and draws it, a moment in which the move would skip. The first of a visit also
// starts the stills' own small renderer.
const AT_ONCE = 2;
let busy = 0;
const queue = [];
let held = Promise.resolve();   // settles when nothing is moving
// No still starts until this settles (either way: a move cut short has ended too).
export function holdStills(until) {
  held = Promise.all([held, until.catch(() => {})]);
}
async function nothingMoving() {
  for (let seen; seen !== held;) await (seen = held);   // a move that started meanwhile is waited for too
}
// One still starts a frame, so two made in the same frame don't show as a skip on a slower computer (a still
// of a model already loaded is made at once: 40 to 70 ms each there). A page out of sight draws no frames: the
// timer stands in.
const aFrame = () => new Promise(done => {
  const late = setTimeout(done, 100);
  requestAnimationFrame(() => { clearTimeout(late); setTimeout(done, 0); });
});
let spaced = Promise.resolve();
const ownFrame = () => (spaced = spaced.then(aFrame));
function inTurn(work) {
  return new Promise(done => {
    queue.push(() => nothingMoving().then(ownFrame).then(work).catch(() => null).then(result => {
      done(result);
      busy--;
      setTimeout(next, 0);
    }));
    next();
  });
}
function next() {
  while (busy < AT_ONCE && queue.length) {
    busy++;
    queue.shift()();
  }
}
