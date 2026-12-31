"""Matched cameras for visual review. Coordinates are approximate WGS84 targets."""
from pathlib import Path
import base64,json

sites = [
 ('city-hall',39.9524,-75.1636),('broad-market',39.9527,-75.1635),('rittenhouse',39.9493,-75.1718),
 ('walnut',39.9496,-75.1684),('chestnut',39.9513,-75.1684),('market-east',39.9519,-75.1572),
 ('chinatown',39.9551,-75.1554),('old-city',39.9516,-75.1443),('society-hill',39.9448,-75.1471),
 ('washington-square',39.947,-75.1516),('logan-square',39.9578,-75.1708),
 ('9th-washington',39.9365,-75.1581),('italian-market',39.938,-75.1579),
 ('east-passyunk',39.927,-75.1637),('south-broad',39.9225,-75.1697),
 ('south-street',39.942,-75.152),('point-breeze',39.931,-75.18),('graduate-hospital',39.941,-75.176),
 ('queen-village',39.938,-75.148),('bella-vista',39.939,-75.155),('pennsport',39.925,-75.149),
 ('girard-estates',39.918,-75.183),('stadiums',39.904,-75.171),('navy-yard',39.892,-75.174),
 ('north-broad',39.998,-75.153),('temple',39.981,-75.155),('broad-girard',39.9717,-75.16),
 ('cecil-moore',39.9787,-75.162),('fairmount',39.967,-75.174),('spring-garden',39.962,-75.166),
 ('brewerytown',39.977,-75.182),('francisville',39.972,-75.17),('strawberry-mansion',39.989,-75.184),
 ('north-central',39.986,-75.166),('fairhill',39.994,-75.14),('hunting-park',40.016,-75.145),
 ('tioga',40.006,-75.16),('vine-expressway',39.958,-75.164),
 ('fishtown',39.973,-75.128),('kensington',39.991,-75.126),('university-city',39.953,-75.201),
 ('manayunk',40.026,-75.223),('camden',39.944,-75.121),('northeast',40.055,-75.058),
 ('west-philly',39.962,-75.224),('ardmore',40.008,-75.289)
]

def capture(page,mode):
    folder=Path('cache',mode)
    folder.mkdir(exist_ok=True)
    page.evaluate("Gfx.set('lite',true);W.weather='clear';W.wetT=0;W.dayRate=0")
    targets=list(sites)
    for district,kind in [('OLD_CITY','small'),('POINT_BREEZE','alley'),('HARTRANFT','small')]:
        roads=page.evaluate("""([district,kind])=>{
          const pins=Object.values(DISTRICTS.tiles).flat().filter(l=>DISTRICTS.names[l[6]]===district)
          return DISTRICTS.roads.filter(([n,k,d,p])=>k===kind && Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1])>18 &&
            pins.some(([x,z])=>Math.hypot(p[0][0]-x,p[0][1]-z)<9)).slice(0,3).map(r=>r[3])
        }""",[district,kind])
        targets.extend((district+'-'+kind+str(i),p,None) for i,p in enumerate(roads))
    for label,kind,lo,hi in [('south-alley','alley',320,1270),('south-row','small',710,1040),('north-commercial','avenue',-1750,-720)]:
        roads=page.evaluate('''([kind,lo,hi])=>DISTRICTS.roads.filter(([name,k,d,p])=>
            name && k===kind && p[0][1]>lo && p[0][1]<hi && Math.abs(p[0][0])<500 &&
            Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1])>10).slice(0,3).map(r=>r[3])''',[kind,lo,hi])
        targets.extend((label+str(i),p,None) for i,p in enumerate(roads))
    targets.extend([('driving-broad',39.925,-75.166),('driving-center',39.9503,-75.166),('el-berks',39.98,-75.13),
                    ('rooftop-midtown',39.949,-75.161),('rooftop-temple',39.981,-75.155),
                    ('rain-market',39.952,-75.159),('rain-south',39.925,-75.166)])
    manifest=[]
    for i,(name,lat,lon) in enumerate(targets):
        shot=page.evaluate("""([i,lat,lon,name])=>{
          const local=Array.isArray(lat),r=local?new Road('',5,lat):null
          const [x,z]=local?lat[0]:geoXZ(lat,lon)
          const q=local?{r,s:2}:roadAt(x,z,100)
          const a=q.r.pos(q.s),yaw=q.r.ang(q.s)+Math.PI+.12
          const rain=name.startsWith('rain-'),night=i%5===2||name==='rain-market',day=night?.93:.55
          W.weather=rain?'rain':'clear';W.wetT=rain?1:0;
          if(i===64)Gfx.set('med',true)
          const view=local?0:i%4
          Game.save.chase=view===1
          if(local){
            const far=r.pos(Math.min(r.len,11))
            TT.fly(a.x,a.z,1.65,far.x,far.z,1.53,day)
          }else if(name.startsWith('rooftop-')){
            TT.fly(x-32,z+23,32,x+14,z-44,9,day)
          }else if(name==='el-berks'){
            TT.ride('L',LN.L.S('Berks')+40,1,1.54,0,-6,day)
          }else if(name.startsWith('driving-')){
            Game.save.chase=true
            TT.at(a.x,a.z,yaw,day,.04)
            Drive.on('car',a.x,a.z,yaw,{mot:'commuter',hush:1,test:1})
            Game.veh.v=7
            for(let j=0;j<8;j++)Game.step(1/60)
          }else if(view===2||view===3)TT.fly(x-30,z+32,view===2?82:37,x,z,4,day)
          else TT.at(a.x,a.z,yaw,day,.04)
          Game.draw()
          return [W.cam.position.toArray(),W.cam.quaternion.toArray(),day,W.r.domElement.toDataURL('image/jpeg',.83)]
        }""",[i,lat,lon,name])
        (folder/(name+'.jpg')).write_bytes(base64.b64decode(shot[-1].split(',')[1]))
        manifest.append([name,*shot[:-1]])
        if i%10==0: print(mode,i,name,flush=True)
    (folder/'manifest.json').write_text(json.dumps(manifest))
