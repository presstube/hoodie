# Implementation 4: High-Priority Refactoring

## Goal
Refactor codebase to align with prime-directive by decomposing large modules into focused files under 80 LOC each.

## Status: In Progress

---

## Phase 1: Pure Utilities

### Step 1.1: Extract `brick-pattern.js` ✅ COMPLETE

**Time Started:** Step 1 of refactoring
**Time Completed:** Step 1 complete

**Objective:** Extract pure mathematical functions for brick-pattern coordinate normalization and wrapping.

**Functions Extracted:**
- `normalizeCoords(x, y, width, height)` - Wrap coordinates with brick offset
- `getWrappedOffsets(width, height)` - Generate 9 offset positions for brick tiling
- `isOnCanvas(x, y, width, height, margin)` - Bounds checking
- `hasWrapped(x1, y1, x2, y2, width, height)` - Detect coordinate jumps

**Changes Made:**
- ✅ Created new file: `brick-pattern.js` (60 lines)
- ✅ Extracted 4 pure functions from `tile-scribbler.js`
- ✅ Added ES6 module exports
- ✅ Updated `tile-scribbler.js` to import `BrickPattern`
- ✅ Replaced all function calls with `BrickPattern.*` references
- ✅ No linter errors

**File Sizes:**
- `brick-pattern.js`: 60 LOC ✅ (under 80)
- `tile-scribbler.js`: Now 317 LOC (was 377, reduced by 60)

**Testing Checklist:**
- ✅ Drawing still works
- ✅ Wrapping at edges works correctly
- ✅ Brick pattern offset maintained
- ✅ Cursor indicator shows at wrapped positions
- ✅ No visual regressions

**Notes:**
Successfully extracted the first module! These are pure functions with zero dependencies, making this the easiest extraction. The brick-pattern logic is now isolated and independently testable.

**Status:** ✅ TESTED AND WORKING

---

### Step 1.2: Extract `brick-shader.js` ✅ COMPLETE

**Objective:** Extract GLSL shader code from model-viewer into focused module.

**Functions Extracted:**
- `VERTEX_SHADER` constant
- `FRAGMENT_SHADER` constant  
- `createBrickShaderMaterial(texture)` function

**Changes Made:**
- ✅ Created new file: `brick-shader.js` (51 lines)
- ✅ Extracted shader strings and material creator
- ✅ Added ES6 module exports
- ✅ Updated `model-viewer.js` to import `createBrickShaderMaterial`
- ✅ Removed ~40 lines of shader code
- ✅ No linter errors

**File Sizes:**
- `brick-shader.js`: 51 LOC ✅ (under 80)
- `model-viewer.js`: Now 254 LOC (was 297, reduced by 43)

**Testing Checklist:**
- ✅ Model loads correctly
- ✅ Texture applies to model
- ✅ Brick pattern tiling works (4x4 with row offset)
- ✅ Drawing updates appear on model
- ✅ No visual regressions

**Notes:**
Clean extraction of shader code. The GLSL strings are now isolated in their own module, making them easier to modify and test independently. The shader material creator is the only public API.

**Status:** ✅ TESTED AND WORKING

---

### Step 1.3: Extract `canvas-file-io.js` ✅ COMPLETE

**Objective:** Extract save/load functionality into focused utility module.

**Functions Extracted:**
- `saveCanvasAsPNG(canvas, filename)` - Download canvas as PNG
- `loadImageToCanvas(canvas, imagePath)` - Load image URL into canvas
- `loadImageFile(canvas, onComplete)` - Load image file from user

**Changes Made:**
- ✅ Created new file: `canvas-file-io.js` (56 lines)
- ✅ Extracted 3 file I/O functions from `tile-scribbler.js`
- ✅ Added ES6 module exports
- ✅ Updated `tile-scribbler.js` to import `CanvasFileIO`
- ✅ Simplified save/load functions to single-line calls
- ✅ Removed ~50 lines of code
- ✅ No linter errors

**File Sizes:**
- `canvas-file-io.js`: 56 LOC ✅ (under 80)
- `tile-scribbler.js`: Now 283 LOC (was 317, reduced by 34)

**Testing Checklist:**
- ✅ Initial image loads correctly
- ✅ Save button downloads PNG
- ✅ Load button opens file picker
- ✅ Loaded image displays and scales correctly
- ✅ Model texture updates after load

**Notes:**
Clean extraction of all file I/O logic. These functions are now reusable across any canvas-based application. The tile-scribbler module is getting much smaller and more focused on drawing logic.

**Status:** ✅ TESTED AND WORKING

---

## Phase 1 Summary

**Completed:**
- ✅ `brick-pattern.js` (60 LOC) - Pure math utilities
- ✅ `brick-shader.js` (51 LOC) - GLSL shader code
- ✅ `canvas-file-io.js` (56 LOC) - File I/O utilities

