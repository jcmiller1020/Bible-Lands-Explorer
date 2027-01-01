# Turns elevation tiles into the map's height and color files.
# Usage: python3 tools/terrain.py tiles/ public/data/ [detail] [holy|world]
# detail 1 is the original map; 2 (the default) has twice as many points each way.
import math, os, sys, json, heapq
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ARGS = sys.argv if __name__ == "__main__" else ["", sys.argv[1], "."]   # tools/detail.py borrows the functions below
TILES, OUT = ARGS[1], ARGS[2]
D = int(ARGS[3]) if len(ARGS) > 3 else 2   # detail; blurs and widths in pixels are multiplied by it
ONLY = ARGS[4] if len(ARGS) > 4 else None
os.makedirs(OUT, exist_ok=True)

def tx(lon, z): return (np.asarray(lon) + 180) / 360 * 2**z
def ty(lat, z):
    r = np.radians(np.asarray(lat))
    return (1 - np.log(np.tan(r) + 1 / np.cos(r)) / np.pi) / 2 * 2**z

def mosaic(lon0, lon1, lat0, lat1, z):
    x0, x1 = int(tx(lon0, z)), int(tx(lon1, z))
    y0, y1 = int(ty(lat1, z)), int(ty(lat0, z))
    M = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), np.float32)
    for x in range(x0, x1 + 1):
        for y in range(y0, y1 + 1):
            a = np.asarray(Image.open(os.path.join(TILES, f"{z}_{x}_{y}.png")).convert("RGB")).astype(np.float32)
            h = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
            M[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = h
    return M, x0, y0

def sample(M, x0, y0, z, lons, lats):
    LON, LAT = np.meshgrid(lons, lats)
    px = tx(LON, z) * 256 - x0 * 256 - 0.5
    py = ty(LAT, z) * 256 - y0 * 256 - 0.5
    return ndimage.map_coordinates(M, [py, px], order=1, mode="nearest")

# Flaws in the source data, bridged from the rows above and below: (lat north, lat south, lon west, lon east)
FLAWS = [(29.052, 29.012, 35.98, 37.02)]   # a false trench along 29.03 N, about 400 m deep

def patch(M, x0, y0, z):
    for n, s, w, e in FLAWS:
        r0, r1 = int(ty(n, z) * 256) - y0 * 256, int(math.ceil(ty(s, z) * 256)) - y0 * 256
        c0, c1 = int(tx(w, z) * 256) - x0 * 256, int(tx(e, z) * 256) - x0 * 256
        if r0 < 0 or c0 < 0 or r1 >= M.shape[0] or c1 >= M.shape[1]: continue
        t = np.linspace(0, 1, r1 - r0 + 1)[:, None]
        M[r0:r1 + 1, c0:c1] = M[r0, c0:c1] * (1 - t) + M[r1, c0:c1] * t

def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def hillshade(h, dx, dy, az=315, alt=40, z=1.0):
    gy, gx = np.gradient(h * z, dy, dx)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    shades = []
    for a, w in ((az, 0.6), (az - 45, 0.2), (az + 45, 0.2)):
        azr, altr = math.radians(360 - a + 90), math.radians(alt)
        s = np.sin(altr) * np.cos(slope) + np.cos(altr) * np.sin(slope) * np.cos(azr - aspect)
        shades.append(w * s)
    return np.clip(sum(shades), 0, 1), slope

def sea_mask(h, seed_thr=-3, flood_thr=0.5, extra_block=None):
    cand = h < flood_thr
    if extra_block is not None: cand &= ~extra_block
    lab, n = ndimage.label(cand)
    border = np.zeros_like(cand)
    border[0, :] = border[-1, :] = border[:, 0] = border[:, -1] = True
    seeds = border & (h < seed_thr)
    keep = np.unique(lab[seeds]); keep = keep[keep > 0]
    return np.isin(lab, keep)

def lake_mask(LON, LAT, h, lakes):
    m = np.zeros(h.shape, bool)
    for L in lakes:
        if L.get("ellipse"):
            la, lo, ra, ro = L["ellipse"]
            m |= ((LAT - la) / ra) ** 2 + ((LON - lo) / ro) ** 2 < 1
        else:
            a, b, c, d = L["bbox"]
            box = (LAT >= a) & (LAT <= b) & (LON >= c) & (LON <= d)
            lm = box & (h <= L["level"])
            # keep the biggest connected body
            lab, n = ndimage.label(lm)
            if n:
                sizes = ndimage.sum(lm, lab, range(1, n + 1))
                m |= lab == (1 + int(np.argmax(sizes)))
    return m

def lerpc(c1, c2, t):
    t = t[..., None]
    return np.asarray(c1, np.float32) * (1 - t) + np.asarray(c2, np.float32) * t

def noise(shape, seed, scales=(8, 32, 96)):
    rng = np.random.default_rng(seed)
    out = np.zeros(shape, np.float32)
    for i, s in enumerate(scales):
        s *= D
        small = rng.random((max(2, shape[0] // s), max(2, shape[1] // s))).astype(np.float32)
        img = Image.fromarray((small * 255).astype(np.uint8)).resize((shape[1], shape[0]), Image.BICUBIC)
        out += (np.asarray(img, np.float32) / 255 - 0.5) / (i + 1)
    return out

def distance_to_polylines(LON, LAT, lines, kmx, kmy):
    """distance (km) from each cell to any polyline, via raster + EDT"""
    H, W = LON.shape
    img = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(img)
    lon0, lat1 = LON[0, 0], LAT[0, 0]
    sx = (LON[0, -1] - LON[0, 0]) / (W - 1); sy = (LAT[0, 0] - LAT[-1, 0]) / (H - 1)
    for pts in lines:
        d.line([((lo - lon0) / sx, (lat1 - la) / sy) for la, lo in pts], fill=255, width=1)
    m = np.asarray(img) > 0
    return ndimage.distance_transform_edt(~m, sampling=(sy * kmy, sx * kmx)), m

def priority_flood_acc(h, sea, sinks=None):
    """D8 flow accumulation after priority-flood depression filling."""
    H, W = h.shape
    filled = h.astype(np.float64).copy()
    done = np.zeros((H, W), bool)
    pq = []
    flat = h.ravel()
    for i in range(H):
        for j in (0, W - 1):
            heapq.heappush(pq, (filled[i, j], i, j)); done[i, j] = True
    for j in range(W):
        for i in (0, H - 1):
            if not done[i, j]:
                heapq.heappush(pq, (filled[i, j], i, j)); done[i, j] = True
    si, sj = np.nonzero(sea if sinks is None else (sea | sinks))
    for i, j in zip(si, sj):
        if not done[i, j]:
            heapq.heappush(pq, (filled[i, j], i, j)); done[i, j] = True
    order = []
    nb = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    rec = np.full((H, W), -1, np.int64)
    while pq:
        e, i, j = heapq.heappop(pq)
        order.append(i * W + j)
        for di, dj in nb:
            a, b = i + di, j + dj
            if 0 <= a < H and 0 <= b < W and not done[a, b]:
                done[a, b] = True
                if filled[a, b] <= e: filled[a, b] = e + 1e-3
                rec[a, b] = i * W + j
                heapq.heappush(pq, (filled[a, b], a, b))
    acc = np.ones(H * W, np.float64)
    recf = rec.ravel()
    for k in reversed(order):
        r = recf[k]
        if r >= 0: acc[r] += acc[k]
    return acc.reshape(H, W)

HILL_SKY = np.array([1, 1, 1], np.float32)

def build(name, lon0, lon1, lat0, lat1, z, tex_step, grid_step, lakes, rivers, model):
    M, x0, y0 = mosaic(lon0, lon1, lat0, lat1, z)
    if D > 1: patch(M, x0, y0, z)
    tl = np.arange(lon0, lon1 + 1e-9, tex_step); tb = np.arange(lat1, lat0 - 1e-9, -tex_step)
    h = sample(M, x0, y0, z, tl, tb)
    LON, LAT = np.meshgrid(tl, tb)
    sea_z = model.get("sea_z", z)
    if sea_z != z:  # the finest tiles say 0 for open sea, so take depths from coarser ones
        C, cx, cy = mosaic(lon0, lon1, lat0, lat1, sea_z)
        hc = sample(C, cx, cy, sea_z, tl, tb)
        h = np.where((h <= 0.5) & (hc < 0), hc, h)
    latm = (lat0 + lat1) / 2
    kmx = 111.32 * math.cos(math.radians(latm)); kmy = 110.57
    dx, dy = tex_step * kmx * 1000, tex_step * kmy * 1000
    sea = sea_mask(h, **model.get("sea", {}))
    lake = lake_mask(LON, LAT, h, lakes)
    water = sea | lake
    shade, slope = hillshade(np.where(sea, 0, h), dx, dy, z=model.get("hz", 1.0))
    if D > 1:  # judge rockiness on the broad slope, or every small bump would be painted as bare rock
        slope = hillshade(ndimage.gaussian_filter(np.where(sea, 0, h), D / 2), dx, dy, z=model.get("hz", 1.0))[1]
    col, extra = model["color"](LON, LAT, h, slope, sea, dx, dy, kmx, kmy)
    if os.environ.get("KEEP"):  # tools/detail.py builds the zoomed-in squares from these
        none = np.zeros(sea.shape, bool); rv = extra.get("rivers"); rv = none if rv is None else rv
        np.savez(os.path.join(os.environ["KEEP"], name + ".npz"), col=np.clip(col, 0, 255).astype(np.uint8), sea=sea, lake=lake, rivers=rv, depth=np.clip(-ndimage.gaussian_filter(np.where(water, h, 0), 4 * D) / 900, 0, 1).astype(np.float32))
    shade_f = 0.30 + 0.95 * shade
    rgb = col * shade_f[..., None]
    # water
    depth = np.clip(-ndimage.gaussian_filter(np.where(water, h, 0), 4 * D) / 900, 0, 1)
    wcol = lerpc((104, 162, 176), (38, 84, 118), depth)
    shallow = ndimage.distance_transform_edt(~water & True) if False else None
    rgb[water] = wcol[water]
    lakecol = np.array((70, 128, 150), np.float32)
    rgb[lake] = lakecol
    # coastline
    edge = water & ~ndimage.binary_erosion(water, iterations=1)
    rgb[edge] = rgb[edge] * 0.75 + np.array((230, 222, 196)) * 0.25
    # rivers
    if extra.get("rivers") is not None:
        rm = extra["rivers"] & ~water
        rgb[rm] = rgb[rm] * 0.15 + np.array((60, 118, 150)) * 0.85
    if extra.get("wadis") is not None:
        wm = extra["wadis"] & ~water
        rgb[wm] = rgb[wm] * 0.9
    img = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8))
    img.save(os.path.join(OUT, f"{name}_tex.jpg"), quality=86, optimize=True)
    # height grid (meters), water flattened to its level
    gl = np.arange(lon0, lon1 + 1e-9, grid_step); gb = np.arange(lat1, lat0 - 1e-9, -grid_step)
    gh = sample(M, x0, y0, z, gl, gb)
    GLON, GLAT = np.meshgrid(gl, gb)
    # resample water masks to grid
    fy = (np.arange(len(gb)) * grid_step / tex_step).round().astype(int).clip(0, h.shape[0] - 1)
    fx = (np.arange(len(gl)) * grid_step / tex_step).round().astype(int).clip(0, h.shape[1] - 1)
    gsea = sea[np.ix_(fy, fx)]; glake = lake[np.ix_(fy, fx)]
    gh = np.where(gsea, -20, gh)
    for L in lakes:
        lvl = L.get("surface", L.get("level"))
        if lvl is None: continue
        if L.get("ellipse"):
            la, lo, ra, ro = L["ellipse"]; box = ((GLAT - la) / ra) ** 2 + ((GLON - lo) / ro) ** 2 < 1.2
        else:
            a, b, c, d = L["bbox"]; box = (GLAT >= a) & (GLAT <= b) & (GLON >= c) & (GLON <= d)
        gh = np.where(glake & box, lvl, gh)
    # heights go in a PNG: meters + 32768, high byte in red, low byte in green (see loadTerrain in src/app.js)
    u = (gh.astype("<i2").astype(np.int32) + 32768).astype(np.uint16)
    Image.fromarray(np.dstack([u >> 8, u & 255, np.zeros_like(u)]).astype(np.uint8)).save(os.path.join(OUT, f"{name}_h.png"), optimize=True)
    meta = dict(lon0=float(lon0), lon1=float(gl[-1]), lat0=float(gb[-1]), lat1=float(lat1),
                w=len(gl), h=len(gb), texW=img.width, texH=img.height, kmx=kmx, kmy=kmy)
    print(name, json.dumps(meta), "tex", img.size, "min/max", float(gh.min()), float(gh.max()))
    return meta

# ---------------- Holy Land model ----------------
def holy_color(LON, LAT, h, slope, sea, dx, dy, kmx, kmy):
    H, W = h.shape
    hl = np.where(sea, 0, h)
    # rain-shadow: max elevation to the west within ~35 km
    win = max(3, int(35 / (dx / 1000)))
    maxw = ndimage.maximum_filter1d(hl, size=win, axis=1, origin=(win // 2) - 0 if False else 0)
    # shift so window looks west only
    shift = win // 2
    maxw = np.concatenate([np.repeat(maxw[:, :1], shift, axis=1), maxw[:, :-shift]], axis=1)
    drop = ndimage.gaussian_filter(np.maximum(0, maxw - hl), 6 * D)
    shadow = 0.25 + 0.75 * np.exp(-np.maximum(0, drop - 150) / 400)
    base = np.interp(LAT, [29.5, 30.5, 31.0, 31.3, 31.6, 32.0, 32.5, 33.0, 33.4],
                          [15, 40, 90, 220, 420, 540, 640, 760, 880])
    oro = 1 + 0.5 * np.clip((hl - 300) / 700, 0, 1.4)
    east = np.clip(1 - (LON - 35.75) / 0.5, 0.12, 1) ** 1.5
    # north-east (Bashan/Hermon) gets more rain than pure longitude decay implies
    east = np.maximum(east, smoothstep(32.6, 33.4, LAT) * 0.45)
    rain = ndimage.gaussian_filter(base * oro * shadow * east, 2 * D)
    seadist = ndimage.distance_transform_edt(~sea, sampling=(dy / 1000, dx / 1000))
    n = noise(h.shape, 7)
    veg = smoothstep(90, 620, rain * (1 + 0.18 * n))
    # palette
    sand = np.array((222, 203, 160)); rock = np.array((190, 160, 122)); steppe = np.array((196, 184, 128))
    maquis = np.array((132, 142, 88)); wood = np.array((92, 116, 66))
    rocky = smoothstep(0.08, 0.35, slope)
    desert = lerpc(sand, rock, np.clip(rocky * 0.8 + n * 0.5 + 0.2, 0, 1))
    c = np.where((veg < 0.35)[..., None], lerpc(desert, steppe, smoothstep(0.0, 0.35, veg)),
                 np.where((veg < 0.7)[..., None], lerpc(steppe, maquis, smoothstep(0.35, 0.7, veg)),
                          lerpc(maquis, wood, smoothstep(0.7, 1.0, veg))))
    # coastal sand strip in the south
    dunes = (seadist < 5) & (LAT < 32.2) & ~sea
    c[dunes] = c[dunes] * 0.35 + sand * 0.65
    # salt flats near the Dead Sea south basin and Arabah sabkha
    # snow on Hermon
    snow = smoothstep(2250, 2650, h)
    c = c * (1 - snow[..., None]) + np.array((244, 244, 240)) * snow[..., None]
    # drainage
    deadsea = (LAT > 30.9) & (LAT < 31.78) & (LON > 35.3) & (LON < 35.65) & (h < -392)
    acc = priority_flood_acc(np.where(sea, -50, h), sea, deadsea)
    cell_km2 = (dx / 1000) * (dy / 1000)
    area = acc * cell_km2
    jordan_box = (LON > 35.45) & (LON < 35.72) & (LAT > 31.74) & (LAT < 33.12)
    yarmuk_box = (LON > 35.55) & (LON < 36.1) & (LAT > 32.6) & (LAT < 32.82)
    jabbok_box = (LON > 35.53) & (LON < 35.95) & (LAT > 32.0) & (LAT < 32.35)
    rivers = ((area > np.where(LAT > 32.88, 700, 2500)) & jordan_box) | ((area > 1500) & yarmuk_box) | ((area > 900) & jabbok_box)
    rivers = ndimage.binary_dilation(rivers, iterations=D)
    # green ribbon along the Jordan ("the thicket of the Jordan", Jer 12:5)
    rd = ndimage.distance_transform_edt(~rivers, sampling=(dy / 1000, dx / 1000))
    ribbon = np.exp(-rd / 1.2) * 0.75
    c = c * (1 - ribbon[..., None]) + np.array((86, 118, 60)) * ribbon[..., None]
    wadis = (area > 60) & ~rivers
    return c.astype(np.float32), dict(rivers=rivers, wadis=wadis)

# ---------------- Bible world model ----------------
WORLD_RIVERS = {
 "Nile": [(23.6, 32.9), (24.1, 32.9), (25.0, 32.6), (25.7, 32.65), (26.2, 32.3), (26.6, 31.9), (27.2, 31.2), (27.7, 30.85), (28.5, 30.75), (29.3, 31.2), (29.9, 31.25), (30.15, 31.2)],
 "Rosetta": [(30.15, 31.2), (30.6, 30.9), (31.0, 30.6), (31.45, 30.37)],
 "Damietta": [(30.15, 31.2), (30.6, 31.2), (31.0, 31.55), (31.45, 31.85)],
 "Pelusiac": [(30.15, 31.2), (30.57, 31.51), (30.8, 31.82), (31.04, 32.55)],
 "Euphrates": [(38.9, 39.9), (38.7, 39.2), (38.2, 38.6), (37.6, 38.2), (36.83, 38.01), (36.2, 38.1), (35.95, 38.9), (35.6, 39.6), (35.3, 40.2), (34.9, 40.6), (34.45, 40.95), (34.1, 41.9), (33.6, 42.6), (33.3, 43.6), (32.9, 44.1), (32.54, 44.42), (32.0, 44.9), (31.3, 45.8), (30.96, 46.1), (30.9, 47.0), (30.5, 47.8), (30.0, 48.5)],
 "Tigris": [(38.3, 40.2), (37.9, 40.2), (37.4, 42.2), (36.9, 42.8), (36.36, 43.15), (35.46, 43.26), (34.6, 43.7), (33.8, 44.2), (33.3, 44.4), (32.5, 45.6), (31.9, 46.5), (31.0, 47.4), (30.5, 47.8)],
 "Orontes": [(34.25, 36.4), (34.7, 36.6), (35.13, 36.75), (35.6, 36.4), (36.2, 36.16), (36.05, 35.97)],
 "Jordan": [(33.2, 35.62), (32.9, 35.62), (32.7, 35.57), (32.3, 35.56), (31.9, 35.54), (31.78, 35.56)],
 "Halys": [(39.8, 37.5), (39.2, 35.6), (39.4, 34.4), (40.4, 34.2), (41.0, 34.8), (41.7, 35.9)],
 "Tiber": [(43.4, 12.2), (42.6, 12.5), (42.0, 12.45), (41.74, 12.25)],
}

def world_color(LON, LAT, h, slope, sea, dx, dy, kmx, kmy):
    hl = np.where(sea, 0, h)
    seadist = ndimage.distance_transform_edt(~sea, sampling=(dy / 1000, dx / 1000))
    latf = smoothstep(29.5, 38.5, LAT)
    # Mediterranean moisture belt (exclude the Red Sea / Gulf from counting as moisture source)
    med = sea & (LAT > 30.4) & ~((LON > 32.2) & (LAT < 30.5))
    medd = ndimage.distance_transform_edt(~med, sampling=(dy / 1000, dx / 1000))
    moist = np.exp(-medd / 220) * (0.25 + 0.75 * latf)
    mtn = smoothstep(700, 2200, hl) * smoothstep(32.5, 37.5, LAT) * 0.55
    n = noise(h.shape, 3, (6, 24, 80))
    rain = np.clip(moist * 1.1 + mtn + 0.12 * n, 0, 1.3)
    # arid interior: Sahara, Arabia, Syrian desert
    arid = smoothstep(33.0, 28.5, LAT) * 0.6
    rain = np.clip(rain - arid * (medd > 60), 0, 1.3)
    rdist, rm = distance_to_polylines(LON, LAT, WORLD_RIVERS.values(), kmx, kmy)
    delta = (LAT > 30.05) & (LAT < 31.55) & (LON > 29.9) & (LON < 32.25) & (hl < 25)
    irrig = np.maximum(np.exp(-rdist / 13) * smoothstep(38.5, 36, LAT), delta * 0.95)
    veg = smoothstep(0.18, 0.85, rain)
    sand = np.array((226, 205, 158)); rock = np.array((186, 156, 118)); steppe = np.array((190, 180, 126))
    maquis = np.array((128, 140, 86)); wood = np.array((86, 112, 64))
    rocky = smoothstep(0.02, 0.12, slope)
    desert = lerpc(sand, rock, np.clip(rocky + n * 0.4 + 0.15, 0, 1))
    c = np.where((veg < 0.35)[..., None], lerpc(desert, steppe, smoothstep(0, 0.35, veg)),
                 np.where((veg < 0.7)[..., None], lerpc(steppe, maquis, smoothstep(0.35, 0.7, veg)),
                          lerpc(maquis, wood, smoothstep(0.7, 1, veg))))
    c = c * (1 - irrig[..., None]) + np.array((96, 124, 58)) * irrig[..., None]
    snow = smoothstep(2900, 3800, hl)
    c = c * (1 - snow[..., None]) + np.array((240, 240, 236)) * snow[..., None]
    rivers = ndimage.binary_dilation(rm, iterations=D)
    return c.astype(np.float32), dict(rivers=rivers)

HOLY_LAKES = [
    dict(bbox=(30.95, 31.8, 35.33, 35.62), level=-390, surface=-395),           # Dead Sea (ancient level ~ -390/-400)
    dict(bbox=(32.68, 32.93, 35.49, 35.67), level=-206, surface=-210),          # Sea of Galilee
    dict(ellipse=(33.08, 35.612, 0.022, 0.02), surface=70),                    # Lake Huleh (drained 1950s)
]
WORLD_LAKES = HOLY_LAKES[:2] + [
    dict(bbox=(38.2, 39.1, 42.2, 43.8), level=1650, surface=1640),   # Van
    dict(bbox=(36.9, 38.4, 44.9, 46.1), level=1278, surface=1275),   # Urmia
    dict(bbox=(40.0, 40.7, 44.9, 45.7), level=1905, surface=1900),   # Sevan
    dict(bbox=(38.4, 39.2, 33.0, 33.7), level=907, surface=905),     # Tuz
]

Z = 0 if D == 1 else 1   # finer tiles for the finer maps
MAPS = dict(
    holy=lambda: build("holy", 34.0, 36.8, 29.45, 33.65, 10 + Z, 0.0025 / D, 0.01 / D, HOLY_LAKES, None,
                       dict(color=holy_color, hz=2.2, sea_z=10, sea=dict(seed_thr=-3, flood_thr=0.5))),
    world=lambda: build("world", 10.5, 50.5, 23.5, 43.5, 6 + 2 * Z, 0.02 / D, 0.1 / D, WORLD_LAKES, None,
                        dict(color=world_color, hz=4.0, sea=dict(seed_thr=-30, flood_thr=-1.0))))
if __name__ == "__main__":
    mp = os.path.join(OUT, "meta.json")
    meta = json.load(open(mp)) if ONLY and os.path.exists(mp) else {}
    for name in ([ONLY] if ONLY else MAPS): meta[name] = MAPS[name]()
    json.dump(meta, open(mp, "w"), indent=1)
