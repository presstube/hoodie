// Brick Shader
// GLSL shader for brick-pattern tiling on 3D models

import * as THREE from 'three';

const VERTEX_SHADER = `
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  varying vec2 vUv;
  
  void main() {
    // No flip - use UVs as-is
    vec2 uv = vUv;
    
    // Apply 4x4 tiling
    uv *= 4.0;
    
    // Brick pattern: offset every other row by 0.5
    float row = floor(uv.y);
    uv.x += mod(row, 2.0) * 0.5;
    
    // Wrap coordinates (handles overflow)
    uv = fract(uv);
    
    // Sample texture
    gl_FragColor = texture2D(map, uv);
  }
`;

const createBrickShaderMaterial = (texture) => {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture }
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER
  });
};

export { createBrickShaderMaterial, VERTEX_SHADER, FRAGMENT_SHADER };

