// The open object's tools: Version, Shape, Texture and Export (an experiment's model: About and Export), their
// sections in one stack, each folded at first (the owner's picks of mockups/panel-nav.html, 2026-12-08: 1, and of
// mockups/panel-sections.html, 2026-12-09: four sections, where there were up to twelve).
//
// They open in the peek itself, beside its picture (the owner's pick of mockups/peek-deeper.html, 2026-12-11: B).
// The plus over the tools' icons at the peek's right, its name, Enter or an icon opens them: the list of groups
// slides away to the left, the gallery moves over and narrows, its tiles gliding as when the peek opens, the
// picture slides left at its own size, and the panel slides in where the icons were. The plus turns an eighth
// into the ✕ without moving, so a second click in the same place closes them. The ✕, Esc or back run it all back.
// The search stays on its line, over the gallery. Nothing goes dark, nothing flies, and there is one picture and
// one gallery: a click on another tile changes the object and the tools stay open.
// (From 2026-12-05 to 2026-12-11 the tools were a page of their own over the whole window, with a small gallery:
// the picture flew to it and its columns rose from the bottom. The address still ends in /open.)
import { escapeHtml } from './catalog.js';
import { state, el, phone } from './state.js';
import { reducedMotion, SLIDE, glide } from './util.js';
import { specOf, versionText, changedCount, specMarkdown } from './specs.js';
import { exportName, exportModel } from './export.js';
import { fillShape, fillState, onShapeClick } from './shape.js';
import { fillTexture, onTextureClick } from './texture.js';
import { foldHtml, foldUntouched, orderSections } from './sections.js';
import { reflowGallery } from './gallery.js';
import { fitQuery } from './results.js';
import { versionsHtml } from './object.js';
import { aboutHtml, fillNotes } from './about.js';
import { pictureTiles, holdStills } from './tile-pictures.js';
import { writeAddress, enterFullStep } from './route.js';

const page = el.fullPage, peek = el.peek, root = document.documentElement;
const part = id => document.getElementById(id);

// The panel's groups, one after another: their sections make one stack, with no heading between groups
const GROUPS = ['versions', 'shape', 'texture', 'export'];
const EXPERIMENT_GROUPS = ['about', 'export'];   // an object the experiment made (js/about.js)
// An object with no spec facts yet has nothing to say about its look, so it has no Texture
export const groupsOf = object => (!object?.experiment ? (specOf(object).facts ? GROUPS : GROUPS.filter(key => key !== 'texture'))   // a pack model with more than one look shows them, as in the peek
  : object.experiment.looks?.length > 1 ? ['versions', ...EXPERIMENT_GROUPS]
  : object.experiment.rungs ? ['shape', ...EXPERIMENT_GROUPS] : EXPERIMENT_GROUPS);   // the cup's ladder: its rungs under Shape

let panelFor = null;         // the object the panel's groups were laid out for
let previewOpen = false;     // the spec preview stays open or folded as the version changes


// ---- Opening and closing

let moves = [];   // the slides still running
const sliding = (part, keyframes, extra = {}) => moves.push(part.animate(keyframes, { duration: SLIDE.duration, easing: SLIDE.easing, ...extra }));

// A slide still running ends where it was going. (Only one still running: finishing one already over, or let go,
// would play its last frame again, and the panel's way out holds its last frame.)
function settle() {
  const running = moves;
  moves = [];
  running.forEach(move => { if (move.playState === 'running' || move.playState === 'paused') move.finish(); });
}

