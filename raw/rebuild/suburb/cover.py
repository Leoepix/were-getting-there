"""What the ground is past the city line. Writes WORK/cover.pkl.

An 8 m grid of ground classes from DVRPC's 2023 land use and ESA WorldCover's
trees, then outlines for what needs a sharp edge: water, parking, pitches."""
from common import *
import pickle,rasterio
from rasterio.features import rasterize
from rasterio.transform import Affine
from scipy.ndimage import map_coordinates
C=dict(walk=2,lot=3,drive=4,patio=6,plaza=7,yard=8,pool=9,earth=10,infield=11,ballast=12,soil=13,wood=14,marsh=15,water=16,lawn=17,garden=18,rough=19,turf=20,synth=21,tennis=22,court=23,green=24,sand=25,track=26,play=27,runway=28)
def landuse():
 F=json.load(open(PROP/'landuse.json'));g=metres(sh.make_valid(sh.from_geojson([json.dumps(f['geometry']) for f in F])));return g,[f['properties'] for f in F]
def base(p):
 s=p['lu23sub'];c=p['lu23cat']
 if c in('02','03'):return 'yard'
 if c=='05':return 'yard' if s in('05030','05040','05020') else 'rough'
 if c=='06':return 'plaza' if s in('06040','06020','06010','06030') else 'yard' if s=='06070' else 'lawn' if s in('06050','06060') else 'plaza'
 return {'04':'ballast' if s=='04020' else 'yard' if s=='04000' else 'rough','10':'rough','11':'earth','12':'wood','13':'water','14':'rough','09':'lawn'}.get(c,'lawn')
def main():
 g,P=landuse();nx=49152//8;nz=48128//8;T=Affine(8,0,X0,0,8,Z0)
 order=[k for k in range(len(P)) if not P[k]['lu23subn'].startswith('Parking')]
 grid=rasterize([(g[k],C[base(P[k])]) for k in order],(nz,nx),transform=T,fill=C['lawn'],dtype='uint8')
 home=rasterize([(g[k],1) for k in order if P[k]['lu23cat'] in('01','06','03')],(nz,nx),transform=T,fill=0,dtype='uint8')
 x=X0+4+8*np.arange(nx);z=Z0+4+8*np.arange(nz);lon,lat=degrees(x,z);tree=np.zeros((nz,nx),bool);marsh=tree.copy()
 for f in('N39W078','N39W075'):
  d=rasterio.open(f'/root/wc/{f}.tif');b=d.bounds;m=np.nonzero((lon>=b.left)&(lon<b.right))[0]
  if not len(m):continue
  w=rasterio.windows.from_bounds(max(b.left,lon[m[0]]-.001),lat[-1]-.001,min(b.right,lon[m[-1]]+.001),lat[0]+.001,d.transform).round_offsets().round_lengths();a=d.read(1,window=w);t=d.window_transform(w)
  c=np.clip(((lon[m]-t.c)/t.a).astype(int),0,a.shape[1]-1);r=np.clip(((lat-t.f)/t.e).astype(int),0,a.shape[0]-1);v=a[np.ix_(r,c)];tree[:,m]=v==10;marsh[:,m]=(v==90)|(v==95)
 soft=np.isin(grid,[C['lawn'],C['rough'],C['earth']]);grid[tree&soft&(home==0)]=C['wood'];grid[marsh&soft]=C['marsh']
 # ---- outlines
 out=[];add=lambda q,c,big=0:out.extend((p,C[c],big) for p in sh.get_parts(q) if p.geom_type=='Polygon' and p.area>12)
 t=table('water');W=shapes('water',t);lines=[]
 for q,c,s in zip(W,t['class'].to_pylist(),t['subtype'].to_pylist()):
  if q.geom_type in('Polygon','MultiPolygon'):
   if c=='swimming_pool':add(q,'pool')
   elif c not in('fountain',):add(q,'water',int(q.area>900))
  elif 'LineString' in q.geom_type and c in('stream','river','canal','drain','ditch'):lines.append((q,C['water'],3 if c=='stream' else 1.6 if c in('drain','ditch') else 6))
 for q,p in zip(g,P):
  if p['lu23subn'].startswith('Parking'):add(q,'lot')
 t=table('land_use');G=shapes('land_use',t)
 for q,c,s,f in zip(G,t['class'].to_pylist(),t['subtype'].to_pylist(),t['surface'].to_pylist()):
  if 'Polygon' not in q.geom_type:continue
  k={'playground':'play','track':'track','green':'green','tee':'green','fairway':'turf','bunker':'sand','driving_range':'turf','schoolyard':'plaza'}.get(c)
  if c=='pitch':k={'artificial_turf':'synth','clay':'infield','asphalt':'court','concrete':'court','tartan':'court','acrylic':'tennis'}.get(f,'court' if q.area<900 else 'turf')
  if k:add(q,k)
 t=table('segment',['geometry','subtype','class','subclass']);keep=[r in('driveway',) or c in('path','cycleway','track','bridleway') or c=='footway' and s is None for c,s,r in zip(t['class'].to_pylist(),t['subclass'].to_pylist(),t['subclass'].to_pylist())]
 t=t.filter(np.array(keep));
 for q,c,s in zip(shapes('segment',t),t['class'].to_pylist(),t['subclass'].to_pylist()):lines.append((q,C['drive' if s=='driveway' else 'yard' if c=='cycleway' else 'earth' if c in('path','track','bridleway') else 'walk'],3 if s=='driveway' or c=='track' else 2.6 if c=='cycleway' else 1.6))
 # big water first, small sharp things last
 out.sort(key=lambda o:(0 if o[1]==C['water'] else 1 if o[1] in(C['lot'],C['plaza']) else 2,-o[0].area))
 tree&=rasterize([(sh.make_valid(county()),1)],(nz,nx),transform=T,fill=0,dtype='uint8')==0
 pickle.dump(dict(tree=tree,grid=grid,areas=out,lines=lines),open(WORK/'cover.pkl','wb'));print(len(out),'outlines',len(lines),'lines',np.bincount(grid.ravel()))
if __name__=='__main__':main()
