"""Fetch the mapped railways and platforms around the city from Overture Maps.

    python overture.py            writes raw/rails.json.gz

Overture's transportation and infrastructure themes repackage OpenStreetMap
(ODbL). Unlike raw/tags.json they are complete, keep centimetres, and say
which track ends join. Coordinates are metres east and south of City Hall.
"""
import gzip,json,math,os,sys
from pathlib import Path
import numpy as np,shapely as sh
root=Path(__file__).resolve().parents[2]
RELEASE='2026-12-16.0';BOX=(-75.44,39.83,-74.95,40.16);EAST=math.cos(math.radians(39.9524))*111320
def fetch(theme,kind,extra=None):
 import pyarrow.compute as pc,pyarrow.dataset as ds
 from pyarrow import fs
 where=(pc.field('bbox','xmin')<BOX[2])&(pc.field('bbox','xmax')>BOX[0])&(pc.field('bbox','ymin')<BOX[3])&(pc.field('bbox','ymax')>BOX[1])
 s3=fs.S3FileSystem(anonymous=True,region='us-west-2',**({'proxy_options':os.environ['HTTPS_PROXY'],'tls_ca_file_path':os.environ.get('SSL_CERT_FILE')} if os.environ.get('HTTPS_PROXY') else {}))
 return ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={kind}/',filesystem=s3).to_table(filter=where&extra if extra is not None else where).to_pylist()
def place(g):
 c=sh.get_coordinates(sh.from_wkb(g));return [[round(float((x+75.1636)*EAST),2),round(float((39.9524-y)*110990),2)] for x,y in c]
def spans(rules,key):return [[r['between'] or [0,1],r[key]] for r in rules or []]
def main(rail=None,infra=None):
 import pyarrow.parquet as pq,pyarrow.compute as pc
 rail=pq.read_table(rail).to_pylist() if rail else fetch('transportation','segment',pc.field('subtype')=='rail')
 infra=pq.read_table(infra).to_pylist() if infra else fetch('base','infrastructure',pc.field('class')=='platform')
 ids={};out=[]
 for r in rail:
  flags=spans(r['rail_flags'],'values');every={v for _,f in flags for v in f}
  if every&{'is_abandoned','is_disused','is_razed'} or r['class'] in('funicular','narrow_gauge'):continue
  join=[[round(c['at'],6),ids.setdefault(c['connector_id'],len(ids))] for c in r['connectors'] or []]
  out.append([r['class'],(r['names'] or {}).get('primary') or '',place(r['geometry']),join,flags,spans(r['level_rules'],'value')])
 plat=[[(p['names'] or {}).get('primary') or '',sh.from_wkb(p['geometry']).geom_type,place(p['geometry']),p.get('level') or 0] for p in infra if p['class']=='platform' and dict(p['source_tags'] or []).get('bus')!='yes' and dict(p['source_tags'] or []).get('highway')!='bus_stop']
 with gzip.GzipFile(root/'raw/rails.json.gz','wb',mtime=0) as f:f.write(json.dumps(dict(release=RELEASE,rail=out,platform=plat),separators=(',',':')).encode())
 print(len(out),'tracks',len(plat),'platforms')
if __name__=='__main__':main(*sys.argv[1:])
