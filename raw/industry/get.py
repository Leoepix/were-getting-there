"""Overture Maps: get.py base infrastructure - ; get.py base land_use -"""
import where
import os,sys,pyarrow.parquet as pq,pyarrow.compute as pc,pyarrow.dataset as ds
from pyarrow import fs
theme,kind,xs=sys.argv[1:4]
B=(-75.30,39.85,-74.95,40.10)
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'),tls_ca_file_path=os.environ.get('SSL_CERT_FILE',''))
w=(pc.field('bbox','xmin')<B[2])&(pc.field('bbox','xmax')>B[0])&(pc.field('bbox','ymin')<B[3])&(pc.field('bbox','ymax')>B[1])
if xs!='-':w=w&pc.field('class').isin(xs.split(','))
d=ds.dataset(f'overturemaps-us-west-2/release/2026-12-16.0/theme={theme}/type={kind}/',filesystem=s3)
t=d.to_table(filter=w);pq.write_table(t,kind+'.pq');print(kind,len(t))
