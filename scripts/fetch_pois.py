#!/usr/bin/env python3
"""
Fetch real POI data from OpenStreetMap Overpass API for all 33 Japan ski resorts
from kakafai/ski-butler, covering a ~30-minute driving radius (~22 km).
Categories:
  - restaurant (餐廳)
  - onsen (溫泉)
  - viewspot (觀光景點)
  - supermarket (超級市場)
  - sportshop (運動用品店)
"""

import json
import math
import os
import time
import urllib.parse
import urllib.request

OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "data")
os.makedirs(OUT_DIR, exist_ok=True)

# 33 Japan ski resorts extracted from ski-butler/js/data.js
RESORTS = [
    {"id": "niseko", "region": "北海道", "name": "二世古 Niseko United", "base": "俱知安", "lat": 42.862, "lon": 140.687, "baseLat": 42.901, "baseLon": 140.758},
    {"id": "furano", "region": "北海道", "name": "富良野 Furano", "base": "富良野", "lat": 43.332, "lon": 142.357, "baseLat": 43.342, "baseLon": 142.383},
    {"id": "rusutsu", "region": "北海道", "name": "留壽都 Rusutsu", "base": "留壽都", "lat": 42.752, "lon": 140.903, "baseLat": 42.750, "baseLon": 140.897},
    {"id": "teine", "region": "北海道", "name": "札幌手稻 Teine", "base": "札幌", "lat": 43.079, "lon": 141.192, "baseLat": 43.120, "baseLon": 141.243},
    {"id": "kokusai", "region": "北海道", "name": "札幌國際 Kokusai", "base": "定山溪", "lat": 43.072, "lon": 141.071, "baseLat": 42.967, "baseLon": 141.163},
    {"id": "moiwa", "region": "北海道", "name": "二世古 Moiwa", "base": "昆布溫泉", "lat": 42.852, "lon": 140.631, "baseLat": 42.845, "baseLon": 140.650},
    {"id": "tomamu", "region": "北海道", "name": "星野 Tomamu", "base": "占冠", "lat": 43.063, "lon": 142.628, "baseLat": 43.059, "baseLon": 142.625},
    {"id": "kamui", "region": "北海道", "name": "神居 Kamui", "base": "旭川", "lat": 43.703, "lon": 142.205, "baseLat": 43.770, "baseLon": 142.365},
    {"id": "asahidake", "region": "北海道", "name": "旭岳 Asahidake", "base": "東川・旭川", "lat": 43.658, "lon": 142.812, "baseLat": 43.6531, "baseLon": 142.7989},
    {"id": "kurodake", "region": "北海道", "name": "黑岳 Kurodake", "base": "層雲峽", "lat": 43.7063, "lon": 142.933, "baseLat": 43.724, "baseLon": 142.947},
    {"id": "kiroro", "region": "北海道", "name": "喜樂樂 Kiroro", "base": "赤井川", "lat": 43.069, "lon": 140.985, "baseLat": 43.190, "baseLon": 140.994},
    {"id": "sahoro", "region": "北海道", "name": "佐幌 Sahoro", "base": "新得", "lat": 43.168, "lon": 142.790, "baseLat": 43.157, "baseLon": 142.801},
    {"id": "asarigawa", "region": "北海道", "name": "朝里川溫泉 Asarigawa", "base": "小樽", "lat": 43.138, "lon": 141.026, "baseLat": 43.1442, "baseLon": 141.0364},
    {"id": "bankei", "region": "北海道", "name": "札幌盤溪 Bankei", "base": "札幌", "lat": 43.0286, "lon": 141.2785, "baseLat": 43.062, "baseLon": 141.354},
    {"id": "tenguyama", "region": "北海道", "name": "小樽天狗山 Tenguyama", "base": "小樽", "lat": 43.180, "lon": 140.974, "baseLat": 43.190, "baseLon": 140.994},
    {"id": "appi", "region": "東北", "name": "安比高原 APPI", "base": "八幡平", "lat": 39.9845, "lon": 140.9639, "baseLat": 40.004, "baseLon": 140.970},
    {"id": "zao", "region": "東北", "name": "藏王溫泉 Zao", "base": "山形", "lat": 38.160, "lon": 140.406, "baseLat": 38.168, "baseLon": 140.397},
    {"id": "nekoma", "region": "東北", "name": "貓魔 Nekoma", "base": "裏磐梯", "lat": 37.604, "lon": 140.036, "baseLat": 37.651, "baseLon": 140.088},
    {"id": "arai", "region": "新潟", "name": "樂天新井 Lotte Arai", "base": "妙高", "lat": 36.9884, "lon": 138.1602, "baseLat": 37.081, "baseLon": 138.248},
    {"id": "suginohara", "region": "新潟", "name": "妙高杉之原 Suginohara", "base": "妙高高原", "lat": 36.8642, "lon": 138.135, "baseLat": 36.872, "baseLon": 138.199},
    {"id": "madarao", "region": "長野", "name": "斑尾高原 Madarao", "base": "飯山", "lat": 36.8484, "lon": 138.277, "baseLat": 36.853, "baseLon": 138.303},
    {"id": "mtt", "region": "群馬", "name": "天神平 Mt.T", "base": "水上", "lat": 36.835, "lon": 138.949, "baseLat": 36.817, "baseLon": 138.969},
    {"id": "shiga", "region": "長野", "name": "志賀高原（中央・燒額・奧志賀）", "base": "山之內", "lat": 36.7436, "lon": 138.5105, "baseLat": 36.737, "baseLon": 138.414},
    {"id": "yokoteyama", "region": "長野", "name": "志賀高原（橫手山・渋峠）", "base": "山之內", "lat": 36.6765, "lon": 138.511, "baseLat": 36.737, "baseLon": 138.414},
    {"id": "jigatake", "region": "白馬谷", "name": "爺岳 Jigatake", "base": "大町", "lat": 36.5605, "lon": 137.798, "baseLat": 36.503, "baseLon": 137.857},
    {"id": "kashimayari", "region": "白馬谷", "name": "鹿島槍 Kashimayari", "base": "大町", "lat": 36.5973, "lon": 137.825, "baseLat": 36.503, "baseLon": 137.857},
    {"id": "goryu", "region": "白馬谷", "name": "五龍 Goryu", "base": "白馬村", "lat": 36.6635, "lon": 137.826, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "hakuba47", "region": "白馬谷", "name": "Hakuba47", "base": "白馬村", "lat": 36.675, "lon": 137.8215, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "happo", "region": "白馬谷", "name": "八方尾根 Happo-One", "base": "白馬村", "lat": 36.6975, "lon": 137.8158, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "iwatake", "region": "白馬谷", "name": "岩岳 Iwatake", "base": "白馬村", "lat": 36.726, "lon": 137.844, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "tsugaike", "region": "白馬谷", "name": "栂池高原 Tsugaike", "base": "小谷村", "lat": 36.7575, "lon": 137.8505, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "norikura", "region": "白馬谷", "name": "乗鞍溫泉 Norikura", "base": "小谷村", "lat": 36.7685, "lon": 137.873, "baseLat": 36.698, "baseLon": 137.8615},
    {"id": "cortina", "region": "白馬谷", "name": "白馬 Cortina", "base": "小谷村", "lat": 36.7805, "lon": 137.880, "baseLat": 36.698, "baseLon": 137.8615},
]

