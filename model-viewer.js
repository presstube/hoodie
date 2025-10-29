import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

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

// Apply texture to model
const applyTexture = (model, texture) => {
  const material = createBrickShaderMaterial(texture);
  
  model.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};

// Create shader material with brick pattern UV mapping
const createBrickShaderMaterial = (texture) => {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: texture }
    },
    
    vertexShader: `
      varying vec2 vUv;
      
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    
    fragmentShader: `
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
    `
  });
};

// Create canvas texture
const createCanvasTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

// Center and scale model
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

// Load model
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

  const scene = createScene(backgroundColor);
  const camera = createCamera(canvas, cameraDistance);
  const renderer = createRenderer(canvas);
  
  createLights(scene);
  handleResize(camera, renderer, canvas);
  
  try {
    const model = await loadModel(scene, camera, canvas, modelPath, screenWidthPercent, modelScale);
    
    let texture;
    if (sourceCanvas) {
      texture = createCanvasTexture(sourceCanvas);
    }
    
    applyTexture(model, texture);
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

