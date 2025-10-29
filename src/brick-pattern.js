// Brick Pattern Utilities
// Pure functions for brick-pattern tiling coordinate calculations

// Normalize coordinates to wrap within canvas bounds with brick pattern
const normalizeCoords = (x, y, width, height) => {
  const halfWidth = width / 2;
  
  // Wrap X coordinate
  let normalizedX = x % width;
  if (normalizedX < 0) normalizedX += width;
  
  // Wrap Y coordinate with brick offset
  let normalizedY = y;
  let shiftX = 0;
  
  while (normalizedY < 0) {
    normalizedY += height;
    shiftX -= halfWidth;
  }
  while (normalizedY > height) {
    normalizedY -= height;
    shiftX += halfWidth;
  }
  
  normalizedX = (normalizedX + shiftX) % width;
  if (normalizedX < 0) normalizedX += width;
  
  return { x: normalizedX, y: normalizedY };
};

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

// Detect if coordinates wrapped (jumped too far)
const hasWrapped = (x1, y1, x2, y2, width, height) => {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  return dx > width / 2 || dy > height / 2;
};

export { normalizeCoords, getWrappedOffsets, isOnCanvas, hasWrapped };

