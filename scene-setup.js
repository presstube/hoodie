// Scene Setup
// Three.js scene initialization utilities

import * as THREE from 'three';

// Create scene
const createScene = (backgroundColor) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(backgroundColor);
  return scene;
};

// Create camera
const createCamera = (canvas, distance) => {
  const camera = new THREE.PerspectiveCamera(
    45,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    1000
  );
  camera.position.z = distance;
  return camera;
};

// Create renderer
const createRenderer = (canvas) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  return renderer;
};

// Create lights
const createLights = (scene) => {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 5, 5);
  
  scene.add(ambientLight);
  scene.add(directionalLight);
};

// Handle window resize
const handleResize = (camera, renderer, canvas) => {
  window.addEventListener('resize', () => {
    // Get the parent container's size, not the canvas
    const container = canvas.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;
    
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });
};

export { createScene, createCamera, createRenderer, createLights, handleResize };