// "instant": no slides (an address opening at the tools, or stepping to an object in another group with them
// open). "section": the one to open and bring into view, from an icon.
export function openFull(instant, section) {
  if (!state.object || phone.matches) return;   // a phone has no tools beside the picture: they are in its sheet
  if (state.fullOpen) {
    openSection(section);
    return;
  }
  settle();
  state.fullOpen = true;
  enterFullStep();   // a step in the browser's history, so back closes the tools first
  const motion = !instant && !reducedMotion.matches && peek.classList.contains('open');
  const card = peek.querySelector('.peek-card');
  const was = card?.getBoundingClientRect();
  const list = el.sidebar.offsetWidth;
  if (was) root.style.setProperty('--tools-card', was.width + 'px');   // the picture keeps its width
  page.hidden = false;
  renderFull(true);
  // The list goes, the search comes over the gallery, and the gallery narrows by the panel's width and widens
  // by the list's, its tiles gliding there
  reflowGallery(() => {
    el.app.classList.add('tools-open');
    peek.classList.add('tools-open');
    el.toolsSearch.append(el.search);
    fitQuery();
  }, state.openTile);

  if (motion && card) {
    sliding(card, { transform: [`translateX(${was.left - card.getBoundingClientRect().left}px)`, 'none'] });
    sliding(el.sidebar, { transform: [`translateX(${list}px)`, 'none'], opacity: [1, 0], visibility: ['visible', 'visible'] });
    // The panel slides in once all its sections are there, so they come as one
    page.style.opacity = 0;
    const began = performance.now();
    panelReady.then(() => {
      page.style.opacity = '';
      if (!state.fullOpen) return;
      sliding(page, { transform: ['translateX(40%)', 'none'], opacity: [0, 1] }, { duration: SLIDE.duration + 80, delay: Math.max(0, 40 - (performance.now() - began)), fill: 'backwards' });
    });
    // The version tiles' stills each build a model: after the slide
    holdStills(Promise.all(moves.map(move => move.finished)).catch(() => {}));
  }
  openSection(section);
  writeAddress();
}

// "instant": no slides, and the gallery is left to the caller, which is changing it anyway (js/object.js,
// closeObject, inside its own glide).
export function closeFull(instant) {
  if (!state.fullOpen) return;
  settle();
  state.fullOpen = false;
  const motion = !instant && !reducedMotion.matches && peek.classList.contains('open');
  const card = peek.querySelector('.peek-card');
  const was = card?.getBoundingClientRect();
  const change = () => {
    el.app.classList.remove('tools-open');
    peek.classList.remove('tools-open');
    el.sidebar.prepend(el.search);   // the search goes back to the list's corner, where it looks the same
    fitQuery();
  };
  const gone = () => {
    if (state.fullOpen) return;
    page.hidden = true;
    root.style.removeProperty('--tools-card');
  };
  if (instant) change();
  else reflowGallery(change, state.openTile);

  if (motion && card) {
    sliding(card, { transform: [`translateX(${was.left - card.getBoundingClientRect().left}px)`, 'none'] });
    sliding(el.sidebar, { transform: [`translateX(${-el.sidebar.offsetWidth}px)`, 'none'], opacity: [0, 1] });
    // The panel goes quickly, over the picture's edge as that slides back
    const out = page.animate({ transform: ['none', 'translateX(40%)'], opacity: [1, 0] }, { duration: 200, easing: 'ease-in', fill: 'forwards' });
    moves.push(out);
    out.finished.then(() => { gone(); out.cancel(); }, () => {});
  } else gone();
  writeAddress();
}

// A section the tools' icon asked for: opened once the panel has it, and brought into view
function openSection(key) {
  if (!key) return;
  panelReady.then(() => {
    const section = page.querySelector(`.panel-stack > [data-group="${key}"]`);
    if (!section || !state.fullOpen) return;
    const head = section.querySelector(':scope > [data-fold]');
    if (head && !section.classList.contains('open')) head.click();
    section.scrollIntoView({ block: 'nearest', behavior: glide() });
  });
}


// ---- Drawing it

// The panel is laid out once; stepping to another object fills its groups again. "opening": the tools have just
// opened, so the panel starts at its top.
export function renderFull(opening = false) {
  if (!state.object) return;
  if (!page.firstChild) page.innerHTML = '<div class="full-panel"><div class="tab-body" id="tab-body"></div></div>';
  renderPanel(opening);
}

// ---- The right panel: every group's sections in one stack, Versions and Export folding like the rest, and every
// section folded at first, saying on one line what it holds (the owner's pick of mockups/panel-nav.html,
// 2026-12-08: 1, the versions a strip each). One opened stays open from object to object, as in the peek.

