# RackIndex V0.8 release notes

## Included

- Public GitHub Pages entry point (`index.html`) using the shared `catalog/` directory.
- Three one-click RFQ examples for 208V single-phase, 208V three-phase, and 415V three-phase configurations.
- RFQ screening checks for nominal input current, input plug, dedicated C13 and C19 outlets, and cabinet fit. Missing nominal-current data and uncertain combo-outlet allocation are flagged for review.
- Product displays distinguish nominal current from rated continuous current.
- Sidebar feedback button ready for a Tally form URL.
- Updated README with Pages deployment, data quality, and public-demo limitations.

## Before publishing

- [ ] Create a Tally feedback form.
- [ ] Paste the published Tally URL into `FEEDBACK_FORM_URL` in `index.html`.
- [ ] Run `python validate_catalog.py`.
- [ ] Test all three demo presets and verify source links.
- [ ] Enable GitHub Pages from `main` / root.
- [ ] Create GitHub release tag `v0.8`.

## Scope note

The demo presets are illustrative RFQ examples, not engineered designs. Verify all electrical, mechanical, redundancy, thermal, and commercial requirements against current manufacturer documentation before use.
