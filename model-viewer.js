import * as THREE from 'three';
import * as SceneSetup from './scene-setup.js';
import * as ModelUtils from './model-utils.js';

// Drag controls: horizontal = rotate, vertical = scale
const createDragControls = (canvas, model, dragSensitivity) => {
  let isDragging = false;
  let previousX = 0;
  let previousY = 0;
  let isAutoRotating = true;
  
  const MIN_SCALE = 0.3;
  const MAX_SCALE = 8.0;
  const SCALE_SENSITIVITY = 0.01;

  const recenterModel = () => {
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
  };

  const startDragging = (e) => {
    e.preventDefault();
    isDragging = true;
    isAutoRotating = false;
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    previousX = clientX;
    previousY = clientY;
    canvas.style.cursor = 'grabbing';
  };

  const drag = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    
    // Horizontal drag = rotation
    const deltaX = clientX - previousX;
    model.rotation.y += deltaX * dragSensitivity;
    
    // Vertical drag = scale (down = smaller, up = bigger)
    const deltaY = clientY - previousY;
    const currentScale = model.scale.x;
    const newScale = currentScale - (deltaY * SCALE_SENSITIVITY);
    const clampedScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale));
    model.scale.setScalar(clampedScale);
    recenterModel();
    
    previousX = clientX;
    previousY = clientY;
  };

  const stopDragging = () => {
    if (isDragging) {
      isDragging = false;
      isAutoRotating = true;
      canvas.style.cursor = 'grab';
    }
  };

  // Event listeners
  canvas.addEventListener('mousedown', startDragging);
  canvas.addEventListener('touchstart', startDragging, { passive: false });
  
  document.addEventListener('mousemove', drag);
  document.addEventListener('mouseup', stopDragging);
  document.addEventListener('touchmove', drag, { passive: false });
  document.addEventListener('touchend', stopDragging);
  
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'none';

  return () => isAutoRotating;
};

// Animation loop
const animate = (renderer, scene, camera, model, shouldAutoRotate, autoRotationSpeed) => {
  const loop = () => {
    requestAnimationFrame(loop);
    
    if (shouldAutoRotate()) {
      model.rotation.y += autoRotationSpeed;
    }
    
    renderer.render(scene, camera);
  };
  loop();
};

// Initialize model viewer
const init = async (config) => {
  const {
    canvasId,
    modelPath,
    sourceCanvas,
    backgroundColor,
    cameraDistance,
    screenWidthPercent,
    modelScale = 0.7,
    dragSensitivity,
    autoRotationSpeed,
  } = config;

  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    console.error(`Canvas ${canvasId} not found`);
    return null;
  }

  const scene = SceneSetup.createScene(backgroundColor);
  const camera = SceneSetup.createCamera(canvas, cameraDistance);
  const renderer = SceneSetup.createRenderer(canvas);
  
  SceneSetup.createLights(scene);
  SceneSetup.handleResize(camera, renderer, canvas);
  
  try {
    const model = await ModelUtils.loadModel(scene, camera, canvas, modelPath, screenWidthPercent, modelScale);
    
    let texture;
    if (sourceCanvas) {
      texture = ModelUtils.createCanvasTexture(sourceCanvas);
    }
    
    ModelUtils.applyTexture(model, texture);
    const shouldAutoRotate = createDragControls(canvas, model, dragSensitivity);
    animate(renderer, scene, camera, model, shouldAutoRotate, autoRotationSpeed);
    
    return {
      updateTexture: () => {
        if (texture) {
          texture.needsUpdate = true;
        }
      },
    };
  } catch (error) {
    console.error('Error loading resources:', error);
    return null;
  }
};

export { init };

