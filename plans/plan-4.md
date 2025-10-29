
# Plan 4: Real-Time Cursor Indicator on 3D Model

## Overview
Display the scribbler's cursor position on the 3D hoodie model in real-time, showing where the user will draw before they actually start drawing. The cursor indicator must respect the brick-pattern tiling so it appears at all wrapped positions simultaneously.

## Problem Statement

Currently:
- Custom cursor appears on the 2D scribbler canvas (via DOM element)
- No visual feedback on the 3D model showing where drawing will occur
- User can't see how cursor position maps to the tiled texture on the model

Goal:
- Show cursor indicator on the texture (and thus the model)
- Maintain separation between permanent drawing and ephemeral cursor
- Respect brick-pattern tiling (cursor appears at all wrapped positions)
- Hide cursor during actual drawing

## Core Challenge

The Three.js model uses a `CanvasTexture` that reads from the scribbler canvas. To show a cursor on the model without permanently drawing it, we need to:

1. Keep permanent drawing separate from temporary cursor visualization
2. Composite both layers before the model reads the texture
3. Update the composite on mousemove (but not during drawing)
4. Apply brick-aware wrapping to cursor positions

## Architecture Options

### Option 1: Two-Layer Canvas Composite (Recommended)

**Concept:** Separate drawing canvas from display canvas

**Flow:**
```
Drawing Canvas (permanent strokes)
         ↓
Composite Canvas (drawing + cursor indicator) ← mousemove updates
         ↓
Three.js Texture (reads composite)
```

**Implementation:**

1. **Create composite canvas** in `tile-scribbler.js`:
   ```javascript
   const drawingCanvas = document.getElementById('tile-canvas'); // User sees this
   const compositeCanvas = document.createElement('canvas'); // Hidden, for model
   compositeCanvas.width = drawingCanvas.width;
   compositeCanvas.height = drawingCanvas.height;
   ```

2. **Update composite on mousemove** (when NOT drawing):
   ```javascript
   const updateComposite = (mouseX, mouseY) => {
     // Copy permanent drawing layer
     compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
     compositeCtx.drawImage(drawingCanvas, 0, 0);
     
     // Draw cursor indicators at all brick-wrapped positions
     const offsets = getWrappedOffsets(canvas.width, canvas.height);
     offsets.forEach(offset => {
       const x = mouseX + offset.x;
       const y = mouseY + offset.y;
       if (isOnCanvas(x, y, canvas.width, canvas.height, 20)) {
         drawCursorIndicator(compositeCtx, x, y, currentColor);
       }
     });
     
     onTextureUpdate(); // Signal model to refresh
   };
   ```

3. **Draw cursor indicator function**:
   ```javascript
   const drawCursorIndicator = (ctx, x, y, color) => {
     ctx.save();
     ctx.beginPath();
     ctx.arc(x, y, 5, 0, Math.PI * 2);
     ctx.strokeStyle = color;
     ctx.lineWidth = 2;
     ctx.stroke();
     ctx.restore();
   };
   ```

4. **Wire up events**:
   ```javascript
   canvas.addEventListener('mousemove', (e) => {
     if (!isDrawing) {
       const coords = getCanvasCoords(e);
       updateComposite(coords.x, coords.y);
     }
   });
   
   canvas.addEventListener('mouseleave', () => {
     // Clear cursor from composite
     compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
     compositeCtx.drawImage(drawingCanvas, 0, 0);
     onTextureUpdate();
   });
   ```

5. **Pass composite to model**:
   ```javascript
   // In main.js
   const modelViewer = await ModelViewer.init({
     ...CONFIG.modelViewer,
     sourceCanvas: tileScribbler.compositeCanvas, // Changed from .canvas
   });
   ```

**Pros:**
- Clean separation: drawing canvas never touched by cursor
- Simple to implement
- Cursor only redraws on mousemove (efficient)
- Drawing canvas stays pure (easy to export/save)

**Cons:**
- Extra canvas element (minimal memory cost)
- Composite operation on every mousemove (negligible performance impact)

---

### Option 2: Continuous Animation Loop

**Concept:** Update composite every frame in Three.js render loop

**Flow:**
```
Drawing Canvas (permanent)
         ↓
Composite Canvas (redraws every frame) ← animation loop
         ↓
Three.js Texture (updates every frame)
```

**Implementation:**

1. **Track mouse position** in `tile-scribbler.js`:
   ```javascript
   let currentMousePos = null;
   
   canvas.addEventListener('mousemove', (e) => {
     currentMousePos = getCanvasCoords(e);
   });
   
   canvas.addEventListener('mouseleave', () => {
     currentMousePos = null;
   });
   ```

2. **Export refresh function**:
   ```javascript
   const refreshComposite = () => {
     compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
     compositeCtx.drawImage(drawingCanvas, 0, 0);
     
     if (currentMousePos && !isDrawing) {
       const offsets = getWrappedOffsets(canvas.width, canvas.height);
       offsets.forEach(offset => {
         const x = currentMousePos.x + offset.x;
         const y = currentMousePos.y + offset.y;
         if (isOnCanvas(x, y, canvas.width, canvas.height, 20)) {
           drawCursorIndicator(compositeCtx, x, y, currentColor);
         }
       });
     }
     
     return compositeCanvas;
   };
   
   return {
     canvas: drawingCanvas,
     compositeCanvas,
     refreshComposite,
     // ... other exports
   };
   ```

