# Plan 4: High-Priority Refactoring

## Overview

Refactor the codebase to align with prime-directive guidelines by decomposing large modules into focused files under 80 lines each, reducing parameter coupling, and isolating side effects.

**Goal:** Maintain all existing functionality while improving code maintainability, testability, and adherence to architectural principles.

**Scope:** High-priority items only (6-8 hours estimated effort)

---

## Current State

| Module | Current LOC | Violations | Target |
|--------|-------------|------------|--------|
| `tile-scribbler.js` | 377 | File size, parameter coupling, mixed concerns | 5 files @ ~60 LOC |
| `model-viewer.js` | 297 | File size, shader inlining, mixed concerns | 5 files @ ~50 LOC |
| `main.js` | 88 | Slightly over, repetitive UI wiring | 2 files @ ~50 LOC |

---

## Refactoring Strategy

### Phase 1: Extract Pure Utilities
Extract pure functions into standalone modules. These have no dependencies and can be moved immediately.

### Phase 2: Extract Stateful Components
Extract components that manage state but have minimal dependencies.

### Phase 3: Restructure Core Modules
Slim down core modules to orchestration logic only.

### Phase 4: Update Imports
Wire up new module structure in main.js.

---

## Task 1: Split `tile-scribbler.js`

**Current:** 377 lines, single monolithic file
**Target:** 5 focused modules

### 1.1 Extract `brick-pattern.js` (~50 LOC)

**Purpose:** Pure mathematical functions for brick-pattern tiling

**Functions to Extract:**
```javascript
// Normalize coordinates to wrap within canvas bounds with brick pattern
const normalizeCoords = (x, y, width, height) => { /* ... */ };

// Get all wrapped drawing positions for brick pattern
const getWrappedOffsets = (width, height) => { /* ... */ };

// Check if point is within canvas bounds (with margin for line width)
const isOnCanvas = (x, y, width, height, margin = 10) => { /* ... */ };

// Detect if coordinates wrapped (jumped too far)
const hasWrapped = (x1, y1, x2, y2, width, height) => { /* ... */ };
```

**Export:**
```javascript
export { normalizeCoords, getWrappedOffsets, isOnCanvas, hasWrapped };
```

**Dependencies:** None (pure functions)
**Priority:** High (easiest, enables other extractions)

---

### 1.2 Extract `cursor-manager.js` (~60 LOC)

**Purpose:** DOM cursor element creation and management

**Functions to Extract:**
```javascript
// Create custom cursor DOM element
const createCustomCursor = (size, color) => {
  const cursor = document.createElement('div');
  cursor.id = 'custom-cursor';
  cursor.style.cssText = `
    position: fixed;
    width: ${size}px;
    height: ${size}px;
    background: ${color};
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    display: none;
    transform: translate(-50%, -50%);
  `;
  return cursor;
};

// Cursor controller
const init = (canvas, initialColor = '#ffffff') => {
  const cursor = createCustomCursor(5, initialColor);
  document.body.appendChild(cursor);
  
  const show = (e) => {
    cursor.style.display = 'block';
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
  };
  
  const hide = () => {
    cursor.style.display = 'none';
  };
  
  const setColor = (color) => {
    cursor.style.background = color;
  };
  
  // Wire to canvas
  canvas.addEventListener('mouseenter', show);
  canvas.addEventListener('mousemove', show);
  canvas.addEventListener('mouseleave', hide);
  
  return { show, hide, setColor };
};

export { init };
```

**Dependencies:** None
**Priority:** High (isolated, clear boundaries)

---

### 1.3 Extract `composite-canvas.js` (~70 LOC)

**Purpose:** Manage composite canvas with cursor indicator

**API:**
```javascript
const init = (config) => {
  const {
    sourceCanvas,      // Drawing canvas to composite
    width,
    height,
    brickPattern       // { normalizeCoords, getWrappedOffsets, isOnCanvas }
  } = config;
  
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = width;
  compositeCanvas.height = height;
  const ctx = compositeCanvas.getContext('2d');
  
  // Initialize with source
  ctx.drawImage(sourceCanvas, 0, 0);
  
  const drawCursorIndicator = (x, y, color, radius = 10) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  };
  
  const updateWithCursor = (mouseX, mouseY, color) => {
    // Clear and copy source
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sourceCanvas, 0, 0);
    
    // Draw cursor at all wrapped positions
    const offsets = brickPattern.getWrappedOffsets(width, height);
    offsets.forEach(offset => {
      const x = mouseX + offset.x;
      const y = mouseY + offset.y;
      if (brickPattern.isOnCanvas(x, y, width, height, 20)) {
        drawCursorIndicator(x, y, color);
      }
    });
  };
  
  const clear = () => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sourceCanvas, 0, 0);
  };
  
  return {
    canvas: compositeCanvas,
    updateWithCursor,
    clear
  };
};

export { init };
```

