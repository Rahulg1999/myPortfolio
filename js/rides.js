import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// The garage's other three vehicles: a rally coupe, a painted lorry and a
// flying auto-rickshaw. The front faces -Z. Bodies are cut from side profiles,
// so bonnets, screens and tails slope like real panels.
export function createRides({body, mat, canvas, tex, lamps, antenna, plate, tyreGeo}){
  const {shell, trim, lamp, tail, glass, dark, metal, cream, rubber, cloth, canvasRoll} = mat;
  const flat = (color, rough = .7, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness:rough, metalness, envMapIntensity:.5});
  const red = flat(0xb8322a,.5), teal = flat(0x14706c,.5), gold = flat(0xffb52e,.45,.1), sack = flat(0xc99b62,.95), rose = flat(0xd8447a,.6);
  const amberLamp = new THREE.MeshBasicMaterial({color:0xffa62b,toneMapped:false});
  const thrust = new THREE.MeshBasicMaterial({color:0x3ddc97,toneMapped:false});
  const jet = new THREE.MeshBasicMaterial({color:0x3ddc97,transparent:true,opacity:.34,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
  const put = (geo,m,x,y,z,rx = 0,ry = 0,rz = 0) => { const o = new THREE.Mesh(geo,m); o.position.set(x,y,z); o.rotation.set(rx,ry,rz); body.add(o); return o; };
  const rb = (w,h,d,r,m,x,y,z,...turn) => put(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2-.001,h/2-.001,d/2-.001)),m,x,y,z,...turn);
  const bx = (w,h,d,m,x,y,z,...turn) => put(new THREE.BoxGeometry(w,h,d),m,x,y,z,...turn);
  const rod = (r,l,m,x,y,z,axis = 'x',n = 14) => put(new THREE.CylinderGeometry(r,r,l,n),m,x,y,z,axis==='z' ? Math.PI/2 : 0,0,axis==='x' ? Math.PI/2 : 0);
  // Points are [z, y] along the side. The panel is `width` wide, centred on x.
  function panel(points,width,m,x = 0,bevel = .07){
    const shape = new THREE.Shape();
    points.forEach(([z,y],i) => i ? shape.lineTo(z,y) : shape.moveTo(z,y));
    const geo = new THREE.ExtrudeGeometry(shape,{depth:Math.max(.01,width-2*bevel),bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel*.6,bevelOffset:-bevel*.6,bevelSegments:3,curveSegments:6});
    geo.translate(0,0,-(width-2*bevel)/2); geo.rotateY(-Math.PI/2);
    return put(geo,m,x,0,0);
  }
  const both = f => { f(-1); f(1); };
  const pictures = {};
  function picture(name,w,h,draw){
    if (!pictures[name]){
      const [c,g] = canvas(w,h); draw(g,w,h);
      const t = tex(c);
      pictures[name] = new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16,roughness:.55,transparent:name==='seven',envMapIntensity:.35});
    }
    return pictures[name];
  }
  const sign = (m,w,h,x,y,z,ry = 0) => put(new THREE.PlaneGeometry(w,h),m,x,y,z,0,ry);

  function racer(){
    // Underbody, sculpted shell and a separate glasshouse.
    rb(2.46,.26,4.5,.1,dark,0,.47,0);
    panel([[-2.38,.52],[-2.46,.72],[-2.3,.9],[-1.25,1.1],[1.05,1.17],[2.26,1.2],[2.38,1.04],[2.32,.56]],2.3,shell,0,.12);
    panel([[-1.2,1.06],[-.34,1.66],[.72,1.7],[1.86,1.18]],1.86,glass,0,.16);
    panel([[-.40,1.64],[.0,1.73],[.62,1.745],[.8,1.70],[.72,1.64]],1.72,shell,0,.06);
    both(s => {
      // Roof pillars and door line.
      panel([[-1.24,1.08],[-1.1,1.08],[-.28,1.68],[-.42,1.68]],.1,shell,s*.93,.02);
      panel([[.36,1.12],[.56,1.12],[.5,1.7],[.38,1.7]],.1,shell,s*.95,.02);
      panel([[1.05,1.14],[1.98,1.16],[.84,1.72],[.62,1.72]],.12,shell,s*.93,.02);
      // Flared arches over each wheel, with a shadow gap below.
      for (const z of [-1.46,1.46]){
        panel([[z-.78,.62],[z-.62,.98],[z-.32,1.16],[z+.32,1.18],[z+.64,1.0],[z+.8,.62],[z+.56,.62],[z+.36,.92],[z-.36,.92],[z-.56,.62]],.42,shell,s*1.16,.07);
        rod(.6,.2,dark,s*1.03,.56,z,'x',24);
      }
      rb(.16,.17,1.62,.05,dark,s*1.24,.5,0);
      bx(.03,.05,1.5,trim,s*1.262,.62,0);
      rb(.3,.17,.2,.06,shell,s*1.2,1.32,-.76); bx(.2,.05,.06,dark,s*1.06,1.27,-.74);
      bx(.02,.05,.24,dark,s*1.163,.98,.28);
      // Slim headlamps, a daylight strip and intakes in the nose.
      rb(.56,.13,.14,.05,dark,s*.82,.84,-2.4,0,s*-.16); rb(.42,.07,.12,.03,lamp,s*.82,.85,-2.45,0,s*-.16);
      rb(.4,.17,.1,.04,dark,s*.84,.62,-2.43);
      // Twin round tail lamps in a black panel.
      for (const x of [.62,.92]){ rod(.15,.08,dark,s*x,.98,2.4,'z',24); rod(.115,.1,tail,s*x,.98,2.41,'z',24); rod(.045,.12,cream,s*x,.98,2.41,'z',12); }
      for (const x of [.26,.46]){ rod(.085,.3,metal,s*x,.53,2.38,'z',18); rod(.06,.31,dark,s*x,.53,2.385,'z',14); }
      // Wing stands and end plates.
      panel([[1.74,1.14],[2.1,1.16],[2.24,1.78],[2.02,1.78]],.07,dark,s*.66,.015);
      panel([[1.76,1.62],[2.52,1.68],[2.54,1.98],[1.84,1.92]],.06,trim,s*1.22,.015);
      const door = picture('seven',256,256,g => {
        g.fillStyle='#fff6e2'; g.beginPath(); g.arc(128,128,122,0,7); g.fill(); g.lineWidth=10; g.strokeStyle='#1c1424'; g.beginPath(); g.arc(128,128,108,0,7); g.stroke();
        g.fillStyle='#1c1424'; g.textAlign='center'; g.font='800 142px "Bricolage Grotesque",sans-serif'; g.fillText('07',126,178);
      });
      sign(door,.56,.56,s*1.156,.86,-.12,s*Math.PI/2);
    });
    // Twin stripes follow the bonnet, roof and tail.
    both(s => {
      panel([[-2.33,.905],[-1.24,1.118],[-1.24,1.09],[-2.3,.88]],.3,trim,s*.27,.004);
      panel([[-.38,1.665],[.0,1.752],[.62,1.767],[.78,1.72],[.62,1.72],[0,1.71]],.3,trim,s*.27,.004);
      panel([[1.9,1.2],[2.24,1.222],[2.38,1.06],[2.3,1.1],[2.2,1.17]],.3,trim,s*.27,.004);
    });
    panel([[-1.98,.98],[-1.42,1.2],[-1.3,1.2],[-1.3,1.06]],.62,dark,0,.03);
    rb(1.0,.2,.1,.05,dark,0,.64,-2.45); for (let i=-3;i<=3;i++) bx(.03,.17,.05,metal,i*.13,.64,-2.5);
    rb(2.5,.07,.5,.03,dark,0,.37,-2.34); bx(2.3,.03,.05,trim,0,.42,-2.58);
    // Slats over the rear window.
    for (let i=0;i<5;i++) rb(1.36-.03*i,.045,.2,.02,dark,0,1.665-i*.098,.92+i*.2,.42);
    // Tail panel, light bar, diffuser and the big wing.
    rb(2.06,.36,.1,.05,dark,0,.98,2.35); bx(.9,.05,.04,tail,0,1.09,2.41);
    rb(2.14,.32,.4,.06,dark,0,.44,2.2); for (let i=-3;i<=3;i++) if (i) bx(.035,.26,.42,metal,i*.29,.37,2.28);
    panel([[1.8,1.78],[1.94,1.86],[2.36,1.9],[2.52,1.98],[2.5,1.92],[2.3,1.83]],2.42,shell,0,.02);
    lamps(.85,-2.42,2.34,.82,true); antenna(-.72,1.62,.7,.62); plate(.75,2.42);
    return {wheelR:.56, tw:.5, spokes:true, wheels:[[-1.2,-1.46,1],[1.2,-1.46,1],[-1.2,1.46,0],[1.2,1.46,0]]};
  }

  function lotus(g,x,y,r,a = '#e8508a',b = '#ffd2dd'){
    for (const [n,k,c] of [[7,1,a],[5,.72,b],[3,.45,'#ffc23d']]) for (let i=0;i<n;i++){
      g.save(); g.translate(x,y); g.rotate((i-(n-1)/2)*Math.PI/(n+.6)); g.fillStyle=c;
      g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(-r*.34*k,-r*.62*k,0,-r*k); g.quadraticCurveTo(r*.34*k,-r*.62*k,0,0); g.fill(); g.restore();
    }
  }
  function border(g,w,h){
    g.lineWidth=14; g.strokeStyle='#ffc23d'; g.strokeRect(10,10,w-20,h-20);
    g.lineWidth=4; g.strokeStyle='#fff3d6'; g.strokeRect(24,24,w-48,h-48);
    g.fillStyle='#c8322b'; for (let x=10;x<w;x+=26) for (const y of [10,h-10]){ g.beginPath(); g.arc(x,y,5.5,0,7); g.fill(); }
  }
  function garland(points,colors,r = .085){
    // Marigolds hang in shallow curves between hooks.
    const spots = [];
    for (let i=1;i<points.length;i++){
      const [a,b] = [points[i-1],points[i]], n = Math.max(4,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/(r*1.55)));
      for (let k=0;k<n;k++){ const t=k/n; spots.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(Math.PI*t)*.17,a[2]+(b[2]-a[2])*t]); }
    }
    const geo = new THREE.IcosahedronGeometry(r,0);
    const all = new THREE.InstancedMesh(geo,flat(0xffffff,.9),spots.length), m = new THREE.Matrix4();
    spots.forEach((p,i) => { all.setMatrixAt(i,m.makeRotationY(i).setPosition(...p)); all.setColorAt(i,new THREE.Color(colors[i%colors.length])); });
    body.add(all);
  }

  function truck(){
    const tailgate = picture('tailgate',1024,384,(g,w,h) => {
      g.fillStyle='#0f6a68'; g.fillRect(0,0,w,h); border(g,w,h);
      g.fillStyle='#c8322b'; g.beginPath(); g.moveTo(w/2,52); g.lineTo(w/2+118,h/2); g.lineTo(w/2,h-52); g.lineTo(w/2-118,h/2); g.fill(); g.lineWidth=8; g.strokeStyle='#ffc23d'; g.stroke();
      g.textAlign='center'; g.fillStyle='#fff3d6'; g.font='800 92px "Bricolage Grotesque",sans-serif'; g.fillText('OK',w/2,h/2+33);
      g.fillStyle='#ffc23d'; g.font='800 88px "Bricolage Grotesque",sans-serif'; g.fillText('HORN',210,150); g.fillText('PLEASE',w-220,150);
      lotus(g,210,312,112); lotus(g,w-220,312,112);
    });
    const side = picture('side',1024,256,(g,w,h) => {
      g.fillStyle='#b9322a'; g.fillRect(0,0,w,h); border(g,w,h);
      for (let i=0;i<4;i++){ const x=132+i*253; g.fillStyle=i%2?'#0f6a68':'#f0a22a'; g.beginPath(); g.ellipse(x,h/2,104,78,0,0,7); g.fill(); g.lineWidth=5; g.strokeStyle='#fff3d6'; g.stroke(); lotus(g,x,h/2+48,88,i%2?'#e8508a':'#b9322a','#fff3d6'); }
    });
    const crown = picture('crown',1024,224,(g,w,h) => {
      g.fillStyle='#0f6a68'; g.fillRect(0,0,w,h); border(g,w,h);
      g.textAlign='center'; g.fillStyle='#ffc23d'; g.font='800 104px "Bricolage Grotesque",sans-serif'; g.fillText('JAIPUR',w/2,h/2+36); lotus(g,170,166,100); lotus(g,w-170,166,100);
    });
    // Ladder chassis with a fuel tank and side guards.
    both(s => { bx(.16,.24,5,dark,s*.55,.92,.1); rod(.27,1.0,metal,s*1.02,.86,-.1,'z',20); for (const z of [-.42,.22]) rod(.285,.06,dark,s*1.02,.86,z,'z',20); });
    // Cab: sloping nose, split screen, sun visor and a painted crown.
    panel([[-2.6,.98],[-2.68,1.5],[-2.52,1.98],[-2.26,2.86],[-1.0,2.9],[-.98,.98]],2.56,shell,0,.12);
    panel([[-2.545,2.03],[-2.33,2.74],[-2.27,2.74],[-2.47,2.03]],2.14,glass,0,.02); bx(.08,.76,.06,shell,0,2.39,-2.45,.29);
    panel([[-2.72,2.72],[-2.3,2.94],[-2.2,2.94],[-2.24,2.84]],2.5,trim,0,.02);
    rb(2.66,.62,.24,.06,gold,0,3.2,-2.16); sign(crown,2.52,.5,0,3.2,-2.29,Math.PI);
    for (let i=-2;i<=2;i++){ rod(.07,.09,i%2?amberLamp:lamp,i*.48,3.57,-2.17,'z',14); }
    rb(2.5,.1,1.2,.05,shell,0,2.96,-1.62);
    // Grille, bumper with hazard stripes and round lamps in chrome bowls.
    rb(1.5,.62,.1,.05,dark,0,1.46,-2.72); for (let i=0;i<5;i++) bx(1.4,.045,.05,metal,0,1.24+i*.11,-2.78);
    rb(2.74,.34,.26,.08,cream,0,.93,-2.72); for (let i=-4;i<=4;i++) bx(.13,.29,.03,red,i*.27,.93,-2.852,0,0,.3);
    both(s => {
      rod(.23,.12,metal,s*1.0,1.46,-2.7,'z',24); rod(.18,.14,lamp,s*1.0,1.46,-2.72,'z',24); rod(.09,.1,amberLamp,s*1.0,1.82,-2.62,'z',16);
      rb(.05,.62,.86,.04,glass,s*1.285,2.36,-1.62); bx(.05,.05,.95,trim,s*1.3,2.0,-1.62); bx(.04,.8,.04,dark,s*1.3,1.46,-1.12);
      rb(.08,.05,.24,.02,metal,s*1.32,1.84,-1.3);
      rod(.022,.5,metal,s*1.46,2.62,-2.36,'x',8); rb(.08,.5,.26,.04,dark,s*1.68,2.42,-2.36);
      rb(.44,.12,.5,.05,dark,s*1.16,.78,-1.02);
      panel([[-2.42,1.02],[-2.3,1.36],[-1.98,1.52],[-1.44,1.52],[-1.14,1.36],[-1.02,1.02]],.34,trim,s*1.24,.06);
    });
    // Load bed with painted sides, stakes and a lettered tailgate.
    bx(2.7,.16,3.5,dark,0,1.27,.86); rb(2.8,.1,3.56,.04,gold,0,1.38,.86);
    both(s => {
      bx(.09,.92,3.44,red,s*1.33,1.88,.86); sign(side,3.38,.84,s*1.381,1.88,.86,s*Math.PI/2);
      bx(.14,.1,3.52,gold,s*1.33,2.38,.86);
      for (const z of [-.8,.04,.88,1.72,2.52]) bx(.12,1.2,.1,teal,s*1.37,2.02,z);
      bx(.07,.08,3.4,cream,s*1.33,2.6,.86);
      // Mud flaps, tail lamp clusters and tassels.
      rb(.62,.5,.05,.02,rubber,s*1.02,.56,2.3); rod(.09,.03,tail,s*1.02,.58,2.34,'z',14);
      rb(.5,.2,.1,.05,dark,s*1.04,1.17,2.68); for (const [k,m] of [[-.15,tail],[0,amberLamp],[.15,lamp]]) rod(.068,.12,m,s*1.04+k,1.17,2.69,'z',14);
      for (let i=0;i<3;i++) put(new THREE.ConeGeometry(.055,.24,8),[gold,rose,teal][i],s*(1.16-.16*i),.98,2.66);
    });
    bx(2.72,.94,.09,teal,0,1.89,2.56); sign(tailgate,2.6,.94,0,1.89,2.611); bx(2.8,.1,.14,gold,0,2.38,2.56); rb(2.76,.16,.16,.05,cream,0,1.0,2.6);
    bx(2.7,1.36,.08,red,0,2.2,-.84); bx(2.76,.1,.12,gold,0,2.9,-.84);
    // Sacks of grain, a rolled tarpaulin and rope.
    [[-.72,2.3,1.9,.1],[.06,2.32,1.98,-.16],[.78,2.28,1.86,.12],[-.7,2.3,1.0,-.1],[.1,2.34,1.06,.2],[.8,2.3,.98,-.08],[-.66,2.3,.12,.12],[.14,2.32,.1,-.1],[.8,2.28,.12,.1],[-.36,2.7,1.5,.3],[.42,2.72,1.42,-.24],[.02,2.7,.6,.14]]
      .forEach(([x,y,z,a],i) => { rb(.8,.44,.9,.2,i%4===1 ? cream : sack,x,y,z,0,a); bx(.82,.04,.04,cloth,x,y+.06,z+.3,0,a); });
    rod(.26,2.3,canvasRoll,0,3.02,-.28,'x',18); for (const x of [-.7,.7]) rod(.272,.08,cloth,x,3.02,-.28,'x',18);
    garland([[-1.2,2.86,-2.78],[-.4,2.86,-2.8],[.4,2.86,-2.8],[1.2,2.86,-2.78]],[0xff9a1f,0xffc531,0xf0641e]);
    garland([[-1.28,2.46,2.68],[-.43,2.46,2.68],[.43,2.46,2.68],[1.28,2.46,2.68]],[0xff9a1f,0xffc531,0xf0641e],.075);
    lamps(1.46,-2.72,2.6,1,true); antenna(-1.12,2.98,-1.2,.9); plate(1.2,2.7);
    return {wheelR:.74, tw:.66, bolts:true, wheels:[[-1.18,-1.72,1],[1.18,-1.72,1],[-1.16,.92,0],[1.16,.92,0],[-1.16,1.98,0],[1.16,1.98,0]].map(([x,z,f],i) => i>3 ? [x,z+.12,f] : i>1 ? [x,z-.42,f] : [x,z,f])};
  }

  function hover(glow){
    thrust.color.setHex(glow); jet.color.setHex(glow);
    const hood = flat(0x241c2e,.85), band = flat(0xfff0cf,.6);
    // A tub with a rounded nose, open sides and a fabric hood.
    panel([[-2.02,1.16],[-2.2,1.5],[-2.06,1.86],[-1.62,2.06],[-1.16,2.08],[-1.04,1.52],[.18,1.48],[.34,2.0],[1.86,2.04],[2.06,1.82],[1.98,1.2],[1.6,1.04],[-1.6,1.04]],2.16,shell,0,.16);
    panel([[-1.9,1.1],[-2.02,1.26],[2.0,1.26],[1.9,1.1]],2.24,trim,0,.05);
    rb(2.2,.13,.1,.04,band,0,1.92,2.04); both(s => { bx(.03,.12,1.5,band,s*1.085,1.86,1.12); bx(.03,.12,.8,band,s*1.085,1.86,-1.62); });
    // Windscreen, wiper and hood with a cream welt and a rear window.
    panel([[-1.62,2.04],[-1.24,2.98],[-1.18,2.98],[-1.55,2.04]],1.84,glass,0,.02);
    both(s => { panel([[-1.68,2.02],[-1.28,3.02],[-1.16,3.02],[-1.54,2.02]],.09,dark,s*.96,.015); rod(.035,1.1,dark,s*.98,2.5,.26,'y',10); });
    rod(.014,.7,dark,.22,2.4,-1.5,'y',6).rotation.set(.38,0,.5);
    panel([[-1.42,2.92],[-1.3,3.06],[-.8,3.18],[1.1,3.2],[1.76,3.08],[2.04,2.7],[2.06,1.98],[1.92,1.98],[1.88,2.66],[1.66,2.94],[1.0,3.04],[-.8,3.02],[-1.24,2.92]],2.14,hood,0,.1);
    both(s => { panel([[.5,2.02],[1.96,2.02],[1.92,2.7],[1.64,2.98],[.98,3.04],[.62,2.6]],.07,hood,s*1.02,.02); bx(.04,.07,2.5,band,s*1.075,3.0,.02); });
    for (const z of [-.5,.35,1.2]) rb(2.18,.035,.07,.015,band,0,3.205,z);
    rb(1.06,.46,.06,.12,glass,0,2.55,2.07); rb(1.16,.56,.04,.14,band,0,2.55,2.05);
    // Bench, driver's seat, handlebar and fringe.
    rb(1.8,.2,.62,.08,red,0,1.72,.86); rb(1.8,.72,.18,.08,red,0,2.1,1.24); rb(.62,.18,.5,.08,red,0,1.8,-.3); rb(.62,.44,.12,.05,red,0,2.06,-.02);
    rod(.035,1.0,metal,0,2.12,-1.06,'x',10); both(s => rod(.055,.2,dark,s*.5,2.12,-1.06,'x',10)); rod(.045,.7,dark,0,1.8,-1.16,'y',10);
    for (let i=-6;i<=6;i++) put(new THREE.ConeGeometry(.06,.2,6),[gold,rose,teal][(i+6)%3],i*.155,2.84,-1.32,Math.PI);
    // One big headlamp, indicators and a chrome bumper.
    rod(.3,.16,metal,0,1.62,-2.2,'z',28); rod(.235,.18,lamp,0,1.62,-2.22,'z',28); rb(.62,.12,.16,.05,trim,0,1.99,-2.02);
    both(s => {
      rod(.09,.1,amberLamp,s*.62,1.6,-2.18,'z',16); rod(.03,.36,dark,s*1.16,2.34,-1.5,'x',8); rb(.07,.3,.2,.03,dark,s*1.34,2.4,-1.52);
      rb(.2,.46,.08,.04,dark,s*.9,1.55,2.1); rod(.075,.1,tail,s*.9,1.66,2.13,'z',16); rod(.06,.1,amberLamp,s*.9,1.47,2.13,'z',16);
      rod(.05,.42,metal,s*.62,1.2,2.12,'y',10);
    });
    rod(.05,1.7,metal,0,1.02,2.18,'x',10); rod(.05,1.5,metal,0,1.2,-2.2,'x',10);
    garland([[-.98,2.9,2.16],[0,2.9,2.18],[.98,2.9,2.16]],[0xff9a1f,0xffc531,0xf0641e],.075);
    // Three ducted fans replace the wheels.
    const fans = [];
    function fan(x,z,r){
      put(new THREE.TorusGeometry(r,.13,10,32),dark,x,.82,z,Math.PI/2); put(new THREE.TorusGeometry(r,.05,8,32),trim,x,.95,z,Math.PI/2);
      put(new THREE.TorusGeometry(r-.12,.045,8,32),thrust,x,.72,z,Math.PI/2);
      const blades = new THREE.Group(); blades.position.set(x,.84,z); body.add(blades);
      for (let i=0;i<5;i++){ const b = new THREE.Mesh(new THREE.BoxGeometry(r*.86,.03,.15),metal); b.rotation.set(.42,0,0); b.position.x = r*.45; const arm = new THREE.Group(); arm.rotation.y = i*Math.PI*.4; arm.add(b); blades.add(arm); }
      blades.add(new THREE.Mesh(new THREE.SphereGeometry(.13,14,8),dark)); fans.push(blades);
      const cone = put(new THREE.CylinderGeometry(r*.84,r*.42,.62,24,1,true),jet,x,.4,z); cone.renderOrder = 3;
    }
    fan(0,-1.62,.54); fan(-1.06,1.16,.6); fan(1.06,1.16,.6);
    both(s => { rod(.08,.5,dark,s*.76,1.02,1.16,'x',10); }); rod(.07,.36,dark,0,1.06,-1.62,'y',10);
    lamps(1.62,-2.3,2.1,.5,true); antenna(-.86,3.12,1.3,.6); plate(1.62,2.13);
    return {wheelR:.55, tw:.5, wheels:[], fans, glow:.35};
  }
  // Spoked alloys for the coupe, bolted steel rims for the lorry.
  function dress(w,ride){
    const {wheelR:r,tw} = ride;
    if (ride.spokes) for (const side of [-1,1]) for (let i=0;i<5;i++){
      const s = new THREE.Mesh(new THREE.BoxGeometry(r*.6,.05,r*.15),trim); const a = i*Math.PI*.4;
      s.position.set(Math.cos(a)*r*.3,side*tw*.45,-Math.sin(a)*r*.3); s.rotation.y = a; w.add(s);
    }
    if (ride.bolts){
      const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035,.035,tw*.94,6),dark,8), m = new THREE.Matrix4();
      for (let i=0;i<8;i++) bolts.setMatrixAt(i,m.makeTranslation(Math.cos(i*Math.PI/4)*r*.42,0,Math.sin(i*Math.PI/4)*r*.42));
      w.add(bolts);
      const band = new THREE.Mesh(new THREE.TorusGeometry(r*.6,.035,8,28),red); band.rotation.x = Math.PI/2; band.position.y = tw*.44; w.add(band);
      const inner = band.clone(); inner.position.y = -tw*.44; w.add(inner);
    }
  }
  return {racer,truck,hover,dress,tint(c){ thrust.color.setHex(c); jet.color.setHex(c); }};
}
