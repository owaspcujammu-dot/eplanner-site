# SENTINEL//EVENTS — Cybersecurity Event Planner

A dependency-free static site (HTML + CSS + vanilla JS). Data is saved in the browser's `localStorage`.

```
index.html       page structure (semantic sections + two <dialog>s)
css/styles.css   dark neon theme, responsive layout
js/data.js       ALL catalog content: categories, event types, default checklist
js/app.js        directory filters, planner (list + month grid), checklists, storage
```

## Run locally

Open `index.html` directly in a browser, or serve the folder (recommended):

```powershell
python -m http.server 8765
```

Then visit http://localhost:8765.

## Add a new event category

Edit `js/data.js` only:

1. **New event type:** copy any object in `EVENT_TYPES`, give it a unique `id`, and fill in the fields
   (`name`, `code`, `family`, `formats`, `levels`, `duration`, `audience`, `summary`, `description`,
   `activities`, `prep`). It appears in the directory, search, filters and the "Event type" dropdown automatically.
2. **New filter group (family):** add `{ id, name, accent }` to `FAMILIES`, then set `family` on your event types to that id.

Don't rename an `id` after people have saved events with it — saved events refer to it.
