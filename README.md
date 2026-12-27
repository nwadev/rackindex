# RackIndex V0.8

**Vendor-neutral rack equipment catalog, preliminary RFQ configurator, and product comparison demo.**

RackIndex helps application engineers, sales engineers, and data center teams screen rack equipment across manufacturers, build a preliminary bill of materials (BOM), inspect product records, and export a CSV shortlist. The current release is a static portfolio demo. It does not replace manufacturer engineering review, formal quotation, or a certified electrical design.

## Live demo

After GitHub Pages is enabled, the project site will be:

`https://nwadev.github.io/rackindex/`

## What's included

- **534 catalog records across 10 categories**, including 500 rack PDU records and 34 supplemental sample records.
- Shared JSON catalog used by the web configurator and Chrome extension.
- Three one-click RFQ examples: 208V single-phase, 208V three-phase, and 415V three-phase.
- Deterministic product screening with voltage, phase, nominal input current, input plug, dedicated outlet-count, and cabinet-fit checks. Combo outlets that could satisfy a dedicated C13 requirement are flagged for review rather than assumed compatible.
- Product detail views with source links and grouped source fields.
- Configuration review, conceptual rack elevation, BOM CSV export, and print/PDF output.
- Quick Finder settings export for the companion Chrome extension.
- Catalog validation script: `python validate_catalog.py`.

## Quick start

### Run the web configurator locally

The configurator loads JSON files with `fetch()`, so it must run from a local web server rather than by opening the HTML file directly.

**Windows:** double-click `Start RackIndex Server.bat`.

**Any platform:** run the following command from the project root:

```bash
python -m http.server 8000
```

Open `http://localhost:8000/index.html`.

Keep the `catalog/` directory beside `index.html`.

### Install the Chrome extension locally

1. Extract or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository root, the folder containing `manifest.json`.

The extension reads the same `catalog/` JSON files as the web configurator. It does not contain a second catalog copy.

## GitHub Pages deployment

This is a static site. No Node build, backend, database, API key, or GitHub Actions workflow is required for the current version.

1. Push the repository contents to the `main` branch.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then click **Save**.
5. Wait for the deployment to finish. GitHub will show the published site URL in the Pages panel.

`index.html` must remain at the repository root, with `catalog/` beside it. The app requests files using relative paths such as `./catalog/manifest.json`, which works on a GitHub project site path.

## Configure the feedback button

The sidebar includes a **Give Feedback** button. Before publishing, create a Tally form and paste its public URL into `FEEDBACK_FORM_URL` near the top of the application script in `index.html`.

Suggested form fields:

- What were you trying to do?
- What worked well?
- Where did you get stuck?
- What would make RackIndex more useful?
- Your role (application engineering, sales engineering, data center operations, procurement, other)
- Email address (optional, only if the respondent wants a reply)

In Tally, enable **Self email notifications** so new responses are forwarded to the form owner's inbox. Tally documents this notification feature as free for all users: https://tally.so/help/self-email-notifications.

If you have not configured the form URL yet, the button will show a setup message rather than opening a broken link.

## Catalog structure and data quality

- `catalog/manifest.json` lists the category files and expected record counts.
- `catalog/rack-pdus.json` contains 500 PDU records. Each record retains 71 source fields in `sourceFields`.
- `catalog/detail-field-groups.json` groups source fields into readable product-detail sections.
- `catalog/rack-visual-profiles.json` contains conceptual rack footprints.
- `catalog/product-template.json` shows the normalized product structure for future additions.

The 500 PDU records currently have these catalog statuses:

| Status | Records |
|---|---:|
| Verified | 409 |
| Partial | 56 |
| Conflict | 35 |

All 500 PDU records have a product URL; 498 have a datasheet URL. 303 have a populated price value, and 302 include price provenance fields. Prices are public observations, not live quotes. They may be historical and should not be treated as current supplier pricing.

The 34 supplemental non-PDU records are sample records intended to make the rack workflow demonstrable. Their presence does not mean every category is a fully verified catalog. The demo presets are illustrative and should be edited and independently checked before any real project use.

Run the catalog validator after changing product data:

```bash
python validate_catalog.py
```

## Important limitations and safe use

- RackIndex is a **preliminary screening tool**, not a certified electrical design, purchase order, or supplier quotation.
- Confirm voltage, phase, topology, plug/pin configuration, rated continuous current, branch protection, phase balance, outlet allocation, A/B feed failover, approvals, mechanical clearances, and thermal constraints against the manufacturer's current documentation. The current RFQ screening engine does not yet calculate topology compatibility, phase balance, branch limits, or full A/B failover capacity. Treat these as required engineering review items.
- Unknown specifications should remain unknown. Do not treat missing values as zero or as a match.
- Price observations are not guaranteed current. Keep MSRP, distributor street price, and other price types distinct.
- The browser app currently keeps RFQ edits in page memory. Refreshing the page resets the web configurator to its starting demo state. Export the BOM CSV or print/save a PDF before leaving a session. The Chrome extension has its own separate local workspace.
- The analysis charts load Chart.js from jsDelivr, and the UI loads fonts and Tailwind from external CDNs. Chart rendering and external fonts require an internet connection.
- The Chrome extension requests access to all websites so its quick-finder launcher can appear across pages. Review the extension source and permissions before loading it.

## Data and intellectual property

RackIndex is an independent portfolio project built from public product information. Product names, specifications, and links belong to their respective manufacturers. Source URLs are provided for verification. Do not redistribute manufacturer manuals, drawings, product images, confidential pricing, customer data, employer files, or proprietary business rules unless you have permission.

The project is not affiliated with or endorsed by any manufacturer or employer. Use personal equipment and public sources only. Do not upload confidential employer information to this repository.

No open-source license is included in this initial release. This avoids implying that third-party catalog data is freely relicensable. A separate license for original RackIndex code can be added after the code and data rights are reviewed.

## Release history

- **V0.8**: Shared catalog architecture, public configurator entry point, RFQ demo presets, feedback-link integration point, and screening refinements.

See [RELEASE_NOTES_V0.8.md](RELEASE_NOTES_V0.8.md) for the release checklist.
