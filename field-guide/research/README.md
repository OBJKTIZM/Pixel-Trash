# Research review page

Dark-mode page for browsing the tip research in `tips.csv`.

## Open

From this folder:

```bash
python3 -m http.server 8765
```

Then open [http://127.0.0.1:8765/review.html](http://127.0.0.1:8765/review.html).

You can also open `review.html` directly in a browser if `review-data.js` sits next to it (both files must load; a tiny local server is more reliable).

## Refresh after editing tips

`tips.csv` is the source of truth. After changing it:

```bash
python3 build-review.py
```

That regenerates `review-data.js`. Reload the page.

## Files

| File | Role |
| --- | --- |
| `tips.csv` | Source of truth (id, category, tip, …). Sorted into the Field Guide's groups, with `fit`, `use`, `matches`, `idea` and `trash` columns; the research's own groups are in `old_grouping` |
| `curated.md` | The 21 demo ideas picked from the tips, with the tips behind each. They are in `../docs/demos.md` and on the site's Ideas page |
| `tips_by_grouping.xlsx` | The research's original grouping workbook (not used by the page, not updated by the sorting) |
| `build-review.py` | Builds `review-data.js` from the CSV |
| `review-data.js` | Generated payload embedded by the page |
| `review.html` | Review UI + category pie chart |