**Dependencies:** `brick-pattern.js`
**Priority:** High (reduces tile-scribbler complexity significantly)

---

### 1.4 Extract `canvas-file-io.js` (~50 LOC)

**Purpose:** Save/load canvas as PNG

**API:**
```javascript
const saveCanvasAsPNG = (canvas, filename) => {
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `canvas-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
};

const loadImageToCanvas = (canvas, imagePath) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(ctx);
    };
    img.onerror = reject;
    img.src = imagePath;
  });
};

const loadImageFile = (canvas, onComplete) => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/jpg';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      if (onComplete) onComplete();
    };
    img.src = URL.createObjectURL(file);
  };
  input.click();
};

export { saveCanvasAsPNG, loadImageToCanvas, loadImageFile };
```

**Dependencies:** None
**Priority:** Medium (nice-to-have, clear boundaries)

---

### 1.5 Refactor `tile-scribbler.js` (~120 LOC)

**Purpose:** Core drawing logic and API orchestration

**New Structure:**
```javascript
import * as BrickPattern from './brick-pattern.js';
import * as CursorManager from './cursor-manager.js';
import * as CompositeCanvas from './composite-canvas.js';
import * as CanvasFileIO from './canvas-file-io.js';

const createDrawingHandlers = (config) => {
  const {
    canvas,
    ctx,
    compositeCanvas,
    cursorManager,
    onUpdate,
    brickPattern
  } = config;
  
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let currentColor = '#ffffff';
  
  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches?.[0]?.clientX ?? e.changedTouches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.changedTouches?.[0]?.clientY ?? e.clientY;
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    return brickPattern.normalizeCoords(x, y, canvas.width, canvas.height);
  };
  
  const startDrawing = (e) => {
    e.preventDefault();
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastX = coords.x;
    lastY = coords.y;
    cursorManager.hide();
    // Add document listeners...
  };
  
  const draw = (e) => {
    if (!isDrawing) return;
    // Drawing logic...
    compositeCanvas.clear();
    onUpdate();
  };
  
  const stopDrawing = (e) => {
    // Stop drawing logic...
    cursorManager.show(e);
  };
  
  // Event listeners...
  canvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) {
      const coords = getCanvasCoords(e);
      compositeCanvas.updateWithCursor(coords.x, coords.y, currentColor);
      onUpdate();
    }
  });
  
  canvas.addEventListener('mouseleave', () => {
    compositeCanvas.clear();
    onUpdate();
  });
  
  return {
    setColor: (color) => {
      currentColor = color;
      cursorManager.setColor(color);
    }
  };
};

const init = async (config) => {
  const { canvasId, imagePath } = config;
  const canvas = document.getElementById(canvasId);
  
  if (!canvas) {
    console.error(`Canvas ${canvasId} not found`);
    return null;
  }

  const ctx = await CanvasFileIO.loadImageToCanvas(canvas, imagePath);
  
  const composite = CompositeCanvas.init({
    sourceCanvas: canvas,
    width: canvas.width,
    height: canvas.height,
    brickPattern: BrickPattern
  });
  
  const cursor = CursorManager.init(canvas);
  
  let drawingHandlers = null;
  let updateCallback = null;
  
  return {
    canvas,
    compositeCanvas: composite.canvas,
    setupDrawing: (onUpdate) => {
      updateCallback = onUpdate;
      drawingHandlers = createDrawingHandlers({
        canvas,
        ctx,
        compositeCanvas: composite,
        cursorManager: cursor,
        onUpdate,
        brickPattern: BrickPattern
      });
    },
    setColor: (color) => drawingHandlers?.setColor(color),
    clear: (onComplete) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      composite.clear();
      if (onComplete) onComplete();
    },
    save: () => CanvasFileIO.saveCanvasAsPNG(canvas, `hoodie-texture-${Date.now()}.png`),
    load: () => CanvasFileIO.loadImageFile(canvas, () => {
      composite.clear();
      if (updateCallback) updateCallback();
    })
  };
};

