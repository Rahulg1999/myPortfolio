// The loading screen: Jaipur is surveyed, drawn as a blueprint, then painted.
// It runs in a worker, so it keeps moving while the page builds the 3D city.
// Every wall is a flat polygon with a time to appear, projected by hand here.

const TAU = Math.PI*2;
const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
const ease = v => 1-Math.pow(1-clamp(v),3);
const coral=[231,109,81], terra=[200,88,66], cream=[255,231,186], ochre=[255,176,62], amber=[243,171,72],
  pink=[238,122,98], plum=[64,38,72], teal=[25,121,123], leaf=[64,150,88], deep=[34,104,84], shade=[72,32,56], sand=[226,164,120];

function model(){
  const groups = [];
  let wall = null; // the last broad wall, so its windows sort together with it
  let polys, from = 0, to = 1, base = 0, top = 10;
  const group = (x,z,a,b,low,high,make) => { polys = []; from = a; to = b; base = low; top = high; make(); groups.push({x,z,polys}); };
  function poly(points,normal,color,bias=0,on=null){
    const y = points.reduce((s,p) => s+p[1],0)/points.length;
    const x = points[0][0]+points[0][2]*.7, jitter = Math.abs(Math.sin(x*12.99+y*7.1))*.12;
    polys.push({p:points,n:normal,c:color,bias,on,at:from+(to-from)*clamp((y-base)/(top-base)*.88+jitter)});
  }
  function box(x,y,z,w,h,d,c){
    const a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h;
    if(w>2 && h>1.2) wall=[x,y+h/2,f];
    poly([[a,y,f],[b,y,f],[b,t,f],[a,t,f]],[0,0,1],c);
    poly([[b,y,f],[b,y,e],[b,t,e],[b,t,f]],[1,0,0],c);
    poly([[a,y,e],[a,y,f],[a,t,f],[a,t,e]],[-1,0,0],c);
    poly([[a,t,f],[b,t,f],[b,t,e],[a,t,e]],[0,1,0],c);
  }
  function round(x,y,z,rings,c,n=8){
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){
      const [r0,h0]=rings[k],[r1,h1]=rings[k+1],a=(i+.5)*TAU/n,b=(i+1.5)*TAU/n,m=(a+b)/2;
      const q=[[x+r0*Math.cos(a),y+h0,z+r0*Math.sin(a)],[x+r0*Math.cos(b),y+h0,z+r0*Math.sin(b)]];
      if(r1>.01) q.push([x+r1*Math.cos(b),y+h1,z+r1*Math.sin(b)]);
      q.push([x+r1*Math.cos(a),y+h1,z+r1*Math.sin(a)]);
      const s=Math.max(.15,h1-h0),l=r0-r1,v=Math.hypot(s,l);
      poly(q,[Math.cos(m)*s/v,l/v,Math.sin(m)*s/v],c);
    }
  }
  const dome = (x,y,z,r,c) => { round(x,y,z,[[r,0],[r*.94,r*.42],[r*.62,r*.86],[.05,r*1.16]],c); round(x,y+r*1.1,z,[[r*.12,0],[0,r*.6]],ochre,4); };
  const arch = (x,y,z,w,h,c,bias=.6) => {
    const p=[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h*.62,z],[x+w*.33,y+h*.84,z],[x,y+h,z],[x-w*.33,y+h*.84,z],[x-w/2,y+h*.62,z]];
    poly(p,[0,0,1],c,bias,wall);
  };
  function kiosk(x,y,z,r,c){
    for(const i of [-1,1]) for(const j of [-1,1]) box(x+i*r*.6,y,z+j*r*.6,r*.2,r*1.25,r*.2,cream);
    box(x,y+r*1.25,z,r*2,r*.22,r*2,cream); dome(x,y+r*1.47,z,r*.86,c);
  }
  // Hawa Mahal. Five storeys of little windows, stepping in as they climb.
  group(0,-1,.10,.62,0,14,() => {
    const rows=[13,13,11,9,5], u=1.5, floor=2.35;
    box(0,0,-1,rows[0]*u+1.4,.5,5,terra);
    rows.forEach((n,k) => {
      const y=.5+k*floor, d=4-k*.36, z=-1.4, w=n*u, face=z+d/2;
      box(0,y,z,w,floor-.24,d,k%2?pink:coral);
      box(0,y+floor-.24,z,w+.5,.24,d+.4,cream);
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*u;
        arch(x,y+.36,face+.03,1.02,1.62,cream,.5); arch(x,y+.44,face+.05,.7,1.36,shade,.8);
        if(Math.abs(i-(n-1)/2)>((rows[k+1]||0)-1)/2-.01) dome(x,y+floor,z+d/2-.7,k===4&&i===2?.95:.58,[255,148,114]);
      }
    });
  });
  // The city gate on the left.
  group(-19,3,.04,.40,0,11,() => {
    for(const s of [-1,1]){ box(-19+s*4,0,3,2.7,7.6,3.2,coral); box(-19+s*4,7.6,3,3.1,.3,3.6,cream);
      arch(-19+s*4,1,4.63,1.3,2.6,cream,.5); arch(-19+s*4,1,4.66,.95,2.2,shade,.8);
      arch(-19+s*4,4.3,4.63,1.3,2.4,cream,.5); arch(-19+s*4,4.3,4.66,.95,2,shade,.8); kiosk(-19+s*4,7.9,3,1.05,coral); }
    box(-19,6,3,5.4,1.9,2.6,pink); box(-19,7.9,3,5.6,.26,3,cream);
    for(let i=-2;i<=2;i++) box(-19+i*1.1,8.16,3,.6,.6,.6,terra);
  });
  // Jal Mahal on its lake to the right.
  group(20,4,.24,.72,0,9,() => {
    box(20,0,3,11.5,.6,5.4,terra); box(20,.6,3,11,2.9,5,amber); box(20,3.5,3,11.5,.26,5.5,cream);
    for(let i=0;i<8;i++){ const x=20+(i-3.5)*1.24; arch(x,.95,5.53,.98,2.1,cream,.5); arch(x,.95,5.56,.72,1.8,shade,.8); }
    for(const s of [-1,1]) for(const q of [-1,1]) kiosk(20+s*4.9,3.76,3+q*1.9,.86,amber);
    box(20,3.76,3,3.8,1.6,2.6,ochre); box(20,5.36,3,4.1,.2,2.9,cream); kiosk(20,5.56,3,.95,amber);
    for(const i of [-1,0,1]) arch(20+i*1.15,3.95,4.33,.72,1.15,shade,.8);
  });
  // Amber Fort on the ridge behind.
  group(3,-17,.36,.80,2,15,() => {
    box(3,2,-17,34,5.2,5,sand); box(3,7.2,-17,34.6,.3,5.5,cream);
    for(let i=0;i<17;i++) box(3+(i-8)*2,7.5,-14.7,1.1,.8,.5,amber);
    for(const s of [-1,1]){ round(3+s*17,0,-16,[[2.5,2],[2.3,9.4]],amber); kiosk(3+s*17,9.4,-16,1.3,ochre); }
    box(-5,7.5,-18,12,3.4,3.6,amber); box(-5,10.9,-18,12.5,.26,4,cream);
    for(let i=0;i<7;i++) arch(-5+(i-3)*1.6,8.1,-16.17,1,2,shade,.8);
    box(10,7.5,-18,9,2.4,3.4,sand); for(let i=0;i<5;i++) arch(10+(i-2)*1.6,8,-16.27,.9,1.6,shade,.8);
    for(const x of [-9.5,-.5,10]) kiosk(x,x>5?9.9:11.2,-18,1.1,ochre);
  });
  const house=(x,z,w,h,c,a,b) => group(x,z,a,b,0,h+2,() => {
    box(x,0,z,w,h,3.4,c); box(x,h,z,w+.4,.24,3.8,cream);
    const n=Math.round(w/1.5); for(let k=0;k<Math.floor(h/2.4);k++) for(let i=0;i<n;i++) arch(x+(i-(n-1)/2)*1.5,.5+k*2.4,z+1.73,.86,1.6,shade,.8);
    dome(x,h+.24,z,.9,c);
  });
  house(-13,-7,6,5,sand,.18,.5); house(-29,-3,7,5,amber,.3,.62); house(13,-7,5,4.8,pink,.3,.6); house(31,-4,7,5,coral,.42,.74); house(-23,-12,6,7.4,pink,.4,.7);
  const palm=(x,z,h,a) => group(x,z,a,a+.2,0,h+1,() => {
    box(x,0,z,.34,h,.34,[150,86,60]);
    for(let i=0;i<8;i++){ const g=i*TAU/8+x,dx=Math.cos(g),dz=Math.sin(g),l=2.2+.3*Math.sin(i*3),w=.34;
      poly([[x,h,z],[x+dx*l*.5-dz*w,h+.62,z+dz*l*.5+dx*w],[x+dx*l,h-.5,z+dz*l],[x+dx*l*.5+dz*w,h+.62,z+dz*l*.5-dx*w]],[0,1,0],i%2?leaf:deep); }
  });
  [[-11.5,6.4,5.6,.5],[11.8,6.8,5,.54],[-26.5,6.6,6,.58],[28.5,7.6,5.6,.62],[-12.4,1,6.6,.6],[13,1.6,6.2,.64]].forEach(p => palm(...p));
  return groups;
}

