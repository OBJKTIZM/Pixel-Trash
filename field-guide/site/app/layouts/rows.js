/* Rows: labeled rows of windows, one row compared with another.
   parts: { groups: [{ title, windows }], look, lo, hi } */
import { createWindows } from "../windows.js";
export default (page, parts) => createWindows(page.main, parts.groups, parts);
