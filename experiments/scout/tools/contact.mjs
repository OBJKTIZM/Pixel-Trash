// Puts several scout models' pictures on one sheet, to review a batch. Added 2026-12-23.
// Usage, from the repo root: node experiments/scout/tools/contact.mjs <sheet name> <view,view> "object" ...
// Writes models/contact-<name>.png (ignored by git). Needs python3 with Pillow.
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const models = join(dirname(fileURLToPath(import.meta.url)), "..", "models");
const [name, views, ...objects] = process.argv.slice(2);
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const py = `
import sys, json
from PIL import Image, ImageDraw
root, name, views, objs = sys.argv[1], sys.argv[2], sys.argv[3].split(","), json.loads(sys.argv[4])
W = 480
cells = []
for o, s in objs:
    for v in views:
        try: im = Image.open(f"{root}/{s}-{v}.png").convert("RGB")
        except Exception: im = Image.new("RGB", (W, W), (60, 0, 0))
        im = im.resize((W, round(im.height * W / im.width)))
        ImageDraw.Draw(im).text((8, 6), f"{o} / {v}", fill=(20, 20, 20))
        cells.append(im)
cols = max(len(views), 4 - 4 % len(views)); h = max(c.height for c in cells)
rows = -(-len(cells) // cols)
sheet = Image.new("RGB", (cols * W, rows * h), (120, 115, 108))
for i, c in enumerate(cells): sheet.paste(c, (i % cols * W, i // cols * h))
sheet.save(f"{root}/contact-{name}.png"); print(f"{root}/contact-{name}.png", sheet.size)
`;
process.stdout.write(execFileSync("python3", ["-c", py, models, name, views, JSON.stringify(objects.map((o) => [o, slug(o)]))]));
