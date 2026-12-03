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
choose, and Escape to dismiss. Section 3, Results, combines a one-row
All / Performance / Reliability / Wallet-friendly filter with the matching
products, shown as tiles three across on desktop, two on tablets (900px and
below), and one on phones (560px and below). Ratings display as star graphics
with review counts. Select Compare on two or three tiles, then open the compare
modal for a side-by-side table that highlights the lowest price, highest rating,
and most reviews; it stacks labels inside cells on phones. Changing the part or
vehicle clears the comparison. At widths of 700px and below, vehicle fields and
part categories use a single column.

Results uses fictional products, prices, ratings, and reviews, not live
inventory or recommendations. The selected vehicle is not used to verify
fitment. Seller/installer search and shopping APIs are not connected. Confirm
vehicle details and fitment before buying.

## Vehicle catalog

`vehicle-catalog.json` is the public FuelEconomy.gov U.S. vehicle snapshot.
The app provides loading, failure, and retry states; source date and coverage
metadata remain in the snapshot rather than the vehicle-selection UI.
Coverage varies and trim is free text, not a fitment lookup.

Refresh the checked-in snapshot with Python 3 (network access required):

```sh
python3 update_vehicle_catalog.py
```

The updater downloads the official CSV archive and preserves distinct
engine/powertrain descriptions. Review and commit the updated JSON to deploy it.
Headlines use Lilita One and UI text uses Nunito from Google Fonts, with local
font fallbacks when offline. All 15 supplied SVG category icons are local.

## Your vehicles and wishlists

Save a complete vehicle from Section 1, or add a result to its wishlist to save
the vehicle automatically. Saving selects the vehicle from the saved list, hides
the manual form, and scrolls to part categories; choosing a part scrolls to
Results. Saved vehicles appear in Section 1's selector and on
`your-vehicles.html`, reached through the **Your vehicles** header link
(**Search** returns to the app).
Each vehicle has its own wishlist; parts can be removed from Results or from
the Your vehicles page. **Find parts for this vehicle** returns to the app with
that saved vehicle selected.

Vehicles are distinguished by make, model, year, engine/powertrain, and trim.
Trim matching ignores case and repeated whitespace, so saving the same
configuration does not create duplicates. Changing a vehicle resets the chosen
part and priority. A saved vehicle can be selected even when the vehicle catalog
is unavailable; saved details do not verify fitment.

`vehicle-storage.js` persists a versioned document under the localStorage key
`turbo-search:your-vehicles:v1`. Wishlist entries contain product snapshots, so
the Your vehicles page does not need to fetch either catalog to display them.
Updates are reflected in other open tabs on the same origin. Blocked storage,
quota failures, and malformed saved data produce visible errors; malformed
data is never silently replaced.

Nothing is synced, uploaded, or stored in an account. Storage belongs to this
browser profile and origin: another device, browser, or local preview will have
a separate collection. Clearing site data removes all vehicles and wishlists.
Product images still load from their image URLs, and wishlist prices/reviews
remain fictional snapshots, not current offers.

## Sample product database

`sample-products.json` is a static JSON fixture with **6,330 fictional products**:
15 categories, 211 subcategories, and 10 items per subcategory for each of
Performance, Reliability, and Wallet-friendly. All is an unfiltered view, not
a fourth priority or a separate set of products.

Each item has a stable `id`, `category`, `subcategory`, `priority`, `name`,
`description`, `priceCents`, `currency` (USD), `reviewCount`, `stars` (0-5),
`imageUrl`, `imageAlt`, `isSample`, and `fitmentVerified`. Prices, review counts,
and ratings are synthetic, not scraped market data or customer feedback.
Every item is marked `isSample: true` and `fitmentVerified: false`.

Images reuse the existing user-supplied category SVG illustrations via absolute
GitHub Pages URLs. Products within a category share an illustration; these are
not product-specific photos. No third-party image service or scraping is needed.
The app loads the fixture on the first part selection, filters it locally, and
provides a retry control if loading fails.

Regenerate deterministically from the app's `PART_TYPES` in `script.js` and
category image paths in `index.html`:

```sh
npm run generate:sample-products
npm test -- tests/sample-products.spec.js
```

The generator needs only Node.js built-ins and no network access. The checked-in
JSON is served at `/Turbo-Search/sample-products.json` after deployment. The app
filters `items` by `category`, `subcategory`, and `priority`; All includes every
priority for the selected category and part.

## Browser checks

```sh
npm ci
npx playwright install chromium webkit
npm test
```

Chromium and WebKit checks exercise the actual app at `/Turbo-Search/`, including 320px and 375px
phones, tablet and desktop layouts, menu bounds and keyboard/touch controls,
vehicle resets, preference summaries, missing/electric engine details, local icons,
catalog failure/retry, saved vehicles, per-vehicle wishlists, cross-tab updates,
and storage failure/recovery. These are emulated viewports, not physical-device tests.
Node/npm and Playwright are development-only; Pages serves the static files.

## Deployment

Pushes to `main` deploy automatically via `.github/workflows/pages.yml`.
