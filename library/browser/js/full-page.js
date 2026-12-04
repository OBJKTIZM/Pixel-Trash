// The full page: the peek grows over the whole window, from the panel's edge. Three columns. Left: the
// gallery's objects as a small gallery of their own, so you can jump to any of them without leaving.
// Middle: the picture, as big as it gets. Right: the versions, the shape and the export, one tab at a time.
// Esc, the ✕ or the browser's back go back to the peek, with the gallery where you left it.
import { objectById, escapeHtml, editorLink } from './catalog.js';
import { state, el, searching } from './state.js';
import { reducedMotion, afterPaint } from './util.js';
import { specOf, versionText, sizesOf, changedCount, specMarkdown } from './specs.js';
import { tileFor } from './gallery.js';
import { matchedObjects, fitQuery } from './results.js';
import { openObject, onObjectClick, versionsHtml, fitName, ICON_CLOSE } from './object.js';
import { writeAddress, enterFullStep } from './route.js';

const page = el.fullPage;
const part = id => document.getElementById(id);   // the page's frame is built each time it opens

const TABS = [['versions', 'Versions'], ['shape', 'Shape'], ['export', 'Export']];
const VIEW_ANGLES = ['Hero', 'Front', 'Side', 'Top'];
const FORMATS = ['GLB', 'FBX', 'OBJ'];

let tab = 'versions';        // the open tab
let viewAngle = 'Hero';
let previewOpen = false;     // the spec preview stays open or folded as the version changes
let smallGalleryFor = null;  // which list the small gallery shows: a group, or a search


// ---- Opening and closing

// Where the page grows from, and shrinks back to: the peek's left edge.
const peekEdge = () => (el.peek.classList.contains('open') ? el.peek.getBoundingClientRect().left : innerWidth * .52);

export function openFull(instant) {
  if (!state.object || state.fullOpen) return;
  state.fullOpen = true;
  enterFullStep();   // a second step in the browser's history, so back goes to the peek first
  page.classList.add('still');
  page.style.setProperty('--from', peekEdge() + 'px');
  page.hidden = false;
  renderFull();   // once it is showing, so the small gallery can bring the open object into view
  if (instant || reducedMotion.matches) {
    page.style.setProperty('--from', '0px');
  } else {
    afterPaint(() => {
      page.classList.remove('still');
      page.style.setProperty('--from', '0px');
    });
  }
  writeAddress();
}

export function closeFull(instant) {
  if (!state.fullOpen) return;
  state.fullOpen = false;
  const edge = peekEdge();
  el.sidebar.prepend(el.search);   // the search goes back to the main page's corner, where it looks the same
  fitQuery();
  const empty = () => {
    page.hidden = true;
    page.innerHTML = '';
    smallGalleryFor = null;
  };
  if (instant || reducedMotion.matches) {
    empty();
  } else {
    page.classList.remove('still');
    page.style.setProperty('--from', edge + 'px');
    setTimeout(() => { if (!state.fullOpen) empty(); }, 420);
  }
  writeAddress();
}


// ---- Drawing it

// The frame is built once when the page opens. Stepping to another object fills its parts again, and the
// small gallery keeps its place, only moving which one is lit.
function frameHtml() {
  const tabs = TABS.map(([key, name]) => `<button data-tab="${key}"${key === tab ? ' class="on"' : ''}>${name}</button>`).join('');
  return `<div class="full-search" id="full-search"></div>
  <div class="title-row" id="full-title"></div>
  <nav class="tabs">${tabs}<button class="icon-button close-full" data-close aria-label="Back to the gallery">${ICON_CLOSE}</button></nav>
  <nav class="small-gallery" id="small-gallery" aria-label="Objects"></nav>
  <section class="full-view" id="full-view"></section>
  <aside class="full-panel"><div class="tab-body" id="tab-body"></div></aside>`;
}

