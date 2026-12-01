/* Views: one to twelve windows the demo draws itself. (Demos that hand over models use `views` instead; see declared.js.)
   parts: { windows, look, lo, hi } */
import { createWindows } from "../windows.js";
export default (page, parts) => createWindows(page.main, [{ windows: parts.windows }], parts);
