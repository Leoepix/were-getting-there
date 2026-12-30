"""Run with Blender 4.5 (bpy). Local origin at grip, +Y down barrel, dimensions in cm."""
import sys
from pathlib import Path
from math import radians
sys.dont_write_bytecode = True
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import kit
from kit import bpy, bmesh, Matrix, Vector

kit.clear()
palette = ['#17191e','#313841','#505965','#79858a','#a8ada3','#4e332b',
           '#80503a','#ad7749','#d5b380','#ebe0bf','#9c3336','#ce543b',
           '#2c5577','#5188a4','#285846','#609266','#cc9134']
ink, iron, steel, edge, silver, bark, wood, oak, tan, linen, red, rust, blue, sky, pine, leaf, gold = range(len(palette))
materials = []
for color in palette:
    m = bpy.data.materials.new(color)
    m.diffuse_color = [pow(int(color[i:i+2],16)/255, 2.2) for i in (1,3,5)] + [1]
    materials.append(m)
bm = bmesh.new()

def box(y,z,length,height,width,c,angle=0,x=0):
    kit.cube(bm,x,y,z,width,length,height,Matrix.Rotation(radians(angle),4,'X'),
             bevel=min(.22, width*.09, height*.09, length*.09),mat=c)

def line(a,b,r,c):
    kit.cyl(bm,a,b,r,r,8,mat=c)

def tube(start,end,r,c,z=5,x=0):
    line((x,start,z),(x,end,z),r,c)
    line((x,end,z),(x,end+.12,z),r*.67,ink)

