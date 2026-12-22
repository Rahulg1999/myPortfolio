import * as THREE from 'three';

// The Man Sagar waterfront. Share the same dimensions between the palace,
// its arcades, and the stylized reflection on the lake below.
export function jal({scene, block, instance, foliage, column, dome, spike, canvas, tex, tickers, lite, reduced}){
  const stone = 0xf3ab48, sun = 0xffce71, cream = 0xffedba, brick = 0xaf4828, clay = 0xd77132;
  const x = 78, z = 14, length = 24.2, depth = 8, bays = 13;
  const pier = (x,y,z,r,h,color) => instance(column,color,x,y,z,r,h,r,Math.PI/8);

  // Cusped arch with a double sandstone moulding, a shaded reveal,
  // painted spandrels and a pierced balcony screen.
  const [tile,g] = canvas(160,272);
  g.fillStyle = '#ffbf5b'; g.fillRect(0,0,160,272);
  g.fillStyle = '#ca6632'; g.fillRect(0,0,160,18);
  g.fillStyle = '#ffedba'; g.fillRect(0,19,160,5);
  const arch = new Path2D('M22 243V129Q6 100 28 100Q20 78 45 78Q40 58 62 58L80 40L98 58Q120 58 115 78Q140 78 132 100Q154 100 138 129V243Z');
  g.lineJoin = 'round';
  g.strokeStyle = '#bd612a'; g.lineWidth = 19; g.stroke(arch);
  g.strokeStyle = '#ffeaad'; g.lineWidth = 12; g.stroke(arch);
  g.fillStyle = '#88422f'; g.fill(arch);
  g.save(); g.clip(arch); g.translate(9,8);
  g.fillStyle = '#452438'; g.fill(arch); g.restore();
  g.fillStyle = '#ffdb83'; g.fillRect(0,203,160,46);
  g.fillStyle = '#ae4c29'; g.fillRect(0,249,160,23);
  for(let i=0; i<7; i++){
    g.beginPath(); g.ellipse(20+i*20,226,6,13,0,0,Math.PI*2); g.fill();
  }
  for(const u of [24,136]){
    g.beginPath(); g.arc(u,48,10,0,Math.PI*2); g.fill();
  }
  const map = tex(tile);
  map.wrapS = THREE.RepeatWrapping;
  const gallery = new THREE.MeshLambertMaterial({map,toneMapped:false});
  gallery.userData.surface = 'lattice';
  function arcade(w,d,count,side,y,height){
    const geo = new THREE.BoxGeometry();
    const uv = geo.attributes.uv;
    for(let i=0; i<uv.count; i++) uv.setX(i, uv.getX(i)*(i<8 ? count : side));
    instance(geo,0xffffff,x,y,z,d,height,w,0,0,gallery);
  }
  arcade(length,depth,bays,5,2.45,3.5);
  for(const [y,h,overhang,color] of [
    [.45,.85,.22,brick],[.91,.18,.26,sun],[4.1,.22,.28,clay],[4.27,.15,.42,cream],
    [4.55,.44,.06,stone],[4.8,.11,.15,sun]
  ]) block(color,x,y,z,depth+overhang*2,h,length+overhang*2);

  for(const sign of [-1,1]){
    for(let i=1; i<bays; i++){
      const u = z-length/2+i*length/bays;
      block(sun,x+sign*depth/2,2.44,u,.19,3.1,.14);
      block(cream,x+sign*4.06,3.9,u,.45,.26,.28);
    }
    for(let i=-19; i<=19; i++) block(stone,x+sign*4,4.91,z+i*.59,.22,.22,.31);
  }

  // Open octagonal chhatris capped with a double drum, dome and finial.
  function pavilion(cx,cy,cz,r){
    for(let i=0; i<8; i++){
      const a = (i+.5)*Math.PI/4;
      const u=cx+.72*r*Math.cos(a), v=cz+.72*r*Math.sin(a);
      pier(u,cy+.58*r,v,.072*r,1.16*r,sun);
      pier(u,cy+1.05*r,v,.13*r,.2*r,cream);
    }
    for(const [y,w,h,c] of [[0,.93,.16,cream],[1.16,.89,.16,brick],[1.29,1.12,.12,cream],[1.43,.81,.2,clay]])
      pier(cx,cy+y*r,cz,w*r,h*r,c);
    instance(dome,stone,cx,cy+1.49*r,cz,.8*r,.84*r,.8*r);
    pier(cx,cy+2.32*r,cz,.21*r,.12*r,brick);
    instance(spike,sun,cx,cy+2.61*r,cz,.13*r,.54*r,.13*r);
  }
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const u=x+sx*3.74, v=z+sz*length/2;
    pier(u,2.29,v,1.54,4.55,stone);
    for(const [y,r,h,c] of [[.52,1.69,1,brick],[1.08,1.64,.16,sun],[3.95,1.59,.2,clay],[4.16,1.78,.24,cream],[4.53,1.63,.5,stone]])
      pier(u,y,v,r,h,c);
    for(let i=0; i<8; i++){
      const a=i*Math.PI/4;
      block(brick,u+1.43*Math.cos(a),2.61,v+1.43*Math.sin(a),.05,1.15,.43,-a);
    }
    pavilion(u,4.8,v,1.53);
  }
  arcade(5.4,4.8,3,3,5.68,2.62);
  block(clay,x,6.99,z,5.28,.24,5.88);
  block(cream,x,7.16,z,5.59,.16,6.11);
  pavilion(x,7.32,z,1.56);

  // Plant the banks right down to the water. Leave an open channel in
  // front of the palace so its reflection is visible from the road.
  for (let i=0;i<32;i++){
    const a=i/31*Math.PI;
    const u=65+41*Math.sin(a), v=z+19*Math.cos(a);
    const height=2.1+Math.sin(i*2.74);
    instance(foliage, i%3 ? 0x438454 : 0x779942,u,height*.47,v,4.4,height,2.7,i);
    if(i%3===0){
      pier(u,height+1.1,v,.31,4,brick);
      instance(foliage,0x296b56,u,height+3,v,3.6,2.78,3.3,i);
      instance(foliage,0x75a64b,u+.52,height+4,v+1,2.84,2.25,2.45,i);
    }
  }
  const crown = foliage;
  for(const sign of [-1,1]) for(let i=0; i<7; i++){
    const u=x+1.84*Math.cos(i*2.7), v=z+sign*(3.8+i);
    const h=1.08+.97*Math.abs(Math.sin(i*4));
    pier(u,4.9,v,.13,1.42,brick);
    instance(crown,[0x387047,0x5d903e,0x24634c][i%3],u,5.61,v,1.15,h,1.12,i);
  }
  lakeSurface({scene,block,canvas,tex,tickers,lite,reduced,x,z,depth,length,bays,cream,clay});
}

