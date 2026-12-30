import json, sys
from shapely.geometry import shape, box, mapping
from shapely.ops import unary_union

src, out = sys.argv[1], sys.argv[2]
B = box(3, 42.5, 18, 49.4)

def load(name, tol, minarea=0, filt=None):
    fc = json.load(open(f"{src}/{name}.geojson"))
    res = []
    for f in fc["features"]:
        if filt and not filt(f["properties"]):
            continue
        g = shape(f["geometry"])
        if not g.intersects(B):
            continue
        g = g.intersection(B).simplify(tol, preserve_topology=True)
        if g.is_empty:
            continue
        geoms = getattr(g, "geoms", [g])
        for p in geoms:
            if p.geom_type == "Polygon":
                if p.area < minarea:
                    continue
                res.append({"t": "Polygon", "c": [[[round(x, 3), round(y, 3)] for x, y in r.coords] for r in [p.exterior]]})
            elif p.geom_type == "LineString":
                res.append({"t": "LineString", "c": [[round(x, 3), round(y, 3)] for x, y in p.coords]})
    return res

data = {
    "s": load("ne_10m_land", 0.01),
    "g": load("ne_10m_glaciated_areas", 0.004, 0.0004),
    "l": load("ne_10m_lakes", 0.004, 0.0005),
    "r": load("ne_10m_rivers_lake_centerlines", 0.006, filt=lambda p: (p.get("scalerank") or 10) <= 8),
    "b": load("ne_10m_admin_0_boundary_lines_land", 0.004),
}
pp = json.load(open(f"{src}/ne_10m_populated_places_simple.geojson"))
names = set("Milan Turin Geneva Venice Munich Zürich Innsbruck Salzburg Lyon Ljubljana Nice Graz Grenoble Annecy Aosta Sion Bern Luzern Chur Bolzano Trento Verona Udine Klagenfurt Lugano Bergamo Bregenz".split())
data["p"] = []
for f in pp["features"]:
    n = f["properties"]["name"]
    if n in names:
        x, y = f["geometry"]["coordinates"]
        if 3 < x < 18 and 42.5 < y < 49.4:
            data["p"].append([n, round(y, 3), round(x, 3)])
            names.discard(n)
json.dump(data, open(out, "w"), separators=(",", ":"))
print({k: len(v) for k, v in data.items()})
