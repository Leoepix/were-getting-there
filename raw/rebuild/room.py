"""Two disposable profiles connected to the same local game server."""
from pathlib import Path
import json

def exercise(page,run):
    other=page.context.browser.new_page(viewport={'width':960,'height':540},is_mobile=True,has_touch=True)
    try:
        page.evaluate("Gfx.set('high',true);Game.noSave=1;TT.geo(39.925,-75.166,.24,.55)")
        run(other,'client')
        for i,p in enumerate([page,other]):
            p.evaluate("i=>Net.join({room:'bakecheck',name:'Survey'+i})",i)
            p.wait_for_function('Net.world && Net.id>0')
        for p in (page,other):
            p.wait_for_function('Net.roster.size===2')
            p.evaluate('Net.sendPose()')
        point=page.evaluate("""()=>{
            const o=Wreck.near(Game.P.x,Game.P.z,48).find(o=>o.tag==='lot'&&Wreck.lot(o)?.k==='infill');
            if(!o)throw Error('No infill at test point');
            return [o.x,o.z]
        }""")
        for p in (page,other):
            p.evaluate("""([x,z])=>{
                window.subject=Wreck.near(x,z,.1).find(o=>o.tag==='lot'&&Math.hypot(x-o.x,z-o.z)<.01);
                if(!subject||subject.gone)throw Error('Inconsistent lot');
            }""",point)
        page.evaluate("Wreck.hurt(subject,50000,V3(subject.x,Game.P.y,subject.z)); RoomDistrict.tick(.4)")
        for p in (page,other):
            p.wait_for_function("()=>{RoomDistrict.tick(.4);return subject.gone && Wreck.cuts.length>0}",timeout=25000)
        report=dict(clients=2,position=point,damageReplayed=True,touch=other.evaluate('navigator.maxTouchPoints'))
        print('room',report,flush=True)
        Path('evidence/room.json').write_text(json.dumps(report,indent=2)+'\n')
    finally:
        other.close()
