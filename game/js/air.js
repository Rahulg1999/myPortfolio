/* Small things in the air around the runner: snow, gulal, rain, embers. They live in a box that follows
   the camera. The graphics chip places each one from the clock alone, so they cost next to nothing, and
   a pause, which stops the clock, holds them exactly still. */
import * as T from 'three';
import { Geo } from './mesh.js';
import { U } from './ink.js';
import { matBoth } from './kit.js';
import { fest } from './fest.js';
import { rng, TAU } from './core.js';

const W = 60, H = 34;
const vert = `
attribute vec4 aColor,aMeta,aHome; attribute vec2 aDice; varying vec4 vC;
uniform float uTime,uFall,uWind,uSway,uSpin;
vec3 wrap(vec3 v){ vec3 n=vec3(${W}.,${H}.,${W}.); return mod(v+n*.5,n)-n*.5; }
void main(){
  float t=uTime*aDice.y, b=t*1.3+aDice.x;
  vec3 o=wrap(aHome.xyz+vec3(uWind*t+sin(b)*uSway,-uFall*t,uWind*.4*t+cos(b*.8)*uSway)-cameraPosition); float d=length(o);
  /* never in your face, and gone before the edge of the box */
  float s=aHome.w*clamp((d-1.2)*.5,0.,1.)*clamp((${W / 2}.-d)/6.,0.,1.)*clamp((${H / 2}.-abs(o.y))/3.,0.,1.);
  float u=aDice.x+b*.7*uSpin,v=b*uSpin; vec3 p=position*s;
  p.yz=vec2(p.y*cos(v)-p.z*sin(v),p.y*sin(v)+p.z*cos(v)); p.xz=vec2(p.x*cos(u)+p.z*sin(u),-p.x*sin(u)+p.z*cos(u));
  vC=vec4(aColor.rgb,aMeta.x); gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+o+p,1.);
}`;
const frag = 'precision highp float; varying vec4 vC; void main(){ gl_FragColor=vC; }';

export class Air {
  constructor(scene) { this.scene = scene; this.sets = []; }
  dress() {
    for (const m of this.sets) { m.geometry.dispose(); m.material.dispose(); m.removeFromParent(); } this.sets = []; const a = fest.air; if (!a) return; const r = rng(9), n = Math.ceil(a.n / a.make.length), v = value => ({ value });
    for (const make of a.make) {
      const g = new Geo(); make(g); const q = new T.InstancedBufferGeometry().copy(g.mesh(matBoth).geometry); const home = new Float32Array(n * 4), dice = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) { home.set([r.range(0, W), r.range(0, H), r.range(0, W), r.range(...a.size)], i * 4); dice.set([r() * TAU, r.range(.7, 1.3)], i * 2); }
      q.setAttribute('aHome', new T.InstancedBufferAttribute(home, 4)); q.setAttribute('aDice', new T.InstancedBufferAttribute(dice, 2)); q.instanceCount = n;
      const m = new T.Mesh(q, new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: T.DoubleSide, blending: T.NoBlending, uniforms: { uTime: U.uTime, uFall: v(a.fall), uWind: v(a.wind || 0), uSway: v(a.sway ?? .6), uSpin: v(a.streak ? 0 : a.spin ?? 1) } }));
      m.frustumCulled = false; m.layers.set(1); m.userData.n = n; this.scene.add(m); this.sets.push(m);
    }
  }
  /* how many of them to draw, from 0 to 1: less on slow devices and for people who asked for calm */
  share(v) { for (const m of this.sets) m.geometry.instanceCount = Math.ceil(m.userData.n * v); }
}
