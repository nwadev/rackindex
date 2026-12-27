# RackIndex

Compare rack power distribution units (PDUs) from Eaton, Legrand, Schneider Electric and Vertiv. Screen products against a request for quotation (RFQ), review a rack layout and export a bill of materials (BOM).

**[Open the configurator](https://nwadev.github.io/rackindex/)** · [Send feedback](https://tally.so/r/7XZ8KL) · [Release notes](RELEASE_NOTES_V0.8.md)

## Build a shortlist

1. In **Project brief**, enter your rack count, load per rack, voltage, phase, plug and outlet requirements. To explore a sample project, choose one of the three presets.
2. In **Equipment search**, select a category or search by SKU. Keep **Apply current RFQ** checked to see how products fit your requirements.
3. Open a product to compare nominal and continuous current, outlet types and dimensions. Check the manufacturer links for ratings and installation requirements.
4. Add equipment to the BOM. In **Configuration review**, adjust quantities, inspect the rack layout and review the known-price subtotal.
5. Export the BOM as CSV or print the configuration to PDF before refreshing or closing the page. The web configurator keeps changes only for the current session.

## Example projects

| Preset | Supply | Racks | Load per rack | Total IT load |
| --- | --- | ---: | ---: | ---: |
| Edge | 208 V single-phase | 10 | 4 kW | 40 kW |
| Colocation | 208 V three-phase | 12 | 8 kW | 96 kW |
| High density | 415 V three-phase | 8 | 15 kW | 120 kW |

The load represents the full project. The BOM totals only the quantities you select. Check quantities before requesting a quote.

## Read the results

The [catalog](catalog/) contains 500 rack PDUs and 34 additional records across nine other categories. Use **Catalog coverage** to browse by manufacturer, category or status.

| PDU status | Count | How to use it |
| --- | ---: | --- |
| Verified | 409 | Check the current manufacturer documentation before ordering. |
| Partial | 56 | Confirm missing specifications before shortlisting. |
| Conflict | 35 | Resolve discrepancies with the manufacturer before selection. |

Prices are historical observations or examples. Missing prices are excluded from the known-price subtotal. Confirm pricing and availability with a supplier.

RackIndex screens for compatibility. A strong fit still requires engineering review of wiring topology, branch protection, phase balance, outlet allocation, A/B failover, clearances and cooling. The analysis charts include illustrative models.

## Optional desktop setup

The hosted configurator requires no installation. To run a local copy, download and extract the repository. With Python 3 installed, run the following command in the project folder.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

On Windows, double-click **Start RackIndex Server.bat**. Open [the local configurator](http://127.0.0.1:8000/) in your browser. The catalog requires an HTTP server. External fonts and charts require internet access.

## Quick Finder for Chrome

Quick Finder is an optional extension with a separate local workspace. It requests access to websites to display its launcher. Review the permissions in [manifest.json](manifest.json) before installation.

1. Download and extract the repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Select **Load unpacked** and choose the folder containing the top-level `manifest.json`.

Use **Quick Finder settings** in the configurator to export settings for the extension.

RackIndex is independent of the listed manufacturers. Product names and trademarks belong to their respective owners.
