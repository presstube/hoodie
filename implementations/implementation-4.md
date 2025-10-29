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
- [ ] Model loads correctly
- [ ] Texture applies to model
- [ ] Brick pattern tiling works (4x4 with row offset)
- [ ] Drawing updates appear on model
- [ ] No visual regressions

**Notes:**
Clean extraction of shader code. The GLSL strings are now isolated in their own module, making them easier to modify and test independently. The shader material creator is the only public API.

**Ready for user testing** ⏸️

---


