"""Aerial photo of the whole map for the ground colours: writes img/aerial.jpg
Source: USGS The National Map, Imagery Only tiles (public domain). Run: python3 raw/air/fetch.py   (needs Pillow and numpy)"""
import io, math, os, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
X0, Z0, SIZE, OUT, Z = -7000, -6400, 14000, 2048, 13      # same square as MK in js/world.js
mx = 111320 * math.cos(39.9524 * math.pi / 180) * .3; mz = 110990 * .3; W = 256 * 2 ** Z
px = lambda x: (x / mx - 75.1636 + 180) / 360 * W
def py(z): f = np.radians(39.9524 - z / mz); return (1 - np.log(np.tan(f) + 1 / np.cos(f)) / math.pi) / 2 * W
a = np.arange(OUT); X, Y = px(X0 + (a + .5) * SIZE / OUT), py(Z0 + (a + .5) * SIZE / OUT)
i0, i1, j0, j1 = int(X[0] // 256), int(X[-1] // 256), int(Y[0] // 256), int(Y[-1] // 256)
def get(t):
    for n in range(3):
        try: return t, Image.open(io.BytesIO(urllib.request.urlopen(f'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{Z}/{t[1]}/{t[0]}', timeout=15).read())).convert('RGB')
        except Exception as e: err = e; time.sleep(1)
    raise SystemExit(f'{t}: {err}')
big = Image.new('RGB', ((i1 - i0 + 1) * 256, (j1 - j0 + 1) * 256))
with ThreadPoolExecutor(6) as p:
    for (i, j), im in p.map(get, [(i, j) for i in range(i0, i1 + 1) for j in range(j0, j1 + 1)]): big.paste(im, ((i - i0) * 256, (j - j0) * 256))
b = np.asarray(big, float); x, y = X - i0 * 256, Y - j0 * 256; r = 0
for dx in (-.4, .4):
    for dy in (-.4, .4): r = r + b[np.clip(y + dy, 0, b.shape[0] - 1).astype(int)][:, np.clip(x + dx, 0, b.shape[1] - 1).astype(int)]
o = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../img'); os.makedirs(o, exist_ok=True)
Image.fromarray((r / 4).astype('uint8')).save(os.path.join(o, 'aerial.jpg'), quality=82, optimize=True)
