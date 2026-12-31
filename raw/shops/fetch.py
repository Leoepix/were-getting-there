"""Downloads for match.py: Overture places around the map and the city's neighborhood outlines.

    python3 raw/shops/fetch.py WORK        (needs pyarrow; about a minute)"""
import sys,urllib.request
from pathlib import Path
import pyarrow.compute as pc,pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.parquet as pq
work=Path(sys.argv[1]);x,y=pc.field('bbox','xmin'),pc.field('bbox','ymin')
t=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=places/type=place/',filesystem=fs.S3FileSystem(anonymous=True,region='us-west-2')).to_table(filter=(x>-75.75)&(x<-74.70)&(y>39.70)&(y<40.35))
pq.write_table(t,work/'places.parquet');print(t.num_rows,'places')
urllib.request.urlretrieve('https://raw.githubusercontent.com/opendataphilly/open-geo-data/master/philadelphia-neighborhoods/philadelphia-neighborhoods.geojson',work/'hood.geojson')