export function createScene(ctx){
  const groups = model();
  let W=1,H=1,k=1,reduced=false,goal=.03,shown=0,label='Unrolling the map',ready=false,finished=false,t0=0,last=0,labelAt=0,oldLabel='';
  let cx=0,cy=0,cz=0,sa=0,ca=1,sp=0,cp=1,F=1,mx=0,my=0;
  const project = (x,y,z) => {
    const dx=x-cx,dy=y-cy,dz=z-cz, a=dx*ca-dz*sa, b=dx*sa+dz*ca, v=dy*cp+b*sp, d=Math.max(1,dy*sp-b*cp);
    return [mx+a/d*F,my-v/d*F,d];
  };
  const rgb = (c,a) => `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
  function path(q){ ctx.beginPath(); q.forEach((p,i) => i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); }
  function aim(t){
    const narrow = W/H<.8, a = reduced ? .16 : -.34+.5*ease(shown)+.03*Math.sin(t*.4);
    const dist = narrow ? 58 : 46;
    sa=Math.sin(a); ca=Math.cos(a); const pitch=narrow?-.27:-.2; sp=Math.sin(pitch); cp=Math.cos(pitch);
    const ty=5.4; cx=dist*cp*sa; cz=dist*cp*ca; cy=ty-dist*sp;
    F=Math.min(H*1.32,W*(narrow?1.7:1.02)); mx=W/2; my=H*(narrow?.53:.49); LEFT=narrow?-9.5:-16; RIGHT=-LEFT;
  }
  function rover(x,z,t){
    // A paper-cut jeep that drives the progress bar.
    const [u,v,d]=project(x,0,z), s=F/d;
    ctx.save(); ctx.translate(u,v+(reduced?0:Math.sin(t*22)*.02*s)); ctx.scale(s,s);
    const r=(c,x,y,w,h,q=.12) => { ctx.fillStyle=c; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x,-y-h,w,h,q) : ctx.rect(x,-y-h,w,h); ctx.fill(); };
    const g=ctx.createLinearGradient(1.6,0,8,0); g.addColorStop(0,'rgba(255,226,160,.5)'); g.addColorStop(1,'rgba(255,226,160,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(1.7,-1.0); ctx.lineTo(8,-2.1); ctx.lineTo(8,.25); ctx.lineTo(1.7,-.6); ctx.fill();
    r('#1b1224',-1.8,.35,3.6,.4); r('#ffb400',-1.75,.6,3.5,.75); r('#ffb400',-1.75,1.25,2.25,.75,.14); r('#24384a',-1.55,1.38,.85,.48,.06); r('#24384a',-.55,1.38,.85,.48,.06);
    r('#ae4926',-1.5,2.06,1.0,.36); r('#1a7570',-.42,2.06,.7,.32,.15); r('#fff3d6',1.6,.92,.16,.24,.04); r('#211a26',-2.02,.72,.3,.85,.1);
    for(const w of [-1.1,1.1]){ ctx.fillStyle='#17111d'; ctx.beginPath(); ctx.arc(w,-.46,.47,0,TAU); ctx.fill(); ctx.fillStyle='#c9ccd2'; ctx.beginPath(); ctx.arc(w,-.46,.2,0,TAU); ctx.fill();
      ctx.strokeStyle='#17111d'; ctx.lineWidth=.07; const a=x*1.9; ctx.beginPath(); ctx.moveTo(w-Math.cos(a)*.2,-.46-Math.sin(a)*.2); ctx.lineTo(w+Math.cos(a)*.2,-.46+Math.sin(a)*.2); ctx.stroke(); }
    ctx.restore();
  }
  const ROAD=10.6; let LEFT=-16, RIGHT=16;
  function frame(now){
    if(!t0) t0=last=now;
    const t=(now-t0)/1000, dt=Math.min(.05,(now-last)/1000); last=now;
    // Follow the real stages, never faster than the drawing can be enjoyed.
    if(reduced) shown=goal; else shown=Math.min(goal,shown+dt*(ready ? .62 : .40)*(.55+.9*(goal-shown)));
    if(!ready) goal=Math.min(goal+dt*.012,.94);
    const p=shown; aim(t);
    ctx.setTransform(k,0,0,k,0,0); ctx.globalAlpha=1;
    const warm=clamp((p-.55)/.45), sky=ctx.createLinearGradient(0,0,0,H), line=clamp((my+F*sp/cp)/H,.12,.9);
    sky.addColorStop(0,'#1a1230'); sky.addColorStop(line*.55,`rgb(${50+50*warm|0},${30+22*warm|0},${74+10*warm|0})`);
    sky.addColorStop(line,`rgb(${74+150*warm|0},${42+76*warm|0},${88+2*warm|0})`); sky.addColorStop(Math.min(1,line+.012),'#33203f'); sky.addColorStop(1,'#1c1230');
    ctx.fillStyle=sky; ctx.fillRect(0,0,W,H);
    for(let i=0;i<46;i++){ const a=Math.abs(Math.sin(i*91.7)*7919)%1,b=Math.abs(Math.sin(i*37.1)*3571)%1; ctx.fillStyle=`rgba(255,240,220,${(.18+.4*b)*(1-.7*warm)*(.7+.3*Math.sin(t*2+i))})`; ctx.fillRect(a*W,b*H*line*.92,1.6,1.6); }
    // The Aravalli hills, then warm ground as the light comes up.
    const hy=H*line, hill=(seed,h,c) => { ctx.beginPath(); ctx.moveTo(-9,hy+2); const n=11; for(let i=0;i<=n;i++) ctx.lineTo(W*i/n+Math.sin(seed*i*2.3)*W*.03,hy-H*h*(.35+.65*Math.abs(Math.sin(i*1.7+seed)))*ease(p*2.2)); ctx.lineTo(W+9,hy+2); ctx.closePath(); ctx.fillStyle=c; ctx.fill(); };
    hill(1.3,.085,`rgb(${62+74*warm|0},${38+36*warm|0},${84+12*warm|0})`); hill(4.1,.055,`rgb(${50+48*warm|0},${30+24*warm|0},${70+8*warm|0})`);
    const soil=ctx.createLinearGradient(0,hy,0,H); soil.addColorStop(0,`rgba(214,128,96,${.34*warm})`); soil.addColorStop(1,`rgba(120,62,80,${.16*warm})`); ctx.fillStyle=soil; ctx.fillRect(0,hy,W,H-hy);
    // Survey grid, spreading out from the centre.
    ctx.lineWidth=1; const reach=8+44*ease(p*3.2);
    for(let i=-52;i<=52;i+=4){
      const w=Math.sqrt(Math.max(0,reach*reach-i*i)); if(w<1) continue;
      ctx.strokeStyle=`rgba(255,196,140,${.17*(1-Math.abs(i)/62)})`;
      for(const [a,b] of [[[-w,i],[w,i]],[[i,-w],[i,w]]]){
        const u=project(a[0],0,Math.min(a[1],22)),v=project(b[0],0,Math.min(b[1],22)); path([u,v]); ctx.stroke();
      }
    }
    // Lake, then the road that doubles as the progress bar.
    const lake=ease((p-.2)/.2); if(lake>0){
      const q=[]; for(let i=0;i<28;i++){ const a=i*TAU/28; q.push(project(20.5+9.6*lake*Math.cos(a),0,4.6+4.7*lake*Math.sin(a))); }
      path(q); ctx.closePath(); ctx.fillStyle=`rgba(38,132,150,${.25+.45*warm})`; ctx.fill(); ctx.strokeStyle='rgba(140,232,226,.6)'; ctx.stroke();
    }
    const strip=(a,b,z0,z1,c) => { path([project(a,0,z0),project(b,0,z0),project(b,0,z1),project(a,0,z1)]); ctx.closePath(); ctx.fillStyle=c; ctx.fill(); };
    const far=Math.max(38,W/H*26), at=LEFT+(RIGHT-LEFT)*p;
    strip(-far,far,ROAD-1.9,ROAD+1.9,'rgba(78,58,92,.72)'); strip(-far,far,ROAD-2.15,ROAD-1.9,'rgba(255,218,178,.4)'); strip(-far,far,ROAD+1.9,ROAD+2.15,'rgba(255,218,178,.4)');
    for(let x=LEFT;x<RIGHT;x+=1.6) strip(x,x+.9,ROAD-.1,ROAD+.1,x<at?'#ffcf65':'rgba(255,240,220,.22)');
    if(!reduced && p<.98){ const r=(t*17)%46, q=[]; for(let i=0;i<=60;i++){ const a=i*TAU/60,z=r*Math.sin(a)-2; if(z<24) q.push(project(r*Math.cos(a),0,z)); } path(q); ctx.strokeStyle=`rgba(61,220,151,${.5*(1-r/46)})`; ctx.lineWidth=2; ctx.stroke(); }
    // Walls: far groups first, then far faces first.
    const order=groups.map(g => [project(g.x,0,g.z)[2],g]).sort((a,b) => b[0]-a[0]);
    ctx.lineJoin='round';
    for(const [,g] of order){
      const list=[];
      for(const s of g.polys){
        const age=(p-s.at*.80)/.07; if(age<=0) continue;
        const c=s.p[0]; if((cx-c[0])*s.n[0]+(cy-c[1])*s.n[1]+(cz-c[2])*s.n[2]<=0) continue;
        let mxp=0,myp=0,mzp=0,n=1; if(s.on) [mxp,myp,mzp]=s.on; else { n=s.p.length; for(const q of s.p){ mxp+=q[0]; myp+=q[1]; mzp+=q[2]; } }
        list.push([Math.hypot(cx-mxp/n,cy-myp/n,cz-mzp/n)-s.bias,s,age]);
      }
      list.sort((a,b) => b[0]-a[0]);
      for(const [d,s,age] of list){
        const e=ease(age), lift=(1-e)*1.5, q=s.p.map(v => project(v[0],v[1]+lift,v[2]));
        const paint=ease((p-.16-s.at*.80)/.2), mist=clamp((d-34)/70)*.6;
        const light=.60+.30*Math.max(0,s.n[1])+.36*Math.max(0,s.n[0]*-.45+s.n[2]*.72);
        const col=s.c.map((v,i) => { const lit=v*light; return lit+([122,70,104][i]-lit)*mist; });
        path(q); ctx.closePath();
        ctx.fillStyle=rgb([46,28,64].map((v,i) => v+(col[i]-v)*paint),e*(.72+.28*paint)); ctx.fill();
        const fresh=clamp(1-(age-1)/2.2), line=.55*(1-paint)+.10;
        ctx.strokeStyle=fresh>0 ? `rgba(${61+194*(1-fresh)|0},${220+8*(1-fresh)|0},${151+34*(1-fresh)|0},${e*(.35+.55*fresh)})` : `rgba(255,228,186,${line})`;
        ctx.lineWidth=fresh>0 ? 1.25 : .8; ctx.stroke();
        if(fresh>.45 && !reduced){ ctx.fillStyle=`rgba(190,255,220,${fresh})`; for(const v of q) ctx.fillRect(v[0]-1,v[1]-1,2.2,2.2); }
      }
    }
    rover(at,ROAD,t);
    // Caption
    const size=clamp(W*.026,17,25), y=Math.min(H-34,project(0,0,ROAD+2.2)[1]+size*2.5);
    ctx.textAlign='center'; ctx.font=`650 ${size}px "Drive Sans",system-ui,sans-serif`;
    const k2=clamp((t-labelAt)/.3); ctx.fillStyle=`rgba(255,247,232,${k2})`; ctx.fillText(label,W/2,y+(1-k2)*8);
    ctx.font=`500 ${Math.max(13,size*.62)}px "Drive Sans",system-ui,sans-serif`; ctx.fillStyle='rgba(255,220,180,.72)'; ctx.fillText(Math.round(p*100)+'%',W/2,y+size*1.35);
    if(ready && p>.995 && !finished){ finished=true; return true; }
    return false;
  }
  return {
    frame,
    size(w,h,scale){ W=w; H=h; k=scale; },
    still(v){ reduced=v; },
    stage(v,text){ goal=Math.max(goal,v); if(text && text!==label){ label=text; labelAt=(last-t0)/1000; } if(v>=1) ready=true; }
  };
}

// Inside a worker the page sends the canvas and the stages as messages.
if (typeof document === 'undefined'){
  let view, canvas;
  const size = m => { canvas.width=Math.round(m.w*m.dpr); canvas.height=Math.round(m.h*m.dpr); view.size(m.w,m.h,m.dpr); };
  const next = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()),16);
  let on = true;
  const loop = now => { if (!on) return; if (view.frame(now)) postMessage('done'); next(loop); };
  onmessage = ({data:m}) => {
    if (m.canvas){
      canvas = m.canvas; view = createScene(canvas.getContext('2d')); view.still(m.still); size(m); next(loop);
      try { const f = new FontFace('Drive Sans','url('+m.font+')',{weight:'100 1000'}); f.load().then(() => self.fonts.add(f)).catch(() => {}); } catch {}
    } else if (m.stage) view.stage(m.stage,m.label);
    else if (m.w) size(m);
    else if (m.stop){ on = false; close(); }
  };
}
