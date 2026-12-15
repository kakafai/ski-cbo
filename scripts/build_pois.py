#!/usr/bin/env python3
"""
Build data/osm_pois.json from ski-cbo.old/data:
  - onsen, viewspots, supermarkets, sportshops ONLY.
(Ski-resort restaurants from ski-butler and raw uncurated OSM restaurants are excluded;
 all restaurants come from curated_pois.json with recommended dishes & price ranges.)
"""

import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD_DATA = "/home/antigravity/kakafai/ski-cbo.old/data"
OUT_PATH = os.path.join(ROOT, "data", "osm_pois.json")

pois = {}

def add_poi(poi):
    key = poi["id"]
    if key not in pois:
        pois[key] = poi

for folder, default_cat in [("onsen", "onsen"), ("viewspots", "viewspot"), ("shopping", "shopping")]:
    for path in glob.glob(os.path.join(OLD_DATA, folder, "*.json")):
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        for feat in data.get("features", []):
            coords = feat.get("geometry", {}).get("coordinates", [])
            if len(coords) < 2:
                continue
            lon, lat = coords[0], coords[1]
            props = feat.get("properties", {})
            tags = props.get("tags", {})
            name = props.get("name") or props.get("nameEn") or ""
            if not name:
                continue

            cat = default_cat
            if folder == "shopping":
                shop = tags.get("shop", "")
                low_name = name.lower()
                if shop in ("sports", "outdoor", "ski", "bicycle") or any(k in low_name for k in ["ski", "snow", "sport", "rhythm", "burton", "patagonia", "スキー", "スノー"]):
                    cat = "sportshop"
                elif shop in ("supermarket", "department_store", "mall") or any(k in low_name for k in ["lucky", "maxvalu", "co-op", "coop", "スーパー", "ラルズ", "イオン"]):
                    cat = "supermarket"
                else:
                    continue

            osm_id = props.get("osmId") or f"{lat:.5f},{lon:.5f}"
            add_poi({
                "id": f"osm/{props.get('osmType', 'node')}/{osm_id}",
                "name": name,
                "nameJa": name,
                "category": cat,
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "hours": props.get("hours") or tags.get("opening_hours") or "",
                "area": props.get("address") or "二世古・俱知安",
                "source": "osm"
            })

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(list(pois.values()), f, ensure_ascii=False, indent=2)

print(f"Built {len(pois)} non-restaurant POIs -> {OUT_PATH}")