**Progress:**
- `tile-scribbler.js`: 377 → 283 LOC (94 lines removed)
- `model-viewer.js`: 297 → 254 LOC (43 lines removed)

**Total:** 3 new focused modules created, 137 lines extracted

**Status:** ✅ PHASE 1 COMPLETE

---

## Phase 2: Stateful Components

### Step 2.1: Extract `cursor-manager.js` ✅ COMPLETE

**Objective:** Extract DOM cursor element management into focused module.

**Functions Extracted:**
- `createCustomCursor(size, color)` - Create cursor DOM element
- `init(canvas, config)` - Initialize cursor with canvas, return controller API
- Controller API: `show(e)`, `hide()`, `setColor(color)`

**Changes Made:**
- ✅ Created new file: `cursor-manager.js` (52 lines)
- ✅ Extracted cursor creation and management logic
- ✅ Added ES6 module exports
- ✅ Updated `tile-scribbler.js` to import `CursorManager`
- ✅ Simplified cursor usage to `cursorManager.show/hide/setColor`
- ✅ Removed ~30 lines of cursor code
- ✅ No linter errors

**File Sizes:**
- `cursor-manager.js`: 52 LOC ✅ (under 80)
- `tile-scribbler.js`: Now 253 LOC (was 283, reduced by 30)

**Testing Checklist:**
- ✅ DOM cursor appears on canvas hover
- ✅ Cursor follows mouse movement
- ✅ Cursor hides on mouseleave
- ✅ Cursor hides while drawing
- ✅ Cursor reappears after drawing
- ✅ Cursor color changes with swatch selection

**Notes:**
Clean extraction of DOM cursor management. The cursor manager now encapsulates all DOM manipulation and event wiring, with a simple API. Side effects (DOM appendChild) are isolated to the init function.

**Status:** ✅ TESTED AND WORKING

---

### Step 2.2: Extract `composite-canvas.js` ✅ COMPLETE

**Objective:** Extract composite canvas management with cursor indicator drawing.

**Functions Extracted:**
- `drawCursorIndicator(ctx, x, y, color, radius)` - Draw cursor circle helper
- `init(config)` - Create composite canvas and return controller API
- `updateWithCursor(x, y, color, onUpdate)` - Update composite with cursor at brick positions
- `clear(onUpdate)` - Clear cursor from composite (copy drawing only)

**Changes Made:**
- ✅ Created new file: `composite-canvas.js` (63 lines)
- ✅ Extracted composite canvas creation and management
- ✅ Added ES6 module exports, imported `BrickPattern`
- ✅ Updated `tile-scribbler.js` to import `CompositeCanvas`
- ✅ Simplified composite usage to `composite.updateWithCursor/clear`
- ✅ Removed ~40 lines of composite logic
- ✅ No linter errors

**File Sizes:**
- `composite-canvas.js`: 63 LOC ✅ (under 80)
- `tile-scribbler.js`: Now 221 LOC (was 253, reduced by 32)

**Testing Checklist:**
- ✅ Cursor indicator appears on model texture
- ✅ Cursor shows at all brick-wrapped positions
- ✅ Cursor updates in real-time as mouse moves
- ✅ Cursor clears when mouse leaves canvas
- ✅ No cursor shows while drawing
- ✅ Drawing updates model texture correctly

**Notes:**
Excellent extraction! The composite canvas logic is now self-contained with clear separation of concerns. It depends on `brick-pattern` for wrapping logic but has no other dependencies. The API is clean and simple.

**Status:** ✅ TESTED AND WORKING

---

## Phase 2 Summary (Tile Scribbler Complete!)

**Completed:**
- ✅ `cursor-manager.js` (52 LOC) - DOM cursor management
- ✅ `composite-canvas.js` (63 LOC) - Composite canvas with cursor indicator

**Progress:**
- `tile-scribbler.js`: 377 → 221 LOC (156 lines removed, 41% reduction)

**Status:** ✅ PHASE 2 COMPLETE FOR TILE-SCRIBBLER

---

## Phase 2 (Continued): Model Viewer Extractions

### Step 2.3: Extract `scene-setup.js` ✅ COMPLETE

**Objective:** Extract Three.js scene initialization utilities.

**Functions Extracted:**
- `createScene(backgroundColor)` - Create Three.js scene
- `createCamera(canvas, distance)` - Create perspective camera
- `createRenderer(canvas)` - Create WebGL renderer
- `createLights(scene)` - Add ambient + directional lights
- `handleResize(camera, renderer, canvas)` - Window resize handler

**Changes Made:**
- ✅ Created new file: `scene-setup.js` (60 lines)
- ✅ Extracted 5 Three.js setup functions
- ✅ Added ES6 module exports
- ✅ Updated `model-viewer.js` to import `SceneSetup`
- ✅ Replaced function calls with `SceneSetup.*` references
- ✅ Removed ~50 lines of setup code
- ✅ No linter errors

