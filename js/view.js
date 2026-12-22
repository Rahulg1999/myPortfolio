import * as THREE from 'three';

// Keep the view of the vehicle clear even on narrow streets. Restrict the
// cutaway to nearby scenery along the line of sight, never the car or road.
export function sceneryCutaway(scene) {
  const focus = {value:new THREE.Vector3()};
  const materials = new Map();
  scene.traverse(node => {
    if (!node.isMesh || node.userData.keepSurface) return;
    const adapt = source => {
      if (source.isShaderMaterial || !source.fog || source.transparent) return source;
      if (materials.has(source)) return materials.get(source);
      const material = source.clone();
      material.onBeforeCompile = shader => {
        shader.uniforms.driveFocus = focus;
        shader.vertexShader = 'varying vec3 viewPoint;\n' + shader.vertexShader.replace(
          '#include <project_vertex>', '#include <project_vertex>\nviewPoint = mvPosition.xyz;'
        );
        shader.fragmentShader = 'uniform vec3 driveFocus; varying vec3 viewPoint;\n' +
          shader.fragmentShader.replace('#include <clipping_planes_fragment>', `
            #include <clipping_planes_fragment>
            if (viewPoint.z > driveFocus.z + 2.7) {
              float depth = viewPoint.z / driveFocus.z;
              float d = length(viewPoint.xy - driveFocus.xy * depth);
              float reveal = smoothstep(2.8, 4.8, d);
              float pattern = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
              if (pattern >= reveal) discard;
            }`);
      };
      materials.set(source,material);
      return material;
    };
    node.material = Array.isArray(node.material) ? node.material.map(adapt) : adapt(node.material);
  });
  const update = (camera,car) => {
    camera.updateMatrixWorld();
    focus.value.set(car.x,car.y+1.6,car.z).applyMatrix4(camera.matrixWorldInverse);
  };
  // Other views, such as the lake reflection, must not cut scenery away.
  let held = 0;
  update.pause = () => { held = focus.value.z; focus.value.z = 1e6; };
  update.resume = () => { focus.value.z = held; };
  return update;
}

// Aim at the centre of the actual free rectangle. Fit an orbiting car of
// radius 3.15 and half-height 2.45, including its roof and tyre clearance.
export function garageView(camera,canvas,panel){
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const box = panel.getBoundingClientRect();
  const below = box.width >= w - 1;
  const x = below ? 0 : box.width/2, y = below ? box.height/2 : 0;
  camera.setViewOffset(w,h,x,y,w,h);
  const scale = h / Math.tan(THREE.MathUtils.degToRad(22));
  return Math.max(10, 2.8 + scale * Math.max(3.35/Math.max(1,w-2*x),2.75/Math.max(1,h-2*y)));
}
