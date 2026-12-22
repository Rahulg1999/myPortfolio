import * as THREE from 'three';

// Keep UI and the map outside the colour pass. Work in linear light, using
// hardware sRGB conversion to store the scene in four bytes per pixel.
export function createFinish(renderer,lite){
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2));
  quad.frustumCulled = false;
  const screen = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms = {
    image:{value:null}, depths:{value:null}, glow:{value:null},
    pixel:{value:new THREE.Vector2()}, clip:{value:new THREE.Vector2()}
  };
  const pass = fragmentShader => new THREE.ShaderMaterial({
    uniforms, depthTest:false, depthWrite:false, toneMapped:false,
    vertexShader:`varying vec2 coord;
      void main(){ coord = uv; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader:`varying vec2 coord;
      uniform vec2 pixel,clip;
      uniform sampler2D image,glow;
      // Samplers default to lowp. Phones that honour that round depth to about
      // 16 bits, which draws horizontal contact-shadow bands across flat roads.
      uniform highp sampler2D depths;
      `+fragmentShader
  });
  // Isolate highlights before blurring, so dark pixels never bleed over
  // a bright sky. The quarter-size mip chain supplies two diffusion radii.
  const highlights = pass(`
    vec3 bright(vec2 offset){
      vec3 c = texture2D(image,coord+pixel*offset).rgb;
      return c*smoothstep(.68,.99,dot(c,vec3(.26,.63,.11)));
    }
    void main(){
      gl_FragColor=vec4(.25*(bright(vec2(1,1))+bright(vec2(-1,1))+
        bright(vec2(-1,-1))+bright(vec2(1,-1))),1.);
    }`);
  const finish = pass(`
    float distanceAt(vec2 p){
      float z = texture2D(depths,p).r;
      return clip.x*clip.y / mix(clip.y,clip.x,z);
    }
    // Paired sample slopes cancel on flat roads. Reject unrelated surfaces
    // across large depth discontinuities to avoid a halo on silhouettes.
    float horizon(float dz,float radius){
      return dz*inversesqrt(dz*dz+radius*radius)*(1.-smoothstep(.38,1.65,abs(dz)));
    }
    float contact(vec2 dir,float d,float radius){
      vec2 stepUV=dir*pixel;
      float a = horizon(d-distanceAt(coord+stepUV),radius);
      float b = horizon(d-distanceAt(coord-stepUV),radius);
      return max(0.,a+b-.12);
    }
    void main(){
      float d=distanceAt(coord);
      vec3 c=texture2D(image,coord).rgb;
      float ao=0.;
      if (d<60.) {
        float r=clamp(.19/(pixel.y*d),2.,11.);
        float rad=r*pixel.y*d;
        ao = contact(vec2(r,0),d,rad) + contact(vec2(0,r),d,rad)
           + contact(vec2(.35,.35)*r,d,rad*.5) + contact(vec2(.35,-.35)*r,d,rad*.5);
        ao *= 1.-smoothstep(35.,60.,d);
      }
      vec3 bloom=textureLod(glow,coord,1.35).rgb*.105+textureLod(glow,coord,2.8).rgb*.085;
      vec2 edge=coord-.5;
      c *= (1.-min(.31,ao*.105))*(1.-.22*dot(edge,edge));
      gl_FragColor=vec4(c+bloom*(1.-c),1.);
      #include <colorspace_fragment>
    }`);
  // Dropping effects used to recompile the whole city for the default
  // framebuffer. Keep the same colour pipeline and just copy the result.
  const copy = pass(`
    void main(){
      gl_FragColor=texture2D(image,coord);
      #include <colorspace_fragment>
    }`);
  let target, light, offscreen = !lite;
  function resize(enabled){
    const {width:w,height:h} = renderer.domElement;
    if (enabled === !!light && target?.width===w && target.height===h) return;
    target?.dispose(); light?.dispose();
    target = light = null;
    if (!renderer.capabilities.isWebGL2) return;
    // Touch devices start directly on the canvas until effects are requested.
    if (enabled) offscreen = true;
    if (!offscreen) return;
    if (!enabled){
      target = new THREE.WebGLRenderTarget(w,h,{colorSpace:THREE.SRGBColorSpace});
      uniforms.image.value = target.texture;
      return;
    }
    target = new THREE.WebGLRenderTarget(w,h,{
      colorSpace:THREE.SRGBColorSpace, samples:2, depthTexture:new THREE.DepthTexture(w,h)
    });
    light = new THREE.WebGLRenderTarget(Math.max(1,w>>2),Math.max(1,h>>2),{
      depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter
    });
    uniforms.pixel.value.set(1/w,1/h);
    uniforms.image.value=target.texture;
    uniforms.depths.value=target.depthTexture;
    uniforms.glow.value=light.texture;
  }
  return {
    resize,
    get active(){ return !!light; },
    // Draw into the same kind of buffer as a real frame, so shaders match.
    bind(){ renderer.setRenderTarget(target || null); },
    async warm(){
      if (!target) return;
      for (const [material,into] of light ? [[highlights,light],[finish,null]] : [[copy,null]]){
        quad.material = material; renderer.setRenderTarget(into);
        await renderer.compileAsync(quad,screen);
      }
      renderer.setRenderTarget(null);
    },
    draw(scene,camera){
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      if (!target) return;
      if (!light){
        renderer.setRenderTarget(null);
        quad.material=copy;
        renderer.render(quad,screen);
        return;
      }
      uniforms.clip.value.set(camera.near,camera.far);
      renderer.setRenderTarget(light);
      quad.material=highlights;
      renderer.render(quad,screen);
      renderer.setRenderTarget(null);
      quad.material=finish;
      renderer.render(quad,screen);
    }
  };
}
