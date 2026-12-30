"""fetch.py: downloads mapped street furniture for Philadelphia from Overture Maps (OpenStreetMap data) as a parquet file.

Run: python3 raw/street/fetch.py <scratch folder>   (pip install pyarrow)"""
import os, sys, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
RELEASE = '2026-12-16.0'; BOX = (-75.285, 39.865, -74.95, 40.14); F = pc.field
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'), request_timeout=60)
q = (F('bbox', 'xmin') < BOX[2]) & (F('bbox', 'xmax') > BOX[0]) & (F('bbox', 'ymin') < BOX[3]) & (F('bbox', 'ymax') > BOX[1])
T = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type=infrastructure/', filesystem=s3, format='parquet').to_table(filter=q)
pq.write_table(T, os.path.join(sys.argv[1], 'inf.parquet')); print(T.num_rows, 'features')
