// Model Utils
// Utilities for loading and manipulating 3D models

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createBrickShaderMaterial } from './brick-shader.js';

// Center and scale model to fit viewport
const centerModel = (model, camera, canvas, screenWidthPercent, modelScale = 1.0) => {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  
  const distance = camera.position.z;
  const vFov = camera.fov * Math.PI / 180;
  const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
  const visibleWidth = visibleHeight * camera.aspect;
  
  const targetWidth = visibleWidth * screenWidthPercent;
  const scale = (targetWidth / size.x) * modelScale;
  model.scale.setScalar(scale);
  
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  model.position.sub(scaledCenter);
  
  // Set initial rotation to face forward
  model.rotation.y = -Math.PI/2;
};

// Load GLTF model
const loadModel = (scene, camera, canvas, modelPath, screenWidthPercent, modelScale) => {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      modelPath,
      (gltf) => {
        const model = gltf.scene;
        centerModel(model, camera, canvas, screenWidthPercent, modelScale);
        scene.add(model);
        resolve(model);
      },
      undefined,
      reject
    );
  });
};

// Apply texture to model using brick shader
const applyTexture = (model, texture) => {
  const material = createBrickShaderMaterial(texture);
  
  model.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};

// Create canvas texture
const createCanvasTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

export { centerModel, loadModel, applyTexture, createCanvasTexture };

