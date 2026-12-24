/* The comic renderer.
   Every surface is flat colour in two tones, lit or shaded. The alpha channel carries a
   small id per face, and the final pass draws an ink line wherever two ids meet. */
import * as T from 'three';
import { clamp, opt, save } from './core.js';
import { atlas } from './signs.js';

T.ColorManagement.enabled = false;

export const col = (hex, out = new T.Vector3()) => out.set((hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255);
const WAVES = 8;
export const U = {
  uTime: { value: 0 },
  uSun: { value: new T.Vector3(.5, .7, .3).normalize() },
  uLight: { value: new T.Vector3(1, 1, 1) },
  uShade: { value: new T.Vector3(.6, .5, .7) },
  uFogCol: { value: new T.Vector3(1, .9, .8) },
  uFog: { value: new T.Vector2(70, 420) },
  uPaper: { value: new T.Vector3(1, .96, .88) },
  uNight: { value: 0 },
  uWave: { value: Array.from({ length: WAVES }, () => new T.Vector4(0, 0, 0, -1)) },
  uFeet: { value: new T.Vector3(0, -999, 0) },
  uShadow: { value: null },
  uShadowMat: { value: new T.Matrix4() },
  uAtlas: { value: null },
  uFlash: { value: 0 }, uDot: { value: 5 }, uRich: { value: 1 }, /* print-dot size, and 0 on slow devices to skip the extra shading */
  uSkyA: { value: new T.Vector3() }, uSkyB: { value: new T.Vector3() }, uSkyC: { value: new T.Vector3() },
  uCloud: { value: new T.Vector3() }, uCloudShade: { value: new T.Vector3() }, uSunCol: { value: new T.Vector3() },
  uCloudAmt: { value: .5 },
  /* festival lights or marigolds along the city's edges (y: how much they glow) */
  uBead: { value: new T.Vector2() }, uBeadA: { value: new T.Vector3() }, uBeadB: { value: new T.Vector3() }
};

const WAVE_GLSL = `
uniform vec4 uWave[${WAVES}]; uniform float uTime;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
/* x: how coloured this point is, y: the bright front of the wash */
vec2 wash(vec3 p){
  float c=0., f=0.;
  float n=vnoise(p.xz*.35+p.y*.21)*3.5+vnoise(p.xz*1.7+p.y)*.9;
  for(int i=0;i<${WAVES};i++){
    if(uWave[i].w<0.) continue;
    float d=distance(p,uWave[i].xyz)+n-uWave[i].w;
    c=max(c,step(d,0.));
    f=max(f,step(d,0.)*step(-1.4,d));
  }
  return vec2(c,f);
}`;

const vert = `
attribute vec4 aColor; attribute vec4 aUv; attribute vec4 aMeta;
varying vec3 vP; varying vec3 vN; varying vec4 vColor; varying vec4 vUv; varying vec4 vMeta;
uniform float uTime;
void main(){
  vec3 p=position; vec3 n=normal;
  #ifdef USE_INSTANCING
    p=(instanceMatrix*vec4(p,1.)).xyz; n=mat3(instanceMatrix)*n;
  #endif
  vec4 w=modelMatrix*vec4(p,1.);
  float sway=aMeta.w;
  if(sway>0.) w.xyz+=n*sin(uTime*2.1+w.x*.9+w.z*.8+w.y*.6)*sway*.45;
  vP=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  vColor=aColor; vUv=aUv; vMeta=aMeta;
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const frag = `
precision highp float;
varying vec3 vP; varying vec3 vN; varying vec4 vColor; varying vec4 vUv; varying vec4 vMeta;
uniform vec3 uSun,uLight,uShade,uFogCol,uPaper,uFeet; uniform vec2 uFog; uniform float uNight,uFlash;
uniform highp sampler2D uShadow; uniform sampler2D uAtlas; uniform mat4 uShadowMat;
uniform vec3 uTint,uBeadA,uBeadB,uSkyB; uniform vec2 uBead; uniform float uHit,uView,uDot,uRich,uFar;
${WAVE_GLSL}
float line(float d,float w){ float a=max(fwidth(d),1e-4); return 1.-smoothstep(w-a,w+a,abs(d)); }
float grid(float x,float s,float w){ return line((fract(x/s+.5)-.5)*s,w); }
/* pointed, cusped arch: negative inside */
float arch(vec2 p,float hw,float h){
  if(p.y<0.) return -p.y;
  float spring=h-hw*1.25;
  if(p.y<spring) return abs(p.x)-hw;
  vec2 q=vec2(abs(p.x),p.y-spring);
  float a=length(q-vec2(-hw*.35,0.))-hw*1.35;
  return a+abs(sin(atan(q.y,q.x+hw*.35)*7.))*.05;
}
float shadowAt(vec3 p){
  vec4 s=uShadowMat*vec4(p+vN*.12,1.); vec3 c=s.xyz*.5+.5;
  if(c.x<.01||c.x>.99||c.y<.01||c.y>.99||c.z>1.) return 1.;
  vec2 t=vec2(1./2048.); float r=0.;
  r+=step(c.z-.0012,texture2D(uShadow,c.xy+t*vec2(-.6,-.6)).r);
  r+=step(c.z-.0012,texture2D(uShadow,c.xy+t*vec2(.6,-.6)).r);
  r+=step(c.z-.0012,texture2D(uShadow,c.xy+t*vec2(-.6,.6)).r);
  r+=step(c.z-.0012,texture2D(uShadow,c.xy+t*vec2(.6,.6)).r);
  return r*.25;
}
void main(){
  vec3 base=vColor.rgb; float style=floor(vColor.a*255.+.5);
  float id=uFar>.5?.9:vMeta.x; /* a far enemy is one shape: ink round it, none inside, or the lines eat its colours */ float keep=vMeta.y; float seed=vMeta.z;
  vec2 uv=vUv.xy, dim=vUv.zw; vec2 e=min(uv,dim-uv); float edge=min(e.x,e.y);
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  float dist=distance(vP,cameraPosition); float near=1.-smoothstep(26.,70.,dist);
  float ink=0.; float glow=0.; float lit; float fall=0.; float under=0.;
  vec2 wv=uView>.5?vec2(1.,0.):wash(vP);
  float on=wv.x;

  if(style<.5){                                   // plain, with a few scratches
    float s=step(.985,vnoise(uv*vec2(.7,9.)+seed*90.))*near; ink=max(ink,s*.35);
  } else if(style<1.5){                           // walkable roof: painted rim and tile joints
    base=mix(base,base*.86,step(.5,hash(floor(uv/1.6)+seed*31.))*.45);
    float rim=step(edge,.34);
    ink=max(ink,max(grid(uv.x,1.6,.018),grid(uv.y,1.6,.018))*.45*near*(1.-rim));
    base=mix(base,vec3(1.,.97,.9),rim); keep=max(keep,rim);
    ink=max(ink,line(edge-.34,.03));
  } else if(style<2.5){                           // Jaipur facade: arched windows with white lime lines
    float top=dim.y-uv.y; float cw=3.1; float n=max(1.,floor((dim.x-.6)/cw)); cw=(dim.x-.6)/n;
    float x=uv.x-.3; float ix=floor(x/cw); vec2 q=vec2((fract(x/cw)-.5)*cw,0.);
    float ch=3.7; float y=top-1.1; float iy=floor(y/ch); q.y=ch-mod(y,ch)-.55;
    float r=hash(vec2(ix,iy)+seed*57.);
    vec3 lime=mix(base,vec3(1.,.96,.88),.8);
    base=mix(base,lime,max(line(top-.75,.07),line(top-1.,.035)));
    if(y>0.&&x>0.&&x<dim.x-.6&&uv.y>1.2&&dist<240.){
      float hw=min(.78,cw*.3); float a=arch(q,hw,2.5); float frame=arch(q+vec2(0.,.16),hw+.2,2.85);
      base=mix(base,lime,step(abs(frame),.055));
      base=mix(base,lime,step(length(vec2(q.x,q.y-2.95))-.13,0.));
      if(a<0.){
        float shut=step(.62,r);
        vec3 glass=mix(vec3(.23,.17,.33),vec3(.16,.42,.43),shut);
        float bars=max(line(q.x,.03),max(grid(q.y,.62,.022),shut*grid(q.y,.2,.02)));
        base=mix(glass,glass*.55,bars);
        float lamp=step(.45,fract(r*7.3))*uNight*on;
        base=mix(base,mix(vec3(1.,.77,.3),vec3(1.,.42,.55),step(.8,r)),lamp*(1.-bars*.6)); glow=lamp;
      }
      float fine=1.-smoothstep(40.,130.,dist);
      ink=max(ink,line(a,.028)*fine);
      float sill=max(abs(q.x)-hw-.3,abs(q.y+.09)-.09); base=mix(base,lime,step(sill,0.)); ink=max(ink,line(sill,.022)*fine);
    }
    ink=max(ink,step(.988,vnoise(uv*vec2(.6,7.)+seed*70.))*.3*near);
    fall=smoothstep(1.,20.,top); under=1.-smoothstep(1.05,2.1,top);
  } else if(style<3.5){                           // run-on wall: indigo block print
    vec2 g=uv/1.5; vec2 f=fract(g)-.5; vec2 i=floor(g);
    float petal=length(f)-.25-.07*cos(atan(f.y,f.x)*6.);
    float dotp=length(fract(g+.5)-.5)-.07;
    base=mix(base,vec3(.93,.95,1.),max(step(petal,0.)*step(.09,length(f)),step(dotp,0.)));
    float band=step(e.y,.42); base=mix(base,vec3(1.,.7,.1),band); ink=max(ink,line(e.y-.42,.03));
    float run=fract(uv.x*.25-uTime*.35); base=mix(base,vec3(1.,.97,.9),band*step(run,.22));
    keep=1.;
  } else if(style<4.5){                           // water or dye
    vec2 p=vP.xz; float t=uTime*.35;
    float w1=vnoise(p*vec2(.16,.5)+vec2(t,t*.6)); float w2=vnoise(p*vec2(.4,1.4)-vec2(t*.8,0.));
    float crest=line(w1-.52,.014)*step(.45,w2); float glint=step(.8,w2)*step(.55,w1);
    base=mix(base,base*.82,step(w1,.36)); base=mix(base,vec3(1.,.97,.9),max(crest,glint)*(1.-smoothstep(60.,220.,dist)));
  } else if(style<5.5){                           // cloth: border stripes
    float b=step(e.y,.22)+step(abs(e.y-.5),.07); base=mix(base,vec3(1.,.95,.84),clamp(b,0.,1.));
    float m=length(fract(uv/.9)-.5)-.12; base=mix(base,base*.72,step(m,0.)*(1.-clamp(b,0.,1.)));
  } else if(style<6.5){                           // planks
    ink=max(ink,grid(uv.y,.5,.02)*near*.7); base*=mix(1.,.88,step(.5,hash(vec2(floor(uv.y/.5+.5),seed*40.))));
  } else if(style<7.5){                           // unlit glow
    glow=1.; keep=1.;
  } else if(style<8.5){                           // sign from the atlas
    vec4 t=texture2D(uAtlas,uv); base=t.rgb; keep=.0; glow=uNight*on;
  } else if(style<9.5){                           // metro car: panels, windows and a stripe
    float x=fract(uv.x/2.6); float y=uv.y/dim.y;
    float win=max(abs(x-.5)-.36,abs(y-.66)-.17);
    vec3 pink=vec3(.93,.29,.5); base=mix(base,pink,step(abs(y-.3),.07)+step(abs(y-.18),.02));
    if(win<0.){ base=mix(vec3(.17,.2,.34),vec3(.32,.4,.56),step(.55,fract((uv.x+uv.y)*.4))); }
    ink=max(ink,max(line(win,.012),grid(uv.x,5.2,.025)));
  } else if(style<10.5){                          // brickwork, stepwell stone
    float row=floor(uv.y/.55); ink=max(ink,max(grid(uv.y,.55,.016),grid(uv.x+mod(row,2.)*.6,1.2,.016)*1.)*.4*near);
    base*=mix(1.,.9,step(.6,hash(vec2(floor((uv.x+mod(row,2.)*.6)/1.2),row)+seed*20.)));
  } else {                                        // hazard stripes
    base=mix(base,vec3(.14,.07,.17),step(.5,fract((uv.x+uv.y)*.55))); keep=1.;
  }

  /* what the festival leaves on roofs and walls; never on signals, water, signs or run-on walls */
  float flatTop=step(.7,N.y);
  #if BEADS
  float halo=0.; vec3 bead=uBeadA;
  #endif
  #if SKIN>0
  if(uView<.5&&vMeta.y<.5&&dist<240.&&(style<2.5||style>4.5&&style<6.5||style>8.5&&style<10.5)){
    #if SKIN==1                                    // snow: drifts on top, a ragged cap on every parapet
      float s=0.; if(flatTop>.5) s=step(.47,vnoise(vP.xz*.42)*.72+vnoise(vP.xz*1.7)*.28);
      else if(style>1.5&&style<2.5&&dim.y-uv.y<.9) s=step(dim.y-uv.y,.22+.6*vnoise(vec2(uv.x*1.15,seed*40.)));
      base=mix(base,mix(vec3(.94,.97,1.),vec3(.66,.67,.78),uNight),s); ink*=1.-s*.75;
    #elif SKIN==2                                  // gulal: thrown handfuls, five colours
      vec2 q=(flatTop>.5?vP.xz:vec2(vP.x+vP.z,vP.y))/5.2; vec2 cell=floor(q); vec2 h=vec2(hash(cell+seed),hash(cell+7.3)); vec2 d=q-cell-.3-h*.4; float far=length(d);
      if(h.y>.18&&far<.6){
        q*=5.2; float r=far*(1.+.5*vnoise(q*1.6)+.45*vnoise(q*5.)); float s=step(r,.17+.24*h.x); if(uRich>.5&&dist<90.) s=max(s*.9,step(.76,vnoise(q*6.))*step(r,.6)*.7); else s*=.9;
        float k=fract(h.x*7.7+h.y*3.1)*5.; vec3 g=k<1.?vec3(.94,.2,.52):k<2.?vec3(1.,.76,.1):k<3.?vec3(.2,.7,.38):k<4.?vec3(.55,.28,.8):vec3(.1,.66,.76); base=mix(base,g,s); ink*=1.-step(.1,s)*.5; }
    #else                                          // rain: dark wet stone, puddles that hold the sky, rings where drops land
      base*=mix(.94,.84,flatTop);
      if(flatTop>.5){ float m=vnoise(vP.xz*.34)*.75+vnoise(vP.xz*1.3)*.25; float pud=step(.6,m); base=mix(base,mix(uSkyB,vec3(1.),.12),pud*.62); ink=max(ink,line(m-.6,.012)*.5*near);
        if(uRich>.5&&dist<45.){ vec2 g=vP.xz/1.3; vec2 c=floor(g); float t=fract(uTime*.8+hash(c)*9.); float rr=length(fract(g)-.5-(vec2(hash(c+3.),hash(c+8.))-.5)*.4); base=mix(base,vec3(1.),pud*near*line(rr-t*.34,.018)*(1.-t)); } }
    #endif
  }
  #endif
  #if BEADS
  if(uView<.5&&dist<190.&&(style>.5&&style<2.5||style>9.5&&style<10.5&&dim.y>3.&&dim.x>3.&&flatTop<.5)){ /* a row along each roof edge, a swag under each parapet */
    float bd=9.,n=0.,cord=9.; float fine=1.-smoothstep(110.,190.,dist);
    if(style<1.5){ n=(e.x<e.y?uv.y:uv.x)/1.15; bd=length(vec2((fract(n)-.5)*1.15,edge-.2))-.17; }
    else { float top=dim.y-uv.y; if(top<2.6){ float s=fract(uv.x/4.6); n=uv.x/.77; float c=(floor(n)+.5)*.77; float q=fract(c/4.6); cord=top-.8-4.2*s*(1.-s); bd=length(vec2((fract(n)-.5)*.77,top-.8-4.2*q*(1.-q)))-.2; } }
    float hit=step(bd,0.)*step(.35,fine); bead=mod(floor(n),2.)<.5?uBeadA:uBeadB; ink=max(ink,line(cord,.025)*near); ink=max(ink*(1.-hit),line(bd,.03)*near*(1.-uBead.y));
    base=mix(base,bead,hit); glow=max(glow,hit*uBead.y*on); halo=uBead.y*on*fine*(1.-smoothstep(.0,.75,bd))*(1.-hit);
  }
  #endif

  float ndl=dot(N,uSun); lit=step(.02,ndl);
  if(lit>.5 && uView<.5) lit=smoothstep(.2,.8,shadowAt(vP));
  if(uView>.5) lit=step(.0,dot(N,normalize(uSun+vec3(0.,.55,0.))));
  float topf=step(.7,N.y); float side=mix(.93,1.,topf);
  vec3 shaded=mix(mix(base*uShade,base*.7,.42),base*uLight*side,lit);
  if(uRich>.5){ /* walls warm at the parapet and cool towards the street, a sunlit edge, and print dots in distant shade */
    float k=1.-glow; shaded*=mix(vec3(1.05,1.02,.97),vec3(.74,.68,.86),fall*k)*(1.-.2*under*k); shaded+=uLight*lit*(1.-topf)*(1.-smoothstep(.06,.32,edge))*step(3.,min(dim.x,dim.y))*step(max(dim.x,dim.y),98.)*.13*near*k;
    float am=(1.-lit)*(1.-topf*.5)*smoothstep(18.,60.,dist)*(1.-smoothstep(150.,300.,dist))*k;
    if(am>.01){ float dt=length(fract(mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/uDot)-.5); shaded*=1.-.14*(1.-smoothstep(.26,.36,dt))*am; }
  }
  /* hatching inside shadow, close up only */
  float hs=grid((vP.x+vP.z)*.72+vP.y*1.05,.42,.028)*(1.-lit)*near*.32*(1.-topf*.4);
  shaded=mix(shaded,shaded*.72,hs);

  /* offline: line art on paper, but signal colours stay */
  float lum=dot(base,vec3(.3,.55,.15));
  vec3 paper=uPaper*mix(vec3(.79,.77,.85),vec3(1.),lit)*mix(.9,1.03,smoothstep(.1,.75,lum));
  float colour=max(on,keep*.92);
  vec3 c=mix(paper,shaded,colour);
  c=mix(c,base,clamp(glow,0.,1.)*max(on,keep));
  #if BEADS
  c=mix(c,bead,halo*halo*.75);
  #endif
  if(style>6.5&&style<7.5) c=base;
  c=mix(c,vec3(1.,.82,.25),wv.y*(1.-keep));

  /* landing marker straight under the runner */
  float below=uFeet.y-vP.y; float ring=distance(vP.xz,uFeet.xz);
  if(topf>.5&&below>-.3&&below<60.&&uView<.5){
    float r=.42+min(below,14.)*.03; float blob=step(ring,r);
    c=mix(c,c*vec3(.52,.44,.6),blob); if(below>1.2) ink=max(ink,line(ring-r-.12,.035));
  }
  vec3 inkc=vec3(.145,.07,.18);
  c=mix(c,inkc,clamp(ink,0.,1.)*mix(.75,1.,on));
  float fog=smoothstep(uFog.x,uFog.y,dist)*.96*(1.-uView);
  c=mix(c,mix(uPaper,uFogCol,max(on,.35)),fog);
  c=mix(c,vec3(1.),uHit); c*=uTint;
  gl_FragColor=vec4(c,id);
}`;

const shared = names => Object.fromEntries(names.map(n => [n, U[n]]));
const surfaceUniforms = ['uTime', 'uSun', 'uLight', 'uShade', 'uFogCol', 'uFog', 'uPaper', 'uNight', 'uWave', 'uFeet', 'uShadow', 'uShadowMat', 'uAtlas', 'uFlash', 'uDot', 'uRich', 'uBead', 'uBeadA', 'uBeadB', 'uSkyB'];
/* The festival's surfaces are compiled in, so a festival without snow or lights pays nothing for them. */
const defines = { SKIN: 0, BEADS: 0 }, inked = new Set();
export function inkMaterial({ view = false, double = false } = {}) {
  const m = new T.ShaderMaterial({ defines,
    vertexShader: vert, fragmentShader: frag, side: double ? T.DoubleSide : T.FrontSide, blending: T.NoBlending,
    uniforms: { ...shared(surfaceUniforms), uTint: { value: new T.Vector3(1, 1, 1) }, uHit: { value: 0 }, uFar: { value: 0 }, uView: { value: view ? 1 : 0 } }
  });
  m.defines = defines; inked.add(m); m.addEventListener('dispose', () => inked.delete(m)); return m;
}

/* ---------- sky ---------- */
const skyMat = new T.ShaderMaterial({
  depthWrite: false, depthTest: true, depthFunc: T.LessEqualDepth, blending: T.NoBlending, side: T.BackSide, /* drawn last, only where nothing covers it */
  uniforms: shared(['uSun', 'uSkyA', 'uSkyB', 'uSkyC', 'uCloud', 'uCloudShade', 'uSunCol', 'uCloudAmt', 'uPaper', 'uNight', 'uTime', 'uWave', 'uDot', 'uRich']),
  vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=(projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.)).xyww; }`,
  fragmentShader: `precision highp float; varying vec3 vD;
    uniform vec3 uSun,uSkyA,uSkyB,uSkyC,uCloud,uCloudShade,uSunCol,uPaper; uniform float uCloudAmt,uNight,uDot,uRich;
    ${WAVE_GLSL}
    float fbm(vec2 p){ return vnoise(p)*.55+vnoise(p*2.1+7.)*.28+vnoise(p*4.3+3.)*.17; }
    void main(){
      vec3 d=normalize(vD); float h=clamp(d.y*1.35+.04,0.,1.);
      float hh=pow(h,.62)*9.; float b=floor(hh);
      if(uRich>.5) b+=step(length(fract(mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/(uDot*1.5))-.5),.62*smoothstep(.45,1.,fract(hh))); b/=8.; /* dots between the bands */
      vec3 c=b<.45?mix(uSkyC,uSkyB,b/.45):mix(uSkyB,uSkyA,(b-.45)/.55);
      float id=.02;
      vec3 sn=normalize(uSun); float s=dot(d,sn);
      if(uRich>.5&&s>.35){ vec3 sx=normalize(cross(vec3(0.,1.,0.),sn)); float a=atan(dot(d,cross(sn,sx)),dot(d,sx)); c=mix(c,uSunCol,step(.5,fract(a*2.5465+uTime*.012))*smoothstep(.35,.99,s)*mix(.3,.1,uNight)); } /* slow sun rays */ float disc=step(mix(.9965,.9978,uNight),s);
      c=mix(c,mix(c,uSunCol,.35),step(.984,s)); c=mix(c,uSunCol,disc); if(disc>.5) id=.1;
      if(uNight>.5&&d.y>.05){ vec2 g=d.xz/(d.y+.4)*34.; vec2 f=fract(g)-.5; float r=hash(floor(g));
        c=mix(c,vec3(1.,.95,.8),step(length(f),.07*step(.86,r)*(1.+sin(uTime*2.+r*90.)*.4))); }
      if(d.y>.015){
        vec2 p=d.xz/(d.y+.16)*1.15+vec2(uTime*.006,0.); float v=fbm(p); float t=1.-uCloudAmt;
        float cl=step(t,v); float sh=step(v-fbm(p+normalize(uSun.xz+.001)*.16),.012);
        float fade=smoothstep(.015,.09,d.y); if(cl*fade>.5){ c=mix(uCloud,uCloudShade,sh*.9); id=.06; }
      }
      gl_FragColor=vec4(c,id);
    }`
});

