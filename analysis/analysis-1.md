# Code Review: Analysis 1

## Executive Summary

The codebase demonstrates solid adherence to functional programming principles and clean separation of concerns. However, several modules have grown beyond the 80-line target, and there are opportunities to extract pure functions, reduce parameter coupling, and improve modularity.

**Overall Assessment:** 7/10
- Strong: Module boundaries, pure functions, unidirectional data flow
- Needs Work: File size, function complexity, parameter passing patterns

---

## Module-by-Module Analysis

### `tile-scribbler.js` (377 lines)

**Violations:**
1. ❌ **File Size:** 377 lines vs. 80-line target (4.7x over)
2. ❌ **Function Complexity:** `createDrawingHandlers` is 264 lines
3. ❌ **Parameter Coupling:** 6-parameter function signature
4. ❌ **Side Effects:** Direct DOM manipulation (cursor element, event listeners)
5. ⚠️ **Mixed Concerns:** Combines canvas drawing, DOM cursor, composite management, file I/O

**Strengths:**
- ✅ Pure helper functions (`normalizeCoords`, `getWrappedOffsets`, `isOnCanvas`)
- ✅ Functional composition pattern
- ✅ Clear separation of drawing vs. display logic
- ✅ Good use of closures for state management

**Refactoring Opportunities:**

1. **Extract Cursor Management Module** (60 lines)
   ```
   cursor-manager.js
   - createCustomCursor()
   - updateCursor()
   - hideCursor()
   - setCursorColor()
   ```

2. **Extract Brick Pattern Utilities** (50 lines)
   ```
   brick-pattern.js
   - normalizeCoords()
   - getWrappedOffsets()
   - hasWrapped()
   - isOnCanvas()
   ```

3. **Extract Composite Manager** (40 lines)
   ```
   composite-canvas.js
   - createCompositeCanvas()
   - updateComposite()
   - clearComposite()
   - drawCursorIndicator()
   ```

4. **Extract File I/O** (40 lines)
   ```
   canvas-file-io.js
   - saveCanvasAsPNG()
   - loadImageToCanvas()
   ```

5. **Reduce `createDrawingHandlers` to core drawing logic** (~100 lines)

**Result:** 5 focused files under 80 lines each instead of 1 monolithic file.

---

### `model-viewer.js` (297 lines)

**Violations:**
1. ❌ **File Size:** 297 lines vs. 80-line target (3.7x over)
2. ⚠️ **Shader Inlining:** 40-line shader embedded as string
3. ⚠️ **Mixed Concerns:** Scene setup, model loading, interaction, animation

**Strengths:**
- ✅ Excellent pure function decomposition
- ✅ Clear naming and single responsibility per function
- ✅ Good separation of Three.js concerns
- ✅ Minimal state management

**Refactoring Opportunities:**

1. **Extract Shader Module** (50 lines)
   ```
   brick-shader.js
   - VERTEX_SHADER (const)
   - FRAGMENT_SHADER (const)
   - createBrickShaderMaterial()
   ```

2. **Extract Scene Setup** (60 lines)
   ```
   scene-setup.js
   - createScene()
   - createCamera()
   - createRenderer()
   - createLights()
   - handleResize()
   ```

3. **Extract Model Utilities** (60 lines)
   ```
   model-utils.js
   - centerModel()
   - loadModel()
   - applyTexture()
   ```

4. **Extract Interaction Controls** (70 lines)
   ```
   drag-controls.js
   - createDragControls()
   - recenterModel()
   ```

5. **Keep core orchestration** (~50 lines)
   ```
   model-viewer.js
   - init()
   - animate()
   ```

**Result:** 5 focused files under 80 lines each.

---

### `main.js` (88 lines)

**Violations:**
1. ⚠️ **Slightly Over:** 88 lines vs. 80-line target (minor)
2. ⚠️ **Imperative Button Wiring:** Repetitive DOM manipulation pattern

**Strengths:**
- ✅ Clean composition layer
- ✅ Centralized configuration
- ✅ Good use of async/await
- ✅ Clear module orchestration

**Refactoring Opportunities:**

1. **Extract UI Controller** (40 lines)
   ```
   ui-controller.js
   - setupButtons(buttons, handlers)
   - setupColorSwatches(swatches, onColorChange)
   ```

**Result:** 2 files under 50 lines each.

---

### `index.html` (160 lines)

**Assessment:**
- ✅ Reasonable size for HTML+CSS
- ✅ Good responsive design
- ⚠️ Inline styles could be extracted

**Refactoring Opportunities:**
1. Extract CSS to `styles.css` (optional, not critical)

---

## Cross-Cutting Concerns

### 1. Parameter Coupling

**Issue:** Functions like `createDrawingHandlers` take 6 parameters:
```javascript
createDrawingHandlers(canvas, ctx, onDrawComplete, compositeCanvas, compositeCtx, updateTextureCallback)
```

**Solution:** Use configuration objects:
```javascript
createDrawingHandlers({
  canvas,
  ctx,
  compositeCanvas,
  compositeCtx,
  onUpdate: updateTextureCallback
})
```

