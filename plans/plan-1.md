# Plan 1: Interactive Tile Scribbler

## Overview
Transform `tile-scribbler.js` into a real-time drawing tool that allows users to draw directly on the tile texture, with changes immediately reflected on the 3D hoodie model.

## Architecture

### Data Flow
```
User draws on canvas → Canvas updates → Three.js CanvasTexture syncs → Model shows changes
```

### Module Communication
```
tile-scribbler.js returns { canvas, onUpdate callback }
                        ↓
main.js passes canvas to model-viewer.js
                        ↓
model-viewer.js creates CanvasTexture from canvas
```

## Implementation Steps

### 1. Update HTML

Replace `<img>` with `<canvas>`:

```html
<div id="left-panel">
  <canvas id="tile-canvas"></canvas>
</div>
```

Update CSS:
```css
#left-panel canvas {
  width: 80%;
  height: auto;
  display: block;
}
```

### 2. Refactor `tile-scribbler.js`

**Core Functions:**

- `loadImageToCanvas(canvas, imagePath)` - Load base texture into canvas
- `createDrawingHandlers(canvas, ctx, onDrawComplete)` - Handle mouse events
- `getCanvasCoords(e)` - Map display coordinates to canvas coordinates
- `init(config)` - Initialize and return canvas + setup function

**Drawing Specs:**
- White color (#ffffff)
- Single pixel width
- Round line caps/joins
- Crosshair cursor

**Event Handling:**
- `mousedown` - Start drawing
- `mousemove` - Draw line segments (real-time)
- `mouseup` - Stop drawing, trigger update
- `mouseleave` - Stop drawing if mouse leaves canvas

**Return Value:**
```javascript
{
  canvas: HTMLCanvasElement,
  setupDrawing: (onDrawComplete) => void
}
```

### 3. Update `model-viewer.js`

**Changes:**

Replace `loadTexture()` with:
```javascript
createCanvasTexture(canvas) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.offset.x = 0.5;
  return texture;
}
```

Update `init()`:
- Replace `texturePath` param with `sourceCanvas`
- Use `createCanvasTexture(sourceCanvas)` instead of loading from file
- Return `{ updateTexture: () => void }` function

Update function:
```javascript
updateTexture: () => {
  if (texture) {
    texture.needsUpdate = true;
  }
}
```

### 4. Update `main.js`

**Changes:**

1. Make `init()` async
2. Initialize `tileScribbler` first, await result
3. Pass `tileScribbler.canvas` to `modelViewer.init()`
4. Wire up drawing callback to texture update

```javascript
const init = async () => {
  const tileScribbler = await TileScribbler.init(CONFIG.tileScribbler);
  const modelViewer = await ModelViewer.init({
    ...CONFIG.modelViewer,
    sourceCanvas: tileScribbler.canvas,
  });
  tileScribbler.setupDrawing(modelViewer.updateTexture);
};
```

## Key Design Decisions

1. **Canvas as texture source** - Three.js `CanvasTexture` reads directly from canvas element
2. **Coordinate mapping** - Handle scaling between display size (80%) and actual canvas resolution
3. **Real-time updates** - Call `onDrawComplete()` in `mousemove` for immediate feedback
4. **Functional composition** - Each module returns what the next needs, main.js orchestrates
5. **Single pixel precision** - Canvas `lineWidth: 1` at native resolution

## Performance Considerations

- **Real-time updates**: Updates on every `mousemove` - responsive, minimal impact
- **Throttling**: Can add `requestAnimationFrame` throttling if needed
- **Memory**: Canvas texture updates in-place, no new allocations
- **Canvas size**: Use original image dimensions for best quality

## Future Enhancements

- Color picker for line color
- Variable line width
- Undo/redo functionality
- Clear/reset canvas
- Save/export modified texture
- Brush styles (pencil, marker, airbrush)
- Touch device support