def finish(key):
    global bm
    obj = kit.obj_from_bm(bm,'yard_'+key)
    bm = bmesh.new()
    for m in materials:
        obj.data.materials.append(m)
    obj.data.transform(Matrix.Scale(.01,4))
    obj.data.update()
    kit.Mesh().add(obj,lambda p,f:f.material_index,flat=True).save(obj.name)
    i = len(kit.PACK)-1
    obj.location = (0, (i%4)*1.6, (i//4)*1.55)

def grip(c,wrap):
    box(-2,-5,5.4,13,4,c,19)
    for i in range(3):
        box(-1-i,-2-i*3,5.7,1.3,4.35,wrap,19)
    box(4,-2,7,.7,1.6,iron)
    box(7,0,.8,4,1.6,iron)
    box(3,0,.8,3,.8,edge,14)

def receiver(c,top):
    box(3,4,27,7,5,c)
    box(3,8,25,2,4.5,top)
    for x in [-2.55,2.55]:
        box(4,5,13,1.8,.35,ink,x=x)
        box(7,5,5,1.3,.45,edge,x=x)
        for y in [-7,-3,13]:
            box(y,3,.85,.85,.42,silver,x=x)
    box(-5,10,3,2,3,iron)
    box(-5,11,1,.6,.6,tan)

def magazine(c,band,curve=0):
    for i in range(6):
        box(10+i*i*curve,-1-i*3,6.6,3.6,3.6,band if i in (2,4) else c,
            min(42,i*curve*33))

def stock(c,brace):
    box(-21,5,23,3,3.6,c)
    box(-32,0,3,13,4,c)
    box(-26,0,15,2.3,3,brace,36)
    box(-34,0,1.1,13,4.5,ink)

def front(end,c):
    tube(15,end,1.45,iron)
    box(25,5,18,6,5.6,c)
    for i in range(6):
        box(18+i*2.7,5,1,6.3,5.9,steel if i%2 else iron)
    box(end-7,8,2,7,2,steel)
    box(end-7,11.5,1,1,.7,silver)
    tube(end-5,end+.5,2,steel)

# Salvaged semi-auto
receiver(wood,steel)
grip(bark,linen)
stock(wood,bark)
magazine(bark,wood)
front(55,oak)
for y,c in [(36,edge),(40,blue),(44,sky),(48,blue)]:
    box(y,5,3.9,4.3,4.4,c)
for y in [17,21]:
    box(y,5,2,8,6.3,edge)
finish('sar')

receiver(iron,steel)
grip(iron,steel)
magazine(steel,edge,.19)
tube(15,36,1.25,steel)
box(22,5,14,6,5,iron,7)
box(30,7,1.6,6,2,iron)
box(-20,2,23,7,4.6,iron,17)
box(-31,-1,2,11,5,ink)
for y in [0,2,4]:
    box(y,3,1,1,5.4,red)
finish('mp5')

receiver(steel,edge)
grip(bark,wood)
magazine(steel,tan,.36)
front(62,wood)
tube(12,44,1.25,iron,8)
box(37,5,3,5,4,blue)
for y in [57,59,61]:
    box(y,5,1,4.3,4.3,ink)
box(-14,4,10,3,4,blue)
for sign in [-1,1]:
    box(-22,4+sign*3,13,2,3,red,-sign*29)
    box(-31,4+sign*6,9,2,3,red)
box(-35,4,2,13,3,oak)
finish('ak47')

for x in [-2.25,2.25]:
    tube(-3,51,2.25,steel,5,x)
    for y in [3,21,37,48]:
        tube(y,y+1,2.38,edge,5,x)
box(21,1,17,4,7,wood)
box(3,1,16,4,6,red)
box(-5,0,9,3,5,iron)
box(-12,-2,16,6,5,oak,19)
box(-23,-4,12,11,5.5,wood)
for y in [-19,-23,-26]:
    box(y,-4,2,11.4,6,linen)
finish('twin')

receiver(iron,steel)
grip(iron,steel)
magazine(iron,steel,.19)
front(54,iron)
stock(iron,steel)
for i in range(15):
    box(-7+i*2.6,9,1.4,1.4,3,steel)
for i in range(5):
    box(19+i*3,5,1.7,2,6,ink,25)
box(-5,11,4,4,3,iron)
finish('lr300')

tube(-28,52,7,bark,6)
for i in range(10):
    tube(-27+i*8,-20+i*8,7.2,[wood,bark,bark,wood,iron][i%5],6)
for y in [-24,-5,28,47]:
    tube(y,y+3,7.6,tan if y<0 else iron,6)
box(-13,-3,20,2,5,tan)
box(0,-6,6,14,5,bark)
box(0,-7,6.3,3,5.4,linen)
box(20,-5,5,11,5,iron)
finish('rocket')

# Vertical recurve and nocked arrow
box(0,0,4,22,3,bark)
for sign in [-1,1]:
    points = [(0,0,sign*9),(0,-5,sign*23),(0,-17,sign*45),(0,-19,sign*55),(0,-16,sign*61)]
    for i,(a,b) in enumerate(zip(points,points[1:])):
        line(a,b,1.9-i*.28,[oak,wood,oak,pine][i])
    line(points[-1],(0,-29,0),.24,leaf)
    box(-4,sign*20,5,3,4,tan,sign*18)
line((1.9,-29,1),(1.9,40,1),.43,oak)
box(40,1,4,1.6,1.6,edge,x=1.9)
finish('longbow')

grip(wood,tan)
box(10,4,56,7,5,wood)
box(-19,0,6,14,5,bark,12)
box(26,6,33,5,6,steel)
for e in [-1,1]:
    line((0,37,6),(e*23,34,6),2.4,wood)
    line((e*23,34,6),(e*35,25,6),1.7,steel)
    line((e*35,25,6),(0,-1,9),.27,tan)
    box(18,8,36,2,1,edge,x=e*2)
line((0,-2,9),(0,46,9),.55,oak)
box(46,9,4,2,2,silver)
finish('bow')

grip(red,iron)
tube(-9,51,2.5,iron)
tube(29,47,4,steel)
tube(47,54,3,bark)
tube(1,21,3.2,blue,10)
for y in [5,14,18]:
    tube(y,y+2,3.55,sky,10)
box(20,0,6,10,5,red)
line((0,20,-5),(0,20,-14),4,red)
for y in [33,38,43]:
    tube(y,y+2,4.2,edge)
for a,b in zip([(-7,4),(-14,-14),(-7,-21),(6,-21)], [(-14,-14),(-7,-21),(6,-21),(11,4)]):
    line((3,*a),(3,*b),.85,pine)
box(-7,0,11,2,4,rust,30)
finish('flamer')

box(4,1,18,5,4.3,wood)
grip(wood,bark)
tube(0,19,3,steel)
for y in [4,9,15]:
    tube(y,y+1.8,3.35,tan)
finish('eoka')

grip(blue,iron)
box(7,5,25,8,6,wood)
tube(10,26,2,steel)
for i,c in enumerate([blue,sky,red,iron,steel]):
    box(-6+i*3,7,3,8,7,c)
box(13,-5,5,18,3.5,steel)
box(6,-11,17,2,4,bark)
for i in range(6):
    box(6+i*1.4,-4,1,11,3,edge if i%2 else bark)
finish('nailer')

grip(wood,linen)
box(1,3,12,7,4,iron)
tube(3,27,1.85,steel)
tube(3,13,4,iron,3)
for x in [-4,4]:
    for z in [2,4]:
        box(8,z,8,1,.5,steel,x=x)
box(24,7,1.5,2,1,edge)
box(-4,7,2,4,1.4,steel,-30)
finish('revolver')

for key in ['custom','thompson']:
    receiver(iron,steel)
    grip(wood,bark)
    tube(15,38,1.65,iron)
    box(36,7,1.6,5,1.4,edge)
    stock(wood if key=='custom' else steel,bark)
    if key=='custom':
        box(12,-8,5,20,3,steel)
        box(12,-17,5.5,2,3.6,ink)
        tube(21,24,2.25,wood)
    else:
        magazine(blue,wood,.21)
        box(24,-3,4,14,4,iron)
        box(26,4,15,6,5,wood)
        for y in [21,25,29]:
            box(y,4,1.8,6.5,5.5,tan)
        for z in [-3,3]:
            box(-32,z,3.5,1.8,5,gold)
    finish(key)

out = here.parents[1]/'js'/'meshesYard.js'
kit.write(str(out),{'colors':palette},'Generated by raw/blender/build_arsenal.py')
out.write_text(out.read_text().replace('const MESHD =','const MESHDYard ='))
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'arsenal.blend'),compress=True)
