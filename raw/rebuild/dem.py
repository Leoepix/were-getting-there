import subprocess,concurrent.futures
from PIL import Image
from pathlib import Path as P
def curl(url,*args):
 return subprocess.check_output(['curl','-fsSL','--max-time','90','--retry','3',*args,url])
url='https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/dem/PA_Phil_DEM_2022_9849/Philadelphia_dem_3ft_2022.tif'
if not P('full.tif').exists():P('full.tif').write_bytes(curl(url,'-r','0-524287'))
Image.MAX_IMAGE_PIXELS=None
im=Image.open('full.tif')
a,b=im.tag_v2[324],im.tag_v2[325]
end=max(x+y for x,y in zip(a,b))
def fill(i):
 stop=min(end,i+8*1024**2)
 mark=P('dem-'+str(i))
 if mark.exists():return
 v=curl(url,'-r',f'{i}-{stop-1}')
 assert len(v)==stop-i,(i,len(v))
 with open('full.tif','r+b') as f:f.seek(i);f.write(v)
 mark.touch()
 print(i,flush=True)
with concurrent.futures.ThreadPoolExecutor(6) as pool:list(pool.map(fill,range(min(a),end,8*1024**2)))
print('verified',end)