3. **Update in animation loop** (`model-viewer.js`):
   ```javascript
   const animate = (renderer, scene, camera, model, shouldAutoRotate, autoRotationSpeed, tileScribbler) => {
     const loop = () => {
       requestAnimationFrame(loop);
       
       // Refresh composite and texture every frame
       if (tileScribbler) {
         tileScribbler.refreshComposite();
         texture.needsUpdate = true;
       }
       
       if (shouldAutoRotate()) {
         model.rotation.y += autoRotationSpeed;
       }
       
       renderer.render(scene, camera);
     };
     loop();
   };
   ```

**Pros:**
- Smoothest cursor movement on model (60fps)
- Cursor always perfectly in sync
- Integrates naturally with Three.js render loop

**Cons:**
- Updates texture every frame (even when mouse not moving)
- Higher CPU usage (though still minimal)
- Couples scribbler to model viewer's animation loop

---

### Option 3: Offscreen Canvas Layer System

**Concept:** Professional multi-layer architecture

**Flow:**
```
Base Image Layer (immutable)
Drawing Layer (strokes)
Cursor Layer (ephemeral)
Guide Layer (optional - grid, rulers, etc.)
         ↓
Compositor (combines visible layers)
         ↓
Three.js Texture
```

**Implementation:**

1. **Layer system** in `tile-scribbler.js`:
   ```javascript
   const layers = {
     base: createCanvas(width, height),      // Original image
     drawing: createCanvas(width, height),   // Permanent strokes
     cursor: createCanvas(width, height),    // Ephemeral cursor
     composite: createCanvas(width, height), // Final output
   };
   
   const createCanvas = (width, height) => {
     const canvas = document.createElement('canvas');
     canvas.width = width;
     canvas.height = height;
     return { canvas, ctx: canvas.getContext('2d') };
   };
   ```

2. **Compositor function**:
   ```javascript
   const composeLayers = () => {
     const { composite, base, drawing, cursor } = layers;
     
     composite.ctx.clearRect(0, 0, composite.canvas.width, composite.canvas.height);
     composite.ctx.drawImage(base.canvas, 0, 0);
     composite.ctx.drawImage(drawing.canvas, 0, 0);
     composite.ctx.drawImage(cursor.canvas, 0, 0);
     
     return composite.canvas;
   };
   ```

3. **Update cursor layer**:
   ```javascript
   const updateCursorLayer = (x, y) => {
     const { cursor } = layers;
     cursor.ctx.clearRect(0, 0, cursor.canvas.width, cursor.canvas.height);
     
     if (x !== null && y !== null) {
       const offsets = getWrappedOffsets(cursor.canvas.width, cursor.canvas.height);
       offsets.forEach(offset => {
         const cx = x + offset.x;
         const cy = y + offset.y;
         if (isOnCanvas(cx, cy, cursor.canvas.width, cursor.canvas.height, 20)) {
           drawCursorIndicator(cursor.ctx, cx, cy, currentColor);
         }
       });
     }
     
     composeLayers();
     onTextureUpdate();
   };
   ```

4. **Drawing operations target drawing layer**:
   ```javascript
   const draw = (e) => {
     if (!isDrawing) return;
     // ... get coords ...
     
     // Draw to drawing layer, not composite
     const ctx = layers.drawing.ctx;
     ctx.strokeStyle = currentColor;
     // ... draw operations ...
     
     composeLayers();
     onTextureUpdate();
   };
   ```

**Pros:**
- Highly extensible (add guidelines, grids, etc.)
- Easy undo/redo (manipulate layer history)
- Professional architecture for complex tools
- Each layer can have visibility toggle

**Cons:**
- More complex code structure
- Multiple canvas elements (more memory)
- Overkill for current feature set

---

## Recommendation: Option 1

**Rationale:**
- Achieves the goal with minimal complexity
- Maintains clean separation (drawing vs display)
- Efficient (only updates on mousemove)
- Easy to understand and maintain
- Fits current codebase architecture

**Implementation Checklist:**

- [ ] Create `compositeCanvas` in `tile-scribbler.js`
- [ ] Implement `updateComposite()` function
- [ ] Implement `drawCursorIndicator()` helper
- [ ] Add mousemove handler to update composite (when not drawing)
- [ ] Add mouseleave handler to clear cursor from composite
- [ ] Modify `createDrawingHandlers` to return `compositeCanvas`
- [ ] Update `main.js` to pass `compositeCanvas` to model viewer
- [ ] Test cursor appears at all brick-wrapped positions
- [ ] Test cursor disappears during drawing
- [ ] Test cursor clears on mouseleave

## Visual Design Considerations

**Cursor Indicator Style:**
- Small circle (5-10px radius)
- Stroke matches current drawing color
- Semi-transparent? (optional: `globalAlpha = 0.7`)
- Possibly add crosshair inside circle for precision

**Alternative Styles:**
- Brush preview (show actual line width)
- Crosshair only (minimal)
- Glow effect (outer shadow)

## Future Enhancements

- Cursor size matches line width setting
- Different cursor styles for different brush types
- Cursor preview shows color + opacity
- Performance optimization: only update visible brick offsets based on camera view
- Touch support: show cursor at last touch position briefly after release

## Technical Notes

- Composite canvas is hidden (not in DOM or styled as `display: none`)
- All drawing happens on visible `tile-canvas` (user sees their strokes immediately)
- Composite is only for model viewer consumption
- Performance: 60fps mousemove events × composite operation ≈ negligible on modern hardware
- Memory: One extra canvas (~4MB for 1024×1024 RGBA) is acceptable

