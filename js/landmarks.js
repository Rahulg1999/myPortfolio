import * as THREE from 'three';

const tau = 2*Math.PI;
const brick = 0xd94d2f, linen = 0xffedcf, steel = 0x394861, brass = 0xf6a340;
const metal = new THREE.MeshStandardMaterial({roughness:.48,metalness:.28,side:THREE.DoubleSide});
const up = new THREE.Vector3(0,1,0);

// Batch struts by shape. Colour and orientation vary per instance.
function structure(parent){
  const shapes = {
    tube:new THREE.CylinderGeometry(1,1,1,10),
    drum:new THREE.CylinderGeometry(1,1,1,32),
    box:new THREE.BoxGeometry()
  };
  const batches = {tube:[], drum:[], box:[]};
  function piece(type, color, a, b, w, d=w){
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const transform = new THREE.Object3D();
    transform.position.lerpVectors(start,end,.5);
    transform.scale.set(w,start.distanceTo(end),d);
    transform.quaternion.setFromUnitVectors(up,end.sub(start).normalize());
    transform.updateMatrix();
    batches[type].push([transform.matrix,new THREE.Color(color)]);
  }
  return {
    bar:(...args)=>piece('tube',...args),
    box:(...args)=>piece('box',...args),
    base:(y,h,r,c)=>piece('drum',c,[0,y,0],[0,y+h,0],r),
    finish(){
      for(const [type,rows] of Object.entries(batches)){
        if(!rows.length) continue;
        const mesh = new THREE.InstancedMesh(shapes[type],metal,rows.length);
        rows.forEach(([m,c],index)=>{mesh.setMatrixAt(index,m);mesh.setColorAt(index,c);});
        parent.add(mesh);
      }
    }
  };
}

export function signalTower(parent){
  const {bar,base,box,finish}=structure(parent);
  const corner=(level,i)=>{
    const r = 2.65-.32*level;
    return [i%4<2?r:-r, 2.22+2.25*level, (i+1)%4<2?-r:r];
  };
  for(let i=0;i<4;i++){
    const [x,,z]=corner(0,i);
    box(steel,[x,2,z],[x,2.83,z],1.15);
    for(let level=0;level<6;level++){
      const a=corner(level,i), b=corner(level,i+1);
      const c=corner(level+1,i), d=corner(level+1,i+1);
      const coat=level%2?linen:brick;
      bar(coat,a,c,.18);
      bar(steel,c,d,.087);
      bar(coat,a,d,.084);
      bar(coat,b,c,.084);
    }
    const ang=tau*i/4;
    const point=(r,y)=>[r*Math.cos(ang),y,r*Math.sin(ang)];
    bar(steel,point(0,17),point(1.52,17),.105);
    bar(linen,point(1.5,15.8),point(1.5,18.65),.29);
    bar(brick,point(1.5,15.7),point(1.5,16.05),.32);
  }
  for(const y of [9,15.7]){
    base(y-.28,.32,y<10?2.9:2.1,steel);
    base(y,.13,y<10?2.94:2.14,brass);
    const point=(i,height)=>[(y<10?2.75:2)*Math.cos(i*tau/16),y+height,(y<10?2.75:2)*Math.sin(i*tau/16)];
    for(let i=0;i<16;i++){
      bar(steel,point(i,0),point(i,.78),.045);
      bar(linen,point(i,.76),point(i+1,.76),.054);
    }
  }
  base(15.5,5,.31,brick);
  base(19.5,2,.18,linen);
  base(21.1,.24,.4,steel);
  finish();
}

// Dish surface y = r²/(4f). Both the receiver and its tripod converge on
// that same focal point. The elevation bearing sits inside the rotating yoke.
export function observatory(parent,sprite){
  const foundation=structure(parent);
  foundation.base(2.25,.48,3.42,steel);
  foundation.base(2.73,.22,3.48,brass);
  foundation.base(2.95,.45,2.63,linen);
  foundation.base(3.4,.38,2.42,steel);
  foundation.finish();
  const turntable=new THREE.Group();
  parent.add(turntable);
  const mount=structure(turntable);
  for(const sign of [-1,1]){
    const x=sign*1.29;
    mount.box(linen,[x,3.65,0],[x,7.12,0],.56,1.04);
    for(const z of [-1.48,1.48]) mount.bar(brick,[x,3.68,z],[x,6.6,0],.18);
    mount.bar(steel,[0,7,0],[x*1.3,7,0],.68);
    mount.bar(brass,[x*1.28,7,0],[x*1.38,7,0],.43);
  }
  mount.finish();
  const bowl = new THREE.Group();
  bowl.position.y=7;
  turntable.add(bowl);
  const ribs=structure(bowl);
  ribs.base(-1.42,3,.78,steel);
  ribs.base(-1.4,.74,1.12,brick);
  ribs.base(.88,.76,1.56,linen);
  const radius=4.35, focus=3.6;
  const height = r=>1.48+r*r/(4*focus);
  const profile=Array.from({length:13},(_,j)=>{
    const r=radius*j/12;
    return new THREE.Vector2(r,height(r));
  });
  const skin=new THREE.LatheGeometry(profile,48);
  const paint=new THREE.Color();
  const colors=[];
  for(let j=0;j<skin.attributes.position.count;j++){
    const section=Math.floor(j/profile.length);
    paint.set(section%8<4?0xb8b8ac:0x709bc4);
    colors.push(paint.r,paint.g,paint.b);
  }
  skin.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  bowl.add(new THREE.Mesh(skin,new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide,vertexColors:true,roughness:.65,metalness:.18,envMapIntensity:.42
  })));
  for(let i=0;i<16;i++){
    const point=(r,h)=>[r*Math.cos(i*tau/16),h,r*Math.sin(i*tau/16)];
    ribs.bar(steel,point(1.25,1.14),point(radius,height(radius)),.072);
    ribs.bar(steel,point(2.8,1.77),point(2.8,height(2.8)),.06);
    if(i%4===0) ribs.bar(brick,point(3.72,height(3.72)),point(.23,height(0)+focus),.065);
  }
  ribs.base(height(0)+focus-.24,.6,.34,steel);
  ribs.base(height(0)+focus+.36,.13,.4,brass);
  ribs.finish();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius,.105,8,64),new THREE.MeshStandardMaterial({color:brick}));
  rim.rotation.x=Math.PI/2;
  rim.position.y=height(radius);
  bowl.add(rim);
  const lens=sprite(0x65ffda,2.25,.88);
  lens.position.y=height(0)+focus+.56;
  bowl.add(lens);
  return t=>{
    turntable.rotation.y=.78*Math.sin(t*.38);
    bowl.rotation.x=.71+.17*Math.sin(t*.56);
  };
}
