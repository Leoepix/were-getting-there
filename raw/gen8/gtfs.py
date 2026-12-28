"""gtfs.py: every SEPTA route from the official schedule feed -> raw/gtfs8.json, in game units.
   usage: python3 gtfs.py <folder holding google_bus/ and google_rail/>
   For each route and direction it takes the longest pattern that a fair share of the trips use, with that pattern's own stops."""
import sys,json,math,duckdb
S=sys.argv[1];K=.3
def P(la,lo):return [round((lo+75.1636)*111320*math.cos(39.9524*math.pi/180)*K,2),round(-(la-39.9524)*110990*K,2)]
out={}
for f in ('google_bus','google_rail'):
    c=duckdb.connect();T=lambda t:f"read_csv_auto('{S}/{f}/{t}.txt',all_varchar=true)"
    c.execute(f"create table st as select trip_id,stop_id,cast(stop_sequence as int) q from {T('stop_times')}")
    stops={r[0]:(r[1],float(r[2]),float(r[3])) for r in c.execute(f"select stop_id,stop_name,stop_lat,stop_lon from {T('stops')}").fetchall()}
    sh={}
    for i,la,lo in c.execute(f"select shape_id,cast(shape_pt_lat as double),cast(shape_pt_lon as double) from {T('shapes')} order by shape_id,cast(shape_pt_sequence as int)").fetchall(): sh.setdefault(i,[]).append(P(la,lo))
    ln=lambda p:sum(math.dist(p[i],p[i-1]) for i in range(1,len(p)))
    R=c.execute(f"select route_id,route_short_name,route_long_name,route_type from {T('routes')}").fetchall()
    tr=c.execute(f"select route_id,direction_id,shape_id,count(*),min(trip_id) from {T('trips')} group by 1,2,3").fetchall()
    for rid,sn,nm,ty in R:
        o={'n':sn or rid,'name':nm,'type':ty,'d':{}}
        for d in ('0','1'):
            a=[t for t in tr if t[0]==rid and t[1]==d and t[2] in sh]
            if not a: continue
            mx=max(t[3] for t in a);b=max((t for t in a if t[3]>=.15*mx),key=lambda t:ln(sh[t[2]]))
            q=[stops[r[0]] for r in c.execute("select stop_id from st where trip_id=? order by q",[b[4]]).fetchall()]
            o['d'][d]={'p':[v for p in sh[b[2]] for v in p],'st':[[s[0],*P(s[1],s[2])] for s in q],'trips':sum(t[3] for t in a),'pat':len(a)}
        out[rid]=o
json.dump(out,open(__file__.replace('gen8/gtfs.py','gtfs8.json'),'w'),separators=(',',':'))
inn=lambda x,z:-6880<x<6880 and -6280<z<7280
for k,o in out.items():
    if not o['d']:print(k,'NO TRIPS');continue
    d=o['d'].get('0') or o['d']['1'];st=d['st'];n=sum(inn(s[1],s[2]) for s in st);print(k,o['type'],len(st),n,d['pat'],st[0][0][:26],'>',st[-1][0][:26],end=' | ')
