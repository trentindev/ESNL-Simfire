"""
Extraction des données géographiques RÉELLES de la démo Geloux (Landes, 40090).

Sources ouvertes utilisées :
- Relief : AWS Terrain Tiles (format « terrarium », zoom 13, projet Joerd de Mapzen), construites pour l'Europe
  à partir d'EU-DEM (Copernicus) et de modèles mondiaux dont SRTM (USGS).
- Occupation du sol : ESA WorldCover 10 m, millésime 2021 (v200), Agence spatiale européenne.
- Routes, pistes, cours d'eau, limites communales, villages, lieux : Overture Maps Foundation,
  version 2026-11-18.0 (données dérivées d'OpenStreetMap, licence ODbL).

Emprise (choix validé) : 10 km de large x 14 km de haut, du bourg de Geloux + 5 km au nord
jusqu'à la Midouze au sud. Grille de simulation : 200 x 280 cellules de 50 m (1 cellule = 0,25 ha).
Projection : équirectangulaire locale centrée sur l'emprise (écart inférieur à 0,1 % à cette échelle).

Usage :
  python -m venv venv && venv/bin/pip install numpy pillow rasterio pyarrow shapely
  venv/bin/python scripts/geloux/extraire-donnees.py <dossier_cache> <racine_du_projet>
"""
import io, json, math, os, pickle, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw

CACHE, ROOT = sys.argv[1], sys.argv[2]
os.makedirs(CACHE, exist_ok=True)

# ---------------- Emprise ----------------
FT = 3.28084
MODEL_W_FT, MODEL_H_FT = 32800, 45920          # dimensions du modèle (pieds), voir src/geloux/preset.ts
GW, GH = 200, 280                               # grille de simulation
W_M, H_M = MODEL_W_FT / FT, MODEL_H_FT / FT     # 9 997 m x 13 996 m
LON0, LAT0 = -0.6386, 43.9629                   # centre de l'emprise
M_LON = 111320 * math.cos(math.radians(LAT0))
M_LAT = 110574
BBOX = (LON0 - W_M / 2 / M_LON, LAT0 - H_M / 2 / M_LAT, LON0 + W_M / 2 / M_LON, LAT0 + H_M / 2 / M_LAT)

def to_m(lon, lat):
    """lon/lat -> mètres depuis le coin sud-ouest (x vers l'est, y vers le nord)."""
    return ((lon - LON0) * M_LON + W_M / 2, (lat - LAT0) * M_LAT + H_M / 2)

def to_px(lon, lat, sx, sy):
    x, y = to_m(lon, lat)
    return (x / W_M * sx, (1 - y / H_M) * sy)

def cached(name, fn):
    p = f"{CACHE}/{name}.pkl"
    if os.path.exists(p):
        return pickle.load(open(p, "rb"))
    v = fn(); pickle.dump(v, open(p, "wb")); return v

