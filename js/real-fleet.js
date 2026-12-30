/* real-fleet.js — original procedural Philadelphia vehicles. Nose -Z.
   All prices and performance limits are gameplay tuning, not official specs. */
'use strict';
const RealFleet = (() => {
  const D={
    altima18:{name:'Nissan Altima (2018)',short:'Altima',kind:'sedan',L:2.43,w:.91,hood:.86,roof:1.47,axle:1.39,radius:.33,price:1250,max:29,acc:9,brk:18,turn:1.57,mass:1470,torque:244,red:6200,drive:'FWD',grip:.96,cols:['#b8bdc0','#24272a','#e4e4df','#344b67','#852831']},
    charger20:{name:'Dodge Charger R/T Scat Pack',short:'Charger Scat Pack',kind:'charger',L:2.54,w:.99,hood:.92,roof:1.48,axle:1.53,radius:.365,price:7800,max:38,acc:16,brk:23,turn:1.48,mass:1990,torque:644,red:6400,drive:'RWD',grip:1.03,cols:['#25292b','#775093','#a92128','#504e42','#e5e5df']},
    challenger20:{name:'Dodge Challenger R/T Scat Pack',short:'Challenger Scat Pack',kind:'challenger',L:2.52,w:.98,hood:.95,roof:1.44,axle:1.47,radius:.365,price:8200,max:38,acc:16,brk:23,turn:1.43,mass:1930,torque:644,red:6400,drive:'RWD',grip:1.02,cols:['#26272b','#cb571e','#806095','#61734b','#d6d7d3']},
    trackhawk:{name:'Jeep Grand Cherokee Trackhawk',short:'Trackhawk',kind:'suv',L:2.42,w:.98,hood:1.12,roof:1.77,axle:1.46,radius:.385,price:14500,max:39,acc:18,brk:24,turn:1.40,mass:2430,torque:875,red:6200,drive:'AWD',grip:1.12,cols:['#232529','#e3e4e0','#767b80','#7d262e']},
    corvette_c8:{name:'Chevrolet Corvette C8 Stingray',short:'Corvette C8',kind:'c8',L:2.32,w:.99,hood:.70,roof:1.23,axle:1.37,radius:.34,price:23500,max:43,acc:20,brk:28,turn:1.90,mass:1530,torque:637,red:6500,drive:'RWD',grip:1.19,cols:['#b81722','#f0c02c','#22252a','#235a9e','#e6e7e4']},
    slingshot:{name:'Polaris Slingshot R',short:'Slingshot',kind:'trike',L:1.90,w:.99,hood:.70,roof:1.10,axle:1.33,radius:.32,price:5100,max:33,acc:15,brk:22,turn:1.82,mass:745,torque:195,red:8500,drive:'RWD',grip:1.02,cols:['#d92821','#31363d','#e6e5df','#e8b423']},
    raptor700:{name:'Yamaha Raptor 700R',short:'Raptor ATV',kind:'atv',L:1.0,w:.61,hood:.68,roof:1.04,axle:.64,radius:.28,price:1900,max:23,acc:13,brk:20,turn:2.1,mass:190,torque:56,red:7800,drive:'RWD',grip:1.1,cols:['#195bd5','#e6e6e2','#2a2a2c']},
    trx450:{name:'Honda TRX450R',short:'TRX ATV',kind:'atv',L:.95,w:.60,hood:.65,roof:1.05,axle:.64,radius:.27,price:1600,max:22,acc:12,brk:20,turn:2.15,mass:181,torque:42,red:9200,drive:'RWD',grip:1.08,cols:['#c21d25','#e7e6e0','#27292b']},
    crf450:{name:'Honda CRF450R',short:'CRF dirt bike',kind:'dirt',L:1.10,w:.34,axle:.74,radius:.34,price:1500,max:27,acc:14,brk:20,turn:2.15,cols:['#cf1925','#e8e9e4']},
    yz450:{name:'Yamaha YZ450F',short:'YZ dirt bike',kind:'dirt',L:1.09,w:.34,axle:.74,radius:.34,price:1600,max:28,acc:14,brk:20,turn:2.18,cols:['#1856bf','#e5e7e5']},
    horse:{name:'Riding horse',short:'Horse',kind:'horse',L:1.24,w:.4,price:0,max:11,acc:4,brk:9,turn:1.35,cols:['#805033','#51352b','#a48a6e']}
  };
  const newSlots=()=>Array.from({length:13},()=>new GB());
  function pack(sets){
    const p=[],n=[],i=[],s=[];
    for(const a of sets)for(let k=0;k<a.length;k++){const g=a[k],off=p.length/3;p.push(...g.p);n.push(...g.n);for(const j of g.i)i.push(j+off);for(let j=0;j<g.p.length/3;j++)s.push(k);}
    if(p.length/3>=65536)throw Error('Fleet model vertex limit');
    return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i),s:new Uint8Array(s),nv:p.length/3};
  }
  // Model-specific sculpted body sections. Each row is [z, half width,
  // shoulder height, deck height, deck half-width fraction], in metres.
  // Hand-authored from the front, side and rear reference photographs.
  const bodyProfiles={
    altima18:{rows:[[-2.43,.73,.58,.73,.76],[-2.25,.87,.72,.79,.78],[-1.39,.91,.82,.88,.78],[-.80,.88,.85,.89,.84],[0,.87,.84,.87,.88],[.80,.89,.85,.89,.88],[1.39,.91,.84,.91,.80],[2.20,.87,.77,.91,.81],[2.43,.74,.66,.86,.88]],cab:[[-.98,.75,.88],[-.48,.64,1.41],[-.10,.61,1.47],[.53,.64,1.45],[1.02,.72,1.22],[1.49,.77,.90]],pillars:[.15,.90],doors:[-.78,.15,1.07],handles:[-.05,.83],sill:.19,roofBlack:false},
    charger20:{rows:[[-2.54,.86,.70,.82,.91],[-2.35,.97,.81,.91,.88],[-1.53,.99,.89,.96,.83],[-.87,.93,.88,.95,.89],[0,.93,.86,.92,.92],[.81,.95,.89,.94,.90],[1.53,.99,.94,.99,.83],[2.31,.96,.84,.98,.91],[2.54,.85,.72,.94,.93]],cab:[[-.94,.78,.94],[-.49,.68,1.43],[-.12,.66,1.48],[.55,.67,1.46],[.99,.72,1.29],[1.52,.83,.99]],pillars:[.13,.92],doors:[-.79,.13,1.05],handles:[-.08,.83],sill:.17},
    challenger20:{rows:[[-2.52,.88,.78,.88,.95],[-2.34,.95,.87,.94,.94],[-1.47,.98,.93,.97,.87],[-.63,.93,.92,.96,.94],[0,.93,.91,.94,.95],[.82,.96,.94,.97,.94],[1.47,.98,.95,.98,.90],[2.31,.95,.89,.95,.95],[2.52,.88,.78,.91,.96]],cab:[[-.64,.79,.96],[-.27,.69,1.41],[.03,.66,1.44],[.67,.67,1.43],[.94,.73,1.30],[1.56,.85,.98]],pillars:[.52,.98],doors:[-.53,.72],handles:[.51],sill:.18},
    trackhawk:{rows:[[-2.42,.86,.88,1.02,.94],[-2.25,.94,1.04,1.12,.93],[-1.46,.98,1.10,1.15,.87],[-.82,.94,1.09,1.12,.96],[.4,.94,1.09,1.12,.96],[1.46,.98,1.10,1.12,.90],[2.15,.95,1.10,1.12,.95],[2.42,.85,1.02,1.10,.98]],cab:[[-.91,.85,1.12],[-.60,.77,1.67],[-.27,.74,1.77],[1.38,.75,1.76],[1.85,.76,1.72],[2.22,.84,1.11]],pillars:[.12,.98,1.68],doors:[-.72,.12,1.04],handles:[-.06,.84],sill:.25},
    corvette_c8:{rows:[[-2.32,.78,.40,.53,.88],[-2.12,.91,.55,.63,.86],[-1.67,.99,.72,.77,.75],[-1.37,.99,.78,.79,.73],[-.83,.91,.71,.73,.86],[-.15,.87,.67,.70,.88],[.48,.92,.76,.79,.88],[1.37,.99,.86,.88,.81],[1.94,.97,.81,.84,.91],[2.32,.84,.68,.77,.96]],cab:[[-1.06,.77,.75],[-.58,.65,1.19],[-.30,.62,1.23],[.28,.62,1.22],[.69,.73,1.07],[1.43,.79,.88]],pillars:[.46],doors:[-.70,.43],handles:[.32],sill:.15,roofBlack:true}
  };
  function sculptCar(id,d,lod,api){
    const hero=lod===0;lod=lod===1;
    const {box,rod,ell,face,wheel}=api,{L,w,axle,radius:r}=d,p=bodyProfiles[id],suv=id==='trackhawk',c8=id==='corvette_c8',ch=id==='challenger20',charger=id==='charger20',alt=id==='altima18';
    function sample(rows,z){
      if(z<=rows[0][0])return rows[0].slice(1);
      for(let i=1;i<rows.length;i++)if(z<=rows[i][0]){
        const a=rows[i-1],b=rows[i],h=b[0]-a[0],t=(z-a[0])/h;
        return a.slice(1).map((v,j)=>{
          const c=j+1,w=b[c],s=(w-v)/h;
          if(lod||!s)return lerp(v,w,t);
          // Shape-preserving cubic: no overshoot at fender/hood extrema.
          const slope=(p,q)=>!p||!q||Math.sign(p)!==Math.sign(q)?0:2*p*q/(p+q);
          const prev=rows[i-2],next=rows[i+1],m0=prev?slope((v-prev[c])/(a[0]-prev[0]),s):s,m1=next?slope(s,(next[c]-w)/(next[0]-b[0])):s;
          return (2*t*t*t-3*t*t+1)*v+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*w+(t*t*t-t*t)*h*m1;
        });
      }
      return rows.at(-1).slice(1);
    }
    const at=z=>sample(p.rows,z),arch=r+(suv?.062:.04),span=Math.sqrt(arch*arch-(r-p.sill)**2);
    function low(z){let h=p.sill;for(const a of [-axle,axle]){const v=z-a;if(Math.abs(v)<span+1e-6)h=Math.max(h,r+Math.sqrt(Math.max(0,arch*arch-v*v)));}return h;}
    // Wheel wells continue below the centreline at either end of the arch.
    const opening=z=>{for(const a of [-axle,axle])if(Math.abs(z-a)<span-1e-5)return Math.min(at(z)[1]-.015,low(z));return p.sill;};
    const steps=hero?5:2,zs=p.rows.map(q=>q[0]);if(!lod)for(let i=1;i<p.rows.length;i++){const a=p.rows[i-1][0],b=p.rows[i][0];for(let j=1;j<steps;j++)zs.push(lerp(a,b,j/steps));}for(const a of [-axle,axle]){const n=lod?8:hero?32:16;for(let j=0;j<=n;j++){const t=-1+2*j/n;zs.push(a+t*span);}zs.push(a-span-.003,a+span+.003);}
    const rows=[...new Set(zs.map(v=>+v.toFixed(6)))].sort((a,b)=>a-b);
    const baseFactor=suv?.93:c8?.89:.92;
    function side(k,z,y,offset=0){const [W,H,T,F]=at(z),mid=H-.13;let x=y>=H?lerp(W,W*F,Math.min(1,(y-H)/Math.max(.001,T-H))):y>=mid?lerp(W*.992,W,(y-mid)/.13):lerp(W*baseFactor,W*.992,Math.max(0,(y-p.sill)/Math.max(.05,mid-p.sill)));return [k*(x+offset),y,z];}
    for(let i=1;i<rows.length;i++){const z=rows[i-1],q=rows[i],[W,H,T,F]=at(z),[V,J,U,G]=at(q),lo=opening(z),hi=opening(q);
      for(const k of [-1,1]){
        const h=Math.max(lo,H-.13),j=Math.max(hi,J-.13);
        if(h>lo+.001||j>hi+.001)face(0,[side(k,z,h),side(k,q,j),side(k,q,hi),side(k,z,lo)],[k,0,0]);
        face(0,[side(k,z,H),side(k,q,J),side(k,q,j),side(k,z,h)],[k,0,0]);
        face(0,[[k*W,H,z],[k*V,J,q],[k*V*G,U,q],[k*W*F,T,z]],[0,1,0]);
        face(5,[side(k,z,lo),side(k,q,hi),[k*(V-.22),hi,q],[k*(W-.22),lo,z]],[0,-1,0]);
        if(lo>p.sill+.02&&hi>p.sill+.02){const tint=charger||suv?0:5;face(tint,[side(k,z,lo+.025,.007),side(k,q,hi+.025,.007),side(k,q,hi,.008),side(k,z,lo,.008)],[k,0,0]);}
      }
      const crown=(f,h)=>lod?0:.022*(1-f*f)*Math.min(1,Math.max(0,(h-.44)/.25));
      const n=lod?1:hero?8:4;
      for(let j=0;j<n;j++){const a=-1+2*j/n,b=-1+2*(j+1)/n;face(0,[[W*F*a,T+crown(a,T),z],[W*F*b,T+crown(b,T),z],[V*G*b,U+crown(b,U),q],[V*G*a,U+crown(a,U),q]],[0,1,0]);}
    }
    for(const z of [-L,L]){const [W,H,T,F]=at(z),Z=Math.sign(z);face(0,[[-W,H,z],[-W*F,T,z],[W*F,T,z],[W,H,z],[W*baseFactor,p.sill,z],[-W*baseFactor,p.sill,z]],[0,0,Z]);}
    box(5,0,p.sill+.015,0,w*1.44,.11,L*1.86);
    // Glazing has separate windshield, backlight, roof, pillars and painted sail panels.
    const ca=z=>sample(p.cab,z),cz=p.cab.map(a=>a[0]),start=cz[0],end=cz.at(-1),roofStart=cz[1],roofEnd=cz.at(-2);
    const belt=(k,z,extra=0)=>{const [W,H,T]=at(z);return [k*(W*.93+extra),T+.008,z];};
    const top=(k,z,extra=0)=>{const [W,H]=ca(z);return [k*(W+extra),H,z];};
    for(let i=1;i<cz.length;i++){const z=cz[i-1],q=cz[i];let a=top(-1,z),b=top(1,z),c=top(1,q),e=top(-1,q);
      face(i===1||i===cz.length-1||(c8&&i===cz.length-2)?1:p.roofBlack?5:0,[a,b,c,e],[0,1,0]);

    }
    const splits=[start+.075,...p.pillars.flatMap(z=>[z-.035,z+.035]),end-(suv?.085:c8?.28:ch?.27:.22)].filter(z=>z>start&&z<end).sort((a,b)=>a-b);
    function glass(k,z,t){const a=belt(k,z),b=top(k,z);return [lerp(a[0],b[0],t)+k*.003,lerp(a[1],b[1],t),z];}
    // Partition the painted cab into real pillars, sills and glass instead of
    // layering opaque painted polys underneath every window.
    const windowRows=[...new Set([...cz,...splits])].sort((a,b)=>a-b);
    for(const k of [-1,1]){
      for(let j=1;j<windowRows.length;j++){
        const z=windowRows[j-1],q=windowRows[j],mid=(z+q)/2,window=splits.some((a,i)=>i%2===0&&mid>a&&mid<splits[i+1]);
        if(window){
          face(1,[glass(k,z,.93),glass(k,q,.93),glass(k,q,.09),glass(k,z,.09)],[k,0,0]);
          face(0,[top(k,z),top(k,q),glass(k,q,.93),glass(k,z,.93)],[k,0,0]);
          face(0,[glass(k,z,.09),glass(k,q,.09),belt(k,q),belt(k,z)],[k,0,0]);
        }else face(0,[top(k,z),top(k,q),belt(k,q),belt(k,z)],[k,0,0]);
      }
      for(let i=1;i<cz.length;i++){const z=cz[i-1],q=cz[i];rod(alt?3:5,glass(k,z,.09),glass(k,q,.09),.009);rod(5,top(k,z),top(k,q),.013);}
      for(const z of p.doors){const [W,H,T]=at(z),y=Math.max(p.sill+.055,opening(z)+.008);if(y<H-.08)rod(5,side(k,z,H-.025,.006),side(k,z,y,.008),.005);}
      for(const z of p.handles){const y=at(z)[1]-.09;const pos=side(k,z,y,.017);box(charger||c8?5:0,...pos,.024,.033,c8?.115:.145);if(alt)box(3,...side(k,z,y+.014,.027),.008,.012,.13);}
      const mz=start+.30,mp=belt(k,mz);rod(5,mp,[k*(w+.04),mp[1]+.05,mz],.024);box(0,k*(w+.055),mp[1]+.064,mz,.23,.105,.19,{ry:k*.15});box(3,k*(w+.057),mp[1]+.062,mz+.091,.175,.069,.013);
      // Rocker sill / aerodynamic skirt.
      for(let n=0;n<3;n++){let z=-axle+span+.06+(2*(axle-span-.06))*n/3,q=-axle+span+.06+(2*(axle-span-.06))*(n+1)/3;face(c8||suv?5:0,[side(k,z,p.sill+.10,.009),side(k,q,p.sill+.10,.009),side(k,q,p.sill+.018,.02),side(k,z,p.sill+.018,.02)],[k,0,0]);}
      // Wrap the lamps onto the quarter panels, where the reference cars carry
      // their turn signals and rear light signatures. Keep strips on the skin.
      if(!c8){
        const fz=-L+.035,fq=-L+(alt?.46:suv?.28:.33),fH=at(fz)[1],qH=at(fq)[1];
        face(5,[side(k,fz,fH-.006,.012),side(k,fq,qH-.026,.012),side(k,fq,qH-.095,.012),side(k,fz,fH-.13,.012)],[k,0,0]);
        face(6,[side(k,fz,fH-.034,.019),side(k,fq,qH-.046,.019),side(k,fq,qH-.072,.019),side(k,fz,fH-.09,.019)],[k,0,0]);
        const rz=L-.04,rq=L-(alt?.44:suv?.39:ch?.22:.29),rH=at(rz)[1],sH=at(rq)[1];
        face(2,[side(k,rz,rH+.02,.013),side(k,rq,sH-.008,.013),side(k,rq,sH-.09,.013),side(k,rz,rH-.13,.013)],[k,0,0]);
      }
      const fw=alt?.225:suv?.29:c8?.255:.295,rw=c8?.325:fw,fx=w-fw*.48,rx=w-rw*.48;
      wheel(k*fx,-axle,r,fw,true);wheel(k*rx,axle,r,rw,false);
    }
    // Fascia is flat only at its centre; the sculpted corners sweep back into the fenders.
    const front=(s,xy)=>face(s,xy.map(([x,y])=>[x,y,-L-.008-(s===6?.010:0)]),[0,0,-1]),rear=(s,xy)=>face(s,xy.map(([x,y])=>[x,y,L+.008+(s===2?.009:0)]),[0,0,1]);
    const rect=(fn,s,x,y,W,H)=>fn(s,[[x-W/2,y-H/2],[x+W/2,y-H/2],[x+W/2,y+H/2],[x-W/2,y+H/2]]);
    const mirror=(k,v)=>v.map(([x,y])=>[k*x,y]);
    const bar=(s,x,y,z,W,H)=>box(s,x,y,z,W,H,.018);
    function head(k,v,inner){front(5,mirror(k,v));face(6,mirror(k,inner).map(([x,y])=>[x,y,-L-.016]),[0,0,-1]);}
    function exhaust(k,x,y){ell(3,k*x,y,L+.008,.07,.065,.10);ell(5,k*x,y,L+.078,.052,.048,.044);api.pipes.push([k*x,y,L+.122]);}
    function hoodLine(k,z,q,x1,x2){let y1=at(z)[2],y2=at(q)[2];rod(0,[k*x1,y1+.012,z],[k*x2,y2+.012,q],.017);}
    if(alt){
      front(5,[[-.47,.68],[.47,.68],[.31,.39],[-.31,.39]]);for(const k of [-1,1]){rod(3,[k*.50,.69,-L-.022],[k*.32,.38,-L-.022],.028);head(k,[[.42,.68],[.72,.73],[.75,.60],[.55,.57]],[[.48,.66],[.70,.70],[.71,.63],[.54,.61]]);rear(2,mirror(k,[[.46,.76],[.72,.79],[.76,.66],[.65,.61],[.45,.67]]));hoodLine(k,-2.17,-.93,.43,.48);bar(8,k*.69,.38,-L-.017,.065,.045);}
      for(let j=0;j<4;j++)bar(5,0,.41+j*.06,-L-.019,.54+j*.07,.018);rect(front,5,0,.29,1.20,.12);rect(rear,5,0,.27,1.35,.09);exhaust(1,.59,.24);exhaust(-1,.59,.24);
    }else if(charger){
      rect(front,5,0,.695,1.70,.20);rect(front,5,0,.365,1.37,.23);
      for(const k of [-1,1]){head(k,[[.43,.79],[.83,.77],[.82,.62],[.44,.62]],[[.46,.75],[.79,.74],[.79,.69],[.46,.69]]);front(5,mirror(k,[[.68,.49],[.87,.47],[.82,.30],[.68,.31]]));hoodLine(k,-2.18,-.89,.45,.36);exhaust(k,.66,.23);}
      box(5,0,.977,-1.39,.43,.035,.43);box(0,0,1.005,-1.27,.48,.04,.11);box(5,0,1.004,2.24,1.53,.045,.17);
      rect(rear,5,0,.763,1.67,.23);rect(rear,2,0,.844,1.59,.038);rect(rear,2,0,.682,1.59,.038);for(const k of [-1,1])bar(2,k*.78,.76,L+.021,.045,.15);rect(rear,5,0,.31,1.57,.15);
    }else if(ch){
      rect(front,5,0,.76,1.70,.25);for(const k of [-1,1]){for(const x of [.49,.72]){ell(3,k*x,.76,-L-.018,.092,.091,.025);ell(6,k*x,.76,-L-.037,.076,.076,.012);ell(5,k*x,.76,-L-.052,.046,.046,.012);}hoodLine(k,-2.20,-.67,.39,.43);rect(rear,5,k*.43,.77,.76,.22);bar(2,k*.43,.815,L+.02,.65,.05);bar(2,k*.43,.72,L+.02,.65,.05);exhaust(k,.61,.24);}
      rect(front,5,0,.38,1.43,.22);for(const k of [-1,1])box(5,k*.22,.978,-1.51,.24,.032,.36);box(5,0,.971,2.31,1.60,.042,.20);rect(rear,5,0,.30,1.5,.12);
    }else if(suv){
      for(let j=-3;j<=3;j++){bar(3,j*.109,.89,-L-.016,.088,.25);bar(5,j*.109,.89,-L-.026,.062,.216);}
      for(const k of [-1,1]){head(k,[[.42,.99],[.85,.98],[.85,.85],[.43,.84]],[[.47,.965],[.81,.95],[.81,.91],[.47,.895]]);front(5,mirror(k,[[.52,.63],[.83,.63],[.78,.39],[.53,.42]]));rear(2,mirror(k,[[.43,.99],[.83,.98],[.83,.84],[.52,.82],[.43,.88]]));bar(6,k*.65,.89,L+.017,.25,.026);for(const x of [.53,.68])exhaust(k,x,.30);box(5,k*.63,1.783,.71,.035,.05,1.88);hoodLine(k,-2.14,-.91,.45,.45);}
      rect(front,5,0,.51,.93,.31);rect(rear,5,0,.39,1.53,.19);box(5,0,1.737,1.81,1.49,.08,.32);
    }else if(c8){
      for(const k of [-1,1]){
        front(5,mirror(k,[[.39,.49],[.77,.51],[.77,.28],[.48,.27],[.35,.36]]));rect(front,5,0,.30,.66,.14);
        // Swept headlights follow the sloping hood surface rather than a vertical rectangle.
        const lights=[[.43,-2.22],[.76,-2.09],[.81,-1.80],[.67,-1.89],[.51,-2.09]];
        const lp=(v,delta)=>v.map(([x,z])=>{const [W,H,T,F]=at(z);const y=x>W*F?lerp(T,H,(x-W*F)/(W-W*F)):T;return [k*x,y+delta,z];});
        face(5,lp(lights,.012),[0,1,0]);face(6,lp([[.48,-2.18],[.72,-2.06],[.77,-1.86],[.70,-1.94],[.54,-2.10]],.019),[0,1,0]);
        const intake=[[.14,.63],[.74,.78],[.83,.62],[.62,.31],[.30,.39]].map(([z,y])=>side(k,z,y,.014));face(5,intake,[k,0,0]);rod(0,side(k,.14,.63,.026),side(k,.74,.78,.026),.022);
        rear(5,mirror(k,[[.28,.69],[.81,.70],[.80,.55],[.32,.52]]));rear(2,mirror(k,[[.34,.67],[.52,.67],[.49,.60],[.35,.59]]));rear(2,mirror(k,[[.56,.67],[.77,.68],[.75,.60],[.56,.59]]));for(const x of [.60,.77])exhaust(k,x,.23);
        hoodLine(k,-2.06,-1.05,.31,.36);
      }
      rect(rear,5,0,.32,1.60,.20);box(5,0,.832,2.12,1.75,.045,.20);box(1,0,.894,1.16,.77,.025,.68,{rx:-.10});
    }
    rect(rear,4,0,suv?.70:c8?.48:.50,.30,.105);
  }
  function sculptATV(id,d,lod,{box,rod,ell,face,wheel}){
    const yam=id==='raptor700',r=d.radius,a=d.axle,w=d.w,frontW=.19,rearW=.245;
    for(const k of [-1,1]){
      wheel(k*(w-frontW*.45),-a,r,frontW,true,true);wheel(k*(w-rearW*.42),a,r,rearW,false,true);
      const x=k*.15,xx=k*.49;
      for(const y of [.24,.43]){rod(3,[x,y,-.28],[xx,r,-a],.023);rod(3,[x,y,-.66],[xx,r,-a],.023);}
      rod(3,[x,.34,.55],[xx,r,a],.034);rod(3,[x,.39,-.28],[x,.83,-.27],.035);rod(3,[x,.39,-.28],[x,.54,.65],.036);rod(3,[x,.83,-.27],[x,.54,.65],.030);
      let A=[x,.75,-.49],B=[k*.39,.31,-.61];rod(3,A,B,.026);
      if(!lod){const n=24;let prev;for(let j=0;j<=n;j++){let t=j/n,ang=t*TAU*4,pt=[lerp(A[0],B[0],t)+.038*Math.cos(ang),lerp(A[1],B[1],t),lerp(A[2],B[2],t)+.038*Math.sin(ang)];if(prev)rod(yam?3:2,prev,pt,.009);prev=pt;}}
      // Sculpted front fenders, separate from the narrow pointed nose.
      const f=yam?[ [k*.15,.79,-.34],[k*.30,.75,-.82],[k*.49,.71,-.91],[k*.62,.64,-.69],[k*.59,.62,-.34],[k*.28,.68,-.27] ]:[[k*.16,.80,-.27],[k*.31,.78,-.77],[k*.50,.75,-.84],[k*.59,.69,-.61],[k*.58,.64,-.25],[k*.30,.71,-.17]];
      face(0,f,[0,1,0]);face(0,[f[2],f[3],[k*.62,.56,-.66],[k*.49,.63,-.91]],[k,0,0]);face(0,[f[3],f[4],[k*.59,.54,-.34],[k*.62,.56,-.66]],[k,0,0]);
      const back=yam?[[k*.16,.82,.21],[k*.35,.77,.32],[k*.61,.70,.51],[k*.60,.69,.92],[k*.34,.70,.97],[k*.14,.79,.73]]:[[k*.16,.82,.25],[k*.35,.78,.29],[k*.59,.72,.47],[k*.55,.70,.87],[k*.30,.70,.92],[k*.14,.79,.73]];
      face(0,back,[0,1,0]);face(0,[back[2],back[3],[k*.60,.60,.92],[k*.61,.61,.51]],[k,0,0]);face(0,[back[3],back[4],[k*.34,.62,.97],[k*.60,.60,.92]],[0,0,1]);
      face(0,[[k*.13,.85,-.27],[k*.31,.70,-.22],[k*.26,.54,.13],[k*.16,.68,.31]],[k,0,0]);face(yam?11:5,[[k*.19,.81,-.24],[k*.303,.71,-.20],[k*.27,.60,.10],[k*.21,.68,.18]],[k,0,0]);
      box(5,k*.32,.33,.02,.25,.055,.37);for(let i=0;i<5&&!lod;i++)box(3,k*.33,.365,-.13+.06*i,.23,.012,.025);
      rod(3,[0,.86,-.32],[k*.25,1.02,-.39],.020);rod(5,[k*.25,1.02,-.39],[k*.39,1.01,-.38],.026);
      if(yam){face(5,[[k*.10,.76,-.84],[k*.34,.72,-.78],[k*.25,.61,-.87],[k*.11,.64,-.94]],[0,0,-1]);face(6,[[k*.13,.735,-.855],[k*.30,.70,-.797],[k*.24,.64,-.887],[k*.13,.66,-.95]],[0,0,-1]);}
    }
    box(3,0,.44,.10,.29,.30,.34);for(let n=0;n<5;n++)box(5,0,.45+n*.035,-.045,.32,.012,.20);
    rod(3,[-.48,r,a],[.48,r,a],.035);rod(3,[.14,.47,.03],[.24,.62,.63],.035);rod(3,[.24,.62,.63],[.24,.65,.84],.059);
    // The Honda's broad beak and single combined headlight differ from the Yamaha's twin eyes.
    const nose=yam?[[0,.89,-.29],[-.18,.76,-.49],[-.15,.66,-.96],[0,.57,-1.00],[.15,.66,-.96],[.18,.76,-.49]]:[[0,.87,-.26],[-.24,.78,-.45],[-.20,.73,-.83],[0,.68,-.95],[.20,.73,-.83],[.24,.78,-.45]];
    for(let i=1;i<nose.length-1;i++)face(0,[nose[0],nose[i],nose[i+1]],[0,1,0]);
    if(!yam){face(5,[[-.19,.72,-.84],[.19,.72,-.84],[.15,.59,-.91],[-.15,.59,-.91]],[0,0,-1]);face(6,[[-.15,.695,-.852],[.15,.695,-.852],[.12,.62,-.927],[-.12,.62,-.927]],[0,0,-1]);rod(5,[0,.69,-.86],[0,.62,-.936],.009);}
    rod(3,[-.23,.51,-.87],[.23,.51,-.87],.027);for(const k of [-1,1])rod(3,[k*.23,.51,-.87],[k*.13,.29,-.70],.027);
    // Tapered seat with sloped nose, rear rise and visible stitching.
    const seat=[[-.30,.12,.84],[.03,.15,.87],[.43,.19,.90],[.75,.15,.84]];
    for(let i=1;i<seat.length;i++){const [z,W,H]=seat[i-1],[q,V,J]=seat[i];face(5,[[-W,H,z],[W,H,z],[V,J,q],[-V,J,q]],[0,1,0]);for(const k of [-1,1])face(5,[[k*W,H,z],[k*V,J,q],[k*V,J-.095,q],[k*W,H-.085,z]],[k,0,0]);}
    box(5,0,.86,-.34,.18,.07,.12);box(2,0,.70,.91,.15,.045,.045);
  }
  function detail(id,quality=0){
    const lod=quality===1,hero=quality===0,d=D[id],{L,w,kind,axle,radius:r}=d,body=newSlots(),wheels=[],legs=[],pipes=[];
    let a=body;
    const box=(s,x,y,z,W,H,Z,o)=>a[s].box(x,y,z,W,H,Z,'#fff',o);
    const ell=(s,x,y,z,W,H,Z,o)=>a[s].add(lod?'ico0':'sph',x,y,z,W,H,Z,'#fff',o);
    const rod=(s,p,q,R)=>a[s].rod(V3(...p),V3(...q),R,'#fff');
    function face(s,p,dir){let v=p.map(x=>V3(...x)),n=V3().subVectors(v[1],v[0]).cross(V3().subVectors(v[2],v[0]));if(n.lengthSq()<1e-12)return;if(n.dot(V3(...dir))<0){v.reverse();n.negate();}n.normalize();const g=a[s],o=g.p.length/3;for(const x of v){g.p.push(...x.toArray());g.n.push(...n.toArray());}for(let j=1;j<v.length-1;j++)g.i.push(o,o+j,o+j+1);}
    function wheel(x,z,R,width,front,dirt=false){
      a=newSlots();const edge=x+(x<0?-1:1)*width*.5;
      if(hero&&bodyProfiles[id]){
        // Circumferential shoulder and crown, sidewall relief and recessed bead.
        // A lathed ring avoids the squared-off cylinder silhouette.
        const rings=[[-.5,.79],[-.51,.85],[-.50,.92],[-.43,.97],[-.30,.992],[-.19,1],[.19,1],[.30,.992],[.43,.97],[.50,.92],[.51,.85],[.5,.79],[-.5,.79]];
        const g=a[5],n=64;
        for(let j=0;j<rings.length-1;j++){
          const [a0,r0]=rings[j],[a1,r1]=rings[j+1],dx=(a1-a0)*width,dr=(r1-r0)*R;
          // Profile tangent cross circumferential tangent gives outer normal.
          for(let k=0;k<n;k++){
            const off=g.p.length/3;
            for(const [a,r,t] of [[a0,r0,k],[a0,r0,k+1],[a1,r1,k+1],[a1,r1,k]]){
              const theta=t*TAU/n,C=Math.cos(theta),S=Math.sin(theta),len=Math.hypot(dr,dx)||1;
              g.p.push(x+a*width,R+r*R*C,z+r*R*S);g.n.push(-dr/len,dx/len*C,dx/len*S);
            }
            g.i.push(off,off+1,off+2,off,off+2,off+3);
          }
        }
        // Fine tread grooves read under close chase lighting without geometry
        // spikes. Two shoulders remain solid; dark narrow channels follow the tread.
        for(let j=0;j<48;j++){const t=j*TAU/48;
          for(const side of [-1,1])box(5,x+side*width*.15,R+R*.995*Math.cos(t),z+R*.995*Math.sin(t),width*.23,.009,.014,{rx:t,ry:side*.34});
        }
      }else a[5].add(lod?'cyl':'cyl24',x,R,z,R,width,R,'#fff',{rz:Math.PI/2});
      const rebuilt=!!bodyProfiles[id]||kind==='atv';
      if(rebuilt){
        const outer=dirt?.59:.80,inner=dirt?.48:.72,slot=id==='charger20'||id==='challenger20'||id==='trackhawk'?5:3;
        if(hero&&bodyProfiles[id]){
          // Open rim barrel and lip, not two solid discs masquerading as spokes.
          const strips=[[-width*.5,outer,-width*.5,inner,3],[-width*.5,inner,width*.5,inner,5],[width*.5,inner,width*.5,outer,3],[width*.5,outer,-width*.5,outer,3]];
          for(const [a0,r0,a1,r1,slot] of strips){
            const g=a[slot],dx=a1-a0,dr=(r1-r0)*R,len=Math.hypot(dx,dr);
            for(let j=0;j<48;j++){const off=g.p.length/3;for(const [u,v,t] of [[a0,r0,j],[a0,r0,j+1],[a1,r1,j+1],[a1,r1,j]]){const C=Math.cos(t*TAU/48),S=Math.sin(t*TAU/48);g.p.push(x+u,R+v*R*C,z+v*R*S);g.n.push(-dr/len,dx*C/len,dx*S/len);}g.i.push(off,off+1,off+2,off,off+2,off+3);}
          }
        }else{
          a[3].add(lod?'cyl':'cyl24',x,R,z,R*outer,width+.010,R*outer,'#fff',{rz:Math.PI/2});
          a[5].add(lod?'cyl':'cyl24',x,R,z,R*inner,width+.019,R*inner,'#fff',{rz:Math.PI/2});
        }
        for(const side of [-1,1]){
          const xx=x+side*(width*.5+.014),spokes=lod?5:dirt?4:id==='altima18'?10:5;
          a[3].add('cyl',x+side*(width*.5+.010),R,z,R*.17,.024,R*.17,'#fff',{rz:Math.PI/2});
          if(!dirt&&!lod){
            a[3].add('cyl24',x+side*(width*.5-(hero?.09:.03)),R,z,R*.58,.014,R*.58,'#fff',{rz:Math.PI/2});
            for(let j=0;j<5;j++){const t=j*TAU/5;a[7].add('cyl6',xx,R+R*.115*Math.cos(t),z+R*.115*Math.sin(t),.010,.019,.010,'#fff',{rz:Math.PI/2});}
          }
          for(let j=0;j<spokes;j++){const t=j*TAU/spokes;for(const split of !lod&&!dirt&&id!=='altima18'?[-.10,.10]:[0]){
            const a=t+split,reach=R*(outer-.035);rod(slot===5?7:3,[xx,R+R*.11*Math.cos(t),z+R*.11*Math.sin(t)],[xx,R+reach*Math.cos(a),z+reach*Math.sin(a)],dirt?.021:.012);
          }}
        }
      }else{
        a[3].add('cyl',x,R,z,R*.76,width+.014,R*.76,'#fff',{rz:Math.PI/2});
        a[5].add('cyl',x,R,z,R*.64,width+.024,R*.64,'#fff',{rz:Math.PI/2});
        for(const side of [-1,1])for(let j=0;j<(lod?4:dirt?8:6);j++){
          const t=j*TAU/(lod?4:dirt?8:6),xx=x+side*(width*.5+.018);
          rod(3,[xx,R,z],[xx,R+R*.72*Math.cos(t),z+R*.72*Math.sin(t)],dirt?.009:.023);
        }
      }
      if(dirt&&!lod)for(let j=0;j<14;j++){const t=j*TAU/14;box(5,x,R+R*.98*Math.cos(t),z+R*.98*Math.sin(t),width*.95,.033,.075,{rx:t});}
      wheels.push({x,y:R,z,front,m:pack([a])});a=body;
    }
    if(bodyProfiles[id]){sculptCar(id,d,quality,{box,ell,rod,face,wheel,pipes});}
    else if(kind==='atv'){sculptATV(id,d,lod,{box,ell,rod,face,wheel});pipes.push([.24,.65,.85]);}
    else if(kind==='horse'){
      ell(0,0,1.02,.10,.34,.35,.82);ell(0,0,1.07,.63,.36,.35,.36);ell(0,0,1.10,-.48,.31,.36,.37);
      rod(0,[0,1.12,-.5],[0,1.73,-.88],.18);ell(0,0,1.68,-1.02,.16,.18,.32,{rx:-.23});ell(12,0,1.56,-1.24,.135,.11,.15);
      for(const k of [-1,1]){ell(0,k*.115,1.89,-.95,.047,.155,.045,{rz:k*.24});ell(5,k*.142,1.72,-1.09,.025,.025,.025);}
      rod(5,[0,1.74,-.79],[0,1.22,-.43],.09);rod(5,[0,1.28,.78],[0,.48,1.05],.09);
      box(5,0,1.34,.12,.43,.12,.48);box(12,0,1.42,.10,.32,.10,.32);for(const k of [-1,1])rod(5,[k*.25,1.32,.12],[k*.24,.93,.12],.025);
      for(const z of [-.5,.65])for(const x of [-.22,.22]){
        a=newSlots();rod(0,[x,1.02,z],[x,.51,z+.08],.09);rod(0,[x,.51,z+.08],[x,.13,z-.02],.06);box(5,x,.075,z-.05,.13,.15,.22);legs.push({x,y:1.02,z,m:pack([a])});a=body;
      }
    }else if(kind==='dirt'){
      const atv=kind==='atv';for(const z of [-axle,axle])for(const x of atv?[-w*.76,w*.76]:[0])wheel(x,z,r,atv?.24:.105,z<0,true);
      rod(3,[0,.37,axle],[0,.43,0],.06);rod(3,[0,.43,0],[0,.87,-.37],.055);
      rod(3,[0,.43,0],[0,.72,.42],.05);box(3,0,.42,.03,.30,.29,.32);
      box(0,0,.72,-.14,atv?.53:.26,.25,.48,{rx:.14});box(5,0,.86,.22,atv?.36:.20,.10,.53);
      box(0,0,.70,-axle,atv?.63:.20,.085,.52,{rx:.12});box(0,0,.71,axle,atv?.65:.21,.07,.47,{rx:-.14});
      for(const k of [-1,1]){rod(3,[k*.10,r,-axle],[k*.09,.91,-.37],.035);rod(3,[k*.08,.88,-.37],[k*.31,1.02,-.41],.022);box(5,k*.31,1.02,-.41,.15,.05,.05);rod(3,[k*.11,.45,.02],[k*.11,.38,axle],.035);if(atv){box(0,k*.43,.59,-axle,.37,.14,.51);box(0,k*.43,.63,axle,.38,.12,.51);box(5,k*.33,.38,.02,.28,.065,.42);}}
      box(6,0,.79,-.39,.19,.09,.045);box(2,0,.69,axle+.24,.17,.055,.04);rod(3,[.16,.53,.18],[.18,.59,.83],.045);
    }else if(kind==='trike'){
      pipes.push([-.28,.32,1.36],[.28,.32,1.36]);
      for(const k of [-1,1])wheel(k*.81,-axle,r,.23,true);wheel(0,axle,r,.31,false);
      box(5,0,.27,.07,1.05,.30,2.9);face(0,[[-w,.53,-L],[w,.53,-L],[.61,.77,-.46],[-.61,.77,-.46]],[0,1,0]);
      for(const k of [-1,1]){box(0,k*.69,.52,-.95,.48,.24,1.36,{ry:-k*.15});box(6,k*.66,.57,-1.65,.29,.10,.05);box(0,k*.54,.52,.44,.30,.30,1.21,{ry:k*.21});box(5,k*.36,.54,.18,.42,.12,.50);box(5,k*.36,.78,.48,.41,.54,.13,{rx:-.22});rod(5,[k*.55,.56,.47],[k*.31,1.12,.67],.05);rod(5,[k*.31,1.12,.67],[k*.13,.75,.69],.05);}
      face(1,[[-.58,.77,-.45],[.58,.77,-.45],[.42,1.03,-.23],[-.42,1.03,-.23]],[0,1,0]);
      box(0,0,.54,.96,.69,.25,.82);box(2,0,.65,1.30,.48,.08,.07);box(5,0,.37,-L,.68,.24,.09);
    }else{throw Error('No fleet bodywork for '+id);}

    const m=pack([body]);if(!lod&&bodyProfiles[id])smoothShell(m);
    return {body:m,wheels,legs,pipes,full:join([m,...wheels.map(w=>w.m),...legs.map(w=>w.m)])};
  }
  function smoothShell(m){
    const vertices=new Map(),n=m.n,original=n.slice();
    for(let i=0;i<m.nv;i++){if(m.s[i]!==0&&m.s[i]!==1)continue;const k=m.s[i]+':'+[m.p[i*3],m.p[i*3+1],m.p[i*3+2]].map(v=>Math.round(v*10000)).join(',');if(!vertices.has(k))vertices.set(k,[]);vertices.get(k).push(i);}
    for(const group of vertices.values())if(group.length>1)for(const i of group){
      const a=i*3;let x=0,y=0,z=0;for(const j of group){const b=j*3;if(original[a]*original[b]+original[a+1]*original[b+1]+original[a+2]*original[b+2]<.82)continue;x+=original[b];y+=original[b+1];z+=original[b+2];}const l=Math.hypot(x,y,z);if(l){n[a]=x/l;n[a+1]=y/l;n[a+2]=z/l;}
    }
  }
  function join(ms){let p=[],n=[],i=[],s=[];for(const m of ms){let o=p.length/3;for(const x of m.p)p.push(x);for(const x of m.n)n.push(x);for(const x of m.i)i.push(x+o);for(const x of m.s)s.push(x);}if(p.length/3>=65536)throw Error('Fleet combined vertex limit');return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(i),s:new Uint8Array(s),nv:p.length/3};}
  const parts={};function install(){
    for(const [id,d] of Object.entries(D)){let hero=detail(id),a=bodyProfiles[id]?detail(id,2):hero,b=detail(id,1);parts[id]=hero;const prefix=MOTORS[id].ride?'ride_':'car_';KIT.m[prefix+id]=a.full;KIT.m[prefix+id+'1']=b.full;KIT.m['car_'+id]=a.full;KIT.m['car_'+id+'1']=b.full;CGEO[id]=[a.full,b.full].map(m=>fuse([{m,col:carCol}]));
      if(['dirt','atv','trike'].includes(d.kind)){
        const rider=newSlots(),x=d.kind==='trike'?-.35:0,y=d.kind==='trike'?.60:.89,z=d.kind==='trike'?.30:.20;
        rider[5].add('sph',x,y+.27,z-.08,.18,.32,.14,'#fff',{rx:.23});
        rider[3].add('sph',x,y+.63,z-.18,.13,.15,.13,'#fff');rider[1].box(x,y+.64,z-.293,.19,.065,.035,'#fff');
        for(const k of [-1,1]){rider[5].rod(V3(x+k*.14,y+.43,z-.10),V3(x+k*.23,y+.15,z-.45),.057,'#fff');rider[5].rod(V3(x+k*.10,y,z),V3(x+k*.22,y-.23,z-.20),.074,'#fff');rider[5].rod(V3(x+k*.22,y-.23,z-.20),V3(x+k*.25,y-.42,z+.03),.06,'#fff');}
        const m=pack([rider]);CGEO[id+'_traffic']=[a.full,b.full].map(q=>fuse([{m:q,col:carCol},{m,col:carCol}]));
      }}
  }
  function driving(id,col){const p=parts[id],root=new T3.Group(),mk=(m,at)=>{const g=fuse([{m,col:carCol,at}],{shared:false}),mesh=new T3.InstancedMesh(g,MAT.car,1);mesh.setMatrixAt(0,new T3.Matrix4());mesh.setColorAt(0,C(col||D[id].cols[0]));mesh.castShadow=true;return mesh;};root.add(mk(p.body));root.userData.pipes=p.pipes;root.userData.roadWheels=p.wheels.map(w=>{let pivot=new T3.Group(),spin=new T3.Group();pivot.position.set(w.x,w.y,w.z);spin.add(mk(w.m,[-w.x,-w.y,-w.z]));pivot.add(spin);root.add(pivot);return {...w,pivot,spin};});root.userData.legs=p.legs.map(w=>{let pivot=new T3.Group();pivot.position.set(w.x,w.y,w.z);pivot.add(mk(w.m,[-w.x,-w.y,-w.z]));root.add(pivot);return pivot;});return root;}
  // Older Blender cars arrive as a single mesh. Split just the index buffer on
  // first use, keeping all the parked cars and traffic on the original geometry.
  const splitCars = new WeakMap();
  // Rings of a wheel in slot 5, as shares of its radius: tread and inset disc, then the shoulders and dish of hq.py's wheel.
  const TYRE=[1,.74,.95,.7,.6,.1];
  function splitWheels(base, m) {
    // things.py and rides.py put the two edges of each tyre at y=0 in slot 5.
    // The matching top vertices give the actual diameter, including on trucks.
    const P=m.p, axles=new Map(), wheels=[];
    for(let i=0;i<m.nv;i++) {
      const x=P[i*3],z=P[i*3+2];
      if(m.s[i]!==5 || x<=0 || Math.abs(P[i*3+1])>.001) continue;
      if(!axles.has(z)) axles.set(z,new Set());
      axles.get(z).add(x);
    }
    if(axles.size<2) return;
    for(const [z,edges] of axles) {
      if(edges.size!==2) return;
      const [a,b]=edges, x=(a+b)/2;
      let y=0;
      for(let i=0;i<m.nv;i++) if(m.s[i]===5 && P[i*3]===a && P[i*3+2]===z) y=Math.max(y,P[i*3+1]/2);
      if(!y) return;
      for(const side of [-1,1]) wheels.push({x:x*side,y,z,front:z<0,index:[]});
    }
    // Take rims and hubs inside the tyre, and only the tyre and inset rings
    // from slot 5. Wheel arches, body trim and the taxi checks stay fixed.
    const owner=new Uint8Array(m.nv), body=[];
    wheels.forEach((w,j)=>{
      for(let i=0;i<m.nv;i++) {
        if(Math.abs(P[i*3]-w.x)>.18) continue;
        const r=Math.hypot(P[i*3+1]-w.y,P[i*3+2]-w.z), slot=m.s[i];
        if(slot===5 ? TYRE.some(k=>Math.abs(r-k*w.y)<.001) : (slot===3 || slot===7) && r<w.y) owner[i]=j+1;
      }
    });
    for(let i=0;i<m.i.length;i+=3) {
      const a=m.i[i],b=m.i[i+1],c=m.i[i+2],k=owner[a];
      (k && owner[b]===k && owner[c]===k ? wheels[k-1].index : body).push(a,b,c);
    }
    if(wheels.some(w=>!w.index.length)) return;
    const part=index=>{
      const g=new T3.BufferGeometry();
      Object.assign(g.attributes,base.attributes);
      g.userData.shared=true;
      return g.setIndex(index);
    };
    return {body:part(body),wheels:wheels.map(({index,...w})=>({...w,g:part(index)}))};
  }
  function rigKitCar(root,k) {
    const base=CGEO[k]?.[0], car=root.isInstancedMesh?root:root.children.find(c=>c.isInstancedMesh);
    if(!base || car?.geometry!==base || !KIT.m['car_'+k]) return;
    const parts=splitCars.get(base)||splitWheels(base,KIT.m['car_'+k]);
    if(!parts) return;
    splitCars.set(base,parts);
    car.geometry=parts.body;
    if(!base.boundingBox) base.computeBoundingBox();
    const tail=base.boundingBox.max.z, x=k==='coupe'?.5:k==='sport'||k==='hyper'?.16:.54;
    root.userData.pipes=[[-x,.32,tail],[x,.32,tail]];
    root.userData.roadWheels=parts.wheels.map(w=>{
      const pivot=new T3.Group(),spin=new T3.Group(),tyre=new T3.Mesh(w.g,MAT.car);
      pivot.position.set(w.x,w.y,w.z);tyre.position.copy(pivot.position).negate();
      tyre.castShadow=true;spin.add(tyre);pivot.add(spin);root.add(pivot);
      return {front:w.front,pivot,spin};
    });
  }
  // The first-person camera uses a separate unclipped cabin, with model-specific
  // dashboard architecture and a clear mounting surface for the existing radio.
  function roadCabin(id,d,col){
    const g=new GB(),root=new T3.Group(),suv=id==='trackhawk',c8=id==='corvette_c8',alt=id==='altima18',ch=id==='challenger20';
    const eye=d.eye||(suv?1.48:c8?.97:1.13),y=d.hood-eye,center=c8?.48:.53;
    const dark=d.dark||'#1b1d21',soft=d.soft||'#282b30',trim=d.trim||(alt?'#9ea5ac':suv?'#777c80':c8?'#677078':'#42464c'),seam='#555a60';
    // Upper dashboard pad, stepped passenger side, lower footwell and doors.
    g.box(.38,y-.13,-.96,1.66,.26,.51,dark,{rx:-.08});
    g.box(.38,y+.006,-1.09,1.65,.065,.38,soft,{rx:-.10});
    g.box(.38,y-.29,-.87,1.57,.17,.25,'#111317');
    g.box(.38,y-.20,-1.56,1.66,.065,1.12,col||d.cols[0],{rx:.025});
    g.box(.76,y-.09,-.665,.42,.045,.022,trim);
    for(const k of [-1,1]){let x=.38+k*.85;g.box(x,-.51,.04,.075,.29,1.42,soft);g.box(x-k*.034,-.41,-.03,.12,.065,.85,trim);g.box(x-k*.047,-.42,-.34,.035,.045,.14,dark);g.rod(V3(x,y+.025,-1.11),V3(.38+k*.65,.30,-.49),.034,dark);}
    if(!d.open)g.box(.38,.31,.15,1.34,.045,1.33,dark);g.box(.38,.19,-.70,.22,.075,.03,trim);
    // Gauge binnacle: circular pods in the muscle cars and Altima, digital cluster in the C8.
    g.box(0,y-.035,-.72,c8?.47:.43,.21,.10,dark);
    if(suv||c8)g.box(0,y-.04,-.659,.40,.145,.016,'#101722');
    for(const k of [-1,1]){
      g.add('cyl24',k*.108,y-.04,-.657,.082,.013,.082,trim,{rx:Math.PI/2});g.add('cyl24',k*.108,y-.04,-.642,.070,.012,.070,'#13191f',{rx:Math.PI/2});
      for(let j=0;j<9;j++){const t=-.75*Math.PI+j*1.5*Math.PI/8;g.box(k*.108+.058*Math.cos(t),y-.04+.058*Math.sin(t),-.634,.007,.013,.004,'#acb3bd',{rz:t-Math.PI/2});}
      const needle=new T3.Group(),ng=new GB();ng.rod(V3(),V3(.059,0,0),.0035,'#eb573b',{glow:.8});needle.add(ng.mesh(MAT.vc,false));needle.position.set(k*.108,y-.04,-.625);root.add(needle);(root.userData.needles||(root.userData.needles=[])).push(needle);
    }
    const wheel=new T3.Group(),wg=new GB();wg.add('torus',0,0,0,.17,.17,.14,dark);wg.box(0,-.018,0,.15,.11,.041,soft);
    for(const t of [0,Math.PI,Math.PI*1.5])wg.rod(V3(),V3(.15*Math.cos(t),.15*Math.sin(t),0),.022,trim);
    for(const k of [-1,1])wg.box(k*.088,.012,.018,.055,.039,.018,'#3c4149');
    wheel.add(wg.mesh(MAT.vc,false));wheel.position.set(0,y-.145,-.42);wheel.rotation.x=-.30;root.add(wheel);root.userData.fleetWheel=wheel;
    const vent=(x,Y,Z,W,H)=>{g.box(x,Y,Z,W,H,.04,trim);g.box(x,Y,Z+.026,W-.018,H-.014,.015,'#111418');for(let i=0;i<3;i++)g.box(x,Y-H*.26+i*H*.26,Z+.037,W-.033,.008,.008,'#51565b');};
    const radioY=c8?y+.065:suv?y-.07:alt?y-.09:y-.045,radioZ=-.68;
    // The same clickable radio is fitted in a different stack for every interior.
    g.box(center,radioY-.025,radioZ-.065,.46,.29,.14,dark);
    if(alt){vent(center-.11,radioY+.176,radioZ,.19,.074);vent(center+.11,radioY+.176,radioZ,.19,.074);g.box(center,radioY-.15,radioZ,.42,.064,.045,trim);}
    else if(suv){vent(center-.26,radioY+.01,radioZ,.085,.24);vent(center+.26,radioY+.01,radioZ,.085,.24);g.box(center,radioY-.18,radioZ,.42,.06,.05,trim);}
    else if(c8){vent(.83,y-.095,-.66,.30,.065);g.box(center,radioY-.01,radioZ-.07,.45,.23,.07,'#101418');g.box(.71,-.49,-.20,.12,.18,.84,soft,{rx:-.18});for(let i=0;i<9;i++)g.box(.71,-.38-i*.013,-.56+i*.071,.072,.022,.044,trim);}
    else {vent(center-.115,radioY+.149,radioZ,.20,.075);vent(center+.115,radioY+.149,radioZ,.20,.075);g.box(center,radioY-.155,radioZ,.42,.08,.05,trim);}
    vent(-.35,y-.09,-.69,.18,.075);if(!c8)vent(1.05,y-.09,-.69,.19,.075);
    for(const k of [-1,1]){g.add('cyl',center+k*.135,radioY-.152,radioZ+.038,.027,.024,.027,dark,{rx:Math.PI/2});}
    // Centre tunnel / gear selector; C8 has small buttons instead of a tall shifter.
    g.box(center,-.65,-.14,c8?.39:.31,.23,.90,soft);g.box(center,-.522,-.19,.21,.035,.36,trim);
    if(c8){for(let i=0;i<3;i++)g.box(center,-.492,-.31+i*.075,.103,.025,.042,dark);}
    else {g.box(center,-.45,-.31,.085,.13,.085,dark);g.box(center,-.38,-.31,.095,.07,.075,trim);}
    g.box(center,-.50,.24,.23,.09,.32,dark);g.box(center,-.45,.24,.21,.025,.29,soft);
    // Passenger seat and rear cabin remain visible in freelook.
    for(const x of [0,.76]){g.box(x,-.72,.32,.45,.15,.56,soft);g.box(x,-.45,.57,.45,.56,.17,soft,{rx:-.18});g.box(x,-.09,.63,.25,.20,.15,soft);g.box(x,-.48,.485,.29,.34,.028,ch?'#343237':seam,{rx:-.18});}
    root.userData.radioAnchor=[center,radioY,radioZ];root.add(g.mesh(MAT.vc,false));return root;
  }
  function cabin(id,col){if(bodyProfiles[id])return roadCabin(id,D[id],col);const d=D[id],g=new GB(),root=new T3.Group(),dark='#181a1f',trim='#818891',leather='#282a30',paint=col||d.cols[0],open=['trike','atv','dirt','horse'].includes(d.kind);
    if(d.kind==='horse'){g.add('sph',0,-.38,-.7,.19,.36,.28,paint,{rx:-.42});g.add('sph',0,-.23,-.95,.14,.16,.28,paint);for(const k of [-1,1]){g.add('ico',k*.105,-.06,-.80,.04,.13,.04,paint);g.rod(V3(k*.12,-.29,-.96),V3(k*.28,-.49,-.28),.014,'#33251b');}}
    else if(['atv','dirt'].includes(d.kind)){g.box(0,-.60,-.54,.27,.16,.47,paint);g.box(0,-.46,-.62,.17,.08,.13,dark);for(const k of [-1,1]){g.rod(V3(0,-.48,-.55),V3(k*.39,-.35,-.48),.027,trim);g.box(k*.39,-.35,-.48,.14,.055,.055,dark);g.sph(k*.33,-.35,-.46,.05,'#b98d70');}if(d.kind==='atv')for(const k of [-1,1])g.box(k*.43,-.82,-.74,.4,.13,.55,paint);}
    else{
      const eye=d.kind==='suv'?1.48:d.kind==='c8'?.97:1.13;const y=d.hood-eye;
      g.box(.38,y-.15,-.83,1.65,.27,.49,dark);g.box(.38,y-.025,-1.06,1.65,.07,.42,leather);g.box(.38,y-.16,-.60,1.57,.035,.026,trim);g.box(.38,y-.21,-1.56,1.65,.06,1.13,paint);
      g.box(.53,-.66,-.16,.32,.24,.94,leather);g.box(.53,-.51,-.20,.20,.04,.30,trim);g.box(.53,-.45,-.32,.075,.13,.085,dark);
      for(const k of [-1,1]){const x=.38+k*.85;g.box(x,-.51,.04,.07,.30,1.40,leather);if(!open)g.rod(V3(x,y,-1.06),V3(.38+k*.65,.29,-.49),.037,dark);}
      if(!open){g.box(.38,.31,.14,1.33,.045,1.34,dark);g.box(.38,.17,-.69,.22,.075,.03,trim);}
      const wheel=new T3.Group(),wg=new GB();wg.add('torus',0,0,0,.16,.16,.13,dark);wg.box(0,0,0,.14,.085,.035,leather);for(let i=0;i<3;i++){let t=i*TAU/3;wg.rod(V3(),V3(.14*Math.cos(t),.14*Math.sin(t),0),.022,trim);}wheel.add(wg.mesh(MAT.vc,false));wheel.position.set(0,y-.12,-.42);wheel.rotation.x=-.30;root.add(wheel);root.userData.fleetWheel=wheel;
      g.box(0,y-.04,-.70,.41,.17,.035,dark);for(const k of [-1,1]){g.add('cyl24',k*.10,y-.04,-.673,.072,.012,.072,trim,{rx:Math.PI/2});g.add('cyl24',k*.10,y-.04,-.663,.061,.012,.061,'#101316',{rx:Math.PI/2});let needle=new T3.Group(),ng=new GB();ng.rod(V3(),V3(.057,0,0),.004,'#e45036',{glow:.8});needle.add(ng.mesh(MAT.vc,false));needle.position.set(k*.10,y-.04,-.65);root.add(needle);(root.userData.needles||(root.userData.needles=[])).push(needle);}
      root.userData.radioAnchor=[.55,y+.06,-.70];
    }root.add(g.mesh(MAT.vc,false));return root;
  }
  return {D,install,detail,driving,cabin,roadCabin,rigKitCar};
})();
for(const [id,d] of Object.entries(RealFleet.D)){
  const ride=['dirt','horse'].includes(d.kind),small=d.kind==='atv',trike=d.kind==='trike',horse=d.kind==='horse';
  MOTORS[id]={n:d.name,s:d.short,k:id,t:['c8','suv'].includes(d.kind)?'l':'n',price:d.price,ride:ride?1:0,animal:horse,noRadio:ride||small,acc:d.acc,max:d.max,brk:d.brk,turn:d.turn,r:small?.64:ride?.46:d.w,eye:horse?1.93:ride?1.39:small?1.38:d.kind==='suv'?1.48:d.kind==='c8'?.97:1.13,L:d.L,slip:ride?.38:.45,tough:horse?1:small||ride?.65:1.3,cols:d.cols,say:horse?'A calm trail horse. Walk, trot and gallop; no motor required.':'Original '+d.short+' with its own handling profile.',road:d.mass?{mass:d.mass,torque:d.torque,red:d.red,wb:d.axle*2,radius:d.radius,drive:d.drive,grip:d.grip}:null,offroad:small,open:trike||small};
  K2M[id]=id;
}
{
  const bk=buildKit;buildKit=function(){bk();RealFleet.install();};
  const cp=cockpit;cockpit=function(t,c,M){return M&&RealFleet.D[M.k]?RealFleet.cabin(M.k,c):cp(t,c,M);};
  const on=Drive.on;Drive.on=function(type,x,z,h,o={}){
    on.call(this,type,x,z,h,o);
    const v=Game.veh;
    if(!v || v.m.userData.roadWheels) return;
    if(!RealFleet.D[v.mot]) {
      if(v.type==='car') RealFleet.rigKitCar(v.m,v.K?.k || (o.share?'hatch':'sedan'));
      return;
    }
    const old=v.m,parent=old.parent,m=RealFleet.driving(v.mot,v.col);
    m.position.copy(old.position);m.rotation.copy(old.rotation);disposeTree(old);parent.add(m);v.m=m;
  };
  const up=Drive.update;Drive.update=function(dt){
    const before=Game.veh,isDirt=before&&RealFleet.D[before.mot]?.kind==='dirt';
    if(isDirt&&!before.dirtAir){const y=groundY(Game.P.x,Game.P.z,Game.P.y);before.dirtAir={y,support:y,vy:0,grounded:true,forward:0,airTime:0,heave:0};}
    up.call(this,dt);const v=Game.veh;if(!v||!RealFleet.D[v.mot])return;const d=RealFleet.D[v.mot];if(v.c.userData.fleetWheel)v.c.userData.fleetWheel.rotation.z=-(v.st||0)*.95;if(v.c.userData.needles){v.c.userData.needles[0].rotation.z=-2.3+clamp(Math.abs(v.v)/v.K.max)*4.6;v.c.userData.needles[1].rotation.z=-2.3+clamp(v.rpm/(v.rd?.p.red||7000)||0)*4.6;}
    if(isDirt&&before===v&&dt>0){const P=Game.P,a=v.dirtAir,ground=groundY(P.x,P.z,P.y);a.forward=v.v;RoadDrive.vertical(a,ground,Math.min(dt,.08));const delta=a.y-P.y;P.y=a.y;v.m.position.y+=delta;v.airborne=!a.grounded;if(!Game.save.chase)W.cam.position.y+=delta;else W.cam.position.y+=delta*.6;if(a.landing>5)Snd.play('step');}
    if(v.type==='bike'&&!v.K.animal){for(const w of v.m.userData.roadWheels){w.pivot.rotation.y=w.front?(v.st||0)*.28:0;w.spin.rotation.x=-(v.d||0)/d.radius;}}
    if(v.K.animal){const phase=(v.d||0)*5,amp=clamp(Math.abs(v.v)/4)*.60;v.m.rotation.z=0;v.m.userData.legs.forEach((l,i)=>l.rotation.x=Math.sin(phase+((i===0||i===3)?0:Math.PI))*amp);v.c.position.y=Math.sin(phase*2)*amp*.04;v.hoof=(v.hoof||0)-dt;if(Math.abs(v.v)>1&&v.hoof<=0){Snd.play('step');v.hoof=.45-clamp(Math.abs(v.v)/11)*.26;}}
  };
  const two=Cut.two;Cut.two=function(v){return !v?.K?.animal&&two.call(this,v);};
  const stocks={blvd:['altima18','charger20','raptor700','crf450','bandit'],pike:['altima18','challenger20','trx450','yz450','ridge'],snyder:['altima18','charger20','challenger20','slingshot','stoga'],atelier:['corvette_c8','trackhawk','challenger20','slingshot','comet']};
  for(const dealer of DEALERS)if(stocks[dealer.id])dealer.stock=stocks[dealer.id];
  // Seed free-to-mount horses on ordinary local streets in the North Philly map.
  const places=initPlaces;initPlaces=function(){places();for(const [la,lo,col] of [[39.987,-75.176,'#805033'],[39.989,-75.156,'#51352b'],[39.977,-75.167,'#a48a6e'],[39.998,-75.164,'#805033']]){const [x,z]=geoXZ(la,lo),q=roadAt(x,z,80);if(!q||!q.r.c||q.r.c>4)continue;const s=clamp(q.s,0,q.r.len),p=q.r.pos(s,q.sd*(q.r.w-1.05));if(SHARES.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<8))continue;SHARES.push({x:p.x,z:p.z,h:q.r.ang(s)+(q.sd>0?0:Math.PI),mot:'horse',col,paid:1});CARKEEP.push(p);}};
  if(typeof DevUI!=='undefined'){const base=DevUI.places;DevUI.places=function(){const list=base.call(this).slice();SHARES.filter(c=>c.mot==='horse'&&!c.taken).forEach((c,i)=>list.push({c:'Finds',n:'North Philly horse '+(i+1),s:'Rideable horse',x:c.x+2,z:c.z,f:'north philadelphia horse riding mount'}));return list;};}
}
