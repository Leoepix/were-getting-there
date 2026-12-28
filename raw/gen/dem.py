"""dem.py: fetch real ground elevation (USGS 3DEP, public domain) on the game's own grid.
Run with Blender's Python:  python dem.py <output folder>
Writes dem.npy: float32 metres, rows = z (north to south), cols = x (west to east), sample spacing P units."""
# note: the server returns square degrees, not the exact box; prep.py puts the rows back where they belong
import sys, os, struct, math, time, urllib.request, urllib.parse
import numpy as np
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
KX = 111320 * math.cos(math.radians(39.9524)) * .3; KZ = 110990 * .3
X0, Z0, SIZE, P, Q = -7168, -6656, 14336, 8 / 3, 1344   # Q px per request side
lon = lambda x: x / KX - 75.1636
lat = lambda z: 39.9524 - z / KZ
URL = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage'

def tiff(b):
    e = '<' if b[:2] == b'II' else '>'
    ifd = struct.unpack(e + 'I', b[4:8])[0]; n = struct.unpack(e + 'H', b[ifd:ifd + 2])[0]; T = {}
    sz = {1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 11: 4, 12: 8, 16: 8}; ch = {1: 'B', 3: 'H', 4: 'I', 11: 'f', 12: 'd', 16: 'Q'}
    for i in range(n):
        t, ty, c, v = struct.unpack(e + 'HHII', b[ifd + 2 + i * 12: ifd + 14 + i * 12])
        if ty not in ch: continue
        L = sz[ty] * c; o = ifd + 10 + i * 12 if L <= 4 else v
        T[t] = struct.unpack(e + str(c) + ch[ty], b[o:o + L])
    w, h = T[256][0], T[257][0]; assert T[259][0] == 1, ('compressed', T[259]); assert T[258][0] == 32
    a = np.zeros((h, w), np.float32)
    if 322 in T:
        tw, th = T[322][0], T[323][0]; k = 0
        for y in range(0, h, th):
            for x in range(0, w, tw):
                d = np.frombuffer(b, e + 'f4', tw * th, T[324][k]).reshape(th, tw); k += 1
                a[y:y + th, x:x + tw] = d[:min(th, h - y), :min(tw, w - x)]
    else:
        rs = T.get(278, (h,))[0]
        for k, o in enumerate(T[273]):
            m = min(rs, h - k * rs); a[k * rs:k * rs + m] = np.frombuffer(b, e + 'f4', m * w, o).reshape(m, w)
    return a

N = round(SIZE / P); A = np.zeros((N, N), np.float32); t0 = time.time()
for j in range(0, N, Q):
    for i in range(0, N, Q):
        f = f'{OUT}/dem_{j}_{i}.tif'
        if not os.path.exists(f):
            x0, x1, z0, z1 = X0 + i * P, X0 + (i + Q) * P, Z0 + j * P, Z0 + (j + Q) * P
            q = dict(bbox=f'{lon(x0)},{lat(z1)},{lon(x1)},{lat(z0)}', bboxSR=4326, imageSR=4326, size=f'{Q},{Q}', format='tiff', pixelType='F32', interpolation='RSP_BilinearInterpolation', compression='None', f='image', noData='-9999')
            for k in range(5):
                try:
                    b = urllib.request.urlopen(urllib.request.Request(URL + '?' + urllib.parse.urlencode(q), headers={'User-Agent': 'python'}), timeout=180).read()
                    if b[:2] not in (b'II', b'MM'): raise RuntimeError(b[:300])
                    break
                except Exception as ex:
                    print('retry', ex); time.sleep(4 * 2 ** k)
            open(f, 'wb').write(b)
        a = tiff(open(f, 'rb').read()); assert a.shape == (Q, Q), a.shape
        A[j:j + Q, i:i + Q] = a; print(j, i, round(float(a.min()), 1), round(float(a.max()), 1), round(time.time() - t0), 's', flush=True)
A[A < -50] = np.nan; print('missing', int(np.isnan(A).sum())); np.save(f'{OUT}/dem.npy', A)
for n, la, lo in (('City Hall', 39.9524, -75.1636), ('Chestnut Hill', 40.0762, -75.2080), ('Art Museum', 39.9656, -75.1810), ('Schuylkill at Walnut', 39.9512, -75.1815), ('Haddonfield', 39.8975, -75.0332), ('Wayne', 40.0440, -75.3870)):
    x = (lo + 75.1636) * KX; z = -(la - 39.9524) * KZ; print(n, round(float(A[int((z - Z0) / P), int((x - X0) / P)]), 1), 'm')
