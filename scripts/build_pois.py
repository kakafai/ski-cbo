#!/usr/bin/env python3
"""
Build data/osm_pois.json from:
1. ski-cbo.old/data (onsen, restaurants, viewspots, shopping -> supermarket / sportshop)
2. ski-butler/data/restaurants (all 33 Japan ski resorts)
"""

import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD_DATA = "/home/antigravity/kakafai/ski-cbo.old/data"
BUTLER_REST = "/home/antigravity/kakafai/ski-butler/data/restaurants"
OUT_PATH = os.path.join(ROOT, "data", "osm_pois.json")

JP_IDS = [
    "niseko", "furano", "rusutsu", "teine", "kokusai", "moiwa", "tomamu",
    "kamui", "asahidake", "kurodake", "kiroro", "sahoro", "asarigawa",
    "bankei", "tenguyama", "appi", "zao", "nekoma", "arai", "suginohara",
    "madarao", "mtt", "shiga", "yokoteyama", "jigatake", "kashimayari",
    "goryu", "hakuba47", "happo", "iwatake", "tsugaike", "norikura", "cortina"
]

pois = {}

def add_poi(poi):
    key = poi["id"]
    if key not in pois:
        pois[key] = poi

# 1. Load ski-cbo.old GeoJSONs
for folder, default_cat in [("onsen", "onsen"), ("restaurants", "restaurant"), ("viewspots", "viewspot"), ("shopping", "shopping")]:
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
                    continue  # skip tiny gift/convenience shops to keep list clean

            osm_id = props.get("osmId") or f"{lat:.5f},{lon:.5f}"
            add_poi({
                "id": f"osm/{props.get('osmType', 'node')}/{osm_id}",
                "name": name,
                "nameJa": name,
                "category": cat,
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "cuisine": tags.get("cuisine", ""),
                "hours": props.get("hours") or tags.get("opening_hours") or "",
                "area": props.get("address") or "二世古・俱知安",
                "source": "osm"
            })

# 2. Load ski-butler Japan restaurants
for jid in JP_IDS:
    path = os.path.join(BUTLER_REST, f"{jid}.json")
    if not os.path.exists(path):
        continue
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    items = data if isinstance(data, list) else data.get("restaurants", data.get("features", []))
    for idx, item in enumerate(items):
        if isinstance(item, dict) and "geometry" in item:
            lon, lat = item["geometry"]["coordinates"][:2]
            props = item.get("properties", {})
            name = props.get("name") or props.get("nameZh") or ""
            note = props.get("note") or props.get("descZh") or ""
        else:
            lat = item.get("lat")
            lon = item.get("lon") or item.get("lng")
            name = item.get("nameZh") or item.get("name") or item.get("nameEn") or ""
            note = item.get("noteZh") or item.get("specialtyZh") or item.get("descZh") or ""
        if not name or lat is None or lon is None:
            continue
        add_poi({
            "id": f"sb/{jid}/{idx}",
            "name": name,
            "nameJa": item.get("nameJa") or item.get("name") or "",
            "category": "restaurant",
            "lat": round(float(lat), 6),
            "lon": round(float(lon), 6),
            "cuisine": item.get("cuisineZh") or item.get("type") or "",
            "hours": item.get("hours") or "",
            "area": item.get("areaZh") or item.get("area") or "",
            "note": note,
            "source": "osm"
        })

with open(OUT_PATH, "w", encoding="utf-8") as f:
    json.dump(list(pois.values()), f, ensure_ascii=False, indent=2)

print(f"Built {len(pois)} POIs -> {OUT_PATH}")
