import * as THREE from 'three';

// Everything that falls, bursts or flies over the drive. Positions are worked
// out in vertex shaders from one clock, so a snowstorm costs a single draw.
// Settled snow, wet roads and grey light live in surface.js.

const WRAP = `
  uniform vec3 uEye,uBox,uWind; uniform float uClock,uAmount;
  // A box of air that follows the camera. Particles keep their place in the
  // world and re-enter on the far side, so the car drives through the fall.
  vec3 around(vec3 p){ return mod(p-uEye+uBox*.5,uBox)-uBox*.5+uEye; }
  float rim(vec3 p){ vec3 e=abs(p-uEye)/uBox*2.; return 1.-smoothstep(.72,1.,max(e.x,max(e.y,e.z))); }`;

const additive = {transparent:true, depthWrite:false, toneMapped:false, blending:THREE.AdditiveBlending};
const FIRE = [0xffa51f,0xff2f4f,0x18d8a8,0x4c80ff,0xff45c4,0xffd98a,0x6fe83c];

export function createWeather({scene,camera,surface,lite,reduced,tex,addSolid,sfx}){
  const clock = {value:0}, eye = {value:new THREE.Vector3()};
  const air = {uEye:eye, uClock:clock, uAmount:{value:0}};
  let sky = {}, name = 'clear', fall = 0, rain = 0;

  /* ---------- snow, and Holi powder ---------- */
  function scattered(n){
    const seeds = new Float32Array(n*4);
    for (let i=0;i<seeds.length;i++) seeds[i] = Math.random();
    return seeds;
  }
  const flakes = (() => {
    const n = lite ? 1500 : 4400, g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
    g.setAttribute('seed',new THREE.BufferAttribute(scattered(n),4));
    const m = new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, toneMapped:false,
      uniforms:{...air, uAmount:{value:0}, uBox:{value:new THREE.Vector3(58,26,58)}, uWind:{value:new THREE.Vector3(1.5,0,.7)},
        uScale:{value:700}, uPowder:{value:0}, uLight:{value:new THREE.Color(0xffffff)}},
      vertexShader:`attribute vec4 seed; uniform float uScale,uPowder; varying vec4 vInk; ${WRAP}
        void main(){
          float fall=mix(2.2+2.4*seed.w,.55+.5*seed.w,uPowder), t=uClock;
          vec3 p=seed.xyz*uBox+uWind*t*(.7+.6*seed.w);
          p.y-=fall*t;
          p.xz+=vec2(sin(t*(.7+seed.w)+seed.x*40.),cos(t*(.6+seed.w*.8)+seed.z*40.))*(.35+.5*seed.y);
          p=around(p);
          vec4 mv=viewMatrix*vec4(p,1.);
          float d=-mv.z;
          vInk=vec4(1.,1.,1.,rim(p)*smoothstep(1.2,4.,d)*step(.05,p.y)*step(seed.w,uAmount));
          if(uPowder>.5){
            float k=fract(seed.x*7.)*5.;
            vInk.rgb=k<1. ? vec3(1.,.16,.42) : k<2. ? vec3(1.,.72,.05) : k<3. ? vec3(.10,.74,.45) : k<4. ? vec3(.16,.44,1.) : vec3(.66,.22,.95);
            vInk.a*=.62;
          }
          gl_Position=projectionMatrix*mv;
          gl_PointSize=vInk.a>.003 ? min((.12+.17*seed.y*seed.y+uPowder*.16)*uScale/max(d,.5),lowp_cap) : 0.;
        }`.replace('lowp_cap',lite ? '26.' : '42.'),
      fragmentShader:`uniform vec3 uLight; varying vec4 vInk;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float a=vInk.a*(1.-smoothstep(.45,1.,r));
          if(a<.01) discard;
          gl_FragColor=vec4(vInk.rgb*uLight,a*.95);
          #include <colorspace_fragment>
        }`
    });
    const o = new THREE.Points(g,m); o.frustumCulled = false; o.visible = false; o.renderOrder = 6; o.layers.set(1); scene.add(o);
    return o;
  })();

  /* ---------- rain: thin streaks along the falling direction ---------- */
  const drops = (() => {
    const n = lite ? 650 : 1900, g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0, 1,0,0, 1,1,0, -1,1,0]),3));
    g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(scattered(n),4));
    g.instanceCount = n;
    const m = new THREE.ShaderMaterial({
      transparent:true, depthWrite:false, toneMapped:false, side:THREE.DoubleSide,
      uniforms:{...air, uAmount:{value:0}, uBox:{value:new THREE.Vector3(48,24,48)}, uWind:{value:new THREE.Vector3(4.5,0,1.8)}, uLight:{value:new THREE.Color(0xffffff)}},
      vertexShader:`attribute vec4 seed; varying float vA; varying vec2 vAt; ${WRAP}
        void main(){
          float speed=23.+9.*seed.w; vec3 v=vec3(uWind.x,-speed,uWind.z);
          vec3 p=around(seed.xyz*uBox+v*uClock);
          vec3 along=normalize(v), see=p-cameraPosition; float d=length(see);
          vec3 side=normalize(cross(along,see));
          vA=rim(p)*smoothstep(1.,3.5,d)*step(seed.w,uAmount)*step(.0,p.y);
          vAt=position.xy;
          p+=side*position.x*max(.011,d*.0011)-along*position.y*(.75+.6*seed.y);
          gl_Position=vA>.003 ? projectionMatrix*viewMatrix*vec4(p,1.) : vec4(2.,2.,2.,1.);
        }`,
      fragmentShader:`uniform vec3 uLight; varying float vA; varying vec2 vAt;
        void main(){
          float a=vA*(1.-abs(vAt.x))*(1.-vAt.y)*.8;
          gl_FragColor=vec4(uLight,a);
          #include <colorspace_fragment>
        }`
    });
    const o = new THREE.Mesh(g,m); o.frustumCulled = false; o.visible = false; o.renderOrder = 6; o.layers.set(1); scene.add(o);
    return o;
  })();
  // The lake's mirror camera stays on layer 0 and skips the falling layer.
  camera.layers.enable(1);

  /* ---------- sky shots ---------- */
  const SHELLS = lite ? 6 : 10, STARS = lite ? 70 : 120, TAIL = lite ? 4 : 7;
  const from = Array.from({length:SHELLS},() => new THREE.Vector4(0,-99,0,-99));
  const tint = Array.from({length:SHELLS},() => new THREE.Vector4(1,1,1,0));
  const fire = (() => {
    const n = SHELLS*STARS*TAIL, g = new THREE.BufferGeometry(), dir = new Float32Array(n*4), id = new Float32Array(n*2);
    for (let s=0,i=0;s<SHELLS;s++) for (let k=0;k<STARS;k++){
      // Golden-angle points give every burst an even, round shell.
      const y = 1-2*(k+.5)/STARS, r = Math.sqrt(1-y*y), a = k*2.39996, luck = Math.random();
      // Every star drags a short tail: the same path, a moment earlier.
      for (let q=0;q<TAIL;q++,i++){ dir.set([Math.cos(a)*r,y,Math.sin(a)*r,luck],i*4); id.set([s,q/TAIL],i*2); }
    }
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
    g.setAttribute('dir',new THREE.BufferAttribute(dir,4)); g.setAttribute('shell',new THREE.BufferAttribute(id,2));
    const m = new THREE.ShaderMaterial({...additive,
      uniforms:{uClock:clock, uScale:flakes.material.uniforms.uScale, uFrom:{value:from}, uTint:{value:tint}},
      vertexShader:`attribute vec4 dir; attribute vec2 shell; uniform float uClock,uScale; uniform vec4 uFrom[${SHELLS}],uTint[${SHELLS}]; varying vec4 vInk; varying float vCore;
        const float RISE=1.15;
        void main(){
          int i=int(shell.x+.5); float old=shell.y; vec4 at=uFrom[i], ink=uTint[i];
          float t=uClock-at.w; vec3 p=at.xyz; float a=0., big=1.;
          if(t>0.&&t<RISE){
            // The first stars draw the climbing tail.
            float k=clamp(t/RISE-(dir.w+old*.1)*.2,0.,1.); float up=1.-(1.-k)*(1.-k);
            p.y=mix(2.,at.y,up); p.x+=sin(k*7.+shell.x)*.35;
            a=step(dir.w,.22)*(1.-dir.w*3.6)*.9; big=.7; ink.rgb=vec3(1.,.78,.42);
          } else if(t>=RISE){
            float lag=old*(ink.a>2.5 ? .62 : .34), b=max(0.,t-RISE-lag), kind=ink.a, life=(kind>2.5 ? 3.4 : 2.2+.5*dir.w)-lag*.4;
            vec3 d=dir.xyz;
            if(kind>.5&&kind<1.5) d=normalize(vec3(d.x,d.y*.10,d.z)+vec3(0.,d.x*.55,0.));       // a tilted ring
            if(kind>1.5&&kind<2.5) d*=(mod(floor(dir.w*20.),2.)<.5 ? .52 : 1.);                  // a shell inside a shell
            float reach=19.+6.*fract(shell.x*.37);
            p+=d*reach*(1.-exp(-2.5*b))*(kind>2.5 ? .8 : 1.);
            p.y-=(kind>2.5 ? 2.3 : 1.25)*b*b;
            a=(1.-smoothstep(life*.45,life,b));
            a*=mix(1.,.55+.45*sin(uClock*24.+dir.w*60.),smoothstep(.8,1.6,b));
            a*=(1.-old)*(1.-old*.4); big=(1.5-.5*smoothstep(0.,.5,b))*(1.-.45*old);
            ink.rgb=mix(vec3(1.),ink.rgb,smoothstep(.0,.14,b)*(.94+.06*old));
            if(kind>1.5&&kind<2.5&&mod(floor(dir.w*20.),2.)<.5) ink.rgb=vec3(1.,.86,.5);
          }
          // The first star is the flash at the heart of the burst.
          float core=0.;
          if(t>=RISE&&dir.y>1.-2./float(${STARS})&&old<.01){ core=1.; p=at.xyz; a=exp(-(t-RISE)*5.5)*.85; ink.rgb=uTint[i].rgb*.6+.4; }
          vec4 mv=viewMatrix*vec4(p,1.);
          vInk=vec4(ink.rgb*(core>.5 ? 1.3 : .92),a); vCore=core;
          gl_Position=projectionMatrix*mv;
          gl_PointSize=a>.004 ? clamp((core>.5 ? 22. : 1.35*big)*uScale/max(-mv.z,1.),2.5,core>.5 ? 220. : 40.) : 0.;
        }`,
      fragmentShader:`varying vec4 vInk; varying float vCore;
        void main(){
          float r=length(gl_PointCoord-.5)*2.; if(r>1.||vInk.a<.004) discard;
          float a=vCore>.5 ? vInk.a*(1.-r)*(1.-r)*.8 : vInk.a*(smoothstep(.62,.05,r)+.45*(1.-r)*(1.-r));
          gl_FragColor=vec4(vInk.rgb,a);
          #include <colorspace_fragment>
        }`
    });
    const o = new THREE.Points(g,m); o.frustumCulled = false; o.visible = false; o.renderOrder = 5; scene.add(o);
    return o;
  })();
  const ahead = new THREE.Vector3(), glow = new THREE.Color();
  const pending = [];
  let next = 0, slot = 0, salvo = 0;
  function launch(delay = 0){
    camera.getWorldDirection(ahead);
    const yaw = Math.atan2(ahead.x,ahead.z)+(Math.random()-.5)*(camera.aspect<.85 ? .55 : 1.25), far = 84+Math.random()*44;
    const i = slot = (slot+1)%SHELLS, c = glow.setHex(FIRE[Math.random()*FIRE.length|0]);
    const kind = [0,0,1,2,2,3][Math.random()*6|0]; if (kind===3) c.setHex(0xffb84a);
    from[i].set(eye.value.x+Math.sin(yaw)*far,9+far*(.12+Math.random()*.12),eye.value.z+Math.cos(yaw)*far,clock.value+delay);
    tint[i].set(c.r,c.g,c.b,kind);
    pending.push({at:clock.value+delay+1.15,color:c.clone(),pan:THREE.MathUtils.clamp((yaw-Math.atan2(ahead.x,ahead.z))*1.4,-1,1)});
  }

  /* ---------- kites for Makar Sankranti ---------- */
  const KITES = lite ? 14 : 26;
  const kites = (() => {
    const g = new THREE.BufferGeometry(), v = [[0,1,0],[-.72,.12,0],[0,-1,0],[.72,.12,0],[0,-1,0],[-.09,-1.5,.05],[.09,-1.5,.05],[-.3,-1.9,0],[.28,-1.85,.1]];
    const faces = [0,1,2, 0,2,3, 4,5,6, 5,7,8, 5,8,6], p = [], c = [];
    faces.forEach((k,i) => { p.push(...v[k]); const s = i<3 ? 1 : i<6 ? .74 : .92; c.push(s,s,s); });
    g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    const o = new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false,fog:false}),KITES);
    const paint = [0xff4d4d,0xffc233,0x25b7a4,0xff5fa8,0x3f7cff,0xfff0cf,0xff8a2a];
    for (let i=0;i<KITES;i++) o.setColorAt(i,new THREE.Color(paint[i%paint.length]));
    o.frustumCulled = false; o.visible = false; scene.add(o); return o;
  })();
  const mover = new THREE.Object3D();
  // Kites wrap around the car like the snow does, and sit just above the roofs.
  const near = (v,c) => v-Math.round((v-c)/150)*150;
  function fly(t){
    for (let i=0;i<KITES;i++){
      const w = t*(.35+(i%5)*.06)+i*1.7;
      const x = near(i*61.8+Math.sin(w)*3.4,eye.value.x), z = near(i*97.3+Math.cos(w*.8)*3,eye.value.z);
      const d = Math.hypot(x-camera.position.x,z-camera.position.z);
      mover.position.set(x, 9+d*(.05+(i*29%17)*.0105)+Math.sin(w*1.7)*1.6, z);
      mover.rotation.set(-.35+Math.sin(w*2.1)*.22, Math.atan2(camera.position.x-x,camera.position.z-z)+Math.sin(w*.6+i)*.7, Math.sin(w*1.3)*.75);
      mover.scale.setScalar((1.5+(i*13%7)*.22)*Math.min(1,Math.max(0,(d-13)/9))); mover.updateMatrix();
      kites.setMatrixAt(i,mover.matrix);
    }
    kites.instanceMatrix.needsUpdate = true;
  }
  fly(0);

  /* ---------- the Christmas tree ---------- */
  const TREE = {x:-11.5,z:103};
  const tree = new THREE.Group(); tree.position.set(TREE.x,0,TREE.z); tree.visible = false; scene.add(tree);
  let bulbs;
  {
    const green = [], white = [], spots = [], seg = lite ? 9 : 14, m = new THREE.Matrix4(), q = new THREE.Quaternion();
    // Drooping skirts with a scalloped hem, each capped with settled snow.
    const skirt = (y,r,h,lift,into,wave) => {
      for (let i=0;i<seg*2;i++){
        const a = i/seg*Math.PI, b = (i+1)/seg*Math.PI, ra = r*(i%2 ? 1 : wave), rb = r*(i%2 ? wave : 1), top = [0,y+h,0];
        const p = (ang,rad) => [Math.cos(ang)*rad,y+lift-(rad>r*.95 ? .16*r*.4 : 0),Math.sin(ang)*rad];
        into.push(...top,...p(b,rb),...p(a,ra));
      }
    };
    for (let k=0;k<6;k++){
      const f = k/5, r = 3.5-2.75*f, y = 1.15+k*1.45, h = 2.9-.9*f;
      skirt(y,r,h,0,green,.86); skirt(y+h*.40,r*.67,h*.62,0,white,.70);
      const n = Math.max(4,Math.round(11-k*1.5));
      for (let i=0;i<n;i++){ const a = i/n*Math.PI*2+k*.7; spots.push([Math.cos(a)*r*.93,y+.02,Math.sin(a)*r*.93]); }
    }
    const solid = (list,color,rough) => { const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(list,3)); g.computeVertexNormals(); const o = new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:rough,flatShading:true,envMapIntensity:.4,side:THREE.DoubleSide})); tree.add(o); return o; };
    solid(green,0x1f6b4a,.8); solid(white,0xf3f7ff,.7);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.34,.44,1.6,8),new THREE.MeshStandardMaterial({color:0x6b4128,roughness:.9})); trunk.position.y = .7; tree.add(trunk);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1,18,6,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xeaf0fb,roughness:.8,flatShading:true})); mound.scale.set(3.1,.42,3.1); tree.add(mound);
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(.2,10,8),new THREE.MeshBasicMaterial({toneMapped:false}),spots.length);
    const paint = [0xff4646,0xffc83d,0x46b8ff,0xff66b0,0xfff1c9]; const cols = [];
    spots.forEach((p,i) => { balls.setMatrixAt(i,m.compose(new THREE.Vector3(...p),q,new THREE.Vector3(1,1,1))); const c = new THREE.Color(paint[i%5]); balls.setColorAt(i,c); cols.push(c.r,c.g,c.b); });
    tree.add(balls);
    const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(spots.flat(),3)); g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    bulbs = new THREE.Points(g,new THREE.PointsMaterial({...additive,size:1.5,map:tex,vertexColors:true,fog:false})); tree.add(bulbs);
    const star = new THREE.Shape(); for (let i=0;i<10;i++){ const a = i/10*Math.PI*2+Math.PI/2, r = i%2 ? .36 : .86; star[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r,Math.sin(a)*r); }
    const top = new THREE.Mesh(new THREE.ExtrudeGeometry(star,{depth:.16,bevelEnabled:false}),new THREE.MeshBasicMaterial({color:0xffd763,toneMapped:false})); top.position.set(0,10.95,-.08); tree.add(top);
    const shine = new THREE.Sprite(new THREE.SpriteMaterial({...additive,map:tex,color:0xffc95c,opacity:.7,fog:false})); shine.scale.setScalar(5); shine.position.y = 10.95; tree.add(shine);
  }
  const trunkSolid = {x:TREE.x,z:TREE.z,r:2.9,h:0}; addSolid(trunkSolid);

  /* ---------- lightning ---------- */
  let bolt = 9, thunder = 0;
  const flash = new THREE.Color();

  function show(key,look,instant){
    name = key; sky = look;
    surface.setSky(look,instant);
    fall = reduced ? 0 : look.flakes || 0; rain = reduced ? 0 : look.rain || 0;
    flakes.material.uniforms.uPowder.value = look.powder ? 1 : 0;
    flakes.material.uniforms.uWind.value.set(look.powder ? .5 : 1.5,0,look.powder ? .25 : .7);
    if (look.powder || instant) flakes.material.uniforms.uAmount.value = fall;
    if (instant) drops.material.uniforms.uAmount.value = rain;
    tree.visible = !!look.tree; trunkSolid.h = look.tree ? 9 : 0;
    kites.visible = !!look.kites; fire.visible = !!look.fireworks;
    if (look.fireworks) next = clock.value+.6;
    bolt = clock.value+5;
  }
  const ease = (u,goal,dt,rate) => { u.value += Math.sign(goal-u.value)*Math.min(Math.abs(goal-u.value),dt*rate); return u.value>.002; };

  return {
    show,
    get name(){ return name; },
    get lift(){ return sky.fireworks ? 1 : sky.kites ? .8 : 0; },
    get wants(){ return sky; },
    // Things made for one season are hidden until then. Keep them that way
    // after the loading screen has drawn everything once.
    update(dt,quiet){
      clock.value += dt; eye.value.copy(camera.position);
      camera.getWorldDirection(ahead); eye.value.x += ahead.x*17; eye.value.z += ahead.z*17;
      const n = surface.shade;
      flakes.visible = ease(flakes.material.uniforms.uAmount,fall,dt,.35);
      drops.visible = ease(drops.material.uniforms.uAmount,rain,dt,.45);
      flakes.material.uniforms.uLight.value.setRGB(1-.42*n,1-.36*n,1-.16*n);
      drops.material.uniforms.uLight.value.setRGB(.86-.36*n,.92-.34*n,1-.24*n);
      if (kites.visible && !reduced) fly(clock.value);
      if (tree.visible && !reduced) bulbs.material.size = 1.45+.35*Math.sin(clock.value*2.6);
      if (fire.visible){
        if (clock.value>=next){
          // Pairs and trios now and then, with quiet gaps between them.
          const count = reduced ? 1 : ++salvo%5===0 ? 4 : 1+(Math.random()<.6);
          for (let k=0;k<count;k++) launch(k*.28);
          next = clock.value+(reduced ? 4 : (salvo%5===0 ? 1.9 : .8)+Math.random()*.8);
        }
      }
      while (pending.length && pending[0].at<=clock.value){
        const p = pending.shift();
        if (!fire.visible) continue;
        if (!reduced) flash.lerp(p.color,.55).multiplyScalar(.9);
        if (!quiet) sfx()?.burst?.(p.pan);
      }
      if (sky.thunder && clock.value>=bolt){
        bolt = clock.value+8+Math.random()*9;
        if (!reduced) flash.setRGB(.72,.78,1);
        thunder = clock.value+.5+Math.random()*1.4;
      }
      if (thunder && clock.value>=thunder){ thunder = 0; if (!quiet) sfx()?.thunder?.(); }
      surface.flash(flash); flash.multiplyScalar(Math.exp(-dt*3.4));
      sfx()?.rain?.(quiet ? 0 : drops.material.uniforms.uAmount.value);
    },
    scale(height,fov){ flakes.material.uniforms.uScale.value = height/(2*Math.tan(fov*Math.PI/360)); }
  };
}
