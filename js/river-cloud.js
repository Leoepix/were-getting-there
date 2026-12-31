/* Rolling smoke lobes for the two skyline shots. The cap curls out and
   under as the column climbs. All the smoke uses one instanced draw. */
'use strict';
const RiverCloud = (() => {
  function turbulence() {
    const size = 48, bytes = new Uint8Array(size ** 3), rng = new RNG(2306);
    for (let i = 0; i < bytes.length; i++) bytes[i] = rng.i(0, 255);
    const tex = new T3.Data3DTexture(bytes, size, size, size);
    tex.format = T3.RedFormat;
    tex.minFilter = tex.magFilter = T3.LinearFilter;
    tex.wrapR = tex.wrapS = tex.wrapT = T3.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }
  function smokeMaterial() {
    const mat = new T3.ShaderMaterial({
      uniforms: { noise3: { value: turbulence() }, clock: { value: 0 } },
      vertexShader: `
        precision highp sampler3D;
        uniform sampler3D noise3;
        uniform float clock;
        varying vec3 flow, n, shade;
        void main() {
          shade = instanceColor;
          flow = position * .079 + vec3(shade.b, -.021 * clock, .008 * clock + shade.b * .31);
          float r = .92 + texture(noise3, flow).r * .25 + .089 * texture(noise3, flow * 2.8).r;
          vec4 p = instanceMatrix * vec4(position * r, 1.);
          n = normalize(mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * modelViewMatrix * p;
        }`,
      fragmentShader: `
        precision highp sampler3D;
        uniform sampler3D noise3;
        varying vec3 flow, n, shade;
        void main() {
          vec3 p = flow * 1.42;
          float a = texture(noise3,p).r * .43 + texture(noise3,p * 2.23).r * .27
                  + texture(noise3,p * 5.21).r * .18 + texture(noise3,p * 10.6).r * .12;
          vec3 axis = normalize(n);
          float sun = dot(axis,vec3(-.56,.8,.21)) * .5 + .5;
          float light = clamp(.62 * sun + 1.5 * (a - .36), 0., 1.);
          vec3 ash = mix(vec3(.018,.013,.023),vec3(.43,.34,.31), light * light) * shade.g;
          float heat = clamp(shade.r + (a - .51) * 2.25 - .16 * axis.y, 0., 1.5);
          vec3 fire = vec3(2.35,.19,.008) * heat * heat + vec3(1.6,1.12,.36) * pow(heat,5.);
          gl_FragColor = vec4(ash + fire,1.);
        }`
    });
    mat.userData.own = true;
    return mat;
  }
  function ring(root, color, opacity) {
    const mat = new T3.MeshBasicMaterial({ color, transparent:true, opacity, depthWrite:false, fog:false });
    mat.userData.own = true;
    const m = new T3.Mesh(new T3.TorusGeometry(1,.032,8,96), mat);
    m.rotation.x = Math.PI / 2;
    root.add(m);
    return m;
  }
  function make(parent, point, scale = 1) {
    const root = new T3.Group(); parent.add(root); root.position.copy(point); root.scale.setScalar(scale);
    const smoke = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 4), smokeMaterial(), 420);
    smoke.frustumCulled = false; smoke.instanceMatrix.setUsage(T3.DynamicDrawUsage);
    root.add(smoke);
    const shock = ring(root, '#fff0c7', .88), collar = ring(root, '#fff9dc', .68);
    const mat = new T3.Matrix4(), color = new T3.Color(), turn = new T3.Quaternion();
    const axis = V3(), loc = V3(), stretch = V3();
    const rng = new RNG(811), seeds = Array.from({ length: 420 }, () => [rng.f(),rng.f(),rng.f(),rng.f()]);
    const puff = (x,y,z,r,sy,heat,tint,yaw = 0,spin = 0) => {
      const i = smoke.count++;
      turn.setFromAxisAngle(axis.set(Math.sin(yaw),0,-Math.cos(yaw)),spin);
      mat.compose(loc.set(x,y,z),turn,stretch.set(r,r*sy,r));
      smoke.setMatrixAt(i,mat);
      smoke.setColorAt(i,color.setRGB(heat,tint,seeds[i][2]));
    };
    function update(t) {
      root.visible = t >= 0;
      if (!root.visible) return;
      smoke.count = 0;
      smoke.material.uniforms.clock.value = t;
      const grow = 1 - Math.exp(-t * 1.65), rise = 1 - Math.exp(-t * .36);
      const height = 8 + 52 * grow + 142 * rise, width = 72 * grow + 51 * rise;
      const cool = smooth(.9, 7.8, t), swell = 1 - Math.exp(-t * 2.7);
      // A short-lived white core inside the fireball.
      puff(0, height*.76, 0, Math.max(.1, width * (.69 - .62 * smooth(1.1,3.6,t))), 1.1, 1.94 - 2*cool, .35);
      for (let i=0; i<96; i++) {
        const [u,v,w,f] = seeds[i], a = i * 2.39996, h = i / 96;
        const r = (5 + 16 * Math.pow(h, 4) + 10 * (1-h)**4 + u*13) * grow;
        const d = (w * 12 + h*h*16) * grow;
        puff(Math.cos(a)*d, h*height, Math.sin(a)*d, r, 1.38, .83 - cool*.91 + v*.21, .63+f*.51, a, h * -2);
      }
      // Uneven toroidal curls around a broad, rising dome.
      for (let i=0; i<169; i++) {
        const [u,v,w,f] = seeds[96+i], a = i*2.39996 + t*.022;
        const curl = t * (.48 + .18*u) + v*TAU, inner = i < 46;
        const d = width * (inner ? u*.44 : .64 + .125*Math.cos(curl) + .16*w);
        const y = height + width * (inner ? .12 : .02 + .103*Math.sin(curl) - .08*w);
        const r = width * (inner ? .39 : .143 + f*.17);
        const heat = 1.25 - 1.47*cool - .34*Math.sin(curl) - (inner ? .43 : .22*u);
        puff(Math.cos(a)*d, y, Math.sin(a)*d, r, inner ? .76 : .91, heat, .72 + .45*w, a, curl);
      }
      // Ground surge with a hotter inner skirt and a thinner leading edge.
      for (let i=0;i<144;i++) {
        const [u,v,w,f] = seeds[265+i], a = i * 2.39996, edge = i > 75;
        const d = (edge ? 120*swell + t*19 : 20*grow + w*width*.66);
        const r = (edge ? 7 + v*19 : 14 + u*22) * grow;
        puff(Math.cos(a)*d, r*.42, Math.sin(a)*d, r, edge ? .53 : .85,
          (edge ? .25 : .78) - cool*.93, .75 + f, a, t*.29);
      }
      smoke.instanceMatrix.needsUpdate = smoke.instanceColor.needsUpdate = true;
      shock.scale.set(1,1,.22).multiplyScalar(12 + 149*t);
      shock.position.y = 7; shock.material.opacity = .88*(1-smooth(.4,2.65,t));
      collar.scale.set(1,1,.42).multiplyScalar((28 + 15*t)*grow);
      collar.position.y = height*.58;
      collar.material.opacity = .6*smooth(.4,1.7,t)*(1-smooth(2,6.8,t));
    }
    update(0);
    return { root, update, release() { smoke.material.uniforms.noise3.value.dispose(); } };
  }
  return { make, smokeMaterial };
})();
