# Turbo-Search

Turbo-Search website, hosted on GitHub Pages at https://brianwigfield.github.io/Turbo-Search/.

## Local development

Static HTML, CSS, and JavaScript — no framework, build step, backend, or API keys.
Preview locally with:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

For a GitHub Pages-style repository-subpath preview, use `npm start` and open
http://127.0.0.1:4173/Turbo-Search/. Assets and the catalog use relative URLs so
the app works at both the domain root and a repository subpath.

## Application

Select make → model → year → engine/powertrain, with optional manual trim.
If the source has no engine details, the app explicitly indicates that and lets
you continue. Changing the vehicle resets the selected part and priority.
The 15 illustrated categories open touch-friendly part menus. Use Enter/Space
or Up/Down to open a menu, Up/Down and Home/End to navigate, Enter/Space to
choose, and Escape to dismiss. Customize separately records All, Performance,
Reliability, or Wallet-friendly preferences.
At widths of 700px and below, vehicle fields, part categories, and priority
choices use a single column. Results sits below the selection panels at widths
of 1200px and below; only wider desktop layouts use the sticky Results sidebar.

Results is intentionally a **placeholder** showing the current selections.
Live inventory, product filtering, seller/installer search, and shopping APIs
are not connected. Categories and part types are general, not verified fitment
or recommendations. Confirm vehicle details and fitment before buying.

## Vehicle catalog

`vehicle-catalog.json` is the public FuelEconomy.gov U.S. vehicle snapshot.
The app displays its source date and coverage, plus loading, failure, and retry
states. Coverage varies and trim is free text, not a fitment lookup.

Refresh the checked-in snapshot with Python 3 (network access required):

```sh
python3 update_vehicle_catalog.py
```

The updater downloads the official CSV archive and preserves distinct
engine/powertrain descriptions. Review and commit the updated JSON to deploy it.
Headlines use Lilita One and UI text uses Nunito from Google Fonts, with local
font fallbacks when offline. All 15 supplied SVG category icons are local.

## Browser checks

```sh
npm ci
npx playwright install chromium webkit
npm test
```

Chromium and WebKit checks exercise the actual app at `/Turbo-Search/`, including 320px and 375px
phones, tablet and desktop layouts, menu bounds and keyboard/touch controls,
vehicle resets, preference summaries, missing/electric engine details, local icons,
and catalog failure/retry. These are emulated viewports, not physical-device tests.
Node/npm and Playwright are development-only; Pages serves the static files.

## Deployment

Pushes to `main` deploy automatically via `.github/workflows/pages.yml`.
