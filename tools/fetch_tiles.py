import math, os, sys, urllib.request, concurrent.futures as cf

OUT = sys.argv[1]
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"

def tx(lon, z): return (lon + 180) / 360 * 2**z
def ty(lat, z):
    r = math.radians(lat)
    return (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2**z

def tiles(lon0, lon1, lat0, lat1, z):
    x0, x1 = int(tx(lon0, z)), int(tx(lon1, z))
    y0, y1 = int(ty(lat1, z)), int(ty(lat0, z))
    return [(z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]

def get(t):
    z, x, y = t
    p = os.path.join(OUT, f"{z}_{x}_{y}.png")
    if os.path.exists(p) and os.path.getsize(p) > 0: return
    urllib.request.urlretrieve(URL.format(z=z, x=x, y=y), p)

os.makedirs(OUT, exist_ok=True)
HOLY, WORLD = (33.9, 36.9, 29.35, 33.75), (10.4, 50.6, 23.4, 43.6)
# zooms 12 and 9 make the zoomed-in squares (tools/detail.py); 11 and 8 make the map; 10 also gives the sea depths; 10 and 6 alone make the original, coarser map
jobs = tiles(*HOLY, 11) + tiles(*WORLD, 8) + tiles(*HOLY, 10) + tiles(*WORLD, 6) + tiles(*HOLY, 12) + tiles(*WORLD, 9)
with cf.ThreadPoolExecutor(12) as ex:
    list(ex.map(get, jobs))
print(len(jobs), "tiles")
