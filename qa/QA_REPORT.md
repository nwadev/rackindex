# RackIndex V0.8 shared-catalog QA report

## Result

**PASS** for the requested UI changes, shared-catalog wiring, and tested interactions.

## UI checks

- `Continue to equipment search` and `Review configuration` render at 34 px high and retain intrinsic width.
- `Load Role Preset`, `View JSON Config`, and `Download settings JSON` render at the same 34 px control height.
- Catalog Coverage `Category`, `Manufacturer`, and `Status` selects render at 34 px.
- Catalog Coverage auto-populates on first render: 1-50 of 534 records.
- Equipment Search advanced filters open correctly. No quantity control was added to the advanced-filter area.
- HTML BOM quantity inputs use textfield appearance, hiding native number spinners while preserving the minus/plus buttons.
- Extension Quick Finder and BOM quantity steppers also hide native number spinners. The explicit minus/plus controls remain functional.

## Catalog checks

- One shared `catalog/` directory is used by both interfaces.
- 534 unique products across 10 categories.
- 500 Rack PDU records each retain all 71 source fields in `sourceFields`.
- The HTML contains no embedded product catalog block or embedded product list.
- The extension folder contains no second catalog copy. Its loader reads the root `catalog/` files.
- Extension-specific normalized fields were merged into the canonical product JSON only where canonical values were missing. Existing canonical values were not overwritten.

## Interaction checks

- Main configurator boots with 534 records.
- Product detail drawer opens and reads the grouped source fields from JSON.
- All four analysis-model panels and tab switching initialize.
- Extension loads product results from the same catalog, opens product details, and exposes normalized technical fields such as continuous amps and product type.
- HTML and extension quantity plus buttons increment values correctly.
- JavaScript syntax checks pass for the HTML app and extension scripts.
- No JavaScript page errors or console errors in the interaction harness.

## Test note

The browser harness used the package's actual catalog JSON and a lightweight Chart.js test double to exercise analysis-panel initialization and tab interactions. The production page still loads Chart.js from its existing CDN reference for actual graph rendering. Live charts therefore require internet access.


## GitHub Pages preparation

- Added root `index.html`; all catalog requests remain relative to `./catalog/`.
- Added three demo RFQ presets using catalog SKUs with `Verified` status.
- Added input-plug and C19 screening checks; current threshold compares RFQ breaker amps with catalog `nominalAmps`; missing nominal-current data is flagged for review. Rated continuous amps are displayed separately. Dedicated C13 and C19 counts are checked independently; combo outlets trigger review if they are needed to meet a C13 requirement.
- Added a Tally feedback-link integration point. The live form URL must be configured before public launch.
- Updated local launcher and README to use `index.html`.


## Deployment smoke-test results

- JavaScript syntax check: PASS.
- Browser smoke test: 534 catalog records loaded and all three one-click presets rendered.
- Edge preset: AP8841 / 208V 1Φ / 30A nominal / NEMA L6-30P: Strong fit.
- Colocation preset: VP8865 / 208V 3Φ / 30A nominal / NEMA L21-30P: Strong fit.
- High-density preset: PDU3XVSR6G30A / 415V 3Φ / 30A nominal / IEC-60309: Strong fit.
- Feedback button: setup message displayed when the Tally URL is blank. Configure the real form URL before launch.
- External CDN resources were stubbed in the test harness; live Chart.js and font loading still require network access.
