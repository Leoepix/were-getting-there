/* A separate, stylized Moscow skyline for the final shot. Everything is
   local to this set, including the light, sky and river. */
'use strict';
const RiverSkyline = (() => {
  function stage() {
    const scene = new T3.Scene();
    scene.add(new T3.HemisphereLight('#ffdab2','#555582',1.25));
    const rim = new T3.DirectionalLight('#ffcc97',2.4);
    rim.position.set(-110,90,-70); scene.add(rim);
    return scene;
  }
  function sky(scene, space) {
    const material = new T3.ShaderMaterial({
      side: T3.BackSide, depthWrite: false,
      uniforms: { space: { value: space }, time: { value: 0 }, burst: { value: 0 } },
      vertexShader: `
        varying vec3 viewRay;
        void main() {
          viewRay = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position,1.);
        }`,
      fragmentShader: `
        varying vec3 viewRay;
        uniform bool space;
        uniform float time, burst;
        float hash(vec2 p) { return fract(sin(dot(p,vec2(45.29,88.17)))*21911.721); }
        float cloud(vec2 p) {
          vec2 a=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
        }
        void main() {
          vec3 v=normalize(viewRay);
          float h=v.y+(space ? .18+v.x*v.x*.21 : 0.);
          vec3 col;
          if(space){
            col=mix(vec3(.013,.11,.3),vec3(.0008,.003,.014),smoothstep(-.02,.26,h));
            col+=step(.997,hash(floor(v.xy*460.))) * smoothstep(.04,.18,h) * .8;
            if(h<0.){
              vec2 p=vec2(v.x+time*.12,h*2.)*7.;
              float f=cloud(p)*.43+cloud(p*3.1)*.31+cloud(p*8.2)*.17+cloud(p*23.)*.09;
              col=mix(vec3(.008,.054,.14),vec3(.65,.81,.93),smoothstep(.39,.78,f));
            }
            col+=vec3(.34,.67,1.)*exp(-abs(h)*67.);
          } else {
            col=mix(vec3(1.18,.37,.13),vec3(.22,.123,.247),smoothstep(-.02,.19,h));
            col=mix(col,vec3(.012,.021,.081),smoothstep(.13,.58,h));
            vec2 p=v.xy*vec2(5.,29.)+vec2(0.,time*.009);
            col+=vec3(.28,.095,.053)*smoothstep(.44,.77,cloud(p)*.63+cloud(p*3.)*.37);
            col+=vec3(1.,.37,.11)*burst*exp(-abs(h)*3.);
          }
          gl_FragColor=vec4(col,1.);
        }`
    });
    material.userData.own = true;
    const m = new T3.Mesh(new T3.SphereGeometry(2200, 32, 16), material);
    m.frustumCulled = false; m.renderOrder = -20; scene.add(m);
    return material.uniforms;
  }
  function city(scene) {
    const rng = new RNG(5502), g = new GB(), brick = '#994532', gold = '#f3b94c', trim = '#ebc59c';
    const gl = { glow: 1.9 };
    g.box(0,-4,-180,1800,8,660,'#382c38');
    for (let row = 0; row < 10; row++) for (let j = -25; j <= 25; j++) {
      const x = j * 19 + rng.r(-6,6), z = 109 - row*29;
      if (row < 2 && Math.abs(x) < 156) continue;
      const w = rng.r(11,18), h = rng.r(12,41) + (row > 5 && rng.chance(.24) ? 38 : 0);
      g.bx(x,0,z,w,h,18,rng.pick(['#443e50','#6d5256','#815553','#4a4859']));
      g.bx(x,h,z,w+1,.94,19,'#292538');
      for (let k=0; k<3; k++) for (let y=4; y<h-1; y+=4.2) {
        if (rng.chance(.63)) g.box(x+(k-1)*w*.29,y,z+9.1,w*.18,1.18,.23,rng.pick(['#f49d42','#f3d187','#bcc3dc']),gl);
      }
    }
    // Riverside wall with stepped towers, clocks, arches and spires.
    g.bx(0,0,141,460,11,6,brick);
    for (let j=-74;j<=74;j++) g.box(j*3,11.7,141,1.8,2.2,6,brick);
    for (const x of [-175,-118,-49,42,119,185]) {
      const h = x === -118 ? 44 : 24;
      g.bx(x,0,144,16,h,16,brick);
      for (const y of [h-9,h,h+3]) g.box(x,y,144,17,1,17,trim);
      g.bx(x,h,144,13,6,13,brick);
      g.pyr(x,h+6,144,7.8,h*.72,'#18575a');
      g.cyl(x,h*1.72+6,144,.29,4,gold); g.sph(x,h*1.72+10,144,.87,gold,gl);
      for (let i=-2;i<=2;i++) g.box(x+i*2.42,h-5,152.15,1.02,4.4,.33,'#f2ad53',gl);
      if (h>30) {
        g.add('cyl24',x,h-14,152.51,4,.48,4,'#282332',{rx:Math.PI/2});
        g.add('torusT',x,h-14,152.86,4,4,2,gold,gl);
        g.box(x,h-12.5,153,.25,3,.25,gold,gl);
        g.box(x+1,h-14.5,153,2.5,.3,.24,gold,{rz:-.4,glow:2});
      }
    }
    const dome = (x,z,h,r,c) => {
      g.cyl(x,0,z,r*.94,h,brick,{hi:1});
      for (const y of [h-9,h-4,h]) g.cyl(x,y,z,r*1.09,1.25,trim,{hi:1});
      for (let i=0;i<12;i++) {
        const a=i*TAU/12;
        g.cyl(x+r*.91*Math.sin(a),h-8,z+r*.91*Math.cos(a),.64,6,trim);
      }
      const profile = [[0,.78],[.42,1.1],[.83,1.16],[1.18,1],[1.6,.54],[1.99,.15],[2.41,.035]];
      const vertex = (i,j) => {
        const [y,w] = profile[j], a=i*TAU/24 + y*.57;
        return [x+r*w*Math.cos(a),h+r*y,z+r*w*Math.sin(a)];
      };
      for (let j=1;j<profile.length;j++) for (let i=0;i<24;i++)
        g.quad(vertex(i,j-1),vertex(i,j),vertex(i+1,j),vertex(i+1,j-1), i%3 === 0 ? gold : c, .19);
      g.cyl(x,h+r*2.24,z,.21,5,gold,gl);
      g.box(x,h+r*2.24+3,z,3,.3,.3,gold,gl);
    };
    for (const [x,z,h,r,c] of [[-92,95,35,7,'#3e999a'],[-71,96,49,8,'#367363'],[-54,85,32,6,brick],
      [90,92,38,7,'#64a167'],[109,93,49,9,gold],[128,99,33,6,'#4379b7'],[145,107,26,5,brick]]) dome(x,z,h,r,c);
    for (let x=-270;x<=270;x+=9) {
      g.cyl(x,0,149,.19,4,'#3a3141');
      g.sph(x,4,149,.51,'#ffbc68',{glow:4});
    }
    g.box(0,-.36,150,950,.88,7,'#3d3241');
    const buildings = g.mesh(MAT.vc,false);
    scene.add(buildings);
    // The lights go out from the centre toward the riverbanks. Keep the
    // distant outskirts illuminated behind the silhouettes.
    const {position,glow} = buildings.geometry.attributes;
    const zones = Array.from({length:5}, () => []);
    for (let i=0; i<glow.count; i++) if (glow.getX(i)>0) {
      const radius = Math.hypot(position.getX(i),position.getZ(i));
      zones[Math.floor(radius/62)]?.push(i);
    }
    let dark = 0;
    function blackout(t) {
      while (dark < zones.length && t > (dark+1)*.32) {
        for (const i of zones[dark++]) glow.setX(i,0);
        glow.needsUpdate = true;
      }
      mat.uniforms.lamps.value = 1 - .96*smooth(.64,1.7,t);
    }
    const mat = new T3.ShaderMaterial({
      uniforms: { time:{ value:0 }, burst:{ value:0 }, lamps:{ value:1 } },
      vertexShader: `varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `
        uniform float time, burst, lamps;
        varying vec3 p;
        void main(){
          float h=sin(p.z*2.21+sin(p.x*1.2+time)*1.5)+cos(p.z*5.1-time*1.1+p.x*.21);
          float shimmer=pow(max(0.,sin(p.x*.73+h*2.)),7.)*exp(-(p.z-150.)*.022);
          float fire=exp(-abs(p.x)*.021)*burst*(.67+.19*h);
          gl_FragColor=vec4(vec3(.041,.043,.085)+vec3(1.,.38,.075)*(fire+lamps*shimmer),1.);
        }`
    });
    mat.userData.own = true;
    const water = new T3.PlaneGeometry(1800,900).rotateX(-Math.PI/2).translate(0,0,600);
    scene.add(new T3.Mesh(water,mat));
    const flash = new T3.PointLight('#ff8137',0,530,1.6);
    flash.position.set(0,79,42); scene.add(flash);
    return { water:mat.uniforms, flash, blackout };
  }
  return { stage, sky, city };
})();
