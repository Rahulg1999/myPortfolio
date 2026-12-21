import * as THREE from 'three';

// Wind lives in the instanced vertex shader. A tree's position offsets the
// gust in time, with a smaller, faster ripple travelling along each blade.
// Use exactly the same deformation in the sun's depth pass.
function bend(material,kind,clock){
  const prepare = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + ':wind:' + kind;
  material.onBeforeCompile = function(shader,renderer){
    prepare.call(this,shader,renderer);
    shader.uniforms.windTime = clock;
    const motion = kind === 'frond' ? `
      float tip=clamp(position.x,0.,1.);
      float heading=instanceMatrix[0].x*.65+instanceMatrix[0].z*.32;
      float wave=sin(windTime*2.32+phase-heading+tip*3.1);
      transformed.y+=tip*tip*(.069*gust+.028*wave);
      transformed.z+=tip*(.045*gust+.017*wave);
    ` : `
      float tip=smoothstep(-.95,1.,position.y);
      // Convert world wind to each crown's local axes, so clusters on a
      // single tree lean together even if they were rotated individually.
      vec3 breeze=vec3(.095,0.,.034)*gust*tip;
      transformed.x+=dot(breeze,instanceMatrix[0].xyz)/max(.2,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
      transformed.z+=dot(breeze,instanceMatrix[2].xyz)/max(.2,dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    `;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        float phase=dot(instanceMatrix[3].xz,vec2(-.21,.093));
        float gust=sin(1.47*windTime+phase)+.36*sin(.83*windTime-phase*.54);
        ${motion}`);
  };
}

export function treeShadows(renderer,scene,sun,lite,reduced){
  const clock={value:0};
  // Fixed sun space prevents the shadow grid crawling when the camera moves.
  // Only the vegetation casts here. Architecture uses its baked silhouettes.
  sun.position.multiplyScalar(3);
  sun.castShadow=true;
  const camera=sun.shadow.camera;
  camera.up.set(0,0,-1);
  Object.assign(camera,{left:-68,right:68,top:148,bottom:-148,near:100,far:440});
  camera.updateProjectionMatrix();
  const size=Math.min(lite?512:1024,renderer.capabilities.maxTextureSize>>1);
  sun.shadow.mapSize.set(size,2*size);
  sun.shadow.bias=-.00028;
  sun.shadow.normalBias=.06;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  let road;
  scene.traverse(obj=>{
    if (obj.userData.keepSurface && obj.position.y===0) road=obj;
    const kind=obj.material?.userData?.wind;
    if (!kind || !obj.isInstancedMesh) return;
    obj.castShadow=true;
    obj.customDepthMaterial=new THREE.MeshDepthMaterial({
      depthPacking:THREE.RGBADepthPacking, side:THREE.DoubleSide
    });
    if (!reduced){
      bend(obj.material,kind,clock);
      bend(obj.customDepthMaterial,kind,clock);
    }
  });
  const shade=new THREE.Mesh(road.geometry,new THREE.ShadowMaterial({
    color:0x231238, opacity:.32, depthWrite:false, toneMapped:false
  }));
  shade.receiveShadow=true;
  shade.position.y=.012;
  scene.add(shade);
  let next=0;
  return (time,low)=>{
    clock.value=time;
    if(time<next) return;
    renderer.shadowMap.needsUpdate=true;
    next=reduced ? Infinity : time+1/(low?10:22);
  };
}
