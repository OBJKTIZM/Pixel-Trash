// Searching. The search box sits in the top left corner. A query sets the list aside: the gallery shows the
// matches in one grid, best first, and the left panel lists them by name. Pointing at a name or a picture
// lights both. Closing the search goes back to the list and gallery as you left them.
import { groups, objectById, escapeHtml } from './catalog.js';
import { state, list, el, searching } from './state.js';
import { clamp, ease, approach, glide } from './util.js';
import { search, probesKnown } from './search.js';
import { resetList } from './group-list.js';
import { forgetLinks, showLinksNow } from './category-links.js';
import { renderGallery, leaveBrowsing, cancelRender, tileHtml, tileFor } from './gallery.js';
import { openObject, closeObject, markSelected } from './object.js';
import { renderFull } from './full-page.js';
import { writeAddress } from './route.js';
import { pictureTiles } from './tile-pictures.js';
import { passes, filtering, filterShowing } from './filters.js';

const input = el.searchInput, clear = el.searchClear;
const view = el.gallery, panel = el.matches, names = el.matchNames;

export const matchedObjects = () => state.search.matches.map(match => match.object);


// ---- Running a search

export function runSearch() {
  const wasSearching = searching();
  state.search = search(input.value);
  if (state.search && filtering()) state.search = { ...state.search, matches: state.search.matches.filter(match => passes(match.object)) };   // only what the filters leave
  state.hits = state.search ? new Map(state.search.matches.map(match => [match.object, match])) : null;

  clear.hidden = !input.value;
  el.app.classList.toggle('searching', searching());
  if (state.object && !state.fullOpen) closeObject(true);   // with its tools open the object stays open
  if (!state.group) state.group = groups[0];

  // The gallery is built again.
  view.innerHTML = '';
  view.classList.remove('browsing');
  forgetLinks();
  cancelRender();
  if (searching()) {
    renderGallery();
    if (!wasSearching) view.scrollTo({ top: 0, behavior: 'instant' });
  } else {
    // Not searching: the list and gallery, as they were before the search.
    resetList(state.group);
    renderGallery();
    showLinksNow();
  }
  if (state.fullOpen) {
    state.openTile = tileFor(state.object);
    markSelected();
    renderFull();
  }
}

// Which objects have a probe model is known a moment after the page opens: a search already showing is run
// again if that changes what it finds ("probe" in the address)
const idsOf = found => found?.matches.map(match => match.object.id).join() ?? '';
probesKnown.then(() => {
  if (searching() && idsOf(search(input.value)) !== idsOf(state.search)) runSearch();
});

// Put a query in the box and search for it.
export function setQuery(text) {
  input.value = text;
  runSearch();
  fitQuery();
}

// The results: one grid titled “Found”, with the count on the right as in the gallery.
export function renderResults() {
  const found = matchedObjects();
  // Nothing found is the same page: the title is rewritten, and the grid is empty
  const title = found.length ? 'Found' : 'Nothing found';
  view.innerHTML = `<div class="results"><section class="category"><h2>${title}<small>${found.length}</small></h2><div class="tile-grid">${found.map(object => tileHtml(object)).join('')}</div></section></div>`;
  if (!state.hits.size) {
    fillNames();
    writeAddress();
    return;
  }
  pictureTiles(view);
  fillNames();
  leaveBrowsing();
  forgetLinks(true);
  writeAddress();
  view.scrollTo({ top: 0, behavior: 'instant' });
  followNames();
}


// ---- The matches by name, in the left panel

let namesGoal = null, namesAt = 0;   // where the names are gliding to, and where they are (null: at rest)

function fillNames() {
  names.innerHTML = matchedObjects().map(object => `<button data-object="${object.id}"${state.object === object ? ' class="current"' : ''}>${escapeHtml(object.name)}</button>`).join('');
  panel.scrollTop = namesAt = 0;
  namesGoal = null;
  panel.style.setProperty('--top-fade', '0px');
}

// The names scroll along with the grid, in step: as far through the names as the grid is through the
// pictures, so both start and end together. They glide there, so nothing jumps; while the mouse is on them
// they stay put.
export function followNames() {
  if (!searching() || panel.matches(':hover')) return;
  const room = view.scrollHeight - view.clientHeight;
  const through = room > 0 ? clamp(view.scrollTop / room) : 0;
  if (namesGoal === null) namesAt = panel.scrollTop;   // start from where the names are, in case they were scrolled by hand
  namesGoal = through * Math.max(0, panel.scrollHeight - panel.clientHeight);
}

export function tickNames(dt) {
  if (namesGoal === null) return;
  if (!searching() || panel.matches(':hover')) {
    namesGoal = null;
    return;
  }
  namesAt = approach(namesAt, namesGoal, dt, 14, .5);
  panel.scrollTop = namesAt;
  if (namesAt === namesGoal) namesGoal = null;
}

