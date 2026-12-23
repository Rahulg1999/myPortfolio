import * as THREE from 'three';
import {routes} from './city.js';

// Surface detail for the city, written in shaders. No image files: grain, tile
// tones, blown sand, cracks, rooms behind windows and caustics are computed
// per pixel, and fade out with distance before they can shimmer.
// Night is one shared value from 0 (day) to 1.

const NOISE = `
float hash1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// One texel per unit of p. Mipmaps settle to grey before the detail shimmers.
float grain(vec2 p){ return texture2D(uGrain,p*.0078125).r; }`;

// The single noise tile behind every surface, made in memory.
function noiseTile(){
  const n = 128, data = new Uint8Array(n*n);
  let a = 7;
  for (let i=0; i<data.length; i++){ a = Math.imul(a^a>>>15,2246822519)+i|0; a ^= a>>>13; data[i] = a>>>8&255; }
  const map = new THREE.DataTexture(data,n,n,THREE.RedFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapNearestFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

// Warm air towards the sun, cooler air away from it, thinner air higher up.
// Convert the haze to the output colour space so phones match the desktop.
function scatter(sunDir){
  const chunk = THREE.ShaderChunk, v = n => n.toFixed(4);
  if (chunk.fog_pars_vertex.includes('vFogView')) return;
  chunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth; varying vec3 vFogView;\n#endif';
  chunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z; vFogView=mvPosition.xyz;\n#endif';
  chunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor; uniform float fogNear,fogFar; varying float vFogDepth; varying vec3 vFogView;\n#endif';
  chunk.fog_fragment = `#ifdef USE_FOG
    vec3 airRay=(vec4(vFogView,0.)*viewMatrix).xyz;
    float airSun=dot(normalize(airRay),vec3(${v(sunDir.x)},${v(sunDir.y)},${v(sunDir.z)}));
    float fogFactor=smoothstep(fogNear,fogFar,vFogDepth);
    fogFactor*=1.-.32*smoothstep(8.,48.,cameraPosition.y+airRay.y);
    vec3 air=fogColor*mix(vec3(1.),airSun>0. ? vec3(1.09,.99,.86) : vec3(.93,.98,1.09),abs(airSun));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(air,1.)).rgb,fogFactor);
  #endif`;
}

// Weight map in road coordinates. Red rises from the kerb to the middle of the
// road and decides where sand settles. Green is lamplight reaching the ground.
function weights(width, depth, lights, lite){
  const k = lite ? 2 : 4;
  const c = document.createElement('canvas');
  c.width = width*k; c.height = depth*k;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0,0,c.width,c.height);
  g.scale(k,k); g.translate(width/2,depth/2);
  g.globalCompositeOperation = 'lighter';
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = 'rgb(26,0,0)';
  routes.forEach((r,i) => {
    const w = i ? 8.4 : 13.4;
    for (let n=0; n<10; n++){
      g.lineWidth = w - n*(lite ? .5 : .46);
      g.beginPath();
      r.forEach(([x,z],j) => j ? g.lineTo(x,z) : g.moveTo(x,z));
      g.stroke();
    }
  });
  for (const {x,z,r,power} of lights){
    const glow = g.createRadialGradient(x,z,0,x,z,r), a = Math.round(255*power);
    for (const [t,v] of [[0,1],[.25,.62],[.55,.22],[1,0]]) glow.addColorStop(t,`rgb(0,${Math.round(a*v)},0)`);
    g.fillStyle = glow; g.fillRect(x-r,z-r,2*r,2*r);
  }
  const map = new THREE.CanvasTexture(c);
  map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
  return map;
}

const HEAD = (lite) => `
uniform float uNight,uTime; uniform vec2 uGround; uniform sampler2D uWeights,uGrain;
uniform vec3 uCar,uHeading,uAir,uFlash; uniform float uSnow,uWet,uDull,uHoli; varying vec3 vSurf;
${lite ? '#define SIMPLE' : ''}
${NOISE}
vec4 weightAt(vec2 w){ return texture2D(uWeights,vec2(w.x/uGround.x+.5,.5-w.y/uGround.y)); }
// Headlights reach any surface in front of the car at night.
float headlights(vec3 p){
  vec3 l=p-uCar; float d=length(l);
  float cone=smoothstep(.80,.985,dot(l/max(d,.01),uHeading));
  return cone*smoothstep(1.2,4.,d)/(1.+d*d*.0075);
}
vec3 lampOn(vec3 p,vec3 n){
  float up=exp(-max(p.y-1.2,0.)*.19);
  return vec3(1.,.56,.23)*weightAt(p.xz+n.xz*1.3).g*up*1.25+vec3(1.,.87,.66)*headlights(p)*.95;
}
const vec3 SNOW=vec3(.80,.86,.96);
// Snow lies on whatever faces up, thicker where the grain is high.
float settled(vec3 p,vec3 n){ return uSnow*smoothstep(.20,.52,n.y+(grain(p.xz*1.7)-.5)*.34); }
// Rings where drops land, each cell on its own clock.
float rings(vec2 w){
  vec2 cell=floor(w), at=fract(w)-.5; float k=hash1(cell), t=fract(uTime*1.5+k*9.);
  at-=(vec2(hash1(cell+3.),hash1(cell+8.))-.5)*.5;
  return smoothstep(.05,.0,abs(length(at)-t*.34))*(1.-t)*step(.25,k);
}`;
const LIT = 'if(uSnow>.001) diffuseColor.rgb=mix(diffuseColor.rgb,SNOW,settled(vSurf,faceN)*.92); totalEmissiveRadiance+=diffuseColor.rgb*uFlash*.55; if(uNight>.001) totalEmissiveRadiance+=diffuseColor.rgb*lampOn(vSurf,faceN)*uNight;';
const FACE = 'vec3 faceN=normalize(cross(dFdx(vSurf),dFdy(vSurf))); if(dot(faceN,cameraPosition-vSurf)<0.) faceN=-faceN; float away=length(vSurf-cameraPosition);\n';

// A box room behind every arch. Follow the view ray through the opening to
// whichever wall it meets first, so rooms shift correctly as the car passes.
const ROOM = `
vec3 room(vec2 uv,vec3 p,float key,float lamp){
  vec3 a=dFdx(p),b=dFdy(p); vec2 da=dFdx(uv),db=dFdy(uv);
  float det=da.x*db.y-db.x*da.y;
  if(abs(det)<1e-10) return vec3(.02);
  vec3 T=(a*db.y-b*da.y)/det, B=(b*da.x-a*db.x)/det;
  vec3 N=normalize(cross(T,B)), V=normalize(p-cameraPosition);
  vec3 ray=vec3(dot(V,T)/dot(T,T),dot(V,B)/dot(B,B),max(abs(dot(V,N)),.03)/2.7);
  vec2 f=fract(uv);
  vec3 t=(vec3(step(0.,ray.x),step(0.,ray.y),1.)-vec3(f,0.))/(ray+vec3(1e-5));
  float d=min(t.x,min(t.y,t.z));
  vec3 h=vec3(f,0.)+ray*d;
  vec3 paint=mix(vec3(.74,.31,.19),vec3(.28,.42,.40),step(.62,key));
  vec3 c=paint;
  if(d==t.y) c=ray.y>0. ? vec3(.62,.45,.33) : mix(vec3(.42,.12,.11),vec3(.72,.42,.16),step(.5,fract(h.x*4.)));
  else if(d==t.z){
    float niche=step(abs(h.x-.5),.2)*step(abs(h.y-.55),.17);
    c=mix(paint,vec3(.95,.74,.42),niche*.65);
    c=mix(c,vec3(.24,.11,.09),step(h.y,.36));
  } else c*=.72;
  float glow=1./(1.+7.*dot(h-vec3(.5,.86,.5),h-vec3(.5,.86,.5)));
  vec3 day=c*(.05+.17*(1.-h.z));
  return mix(day,(c*.75+vec3(.30,.16,.06))*vec3(1.,.60,.25)*glow*4.6*lamp+c*.03,uNight);
}`;

const LOOKS = {
  // Coursed sandstone: a tone per block, fine joints and dust near the ground.
  stone:{tone:`
    vec2 st=abs(faceN.y)>.6 ? vSurf.xz : abs(faceN.x)>abs(faceN.z) ? vSurf.zy : vSurf.xy;
    float near=1.-smoothstep(26.,74.,away);
    float course=floor(st.y/.74);
    vec2 slab=vec2(floor(st.x/1.52+.5*mod(course,2.)),course);
    float tone=hash1(slab+7.);
    diffuseColor.rgb*=1.+(tone-.5)*.15*near;
    diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.03,.985,.95),vec3(.97,1.,1.03),hash1(slab+31.)),near);
    #ifndef SIMPLE
      diffuseColor.rgb*=1.+((grain(st*7.)-.5)*.10+(grain(st*vec2(3.,21.)+tone*40.)-.5)*.09)*near;
    #endif
    if(abs(faceN.y)<.5){
      float wide=fwidth(st.y)/.74, e=abs(fract(st.y/.74+.5)-.5);
      diffuseColor.rgb*=1.-.13*near*(1.-smoothstep(.018,.018+wide*1.4,e))*(1.-smoothstep(.1,.35,wide));
      float dust=(1.-smoothstep(.1,2.3,vSurf.y+grain(st*.9)*1.1))*.3;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.45,.24)*(.6+.4*faceN.y),dust);
    }`, glow:LIT},
  leaf:{tone:'if(uSnow>.001) diffuseColor.rgb=mix(diffuseColor.rgb,SNOW,uSnow*.34*smoothstep(-.1,.8,faceN.y));', glow:LIT},
  facade:{
    tone:`
    vec2 bay=floor(vMapUv);
    float key=hash1(bay+floor(vSurf.xz*.11)*3.7+.5);
    float near=1.-smoothstep(30.,86.,away);
    float opening=1.-smoothstep(.03,.075,dot(sampledDiffuseColor.rgb,vec3(.26,.63,.11)));
    vec2 st=abs(faceN.x)>abs(faceN.z) ? vSurf.zy : vSurf.xy;
    diffuseColor.rgb*=1.+(key-.5)*.11*(1.-opening);
    diffuseColor.rgb*=1.+(grain(st*vec2(1.3,.6))-.5)*.13*near*(1.-opening);
    float dust=(1.-smoothstep(.2,3.4,vSurf.y+grain(st*.8)*1.5))*.26*(1.-opening);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.42,.23),dust);
    float occupied=step(.30,key)*(.62+.38*hash1(bay+key));`,
    glow:LIT+`
    #ifndef SIMPLE
      vec3 inside=room(vMapUv,vSurf,key,occupied);
      totalEmissiveRadiance+=inside*opening;
      diffuseColor.rgb*=1.-opening*.9;
    #else
      totalEmissiveRadiance+=vec3(1.,.52,.19)*opening*occupied*uNight*(.35+.75*fract(vMapUv.y));
    #endif`},
  // Pierced screens: lamplight glows through, no room is needed behind them.
  lattice:{
    tone:`
    float opening=1.-smoothstep(.05,.14,dot(sampledDiffuseColor.rgb,vec3(.26,.63,.11)));
    vec2 st=abs(faceN.x)>abs(faceN.z) ? vSurf.zy : vSurf.xy;
    diffuseColor.rgb*=1.+(grain(st*vec2(1.7,.9))-.5)*.12*(1.-opening);
    float key=hash1(floor(vec2(st.x/1.65,st.y/2.43))+3.);`,
    glow:LIT+'totalEmissiveRadiance+=vec3(1.,.43,.12)*opening*uNight*(.40+.55*key)*(1.25-.7*fract(vMapUv.y));'}
};

const ROAD = `
  vec2 w=vSurf.xz; vec4 mix4=weightAt(w);
  vec3 base=diffuseColor.rgb;
  float away=length(vSurf-cameraPosition);
  float near=1.-smoothstep(24.,72.,away);
  float asphalt=smoothstep(.5,.92,base.b/max(base.r,.002));
  // Slabs match the joints painted in the street atlas.
  float line=floor((w.y+uGround.y*.5)*.5);
  float shift=mod(line,2.)<.5 ? 2. : 0.;
  vec2 slab=vec2(floor((w.x+uGround.x*.5-shift)*.25),line);
  float tone=hash1(slab), hue=hash1(slab+53.);
  float fadeSlab=1.-smoothstep(60.,125.,away);
  vec3 stone=base*(1.+(tone-.5)*.17*fadeSlab)*mix(vec3(1.),mix(vec3(1.05,.98,.9),vec3(.95,1.,1.07),hue),fadeSlab);
  stone*=1.-.1*step(.92,tone)*fadeSlab;
  #ifndef SIMPLE
    vec2 vein=hue>.5 ? w*vec2(.9,8.) : w*vec2(8.,.9);
    stone*=1.+((grain(w*10.)-.5)*.11+(grain(vein+tone*60.)-.5)*.10)*near;
    vec2 edge=vec2(fract((w.x+uGround.x*.5-shift)*.25)*4.,fract((w.y+uGround.y*.5)*.5)*2.);
    stone*=1.+.12*near*(smoothstep(.2,.1,edge.x)*step(.08,edge.x)+smoothstep(.2,.1,edge.y)*step(.08,edge.y));
  #endif
  float patchy=grain(w*.31+9.);
  vec3 tar=base*(.9+.2*patchy)*(1.+(grain(w*19.)-.5)*.22*near);
  #ifndef SIMPLE
    tar*=1.+(hash1(floor(w*26.))-.5)*.13*near*near;
    float run=abs(grain(w*.62+grain(w*1.9)*.55)-.5);
    float crack=(1.-smoothstep(.003,.013+fwidth(run),run))*smoothstep(.62,.8,grain(w*.17+4.));
    tar*=1.-.32*crack*near;
  #endif
  vec3 ground=mix(stone,tar,asphalt);
  // Splat blown sand over the kerbside, following the weight map and gusts.
  #ifdef SIMPLE
    float gust=grain(w*vec2(.42,.2))*.68+grain(w*2.1)*.32;
  #else
    float gust=grain(w*vec2(.42,.2))*.62+grain(w*1.7)*.26+grain(w*6.)*.12;
  #endif
  float sand=smoothstep(.24,-.20,mix4.r-(gust-.34)*1.05)*asphalt;
  #ifndef SIMPLE
    sand=max(sand,smoothstep(.66,.84,grain(w*.105+21.))*smoothstep(.45,.7,gust)*.5*asphalt);
  #endif
  float shade=clamp(dot(base,vec3(.3,.6,.1))*9.6,.38,1.04);
  vec3 dune=vec3(.80,.46,.235)*(.93+.14*gust)*shade;
  ground=mix(ground,dune,sand*.7);
  vec3 lamp=vec3(1.,.57,.24)*mix4.g*1.5+vec3(1.,.87,.66)*headlights(vSurf)*1.15;
  if(uHoli>.001){
    // Gulal thrown in handfuls: soft patches that overlap and fade at the rim.
    for(int n=0;n<2;n++){
      vec2 q=w*(n==0 ? .125 : .21)+float(n)*17.3, cell=floor(q), at=fract(q)-.5; float k=hash1(cell+.7);
      at-=(vec2(hash1(cell+2.),hash1(cell+5.))-.5)*.5;
      float puff=(1.-smoothstep(.08,.36,length(at)+(grain(w*2.3)-.5)*.22))*step(.34,k)*(.55+.45*grain(w*9.));
      float pick=fract(k*13.)*5.;
      vec3 ink=pick<1. ? vec3(.92,.10,.36) : pick<2. ? vec3(1.,.62,.05) : pick<3. ? vec3(.10,.62,.36) : pick<4. ? vec3(.13,.36,.92) : vec3(.55,.16,.80);
      ground=mix(ground,ink,puff*.72*uHoli);
    }
  }
  float gloss=0.;
  if(uWet>.001){
    vec3 V=normalize(cameraPosition-vSurf);
    float puddle=smoothstep(.50,.60,grain(w*.23+3.)*.7+grain(w*.9)*.3)*uWet;
    ground*=1.-.40*uWet;
    gloss=(.12+.85*puddle)*uWet*(.42+.65*pow(1.-clamp(V.y,0.,1.),2.2));
    #ifndef SIMPLE
      gloss+=near*uWet*(rings(w*1.4)+rings(w*2.1+5.))*(.10+.28*puddle);
    #endif
  }
  if(uSnow>.001){
    // Traffic keeps the middle of each road slushy. It lies deep at the kerbs.
    float drift=grain(w*.33+5.)*.6+grain(w*1.6)*.4;
    float lane=smoothstep(.30,.95,mix4.r*1.5+(drift-.5)*.9)*asphalt;
    float deep=uSnow*mix(1.,.16,lane)*smoothstep(.02,.34,drift+.22-lane*.18);
    vec3 crust=SNOW*(.93+.12*drift)*clamp(shade*1.02,.62,1.04);
    #ifndef SIMPLE
      crust*=1.+(grain(w*13.)-.5)*.10*near;
      crust+=vec3(.5,.55,.6)*step(.985,hash1(floor(w*17.)+floor(cameraPosition.xz*.8)))*near*(1.-uNight*.6);
    #endif
    ground=mix(ground*(1.-.18*uSnow*lane),crust,deep*.94);
  }
  vec3 lit=mix(ground,ground*(vec3(.115,.135,.27)+lamp),uNight);
  lit+=ground*uFlash;
  // Wet stone carries the colour of the sky, and of any lamp beside it.
  diffuseColor.rgb=lit;
  if(gloss>0.) diffuseColor.rgb=mix(lit,uAir*mix(1.22,.6,uNight)+lamp*uNight*.30+uFlash*.35,clamp(gloss,0.,.8));`;

const SKY = `
  vec3 dir=normalize(vSurf-cameraPosition);
  float sunny=max(dot(dir,uSun),0.);
  vec3 day=diffuseColor.rgb+vec3(1.,.74,.42)*(pow(sunny,5.)*.12+pow(sunny,42.)*.35);
  #ifndef SIMPLE
    vec2 drift=dir.xz/(max(dir.y,0.)+.32)*2.1+uTime*.006;
    float wisp=grain(drift*vec2(1.,2.6))*.55+grain(drift*vec2(2.3,6.1)+4.)*.3+grain(drift*vec2(5.,13.))*.15;
    day=mix(day,vec3(1.,.93,.86),smoothstep(.52,.86,wisp)*.42*smoothstep(.02,.16,dir.y));
  #endif
  // Low cloud takes over from the painted sky.
  float bank=.5;
  if(uDull>.001){
  bank=grain(dir.xz/(max(dir.y,0.)+.4)*2.6+uTime*.012)*.6+grain(dir.xz/(max(dir.y,0.)+.4)*6.+uTime*.02)*.4;
  day=mix(day,uAir*mix(vec3(1.04),vec3(.80,.84,.93),smoothstep(.0,.5,dir.y))*(.86+.28*bank),uDull);
  }
  vec3 night=mix(vec3(.105,.062,.150),vec3(.0095,.0125,.052),smoothstep(-.02,.46,dir.y));
  night+=vec3(.16,.05,.03)*pow(1.-clamp(abs(dir.y),0.,1.),14.)*.5;
  vec3 cell=floor(dir*92.), at=fract(dir*92.)-.5;
  float seed=hash1(cell.xy+cell.z*17.3);
  float twinkle=.75+.25*sin(uTime*1.7+seed*90.);
  night+=vec3(.95,.93,1.)*step(.972,seed)*smoothstep(.34,.04,length(at))*twinkle*smoothstep(.03,.2,dir.y)*(.35+.65*fract(seed*71.));
  float m=dot(dir,uMoon);
  float face=smoothstep(.99885,.99902,m);
  night=mix(night,vec3(1.,.95,.82)*(.86+.14*grain(dir.xy*70.)),face);
  night+=vec3(.55,.5,.62)*(pow(max(m,0.),260.)*.32+pow(max(m,0.),22.)*.07);
  night=mix(night,vec3(.075,.070,.125)*(.75+.5*bank),uDull*.86);
  night+=uFlash*(.16+.4*bank*uDull);
  diffuseColor.rgb=mix(day,night,uNight)+(hash1(gl_FragCoord.xy)-.5)*.004;`;

const WATER = `
  float shore=1.-smoothstep(66.,71.5,vSurf.x);
  vec3 V=normalize(cameraPosition-vSurf);
  vec3 painted=diffuseColor.rgb;
  float warm=smoothstep(.0,.25,painted.r-painted.b);
  vec3 lake=painted*mix(vec3(1.),vec3(.10,.13,.25),uNight)+vec3(1.,.5,.17)*warm*uNight*.55;
  #ifndef SIMPLE
    if(uMirror>.001){
      float a=sin(vSurf.x*2.9+uTime*1.5+sin(vSurf.z*.9)), b=sin(vSurf.z*2.3-uTime*1.15+sin(vSurf.x*1.3+uTime*.4));
      vec2 at=vMirror.xy/vMirror.w;
      at+=vec2(b*.0026,(a+b)*.0046)*(1.+shore);
      vec3 seen=texture2D(uReflection,at).rgb;
      vec3 deep=mix(mix(vec3(.012,.17,.215),vec3(.12,.43,.40),shore),mix(vec3(.004,.012,.034),vec3(.012,.035,.055),shore),uNight);
      float fresnel=.42+.5*pow(1.-clamp(V.y,0.,1.),2.4);
      lake=mix(lake,mix(deep,seen,fresnel*(1.-.45*shore)),uMirror);
      vec2 g=vSurf.xz*vec2(5.2,3.7)+vec2(a,b);
      float spark=smoothstep(.90,1.,hash1(floor(g)+floor(uTime*3.)))*smoothstep(.3,.0,length(fract(g)-.5));
      lake+=vec3(1.,.93,.75)*spark*mix(.5,.13,uNight);
    }
  #endif
  if(uWet>.001) lake+=(vec3(.55,.62,.7)*(1.-.7*uNight))*(rings(vSurf.xz*1.1)+rings(vSurf.xz*1.8+4.))*uWet*.35*(1.-smoothstep(20.,60.,length(vSurf-cameraPosition)));
  lake=mix(lake,lake*.72+uAir*.12*(1.-uNight),uDull*.7);
  // Sunlight focused by the ripples on the shallow steps.
  vec2 p=vSurf.xz*1.15, q=p; float c=1.;
  if(shore>.01) for(int n=0;n<3;n++){
    float t=uTime*.55*(1.-3.5/float(n+1));
    q=p+vec2(cos(t-q.x)+sin(t+q.y),sin(t-q.y)+cos(t+q.x));
    c+=1./length(vec2(p.x/(sin(q.x+t)*180.),p.y/(cos(q.y+t)*180.))+1e-4)*.0052;
  }
  float web=pow(clamp(abs(1.17-pow(max(c/3.,.0),1.4)),0.,1.),7.);
  lake+=mix(vec3(.85,1.,.86),vec3(.16,.2,.32),uNight)*clamp(web,0.,1.)*shore*.42*(1.-.8*uDull);
  diffuseColor.rgb=lake;`;

const FLAT = {
  road:ROAD, sky:SKY, water:WATER,
  sand:`float n=grain(vSurf.xz*.09)*.6+grain(vSurf.xz*.33)*.4;
    diffuseColor.rgb*=.93+.14*n; if(uSnow+uWet>.001) diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.25*uWet),SNOW*(.92+.14*n),uSnow*.9); diffuseColor.rgb*=mix(vec3(1.),vec3(.10,.115,.235),uNight);`,
  hills:'if(uSnow>.001) diffuseColor.rgb=mix(diffuseColor.rgb,SNOW*.93,uSnow*smoothstep(2.,17.,vSurf.y+(grain(vSurf.xz*.12)-.5)*13.)*.8); diffuseColor.rgb=mix(diffuseColor.rgb,uAir,uDull*.62); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.052,.036,.092),vec3(.105,.062,.150),smoothstep(26.,-4.,vSurf.y)),uNight);',
  decal:`diffuseColor.a*=(.62+.38*smoothstep(.25,.6,grain(vSurf.xz*5.)))*(1.-.72*uSnow);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.13,.15,.28)+vec3(1.,.57,.24)*weightAt(vSurf.xz).g*1.4+vec3(1.,.87,.66)*headlights(vSurf),uNight);`,
  cloth:'diffuseColor.rgb*=1.-.22*uWet; diffuseColor.rgb*=mix(vec3(1.),vec3(.34,.30,.42),uNight);'
};

export function createSurface({renderer,scene,camera,sun,hemi,rim,width,depth,lights,lite,reduced,clear,tex}){
  const sunDir = sun.position.clone().normalize();
  const moonDir = new THREE.Vector3(-.23,.225,-.95).normalize();
  const uniforms = {
    uNight:{value:0}, uTime:{value:0}, uGround:{value:new THREE.Vector2(width,depth)},
    uGrain:{value:noiseTile()}, uWeights:{value:weights(width,depth,lights,lite)}, uSun:{value:sunDir}, uMoon:{value:moonDir},
    uCar:{value:new THREE.Vector3()}, uHeading:{value:new THREE.Vector3(0,0,-1)},
    uSnow:{value:0}, uWet:{value:0}, uDull:{value:0}, uHoli:{value:0}, uAir:{value:scene.fog.color}, uFlash:{value:new THREE.Color(0,0,0)},
    uReflection:{value:null}, uMirror:{value:0}, uMirrorMatrix:{value:new THREE.Matrix4()}
  };
  scatter(sunDir);

  function patch(material,kind){
    const before = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key+':surface:'+kind+(lite ? ':lite' : '');
    material.onBeforeCompile = function(shader,r){
      before.call(this,shader,r);
      Object.assign(shader.uniforms,uniforms);
      const mirror = kind==='water' && !lite;
      shader.vertexShader = 'varying vec3 vSurf;\n'+(mirror ? 'uniform mat4 uMirrorMatrix; varying vec4 vMirror;\n' : '')+
        shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vec4 surfaceAt=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            surfaceAt=instanceMatrix*surfaceAt;
          #endif
          surfaceAt=modelMatrix*surfaceAt; vSurf=surfaceAt.xyz;
          ${mirror ? 'vMirror=uMirrorMatrix*surfaceAt;' : ''}`);
      let head = HEAD(lite), body = shader.fragmentShader;
      if (LOOKS[kind]){
        const look = LOOKS[kind];
        if (kind==='facade' && !lite) head += ROOM;
        body = body.replace('#include <color_fragment>','#include <color_fragment>\n'+FACE+look.tone)
          .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+look.glow);
      } else {
        if (kind==='sky') head += 'uniform vec3 uSun,uMoon;\n';
        if (mirror) head += 'uniform sampler2D uReflection; uniform float uMirror; varying vec4 vMirror;\n';
        body = body.replace('#include <color_fragment>','#include <color_fragment>\n'+FLAT[kind]);
      }
      shader.fragmentShader = head+body;
    };
    material.needsUpdate = true;
  }
  const done = new Set(), metals = [];
  let lake = null;
  scene.traverse(o => {
    for (const m of [].concat(o.material || [])){
      if (m.userData.surface==='water') lake = o;
      if (done.has(m)) continue;
      done.add(m);
      if (m.userData.surface) patch(m,m.userData.surface);
      if (m.isMeshStandardMaterial) metals.push([m,m.envMapIntensity]);
    }
  });

  /* ---------- the lake mirrors the city ---------- */
  // A second view from below the surface, only while the lake is on screen and
  // the full-screen effects are on. Otherwise the painted reflection stays.
  const eye = new THREE.PerspectiveCamera(), frustum = new THREE.Frustum(), view = new THREE.Matrix4();
  const from = new THREE.Vector3(), look = new THREE.Vector3(), clip = new THREE.Vector4(), q = new THREE.Vector4();
  const level = lake ? lake.position.y : 0, plane = new THREE.Plane(), spot = new THREE.Vector3();
  let mirror = null, skip = 0;
  function reflect(on){
    if (!lake || lite) return;
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(view);
    spot.set(lake.position.x-12,0,lake.position.z);
    const show = on && camera.position.y>level+.3 && camera.position.distanceTo(spot)<96 && frustum.intersectsObject(lake);
    uniforms.uMirror.value = show && mirror ? 1 : 0;
    if (!show) return;
    const w = Math.max(2,renderer.domElement.width>>1), h = Math.max(2,renderer.domElement.height>>1);
    if (!mirror || mirror.width!==w || mirror.height!==h){
      mirror?.dispose();
      mirror = new THREE.WebGLRenderTarget(w,h,{colorSpace:THREE.SRGBColorSpace});
      uniforms.uReflection.value = mirror.texture;
      uniforms.uMirror.value = 1; skip = 1; // Fill the new texture before skipping distant frames.
    }
    // Far away, refresh every other frame.
    if (camera.position.distanceTo(spot)>52 && (skip^=1)) return;
    from.copy(camera.position); from.y = 2*level-from.y;
    camera.getWorldDirection(look); look.y *= -1; look.add(from);
    eye.position.copy(from); eye.lookAt(look);
    eye.near = camera.near; eye.far = 210;
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    uniforms.uMirrorMatrix.value.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
      .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    // Slice the near plane along the water, so nothing below it shows.
    plane.set(spot.set(0,1,0),-level-.02).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const e = eye.projectionMatrix.elements;
    q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    clip.multiplyScalar(2/clip.dot(q));
    e[2]=clip.x; e[6]=clip.y; e[10]=clip.z+1; e[14]=clip.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    lake.visible = false; clear.pause();
    renderer.setRenderTarget(mirror);
    renderer.render(scene,eye);
    renderer.setRenderTarget(null);
    lake.visible = true; clear.resume();
  }

  /* ---------- lamps and floating diyas ---------- */
  const [gc,gx] = [document.createElement('canvas')].map(c => { c.width=c.height=64; return [c,c.getContext('2d')]; })[0];
  const shine = gx.createRadialGradient(32,32,0,32,32,32);
  shine.addColorStop(0,'#fff'); shine.addColorStop(.16,'rgba(255,240,205,.95)');
  shine.addColorStop(.4,'rgba(255,190,110,.28)'); shine.addColorStop(1,'rgba(255,150,70,0)');
  gx.fillStyle = shine; gx.fillRect(0,0,64,64);
  const spark = tex(gc);
  function points(list,size,color){
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(list.flat(),3));
    const m = new THREE.PointsMaterial({map:spark,size,color,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
    const o = new THREE.Points(g,m); o.visible = false; o.frustumCulled = false; scene.add(o);
    return o;
  }
  const lamps = points(lights.filter(l => l.y).map(l => [l.x,l.y,l.z]),3.1,0xffc078);
  const diyas = [];
  if (lake) for (let i=0, n=lite ? 16 : 34; i<n; i++){
    const r = k => Math.abs(Math.sin(i*k+4.2)*937.3)%1;
    diyas.push([64.6+Math.pow(r(1.7),1.5)*8.4, level+.17, 14+(r(3.1)-.5)*35]);
  }
  const flames = points(diyas.length ? diyas : [[0,-90,0]],1.15,0xffb25e);
  const bowls = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.11,.12,8),new THREE.MeshBasicMaterial({color:0x7c3a1e,toneMapped:false}),Math.max(1,diyas.length));
  bowls.visible = false; scene.add(bowls);
  const step = new THREE.Matrix4();
  function floatDiyas(t){
    const p = flames.geometry.attributes.position;
    diyas.forEach(([x,y,z],i) => {
      const u = x+Math.sin(t*.21+i*1.9)*.5, w = z+Math.cos(t*.17+i*2.3)*.6, v = y+Math.sin(t*1.3+i)*.02;
      p.setXYZ(i,u,v+.1,w);
      bowls.setMatrixAt(i,step.makeTranslation(u,v-.08,w));
    });
    p.needsUpdate = true; bowls.instanceMatrix.needsUpdate = true;
  }
  floatDiyas(0);

  /* ---------- day and night ---------- */
  const pair = (a,b) => [new THREE.Color(a),new THREE.Color(b)];
  const air = pair(scene.fog.color,0x5b4672), skyC = pair(hemi.color,0x7f8fe0), soil = pair(hemi.groundColor,0x5a3f6a);
  const beam = pair(sun.color,0xa9bcff), back = pair(rim.color,0x8c7bff);
  const power = [[hemi,hemi.intensity,.50],[sun,sun.intensity,.42],[rim,rim.intensity,.34]];
  let night = 0, goal = 0;
  // The sky's effect on light and air. Each value glides to its goal.
  const near0 = scene.fog.near, far0 = scene.fog.far, cast = new THREE.Color(0xffffff), wanted = new THREE.Color(0xffffff), grey = new THREE.Color(), dusk = new THREE.Color(0x4a4a6a);
  const mood = {snow:0,wet:0,dull:0,holi:0,haze:0}, aim = {...mood};
  function drift(dt){
    let moving = false;
    for (const k in mood){
      const gap = aim[k]-mood[k];
      if (!gap) continue;
      moving = true;
      mood[k] = Math.abs(gap)<.002 ? aim[k] : mood[k]+Math.sign(gap)*Math.min(Math.abs(gap),dt*(k==='snow' ? .22 : .4));
    }
    if (moving) cast.lerp(wanted,Math.min(1,dt*1.6));
    return moving;
  }
  function apply(){
    const n = night*night*(3-2*night);
    uniforms.uNight.value = n;
    scene.fog.color.lerpColors(...air,n).lerp(grey.copy(cast).lerp(dusk,n),mood.dull*(1-.35*n));
    scene.fog.near = near0*(1-.75*mood.haze); scene.fog.far = far0*(1-.42*mood.haze);
    uniforms.uSnow.value = mood.snow; uniforms.uWet.value = mood.wet; uniforms.uDull.value = mood.dull; uniforms.uHoli.value = mood.holi;
    scene.background.copy(scene.fog.color);
    hemi.color.lerpColors(...skyC,n); hemi.groundColor.lerpColors(...soil,n);
    sun.color.lerpColors(...beam,n); rim.color.lerpColors(...back,n);
    for (const [l,a,b] of power) l.intensity = (a+(b-a)*n)*(l===sun ? 1-.62*mood.dull : l===hemi ? 1+.10*mood.dull*(1-n) : 1);
    for (const [m,v] of metals) m.envMapIntensity = v*(1-.66*n);
    lamps.visible = flames.visible = n>.01; bowls.visible = lamps.visible && diyas.length>0;
    lamps.material.opacity = n*.95; flames.material.opacity = n;
  }
  apply();
  return {
    get night(){ return goal>0; },
    get mirror(){ return uniforms.uMirror.value>0; },
    setNight(on,instant){ goal = on ? 1 : 0; if (instant || reduced){ night = goal; apply(); } },
    get shade(){ return uniforms.uNight.value; },
    setSky(look,instant){
      Object.assign(aim,{snow:look.snow||0,wet:look.wet||0,dull:look.dull||0,holi:look.holi||0,haze:look.haze||0});
      if (look.tint) wanted.setHex(look.tint);
      if (instant || reduced){ Object.assign(mood,aim); cast.copy(wanted); apply(); }
      else if (!mood.dull) cast.copy(wanted);
    },
    flash(color){ uniforms.uFlash.value.copy(color).multiplyScalar(.36); },
    // Materials made after the city, such as the car, dim with the sky as well.
    adopt(root){ root.traverse(o => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial && !done.has(m)){ done.add(m); metals.push([m,m.envMapIntensity]); } }); apply(); },
    update(dt,t,car,effects){
      if (night!==goal){ night = goal>night ? Math.min(goal,night+dt/1.1) : Math.max(goal,night-dt/1.1); drift(dt); apply(); }
      else if (drift(dt)) apply();
      uniforms.uTime.value = reduced ? 0 : t;
      uniforms.uHeading.value.set(-Math.sin(car.a),-.09,-Math.cos(car.a)).normalize();
      uniforms.uCar.value.set(car.x,car.y+1.25,car.z);
      if (night>0 && !reduced) floatDiyas(t);
      reflect(effects);
    }
  };
}
