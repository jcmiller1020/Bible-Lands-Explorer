# Cuts the sharp squares the map loads when you zoom in, 4 times finer than the main map.
# Usage: KEEP=keep/ python3 tools/terrain.py tiles/ public/data/     (once, to save the colors before shading)
#        python3 tools/detail.py tiles/ keep/ public/data/detail/
import json, math, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage
import terrain as T

KEEP, OUT = sys.argv[2], sys.argv[3]
N, G, PAD = 1120, 201, 16        # picture size, height points and working margin of one square
# deg: size of a square. step: size of a dot in the saved colors. z: which elevation tiles to use. hz: how strong the shading is.
MAPS = dict(
    holy=dict(lon0=34.0, lat1=33.65, lat0=29.45, lon1=36.8, deg=0.35, step=0.00125, z=12, hz=2.0, lakes=T.HOLY_LAKES, sea=0.5),
    world=dict(lon0=10.5, lat1=43.5, lat0=23.5, lon1=50.5, deg=2.5, step=0.01, z=9, hz=3.4, lakes=T.WORLD_LAKES, sea=-1.0))
rng = np.random.default_rng(11)
GRAIN = sum(ndimage.zoom(rng.random((1024 // s, 1024 // s)), s, order=1, mode="grid-wrap", grid_mode=True) * w for s, w in ((1, .35), (2, .35), (8, .3))) - 0.5
saved = {}

def square(job):
    name, i, j = job; m = MAPS[name]
    if name not in saved:
        f = np.load(os.path.join(KEEP, name + ".npz")); saved[name] = {k: f[k] for k in f.files}
    k = saved[name]; deg, px = m["deg"], m["deg"] / N
    west, north = m["lon0"] + i * deg, m["lat1"] - j * deg
    lon = west + (np.arange(-PAD, N + PAD) + 0.5) * px; lat = north - (np.arange(-PAD, N + PAD) + 0.5) * px
    row, col = (m["lat1"] - lat) / m["step"], (lon - m["lon0"]) / m["step"]
    at = np.meshgrid(row, col, indexing="ij")
    def old(a, order=1): return ndimage.map_coordinates(a.astype(np.float32), at, order=order, mode="nearest")
    near = [slice(max(0, int(v.min()) - 2), int(v.max()) + 3) for v in (row, col)]
    if (k["sea"][near[0], near[1]]).all(): return None          # open sea: the main map is enough
    lo, la = lon[0] - 0.02, lat[-1] - 0.02
    M, x0, y0 = T.mosaic(lo, lon[-1] + 0.02, la, lat[0] + 0.02, m["z"]); T.patch(M, x0, y0, m["z"])
    h = T.sample(M, x0, y0, m["z"], lon, lat)
    LON, LAT = np.meshgrid(lon, lat)
    # water: near the main map's water and low enough in the finer heights
    sea = (old(ndimage.binary_dilation(k["sea"], iterations=3)) > 0.5) & (h <= m["sea"]) | (old(ndimage.binary_erosion(k["sea"], iterations=3)) > 0.5)
    lake = old(k["lake"]) > 0.5
    water = sea | lake
    dx, dy = px * T_KMX[name] * 1000, px * 110.57 * 1000
    flat = np.where(water, 0 if not lake.any() else h, h)
    flat = np.where(sea, 0, flat)
    fine, _ = T.hillshade(flat, dx, dy, z=m["hz"])
    broad, slope = T.hillshade(ndimage.gaussian_filter(flat, 3), dx, dy, z=m["hz"])
    shade = 0.6 * fine + 0.4 * broad
    rgb = np.dstack([old(k["col"][..., c]) for c in range(3)])
    # steep faces show bare rock
    bare = T.smoothstep(0.25, 0.75, slope)[..., None] * 0.35
    rgb = rgb * (1 - bare) + np.array((176, 150, 116)) * bare
    gi = ((np.arange(-PAD, N + PAD) + j * N) % 1024)[:, None]; gj = ((np.arange(-PAD, N + PAD) + i * N) % 1024)[None]
    green = np.clip((rgb[..., 1] - rgb[..., 0]) / 30, 0, 1)
    rgb = rgb * (0.30 + 0.95 * shade)[..., None] * (1 + GRAIN[gi, gj] * (0.10 + 0.16 * green))[..., None]
    wcol = T.lerpc((104, 162, 176), (38, 84, 118), old(k["depth"]))
    rgb[sea] = wcol[sea]; rgb[lake] = (70, 128, 150)
    edge = ndimage.gaussian_filter(water.astype(np.float32), 1.2)[..., None]
    rim = (4 * edge * (1 - edge)) * 0.3
    rgb = rgb * (1 - rim) + np.array((230, 222, 196)) * rim
    river = T.smoothstep(0.35, 0.65, ndimage.gaussian_filter(old(k["rivers"]), 2)) * ~water * 0.85
    rgb = rgb * (1 - river[..., None]) + np.array((60, 118, 150)) * river[..., None]
    c = slice(PAD, PAD + N)
    Image.fromarray(np.clip(rgb[c, c], 0, 255).astype(np.uint8)).save(f"{OUT}/{name}_{i}_{j}.webp", quality=80, method=6)
    # heights, on points shared with the neighbouring squares
    gl, gb = west + np.linspace(0, deg, G), north - np.linspace(0, deg, G)
    gh = T.sample(M, x0, y0, m["z"], gl, gb)
    gat = np.meshgrid((m["lat1"] - gb) / m["step"], (gl - m["lon0"]) / m["step"], indexing="ij")
    def g(a): return ndimage.map_coordinates(a.astype(np.float32), gat, order=1, mode="nearest") > 0.5
    gsea = g(k["sea"]) & (gh <= 2); glake = g(k["lake"]); GL, GB = np.meshgrid(gl, gb)
    gh = np.where(gsea, -20, gh)
    for L in m["lakes"]:
        if L.get("ellipse"): a, o, ra, ro = L["ellipse"]; box = ((GB - a) / ra) ** 2 + ((GL - o) / ro) ** 2 < 1.2
        else: a, b, c0, d = L["bbox"]; box = (GB >= a) & (GB <= b) & (GL >= c0) & (GL <= d)
        gh = np.where(glake & box, L.get("surface", L.get("level")), gh)
    u = (np.round(gh).astype(np.int32) + 32768).astype(np.uint16)
    Image.fromarray(np.dstack([u >> 8, u & 255, np.zeros_like(u)]).astype(np.uint8)).save(f"{OUT}/{name}_{i}_{j}.png", optimize=True)
    return f"{i}_{j}"

T_KMX = {n: 111.32 * math.cos(math.radians((m["lat0"] + m["lat1"]) / 2)) for n, m in MAPS.items()}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); index = {}
    only = sys.argv[4:]   # e.g. holy_4_5, to try a few squares
    for name, m in MAPS.items():
        nx, ny = round((m["lon1"] - m["lon0"]) / m["deg"]), round((m["lat1"] - m["lat0"]) / m["deg"])
        jobs = [(name, i, j) for j in range(ny) for i in range(nx) if not only or f"{name}_{i}_{j}" in only]
        with ProcessPoolExecutor(3) as ex: done = [d for d in ex.map(square, jobs) if d]
        index[name] = dict(deg=m["deg"], nx=nx, ny=ny, lon0=m["lon0"], lat1=m["lat1"], n=G, have=done)
        print(name, len(done), "of", len(jobs), flush=True)
    if not only: json.dump(index, open(f"{OUT}/index.json", "w"), separators=(",", ":"))
