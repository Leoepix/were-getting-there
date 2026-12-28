/* every solid thing in the world against every road and railway */
const seen=new Set(),bad={},ex={};let n=0,tiles=0;const t0=performance.now();for(const T of [...Tiles.values()]){}
const test=c=>{if(seen.has(c))return;seen.add(c);n++;if(['car','rail','cut','share','near'].includes(c.tag))return;let hit=null;for(const [u,v] of [[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1],[1,0],[-1,0]]){const a=u*c.w,b=v*c.d,x=c.x+a*c.c+b*c.s,z=c.z-a*c.s+b*c.c;const q=inTheWay(x,z,-.15,-.9);if(q){hit=q;break}}if(!hit)return;const y=hit.kd?0:0;const k=c.tag+(hit.stops||hit.st?' track':' road');bad[k]=(bad[k]||0)+1;(ex[k]=ex[k]||[]);if(ex[k].length<14)ex[k].push([hit.n||hit.id,(c.x|0)+','+(c.z|0),'w'+c.w.toFixed(1)+' d'+c.d.toFixed(1),LLof(c.x,c.z).map(v=>v.toFixed(4))].join(' '))};
for(const a of COL.values())a.forEach(test);const stat=n;
for(const [k] of TR){const i=Math.floor((k+2048)/4096),j=k-i*4096;if(Tiles.has(k))continue;if(performance.now()-t0>70000)break;const T=planTile(i,j);tiles++;(T.colO||[]).forEach(test);(T.colO||[]).forEach(rmCol)}
return JSON.stringify({stat,n,tiles,bad,ex,ms:performance.now()-t0|0},null,1)
