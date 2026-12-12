// The address and the browser's history.
//
// The address always says what the page shows: ?q=words#group/category/object, with /open at the end for
// its tools. Opening an object adds one step to the history, and its tools a second, so the browser's back
// button (or a swipe) goes tools → peek → gallery, and forward goes the other way.
// Each step remembers its depth: 0 the gallery, 1 an object, 2 its tools (once a full page of their own).
import { groups } from './catalog.js';
import { state, el, searching } from './state.js';
import { goToGroup } from './group-list.js';
import { renderGallery, cancelRender } from './gallery.js';
import { setQuery } from './results.js';
import { openObject, closeObject } from './object.js';
import { openFull, closeFull } from './full-page.js';

let onObjectStep = false;   // the history holds our step for an open object
let onFullStep = false;     // ...and our step for its tools

// This page load starts at the gallery, whatever was in the history before a reload.
try { history.replaceState({ step: 0 }, ''); } catch (e) {}

function addStep(step) {
  try {
    history.pushState({ step }, '');
    return true;
  } catch (e) {
    return false;   // no history to write to: the ✕ and Esc still work
  }
}

export function enterObjectStep() {
  if (!onObjectStep) onObjectStep = addStep(1);
}

export function enterFullStep() {
  if (!onFullStep) onFullStep = addStep(2);
}

// Go back one level: tools → peek → gallery. Through the browser's history when opening added a step,
// so the ✕, Esc, the back button and a swipe all agree.
export function back() {
  if (state.fullOpen) {
    if (onFullStep) history.back();
    else closeFull();
  } else if (state.object) {
    if (onObjectStep) history.back();
    else closeObject();
  }
}

// Close the object, and its tools if they are open: back two steps at once (the peek's ✕ with the tools open).
export function backOut() {
  const steps = (onFullStep ? 1 : 0) + (onObjectStep ? 1 : 0);
  if (steps) history.go(-steps);
  else if (state.object) closeObject();
}

// Write what the page shows into the address, without adding a step.
export function writeAddress() {
  const { group, category, object } = state;
  const path = (searching() ? [object?.group.id, object?.category.id, object?.id] : [group?.id, (object ? object.category : category)?.id, object?.id])
    .filter(Boolean).join('/') + (state.fullOpen ? '/open' : '');
  const query = el.searchInput.value.trim();
  try {
    history.replaceState(history.state, '', location.pathname + (query ? '?q=' + encodeURIComponent(query) : '') + (path ? '#' + path : ''));
  } catch (e) {}
}

// What the address asks for.
export function readAddress() {
  const [groupId, categoryId, objectId, last] = location.hash.slice(1).split('/').filter(Boolean);
  return {
    query: new URLSearchParams(location.search).get('q') || '',
    groupId, categoryId, objectId,
    full: last === 'open',
  };
}

const objectIn = address => groups.find(group => group.id === address.groupId)
  ?.categories.find(category => category.id === address.categoryId)
  ?.objects.find(object => object.id === address.objectId);

// An object can be opened if the search, when there is one, holds it.
const canOpen = object => object && (!state.hits || state.hits.has(object));

// Make the page show an address: a link someone followed, or one typed or pasted in.
export function showAddress(address) {
  if (address.query.trim() !== el.searchInput.value.trim()) setQuery(address.query);
  const group = groups.find(each => each.id === address.groupId);
  if (!group) return;
  state.group = group;
  goToGroup(group, true);
  state.category = group.categories.find(category => category.id === address.categoryId) || null;
  cancelRender();
  renderGallery();

  const object = objectIn(address);
  if (!canOpen(object)) return;
  writeAddress();   // this step of the history is the gallery; the object and its tools each add their own
  openObject(object).then(() => { if (address.full && state.object === object) openFull(true); });
}

// The browser moved through the history: back, forward, or a new address typed in.
addEventListener('popstate', () => {
  const address = readAddress();

  if (history.state === null) {
    // An address typed or pasted into this tab. It starts a new step at the gallery.
    try { history.replaceState({ step: 0 }, ''); } catch (e) {}
    onObjectStep = onFullStep = false;
    closeObject(true);
    showAddress(address);
    return;
  }

  const step = history.state.step || 0;
  const was = onFullStep ? 2 : onObjectStep ? 1 : 0;
  onObjectStep = step >= 1;
  onFullStep = step >= 2;

  if (step <= was) {
    // Back: close down to that level, keeping what is open now. (That step's own address may be out of
    // date: it was last written before you stepped to another object, or typed, on the level above.)
    if (step === 0) closeObject();
    else if (step === 1 && state.fullOpen) closeFull();
    return;
  }

  // Forward again, to an object or its tools, closed: open what that step's address names.
  if (address.query.trim() !== el.searchInput.value.trim()) setQuery(address.query);
  const object = objectIn(address);
  const opened = canOpen(object) && object !== state.object ? openObject(object) : Promise.resolve();
  opened.then(() => { if (step === 2 && state.object && !state.fullOpen) openFull(); });
});
