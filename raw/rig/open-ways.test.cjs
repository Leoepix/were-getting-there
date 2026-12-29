'use strict';
// Ways that have to stay open: the floors under City Hall, streets over trenches, and streets with buildings beside them.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=f=>fs.readFileSync(__dirname+'/../../js/'+f+'.js','utf8');
const section=(f,a,b)=>{const s=src(f),i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,f+': '+a);return s.slice(i,j);};
const line=(f,a)=>{const l=src(f).split('\n').find(q=>q.startsWith(a));assert(l,f+': '+a);return l;};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;

test('under City Hall every room of every floor can be walked to from the stairs, and so can the way down',()=>{
  const c=vm.createContext({clamp});
  vm.runInContext(line('dungeon8','const DN = ')+'\nconst D={L:[],'+section('dungeon8','plan() {','  at(k, i, j)')+'};D.plan();',c);
  const {L,N,J0,J1}=vm.runInContext('({L:D.L,N:DN,J0:RJ0,J1:RJ1})',c);assert.equal(L.length,7);
  L.forEach((m,k)=>{
    const at=(i,j)=>i<0||j<0||i>=N||j>=N?0:m[j*N+i],start=k?[k%2?1:25,J1+1]:[13,9],seen=new Set(),q=[start];
    assert.equal(at(...start),1,'floor '+k+': the foot of the stairs is floor');
    while(q.length){const [i,j]=q.pop(),n=j*N+i;if(at(i,j)!==1||seen.has(n))continue;seen.add(n);q.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
    const shut=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)if(at(i,j)===1&&!seen.has(j*N+i))shut.push(i+','+j);
    assert.deepEqual(shut,[],'floor '+k+': closed off');
    if(k<6)assert(seen.has((J0-1)*N+(k%2?25:1)),'floor '+k+': the way down');
  });
});

/* one straight street along x, 9 wide with a pavement each side, over one trench along z (or along x). slope: so much deeper at one end of the trench than in the middle, and shallower at the other */
function trench({rail=0,depth,along=0,whole=0,slope=0}){
  const SW=2.3,r={i:0,c:3,w:4.5,len:80,p:[[-40,0],[40,0]],cum:[0,80],lifted:()=>false,ang:()=>Math.PI/2,hs:()=>0,pos:(s,o=0,v={})=>Object.assign(v,{x:s-40,z:-o})};
  const c=vm.createContext({SW,FC:200,clamp,lerp,ROADS:[r],CH2:{size:1},TILE:128,V3:()=>({}),terr:()=>0,inLane:()=>null,roadsIn:()=>[[0,0,80]],Knit:{any:()=>!!whole},FH:new Map([[0,[[0,-40,0,40,0,0]]],[-1,[]],[-8192,[]],[-8193,[]]])});
  vm.runInContext(line('city','const nearS = ')+'\n'+section('city','const carries = ','/* how far the rounded end of a road reaches'),c);
  const o={r:rail?undefined:{i:9},w:4,f:(x,z)=>-depth-slope*z/30,...(along?{ax:-30,az:0,bx:30,bz:0}:{ax:0,az:-30,bx:0,bz:30})};o.ex=o.bx-o.ax;o.ez=o.bz-o.az;o.l=60;o.l2=3600;c.o=o;
  return (z,x=1)=>vm.runInContext(`onStreetDeck(${x},${z},o,.5)`,c);
}
test('a street carries on over a trench it crosses; its pavement only where there is room beneath it',()=>{
  for(const [q,pavement,why] of [[{depth:6},true,'highway well below'],[{depth:3.2},true,'cars fit under'],[{depth:2.1},false,'cars do not fit under'],[{rail:1,depth:5.5},true,'trains fit under'],[{rail:1,depth:3.3},false,'trains do not fit under'],[{rail:1,depth:5.5,slope:2.6},true,'a track that is too high only further on'],[{rail:1,depth:3.2,slope:2.6},false,'a track that is deep enough only further on']]){
    const on=trench(q);assert.equal(on(0),true,why+': the roadway');assert.equal(on(4.4),true,why+': edge of the roadway');assert.equal(on(6.2),pavement,why+': the pavement');assert.equal(on(7.5),false,why+': past the pavement');
  }
});
test('beside a trench a street carries on only where that is deep enough to pass beneath it',()=>{
  assert.equal(trench({depth:6,along:1})(0),true);assert.equal(trench({depth:2.7,along:1})(0),false);
  assert.equal(trench({depth:2.7,along:1,whole:1})(0),true,'a piece that is drawn whole can be stood on');
});

test('a big building is left out when a street runs under any part of it, not only its corners and middle',()=>{
  const street=[];const c=vm.createContext({Route:{hit:()=>false},inTheWay:(x,z)=>street.some(([a,b])=>x>a&&x<b)});
  vm.runInContext(line('city','function lotInRoad('),c);
  const lot=ry=>vm.runInContext(`lotInRoad({x:0,z:0,w:60,d:44,ry:${ry}})`,c);
  assert.equal(lot(0),false);street.push([12,19]);assert.equal(lot(0),true);assert.equal(lot(.4),true);street[0]=[31,38];assert.equal(lot(0),false);
});
