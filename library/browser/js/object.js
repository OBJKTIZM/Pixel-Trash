// One object, open. First as a peek: a panel on the right, beside the gallery, which narrows as the panel
// slides in, so you can compare. Another tile changes what it shows; the open tile again, Esc or the
// browser's back close it.
// On a computer the peek shows the name and the picture, nothing under it, and at its right a column with a plus
// over the tools' icons. The versions, the shape, the texture and the export are its tools, which open beside the
// picture (js/full-page.js): the plus, the name or an icon opens them, and the plus turns into their ✕ in the
// same place (the owner's picks, 2026-12-11). Its width can be dragged (js/panels.js). On a phone the area under
// the picture stays: its sheet's tabs (js/phone.js).
import { escapeHtml, objectById, nameHtml } from './catalog.js';
import { state, el, searching, phone } from './state.js';
import { mod, glide, reducedMotion, SLIDE } from './util.js';
import { AXES, specOf, damageGone, loadSpec, specReady } from './specs.js';
import { goToGroup } from './group-list.js';
import { renderGallery, cancelRender, tileFor, objectsInView, reflowGallery, noteWidth, afterRelayout } from './gallery.js';
import { pictureTiles, holdStills } from './tile-pictures.js';
import { addHandle, keptFor, keep } from './panels.js';
import { openFull, closeFull, renderFull, versionPicked, exportHtml, onExportClick, groupsOf } from './full-page.js';
import { fillShape, fillState, onShapeInput, onShapeClick } from './shape.js';
import { fillTexture, onTextureClick } from './texture.js';
import { orderSections } from './sections.js';
import { back, backOut, writeAddress, enterObjectStep } from './route.js';
import { pictureHtml, showPicture } from './picture.js';
import { aboutHtml, fillNotes } from './about.js';

const peek = el.peek, view = el.gallery;
peek.inert = true;   // closed until an object opens

// Drawn, so their lines stay thin at any size
const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5L19 19M19 5L5 19"/></svg>';
// The arrows either side of the name in a phone's sheet, to the previous and next object (the owner's pick of
// mockups/sheet-arrows.html, B, 2026-12-08)
const ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12L14.5 18.5"/></svg>';
const ICON_NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12L9.5 18.5"/></svg>';

// ---- Opening and closing