# ---------------- Relief ----------------
def fetch_dem():
    z = 13
    def tile(lon, lat):
        n = 2 ** z
        return (lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    x0, y0 = tile(BBOX[0], BBOX[3]); x1, y1 = tile(BBOX[2], BBOX[1])
    tx, ty = range(int(x0), int(x1) + 1), range(int(y0), int(y1) + 1)
    M = np.zeros((len(ty) * 256, len(tx) * 256))
    for j, yy in enumerate(ty):
        for i, xx in enumerate(tx):
            d = urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{xx}/{yy}.png").read()
            a = np.asarray(Image.open(io.BytesIO(d)).convert("RGB")).astype(float)
            M[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
    out = np.zeros((GH, GW))
    for r in range(GH):
        lat = BBOX[3] - (r + 0.5) / GH * (BBOX[3] - BBOX[1])
        for c in range(GW):
            lon = BBOX[0] + (c + 0.5) / GW * (BBOX[2] - BBOX[0])
            px, py = tile(lon, lat)
            fx, fy = (px - tx[0]) * 256, (py - ty[0]) * 256
            ix, iy = int(fx), int(fy); ax, ay = fx - ix, fy - iy   # interpolation bilinéaire
            out[r, c] = (M[iy, ix] * (1 - ax) * (1 - ay) + M[iy, ix + 1] * ax * (1 - ay)
                         + M[iy + 1, ix] * (1 - ax) * ay + M[iy + 1, ix + 1] * ax * ay)
    return out

# ---------------- Occupation du sol ----------------
def fetch_worldcover():
    import rasterio
    from rasterio.windows import from_bounds
    u = "/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N42W003_Map.tif"
    with rasterio.open(u) as s:
        return s.read(1, window=from_bounds(*BBOX, s.transform))

# ---------------- Overture Maps ----------------
def overture(theme, typ, cols, extra=None):
    import pyarrow.dataset as ds, pyarrow.fs as pfs, pyarrow.compute as pc
    s3 = pfs.S3FileSystem(anonymous=True, region="us-west-2")
    d = ds.dataset(f"overturemaps-us-west-2/release/2026-11-18.0/theme={theme}/type={typ}/", filesystem=s3, format="parquet")
    f = ((pc.field("bbox", "xmin") < BBOX[2]) & (pc.field("bbox", "xmax") > BBOX[0])
         & (pc.field("bbox", "ymin") < BBOX[3]) & (pc.field("bbox", "ymax") > BBOX[1]))
    if extra is not None:
        f = f & extra
    return d.to_table(columns=cols, filter=f).to_pylist()

def fetch_vectors():
    import pyarrow.compute as pc
    from shapely import wkb
    roads = [(r["class"], (r["names"] or {}).get("primary"), wkb.loads(r["geometry"]))
             for r in overture("transportation", "segment", ["class", "names", "geometry"], pc.field("subtype") == "road")]
    water = [(r["subtype"], r["class"], (r["names"] or {}).get("primary"), wkb.loads(r["geometry"]))
             for r in overture("base", "water", ["subtype", "class", "names", "geometry"])]
    divisions = [(r["subtype"], r["class"], r["names"]["primary"], r["population"], wkb.loads(r["geometry"]))
                 for r in overture("divisions", "division", ["subtype", "class", "names", "population", "geometry"])]
    communes = [(r["names"]["primary"], wkb.loads(r["geometry"]))
                for r in overture("divisions", "division_area", ["names", "subtype", "geometry"], pc.field("subtype") == "locality")]
    places = [(r["names"]["primary"], r["basic_category"], r["confidence"], wkb.loads(r["geometry"]))
              for r in overture("places", "place", ["names", "basic_category", "confidence", "geometry"])]
    return dict(roads=roads, water=water, divisions=divisions, communes=communes, places=places)

dem = cached("relief", fetch_dem)
wc = cached("worldcover", fetch_worldcover)
vec = cached("vecteurs", fetch_vectors)

OUT = f"{ROOT}/src/public/data/geloux"
os.makedirs(OUT, exist_ok=True)

# Relief : niveaux de gris, noir = altitude mini, blanc = altitude maxi
zmin, zmax = float(dem.min()), float(dem.max())
Image.fromarray(np.round((dem - zmin) / (zmax - zmin) * 255).astype(np.uint8)).save(f"{OUT}/relief.png")

# Végétation : part de chaque classe WorldCover dans chaque cellule de 50 m
def frac(classes):
    return np.asarray(Image.fromarray(np.isin(wc, classes).astype(float)).resize((GW, GH), Image.BOX))
# 10 = couvert arboré (pinède) ; 20, 30, 90 = arbustes, herbacées, zones humides (landes, coupes rases, jeunes pins) ;
# 40 = cultures ; 50 = bâti ; 60 = sol nu ; 80 = eau
pinede, lande, culture = frac([10]), frac([20, 30, 90]), frac([40])
bati, nu, eau = frac([50]), frac([60]), frac([80])
zone = np.stack([pinede, lande, culture]).argmax(0)
rgb = np.zeros((GH, GW, 3), np.uint8)
rgb[zone == 0] = (255, 0, 0); rgb[zone == 1] = (0, 255, 0); rgb[zone == 2] = (0, 0, 255)
Image.fromarray(rgb).save(f"{OUT}/vegetation.png")

# Non combustible : bâti, sol nu et eau occupant plus de 35 % de la cellule
incombustible = (bati + nu + eau) > 0.35
isl = np.full((GH, GW), 255, np.uint8); isl[incombustible] = 0
Image.fromarray(isl).save(f"{OUT}/non-combustible.png")

def lines_of(g):
    t = g.geom_type
    if t == "LineString": return [g]
    if t == "MultiLineString": return list(g.geoms)
    if t == "Polygon": return [g.exterior]
    if t == "MultiPolygon": return [p.exterior for p in g.geoms]
    return []

# Rivières (Midouze) et plans d'eau : barrières naturelles au feu
riv = Image.new("RGBA", (GW, GH), (0, 0, 0, 0)); dr = ImageDraw.Draw(riv)
for sub, cls, name, g in vec["water"]:
    if sub == "river" and g.geom_type.endswith("LineString"):
        for l in lines_of(g):
            dr.line([to_px(x, y, GW, GH) for x, y in l.coords], fill=(30, 120, 220, 255), width=2)
    if g.geom_type in ("Polygon", "MultiPolygon") and sub in ("water", "reservoir", "pond", "river", "lake"):
        for p in (g.geoms if g.geom_type == "MultiPolygon" else [g]):
            dr.polygon([to_px(x, y, GW, GH) for x, y in p.exterior.coords], fill=(30, 120, 220, 255))
riv.save(f"{OUT}/rivieres.png")

# ---------------- Données vectorielles pour l'affichage (pieds, origine sud-ouest) ----------------
def to_ft_line(l, tol):
    pts = []
    for x, y in l.simplify(tol).coords:
        mx, my = to_m(x, y)
        pts.append([round(min(max(mx, 0), W_M) * FT), round(min(max(my, 0), H_M) * FT)])
    # on retire les segments entièrement hors emprise
    inside = [0 < p[0] < MODEL_W_FT and 0 < p[1] < MODEL_H_FT for p in pts]
    return pts if len(pts) > 1 and any(inside) else None

def collect(geoms, tol=0.00003):
    out = []
    for g in geoms:
        for l in lines_of(g):
            p = to_ft_line(l, tol)
            if p: out.append(p)
    return out

def point(g):
    mx, my = to_m(g.x, g.y)
    return {"x": round(mx / W_M, 4), "y": round(my / H_M, 4)} if 0 < mx < W_M and 0 < my < H_M else None

villages = []
for s, c, n, pop, g in vec["divisions"]:
    if s == "locality" and c in ("village", "town", "city"):
        p = point(g)
        if p: villages.append({"name": n, **p, "population": pop})
hameaux = []
for s, c, n, pop, g in vec["divisions"]:
    if s == "locality" and c == "hamlet":
        p = point(g)
        if p: hameaux.append({"name": n, **p})

# Lieux connus : sélection de catégories parlantes pour le public
# Seuls les lieux affichés dans l'application sont conservés (source Overture places, licence CDLA Permissive 2.0).
LIEUX_RETENUS = {"Eglise Saint-Medard", "Mairie de Geloux", "Gare de Saint-Martin-d'Oney", "Château de Campet",
                 "Stade André Vives", "Circuit motocross Geloux Plages, mx sand park"}
CATS = {"christian_place_of_worship": "Église", "government_office": "Mairie", "train_station": "Gare",
        "castle": "Château", "stadium_arena": "Stade", "school": "École", "elementary_school": "École",
        "fire_station": "Pompiers", "sport_league": "Circuit"}
lieux, vus = [], set()
for n, cat, conf, g in vec["places"]:
    if cat in CATS and n in LIEUX_RETENUS and n not in vus:
        p = point(g)
        if p: lieux.append({"name": n, "type": CATS[cat], **p}); vus.add(n)

# Noms des cours d'eau : un point d'étiquette par nom, au milieu de son plus long tronçon dans l'emprise
from shapely.geometry import box
from shapely.ops import linemerge
emprise_ll = box(*BBOX)
cours = {}
for s, c, n, g in vec["water"]:
    if n and s in ("stream", "river") and g.geom_type.endswith("LineString"):
        cours.setdefault(n, []).append(g.intersection(emprise_ll))
noms_cours_eau = []
for n, gs in cours.items():
    morceaux = []
    for g in gs:
        if g.is_empty: continue
        merged = linemerge(g) if g.geom_type == "MultiLineString" else g
        morceaux += list(merged.geoms) if hasattr(merged, "geoms") else [merged]
    if not morceaux: continue
    long = max(morceaux, key=lambda l: l.length)
    if long.length * M_LON < 800: continue          # on ignore les tronçons de moins de 800 m
    p = point(long.interpolate(0.5, normalized=True))
    if p: noms_cours_eau.append({"name": n, **p, "longueurM": round(long.length * M_LON)})

data = {
    "source": ("Relief : EU-DEM (Copernicus) et SRTM (USGS) via AWS Terrain Tiles ; occupation du sol : ESA WorldCover 2021 "
               "(CC BY 4.0) ; routes, cours d'eau, limites, localités : © contributeurs OpenStreetMap, Overture Maps "
               "Foundation (ODbL) ; lieux : Overture Maps places (CDLA Permissive 2.0)"),
    "emprise": {"lonCentre": LON0, "latCentre": LAT0, "largeurM": round(W_M), "hauteurM": round(H_M),
                "bbox": [round(v, 5) for v in BBOX], "altitudeMinM": round(zmin, 1), "altitudeMaxM": round(zmax, 1)},
    "villages": villages, "hameaux": hameaux, "lieux": lieux, "nomsCoursDEau": noms_cours_eau,
    "communeGeloux": collect([g for n, g in vec["communes"] if n == "Geloux"], 0.00001),
    "autresCommunes": collect([g for n, g in vec["communes"] if n != "Geloux"], 0.00002),
    "routesPrincipales": collect([g for c, n, g in vec["roads"] if c in ("motorway", "trunk", "primary", "secondary")]),
    "routesLocales": collect([g for c, n, g in vec["roads"] if c in ("tertiary", "residential", "unclassified", "living_street")]),
    "pistes": collect([g for c, n, g in vec["roads"] if c == "track"]),
    "midouze": collect([g for s, c, n, g in vec["water"] if n == "La Midouze" and g.geom_type.endswith("LineString")]),
    "ruisseaux": collect([g for s, c, n, g in vec["water"] if s in ("stream", "river") and n != "La Midouze"
                          and g.geom_type.endswith("LineString")]),
}
os.makedirs(f"{ROOT}/src/geloux", exist_ok=True)
with open(f"{ROOT}/src/geloux/donnees-geo.json", "w") as f:
    json.dump(data, f, separators=(",", ":"), ensure_ascii=False)

print("emprise", data["emprise"])
print("cours d'eau", [(c["name"], c["longueurM"]) for c in noms_cours_eau])
print("villages", [v["name"] for v in villages]); print("lieux", [(l["type"], l["name"]) for l in lieux])
print("occupation : pinède %.1f %%, landes %.1f %%, cultures %.1f %%, non combustible %.1f %%" % (
    (zone == 0).mean() * 100, (zone == 1).mean() * 100, (zone == 2).mean() * 100, incombustible.mean() * 100))
print({k: len(v) for k, v in data.items() if isinstance(v, list)})
