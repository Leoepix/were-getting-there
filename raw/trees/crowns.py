"""One tree for each real crown: a closer look at the 2022 laser survey than lidar.py, for West Philadelphia and Center City.

    python3 raw/trees/crowns.py fetch SCRATCH    the survey at depth 9 (about 6 GB, five minutes)
    python3 raw/trees/crowns.py find SCRATCH     SCRATCH/crowns/U_V.npz, seven minutes on four cores

lidar.py reads 3.5 points a square metre and takes every high spot for a tree. This reads 14, cuts the ground into crowns
(watershed), joins the parts of a crown whose valley is shallow, and leaves out roofs (also those the map has no outline
for), awnings, poles, signal arms and wall edges. The survey (NAD83) lies 1 m south of the map: DZ puts that right.
t: x, z in the page, height, crown radius, length by width, split beams, depth of the crown, share at a wall, points a
square metre, share over a roof, share of points at the ground, share of crowns within 17 m.
li, lh, ln: number, height and points at each tree of inventory.json. Needs what lidar.py needs, and scikit-image."""
import io,json,os,sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from skimage.segmentation import watershed
sys.path.insert(0,str(Path(__file__).resolve().parent));import lidar
D=9
have={tuple(p) for p in json.load(open(lidar.MAP/'index.json'))}
PAGES=[(u,v) for u in range(-7,-2) for v in range(-6,3) if (u,v) in have]+[(u,v) for u in range(-2,2) for v in range(-2,2) if (u,v) in have]
PAD=16;C=.5;N=int((1024+2*PAD)/C);DZ=-1.0
def grids(p):
    x,z,h,cl,nr,rn=p[:,0],p[:,1]+DZ,p[:,2],p[:,3],p[:,4],p[:,5]
    i=np.floor((x+PAD)/C).astype(int);j=np.floor((z+PAD)/C).astype(int);ok=(i>=0)&(j>=0)&(i<N)&(j<N)
    i,j,h,cl,nr,rn=(a[ok] for a in(i,j,h,cl,nr,rn));k=j*N+i
    def cnt(m,w=None):return np.bincount(k[m],w if w is None else w[m],N*N).reshape(N,N).astype('f4')
    def mx(m):
        a=np.zeros(N*N,'f4');np.maximum.at(a,k[m],h[m]);return a.reshape(N,N)
    up=(cl==1)&(h>2.2)&(h<48)
    return dict(up=cnt(up),multi=cnt(up&(nr>1)),solid=cnt(up&(nr==1)),low=cnt((h<1.2)|(cl==2)),top=mx(up),vtop=mx(up&(nr>1)),deck=cnt(cl==17),n=cnt(h>-9),
        sum=cnt(up,h),sq=cnt(up,h*h),first=cnt((rn==1)&up),z=cnt(up&(h>2.2),h))