// Its spec is read first if it isn't yet (js/specs.js): the peek then opens a moment later, and only if no
// other object was asked for meanwhile. The answer is a promise, kept once it has opened, for what must follow
// it (the tools, from an address).
let wanted = null;
export function openObject(object, tile) {
  if (!object) return Promise.resolve();
  wanted = object;
  if (!specReady(object)) return loadSpec(object).then(() => { if (wanted === object) return openObject(object, tile); });
  const previous = state.object, stayFull = state.fullOpen;

  // An object from another group: the gallery goes to its group first.
  if (!searching() && object.group !== state.group) {
    if (previous) closeObject(true, stayFull);   // with the tools open, they stay; only the peek starts again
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
  if (state.version?.object !== object) state.version = { object, variant: 0, damage: 0, look: 0, state: null };

  showPeek(previous);
  markSelected();
  if (stayFull && !state.fullOpen) openFull(true);   // stepping with the tools open keeps them open
  else if (state.fullOpen) renderFull();
  // The next and the previous, read ahead: the arrows step to them
  const all = objectsInView(), i = all.indexOf(object);
  if (i >= 0) [all[mod(i + 1, all.length)], all[mod(i - 1, all.length)]].forEach(loadSpec);
  return Promise.resolve();
}

// A tile pointed at or focused: its spec is read ahead, so a click opens it at once
const readAhead = e => { const id = e.target.closest?.('[data-object]')?.dataset.object; if (id) loadSpec(objectById(id)); };
document.addEventListener('pointerover', readAhead, { passive: true });
document.addEventListener('focusin', readAhead);

// The panel slides in beside the gallery, which narrows as it comes: the tiles glide into fewer columns, and
// the chosen tile stays at its height. With an object open already, only the name changes; the panel
// itself stays still.
function showPeek(previous) {
  if (previous && peek.classList.contains('open')) {
    stepPeek();
    if (state.openTile && !inView(state.openTile)) {
      if (peek.classList.contains('sheet')) bringIntoView(state.openTile);
      else state.openTile.scrollIntoView({ block: 'nearest', behavior: glide() });
    }
    return;
  }
  el.peekBody.innerHTML = peekHtml(state.object);
  markRail();
  addPeekHandles();
  peek.scrollTop = 0;
  peek.inert = false;
  peek.classList.add('open');
  fitName();
  reflowGallery(() => makeRoom('under'), state.openTile);

  // Once the panel is in, the gallery ends at its edge. (No slide: it was open a moment ago, or motion is off.)
  const slide = peek.getAnimations().find(each => each.transitionProperty === 'transform');
  // The model, and a phone's version pictures, start once the panel is in: building them mid-slide makes it skip
  if (slide) holdStills(slide.finished);
  showPeekModel(slide?.finished);
  if (!slide) makeRoom('beside');
  else slide.finished.then(() => { if (peek.classList.contains('open')) makeRoom('beside'); }, () => {});
}

// Stepping to another object. The name rises into place, unless the steps come fast, as with a key held down.
let lastStep = 0;
function stepPeek() {
  const object = state.object;
  const name = peek.querySelector('.peek-top .object-name');
  name.innerHTML = nameHtml(object);
  name.title = object.name;
  fitName(name);
  // An object with other tabs (a pack model has About and Export only): its own tab names, and its tab shown
  const tabs = peek.querySelector('.lower-views');
  if (tabs && [...tabs.children].map(tab => tab.dataset.lowerView).join() !== lowerViewsOf(object).map(([key]) => key).join()) tabs.innerHTML = lowerTabsHtml(object);
  markLower();
  markRail();
  showPeekModel();
  peek.scrollTop = 0;

  const now = performance.now();
  if (now - lastStep > 300 && !reducedMotion.matches) {
    name.animate({ opacity: [0, 1], transform: ['translateY(6px)', 'none'] }, { duration: 250, easing: SLIDE.easing });
  }
  lastStep = now;
}

// The reverse of opening: the gallery widens as the panel leaves. "instant" when the page is changing anyway;
// "keepFull" when the tools are staying open for another object.
export function closeObject(instant, keepFull) {
  if (!state.object) return;
  const tile = state.openTile;
  state.object = null;
  state.openTile = null;
  // The tools close with it, unless they stay for another object; with the peek open, in the same glide
  const room = () => {
    if (!keepFull) closeFull(true);
    makeRoom();
  };
  if (peek.classList.contains('open')) {
    const focusInside = peek.contains(document.activeElement);
    peek.classList.remove('open');
    peek.inert = true;   // out of sight: its buttons are out of reach too
    if (focusInside) (tile || view).focus({ preventScroll: true });
    if (instant) room();
    else reflowGallery(room, tile);
  } else if (!keepFull) closeFull(true);
  markSelected();
  writeAddress();
}

// The gallery makes room for the panel, or takes it back. While the panel slides in, the room is "under" it:
// the gallery keeps its full width, so tiles still show where the panel has not reached. Once it is in, the
// gallery ends "beside" it, and a scroll bar sits at the panel's edge. Either way the tiles are in the same places.
function makeRoom(where) {
  view.classList.toggle('under-peek', where === 'under');
  view.classList.toggle('beside-peek', where === 'beside');
  noteWidth();
}

// Behind a phone's sheet the gallery can't be seen, so it jumps: the tile a third of the way down, but never
// above its own group's start. Above it is the gallery's copy of the group before, which would take over as
// the group shown, and the arrows would step through that group instead.
function bringIntoView(tile) {
  const frame = view.getBoundingClientRect(), block = tile.closest('.group-block');
  const top = view.scrollTop + tile.getBoundingClientRect().top - frame.top - frame.height / 3;
  view.scrollTop = Math.max(block ? block.offsetTop + 2 : 0, top);   // 2 px in: the scroll is rounded, and a part of a pixel above counts as the group before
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

// The next or previous object, round and round: ← and → while one is open, or the arrows in a phone's sheet.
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
    <div class="title-row peek-top"><button class="icon-button close-peek" data-close aria-label="Close, back to the gallery" title="Close">${ICON_CLOSE}</button><button class="icon-button step-object" data-step-object="-1" aria-label="Previous model" title="Previous">${ICON_BACK}</button><div><h2 class="object-name" data-open-full title="${name}">${nameHtml(object)}</h2></div><button class="icon-button step-object" data-step-object="1" aria-label="Next model" title="Next">${ICON_NEXT}</button></div>
    <div class="peek-picture">${pictureHtml()}<button class="icon-button close-peek" data-close aria-label="Close, back to the gallery" title="Close">${ICON_CLOSE}</button></div>
    <div class="peek-lower">
      <div class="lower-views" role="tablist" aria-label="Under the picture">${lowerTabsHtml(object)}</div>
      <div class="peek-versions lower-pane" role="tabpanel" data-lower-pane="versions"></div>
      <div class="lower-pane" role="tabpanel" data-lower-pane="shape"></div>
      <div class="lower-pane" role="tabpanel" data-lower-pane="texture"></div>
      <div class="lower-pane" role="tabpanel" data-lower-pane="export"></div>
      <div class="lower-pane" role="tabpanel" data-lower-pane="about"></div>
    </div>
  </div>`;
}

// The picture, with its tools and info, and under it a phone's view.
// "after": the peek's slide, still running (js/picture.js waits for it).
export function showPeekModel(after = null) {
  if (!state.object) return;
  showPicture(peek.querySelector('.peek-picture'), after);
  fillLower();
}

// The view shown under the picture, drawn for the object and version open. Only that one is drawn; the
// others wait until they are picked. A phone's only: on a computer the area isn't shown.
function fillLower() {
  const view = lowerView(), pane = peek.querySelector(`[data-lower-pane="${view}"]`);
  if (!pane || !state.object || !phone.matches) return;
  if (view === 'versions') showPeekVersions();
  else if (view === 'shape') fillShape(pane);
  else if (view === 'texture') fillTexture(pane);
  else if (view === 'about') {
    pane.innerHTML = aboutHtml(state.object);
    fillNotes(state.object, pane);
  } else if (view === 'export') {
    pane.innerHTML = exportHtml(state.object, specOf(state.object));
    orderSections(pane.querySelector('.export'));
  }
}

// The baseline took the detailed model's place, or went (js/baseline.js): a phone's About and Export follow it
document.addEventListener('baseline-changed', () => { if (state.object && ['about', 'export'].includes(lowerView())) fillLower(); });

// The versions: variant, damage and look, a row of small pictures each, as in the tools' Version.
// Each picture is a still of the version it would pick.
function showPeekVersions() {
  const box = peek.querySelector('.peek-versions');
  if (!box) return;
  const spec = specOf(state.object);
  const keepScroll = box.scrollTop;
  box.innerHTML = versionsHtml(spec);
  box.scrollTop = keepScroll;
  pictureTiles(box);
  fillState(box);
}

// The peek's width: from 340 px to all but a column of the gallery, which reflows beside it as it is dragged,
// keeping its place. Its pill sits on the left edge of the peek's picture, which every peek draws afresh.
function addPeekHandles() {
  const room = () => el.app.querySelector('.content').clientWidth;
  const picture = peek.querySelector('.peek-picture');
  addHandle(picture, {
    name: 'peek-width', edge: 'left',
    measure: () => peek.offsetWidth,
    apply: px => (px == null ? document.documentElement.style.removeProperty('--peek-width')
      : document.documentElement.style.setProperty('--peek-width', `min(${px}px, calc(100% - 240px))`)),
    min: 340, max: () => room() - 240,
    moved: () => { afterRelayout(); fitName(); },
  });
  // With the tools open, their panel's width, on the picture's right edge (app.css shows each pill in its own
  // case: the peek's while the tools are closed, the panel's while they are open)
  addHandle(picture, {
    name: 'full-right', edge: 'left', at: 'right',
    measure: () => el.fullPage.offsetWidth,
    apply: px => (px == null ? document.documentElement.style.removeProperty('--tools-width')
      : document.documentElement.style.setProperty('--tools-width', `min(${px}px, 45vw)`)),
    min: 280, max: 640,
    moved: () => { afterRelayout(); fitName(); },
  });
}

// The tools' icons in the peek's right column: those of the groups this object has
function markRail() {
  const groups = state.object ? groupsOf(state.object) : [];
  peek.querySelectorAll('[data-tool]').forEach(icon => { icon.hidden = !groups.includes(icon.dataset.tool); });
}

// The area under the peek's picture, a phone's sheet: the versions, the shape, the texture or the export,
// picked by the words at its top, the choice kept. (A computer had it too, under its picture, from 2026-12-05,
// opened by the sliders on the picture; both went on 2026-12-08, the tools' panel having it all.)
const LOWER_VIEWS = [['versions', 'Versions'], ['shape', 'Shape'], ['texture', 'Texture'], ['export', 'Export']];
// An object the experiment made has no versions, shape or texture to choose: About and Export only (js/about.js)
const EXPERIMENT_VIEWS = [['about', 'About'], ['export', 'Export']];
// A pack model with more than one look (js/experiments.js) shows them under Versions first
// and the cup's ladder its Triangles under Shape (js/experiments.js)
const lowerViewsOf = object => (!object?.experiment ? LOWER_VIEWS
  : object.experiment.looks?.length > 1 ? [['versions', 'Versions'], ...EXPERIMENT_VIEWS]
  : object.experiment.rungs ? [['shape', 'Shape'], ...EXPERIMENT_VIEWS] : EXPERIMENT_VIEWS);
const lowerTabsHtml = object => lowerViewsOf(object).map(([key, title]) => `<button role="tab" data-lower-view="${key}">${title}</button>`).join('');
const lowerView = () => {
  const views = lowerViewsOf(state.object), kept = keptFor('peek-lower').view;
  return views.some(([key]) => key === kept) ? kept : views[0][0];
};

function markLower() {
  const view = lowerView();
  peek.querySelectorAll('[data-lower-view]').forEach(tab => tab.setAttribute('aria-selected', tab.dataset.lowerView === view));
  peek.querySelectorAll('[data-lower-pane]').forEach(pane => { pane.hidden = pane.dataset.lowerPane !== view; });
}

// Turned to a phone's layout (a window narrowed, a tablet turned upright), the sheet's view is drawn
phone.addEventListener('change', () => {
  if (!phone.matches || !state.object) return;
  markLower();
  fillLower();
});

// A part picked on the model, in the peek: where its controls are brought forward (js/shape.js). On a phone,
// the sheet at Shape; on a computer, the tools, at Shape.
document.addEventListener('pick-part', ({ detail }) => {
  if (state.fullOpen || !state.object || state.object.experiment || detail.part == null) return;
  if (!phone.matches) {
    openFull();
    return;
  }
  if (lowerView() === 'shape') return;
  keep('peek-lower', { view: 'shape' });
  markLower();
  fillLower();
});

// The versions: variant, damage and look, each a column of pictures under its name, in the tools.
export function versionsHtml(spec) {
  const column = axis => {
    if (spec.copies && axis.key === 'look') axis = { ...axis, title: 'Copies' };   // the pack's code: its copies differ in shape too
    const tiles = spec[axis.list].map((choice, i) => {
      const [name, size] = Array.isArray(choice) ? choice : [choice];
      const chosen = state.version[axis.key] === i ? ' on' : '';
      const sizeLine = size && !spec.isTemplate ? `<small>${escapeHtml(size)}</small>` : '';
      const gone = axis.key === 'damage' && damageGone(spec, state.version.variant, i) ? ' hidden' : '';   // one the variant can't take
      return `<button class="version-tile${chosen}"${gone} data-axis="${axis.key}" data-choice="${i}" aria-label="${escapeHtml(axis.title + ': ' + name)}"><span class="version-caption">${escapeHtml(name)}${sizeLine}</span></button>`;
    });
    return `<section class="version-column"><div class="section-head">${axis.title}</div><div class="version-grid">${tiles.join('')}</div></section>`;
  };
  // A pack model (spec.modelOnly) has only its looks to choose: its one variant and damage aren't shown
  const axes = spec.modelOnly ? AXES.filter(axis => spec[axis.list].length > 1) : AXES;
  // Under the strips, the place for the variant's states, a row of buttons (fillState, js/shape.js)
  return `<div class="version-columns">${axes.map(column).join('')}</div>${spec.modelOnly ? '' : '<div class="version-state" data-state-row></div>'}`;
}

// Choosing a variant, damage or look: the big picture names that version.
function pickVersion(axis, choice) {
  if (!state.object) return;
  state.version[axis] = choice;
  if (axis === 'variant') {
    // Its damages: one it can't take is hidden, and if it was chosen, the version goes back to whole
    const spec = specOf(state.object);
    if (damageGone(spec, choice, state.version.damage)) state.version.damage = 0;
    document.querySelectorAll('[data-axis="damage"]').forEach(tile => {
      tile.hidden = damageGone(spec, choice, +tile.dataset.choice);
      tile.classList.toggle('on', +tile.dataset.choice === state.version.damage);
    });
  }
  document.querySelectorAll(`[data-axis="${axis}"]`).forEach(tile => tile.classList.toggle('on', +tile.dataset.choice === choice));
  versionPicked();
  showPeekModel();   // the picture, and a phone's versions
}

// A version clicked in the picture's lineup of all versions (js/picture.js): picked as if from its tiles
document.addEventListener('pick-version', ({ detail }) => {
  for (const axis of ['variant', 'damage']) pickVersion(axis, detail[axis]);
});

// A long name, in the peek, shrinks to fit its row, down to three quarters of its size;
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
}


// ---- Clicks inside an open object, in the peek or its tools. True if the click was one of these.

function onObjectClick(e) {
  const stepper = e.target.closest('[data-step-object]');
  if (stepper) {
    stepObject(+stepper.dataset.stepObject);
    return true;
  }
  const link = e.target.closest('[data-open-object]');   // a link to the same object at another level (js/about.js)
  if (link) {
    openObject(objectById(link.dataset.openObject));
    return true;
  }
  const tab = e.target.closest('[data-lower-view]');
  if (tab) {
    keep('peek-lower', { view: tab.dataset.lowerView });
    markLower();
    fillLower();
    return true;
  }
  if (!state.fullOpen && (onShapeClick(e) || onTextureClick(e) || onExportClick(e, fillLower))) return true;
  const version = e.target.closest('button[data-axis]');
  if (version) {
    pickVersion(version.dataset.axis, +version.dataset.choice);
    return true;
  }
  // The peek's ✕ closes the object, its tools too if they are open; the plus over the icons, or the name, opens
  // the tools or, open, closes them; an icon opens them at its section
  if (e.target.closest('[data-close]')) {
    if (state.fullOpen) backOut();
    else back();
    return true;
  }
  if (e.target.closest('[data-open-full], [data-tools-toggle]')) {
    if (state.fullOpen) back();
    else openFull();
    return true;
  }
  const tool = e.target.closest('[data-tool]');
  if (tool) {
    openFull(false, tool.dataset.tool);
    return true;
  }
  return false;
}

peek.addEventListener('click', onObjectClick);
peek.addEventListener('input', onShapeInput);

// The shape changed in the peek: the model is built again, at most once a frame; a preset or going back to
// standard also names the version and draws the view again.
let redrawing = false;
document.addEventListener('shape-changed', ({ detail }) => {
  if (!state.object) return;
  if (detail.version) {
    showPeekModel();
    return;
  }
  if (redrawing) return;
  redrawing = true;
  requestAnimationFrame(() => {
    redrawing = false;
    showPicture(peek.querySelector('.peek-picture'));
  });
});
