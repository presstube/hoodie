# Plan 3: Brick Pattern Shader Implementation

## Overview

Implement a custom GLSL shader to enable true brick-pattern tiling on the 3D hoodie model. The current `texture.offset.x = 0.5` approach shifts all tiles uniformly, failing to create alternating row offsets needed for brick pattern. A custom shader will modify UV coordinates at render time to achieve proper brick tiling.

## Problem Statement

### Current Issues

1. **Uniform offset doesn't create brick pattern**
   - `texture.offset.x = 0.5` shifts entire texture
   - All rows align identically
   - Visible seams where patterns should connect

2. **Canvas texture orientation**
   - CanvasTexture is Y-flipped by default (canvas top-left vs WebGL bottom-left)
   - Pattern appears horizontally flipped on model

3. **No per-row offset support**
   - Three.js standard materials don't support alternating row offsets
   - Need custom UV manipulation

### Visual Problem

```
Current (wrong):
|___|___|___|
|___|___|___|  ← All rows aligned
|___|___|___|

Desired (brick):
|___|___|___|
  |___|___|___| ← Odd rows offset by 50%
|___|___|___|
  |___|___|___|
```

## Solution: Custom Shader Material

### Core Concept

Intercept UV coordinates before texture sampling and modify them to create brick offset:

```
For each fragment:
1. Get UV coordinate (0-1 range)
2. Flip Y for canvas orientation
3. Multiply by repeat value (4x4 tiles)
4. Determine row: floor(uv.y)
5. If odd row → shift X by 0.5
6. Wrap coordinates using fract()
7. Sample texture at modified UV
```

## Implementation

### File: `model-viewer.js`

#### New Function: `createBrickShaderMaterial()`

```javascript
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
```

#### Modified Function: `createCanvasTexture()`

**Before:**
```javascript
const createCanvasTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.offset.x = 0.5;  // ← Doesn't work for brick
  return texture;
};
```

**After:**
```javascript
const createCanvasTexture = (canvas) => {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  // No repeat or offset - shader handles this
  return texture;
};
```

#### Modified Function: `applyTexture()`

**Before:**
```javascript
const applyTexture = (model, texture) => {
  model.traverse((child) => {
    if (child.isMesh) {
      child.material.map = texture;
      child.material.needsUpdate = true;
    }
  });
};
```

**After:**
```javascript
const applyTexture = (model, texture) => {
  const material = createBrickShaderMaterial(texture);
  
  model.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
    }
  });
};
```

## Shader Logic Breakdown

### Vertex Shader

```glsl
varying vec2 vUv;

void main() {
  vUv = uv;  // Pass UV to fragment shader
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
```

**Purpose:**
- Passes UV coordinates from vertex attributes to fragment shader
- Performs standard model-view-projection transformation
- Minimal boilerplate required by Three.js

### Fragment Shader

```glsl
uniform sampler2D map;
varying vec2 vUv;

void main() {
  // Step 1: Flip Y axis
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  
  // Step 2: Apply tiling (0-1 → 0-4)
  uv *= 4.0;
  
  // Step 3: Calculate row number
  float row = floor(uv.y);  // 0, 1, 2, 3, 4...
  
  // Step 4: Apply brick offset
  // mod(row, 2.0) = 0 for even rows, 1 for odd rows
  // Multiply by 0.5 to get offset amount
  uv.x += mod(row, 2.0) * 0.5;
  
  // Step 5: Wrap coordinates (4.7 → 0.7)
  uv = fract(uv);
  
  // Step 6: Sample texture
  gl_FragColor = texture2D(map, uv);
}
```

### Math Examples

**Even Row (row = 0):**
```
row = 0
mod(0, 2.0) = 0
offset = 0 * 0.5 = 0
uv.x unchanged
```

**Odd Row (row = 1):**
```
row = 1
mod(1, 2.0) = 1
offset = 1 * 0.5 = 0.5
uv.x += 0.5 (shifted right by half)
```

**Coordinate Wrapping:**
```
uv.x = 4.3 → fract(4.3) = 0.3
uv.x = -0.2 → fract(-0.2) = 0.8 (handled by wrapping)
```

## Benefits

### Technical Benefits

1. **Perfect brick pattern** - True alternating row offset
2. **Minimal memory** - No texture duplication, GPU does math
3. **Runtime efficient** - Fragment shader operations are fast
4. **Dynamic** - Easy to adjust repeat value or offset
5. **Preserves system** - Texture updates work unchanged