export { init };
```

**Dependencies:** All extracted modules
**Priority:** High (core functionality)

---

## Task 2: Split `model-viewer.js`

**Current:** 297 lines
**Target:** 5 focused modules

### 2.1 Extract `brick-shader.js` (~50 LOC)

**Purpose:** GLSL shader for brick-pattern tiling

**Content:**
```javascript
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
    vec2 uv = vUv;
    uv *= 4.0;
    float row = floor(uv.y);
    uv.x += mod(row, 2.0) * 0.5;
    uv = fract(uv);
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
```

**Dependencies:** Three.js
**Priority:** High (simple extraction)

---

### 2.2 Extract `scene-setup.js` (~60 LOC)

**Purpose:** Three.js scene initialization utilities

**API:**
```javascript
import * as THREE from 'three';

const createScene = (backgroundColor) => {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(backgroundColor);
  return scene;
};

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

const createRenderer = (canvas) => {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  return renderer;
};

const createLights = (scene) => {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 5, 5);
  scene.add(ambientLight);
  scene.add(directionalLight);
};

const handleResize = (camera, renderer, canvas) => {
  window.addEventListener('resize', () => {
    const container = canvas.parentElement;
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
  });
};

export { createScene, createCamera, createRenderer, createLights, handleResize };
```

**Dependencies:** Three.js
**Priority:** High (pure utilities)

---

### 2.3 Extract `model-utils.js` (~70 LOC)

**Purpose:** Model loading and manipulation

**API:**
```javascript
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createBrickShaderMaterial } from './brick-shader.js';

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
  model.rotation.y = -Math.PI/2;
};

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

const applyTexture = (model, texture) => {
  const material = createBrickShaderMaterial(texture);
  model.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};

const createCanvasTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
};

export { centerModel, loadModel, applyTexture, createCanvasTexture };
```

**Dependencies:** Three.js, `brick-shader.js`
**Priority:** High (clear boundaries)

---

### 2.4 Extract `drag-controls.js` (~70 LOC)

**Purpose:** User interaction for rotation and scaling

**API:**
```javascript
import * as THREE from 'three';

