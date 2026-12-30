#!/usr/bin/env python3
"""Makes img/grass-a.jpg, grass-b.jpg and grass-n.jpg, the lawns that js/lawns.js lays on the land.

Source: ambientCG (https://ambientcg.com), materials Grass 004 and Grass 001, released under CC0 1.0.
Taken from a mirror, https://github.com/zuujis-cc0/ambientcg-materials-grass (commit 17bf05d5).

    pip install numpy pillow
    python3 raw/grass/build.py <folder that holds Grass001 and Grass004> img

grass-a and grass-b are the two colors. grass-n holds the relief of Grass 004: red and green are the
slope (OpenGL, +Y up), blue is the height stretched to the full range. lawns.js mixes a and b so that
the picture doesn't repeat, and tints both to the colors the game already had.
"""
import os
import sys

import numpy as np
from PIL import Image

SIZE = 1024
SRC, OUT = sys.argv[1], sys.argv[2]


def load(name, kind):
    im = Image.open(os.path.join(SRC, name, '1K-JPG', f'{name}_1K-JPG_{kind}.jpg'))
    im = im.convert('RGB' if kind in ('Color', 'NormalGL') else 'L')
    return im if im.size[0] == SIZE else im.resize((SIZE, SIZE), Image.LANCZOS)


def save(im, name, **how):
    path = os.path.join(OUT, name)
    im.save(path, optimize=True, progressive=True, **how)
    print(name, os.path.getsize(path), 'bytes')


def linear(a):
    a = a / 255.0
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


for name, material, quality in (('grass-a.jpg', 'Grass004', 74), ('grass-b.jpg', 'Grass001', 72)):
    im = load(material, 'Color')
    save(im, name, quality=quality, subsampling=1)
    # lawns.js divides by this mean, so that only the texture's variation reaches the ground
    print('   linear mean', linear(np.asarray(im).astype(float)).reshape(-1, 3).mean(0).round(4))

normal = np.asarray(load('Grass004', 'NormalGL')).astype(float)
height = np.asarray(load('Grass004', 'Displacement')).astype(float)
low, high = np.percentile(height, [0.5, 99.5])
height = np.clip((height - low) / (high - low), 0, 1) * 255
save(Image.fromarray(np.dstack([normal[..., 0], normal[..., 1], height]).round().astype(np.uint8)), 'grass-n.jpg', quality=72, subsampling=0)
