/* What the underground stations wear: wall tile with its bands, frames and
   lettering, tiled columns and floors, drawn from photographs of each station
   (docs/rail.md lists them). One drawn picture per wall design, so a station
   costs a handful of draws however much tile it has. */
const Tilework=(()=>{
 const T=T3,TILE=.152,PX=18,NX=56,W=NX*TILE,cache=new Map();
 const white='#efeee8',cream='#ece3c6',gold='#dfa03f',maroon='#74222c',green='#2d7a50',mint='#a9cfb8',navy='#27458f',sky='#8db1df',black='#22252a';
 // Named designs. top: colour behind the name; line: stripes and frames; motif: the upright strips; field: the wall itself.
 const deco=(top,line,motif,o={})=>({kind:'deco',top,line,motif,field:white,base:maroon,ink:'#f4f1e6',...o});
 const lines=(field,line,o={})=>({kind:'lines',field,line,ink:'#3a2320',base:'#5b4438',...o});
 const post=(...bands)=>({bands});
  const elBlue='#1f56b3',tGreen='#3c8a3e';
 const LOOK={
  // Broad Street Line.
  'S|NRG Station':{name:'Pattison',wall:{kind:'plain',field:'#e6ddbb',big:2,trim:'#e8742c'},hall:{kind:'plain',field:'#e6ddbb',big:2,trim:'#e8742c'},floor:['#7f3f34'],drum:'#e2612a'},
  'S|Oregon':{wall:{kind:'plain',field:'#c5d5d1',big:2,trim:'#e4cf8b'},hall:{kind:'plain',field:'#d9dbd6',big:2},floor:['#d8d6cc','#93a79c',.05,2],steel:1},
  'S|Snyder':{wall:lines('#e0ddd0','#8a8478',{plain:1}),hall:lines('#e3b133',maroon,{text:'SNYDER  AVENUE'}),floor:['#b98f4e'],post:post(['#bd4a30',0,9])},
  'S|Tasker-Morris':{wall:lines('#e0ddd0','#8a8478',{plain:1}),hall:lines('#bfdcc4','#6d3a34'),floor:['#96502f'],post:post(['#3b9180',0,9])},
  'S|Ellsworth-Federal':{wall:lines('#e0ddd0','#8a8478',{plain:1}),hall:lines('#dca72c',navy),floor:['#8f6337'],post:post(['#3f6db0',0,9])},
  'S|Lombard-South':{wall:lines('#e0ddd0','#8a8478',{plain:1}),hall:lines('#eceadf',maroon),floor:['#cbb891'],post:post(['#8d2130',0,9])},
  'S|Walnut-Locust':{wall:deco('#2f6b52',mint,'chevron'),hall:deco('#ffffff',mint,'check',{dark:'#1f5642',ink:'#1f5642',base:'#1f4a3a'}),floor:['#c2bfb4'],post:post(['#1e4437',0,.45],[white,.45,1.55],[mint,1.55,1.7],[white,1.7,9]),gem:[green,1.0]},
  'S|15th St/City Hall':{name:'CITY HALL',wall:deco(maroon,gold,null,{field:'#e9e6dc'}),hall:deco(maroon,gold,null,{field:'#e9e6dc'}),floor:['#b7b3a6'],stairs:'#7c2430'},
  'S|Race-Vine':{wall:deco('#2f7a52','#4c9a6c',null,{field:'#dccfb2',ink:'#efe3bd',base:'#35604c'}),hall:deco('#ffffff',mint,'check',{dark:'#22252a',ink:'#22252a',base:green}),floor:['#d7d3c6','#d7b54a',.05,2],post:post([green,0,9]),strip:'#e2612a'},
  'S|Broad-Spring Garden':{name:'SPRING GARDEN',wall:deco(maroon,gold,'diamond'),hall:deco(maroon,gold,'diamond'),floor:['#cfccc2'],post:post([black,0,.3],[white,.3,1.5],[gold,1.5,1.95],[white,1.95,2.25],[maroon,2.25,2.6],[gold,2.6,9]),gem:[maroon,1.72]},
  'S|Fairmount':{wall:deco('#2c5ea8',sky,'chevron',{dark:navy}),hall:deco('#2c5ea8',sky,'chevron',{dark:navy}),floor:['#b9b4a6'],post:post([black,0,1.3],[white,1.3,9])},
  'S|Broad-Girard':{name:'GIRARD',wall:deco(maroon,gold,'diamond'),hall:deco(maroon,gold,'diamond'),floor:['#cfccc2'],post:post([black,0,.3],[gold,.3,.6],[white,.6,.9],[gold,.9,1.2],[white,1.2,1.65],[maroon,1.65,2.1],[gold,2.1,9]),gem:[maroon,.75]},
  'S|Cecil B. Moore':{wall:deco('#ffffff','#8fc3a5','chevron',{dark:green,ink:green,base:'#7b3a30',low:1,sub:'TEMPLE  UNIVERSITY'}),hall:deco(green,mint,'check',{dark:green}),floor:['#7d4a40'],post:post([green,0,9])},
  'S|Susquehanna-Dauphin':{wall:deco('#7a3a22',gold,'diamond',{dark:'#6d2a1e'}),hall:deco('#7a3a22',gold,'diamond',{dark:'#6d2a1e'}),floor:['#8a4a36']},
  'S|North Philadelphia':{wall:deco(navy,sky,'chevron',{field:cream,base:'#6f8fc4'}),hall:deco(navy,sky,'chevron',{field:cream,base:'#6f8fc4'}),floor:['#c9c6ba','#8d9290',.08,1],alt:['#93c99f','#c3322c'],ceiling:'#4b5a62'},
  'S|Broad-Allegheny':{name:'ALLEGHENY',wall:deco(maroon,gold,'diamond'),hall:deco(maroon,gold,'diamond'),floor:['#94503f']},
  'S|Erie':{wall:deco('#2f7a52',mint,'check',{dark:green}),hall:deco('#2f7a52',mint,'check',{dark:green}),floor:['#bdbab0','#9a9d9a',.1,1],post:post(['#3a8d62',0,9])},
  'S|Hunting Park':{wall:deco('#8a3f2c','#e2b25c','diamond',{dark:'#8a3f2c'}),hall:deco('#8a3f2c','#e2b25c','diamond',{dark:'#8a3f2c'}),floor:['#8d5a45']},
  'S|Wyoming':{wall:deco('#2a4d9d',sky,'chevron',{dark:navy}),hall:deco('#2a4d9d',sky,'chevron',{dark:navy}),floor:['#6f4a38'],post:post(['#2a4d9d',0,9])},
  'S|Logan':{wall:deco('#651f2d',gold,'diamond',{base:'#4b5a52'}),hall:deco('#651f2d',gold,'diamond',{base:'#4b5a52'}),floor:['#d5d2c6','#b56a4c',.07,2]},
  'S|Olney Transit Center':{name:'OLNEY',wall:{kind:'plain',field:'#23408f',trim:'#e2612a',dots:'#e9e2b4'},hall:{kind:'plain',field:'#23408f',trim:'#e2612a',dots:'#e9e2b4'},floor:['#dad6c8','#4f73b8',.07,2],post:post(['#d8d4c8',0,.12],['#23408f',.12,2.55],['#e2612a',2.55,2.75],[white,2.75,9]),stairs:'#7fb0d8'},
  'S|Chinatown':{name:'城國中  Chinatown',wall:{kind:'plain',field:'#dcc99f',big:2,trim:'#e0522a',band:1},hall:{kind:'plain',field:'#dcc99f',big:2,trim:'#e0522a',band:1},floor:['#a9a496']},
  'S|8th-Market':{name:'8th Street',wall:{kind:'plain',field:'#d8c8a4',big:2,trim:'#e0522a'},hall:{kind:'plain',field:'#d8c8a4',big:2},floor:['#99907f'],steel:1},
  // PATCO: broad stripes on every column.
  'S|15-16th & Locust':{wall:{kind:'plain',field:'#e4d6a8',big:2},hall:{kind:'plain',field:'#e4d6a8',big:2},floor:['#cbc8bb','#9a9c98',.12,2],stripes:['#e0b32c','#cfcbbb']},
  'S|12-13th & Locust':{wall:{kind:'plain',field:'#e8dfc6',big:2},hall:{kind:'plain',field:'#e8dfc6',big:2},floor:['#cbc8bb','#9a9c98',.12,2],stripes:['#a8577c','#e6e0cc']},
  'S|9-10th & Locust':{wall:{kind:'plain',field:'#e8dfc6',big:2},hall:{kind:'plain',field:'#e8dfc6',big:2},floor:['#cbc8bb','#9a9c98',.12,2],stripes:['#3f79b4','#e6e0cc']},
  'S|8th-Market|PATCO':{name:'8th & Market',wall:{kind:'stripe',field:'#e9e6da',line:'#45b39c'},hall:{kind:'stripe',field:'#e9e6da',line:'#45b39c'},floor:['#cfccc0','#9a9c98',.12,2],stripes:['#45b39c','#e9e6da']},
  // Regional Rail.
  'R|Suburban Station':{name:'Suburban Station',wall:{kind:'paint',field:'#ece7d6',low:'#23785e',at:1.25},hall:{kind:'marble',field:'#dccfa8',base:'#a4573a'},floor:['#6e2b28'],mezzFloor:'terrazzo',post:post(['#8a4034',0,.12],['#23785e',.12,1.25],['#ece7d6',1.25,9]),wide:.62,ceiling:'#8d8371',slats:'#6f675a',lights:2,bench:'#8e2430',disc:1,mezzCeiling:'#e2d9bd'},
  'R|Jefferson Station':{name:'Jefferson Station',wall:{kind:'autumn'},hall:{kind:'plain',field:'#dcbd92',brick:1,base:'#3a2f2a'},floor:['#a0573c',null,0,1],mezzFloor:'brick',steel:1,wide:.7,bench:'#8e2430',ceiling:'#8b8477'},
  // The El under Market Street: a painted band with the name runs the length of every wall.
  'L|2nd St':{name:'2nd Street',wall:{kind:'el',field:'#a9cbe4',brick:1,line:elBlue,sub:'Penn\'s Landing   Old City'},hall:{kind:'el',field:'#e8eaea',line:elBlue},floor:['#7f9aa8','#6e8896',.3,1],post:post(['#a9adb0',0,9]),smooth:'steel',columns:.5,ceiling:'#77797a'},
  'L|5th St/Independence Hall':{name:'5th Street',wall:{kind:'el',field:'#eceae2',line:elBlue,sub:'Independence Hall',art:'flag'},hall:{kind:'el',field:'#eceae2',line:elBlue},floor:['#96513a',null,0,1],post:post(['#b3b6b8',0,9]),smooth:'steel',columns:.55,ceiling:'#3a3633',slats:'#5b5148'},
  'L|8th-Market':{name:'8th Street',wall:{kind:'el',field:'#e9e6d8',big:2,line:elBlue,low:1},hall:{kind:'el',field:'#e9e6d8',line:elBlue},floor:['#c9b48c','#a98d62',.06,3],post:post(['#1f2f4d',0,.18],['#e6e4da',.18,9]),columns:.55,ceiling:'#8b8779',bench:elBlue},
  'L|13th St':{name:'13th Street',wall:{kind:'el',field:'#cfcac0',big:3,line:elBlue},hall:{kind:'el',field:'#cfcac0',big:3,line:elBlue},floor:['#75695a','#665b4e',.25,1],post:post(['#8f7f74',0,9]),smooth:'stone',columns:.7,ceiling:'#3b3a38'},
  'L|15th St/City Hall':{name:'15th Street',wall:{kind:'el',field:'#efe8d8',brick:1,line:elBlue,base:elBlue},hall:{kind:'el',field:'#efe8d8',brick:1,line:elBlue,base:elBlue},floor:'terrazzo',post:post([elBlue,0,9]),smooth:1,columns:.4,ceiling:'#8d867a',slats:'#5a4f45'},
  'L|Drexel Station at 30th St':{name:'30th Street',wall:{kind:'el',field:'#e8e4cf',line:'#6aa86f',above:'#e8e4cf'},hall:{kind:'el',field:'#e8e4cf',line:'#6aa86f'},floor:['#a4543b',null,0,1],post:post(['#a9adb0',0,9]),smooth:'steel',columns:.5,ceiling:'#4a4a48'},
  'L|34th St':{name:'34th Street',wall:{kind:'el',field:'#b09476',line:'#5a4334'},hall:{kind:'el',field:'#b09476',line:'#5a4334',art:'quilt'},floor:['#a4573d',null,0,1],post:post(['#a9adb0',0,9]),smooth:'steel',columns:.5,ceiling:'#474542'},
  'L|40th St':{name:'40th Street',wall:{kind:'el',field:'#e0a08c',big:1.5,line:'#26397a',keys:'#c3b190'},hall:{kind:'el',field:'#e0a08c',big:1.5,line:'#26397a',keys:'#c3b190'},floor:['#a55a34',null,0,1],post:post(['#d59a86',0,9]),columns:.45,ceiling:'#3a3a3a',rail:'#2a66b5'},
  // The trolley tunnel: white tile under a green band, each station with its own pattern.
  'T|13th St':{name:'Juniper Street',wall:{kind:'plain',field:'#b4522a',trim:'#2f8a3c'},hall:{kind:'plain',field:'#b4522a',trim:'#2f8a3c'},floor:['#8f9684','#6f7f6d',.3,2],post:post(['#8d8a7c',0,.3],['#e9e8d6',.3,1.25],['#3f8f52',1.25,1.75],['#e9e8d6',1.75,2.5],['#2c4a48',2.5,9]),wide:.6,ceiling:'#4a4a46'},
  'T|15th St/City Hall':{name:'15th Street',wall:{kind:'el',field:'#ece5d2',brick:1,line:tGreen},hall:{kind:'el',field:'#ece5d2',brick:1,line:tGreen},floor:['#a19d92'],post:post([tGreen,0,9]),ceiling:'#55524c'},
  'T|19th St':{name:'19th Street',wall:{kind:'el',field:'#eceade',line:tGreen,above:'#eceade'},hall:{kind:'el',field:'#eceade',line:tGreen},floor:['#7d3b30',null,0,1],round:['#2f7a4c','#e9e7dd'],ceiling:'#37352f'},
  'T|22nd St':{name:'22nd Street',wall:{kind:'el',field:'#e9e3c8',line:tGreen,zig:['#c99a3c','#b27a2c']},hall:{kind:'el',field:'#e9e3c8',line:tGreen,zig:['#c99a3c','#b27a2c']},floor:['#8a3f31',null,0,1],steel:1,stairs:'#3d6b48',ceiling:'#37352f'},
  'T|Drexel Station at 30th St':{name:'30th Street',wall:{kind:'el',field:'#e8e4cf',line:'#6aa86f',above:'#e8e4cf'},hall:{kind:'el',field:'#e8e4cf',line:'#6aa86f'},floor:['#a4543b',null,0,1],steel:1,ceiling:'#4a4a48'},
  'T|33rd St':{name:'33rd Street',wall:{kind:'el',field:'#e9e4d0',line:tGreen,zig:['#a8483c','#7c2f2b']},hall:{kind:'el',field:'#e9e4d0',line:tGreen,zig:['#a8483c','#7c2f2b']},floor:['#96493a',null,0,1],post:post(['#6fa67a',0,1.6],['#ecebe2',1.6,9]),stairs:'#3d6b48',ceiling:'#3a3833'},
  'T|36th-Sansom':{name:'36th Street',wall:{kind:'el',field:'#e9e4d0',line:tGreen,zig:['#4f82a8','#335f86']},hall:{kind:'el',field:'#e9e4d0',line:tGreen,zig:['#4f82a8','#335f86']},floor:['#96493a',null,0,1],steel:1,ceiling:'#3a3833'},
  'T|37th-Spruce':{name:'37th Street',wall:{kind:'el',field:'#ebe3c4',line:tGreen,zig:['#c8893a','#a35f2c']},hall:{kind:'el',field:'#ebe3c4',line:tGreen,zig:['#c8893a','#a35f2c']},floor:['#a05a35',null,0,1],steel:1,ceiling:'#3a3833'},
 };
 const rnd=(a,b)=>hash2(a*7+3,b*13+5);
 // The picture's final grading strengthens colour, so tile goes in a third greyer and a little darker than it looks in a photograph.
 const shadeOf=(c,k)=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),m=v[0]*.3+v[1]*.59+v[2]*.11;return `rgb(${v.map(x=>clamp(Math.round((x*.7+m*.3)*.93*k),0,255))})`};
 const tex=(id,w,h,draw)=>{if(!cache.has(id)){const map=canvasTex(w,h,draw,{repeat:true});map.anisotropy=8;cache.set(id,new T.MeshBasicMaterial({map,vertexColors:true,fog:false,side:T.DoubleSide}));cache.get(id).userData.shared=true}return cache.get(id)};
 /** Tiles of one colour with joints and a little variation in the glaze. */
 function tiles(g,x,y,w,h,c,s=PX,o={}){
  for(let i=0;i<w;i+=s*(o.long||1))for(let j=0,r=0;j<h;j+=s*(o.flat||1),r++){
   const sh=o.long&&r%2?s*o.long/2:0,X=x+i+sh;g.fillStyle=shadeOf(typeof c==='function'?c((x+i)/s|0,(y+j)/s|0):c,.93+.09*rnd(X,y+j));
   g.fillRect(X,y+j,Math.min(s*(o.long||1),x+w-X),Math.min(s*(o.flat||1),h-j));if(sh&&!i)g.fillRect(x,y+j,sh,s*(o.flat||1));
   g.fillStyle='rgba(60,52,42,.34)';g.fillRect(X,y+j,1.2,s*(o.flat||1));g.fillRect(x+i,y+j,s*(o.long||1),1.2);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(X+2,y+j+2,s*.35,1.2)
  }
 }
 const words=(g,t,x,y,w,size,ink,font)=>{g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';let s=size;do g.font=`600 ${s}px ${font}`;while(g.measureText(t).width>w&&(s-=2)>8);g.fillText(t,x,y)};
 const ROMAN='Optima, "Gill Sans", "Trebuchet MS", sans-serif',GROT='"Helvetica Neue", Arial, sans-serif';
 function wall(d,name,H){
  const rows=Math.round(H/TILE),h=rows*PX,w=NX*PX,y=n=>n*PX;
  return tex(['w',JSON.stringify(d),name,rows].join('|'),w,h,g=>{
   const mid=w/2,text=(d.text||name).toUpperCase();
   if(d.kind==='deco'){
    // Top band with the name, stripes under it, a frame inside each bay and an upright strip of diamonds or chevrons between bays.
    tiles(g,0,0,w,h,d.field);tiles(g,0,0,w,y(1),d.line);tiles(g,0,y(1),w,y(3),d.top);tiles(g,0,y(4),w,y(1),d.line);tiles(g,0,h-y(1),w,y(1),d.base);
    const bays=2,B=w/bays;
    for(let b=0;b<bays;b++){
     const x=b*B+PX*3,X=(b+1)*B-PX*3,a=y(6),z=h-y(2);
     tiles(g,x,a,X-x,PX,d.line);tiles(g,x,z-PX,X-x,PX,d.line);tiles(g,x,a,PX,z-a,d.line);tiles(g,X-PX,a,PX,z-a,d.line);
     if(d.motif&&d.motif!=='check')for(let r=6;r<rows-2;r++){
      const c=(b*B+(b===0?0:0)),Y=y(r),dk=d.dark||d.top;
      for(const s of[0,1]){const px=c+(s?-PX:0)+(b===0&&s?w:0),u=px;g.fillStyle=shadeOf(d.line,1);g.fillRect(u,Y,PX,PX);g.fillStyle=shadeOf(dk,1);g.beginPath();
       if(d.motif==='chevron'){if(s){g.moveTo(u,Y);g.lineTo(u+PX,Y+PX*.55);g.lineTo(u+PX,Y+PX);g.lineTo(u,Y+PX*.45)}else{g.moveTo(u+PX,Y);g.lineTo(u,Y+PX*.55);g.lineTo(u,Y+PX);g.lineTo(u+PX,Y+PX*.45)}}
       else if(r%2){s?(g.moveTo(u+PX,Y+PX),g.lineTo(u,Y+PX),g.lineTo(u+PX,Y)):(g.moveTo(u,Y+PX),g.lineTo(u+PX,Y+PX),g.lineTo(u,Y))}
       else{s?(g.moveTo(u+PX,Y),g.lineTo(u,Y),g.lineTo(u+PX,Y+PX)):(g.moveTo(u,Y),g.lineTo(u+PX,Y),g.lineTo(u,Y+PX))}
       g.fill();g.strokeStyle='rgba(60,52,42,.4)';g.strokeRect(u+.5,Y+.5,PX,PX)}
     }
    }
    if(d.motif)for(let x=PX*3;x<w;x+=PX*14)if(Math.abs(x+PX*1.5-mid)>PX*13)for(let i=0;i<3;i++)for(let j=0;j<3;j++)if((i+j)%2===0)tiles(g,x+i*PX,y(1+j),PX,PX,d.motif==='check'?(d.dark||black):d.line);
    if(d.motif==='check')tiles(g,0,y(1),w,PX,(i)=>i%2?(d.dark||black):d.field);
    if(d.low){words(g,text,mid,y(10),PX*17,PX*2.6,d.ink,'Georgia, serif');if(d.sub)words(g,d.sub,mid,y(12),PX*15,PX*1.2,d.ink,'Georgia, serif')}
    else words(g,text,mid,y(2.58),PX*24,PX*2.5,d.ink,ROMAN)
   }else if(d.kind==='lines'){
    // South Broad Street, 1938: one strong colour, thin lines, letters set in the tile.
    tiles(g,0,0,w,h,d.field);if(d.plain){for(let x=0;x<w;x+=PX*4)tiles(g,x,0,PX*.5,h,d.line);tiles(g,0,h-y(2),w,y(2),'#6f6a60');return}
    const z=rows-1;tiles(g,0,h-y(1),w,y(1),d.base);for(const f of[.12,.42,.62,.82])tiles(g,0,Math.round(z*f)*PX+PX*.25,w,PX*.5,d.line,PX*.5);
    words(g,text,mid,h*.27,PX*20,PX*2.2,d.ink,ROMAN)
   }else if(d.kind==='el'){
    // Plain tile or brick, with the painted band overhead that carries the name.
    const s=PX*(d.big||1);tiles(g,0,0,w,h,d.field,s,d.brick?{long:2,flat:.75}:{});
    const top=h-2.32/TILE*PX,deep=.42/TILE*PX;
    if(d.art==='flag'){
     // Independence's mural: a flag waving, stars on blue.
     const a=top+deep,z=h-PX*1.2,H=z-a;g.save();g.beginPath();g.rect(0,a,w,H);g.clip();g.fillStyle=shadeOf('#f1efe8',1);g.fillRect(0,a,w,H);
     for(let i=0;i<4;i++){g.strokeStyle=shadeOf('#bf2a30',1);g.lineWidth=H*.15;g.beginPath();for(let x=w*.42;x<=w*1.02;x+=6){const y=a+H*(.17+.28*i)+Math.sin(x/w*8+i*.2)*H*.09;x===w*.42?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
     g.fillStyle=shadeOf('#233f8c',1);g.fillRect(0,a,w*.4,H);g.fillStyle=shadeOf('#f1efe8',1);
     for(let i=0;i<11;i++){const x=w*(.03+.068*(i%6)+(i>5?.034:0)),y=a+H*(i>5?.7:.28),q=H*.19;g.beginPath();for(let k=0;k<10;k++){const f=-Math.PI/2+k*Math.PI/5+i*.3,l=k%2?q*.42:q;g.lineTo(x+Math.cos(f)*l,y+Math.sin(f)*l)}g.fill()}
     g.restore()
    }else if(d.art==='quilt'){
     const a=top+deep*1.5,z=h-PX*4,q=PX/2,C=['#3f5a3a','#8c2f2f','#2b2c33','#c08a34','#5f7a45','#403a52'];for(let x=w*.2;x<w*.8;x+=q)for(let y=a;y<z;y+=q){const i=Math.floor(x/q/7),j=Math.floor(y/q/5);g.fillStyle=shadeOf(C[Math.floor(rnd(i+Math.floor(rnd(x,y)*1.5),j)*C.length)],.8+.35*rnd(x,y+3));g.fillRect(x,y,q-.6,q-.6)}
    }
    if(d.zig){
     // Stepped mountains of darker tile standing on the floor line.
     const b=h-PX,span=PX*24,[c1,c2]=d.zig;for(let i=0;i*PX<w;i++)for(let j=1;j*PX<b-top-deep;j++){const u=Math.abs(((i*PX+span/2)%span)/span-.5)*2,peak=(1-u)*9,v=Math.floor(peak/2)*2;if(j<=v&&j>v-5&&(j+i)%7!==0)tiles(g,i*PX,b-j*PX,PX,PX,j>v-2?c1:rnd(i,j)>.35?c2:c1)}
    }
    if(d.keys){tiles(g,0,0,w,top,d.keys);for(let x=0;x<w;x+=PX*3){g.fillStyle=shadeOf(d.line,1);for(let k=0;k<3;k++)g.fillRect(x+PX*(k*.5),top-PX*(3-k),PX*(3-k),PX*1.02)}}
    else if(d.above){g.fillStyle=shadeOf(d.above,.95);g.fillRect(0,0,w,top)}
    g.fillStyle=shadeOf(d.line,1);g.fillRect(0,top,w,deep);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(0,top,w,1.5);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,top+deep,w,2);
    words(g,name,mid,top+deep*(d.sub?.42:.53),PX*18,deep*(d.sub?.62:.72),'#fff',GROT);if(d.sub)words(g,d.sub,mid,top+deep*.84,PX*18,deep*.26,'#e8eefb',GROT);
    if(d.low){g.fillStyle=shadeOf(d.line,1);g.fillRect(0,h-PX*3.2,w,PX*2.2);words(g,name,w*.12,h-PX*2.05,PX*9,PX*1.4,'#fff',GROT)}
    g.fillStyle=d.base?shadeOf(d.base,1):'rgba(40,38,34,.6)';g.fillRect(0,h-PX,w,PX)
   }else if(d.kind==='stripe'){
    tiles(g,0,0,w,h,d.field);for(let r=1;r<rows;r+=6)tiles(g,0,y(r),w,y(3),d.line)
   }else if(d.kind==='paint'){
    g.fillStyle=shadeOf(d.field,1);g.fillRect(0,0,w,h);const Y=h-d.at/TILE*PX;g.fillStyle=shadeOf(d.low,1);g.fillRect(0,Y,w,h-Y);
    for(let i=0;i<900;i++){g.fillStyle=`rgba(${i%2?'255,255,255':'30,28,20'},.05)`;g.fillRect(rnd(i,1)*w,rnd(i,2)*h,30+60*rnd(i,3),1+3*rnd(i,4))}
    g.fillStyle='rgba(20,30,26,.35)';g.fillRect(0,Y-1,w,2);g.fillRect(0,h-PX*.7,w,PX*.7);
    words(g,text.split(' ')[0],mid,Y+PX*2,PX*12,PX*1.6,'#e8d9b5',ROMAN);words(g,text.split(' ')[1]||'',mid,Y+PX*4,PX*12,PX*1.6,'#e8d9b5',ROMAN)
   }else if(d.kind==='marble'){
    slab(g,w,h,d.field,PX*9);g.fillStyle=shadeOf(d.field,.8);g.fillRect(0,PX*1.1,w,2);g.fillRect(0,PX*1.6,w,2);tiles(g,0,h-y(1.6),w,y(1.6),d.base,PX*6)
   }else if(d.kind==='autumn'){
    // Jefferson's long mosaic of trees turning, in small glazed blocks.
    const s=PX/2,sky=['#7a94a0','#8aa7ad','#6f8f9a'],hot=['#d9542a','#e58a2b','#c8352c','#eec23c','#a8322c'],leaf=['#6fa53a','#a9c542','#4c8a3c','#d8d04a','#8ab63c'],F=(a,b)=>rnd(Math.floor(a),Math.floor(b));
    const soft=(x,y,k)=>{const X=x/k,Y=y/k,i=Math.floor(X),j=Math.floor(Y),u=X-i,v=Y-j,wrap=Math.round(w/s/k),q=(a,b)=>F(((a%wrap)+wrap)%wrap+k*50,b);return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)};
    for(let x=0;x<w/s;x++)for(let j=0;j<h/s;j++){const t=j/(h/s),n=soft(x,j,8)*.65+soft(x,j,4)*.35,line=.62-.25*soft(x,0,16),p=t<line?(n>.72-t*.9?hot:n>.56-t*.5?leaf:sky):n>.62?hot.slice(3,4).concat(leaf):leaf;g.fillStyle=shadeOf(p[Math.floor(F(x+900,j)*p.length)],.82+.3*F(x,j+400));g.fillRect(x*s,j*s,s,s);g.fillStyle='rgba(20,20,16,.28)';g.fillRect(x*s,j*s,s,1);g.fillRect(x*s,j*s,1,s)}
    for(let k=0;k<7;k++){const x0=Math.round((k+.5+.4*rnd(k,9))*w/7/s);for(let j=Math.round(h/s*.2);j<h/s*.86;j++){const x=x0+Math.round(Math.sin(j*.3+k)*1.2);g.fillStyle=shadeOf('#4b3b30',.8+.4*F(x,j));g.fillRect(x*s,j*s,s*(j>h/s*.5?2:1),s);if(j%5===0&&j<h/s*.6)for(let b=1;b<5;b++)g.fillRect((x+(j%2?b:-b))*s,(j-b)*s,s,s)}}
    g.fillStyle='#24272b';g.fillRect(0,h-PX*1.2,w,PX*1.2)
   }else{
    const s=PX*(d.big||1);tiles(g,0,0,w,h,d.field,s,d.brick?{long:2,flat:.75}:{});
    if(d.dots)for(let i=0;i<w/PX;i++)for(let j=0;j<rows;j++)if((i%14<2)&&j%2===i%2||j===3&&i%2)tiles(g,i*PX,j*PX,PX,PX,d.dots);
    if(d.trim){const Y=d.band?y(6):y(2);if(d.band){tiles(g,0,Y,w,PX*3,d.trim,PX*3);words(g,name,mid,Y+PX*1.6,PX*16,PX*1.9,'#f3ead2',GROT)}else{g.fillStyle=d.trim;g.fillRect(mid-PX*8,Y,PX*16,PX*2.6);words(g,name,mid,Y+PX*1.35,PX*14,PX*1.8,'#fff',GROT)}}
    if(d.base){g.fillStyle=d.base;g.fillRect(0,h-PX,w,PX)}
   }
  })
 }
 function slab(g,w,h,c,s){
  // Polished stone in slabs with drifting veins.
  for(let i=0;i<w;i+=s)for(let j=0;j<h;j+=s*1.3){g.fillStyle=shadeOf(c,.93+.1*rnd(i,j));g.fillRect(i,j,s,s*1.3)}
  for(let k=0;k<90;k++){let x=rnd(k,1)*w,y=rnd(k,2)*h;g.strokeStyle=`rgba(${k%3?'120,92,52':'255,250,230'},.16)`;g.lineWidth=.6+1.4*rnd(k,3);g.beginPath();g.moveTo(x,y);for(let i=0;i<7;i++){x+=14*(rnd(k,i+4)-.2);y+=22*(rnd(k,i+20)-.35);g.lineTo(x,y)}g.stroke()}
  g.fillStyle='rgba(70,56,34,.35)';for(let i=0;i<w;i+=s)g.fillRect(i,0,1.5,h);for(let j=0;j<h;j+=s*1.3)g.fillRect(0,j,w,1.5)
 }
 const FL=3.04;
 function floor(f){
  return tex('f|'+JSON.stringify(f),320,320,g=>{
   if(f==='terrazzo'){g.fillStyle='#cdc3a0';g.fillRect(0,0,320,320);for(let i=0;i<5200;i++){g.fillStyle=['#b5a67c','#e6dfc4','#9c8a62','#7f7455'][i%4];g.globalAlpha=.5;g.fillRect(rnd(i,1)*320,rnd(i,2)*320,1.6,1.6)}g.globalAlpha=1;g.strokeStyle='rgba(90,74,44,.6)';g.lineWidth=1.4;g.strokeRect(0,0,320,320);return}
   if(f==='brick'){tiles(g,0,0,320,320,'#a65d3f',16,{long:2});return}
   const [c,accent,part,run]=f,s=16;tiles(g,0,0,320,320,(i,j)=>accent&&rnd(Math.floor(i/(run||1)),j+3)<part?accent:c,s);
   for(let i=0;i<140;i++){g.fillStyle='rgba(40,30,24,.05)';g.beginPath();g.arc(rnd(i,5)*320,rnd(i,6)*320,3+14*rnd(i,7),0,TAU);g.fill()}
  })
 }
 function shaft(L){
  const s=L.stripes,b=L.post?.bands,H=3.2,w=PX*3,h=Math.round(H/TILE)*PX;
  return tex('c|'+JSON.stringify([s,L.post,L.gem,L.smooth,L.wall.kind==='paint']),w,h,g=>{
   if(s){for(let r=0,y=h;y>0;r++,y-=PX*3)tiles(g,0,y-PX*3,w,PX*3,s[r%2]);tiles(g,0,h-PX*2,w,PX*2,'#d8d4c6',PX/2)}
   else for(const [c,a,z] of b){const y0=Math.max(0,h-z/TILE*PX),y1=h-a/TILE*PX;if(L.wall.kind==='paint'||L.smooth){g.fillStyle=shadeOf(c,1);g.fillRect(0,y0,w,y1-y0);if(L.smooth==='steel')for(let x=0;x<w;x++){g.fillStyle=`rgba(${rnd(x,3)>.5?'255,255,255':'20,24,28'},${.04+.1*rnd(x,5)+.12*Math.abs(Math.sin(x/w*6))})`;g.fillRect(x,y0,1,y1-y0)}else if(L.smooth==='stone')for(let i=0;i<2600;i++){g.fillStyle=['#5d4f49','#c2b2a4','#2f2a29','#a58f80'][i%4];g.globalAlpha=.6;g.fillRect(rnd(i,1)*w,rnd(i,2)*h,1.8,1.8)}g.globalAlpha=1}else tiles(g,0,y0,w,y1-y0,c)}
   if(L.gem){const [c,at]=L.gem,y=h-at/TILE*PX;g.fillStyle=shadeOf(c,1);for(const k of[0,1,2]){const x=w/2,Y=y+(k-1)*PX*1.6,q=PX*(k===1?.62:.4);g.beginPath();g.moveTo(x,Y-q);g.lineTo(x+q,Y);g.lineTo(x,Y+q);g.lineTo(x-q,Y);g.fill()}}
  })
 }
 /** Shapes that share one picture. */
 class Skin{
  constructor(){this.m=new Map()}
  quad(mat,p,uv,k){let q=this.m.get(mat);if(!q)this.m.set(mat,q={p:[],t:[],c:[]});for(const i of[0,1,2,0,2,3]){q.p.push(...p[i]);q.t.push(...uv[i]);q.c.push(k,k,k)}}
  tri(mat,p,uv,k){let q=this.m.get(mat);if(!q)this.m.set(mat,q={p:[],t:[],c:[]});for(let i=0;i<3;i++){q.p.push(...p[i]);q.t.push(...uv[i]);q.c.push(k,k,k)}}
  add(grp){for(const [mat,q] of this.m){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.t,2));g.setAttribute('color',new T.Float32BufferAttribute(q.c,3));const m=new T.Mesh(g,mat);m.name='Tilework';grp.add(m)}}
 }
 /** A run of wall as one picture, its name in the middle of long runs and off the ends of short ones. */
 function run(skin,L,name,pts,h,hall,inward,k){
  const d=hall?L.hall:L.wall,mat=wall(d,name,hall?2.6:3.2),H=Math.round((hall?2.6:3.2)/TILE)*TILE,len=[0];
  for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][2]-pts[i-1][2]));
  const all=len.at(-1),shift=(all>5?.5:0)-all/2/W;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];if(len[i]-len[i-1]<.02)continue;
   const n=inward(a,b),dir=(b[0]-a[0])*n[1]-(b[2]-a[2])*n[0]>0?1:-1,u=s=>dir>0?s/W+shift:1-(s/W+shift);
   skin.quad(mat,[[a[0],a[1],a[2]],[b[0],b[1],b[2]],[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]]],[[u(len[i-1]),0],[u(len[i]),0],[u(len[i]),Math.min(1,h/H)],[u(len[i-1]),Math.min(1,h/H)]],k)
  }
 }
 function ground(skin,f,tris,ry,k){const mat=floor(f),c=Math.cos(ry)/FL,s=Math.sin(ry)/FL;for(const t of tris)skin.tri(mat,t,t.map(p=>[p[0]*c-p[2]*s,p[0]*s+p[2]*c]),k)}
 function column(skin,L,x,y,z,h,w,ry,k){
  const mat=shaft(L),c=Math.cos(ry)*w/2,s=Math.sin(ry)*w/2,q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+c*a+s*b,z-s*a+c*b]);
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];skin.quad(mat,[[a[0],y,a[1]],[b[0],y,b[1]],[b[0],y+h,b[1]],[a[0],y+h,a[1]]],[[0,0],[1,0],[1,Math.min(1,h/3.2)],[0,Math.min(1,h/3.2)]],k*(i%2?.9:1))}
 }
 const strip=(skin,L,a,b,h,s0,s1,k)=>skin.quad(wall(L.wall,'',3.2),[a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]]],[[s0/W,0],[s1/W,0],[s1/W,1],[s0/W,1]],k);
 const of=st=>st.u?LOOK[`${st.m}|${st.n}`+(st.n==='8th-Market'&&st.l[0]==='PATCO'?'|PATCO':'')]||null:null;
 return {of,Skin,run,strip,ground,column,tex,tiles,slab,words,shadeOf,rnd,LOOK,W}
})();
