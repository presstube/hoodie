import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Configuration
const CONFIG = {
  modelPath: './hoodie.glb',
  texturePath: './tile-2-dark.png',
  cameraDistance: 5,
  dragSensitivity: 0.005,
  screenWidthPercent: 0.8,
  autoRotationSpeed: 0.001,
};

// Create scene
const createScene = () => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x222222);
  return scene;
};

// Create camera
const createCamera = (canvas) => {
  const camera = new THREE.PerspectiveCamera(
    45,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    1000
  );
  camera.position.z = CONFIG.cameraDistance;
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

// Apply texture to model
const applyTexture = (model, texture) => {
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  
  // Reduce tile size by half (4x4 instead of 2x2 = tighter texture)
  texture.repeat.set(4, 4);
  
  // Offset by 50% horizontally for brick pattern tiling
  texture.offset.x = 0.5;
  
  model.traverse((child) => {
    if (child.isMesh) {
      child.material.map = texture;
      child.material.needsUpdate = true;
    }
  });
};

// Load texture
const loadTexture = () => {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      CONFIG.texturePath,
      resolve,
      undefined,
      reject
    );
  });
};

// Center and scale model to fit screen width percentage
const centerModel = (model, camera, canvas) => {
  // Calculate bounding box before any transformations
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  
  // Calculate visible width at model's distance
  const distance = CONFIG.cameraDistance;
  const vFov = camera.fov * Math.PI / 180;
  const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
  const visibleWidth = visibleHeight * camera.aspect;
  
  // Scale model to desired screen width percentage
  const targetWidth = visibleWidth * CONFIG.screenWidthPercent;
  const scale = targetWidth / size.x;
  model.scale.setScalar(scale);
  
  // Center the model AFTER scaling
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  model.position.sub(scaledCenter);
};

// Load model
const loadModel = (scene, camera, canvas) => {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      CONFIG.modelPath,
      (gltf) => {
        const model = gltf.scene;
        centerModel(model, camera, canvas);
        scene.add(model);
        resolve(model);
      },
      undefined,
      reject
    );
  });
};

// Drag controls with auto-rotation
const createDragControls = (canvas, model) => {
  let isDragging = false;
  let previousMouseX = 0;
  let isAutoRotating = true;

  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    isAutoRotating = false;
    previousMouseX = e.clientX;
    canvas.style.cursor = 'grabbing';
  });

  canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const deltaX = e.clientX - previousMouseX;
    model.rotation.y += deltaX * CONFIG.dragSensitivity;
    previousMouseX = e.clientX;
  });

  const stopDragging = () => {
    if (isDragging) {
      isDragging = false;
      isAutoRotating = true;
      canvas.style.cursor = 'grab';
    }
  };

  canvas.addEventListener('mouseup', stopDragging);
  canvas.addEventListener('mouseleave', stopDragging);
  canvas.style.cursor = 'grab';

  return () => isAutoRotating;
};

// Animation loop
const animate = (renderer, scene, camera, model, shouldAutoRotate) => {
  const loop = () => {
    requestAnimationFrame(loop);
    
    // Auto-rotate if not being dragged
    if (shouldAutoRotate()) {
      model.rotation.y += CONFIG.autoRotationSpeed;
    }
    
    renderer.render(scene, camera);
  };
  loop();
};

// Handle window resize
const handleResize = (camera, renderer, canvas) => {
  window.addEventListener('resize', () => {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  });
};

// Initialize
const init = async () => {
  const canvas = document.getElementById('canvas');
  const container = document.getElementById('right-panel');
  const scene = createScene();
  const camera = createCamera(canvas);
  const renderer = createRenderer(canvas);
  
  createLights(scene);
  handleResize(camera, renderer, canvas);
  
  try {
    const [model, texture] = await Promise.all([
      loadModel(scene, camera, canvas),
      loadTexture()
    ]);
    
    applyTexture(model, texture);
    const shouldAutoRotate = createDragControls(canvas, model);
    animate(renderer, scene, camera, model, shouldAutoRotate);
  } catch (error) {
    console.error('Error loading resources:', error);
  }
};

init();