// The panel holds one stack, every section a child of it, so a section moves anywhere in it (the owner's ask,
// 2026-12-08). Each group (Version, Shape, Texture, Export, or an experiment's About) is drawn first in a hidden
// box of its own, by its own code (js/shape.js, js/texture.js...), and its section is then moved into the stack,
// marked with its group, in the order kept (js/sections.js). Shape still finds its controls there (its box's
// "stackedIn"). The boxes come before the stack, so while a group draws again, its new parts are the ones found
// first on the page.
//
// The sections arrive together (the owner's report, 2026-12-09: some were there first and others came in after).
// Shape and Texture wait a moment for their facts, so nothing goes into the stack until every group is drawn:
// then all of them go in at once, in one frame, and the sections of an object that has others (an experiment's
// model has only About and Export) leave in that same frame. Until then the panel shows what it showed.

let panelReady = Promise.resolve();   // settles when the panel last asked for is all in its stack
let panelTurn = 0;

// Lays out the boxes and the stack, then fills them. Another object, or the page opening, starts at the top; the
// same object again keeps the panel where it was scrolled.
function renderPanel(opening) {
  const body = part('tab-body');
  if (!body || !state.object) return;
  const object = state.object, keys = groupsOf(object);
  if (!stackOf()) body.innerHTML = '<div class="panel-stack"></div>';
  const stack = stackOf();
  body.querySelectorAll(':scope > .panel-group').forEach(box => { if (!keys.includes(box.dataset.group)) box.remove(); });
  for (const key of keys) {
    if (groupBox(key)) continue;
    const box = document.createElement('div');
    box.className = 'panel-group';
    box.dataset.group = key;
    box.hidden = true;
    box.stackedIn = stack;
    stack.before(box);
  }
  const another = opening || panelFor !== object;
  panelFor = object;
  stack.inert = another;   // the last object's controls, for the moment they are still shown
  const mine = ++panelTurn;
  panelReady = fillGroups(keys, () => {
    if (mine !== panelTurn) return;
    body.className = 'tab-body' + (specOf(object).isTemplate ? ' is-template' : '');
    stack.querySelectorAll(':scope > [data-group]').forEach(item => { if (!keys.includes(item.dataset.group)) item.remove(); });
    stack.inert = false;
    if (another) body.scrollTop = 0;
  });
}

const groupBox = key => page.querySelector(`.panel-group[data-group="${key}"]`);
const stackOf = () => page.querySelector('.panel-stack');

// Draws these groups, each in its box, and once all are drawn moves them into the stack together. "first" runs
// just before they go in. Settles when they are in, or when the object changed meanwhile and they were dropped.
function fillGroups(keys, first) {
  const object = state.object;
  return Promise.all(keys.map(drawGroup)).catch(() => {}).then(() => {
    if (state.object !== object || !state.fullOpen) return;
    first?.();
    keys.forEach(stackGroup);
  });
}

// One group's section, drawn into its box. Shape and Texture may wait a moment for their facts.
function drawGroup(key) {
  const box = groupBox(key);
  if (!box) return null;
  const object = state.object, spec = specOf(object);
  if (key === 'versions') {
    box.innerHTML = foldHtml('versions', 'Version', versionsHtml(spec));
    pictureTiles(box);
    return fillState(box);
  }
  if (key === 'about') {
    box.innerHTML = foldHtml('about', 'About', aboutHtml(object));
    fillNotes(object, box);
  } else if (key === 'export') {
    const contents = exportHtml(object, spec);
    box.innerHTML = foldHtml('export', 'Export', contents);
    box.firstElementChild.drawnFrom = contents;
  } else if (key === 'shape') {
    return fillShape(box);
  } else if (key === 'texture') {
    return fillTexture(box);
  }
  return null;
}