box=lambda a,w:nd.uniform_filter(a,w,mode='constant')
def trees(p,roof=None,debug=False):
    g=grids(p)
    a=box(g['up'],3);f=box(g['multi'],3)/(a+1e-6)                       # share of split beams within 1.5 m
    solid=(a>.15)&(f<.38);solid=nd.binary_opening(solid,np.ones((3,3)))   # roofs, awnings, lorries, signs
    lab,n=nd.label(solid);size=np.bincount(lab.ravel());big=size*C*C>18;big[0]=False;big=big[lab]
    # a flat top is a roof: over 3 m its surface hardly varies
    m=box(g['sum'],5)/(box(g['up'],5)+1e-6);sd=np.sqrt(np.maximum(box(g['sq'],5)/(box(g['up'],5)+1e-6)-m*m,0));flat=big&(sd<1.1)
    lab,n=nd.label(big);share=nd.mean(flat,lab,np.arange(n+1)) if n else np.zeros(1);area=np.bincount(lab.ravel(),minlength=n+1)*C*C
    build=(np.nan_to_num(np.asarray(share))>.35);build[0]=False;build=build[lab]
    build=nd.binary_closing(build,np.ones((3,3)),iterations=3)
    bl,bn=nd.label(build);bs=np.bincount(bl.ravel())*C*C;main=bs>40;main[0]=False;main=main[bl]
    hole=nd.binary_fill_holes(main);main=main|(hole&(nd.label(hole)[0]>0)&~(box(g['low'],15)>.35)) # plant on a roof
    if roof is not None: main|=roof
    shut=nd.binary_dilation(main,iterations=2)|nd.binary_dilation(build,iterations=1)|nd.binary_dilation(g['deck']>0,iterations=6)
    veg=(a>.15)&(f>=.38)&(g['up']>0)&~shut
    H=np.where(veg,g['top'],0);H=np.where((H==0)&(box((H>0).astype('f4'),3)>.4)&~shut,nd.maximum_filter(H,3),H)
    on=nd.binary_opening(H>0,np.array([[0,1,0],[1,1,1],[0,1,0]]));H[~on]=0   # wires and poles are thin
    w=nd.gaussian_filter((H>0).astype('f4'),1.6);S=np.where(H>0,nd.gaussian_filter(H,1.6)/(w+1e-6),0)
    pk=(S==nd.maximum_filter(S,5))&(H>0);mk,n=nd.label(pk);
    if not n:return np.zeros((0,8))
    W=watershed(-S,mk,mask=H>0)
    top=np.concatenate([[0],nd.maximum(S,W,np.arange(1,n+1))])
    # crowns whose valley is shallow are one crown: join, highest saddle first
    E={}
    for A,B,sa,sb in((W[:,1:],W[:,:-1],S[:,1:],S[:,:-1]),(W[1:],W[:-1],S[1:],S[:-1])):
        q=(A!=B)&(A>0)&(B>0);u,v,s=A[q],B[q],np.minimum(sa[q],sb[q]);lo,hi=np.minimum(u,v),np.maximum(u,v)
        for l,r,t in zip(lo,hi,s):
            if E.get((l,r),0)<t:E[(l,r)]=t
    par=np.arange(n+1);area=np.bincount(W.ravel(),minlength=n+1).astype(float)*C*C;area[0]=0
    pos=np.array(nd.maximum_position(S,W,np.arange(1,n+1)));pos=np.vstack([[0,0],pos]).astype(float)*C
    def root(a):
        while par[a]!=a:par[a]=par[par[a]];a=par[a]
        return a
    for (l,r),s in sorted(E.items(),key=lambda e:-e[1]):
        l,r=root(l),root(r)
        if l==r:continue
        t=min(top[l],top[r]);d=np.hypot(*(pos[l]-pos[r]));A=area[l]+area[r];big=max(top[l],top[r])
        # an open crown is about as wide as .72 of its height, a very big one some 15 m
        most=np.pi*(min(.40*big+1.0,8.5))**2
        if (t-s<max(.7,.085*t) and d<.36*big+1.2 and A<most*1.15) or (min(area[l],area[r])<3 and t-s<1.5 and d<4):
            if top[r]>top[l]:l,r=r,l
            par[r]=l;area[l]=A
    R=np.array([root(a) for a in range(n+1)]);W=R[W];ids=np.unique(W);ids=ids[ids>0]
    ar=np.bincount(W.ravel(),minlength=n+1)*C*C;zz,xx=np.nonzero(W);l=W[zz,xx]
    cnt=np.bincount(l,minlength=n+1);cx=np.bincount(l,xx,n+1)/(cnt+1e-9);cz=np.bincount(l,zz,n+1)/(cnt+1e-9)
    sx=np.bincount(l,(xx-cx[l])**2,n+1)/(cnt+1e-9);sz=np.bincount(l,(zz-cz[l])**2,n+1)/(cnt+1e-9);sxz=np.bincount(l,(xx-cx[l])*(zz-cz[l]),n+1)/(cnt+1e-9)
    q=np.sqrt(((sx-sz)/2)**2+sxz**2);e1=(sx+sz)/2+q;e2=np.maximum((sx+sz)/2-q,.08);long=np.sqrt(e1/e2)
    h=nd.maximum(g['top']*(W>0),W,np.arange(n+1));h=np.asarray(h);full=np.bincount(l,g['up'][zz,xx],n+1);mult=np.bincount(l,g['multi'][zz,xx],n+1)/(full+1e-9)
    mean=np.bincount(l,g['sum'][zz,xx],n+1)/(full+1e-9);spread=np.sqrt(np.maximum(np.bincount(l,g['sq'][zz,xx],n+1)/(full+1e-9)-mean**2,0))
    wall=np.bincount(l,nd.binary_dilation(shut,iterations=1)[zz,xx],n+1)/(cnt+1e-9)
    r=np.sqrt(ar/np.pi)
    near=nd.binary_closing(np.pad(main,14),np.ones((3,3)),iterations=12)[14:-14,14:-14];on=np.bincount(l,near[zz,xx],n+1)/(cnt+1e-9)
    low=np.bincount(l,g['low'][zz,xx],n+1);low=low/(low+full+1e-9)
    F=np.column_stack([cx*C+C/2-PAD,cz*C+C/2-PAD,h,r,long,mult,spread,wall,full/(ar+1e-9),on,low])[ids]
    return (F,dict(shut=shut,build=main,W=W,ids=ids)) if debug else F
def good(F):
    x,z,h,r,long,mult,spread,wall,dens,on,low=F.T
    ok=(h>=3)&(r>=.8)&(dens>4)
    ok&=~((h>7)&(r<1.25))&~((h>12)&(r<1.7))&~((h/(2*r))>4.2)        # poles, lamps
    ok&=~((long>2.6)&(r<2.6))&~(long>3.6)                              # wires, signal arms, hedges
    ok&=~((wall>.34)&(r<1.7))&~(wall>.6)                                # wall edges
    ok&=~((spread<.32)&(h>3.6))                                           # a thin sheet: awnings, wires
    ok&=~((on>.5)&(low<.06))                                              # things on a roof
    ok&=~((spread<.5)&(r<1.5))
    return ok