**File Sizes:**
- `scene-setup.js`: 60 LOC ✅ (under 80)
- `model-viewer.js`: Now 204 LOC (was 254, reduced by 50)

**Testing Checklist:**
- ✅ Scene renders correctly
- ✅ Camera positioned properly
- ✅ Lighting looks correct
- ✅ Window resize works
- ✅ No visual regressions

**Notes:**
Clean extraction of pure Three.js utilities. These functions have zero dependencies on each other and are highly reusable. Perfect separation of concerns.

**Issue Encountered:** ERR_CONNECTION_RESET when loading scene-setup.js
**Resolution:** Restarted HTTP server to ensure all new module files are accessible.

**Status:** ✅ TESTED AND WORKING

---

### Step 2.4: Extract `model-utils.js` 🔄 IN PROGRESS

**Objective:** Extract model loading, centering, and texture application utilities.

**Functions to Extract:**
- `centerModel(model, camera, canvas, screenWidthPercent, modelScale)` - Center and scale model
- `loadModel(scene, camera, canvas, modelPath, screenWidthPercent, modelScale)` - Load GLTF model
- `applyTexture(model, texture)` - Apply brick shader material to model
- `createCanvasTexture(canvas)` - Create Three.js CanvasTexture

**Dependencies:**
- `brick-shader.js` for `createBrickShaderMaterial()`

**Target:** ~70 LOC

**Changes Made:**
- ✅ Created new file: `model-utils.js` (68 lines)
- ✅ Extracted 4 model manipulation functions
- ✅ Added ES6 module exports
- ✅ Updated `model-viewer.js` to import `ModelUtils`
- ✅ Replaced function calls with `ModelUtils.*` references
- ✅ Removed ~65 lines of model code from `model-viewer.js`
- ✅ Removed unused imports (`GLTFLoader`, `createBrickShaderMaterial`)
- ✅ No linter errors

**File Sizes:**
- `model-utils.js`: 68 LOC ✅ (under 80)
- `model-viewer.js`: Now 148 LOC (was 204, reduced by 56)

**Testing Checklist:**
- [ ] Model loads correctly
- [ ] Model is centered and scaled properly
- [ ] Texture displays with brick pattern
- [ ] No visual regressions

**Notes:**
Clean extraction of model manipulation utilities. These functions work together as a cohesive unit handling all model operations. The `model-viewer.js` file is now much more focused on interaction and animation logic.

**Ready for user testing** ⏸️

---

## Phase 3: Project Restructuring 🎯

### Step 3.1: Organize into `/src` folder ✅ COMPLETE

**Objective:** Move all source code and assets into a clean `/src` folder structure.

**Structure Chosen:** Flat structure for simplicity

**Changes Made:**
- ✅ Created `/src` folder
- ✅ Created `/src/assets` subfolder
- ✅ Moved all 10 JavaScript modules to `/src/`
  - `main.js`
  - `tile-scribbler.js`
  - `model-viewer.js`
  - `brick-pattern.js`
  - `canvas-file-io.js`
  - `cursor-manager.js`
  - `composite-canvas.js`
  - `scene-setup.js`
  - `model-utils.js`
  - `brick-shader.js`
- ✅ Moved assets to `/src/assets/`
  - `hoodie_with_hood_up.glb`
  - `tile-2-dark.png`
  - `tile-2-light.png`
- ✅ Updated `index.html` to load from `src/main.js`
- ✅ Updated asset paths in `main.js` to `./src/assets/`
- ✅ Deleted `hoodie.glb` (old model file)
- ✅ No linter errors

**Final Project Structure:**
```
/HOODIE
  /src
    /assets             # Static assets
      hoodie_with_hood_up.glb
      tile-2-dark.png
      tile-2-light.png
    main.js             # App orchestrator
    tile-scribbler.js   # Drawing UI module
    model-viewer.js     # 3D viewer module
    brick-pattern.js    # Brick tiling utilities
    canvas-file-io.js   # File save/load
    cursor-manager.js   # DOM cursor display
    composite-canvas.js # Canvas composition
    scene-setup.js      # Three.js scene utilities
    model-utils.js      # Model manipulation utilities
    brick-shader.js     # GLSL shader code
  
  index.html            # Entry point
  package.json          # NPM config
  prime-directive.md    # Coding principles
  
  /analysis             # Technical analysis docs
  /architecture         # System design docs
  /implementations      # Implementation notes
  /plans                # Feature plans
  /vids                 # Demo videos
```

**Testing Checklist:**
- [ ] App loads from new location
- [ ] Model loads correctly
- [ ] Texture image loads correctly
- [ ] All drawing features work
- [ ] All buttons work (clear, save, load, swatches)
- [ ] No console errors

**Notes:**
Clean, simple structure. All source code is in `/src`, all assets in `/src/assets`. Documentation and config files remain at root for easy access. This makes it very clear what's source code vs. documentation vs. configuration.

**Ready for user testing** ⏸️

---

