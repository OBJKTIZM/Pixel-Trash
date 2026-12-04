// One object, open. First as a peek: a panel on the right, beside the gallery, which narrows and stays put
// so you can compare. Another tile swaps it; the open tile again, the ✕, Esc or the browser's back close it.
// The peek shows the name, the picture, and the versions as small squares. Everything else is on the full page.
import { escapeHtml } from './catalog.js';
import { state, el, searching } from './state.js';
import { mod, glide, afterPaint } from './util.js';
import { specOf, AXES, versionText } from './specs.js';
import { goToGroup } from './group-list.js';
import { renderGallery, cancelRender, tileFor, objectsInView, holdPlace, isBrowsing } from './gallery.js';
import { openFull, closeFull, renderFull, versionPicked } from './full-page.js';
import { back, writeAddress, enterObjectStep } from './route.js';

const peek = el.peek, view = el.gallery;

// Drawn, so their lines stay thin at any size
export const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg>';
const ICON_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3V21M3 12H21"/></svg>';   // a plus, its arms as long as the ✕'s strokes look
const ICON_FOLD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9L12 15L18 9"/></svg>';    // points down to hide, up to show

// Whether the peek's version squares are folded away. The choice holds from object to object, and from visit to visit.
const FOLD_KEY = 'pt-peek-min';
let versionsFolded = false;
try { versionsFolded = localStorage.getItem(FOLD_KEY) === '1'; } catch (e) {}


// ---- Opening and closing

export function openObject(object, tile) {
  if (!object) return;
  const previous = state.object, stayFull = state.fullOpen;

  // An object from another group: the gallery goes to its group first.
  if (!searching() && object.group !== state.group) {
    if (previous) closeObject(true);
    state.group = object.group;
    goToGroup(object.group, true);
    state.category = object.category;
    cancelRender();
    renderGallery();
  }

  state.object = object;
  state.category = object.category;
  state.openTile = tile || tileFor(object);
  enterObjectStep();   // one step in the browser's history, so its back button, or a swipe, closes it
  writeAddress();
  if (state.version?.object !== object) state.version = { object, variant: 0, damage: 0, look: 0 };

  showPeek(previous);
  markSelected();
  if (stayFull && !state.fullOpen) openFull(true);   // stepping on the full page stays on it
  else if (state.fullOpen) renderFull();
}

// The gallery stays where it is; the panel slides in beside it. With one open already, only its contents swap.
function showPeek(previous) {
  const fill = () => {
    peek.innerHTML = peekHtml(state.object);
    peek.scrollTop = 0;
    fitName();
  };
  if (previous && peek.classList.contains('open')) {
    peek.classList.add('swapping');
    setTimeout(() => {
      fill();
      afterPaint(() => peek.classList.remove('swapping'));
    }, 140);
  } else {
    fill();
    peek.classList.add('open');
    // Once the panel is in, the gallery narrows beside it, once, and the chosen tile is brought into view.
    setTimeout(() => {
      if (!state.object || !peek.classList.contains('open')) return;
      makeRoom();
      if (!searching()) holdPlace();
      state.openTile?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }, 380);
  }
  if (previous && state.openTile && !inView(state.openTile)) state.openTile.scrollIntoView({ block: 'nearest', behavior: glide() });
}

// The reverse of opening. "instant" when the page is changing anyway.
export function closeObject(instant) {
  if (!state.object) return;
  const tile = state.openTile;
  state.object = null;
  state.openTile = null;
  if (state.fullOpen) closeFull(true);
  if (peek.classList.contains('open')) {
    peek.classList.remove('open');
    makeRoom();
    if (!searching() && isBrowsing()) holdPlace();
    if (tile && !instant) tile.scrollIntoView({ block: 'center', behavior: 'instant' });
  }
  markSelected();
  writeAddress();
}

// The gallery makes room for the panel, or takes it back.
function makeRoom() {
  view.style.marginRight = state.object && peek.classList.contains('open') ? peek.offsetWidth + 'px' : '';
}

function inView(tile) {
  const box = tile.getBoundingClientRect(), frame = view.getBoundingClientRect();
  return box.top >= frame.top && box.bottom <= frame.bottom;
}

// Light the open object's picture, and keep its name dark in the search's list of matches.
export function markSelected() {
  view.querySelectorAll('.tile.selected').forEach(tile => tile.classList.remove('selected'));
  if (state.object) state.openTile?.classList.add('selected');
  el.matchNames.querySelectorAll('[data-object]').forEach(name => name.classList.toggle('current', name.dataset.object === state.object?.id));
}

