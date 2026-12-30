"""fetch.py: downloads mapped park detail for Philadelphia from Overture Maps (OpenStreetMap data) as parquet files.

Run: python3 raw/parks/fetch.py <scratch folder>   (pip install pyarrow)"""
import os, sys, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
RELEASE = '2026-12-16.0'; BOX = (-75.285, 39.865, -74.95, 40.14); F = pc.field
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'), request_timeout=60)
for theme, t in (('base', 'infrastructure'), ('base', 'land_use'), ('base', 'land'), ('base', 'water'), ('transportation', 'segment')):
    q = (F('bbox', 'xmin') < BOX[2]) & (F('bbox', 'xmax') > BOX[0]) & (F('bbox', 'ymin') < BOX[3]) & (F('bbox', 'ymax') > BOX[1])
    if t == 'segment': q = q & F('class').isin(['footway', 'steps', 'path', 'pedestrian', 'cycleway', 'track', 'bridleway'])
    T = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={t}/', filesystem=s3, format='parquet').to_table(filter=q)
    pq.write_table(T, os.path.join(sys.argv[1], f'ov_{t}.parquet')); print(t, T.num_rows)
