/* expresses: the timetable data fits the game's stations, and trains pass the right ones */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'../../js',f),'utf8');
const PHL=new Function(read('data.js').replace(/window\.PHL/g,'var PHL')+';'+read('rails8.js')+';return PHL')();
const src=read('express.js'),LN={};
for(const id of ['B','B2','PAO','NOR','MED','CHW','CYN','FOX','LAN','TRE','WAR','WIL','WTR','P','M']){const l=LN[id]={id,ends:['in','out']};l.st=PHL.lines[id].st.map(([raw,s],i)=>({raw,name:raw,s,i,line:l}));}
const W={day:0},Schedule={on:()=>true};
const Express=new Function('W','Schedule','LN',read('express-data.js')+src.slice(0,src.indexOf('Line.prototype.rests'))+';return Object.assign(Express,{data:EXPRESS})')(W,Schedule,LN);
const names=e=>e.pass.map(s=>s.raw);

test('which lines have expresses, and how many a day',()=>{
  const n={};for(const id in Express.data.lines)for(const d in Express.of(LN[id]))n[id+d]=Express.of(LN[id])[d].x.length;
  assert.deepEqual(n,{'LAN1':3,'LAN-1':3,'MED1':2,'MED-1':2,'NOR1':6,'NOR-1':4,'PAO1':4,'PAO-1':3,'TRE1':1,'TRE-1':2,'WAR1':1,'WIL1':4,'WIL-1':4,'WTR-1':2});
  for(const id of ['P','M','CHW','CYN','FOX'])assert.equal(Express.has(LN[id]),false,id);
});
test('every skipped station that the game has is found by name',()=>{
  const gone=new Set(['Melrose Park','Elkins Park','Fern Rock Transit Center','Wayne Junction']);// not on the game's LAN and WTR lines
  for(const id in Express.data.lines)for(const q of Object.values(Express.data.lines[id]))for(const n of q.s.flat())
    assert.ok(LN[id].st.some(s=>Express.key(s.raw)===Express.key(n))||gone.has(n),id+' '+n);
});
test('the 5:08 PM to Thorndale passes eleven stations, Overbrook to St. Davids',()=>{
  const e=Express.of(LN.PAO)[1].x.find(e=>e.m===17*60+8);
  assert.deepEqual(names(e),['Overbrook','Merion','Narberth','Wynnewood','Ardmore','Haverford','Bryn Mawr','Rosemont','Villanova','Radnor','Saint Davids']);
  assert.deepEqual(Express.legs(LN.PAO,1,e.pass).map(q=>q.map(s=>s.raw)),[['Philadelphia 30th Street Station','Wayne']]);
});
test('the ends of a line are never passed',()=>{
  for(const id in Express.data.lines)for(const q of Object.values(Express.of(LN[id])))for(const e of q.x)assert.ok(!e.pass.includes(LN[id].st[0])&&!e.pass.includes(LN[id].st.at(-1)));
});
test('expresses come in their own rush hour and direction only',()=>{
  const share=(id,d,h)=>{let n=0;for(let i=0;i<100;i++)if(Express.pick(LN[id],d,h*60,i/100))n++;return n;};
  assert.ok(share('PAO',1,17)>30);assert.equal(share('PAO',1,8),0);assert.ok(share('PAO',-1,8)>10);assert.equal(share('PAO',-1,12),0);assert.equal(share('PAO',1,3),0);assert.equal(share('CHW',1,17),0);
});
test('never two in a row that pass the station you stand at',()=>{
  const st=LN.TRE.st.find(s=>s.raw==='Tacony'),s={d:-1};W.day=8.4/24;let last=false,seen=0;
  for(let i=0;i<400;i++){Express.roll(s,LN.TRE,st);assert.ok(!(last&&s.skipped));last=s.skipped;seen+=last;}
  assert.ok(seen>20);
});
test('the Broad Street Express keeps its hours, the local always runs',()=>{
  for(const [h,off] of [[3,true],[7,false],[12,true],[17,false],[20,true]])assert.equal(Express.rests(LN.B2,h*60),off,h);
  assert.equal(Express.rests(LN.B,180),false);assert.equal(Express.clock(Express.opens(1200)),'5:47 AM');Schedule.on=()=>false;assert.equal(Express.rests(LN.B2,180),false);Schedule.on=()=>true;
});