OVERPASS_URL = "https://overpass-api.de/api/interpreter"

def haversine_km(lat1, lon1, lat2, lon2):
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon/2)**2
    return R * 2 * math.asin(math.sqrt(a))

def cluster_resorts(resorts, max_dist_km=14):
    clusters = []
    for r in resorts:
        placed = False
        for c in clusters:
            if haversine_km(r["lat"], r["lon"], c["lat"], c["lon"]) <= max_dist_km:
                c["resorts"].append(r)
                placed = True
                break
        if not placed:
            clusters.append({"lat": r["lat"], "lon": r["lon"], "resorts": [r]})
    return clusters

def classify_element(tags):
    amenity = tags.get("amenity", "")
    shop = tags.get("shop", "")
    tourism = tags.get("tourism", "")
    leisure = tags.get("leisure", "")
    natural = tags.get("natural", "")
    bath = tags.get("bath:type", "")

    if amenity in ("public_bath", "onsen") or bath == "hot_spring" or natural == "hot_spring" or (leisure == "spa" and "温泉" in tags.get("name", "")):
        return "onsen"
    if shop in ("supermarket", "department_store", "mall") or (shop == "convenience" and "セイコーマート" in tags.get("name", "")):
        # keep supermarkets & big stores; skip tiny convenience except notable if needed, actually let's stick to supermarket/department_store/mall
        if shop in ("supermarket", "department_store", "mall"):
            return "supermarket"
    if shop in ("sports", "outdoor", "ski", "bicycle"):
        return "sportshop"
    if tourism in ("viewpoint", "attraction", "museum", "gallery") or natural in ("peak", "waterfall"):
        if tourism in ("viewpoint", "attraction", "museum", "gallery"):
            return "viewspot"
    if amenity in ("restaurant", "cafe", "izakaya", "bar", "fast_food"):
        if amenity in ("restaurant", "cafe", "izakaya"):
            return "restaurant"
    return None

