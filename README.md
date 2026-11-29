# BToE Quick Lookup

A small, dependency-free web app for quickly looking up entries in the **Behavioral Table of Elements** (BToE) — the periodic-table-style chart of human behavior signals organized by body region (head at the top, feet at the bottom) and by stress/deception level (low on the left, high on the right).

## Run it

No build step and no dependencies. Either:

- open `index.html` directly in a browser, or
- serve the folder locally: `python3 -m http.server 8000` then visit `http://localhost:8000`

## Features

- Periodic-table-style grid: one cell per behavior with its **symbol**, **name**, stress/deception gradient dots, and deception-timeframe code
- Instant search across symbol, name, region, meaning, and gesture lists (press `/` to jump to search)
- Filters: body region, deception timeframe (B/D/A/Var), sexual propensity (U/M/F), and sorting (name / stress / region)
- Click any cell for a detail view: meaning, confirming gestures, amplifying gestures, microphysiological indicators, variable factors, cultural prevalence
- Keyboard navigation in the detail view: `←` / `→` to move between filtered results, `Esc` to close
- **CSV import** to load your own copy of the table (persisted in `localStorage`), plus a reset back to the built-in sample data
- Responsive dark UI, works fully offline

## CSV import format

Header row required, at minimum `symbol` and `name`. Optional columns: `region`, `stress` (1–5), `timeframe` (B/D/A/Var), `propensity` (U/M/F), `cultural`, `meaning`, `confirming`, `amplifying`, `micro`, `variable`. List fields separate multiple entries with `;` or `|`. See `sample-import.csv` for an example.

## Tests / CI

`node test/validate.js` checks file presence, JS syntax, the data schema, HTML references, and mobile CSS markers. `node test/smoke.test.js` runs a DOM-stubbed behavior test (render, search, filters, modal, CSV import, reset). Both run in CI on every pull request via `.github/workflows/validate.yml`.

## Data note

This is an **unofficial companion tool**, not affiliated with or endorsed by Chase Hughes / Ellipsis Behavior. The built-in entries in `data.js` are generic, publicly known behavior examples written in plain language — they are not a copy of the copyrighted chart. To look up the full table, import your own licensed copy (the authors distribute the BToE as a spreadsheet) via the Import CSV button.