export function renderFull() {
  const object = state.object;
  if (!page.firstChild) {
    page.innerHTML = frameHtml();
    part('full-search').append(el.search);   // the search comes along, in the same corner
    fitQuery();
    const gallery = part('small-gallery');
    gallery.addEventListener('scroll', () => gallery.style.setProperty('--top-fade', Math.min(40, gallery.scrollTop) + 'px'), { passive: true });
  }
  page.classList.toggle('searching', searching());

  const name = escapeHtml(object.name);
  part('full-title').innerHTML = `<div><h1 class="object-name" title="${name}">${name}</h1></div>`;
  fitName(document.querySelector('#full-title .object-name'));

  const angles = VIEW_ANGLES.map(angle => `<button data-view="${angle}"${angle === viewAngle ? ' class="on"' : ''}>${angle}</button>`).join('');
  part('full-view').innerHTML = `<div class="viewport">No picture yet<span class="version-name">${escapeHtml(versionText(specOf(object)))}</span><div class="view-angles">${angles}</div></div>`;

  const gallery = part('small-gallery');
  const showing = searching() ? 'search:' + el.searchInput.value : 'group:' + state.group?.id;
  if (smallGalleryFor !== showing) {
    smallGalleryFor = showing;
    gallery.innerHTML = smallGalleryHtml();
    gallery.scrollTop = 0;
  }
  gallery.querySelectorAll('.small-tile').forEach(tile => tile.classList.toggle('on', tile.dataset.object === object.id));
  const lit = gallery.querySelector('.small-tile.on');
  if (lit) {
    // Out of sight, or in the fade at the bottom: bring it up.
    const tile = lit.getBoundingClientRect(), frame = gallery.getBoundingClientRect();
    if (tile.top < frame.top + 24 || tile.bottom > frame.bottom - frame.height * .2) gallery.scrollTop += tile.top - frame.top - frame.height * .3;
  }
  renderTab();
}

// The gallery's objects, small, under their category names (or "Found" while searching).
function smallGalleryHtml() {
  const grid = objects => `<div class="small-grid">${objects.map(object => {
    const dot = object.started ? '<span class="spec-dot" title="Spec started"></span>' : '';
    return `<button class="small-tile${object === state.object ? ' on' : ''}" data-object="${object.id}" aria-label="${escapeHtml(object.name)}"><span class="small-picture">${dot}<span class="small-caption">${escapeHtml(object.name)}</span></span></button>`;
  }).join('')}</div>`;

  if (!searching()) return state.group.categories.map(category => `<h3>${escapeHtml(category.name)}</h3>${grid(category.objects)}`).join('');
  const found = matchedObjects();
  return found.length ? `<h3>Found</h3>${grid(found)}` : `<p class="note">Nothing called “${escapeHtml(el.searchInput.value.trim())}” yet.</p>`;
}

function renderTab() {
  const body = part('tab-body');
  if (!body || !state.object) return;
  const object = state.object, spec = specOf(object);
  body.className = 'tab-body' + (spec.isTemplate ? ' is-template' : '');
  body.innerHTML = tab === 'versions' ? versionsHtml(spec) : tab === 'shape' ? shapeHtml(object, spec) : exportHtml(object, spec);
}

// A version was picked: the Export tab names it, so it is drawn again.
export function versionPicked() {
  if (state.fullOpen && tab === 'export') renderTab();
}


// ---- Shape: the spec's sizes as sliders. Nothing is made yet: they show what a generator could be asked for.

function sliderHtml(key, label, value, low, high, standard, disabled) {
  const step = high - low <= 20 ? .5 : 1;
  const at = (standard - low) / (high - low);
  return `<div class="slider"><div class="slider-head"><span>${escapeHtml(label)}</span>${disabled ? '' : `<small>standard ${standard}</small>`}<b${value !== standard ? ' class="changed"' : ''} data-value-of="${key}">${disabled ? '—' : value}</b></div>
    <div class="slider-track">${disabled ? '' : `<i style="--at:${at}"></i>`}<input type="range" data-size="${key}" min="${low}" max="${high}" step="${step}" value="${value}"${disabled ? ' disabled' : ''} aria-label="${escapeHtml(label)}"></div>
    <div class="slider-range"><span>${disabled ? '' : low}</span><span>${disabled ? '' : high}</span></div></div>`;
}

