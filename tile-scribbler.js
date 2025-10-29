// Tile Scribbler Module
// Handles drawing on the tile texture

import * as BrickPattern from './brick-pattern.js';
import * as CanvasFileIO from './canvas-file-io.js';
import * as CursorManager from './cursor-manager.js';
import * as CompositeCanvas from './composite-canvas.js';

// Create drawing handlers
const createDrawingHandlers = (canvas, ctx, onDrawComplete, composite, updateTextureCallback) => {
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let currentColor = '#ffffff'; // Default to white
  
  // Create custom cursor
  const cursorManager = CursorManager.init(canvas, { size: 5, color: currentColor });

  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    
    // Get client coordinates
    const clientX = e.touches?.[0]?.clientX ?? e.changedTouches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.changedTouches?.[0]?.clientY ?? e.clientY;
    
    // Convert display position to canvas coordinates
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    
    // Normalize with brick pattern wrapping
    return BrickPattern.normalizeCoords(x, y, canvas.width, canvas.height);
  };

  // Update composite canvas with drawing + cursor indicator
  const updateComposite = (mouseX, mouseY) => {
    composite.updateWithCursor(mouseX, mouseY, currentColor, updateTextureCallback);
  };

  // Clear cursor from composite (just copy drawing layer)
  const clearCursorFromComposite = () => {
    composite.clear(updateTextureCallback);
  };

  const startDrawing = (e) => {
    e.preventDefault(); // Prevent scrolling on touch
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastX = coords.x;
    lastY = coords.y;
    
    // Hide custom cursor while drawing
    cursorManager.hide();
    
    // Add document listeners for global tracking (mouse and touch)
    document.addEventListener('mousemove', draw);
    document.addEventListener('mouseup', stopDrawing);
    document.addEventListener('touchmove', draw);
    document.addEventListener('touchend', stopDrawing);
    document.addEventListener('touchcancel', stopDrawing);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault(); // Prevent scrolling while drawing
    
    const coords = getCanvasCoords(e);
    
    // Check if coordinates wrapped - if so, just update position without drawing
    if (BrickPattern.hasWrapped(lastX, lastY, coords.x, coords.y, canvas.width, canvas.height)) {
      lastX = coords.x;
      lastY = coords.y;
      return;
    }
    
    const offsets = BrickPattern.getWrappedOffsets(canvas.width, canvas.height);
    
    ctx.strokeStyle = currentColor; // Use current color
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
      if (BrickPattern.isOnCanvas(startX, startY, canvas.width, canvas.height) ||
          BrickPattern.isOnCanvas(endX, endY, canvas.width, canvas.height)) {
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }
    });
    
    lastX = coords.x;
    lastY = coords.y;
    
    // Update composite (copy drawing to composite, no cursor during drawing)
    composite.clear();
    
    // Call update callback for real-time updates
    onDrawComplete();
  };

  const stopDrawing = (e) => {
    if (isDrawing) {
      isDrawing = false;
      // Remove document listeners (both mouse and touch)
      document.removeEventListener('mousemove', draw);
      document.removeEventListener('mouseup', stopDrawing);
      document.removeEventListener('touchmove', draw);
      document.removeEventListener('touchend', stopDrawing);
      document.removeEventListener('touchcancel', stopDrawing);
      
      // Show custom cursor again if mouse is over canvas
      if (e && e.type.startsWith('mouse')) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
          cursorManager.show(e);
        }
      }
    }
  };

  // Add both mouse and touch listeners to canvas
  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('touchstart', startDrawing);
  canvas.style.cursor = 'crosshair';
  canvas.style.touchAction = 'none'; // Prevent default touch behaviors
  
  // Add mousemove handler to update composite with cursor indicator (when not drawing)
  canvas.addEventListener('mousemove', (e) => {
    if (!isDrawing) {
      const coords = getCanvasCoords(e);
      updateComposite(coords.x, coords.y);
    }
  });
  
  // Add mouseleave handler to clear cursor from composite
  canvas.addEventListener('mouseleave', () => {
    clearCursorFromComposite();
  });
  
  return {
    setColor: (color) => {
      currentColor = color;
      // Update cursor color
      cursorManager.setColor(color);
    },
  };
};

// Initialize tile scribbler
const init = async (config) => {
  const { canvasId, imagePath } = config;
  const canvas = document.getElementById(canvasId);
  
  if (!canvas) {
    console.error(`Canvas ${canvasId} not found`);
    return null;
  }

  const ctx = await CanvasFileIO.loadImageToCanvas(canvas, imagePath);
  
  // Create composite canvas (hidden, for model texture)
  const composite = CompositeCanvas.init({
    sourceCanvas: canvas,
    width: canvas.width,
    height: canvas.height
  });
  
  let drawingHandlers = null;
  let updateTextureCallback = null;
  
  return {
    canvas,
    compositeCanvas: composite.canvas,
    setupDrawing: (onDrawComplete) => {
      updateTextureCallback = onDrawComplete;
      drawingHandlers = createDrawingHandlers(canvas, ctx, onDrawComplete, composite, updateTextureCallback);
    },
    setColor: (color) => {
      if (drawingHandlers) {
        drawingHandlers.setColor(color);
      }
    },
    clear: (onClearComplete) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Update composite
      composite.clear();
      if (onClearComplete) onClearComplete();
    },
    save: () => {
      // Convert canvas to blob and download
      CanvasFileIO.saveCanvasAsPNG(canvas, `hoodie-texture-${Date.now()}.png`);
    },
    load: () => {
      // Create hidden file input
      CanvasFileIO.loadImageFile(canvas, () => {
        // Update composite
        composite.clear();
        
        // Trigger texture update
        if (updateTextureCallback) {
          updateTextureCallback();
        }
      });
    },
  };
};

export { init };