// The next or previous object, round and round: ← and → while one is open.
export function stepObject(by) {
  const all = objectsInView();
  const i = all.indexOf(state.object);
  if (i < 0) return;
  const object = all[mod(i + by, all.length)];
  openObject(object, tileFor(object));
}


// ---- The peek's contents

function peekHtml(object) {
  const name = escapeHtml(object.name);
  return `<div class="peek-card">
    <div class="title-row peek-top"><button class="icon-button open-full" data-open-full aria-label="Open the full page" title="Open">${ICON_OPEN}</button><div><h2 class="object-name" title="${name}">${name}</h2></div><button class="icon-button close-peek" data-close aria-label="Close">${ICON_CLOSE}</button></div>
    <div class="peek-picture">No picture yet</div>
    <div class="peek-versions${versionsFolded ? ' folded' : ''}"><button class="fold-button" data-fold aria-expanded="${!versionsFolded}" aria-label="${versionsFolded ? 'Show' : 'Hide'} the versions">${ICON_FOLD}</button>${versionsHtml(specOf(object))}</div>
  </div>`;
}

// The versions: variant, damage and look, each a column of pictures under its name. The peek and the full
// page both show them; only their size differs.
export function versionsHtml(spec) {
  const column = axis => {
    const tiles = spec[axis.list].map((choice, i) => {
      const [name, size] = Array.isArray(choice) ? choice : [choice];
      const chosen = state.version[axis.key] === i ? ' on' : '';
      const sizeLine = size && !spec.isTemplate ? `<small>${escapeHtml(size)}</small>` : '';
      return `<button class="version-tile${chosen}" data-axis="${axis.key}" data-choice="${i}" aria-label="${escapeHtml(axis.title + ': ' + name)}"><span class="version-caption">${escapeHtml(name)}${sizeLine}</span></button>`;
    });
    return `<section class="version-column"><div class="section-head">${axis.title}</div><div class="version-grid">${tiles.join('')}</div></section>`;
  };
  return `<div class="version-columns">${AXES.map(column).join('')}</div>`;
}

// Choosing a variant, damage or look: the big picture names that version.
function pickVersion(axis, choice) {
  if (!state.object) return;
  state.version[axis] = choice;
  document.querySelectorAll(`[data-axis="${axis}"]`).forEach(tile => tile.classList.toggle('on', +tile.dataset.choice === choice));
  const text = versionText(specOf(state.object));
  document.querySelectorAll('.version-name').forEach(name => { name.textContent = text; });
  versionPicked();
}

function toggleFold() {
  versionsFolded = !versionsFolded;
  try { localStorage.setItem(FOLD_KEY, versionsFolded ? '1' : '0'); } catch (e) {}
  const versions = peek.querySelector('.peek-versions');
  if (!versions) return;
  versions.classList.toggle('folded', versionsFolded);
  const button = versions.querySelector('[data-fold]');
  button.setAttribute('aria-expanded', !versionsFolded);
  button.setAttribute('aria-label', versionsFolded ? 'Show the versions' : 'Hide the versions');
}

// A long name, in the peek or on the full page, shrinks to fit its row, down to three quarters of its size;
// past that it ends in "…".
export function fitName(name = peek.querySelector('.peek-top .object-name')) {
  if (!name) return;
  name.style.fontSize = '';
  const room = name.clientWidth, needed = name.scrollWidth;
  if (needed <= room) return;
  const size = parseFloat(getComputedStyle(name).fontSize);
  name.style.fontSize = Math.max(size * .75, size * room / needed - .5) + 'px';
}

export function fitNames() {
  fitName();
  fitName(document.querySelector('#full-title .object-name'));
}


// ---- Clicks inside an open object, in the peek or on the full page. True if the click was one of these.

export function onObjectClick(e) {
  const version = e.target.closest('button[data-axis]');
  if (version) {
    pickVersion(version.dataset.axis, +version.dataset.choice);
    return true;
  }
  if (e.target.closest('[data-fold], .peek-versions.folded .section-head')) {
    toggleFold();
    return true;
  }
  if (e.target.closest('[data-close]')) {
    back();
    return true;
  }
  if (e.target.closest('[data-open-full]')) {
    openFull();
    return true;
  }
  return false;
}

peek.addEventListener('click', onObjectClick);
