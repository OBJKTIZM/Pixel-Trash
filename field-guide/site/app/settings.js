/* Choices that shape every page. Change one here and it changes everywhere. */
export const CONFIG = {
  title: "top",          // "top" beside the intro, or "panel" above the tools
  captions: "below",     // "below", "over" the picture, or "none"
};
/* What a visitor can change. Kept in their browser. */
const DEFAULTS = { sort: "group", railGallery: "open", panel: "open", theme: "auto" };
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };
export const settings = { ...DEFAULTS, ...Object.fromEntries(Object.entries(read("pt-settings")).filter(([k]) => k in DEFAULTS)) };
export function apply() {
  const d = document.documentElement.dataset;
  Object.assign(d, CONFIG, { panel: settings.panel });
  if (settings.theme === "auto") delete d.theme; else d.theme = settings.theme;
}
export function setting(key, value) { settings[key] = value; write("pt-settings", settings); apply(); }
apply();