def pts(S,u,v,pad=16):
    import laspy
    e=json.load(open(S/'ept'/'ept.json'));lo=np.array(e['bounds'][:2]);size=e['bounds'][3]-e['bounds'][0];U=lidar.grid(u,v,40);by=lidar.nodes(S);P=lidar.around(u,v);G=lidar.heights(u,v,P);O=[]
    for d in range(D+1):
        for c in map(tuple,np.unique(np.floor((U-lo)/(size/2**d)).astype(int),axis=0)):
            for k in by.get((d,*map(int,c)),()):
                las=laspy.read(io.BytesIO((S/'ept'/f'ept-data_{k}.laz').read_bytes()))
                x,z=lidar.world(np.asarray(las.x),np.asarray(las.y));x-=u*1024;z-=v*1024
                ok=(x>-pad)&(z>-pad)&(x<1024+pad)&(z<1024+pad)
                x,z=x[ok],z[ok];g=G[(z+16).astype(int).clip(0,1055),(x+16).astype(int).clip(0,1055)]
                O.append(np.column_stack([x,z,np.asarray(las.z)[ok]-g,np.asarray(las.classification)[ok],np.asarray(las.number_of_returns)[ok],np.asarray(las.return_number)[ok],np.asarray(las.intensity)[ok]]).astype('f4'))
    return np.concatenate(O)
def outlines(u,v):
    import shapely as sh
    from rasterio import features;from rasterio.transform import Affine
    B=sh.box(u*1024-PAD,v*1024-PAD,u*1024+1024+PAD,v*1024+1024+PAD)
    G=[(g,1) for P in lidar.around(u,v).values() for t in P.values() for b in t['b'] for g in [sh.make_valid(sh.Polygon(b[1][0]))] if g.intersects(B)]
    return features.rasterize(G,(N,N),transform=Affine(C,0,u*1024-PAD,0,C,v*1024-PAD),dtype='uint8')>0 if G else np.zeros((N,N),bool)
def alone(F):
    """scraps beside a real tree are its own twigs"""
    from scipy.spatial import cKDTree
    ok=np.ones(len(F),bool);t=cKDTree(F[:,:2])
    for i in np.nonzero(F[:,3]<1.35)[0]:
        for j in t.query_ball_point(F[i,:2],9):
            if j!=i and (F[j,3],-j)>(F[i,3],-i) and np.hypot(*(F[i,:2]-F[j,:2]))<max(2.6,F[j,3]+1.2):ok[i]=False;break
    return ok
def go(a):
    S,u,v=a;out=S/'crowns'/f'{u}_{v}.npz'
    if out.exists():return
    p=pts(S,u,v)
    if len(p)<1000:return
    F=trees(p,outlines(u,v));k=good(F);i=np.nonzero(k)[0];k[i[~alone(F[i])]]=False;k&=(F[:,:2]>=0).all(1)&(F[:,:2]<1024).all(1)   # the rim belongs to the next page
    g=grids(p);m=nd.maximum_filter(np.where(box(g['multi'],3)>.38*box(g['up'],3),g['vtop'],0),5);up=nd.uniform_filter(g['up'],5)*4
    INV=np.array([q[:2] for q in json.load(open(S/'inventory.json'))]);L=np.nonzero((INV[:,0]>=u*1024)&(INV[:,0]<u*1024+1024)&(INV[:,1]>=v*1024)&(INV[:,1]<v*1024+1024))[0]
    I=((INV[L,0]-u*1024+PAD)/C).astype(int);J=((INV[L,1]-v*1024+PAD)/C).astype(int);W=np.zeros((N,N),'f4')
    for x,z,h,r in F[k][:,:4]:
        a0,b0,q=int((x+PAD)/C),int((z+PAD)/C),int(r/C);W[max(b0-q,0):b0+q+1,max(a0-q,0):a0+q+1]=1
    w=nd.uniform_filter(W,70);G=F[k];wd=w[((G[:,1]+PAD)/C).astype(int).clip(0,N-1),((G[:,0]+PAD)/C).astype(int).clip(0,N-1)]
    np.savez_compressed(out,t=np.column_stack([G,wd]).astype('f4'),bad=F[~k].astype('f4'),li=L,lh=m[J,I],ln=up[J,I]);print(u,v,int(k.sum()),flush=True)
if __name__=='__main__':
    S=Path(sys.argv[2]).resolve();lidar.DEPTH=D;lidar.pages=lambda:PAGES
    if sys.argv[1]=='fetch':lidar.fetch(S)
    else:
        from multiprocessing import Pool
        (S/'crowns').mkdir(exist_ok=True)
        with Pool(4) as p:p.map(go,[(S,u,v) for u,v in PAGES],chunksize=1)