const createDragControls = (config) => {
  const {
    canvas,
    model,
    dragSensitivity,
    minScale = 0.3,
    maxScale = 8.0,
    scaleSensitivity = 0.01
  } = config;
  
  let isDragging = false;
  let previousX = 0;
  let previousY = 0;
  let isAutoRotating = true;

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
    
    // Horizontal = rotation
    const deltaX = clientX - previousX;
    model.rotation.y += deltaX * dragSensitivity;
    
    // Vertical = scale
    const deltaY = clientY - previousY;
    const currentScale = model.scale.x;
    const newScale = currentScale - (deltaY * scaleSensitivity);
    const clampedScale = Math.max(minScale, Math.min(maxScale, newScale));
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

export { createDragControls };
```

**Dependencies:** Three.js
**Priority:** Medium (could stay in main module)

---

### 2.5 Refactor `model-viewer.js` (~50 LOC)

**Purpose:** Orchestrate scene, model, and animation

**New Structure:**
```javascript
import * as THREE from 'three';
import * as SceneSetup from './scene-setup.js';
import * as ModelUtils from './model-utils.js';
import { createDragControls } from './drag-controls.js';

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
    
    const shouldAutoRotate = createDragControls({
      canvas,
      model,
      dragSensitivity
    });
    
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
```

**Dependencies:** All extracted modules
**Priority:** High (core orchestration)

---

## Task 3: Reduce Parameter Coupling

**Current:** Functions with 4-6 parameters
**Target:** Configuration objects with 1-2 parameters

### Examples:

**Before:**
```javascript
createDrawingHandlers(canvas, ctx, onDrawComplete, compositeCanvas, compositeCtx, updateTextureCallback)
```

**After:**
```javascript
createDrawingHandlers({
  canvas,
  ctx,
  compositeCanvas,
  cursorManager,
  onUpdate,
  brickPattern
})
```

**Priority:** High (done as part of Tasks 1-2)

---

## Task 4: Extract UI Controller (Optional)

**Current:** Button wiring in `main.js`
**Target:** Dedicated UI controller module

### Extract `ui-controller.js` (~40 LOC)

```javascript
const setupButtons = (buttonConfigs) => {
  buttonConfigs.forEach(({ id, onClick }) => {
    const btn = document.getElementById(id);
    if (btn) {
      btn.addEventListener('click', onClick);
    }
  });
};

const setupColorSwatches = (selector, onColorChange, defaultColor) => {
  const swatches = document.querySelectorAll(selector);
  
  swatches.forEach(btn => {
    btn.addEventListener('click', () => {
      swatches.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const color = btn.dataset.color;
      onColorChange(color);
    });
  });
  
  // Set default
  const defaultBtn = document.querySelector(`${selector}[data-color="${defaultColor}"]`);
  if (defaultBtn) defaultBtn.classList.add('active');
};

export { setupButtons, setupColorSwatches };
```

**Usage in `main.js`:**
```javascript
import * as UIController from './ui-controller.js';

UIController.setupButtons([
  { id: 'clear-btn', onClick: () => tileScribbler.clear(modelViewer.updateTexture) },
  { id: 'save-btn', onClick: () => tileScribbler.save() },
  { id: 'load-btn', onClick: () => tileScribbler.load() }
]);

UIController.setupColorSwatches(
  '.swatch-btn',
  (color) => tileScribbler.setColor(color),
  '#ffffff'
);
```

**Priority:** Medium (nice cleanup, not critical)

---

## Implementation Order

### Phase 1: Pure Utilities (2 hours)
1. ✅ Extract `brick-pattern.js`
2. ✅ Extract `brick-shader.js`
3. ✅ Extract `canvas-file-io.js`

### Phase 2: Stateful Components (2 hours)
4. ✅ Extract `cursor-manager.js`
5. ✅ Extract `composite-canvas.js`
6. ✅ Extract `scene-setup.js`
7. ✅ Extract `model-utils.js`

### Phase 3: Interaction (1.5 hours)
8. ✅ Extract `drag-controls.js`
9. ✅ (Optional) Extract `ui-controller.js`

### Phase 4: Core Refactor (2 hours)
10. ✅ Refactor `tile-scribbler.js` to use extracted modules
11. ✅ Refactor `model-viewer.js` to use extracted modules
12. ✅ Update `main.js` imports and wiring

### Phase 5: Testing & Validation (0.5 hours)
13. ✅ Test all functionality
14. ✅ Verify no regressions
15. ✅ Check file sizes against targets

---

## Success Criteria

- [ ] All modules under 80 LOC
- [ ] No functions with >4 parameters
- [ ] Pure functions separated from stateful logic
- [ ] Side effects isolated to init functions
- [ ] All existing functionality works identically
- [ ] No linter errors
- [ ] Clear, single-purpose modules

---

## Testing Checklist

### Drawing
- [ ] Can draw on canvas
- [ ] Lines wrap correctly at edges
- [ ] Brick pattern wrapping works
- [ ] Color changes work
- [ ] Clear button works

### Model
- [ ] Model loads and displays
- [ ] Texture updates in real-time
- [ ] Rotation works (horizontal drag)
- [ ] Scaling works (vertical drag)
- [ ] Responsive resize works

### Cursor
- [ ] DOM cursor shows/hides correctly
- [ ] Canvas cursor appears on model texture
- [ ] Cursor respects brick wrapping
- [ ] Cursor disappears during drawing

### File I/O
- [ ] Save downloads PNG
- [ ] Load opens file picker
- [ ] Loaded image displays correctly
- [ ] Model texture updates after load

---

## Post-Refactoring Structure

```
/project-root
  /analysis
    analysis-1.md
  /architecture
    architecture-1.md
  /plans
    plan-1.md
    plan-2.md
    plan-3.md
    plan-4.md          # This file
  /implementations
    implementation-1.md
    implementation-2.md
    implementation-3.md
  
  # Core
  index.html
  main.js              (~50 LOC)
  
  # Tile Scribbler modules
  tile-scribbler.js    (~120 LOC)
  brick-pattern.js     (~50 LOC)
  cursor-manager.js    (~60 LOC)
  composite-canvas.js  (~70 LOC)
  canvas-file-io.js    (~50 LOC)
  
  # Model Viewer modules
  model-viewer.js      (~50 LOC)
  brick-shader.js      (~50 LOC)
  scene-setup.js       (~60 LOC)
  model-utils.js       (~70 LOC)
  drag-controls.js     (~70 LOC)
  
  # Optional
  ui-controller.js     (~40 LOC)
  
  # Assets
  tile-2-dark.png
  hoodie_with_hood_up.glb
  
  # Config
  prime-directive.md
  package.json
  .gitignore
```

**Total Modules:** 12-13 focused files
**Average LOC:** ~60 per file
**Max LOC:** ~120 (tile-scribbler.js core logic)

---

## Notes

- All refactoring preserves existing functionality
- No new features added during refactor
- Each extracted module is independently testable
- Pure functions have no side effects
- Side effects isolated to init functions
- Configuration objects reduce coupling
- Clear, focused single-responsibility modules

---

## Next Steps After Completion

1. Document refactoring in `implementation-4.md`
2. Update `architecture-1.md` with new module structure
3. Consider adding JSDoc comments to public APIs
4. Consider adding unit tests for pure functions
5. Ready for new features on clean foundation