// Pointing at a name or a picture lights both.
function light(objectId) {
  view.querySelectorAll('.tile.hot').forEach(tile => tile.classList.remove('hot'));
  names.querySelectorAll('.hot').forEach(name => name.classList.remove('hot'));
  if (!objectId || !searching()) return;
  view.querySelector(`.tile[data-object="${objectId}"]`)?.classList.add('hot');
  names.querySelector(`[data-object="${objectId}"]`)?.classList.add('hot');
}

view.addEventListener('pointerover', e => { if (searching()) light(e.target.closest('.tile')?.dataset.object); });
view.addEventListener('pointerleave', () => light(null));

// Pointing at a name whose picture is out of sight brings the picture into view, after a moment, so
// sweeping down the list doesn't throw the grid about.
let showTimer = 0;
panel.addEventListener('pointerover', e => {
  if (!searching()) return;
  const objectId = e.target.closest('[data-object]')?.dataset.object;
  light(objectId);
  clearTimeout(showTimer);
  if (!objectId) return;
  showTimer = setTimeout(() => {
    const tile = view.querySelector(`.tile[data-object="${objectId}"]`);
    if (!tile) return;
    const top = view.scrollTop, bottom = top + view.clientHeight;
    const y = tile.offsetTop, height = tile.offsetHeight;
    if (y < top || y + height > bottom) view.scrollTo({ top: y + height / 2 - view.clientHeight / 2, behavior: glide() });
  }, 120);
});

panel.addEventListener('pointerleave', () => {
  clearTimeout(showTimer);
  light(null);
});

panel.addEventListener('click', e => {
  const name = e.target.closest('[data-object]');
  if (!name) return;
  const object = objectById(name.dataset.object);
  openObject(object, tileFor(object));
});

// A fade at the top of the names, once scrolled
panel.addEventListener('scroll', () => panel.style.setProperty('--top-fade', Math.min(48, panel.scrollTop) + 'px'), { passive: true });


// ---- The search box

input.addEventListener('input', () => {
  runSearch();
  fitQuery();
});

clear.addEventListener('click', () => {
  setQuery('');
  input.focus();
});

// Pointed at with a mouse, the search takes the typing as if clicked (the owner's ask, 2026-12-08). Left
// empty, clicked or not, it closes when the pointer goes, and hands the typing back.
let typingBefore = null;   // what had the typing before the search was pointed at
el.search.addEventListener('pointerenter', e => {
  if (e.pointerType !== 'mouse' || document.activeElement === input) return;
  typingBefore = document.activeElement || document.body;
  input.focus({ preventScroll: true });
});
el.search.addEventListener('pointerleave', e => {
  const before = typingBefore;
  typingBefore = null;
  if (e.pointerType !== 'mouse' || input.value || document.activeElement !== input) return;
  if (before && before !== document.body && before.isConnected) before.focus({ preventScroll: true });
  else input.blur();
});

input.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const best = state.search?.matches[0]?.object;
    if (best) {
      input.blur();
      openObject(best);
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    if (input.value) setQuery('');
    else input.blur();
  }
});

// The search gives way as the list wakes, gone before the words reach it; while there is a query, or with an
// object's tools open (the list gone), it stays.
let boxOpacity = 1, wordOpacity = 1;
export function tickSearchBox() {
  const opacity = input.value || state.fullOpen ? 1 : 1 - ease(Math.min(1, list.wake * 2.5));
  // So does the word Filter, unless filters are on or its panel is open
  const filterOpacity = filterShowing() ? 1 : opacity;
  if (filterOpacity !== wordOpacity) {
    wordOpacity = filterOpacity;
    el.filter.style.opacity = filterOpacity.toFixed(3);
    el.filter.style.pointerEvents = filterOpacity < .5 ? 'none' : '';
  }
  if (opacity === boxOpacity) return;
  boxOpacity = opacity;
  for (const corner of [el.search, el.pageSettings]) {   // the settings in the bottom corner give way with it
    corner.style.opacity = opacity.toFixed(3);
    corner.style.pointerEvents = opacity < .5 ? 'none' : '';
  }
}

// The query shrinks to fit the column. The ✕ keeps its size.
const ruler = document.createElement('span');
ruler.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre';
document.body.appendChild(ruler);

export function fitQuery() {
  input.style.fontSize = '';
  const style = getComputedStyle(input);
  for (const property of ['fontFamily', 'fontWeight', 'fontSize', 'letterSpacing']) ruler.style[property] = style[property];
  ruler.textContent = input.value || input.placeholder;
  const needed = ruler.offsetWidth + 6, room = input.clientWidth;
  if (needed > room) {
    const size = Math.max(16, parseFloat(style.fontSize) * room / needed);
    input.style.fontSize = size + 'px';
  }
}