const resetButton = count => `<button data-reset>Back to standard (${count})</button>`;

function shapeHtml(object, spec) {
  const shape = state.shapes[object.id] || {};
  const sizes = sizesOf(spec);

  if (spec.isTemplate) {
    return `<p class="note">Each size in the spec, with a standard and a range, becomes a slider here. No spec yet, so these are empty.</p>
    <div class="section-head">Sizes</div>${sizes.map(size => sliderHtml(size.row, size.name, 50, 0, 100, 50, true)).join('')}
    <div class="section-head">Triangles</div>${sliderHtml('triangles', 'Triangles', 50, 0, 100, 50, true)}`;
  }

  const changed = changedCount(object);
  const sliders = sizes.filter(size => size.slides).map(size => sliderHtml(size.row, size.name, shape[size.row] ?? size.standard, size.low, size.high, size.standard));
  const fixed = sizes.filter(size => !size.slides);
  const fixedList = fixed.length ? `<dl class="facts fixed-sizes">${fixed.map(size => `<dt>${escapeHtml(size.name)}</dt><dd>${escapeHtml(size.standardText)}, ${escapeHtml(size.rangeText)}</dd>`).join('')}</dl>` : '';
  const [fewest, standard, most] = spec.triangleRange || [];
  const triangles = spec.triangleRange ? `<div class="section-head">Triangles</div>${sliderHtml('triangles', 'Triangles', shape.triangles ?? standard, fewest, most, standard)}` : '';

  return `<p class="note">The spec's sizes as sliders: the ends are the range a generator can use, the mark is the standard. Nothing is made yet, so they show what a model could be asked for.</p>
    <div class="section-head">Sizes, mm${changed ? resetButton(changed) : ''}</div>
    ${sliders.join('')}
    ${fixedList}
    ${triangles}`;
}

// Moving a slider changes only its own value and the count, so the drag is never interrupted.
page.addEventListener('input', e => {
  const slider = e.target.closest('input[data-size]');
  if (!slider || !state.object) return;
  const object = state.object, spec = specOf(object);
  const key = slider.dataset.size, value = +slider.value;
  const forTriangles = key === 'triangles';
  (state.shapes[object.id] ??= {})[forTriangles ? key : +key] = value;

  const standard = forTriangles ? spec.triangleRange[1] : sizesOf(spec)[+key].standard;
  const shownValue = page.querySelector(`[data-value-of="${key}"]`);
  if (shownValue) {
    shownValue.textContent = value;
    shownValue.classList.toggle('changed', value !== standard);
  }
  const changed = changedCount(object);
  const head = page.querySelector('.section-head');
  if (head) {
    head.querySelector('[data-reset]')?.remove();
    if (changed) head.insertAdjacentHTML('beforeend', resetButton(changed));
  }
});


// ---- Export: the model, what you would get and in which format; then the spec, to copy or download for a generator.