### Code Quality

1. **Self-contained** - All logic in one place
2. **~40 LOC addition** - Reasonable size increase
3. **Clear intent** - Shader code is readable
4. **No breaking changes** - Existing texture update flow preserved

### Visual Quality

1. **Seamless tiling** - Pattern connects properly across edges
2. **Correct orientation** - Y-flip fixes canvas mapping
3. **Proper brick offset** - Alternating rows as designed

## Integration Points

### Changes Required

```
model-viewer.js:
├── createBrickShaderMaterial() [NEW] ~25 LOC
├── createCanvasTexture()       [MODIFIED] simpler, remove offset
└── applyTexture()              [MODIFIED] use ShaderMaterial
```

### No Changes Needed

- `tile-scribbler.js` - Drawing logic unchanged
- `main.js` - Composition unchanged
- Texture update callback - Works as-is
- Canvas wrapping logic - Unaffected

## Testing Scenarios

### Visual Tests

1. **Brick offset verification**
   - Draw vertical line across edge
   - Should appear offset by 50% on next row
   - No alignment between alternating rows

2. **Orientation test**
   - Draw distinctive pattern (arrow, text)
   - Should appear correctly oriented on model
   - No horizontal flip

3. **Seamless wrapping**
   - Draw across all edges
   - Pattern should connect naturally
   - No visible seams or discontinuities

4. **Multiple tiles**
   - Verify 4x4 tiling works correctly
   - Each tile should show brick offset
   - Pattern should be continuous

### Functional Tests

- Texture updates still work (drawing reflects in real-time)
- Model rotation unaffected
- Performance remains smooth
- Window resize works correctly

## Performance Considerations

### GPU Operations

- **Fragment shader runs once per pixel**
- **Operations per fragment:** 
  - 2 multiplications
  - 2 additions
  - 1 floor()
  - 1 mod()
  - 1 fract()
  - 1 texture lookup
- **Total: ~7 operations** (trivial for modern GPUs)

### Memory Impact

- **Texture memory:** Same as before (no increase)
- **Shader code:** ~1KB compiled
- **Uniforms:** 1 texture sampler (pointer only)

### Performance Conclusion

Negligible impact. Fragment shader math is GPU-optimized and texture sampling dominates anyway.

## Future Enhancements

### Configurable Parameters

Could expose as uniforms:
```javascript
uniforms: {
  map: { value: texture },
  repeatValue: { value: 4.0 },    // Adjustable tiling
  brickOffset: { value: 0.5 },     // Adjustable offset amount
  flipY: { value: 1.0 }            // Toggle Y-flip
}
```

### Alternative Patterns

Same shader approach could support:
- Diagonal brick pattern (offset both X and Y)
- Hexagonal tiling (more complex UV math)
- Custom offset per N rows
- Animated offset (time-based uniform)

### Lighting Integration

If needed later, could extend shader to support:
- Basic lighting (normals, light position)
- PBR materials (roughness, metalness)
- Shadow mapping

## Code Style Alignment

### Prime Directive Compliance

✅ **Functional** - Pure shader functions, no side effects  
✅ **Minimal** - Only adds what's needed  
✅ **Clear** - Shader logic is straightforward math  
✅ **Self-documenting** - Variable names explain purpose  
⚠️ **File size** - model-viewer.js will be ~250 LOC (acceptable for 3D engine)

### Why Shader is Appropriate Here

- Problem requires low-level UV manipulation
- Alternative approaches are more complex or wasteful
- Shader is cleanest solution for this specific problem
- Still maintains overall code simplicity

## Implementation Checklist

- [ ] Add `createBrickShaderMaterial()` function
- [ ] Modify `createCanvasTexture()` (remove offset)
- [ ] Modify `applyTexture()` (use ShaderMaterial)
- [ ] Test visual brick pattern
- [ ] Test canvas orientation (no flip)
- [ ] Test texture updates still work
- [ ] Verify performance unchanged
- [ ] Update implementation-3.md documentation

## Related Files

- `/model-viewer.js` - Implementation target
- `/tile-scribbler.js` - Drawing logic (unchanged)
- `/implementations/implementation-2.md` - Previous work on wrapping
- `/prime-directive.md` - Code style guidelines

## Expected Outcome

After implementation:
- Hoodie displays proper brick-pattern tiling
- Vertical elements offset correctly between rows
- No visible seams at tile boundaries
- Canvas orientation correct (no horizontal flip)
- All existing functionality preserved

