// Composite Canvas
// Manages composite canvas that combines drawing layer with cursor indicator

import * as BrickPattern from './brick-pattern.js';

// Draw cursor indicator on canvas context
const drawCursorIndicator = (ctx, x, y, color, radius = 10) => {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
};

// Initialize composite canvas
const init = (config) => {
  const { sourceCanvas, width, height } = config;
  
  // Create offscreen composite canvas
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = width;
  compositeCanvas.height = height;
  const ctx = compositeCanvas.getContext('2d');
  
  // Initialize with source canvas
  ctx.drawImage(sourceCanvas, 0, 0);
  
  // Update composite with cursor indicator at all brick positions
  const updateWithCursor = (mouseX, mouseY, color, onUpdate) => {
    // Clear and copy source
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sourceCanvas, 0, 0);
    
    // Draw cursor indicators at all brick-wrapped positions
    const offsets = BrickPattern.getWrappedOffsets(width, height);
    offsets.forEach(offset => {
      const x = mouseX + offset.x;
      const y = mouseY + offset.y;
      if (BrickPattern.isOnCanvas(x, y, width, height, 20)) {
        drawCursorIndicator(ctx, x, y, color);
      }
    });
    
    // Signal update if callback provided
    if (onUpdate) onUpdate();
  };
  
  // Clear cursor from composite (copy source only)
  const clear = (onUpdate) => {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sourceCanvas, 0, 0);
    if (onUpdate) onUpdate();
  };
  
  return {
    canvas: compositeCanvas,
    ctx,
    updateWithCursor,
    clear
  };
};

export { init };

