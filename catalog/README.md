# Shared RackIndex catalog

This is the single product-data source for the HTML configurator and Chrome extension. Both load `manifest.json`, then fetch the category JSON files listed there.

- `rack-pdus.json`: 500 PDUs with full 71-column `sourceFields` records.
- Other category files: cabinets, UPS, ATS, servers, network switches, sensors, battery modules, cooling/RDHx, and cable management.
- `detail-field-groups.json`: display grouping for the 71 PDU source columns.
- `rack-visual-profiles.json`: conceptual rack illustration footprints.
- `product-template.json`: schema example for adding or enriching products.

Edit these JSON files directly. Do not create a second catalog under an extension subfolder. Run `python validate_catalog.py` from the project root after changes.