// Moves a group's newly drawn section into the stack, in place of its old one: folded unless opened before, after
// the groups that come before it, then every section put in the order kept.
function stackGroup(key) {
  const box = groupBox(key), stack = stackOf();
  if (!box?.firstElementChild || !stack) return;   // a drawing overtaken by a later one leaves its box empty
  if (key === 'export') {
    // Asked for after every change to the shape or the colors. Once in the stack it stays there, and only its
    // contents change, when what they say has changed: nothing in the panel is taken out and put back
    const there = stack.querySelector(':scope > [data-section="export"]'), drawn = box.firstElementChild;
    if (there) {
      if (there.drawnFrom !== drawn.drawnFrom) {
        there.querySelector('.fold-content').replaceChildren(...drawn.querySelector('.fold-content').childNodes);
        there.drawnFrom = drawn.drawnFrom;
      }
      box.replaceChildren();
      return;
    }
  }
  foldUntouched(box);
  stack.querySelectorAll(`:scope > [data-group="${key}"]`).forEach(item => item.remove());
  const items = [...box.children];
  items.forEach(item => { item.dataset.group = key; });
  const keys = groupsOf(state.object);
  const before = [...stack.children].filter(item => keys.indexOf(item.dataset.group) < keys.indexOf(key)).at(-1);
  if (before) before.after(...items);
  else stack.prepend(...items);
  box.replaceChildren();
  if (key === 'shape') {   // a part picked on the model fades the other controls: the stack carries that now
    stack.classList.toggle('focused', box.classList.contains('focused'));
    box.classList.remove('focused');
  }
  orderSections(stack);
}

// A version was picked: each tile shows the open version with one choice changed, and Shape, Texture and
// Export follow it.
export function versionPicked() {
  if (!state.fullOpen) return;
  const versions = stackOf()?.querySelector('[data-section="versions"]');
  if (versions) {
    pictureTiles(versions);
    fillState(versions);   // a variant has its own states
  }
  fillGroups(['shape', 'texture', 'export']);
}


// ---- Shape: built from the spec's facts, in js/shape.js. A slider's drag changes the panel in place and
// builds the model again, at most once a frame.

// (A slider's input reaches the peek's own listener, js/object.js: the panel is in the peek. So does the picture.)
let redrawing = false;
document.addEventListener('shape-changed', ({ detail }) => {
  if (!state.fullOpen) return;
  if (detail.version) {
    // A preset was chosen, or the sizes went back to standard: the panel follows (js/object.js draws the picture)
    versionPicked();
    return;
  }
  if (redrawing) return;
  redrawing = true;
  requestAnimationFrame(() => {
    redrawing = false;
    if (state.fullOpen) fillGroups(['export']);   // its model's line counts the sizes changed
  });
});


// The baseline took the detailed model's place, or went (js/baseline.js): About and Export follow it
document.addEventListener('baseline-changed', () => { if (state.fullOpen && state.object) fillGroups(groupsOf(state.object).filter(key => key === 'about' || key === 'export')); });


// ---- Export: a row for each thing to take (the owner's pick of mockups/export-tab.html, 2026-12-08: B, the
// downloads first, the preview a row that opens downward, no link to edit the spec). The model, as one .glb
// file with its setting inside (js/export.js, the same as the picture's export icon); the spec file; the spec,
// copied for an AI; and the spec as text. Each row says in one line what it gives.

// What an experiment's export is, by level (js/export.js)
const EXPERIMENT_EXPORT = {
  bare: 'Built here from the builder\'s code, as the picture shows it: its parts, materials and texture. Inside, which model it is; nothing here can be changed.',
  card: 'The experiment\'s own file, as it was made: its parts, material and texture. It has no setting to put inside, since nothing here can be changed.',
  pack: 'The owner\'s own file, as it was made, at the look chosen: its parts, materials and textures. CC0, like the rest of the library.',
  baseline: 'Built here from the builder\'s code, as the picture shows it: its parts, material and textures. Inside, which model it is and what it was made from.',
  full: 'The probe\'s model, built here as the library\'s own are, at the variant and state the experiment used, whole. Inside, which model it is.',
  cup: 'Built here from the experiment\'s generator at the rung Shape is on: its two parts, one material and its three textures. Inside, which rung it is.',
};
const MODEL_TITLE = 'The model as the picture shows it, with its parts, materials and textures, and the setting it was made at inside, so it can be opened again at that setting';

const ICON = {
  down: '<svg class="export-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  copy: '<svg class="export-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/></svg>',
  open: '<svg class="export-icon export-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>',
};

