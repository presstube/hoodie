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
- [ ] Drawing still works
- [ ] Wrapping at edges works correctly
- [ ] Brick pattern offset maintained
- [ ] Cursor indicator shows at wrapped positions
- [ ] No visual regressions

**Notes:**
Successfully extracted the first module! These are pure functions with zero dependencies, making this the easiest extraction. The brick-pattern logic is now isolated and independently testable.

**Ready for user testing** ⏸️

---