// One draw with a rippled illustration in lake coordinates instead of a
// second scene render. The near edge descends into the water in steps.
function lakeSurface({scene,block,canvas,tex,tickers,lite,reduced,x,z,depth,length,bays,cream,clay}){
  for(let i=0; i<3; i++) block(i===0 ? cream : clay,62.9+i*.43,.24-i*.085,z,.46,.24,38);
  const [surface,paint] = canvas(lite ? 512 : 1024,lite ? 512 : 1024);
  paint.scale(surface.width/38,surface.height/43);
  paint.translate(19,106-(x-depth/2));
  const wash = paint.createLinearGradient(0,-32,0,11);
  wash.addColorStop(0,'#96dfde'); wash.addColorStop(.68,'#237f91');
  wash.addColorStop(.76,'#195977'); wash.addColorStop(1,'#56c2bf');
  paint.fillStyle=wash; paint.fillRect(-19,-32,38,43);
  paint.globalAlpha=.52;
  paint.fillStyle='#df9343'; paint.fillRect(-length/2,0,length,4.2);
  paint.fillRect(-2.65,4,5.3,2.9);
  for(const sign of [-1,1]){
    paint.fillRect(sign*length/2-1.45,1,2.9,4.8);
    paint.beginPath(); paint.arc(sign*length/2,6,1.29,0,Math.PI); paint.fill();
  }
  paint.fillStyle='#1d4853';
  for(let i=-6; i<=6; i++) paint.fillRect(i*length/bays-.6,.71,1.2,2.42);
  paint.globalAlpha=1;
  for(let i=0; i<840; i++){
    const rand = k => (Math.sin(i*k+28)*1497.32)%1;
    paint.fillStyle=i%3?'rgba(225,255,250,.36)':'rgba(21,83,100,.33)';
    paint.fillRect(rand(19)*19,rand(83)*21-10,.17+Math.abs(rand(31))*1.5,.06);
  }
  const lake = new THREE.MeshBasicMaterial({map:tex(surface),toneMapped:false});
  const time = {value:0};
  lake.onBeforeCompile = shader => {
    shader.uniforms.lakeTime = time;
    shader.fragmentShader = 'uniform float lakeTime;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
      vec2 waterUV = vMapUv;
      float phase = waterUV.y*470.0 + 2.0*lakeTime;
      waterUV.x += .006*sin(phase)+.005*sin(phase*1.7+waterUV.x*33.);
      waterUV.y += .002*sin(phase*.42+waterUV.x*41.);
      diffuseColor *= texture2D(map, waterUV);
    `);
  };
  lake.userData.surface = 'water';
  if(!reduced) tickers.push((dt,t)=>{time.value=t;});
  const water = new THREE.Mesh(new THREE.PlaneGeometry(38,43).rotateX(-Math.PI/2).rotateY(-Math.PI/2),lake);
  water.position.set(84.5,.09,z);
  water.userData.keepSurface = true;
  scene.add(water);
}