### 2. State Management

**Current:** State scattered across closures
**Better:** Explicit state objects passed to pure functions

```javascript
// Current
let isDrawing = false;
let lastX = 0;
let lastY = 0;

// Better
const initialState = {
  isDrawing: false,
  lastX: 0,
  lastY: 0,
  currentColor: '#ffffff'
};

const draw = (state, event) => {
  if (!state.isDrawing) return state;
  // return new state
};
```

### 3. Side Effects

**Issue:** Side effects buried in closures make testing difficult

**Current:**
```javascript
const createDrawingHandlers = (...) => {
  document.body.appendChild(cursor); // Side effect
  canvas.addEventListener(...);      // Side effect
};
```

**Better:**
```javascript
const createCursor = () => {
  // Pure: just return DOM element
  const cursor = document.createElement('div');
  cursor.style.cssText = `...`;
  return cursor;
};

const init = () => {
  const cursor = createCursor();
  document.body.appendChild(cursor); // Side effect at boundary
};
```

### 4. Callback Chains

**Issue:** Multiple callbacks passed through multiple layers
```
main.js → tileScribbler.setupDrawing(callback) → createDrawingHandlers(callback)
```

**Better:** Event emitter pattern or simple pub/sub

```javascript
const events = {
  listeners: {},
  on: (event, handler) => { /* ... */ },
  emit: (event, data) => { /* ... */ }
};

// In tile-scribbler
events.emit('texture-updated');

// In main
events.on('texture-updated', () => modelViewer.updateTexture());
```

---

## Recommendations by Priority

### High Priority (Immediate)

1. **Split `tile-scribbler.js`** into 5 focused modules
   - Impact: Major complexity reduction
   - Effort: 2-3 hours
   
2. **Split `model-viewer.js`** into 5 focused modules
   - Impact: Better testability and reusability
   - Effort: 2-3 hours

3. **Reduce parameter coupling** with config objects
   - Impact: Easier to extend and modify
   - Effort: 1 hour

### Medium Priority (Next)

4. **Extract UI controller** from `main.js`
   - Impact: Cleaner composition layer
   - Effort: 30 minutes

5. **Isolate side effects** to module boundaries
   - Impact: Better testability
   - Effort: 1-2 hours

6. **Add explicit state objects** instead of closure variables
   - Impact: Easier to debug and reason about
   - Effort: 2-3 hours

### Low Priority (Optional)

7. **Extract CSS** to separate file
   - Impact: Organizational
   - Effort: 15 minutes

8. **Add JSDoc comments** to public APIs
   - Impact: Better documentation
   - Effort: 1 hour

9. **Consider pub/sub** for cross-module communication
   - Impact: Loose coupling
   - Effort: 2-3 hours

---

## Code Quality Metrics

### Current State

| Metric | Target | Actual | Status |
|--------|--------|--------|--------|
| Avg file size | <80 LOC | ~190 LOC | ❌ |
| Max function size | ~30 LOC | 264 LOC | ❌ |
| Pure functions | High | 60% | ⚠️ |
| Parameter count | <4 | 6 | ❌ |
| Side effects isolation | Boundary | Mixed | ⚠️ |
| Module cohesion | High | Good | ✅ |
| Code duplication | Low | Minimal | ✅ |

### After Refactoring (Projected)

| Metric | Target | Projected | Status |
|--------|--------|-----------|--------|
| Avg file size | <80 LOC | ~60 LOC | ✅ |
| Max function size | ~30 LOC | ~40 LOC | ⚠️ |
| Pure functions | High | 80% | ✅ |
| Parameter count | <4 | 1-2 | ✅ |
| Side effects isolation | Boundary | Boundary | ✅ |
| Module cohesion | High | High | ✅ |
| Code duplication | Low | Minimal | ✅ |

---

## Architectural Wins

1. **Clean Module Boundaries**
   - tile-scribbler and model-viewer are truly independent
   - Can be reused in other projects

2. **Unidirectional Data Flow**
   - Canvas → Composite → Texture → Model
   - No circular dependencies

3. **Configuration-Driven**
   - Easy to adjust behavior without code changes

4. **Functional Core**
   - Most coordinate/math functions are pure
   - Easy to test and reason about

---

## Conclusion

The codebase is **well-structured** but has **grown beyond initial guidelines**. The core architecture is sound, but individual modules need decomposition.

**Key Insight:** The project evolved organically as features were added (cursor indicator, save/load, brick patterns). Each feature was added *within* existing modules rather than creating new modules.

**Recommendation:** Pause feature development and invest ~6-8 hours in refactoring to:
1. Split large modules into focused files
2. Extract utilities and shared concerns
3. Reduce coupling through configuration objects
4. Isolate side effects to module boundaries

This will create a **sustainable foundation** for future features without accumulating technical debt.

**Next Steps:**
1. Review this analysis
2. Create refactoring plan
3. Implement high-priority changes
4. Update architecture documentation

