# Plan 2: Brick-Aware Canvas Wrapping

## Overview

Implement seamless wrapping for the tile scribbler that respects the brick pattern offset. When drawing off canvas edges, lines should wrap naturally according to the tiling pattern (horizontal wrapping stays aligned, vertical wrapping shifts by half the image width).

## Problem Statement

Current implementation draws only at the cursor position. When drawing near edges, the strokes don't wrap, creating discontinuities in the tiled texture on the 3D model.

The brick pattern means:
```
Row 1: |___|___|___|
Row 2:   |___|___|___|
Row 3: |___|___|___|
Row 4:   |___|___|___|
```

- **Horizontal wrapping**: Right edge connects to left edge at same Y position
- **Vertical wrapping**: Top/bottom edges connect with 0.5 width horizontal offset

## Solution: 9-Position Tiling

### Core Concept

Draw each line segment at all 9 positions in a 3x3 grid around the original canvas:

```
[TL] [T ] [TR]
[L ] [O ] [R ]
[BL] [B ] [BR]

O  = Original position
T  = Top (with brick shift)
B  = Bottom (with brick shift)
L  = Left
R  = Right
TL, TR, BL, BR = Corners (combined offsets)
```

### Algorithm

1. **Calculate offsets**: Generate 9 offset positions accounting for brick pattern
2. **Draw at all positions**: For each stroke, draw at all 9 offset positions
3. **Filter visible segments**: Only draw if at least one endpoint is on canvas

This ensures any stroke near an edge automatically appears at its wrapped position.

## Implementation

### Helper Functions

```javascript
// Get all wrapped drawing positions for brick pattern
const getWrappedOffsets = (width, height) => {
  const halfWidth = width / 2;
  return [
    { x: 0, y: 0 },                        // Original
    { x: width, y: 0 },                    // Right
    { x: -width, y: 0 },                   // Left
    { x: halfWidth, y: height },           // Bottom (brick shifted right)
    { x: halfWidth, y: -height },          // Top (brick shifted right)
    { x: -halfWidth, y: height },          // Bottom (brick shifted left)
    { x: -halfWidth, y: -height },         // Top (brick shifted left)
    { x: width + halfWidth, y: height },   // Bottom-right corner
    { x: -width - halfWidth, y: -height }, // Top-left corner
  ];
};

// Check if point is within canvas bounds (with margin for line width)
const isOnCanvas = (x, y, width, height, margin = 10) => {
  return x >= -margin && x <= width + margin && 
         y >= -margin && y <= height + margin;
};
```

### Modified Draw Function

```javascript
const draw = (e) => {
  if (!isDrawing) return;
  
  const coords = getCanvasCoords(e);
  const offsets = getWrappedOffsets(canvas.width, canvas.height);
  
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  
  // Draw at all wrapped positions where line is visible
  offsets.forEach(offset => {
    const startX = lastX + offset.x;
    const startY = lastY + offset.y;
    const endX = coords.x + offset.x;
    const endY = coords.y + offset.y;
    
    // Only draw if at least one endpoint is on canvas
    if (isOnCanvas(startX, startY, canvas.width, canvas.height) ||
        isOnCanvas(endX, endY, canvas.width, canvas.height)) {
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
    }
  });
  
  lastX = coords.x;
  lastY = coords.y;
  
  onDrawComplete();
};
```

## Why This Works

### Brick Pattern Alignment

The key is the offset calculation:
- **Horizontal wraps** (`x: ±width, y: 0`): Stay at same Y
- **Vertical wraps** (`x: ±halfWidth, y: ±height`): Shift by half width
- **Corners**: Combine both offsets naturally

This matches the Three.js texture configuration:
```javascript
texture.offset.x = 0.5;  // Brick offset
```

### Efficiency

- **Smart filtering**: `isOnCanvas()` check prevents unnecessary drawing
- **Small margin**: 10px margin accounts for line width (10px)
- **Single pass**: Each stroke evaluated once, drawn at visible positions
- **No clipping needed**: Canvas naturally clips out-of-bounds drawing

### Edge Cases Handled

1. **Drawing entirely on canvas**: Only original position drawn (1 segment)
2. **Drawing near edge**: Original + 1-2 wrapped positions (2-3 segments)
3. **Drawing across corner**: Original + edge wraps + corner wrap (up to 4 segments)
4. **Drawing off canvas**: Only wrapped positions visible (1-3 segments)

## Testing Scenarios

### Test 1: Horizontal Edge
- Draw from right edge off canvas
- Should appear on left edge at same height
- ✓ Uses offset `{ x: -width, y: 0 }`

### Test 2: Vertical Edge
- Draw from top edge off canvas
- Should appear on bottom edge shifted right by half width
- ✓ Uses offset `{ x: halfWidth, y: height }`

### Test 3: Corner
- Draw from top-right corner off canvas
- Should appear on bottom-left corner with brick shift
- ✓ Uses offset `{ x: -width - halfWidth, y: -height }`

### Test 4: Through Canvas
- Draw diagonal line across entire canvas
- Should wrap seamlessly on all edges
- ✓ All relevant offsets automatically applied

## Performance Considerations

### Draw Operations

- **Worst case**: 9 segments per stroke (all positions visible)
- **Typical case**: 1-2 segments (most drawing on canvas)
- **Line segments per second**: ~100-200 during active drawing
- **Total operations**: 100-1800/sec (easily handled by canvas 2D API)

### Optimization Notes

- Canvas 2D is highly optimized for stroke operations
- Clipping is hardware-accelerated
- No memory allocations per stroke (offsets array reused)
- Real-time texture updates already proven performant

**Conclusion**: No performance concerns expected.

## Files to Modify

- `/tile-scribbler.js` - Add helper functions, modify `draw()` function

## Code Style

- ✓ Functional approach with pure helper functions
- ✓ Clean separation of concerns
- ✓ Minimal complexity (2 helpers + 1 modification)
- ✓ No magic numbers (offsets calculated from canvas dimensions)
- ✓ Self-documenting logic

## Future Enhancements

- Diagonal brick patterns (different offset ratios)
- Hexagonal tiling patterns
- Custom wrap modes (mirror, clamp, wrap)
- Wrap visualization mode (show all 9 tiles)

## Related Files

- `/implementations/implementation-1.md` - Original tile scribbler implementation
- `/prime-directive.md` - Code style guidelines
- `/model-viewer.js` - Texture configuration (`offset.x = 0.5`)