function exportHtml(object, spec) {
  const changed = changedCount(object);
  const triangles = state.shapes[object.id]?.triangles ?? spec.triangleRange?.[1];
  const texture = (spec.budget[1] || '').match(/\d+ × \d+/)?.[0] || '—';
  const formats = FORMATS.map(format => `<button data-format="${format}"${format === state.format ? ' class="on"' : ''}>${format}</button>`).join('');
  const unavailable = spec.isTemplate ? ' disabled' : '';

  return `<div class="export"><section><div class="section-head">Model</div><dl class="facts">
      <dt>Version</dt><dd>${escapeHtml(versionText(spec))}</dd>
      <dt>Sizes</dt><dd>${changed ? changed + ' changed' : 'Standard'}</dd>
      <dt>Triangles</dt><dd>${triangles ?? '—'}</dd>
      <dt>Texture</dt><dd>${escapeHtml(texture)}</dd>
      <dt>Format</dt><dd><div class="format-choice">${formats}</div></dd>
    </dl>
    <button class="primary-button" disabled>Export model</button>
    <p class="note">No models are made yet. Once they are, this exports the version and shape chosen here.</p>
    </section><section>
    <div class="section-head">Spec</div>
    <p class="note before-actions">${spec.isTemplate ? 'No spec yet: below is the template every spec follows.' : 'What a generator builds from, with the version and sizes chosen here.'}</p>
    <div class="actions"><button class="primary-button" data-copy-spec${unavailable}>Copy for AI</button><button class="text-link" data-download-spec${unavailable}>Download (.md)</button></div>
    <details class="spec-preview"${previewOpen ? ' open' : ''}><summary>Preview</summary><pre>${escapeHtml(specMarkdown(object, spec))}</pre></details>
    <a class="text-link edit-link" href="${editorLink(object)}">Edit the spec file</a></section></div>`;
}

// Copies text, falling back to the older way where the clipboard is not allowed.
function copyText(text) {
  const olderWay = () => {
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position:fixed;opacity:0';
    document.body.append(box);
    box.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch (e) {}
    box.remove();
    return copied;
  };
  return navigator.clipboard ? navigator.clipboard.writeText(text).then(() => true, olderWay) : Promise.resolve(olderWay());
}

function downloadSpec(object) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([specMarkdown(object, specOf(object))], { type: 'text/markdown' }));
  link.download = object.id + '.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}


// ---- Clicks and hovers

const markOnly = (attribute, chosen) => page.querySelectorAll(`[${attribute}]`).forEach(button => button.classList.toggle('on', button === chosen));

page.addEventListener('click', e => {
  if (onObjectClick(e)) return;
  const on = selector => e.target.closest(selector);
  const object = state.object;

  const smallTile = on('.small-tile');
  if (smallTile) {
    const other = objectById(smallTile.dataset.object);
    if (other !== object) openObject(other, tileFor(other));
    return;
  }
  const tabButton = on('[data-tab]');
  if (tabButton) {
    tab = tabButton.dataset.tab;
    markOnly('data-tab', tabButton);
    renderTab();
    return;
  }
  const angleButton = on('[data-view]');
  if (angleButton) {
    viewAngle = angleButton.dataset.view;
    markOnly('data-view', angleButton);
    return;
  }
  const formatButton = on('[data-format]');
  if (formatButton) {
    state.format = formatButton.dataset.format;
    renderTab();
    return;
  }
  if (on('[data-reset]')) {
    delete state.shapes[object.id];
    renderTab();
    return;
  }
  if (on('[data-download-spec]')) {
    downloadSpec(object);
    return;
  }
  const copyButton = on('[data-copy-spec]');
  if (copyButton) {
    copyText(specMarkdown(object, specOf(object))).then(copied => {
      copyButton.textContent = copied ? 'Copied' : 'Copy failed';
      setTimeout(() => { copyButton.textContent = 'Copy for AI'; }, 1400);
    });
  }
});

page.addEventListener('toggle', e => {
  if (e.target.matches?.('.spec-preview')) previewOpen = e.target.open;
}, true);

// Pointing at a version's picture names that version on the big picture, for a moment.
function nameHovered(e) {
  const name = page.querySelector('.version-name');
  if (!state.object || !name) return;
  const tile = e.target.closest('[data-axis]');
  const pointedAt = tile && e.type === 'pointerover' ? { ...state.version, [tile.dataset.axis]: +tile.dataset.choice } : state.version;
  name.textContent = versionText(specOf(state.object), pointedAt);
}
page.addEventListener('pointerover', nameHovered);
page.addEventListener('pointerout', nameHovered);
