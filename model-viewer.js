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
        // Flip Y for CanvasTexture compatibility
        vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
        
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
const centerModel = (model, camera, canvas, screenWidthPercent) => {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  
  const distance = camera.position.z;
  const vFov = camera.fov * Math.PI / 180;
  const visibleHeight = 2 * Math.tan(vFov / 2) * distance;
  const visibleWidth = visibleHeight * camera.aspect;
  
  const targetWidth = visibleWidth * screenWidthPercent;
  const scale = targetWidth / size.x;
  model.scale.setScalar(scale);
  
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());
  model.position.sub(scaledCenter);
};

// Load model
const loadModel = (scene, camera, canvas, modelPath, screenWidthPercent) => {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.load(
      modelPath,
      (gltf) => {
        const model = gltf.scene;
        centerModel(model, camera, canvas, screenWidthPercent);
        scene.add(model);
        resolve(model);
      },
      undefined,
      reject
    );
  });
};

// Drag controls with auto-rotation
const createDragControls = (canvas, model, dragSensitivity) => {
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
    model.rotation.y += deltaX * dragSensitivity;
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
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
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
    const model = await loadModel(scene, camera, canvas, modelPath, screenWidthPercent);
    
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