def query_overpass(lat, lon, radius_m=24000):
    query = f"""
    [out:json][timeout:45];
    (
      node["amenity"~"^(restaurant|cafe|izakaya|public_bath|onsen)$"](around:{radius_m},{lat},{lon});
      way["amenity"~"^(restaurant|cafe|izakaya|public_bath|onsen)$"](around:{radius_m},{lat},{lon});
      node["bath:type"="hot_spring"](around:{radius_m},{lat},{lon});
      way["bath:type"="hot_spring"](around:{radius_m},{lat},{lon});
      node["natural"="hot_spring"](around:{radius_m},{lat},{lon});
      node["tourism"~"^(viewpoint|attraction|museum|gallery)$"](around:{radius_m},{lat},{lon});
      way["tourism"~"^(viewpoint|attraction|museum|gallery)$"](around:{radius_m},{lat},{lon});
      node["shop"~"^(supermarket|department_store|mall|sports|outdoor|ski)$"](around:{radius_m},{lat},{lon});
      way["shop"~"^(supermarket|department_store|mall|sports|outdoor|ski)$"](around:{radius_m},{lat},{lon});
    );
    out center tags;
    """
    data = urllib.parse.urlencode({"data": query}).encode("utf-8")
    req = urllib.request.Request(OVERPASS_URL, data=data, headers={"User-Agent": "SkiCBO/1.0"})
    with urllib.request.urlopen(req, timeout=60) as resp:
        return json.loads(resp.read().decode("utf-8"))

def main():
    clusters = cluster_resorts(RESORTS, max_dist_km=15)
    print(f"Clustered {len(RESORTS)} resorts into {len(clusters)} Overpass queries.")

    all_pois = {}  # osm_key -> poi dict
    for idx, c in enumerate(clusters):
        names = ", ".join(r["id"] for r in c["resorts"])
        print(f"[{idx+1}/{len(clusters)}] Querying around ({c['lat']:.3f}, {c['lon']:.3f}) for: {names}")
        for attempt in range(3):
            try:
                res = query_overpass(c["lat"], c["lon"], radius_m=24000)
                elems = res.get("elements", [])
                print(f"  -> got {len(elems)} raw elements")
                for el in elems:
                    tags = el.get("tags", {})
                    name = tags.get("name:zh-Hant") or tags.get("name:zh") or tags.get("name:ja") or tags.get("name")
                    if not name:
                        continue
                    cat = classify_element(tags)
                    if not cat:
                        continue
                    lat = el.get("lat") or el.get("center", {}).get("lat")
                    lon = el.get("lon") or el.get("center", {}).get("lon")
                    if lat is None or lon is None:
                        continue
                    osm_key = f"{el['type']}/{el['id']}"
                    if osm_key in all_pois:
                        continue
                    all_pois[osm_key] = {
                        "id": osm_key,
                        "name": name,
                        "nameJa": tags.get("name:ja") or tags.get("name") or "",
                        "nameEn": tags.get("name:en") or "",
                        "category": cat,
                        "lat": round(lat, 6),
                        "lon": round(lon, 6),
                        "cuisine": tags.get("cuisine", ""),
                        "hours": tags.get("opening_hours", ""),
                        "phone": tags.get("phone") or tags.get("contact:phone") or "",
                        "website": tags.get("website") or tags.get("contact:website") or "",
                        "address": tags.get("addr:full") or (tags.get("addr:city", "") + tags.get("addr:suburb", "") + tags.get("addr:housenumber", "")),
                        "source": "osm",
                    }
                break
            except Exception as e:
                print(f"  ! Attempt {attempt+1} failed: {e}")
                time.sleep(5 * (attempt + 1))
        time.sleep(2)

    out_path = os.path.join(OUT_DIR, "osm_pois.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(list(all_pois.values()), f, ensure_ascii=False, indent=2)
    print(f"Saved {len(all_pois)} unique POIs to {out_path}")

if __name__ == "__main__":
    main()