// One row: its name, a line on what it gives, and its icon at the right, where "Saved" or "Copied" shows a moment
const exportRow = (name, line, act, icon, { off = false, title = '', extra = '' } = {}) =>
  `<button class="export-row" ${act}${off ? ' disabled' : ''}${title ? ` title="${escapeHtml(title)}"` : ''}${extra}>
    <span class="export-row-name">${name}</span><span class="export-row-line">${line}</span>${ICON[icon]}<span class="export-row-state" hidden></span>
  </button>`;

export function exportHtml(object, spec) {
  const file = escapeHtml(exportName(object));
  if (spec.modelOnly) {
    return `<div class="export"><div class="export-rows">${exportRow('Model', file, 'data-export-model', 'down')}</div>
      <p class="note export-note">${EXPERIMENT_EXPORT[state.baseline ? 'baseline' : object.experiment.level] || ''}</p></div>`;
  }
  const changed = changedCount(object);
  const holds = `${versionText(spec).toLowerCase().replaceAll(' · ', ', ')} · ${changed ? `${changed} size${changed > 1 ? 's' : ''} changed` : 'standard sizes'}`;
  const off = !!spec.isTemplate;
  const specLine = off ? 'No spec yet' : 'With this version on top';
  return `<div class="export"><div class="export-rows">
    ${exportRow('Model', `${file} · ${escapeHtml(holds)}`, 'data-export-model', 'down', { off, title: MODEL_TITLE })}
    ${exportRow('Spec file', `${escapeHtml(object.id)}.md · ${specLine.toLowerCase()}`, 'data-download-spec', 'down', { off })}
    ${exportRow('Spec for AI', off ? specLine : 'Copies the spec, with this version on top', 'data-copy-spec', 'copy', { off })}
    ${exportRow('Preview spec', off ? 'The template every spec follows' : 'The spec as it is copied', 'data-preview-spec', 'open', { extra: ` aria-expanded="${previewOpen}"` })}
    <div class="export-preview"${previewOpen ? '' : ' hidden'}><pre>${escapeHtml(specMarkdown(object, spec))}</pre></div>
  </div></div>`;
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

// The panel's own clicks: Shape, Texture and Export. The rest (a version picked, a step to another object) go on
// to the peek's listener (js/object.js), the panel being in the peek.
page.addEventListener('click', e => {
  if (onShapeClick(e) || onTextureClick(e) || onExportClick(e)) e.stopPropagation();
});

// For a moment an Export row says how it went, in place of its icon
function rowSays(row, text, ms) {
  const says = row.querySelector('.export-row-state');
  if (!says) return;
  says.textContent = text;
  says.hidden = false;
  row.classList.add('saying');
  clearTimeout(row.sayTimer);
  row.sayTimer = setTimeout(() => { says.hidden = true; row.classList.remove('saying'); }, ms);
}

// A click in Export, here or in the peek: the model, the spec file, the spec for an AI, or the preview.
// "redraw" draws Export again. True if it was one.
export function onExportClick(e, redraw) {
  const on = selector => e.target.closest(selector);
  const object = state.object;
  const exportRowHit = on('[data-export-model]');
  if (exportRowHit) {
    exportModel().then(({ name, problem }) => {
      rowSays(exportRowHit, problem || 'Saved', 1600);
      if (name) exportRowHit.title = name;
    });
    return true;
  }
  const downloadRow = on('[data-download-spec]');
  if (downloadRow) {
    downloadSpec(object);
    rowSays(downloadRow, 'Saved', 1400);
    return true;
  }
  const copyRow = on('[data-copy-spec]');
  if (copyRow) {
    copyText(specMarkdown(object, specOf(object))).then(copied => rowSays(copyRow, copied ? 'Copied' : 'Copy failed', 1400));
    return true;
  }
  const previewRow = on('[data-preview-spec]');
  if (previewRow) {
    previewOpen = !previewOpen;
    previewRow.setAttribute('aria-expanded', previewOpen);
    const box = previewRow.parentElement.querySelector('.export-preview');
    if (box) box.hidden = !previewOpen;
    return true;
  }
  return false;
}