/* ---------- final comic pass ---------- */
const finalMat = new T.ShaderMaterial({
  depthTest: false, depthWrite: false, blending: T.NoBlending,
  uniforms: {
    tCol: { value: null }, tDepth: { value: null }, uPx: { value: new T.Vector2() }, uW: { value: 1 }, uTime: U.uTime,
    uNear: { value: .08 }, uFar: { value: 1400 }, uFogCol: U.uFogCol, uFog: U.uFog, uNight: U.uNight, uInk: { value: new T.Vector3(.145, .07, .18) },
    uSpeed: { value: 0 }, uHurt: { value: 0 }, uIris: { value: 1.6 }, uAspect: { value: 1 }, uFocus: { value: 0 }, uIrisCol: { value: new T.Vector3(.145, .07, .18) }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; varying vec2 vUv;
    uniform sampler2D tCol; uniform highp sampler2D tDepth; uniform vec2 uPx,uFog; uniform float uW,uTime,uNear,uFar,uNight,uSpeed,uHurt,uIris,uAspect,uFocus; uniform vec3 uFogCol,uInk,uIrisCol;
    float hash(float n){ return fract(sin(n*91.7)*43758.5); }
    float lin(float z){ return uNear*uFar/(uFar-z*(uFar-uNear)); }
    void main(){
      vec4 c0=texture2D(tCol,vUv); vec3 c=c0.rgb; float d0=texture2D(tDepth,vUv).r; float dm=d0; float s=0.;
      vec3 bl=vec3(0.);
      for(int i=0;i<8;i++){
        vec2 o=i<4?vec2(i==0?1.:i==1?-1.:0.,i==2?1.:i==3?-1.:0.):vec2(i<6?.71:-.71,i==4||i==6?.71:-.71); o*=uPx*uW;
        vec4 q=texture2D(tCol,vUv+o); float dq=texture2D(tDepth,vUv+o).r; dm=min(dm,dq);
        s+=step(.0019,abs(q.a-c0.a))*step(.006,min(q.a,c0.a)); /* id 1 is soft: rain, snow and sparks get no ink line */
        if(uNight>.5){ vec3 g=texture2D(tCol,vUv+o*(i<4?8.:17.)).rgb; bl+=max(g-.66,0.)*(i<4?2.:1.4); }
      }
      float dist=lin(dm); float fade=1.-smoothstep(90.,uFog.y*.8,dist)*.86;
      float e=smoothstep(.2,3.2,s)*fade;
      vec3 ink=mix(uInk,uFogCol*.72,smoothstep(uFog.x,uFog.y,dist)*.8);
      c=mix(c,ink,e); c+=bl*.09;
      vec2 p=(vUv-.5)*vec2(uAspect,1.); float r=length(p);
      if(uSpeed>.01){                              // comic speed lines at the edge of the panel
        float a=atan(p.y,p.x); float k=floor(a*34.); float t=floor(uTime*22.);
        float h=hash(k+t*13.); float len=mix(.98,.46,uSpeed*h);
        float w=(1.-smoothstep(.0,.5,abs(fract(a*34.)-.5)))*.9;
        c=mix(c,vec3(1.,.98,.93),step(.62,h)*step(len+(1.-w)*.3,r)*uSpeed*.8);
      }
      if(uHurt>.01){                               // halftone dots
        vec2 g=gl_FragCoord.xy/(uPx.x>0.?max(6.,9./(uPx.x*1200.)):9.); vec2 f=fract(g)-.5;
        float amt=smoothstep(1.05-uHurt*.5,1.5,r*1.35)*min(1.,uHurt*1.6); c=mix(c,vec3(.91,.2,.13),step(length(f),amt*.72));
      }
      float iris=r-uIris; float ip=step(0.,iris); c=mix(c,uIrisCol,ip); c=mix(c,vec3(1.,.7,.1),step(-.018,iris)*(1.-ip));
      gl_FragColor=vec4(c,1.);
    }`
});
export const F = finalMat.uniforms;

/* Takes the stair steps off every ink line. The first thing to go when a device falls behind. */
const smoothMat = new T.ShaderMaterial({
  depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { t: { value: null }, px: { value: new T.Vector2() } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; const vec3 L=vec3(.299,.587,.114);
    void main(){
      vec3 m=texture2D(t,vUv).rgb; float a=dot(texture2D(t,vUv-px).rgb,L),b=dot(texture2D(t,vUv+px*vec2(1.,-1.)).rgb,L),c=dot(texture2D(t,vUv+px*vec2(-1.,1.)).rgb,L),d=dot(texture2D(t,vUv+px).rgb,L),e=dot(m,L);
      float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
      if(hi-lo<max(.04,hi*.1)){ gl_FragColor=vec4(m,1.); return; }
      vec2 dir=vec2(c+d-a-b,a+c-b-d); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((a+b+c+d)*.03125,.0078)),-6.,6.)*px;
      vec3 p=.5*(texture2D(t,vUv-dir*.1667).rgb+texture2D(t,vUv+dir*.1667).rgb),q=p*.5+.25*(texture2D(t,vUv-dir*.5).rgb+texture2D(t,vUv+dir*.5).rgb); float z=dot(q,L);
      gl_FragColor=vec4(z<lo||z>hi?p:q,1.);
    }`
});

const shadowMat = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexShader: `void main(){ vec3 p=position;
    #ifdef USE_INSTANCING
      p=(instanceMatrix*vec4(p,1.)).xyz;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }'
});

/* ---------- renderer ---------- */
export class Ink {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.shadowMap.enabled = false;
    this.scene = new T.Scene(); this.view = new T.Scene();
    this.cam = new T.PerspectiveCamera(78, 1, .08, 1400); this.cam.layers.enable(1); /* layer 1: drawn, but throws no shadow */ this.vcam = new T.PerspectiveCamera(58, 1, .02, 20);
    this.sky = new T.Mesh(new T.BoxGeometry(10, 10, 10), skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = 10;
    this.scene.add(this.sky);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), finalMat); this.quad.frustumCulled = false;
    this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scam = new T.OrthographicCamera(-70, 70, 70, -70, 1, 420);
    this.srt = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    U.uShadow.value = this.srt.depthTexture; U.uAtlas.value = atlas();
    this.scale = opt.quality === 'auto' ? save.scale || 1 : 1; this.slow = 0; this.fast = 0; this.rich = save.rich !== false; this.drops = 0; this.frame = 0; this.shadowAt = new T.Vector3(1e9, 0, 0); this.shadowOn = -99;
    this.resize();
  }
  resize() {
    const w = this.r.domElement.clientWidth || innerWidth, h = this.r.domElement.clientHeight || innerHeight; const cap = { low: 1, auto: 1.5, high: 2 }[opt.quality] || 1.5;
    this.pr = Math.min(devicePixelRatio || 1, cap) * this.scale;
    this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false);
    const W = Math.max(2, Math.floor(w * this.pr)), H = Math.max(2, Math.floor(h * this.pr));
    this.rt?.dispose(); this.rt?.depthTexture?.dispose();
    this.rt = new T.WebGLRenderTarget(W, H, { depthTexture: new T.DepthTexture(W, H, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    F.tCol.value = this.rt.texture; F.tDepth.value = this.rt.depthTexture; F.uPx.value.set(1 / W, 1 / H);
    this.smoothed?.dispose(); this.smoothed = null; const rich = U.uRich.value = this.rich && opt.quality !== 'low' ? 1 : 0; U.uDot.value = 5 * clamp(H / 810, .8, 2.4);
    if (rich) { this.smoothed = new T.WebGLRenderTarget(W, H, { depthBuffer: false }); smoothMat.uniforms.t.value = this.smoothed.texture; smoothMat.uniforms.px.value.set(1 / W, 1 / H); }
    F.uW.value = clamp(H / 760, 1, 2.2); F.uAspect.value = w / h;
    this.cam.aspect = this.vcam.aspect = w / h; this.cam.updateProjectionMatrix(); this.vcam.updateProjectionMatrix();
  }
  /* When the frame rate leaves the comfortable range, first drop the extra shading, then resolution. After two tries the extras stay off. */
  adapt(dt) {
    if (opt.quality !== 'auto' || dt > .2) return;
    this.slow = dt > .0225 ? this.slow + dt : Math.max(0, this.slow - dt * 2);
    this.fast = dt < .0175 ? this.fast + dt : 0;
    if (this.slow > 1.2 && this.rich) { this.rich = save.rich = false; this.drops++; this.slow = this.fast = 0; this.resize(); }
    else if (this.fast > 14 && this.scale >= 1 && !this.rich && this.drops < 2) { this.rich = save.rich = true; this.fast = 0; this.resize(); }
    else if (this.slow > 1.2 && this.scale > .55) { this.scale = Math.max(.55, this.scale * .85); this.slow = this.fast = 0; save.scale = this.scale; this.resize(); }
    else if (this.fast > 14 && this.scale < 1) { this.scale = Math.min(1, this.scale * 1.1); this.fast = 0; save.scale = this.scale; this.resize(); }
  }
  shadows(focus) {
    const R = 70, texel = 2 * R / 2048 * 16; const s = U.uSun.value;
    const f = new T.Vector3(Math.round(focus.x / texel) * texel, Math.round(focus.y / texel) * texel, Math.round(focus.z / texel) * texel);
    /* The city stands still: redraw when the view has moved on, and a few times a second for kites and lifts. */
    if (f.distanceToSquared(this.shadowAt) < 100 && this.frame - this.shadowOn < (this.scale < .8 ? 6 : 4)) return;
    this.shadowOn = this.frame;
    this.shadowAt.copy(f); const c = this.scam;
    c.position.copy(f).addScaledVector(s, 200); c.up.set(0, 1, 0); if (Math.abs(s.y) > .98) c.up.set(0, 0, 1); c.lookAt(f); c.updateMatrixWorld(); c.updateProjectionMatrix();
    U.uShadowMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    this.sky.visible = false; this.scene.overrideMaterial = shadowMat; const keep = U.uShadow.value; U.uShadow.value = null;
    this.r.setRenderTarget(this.srt); this.r.clear(true, true, false); this.r.render(this.scene, c);
    this.scene.overrideMaterial = null; this.sky.visible = true; U.uShadow.value = keep;
  }
  render(focus, showView) {
    const r = this.r; this.frame++;
    this.shadows(focus);
    r.setRenderTarget(this.rt); r.clear(true, true, false); r.render(this.scene, this.cam);
    if (showView) { const gl = r.getContext(); gl.depthRange(0, .01); r.render(this.view, this.vcam); gl.depthRange(0, 1); }
    this.quad.material = finalMat; r.setRenderTarget(this.smoothed); r.render(this.qs, this.qc);
    if (this.smoothed) { this.quad.material = smoothMat; r.setRenderTarget(null); r.render(this.qs, this.qc); }
  }
}

/* skin 0 to 3 and beads { a, b, glow }, from the festival */
export function setSkin(skin = 0, beads = null) {
  if (beads) { U.uBead.value.set(1, beads.glow || 0); col(beads.a, U.uBeadA.value); col(beads.b, U.uBeadB.value); }
  if (defines.SKIN !== skin || defines.BEADS !== +!!beads) { defines.SKIN = skin; defines.BEADS = +!!beads; for (const m of inked) m.needsUpdate = true; }
}
export function setMood(p) {
  const az = p.sun[0], el = p.sun[1];
  U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  col(p.light, U.uLight.value); col(p.shade, U.uShade.value); col(p.fog, U.uFogCol.value); col(p.paper || 0xfff4e0, U.uPaper.value);
  col(p.sky[0], U.uSkyA.value); col(p.sky[1], U.uSkyB.value); col(p.sky[2], U.uSkyC.value);
  col(p.cloud[0], U.uCloud.value); col(p.cloud[1], U.uCloudShade.value); col(p.sunCol || 0xfff6cf, U.uSunCol.value);
  U.uCloudAmt.value = p.clouds ?? .48; U.uNight.value = p.night ? 1 : 0; U.uFog.value.set(...(p.fogRange || [70, 420]));
}
let waveNext = 0; const waveTarget = new Array(WAVES).fill(-1); const waveSpeed = new Array(WAVES).fill(60);
export function resetWaves() { waveNext = 0; for (let i = 0; i < WAVES; i++) { U.uWave.value[i].w = -1; waveTarget[i] = -1; } }
export function addWave(x, y, z, radius, start = 0, speed = 60) {
  const i = waveNext++ % WAVES; U.uWave.value[i].set(x, y, z, Math.max(.01, start)); waveTarget[i] = radius; waveSpeed[i] = speed;
}
export function stepWaves(dt) {
  for (let i = 0; i < WAVES; i++) { const w = U.uWave.value[i]; if (w.w >= 0 && w.w < waveTarget[i]) w.w = Math.min(waveTarget[i], w.w + waveSpeed[i] * dt * (1 + w.w * .012)); }
}
