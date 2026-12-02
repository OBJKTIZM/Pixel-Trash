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
| `tips.csv` | Source of truth (id, category, tip, …) |
| `tips_by_grouping.xlsx` | Alternate grouping workbook (not used by the page) |
| `build-review.py` | Builds `review-data.js` from the CSV |
| `review-data.js` | Generated payload embedded by the page |
| `review.html` | Review UI + category pie chart |
