# Pixel Trash library

One cohesive collection of post-apocalyptic trash and junk for games, where each object is a lasting spec that can produce many versions. No models are built for now; AI will build them later from this data.

| Doc | What it covers |
|---|---|
| [goals.md](docs/goals.md) | Purpose and goals, on one page. Start here |
| [map.md](docs/map.md) | The six parts of the library, and what is agreed, proposed or open |
| [database.md](docs/database.md) | Objects, tags and views |
| [catalog.md](docs/catalog.md) | Groups and categories |
| [objects.md](docs/objects.md) | The first object list, unreviewed |
| [card-sort.md](docs/card-sort.md) | Field Guide cards sorted into the map |
| [specs/drink-can.md](docs/specs/drink-can.md) | The first spec, a drink can, on one page. Mostly proposed |
| [specs/drink-can-reference.md](docs/specs/drink-can-reference.md) | Research, sources and lessons behind the drink can spec |
| [specs/drink-can.html](docs/specs/drink-can.html) | The drink can spec on one visual page. Open it in a browser. The .md file stays the source |
| [browser/index.html](browser/index.html) | Black and white page for browsing groups, categories and objects. Open it in a browser. After editing `objects.md`, run `python3 library/browser/build.py` |
| [browser/prototypes/](browser/prototypes/browse.html) | Navigation prototypes on the same data. `browse.html` puts search over one outline (groups that fold open to show their categories) and a gallery of objects on the right, where a click opens one object; `browse-big.html` is a variation with the groups as big words in a looping list on the left, the chosen group's categories as links under its word (a line beside them fills as the gallery scrolls; the word sits high and stays put, and the full list fades in around it on hover; the gallery runs on from group to group and loops like the list, and the list glides on as the next group fills the gallery, its links sliding out and in with the words), and search, where the results are one grid, best match first, and the left panel lists the matches by name, following the grid and bringing a picture into view when you point at its name; `browse-wide.html` is the earlier wide-columns version; `search.html` and `columns.html` are each half on its own. Not decided |

Words are defined in [docs/words.md](../docs/words.md), shared with the Field Guide. Earlier material is in [archive/kickoff/](../archive/kickoff/README.md).
