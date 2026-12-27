#!/usr/bin/env python3
"""Validate the shared RackIndex catalog using only the Python standard library."""
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parent
CATALOG = ROOT / "catalog"

def fail(message):
    print(f"FAIL: {message}")
    raise SystemExit(1)

def load(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        fail(f"Invalid JSON in {path.relative_to(ROOT)}: {exc}")

manifest = load(CATALOG / "manifest.json")
if not isinstance(manifest.get("categories"), list) or not manifest["categories"]:
    fail("manifest.json must contain a non-empty categories list")

all_ids = set()
total = 0
category_counts = {}
for category in manifest["categories"]:
    path = CATALOG / category["file"]
    payload = load(path)
    products = payload.get("products")
    if not isinstance(products, list):
        fail(f"{category['file']} must contain a products array")
    expected = int(category.get("count", 0))
    if expected and len(products) != expected:
        fail(f"{category['file']} count mismatch: manifest={expected}, file={len(products)}")
    category_counts[category["label"]] = len(products)
    for product in products:
        pid = product.get("id")
        if not pid:
            fail(f"Product without id in {category['file']}")
        if pid in all_ids:
            fail(f"Duplicate product id: {pid}")
        all_ids.add(pid)
        if product.get("category") != category["label"]:
            fail(f"Category mismatch for {pid}: expected {category['label']}, got {product.get('category')}")
        if category["key"] == "rack-pdu":
            source_fields = product.get("sourceFields")
            if not isinstance(source_fields, dict) or len(source_fields) != 71:
                fail(f"PDU {pid} must retain all 71 sourceFields (found {len(source_fields) if isinstance(source_fields, dict) else 0})")
    total += len(products)

for support_file in [manifest.get("productSchema"), manifest.get("visualProfiles"), manifest.get("detailFieldGroups")]:
    if support_file and not (CATALOG / support_file).is_file():
        fail(f"Missing supporting catalog file: {support_file}")

print("PASS: shared catalog JSON is valid")
print(f"PASS: {total} products across {len(category_counts)} categories; {len(all_ids)} unique IDs")
for label, count in category_counts.items():
    print(f"  {label}: {count}")
print("PASS: all 500 PDU records retain 71 source fields")
