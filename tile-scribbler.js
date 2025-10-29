// Tile Scribbler Module
// Handles drawing on the tile texture

// Load image into canvas
const loadImageToCanvas = (canvas, imagePath) => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      resolve(ctx);
    };
    img.onerror = reject;
    img.src = imagePath;
  });
};

// Create drawing handlers
const createDrawingHandlers = (canvas, ctx, onDrawComplete, compositeCanvas, compositeCtx, updateTextureCallback) => {
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;
  let currentColor = '#ffffff'; // Default to white
  
  // Create custom cursor element
  const cursor = document.createElement('div');
  cursor.id = 'custom-cursor';
  cursor.style.cssText = `
    position: fixed;
    width: 5px;
    height: 5px;
    background: #fff;
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    display: none;
    transform: translate(-50%, -50%);
  `;
  document.body.appendChild(cursor);
  
  // Show/hide and position cursor
  const updateCursor = (e) => {
    cursor.style.display = 'block';
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
  };
  
  const hideCursor = () => {
    cursor.style.display = 'none';
  };
  
  canvas.addEventListener('mouseenter', updateCursor);
  canvas.addEventListener('mousemove', updateCursor);
  canvas.addEventListener('mouseleave', hideCursor);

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

  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    
    // Get client coordinates
    const clientX = e.touches?.[0]?.clientX ?? e.changedTouches?.[0]?.clientX ?? e.clientX;
    const clientY = e.touches?.[0]?.clientY ?? e.changedTouches?.[0]?.clientY ?? e.clientY;
    
    // Convert display position to canvas coordinates
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    
    // Normalize with brick pattern wrapping
    return normalizeCoords(x, y, canvas.width, canvas.height);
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

  // Draw cursor indicator on composite canvas
  const drawCursorIndicator = (ctx, x, y, color) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, Math.PI * 2);  // 2x bigger (was 5)
    ctx.fillStyle = color;
    ctx.fill();  // Filled instead of stroked
    ctx.restore();
  };

  // Update composite canvas with drawing + cursor indicator
  const updateComposite = (mouseX, mouseY) => {
    // Copy permanent drawing layer to composite
    compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
    compositeCtx.drawImage(canvas, 0, 0);
    
    // Draw cursor indicators at all brick-wrapped positions
    const offsets = getWrappedOffsets(canvas.width, canvas.height);
    offsets.forEach(offset => {
      const x = mouseX + offset.x;
      const y = mouseY + offset.y;
      if (isOnCanvas(x, y, canvas.width, canvas.height, 20)) {
        drawCursorIndicator(compositeCtx, x, y, currentColor);
      }
    });
    
    // Signal model to update texture
    if (updateTextureCallback) {
      updateTextureCallback();
    }
  };

  // Clear cursor from composite (just copy drawing layer)
  const clearCursorFromComposite = () => {
    compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
    compositeCtx.drawImage(canvas, 0, 0);
    if (updateTextureCallback) {
      updateTextureCallback();
    }
  };

  const startDrawing = (e) => {
    e.preventDefault(); // Prevent scrolling on touch
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastX = coords.x;
    lastY = coords.y;
    
    // Hide custom cursor while drawing
    hideCursor();
    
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
    if (hasWrapped(lastX, lastY, coords.x, coords.y, canvas.width, canvas.height)) {
      lastX = coords.x;
      lastY = coords.y;
      return;
    }
    
    const offsets = getWrappedOffsets(canvas.width, canvas.height);
    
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
    
    // Update composite (copy drawing to composite, no cursor during drawing)
    compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
    compositeCtx.drawImage(canvas, 0, 0);
    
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
          updateCursor(e);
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
      // Update cursor color background in DOM
      cursor.style.background = color;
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

  const ctx = await loadImageToCanvas(canvas, imagePath);
  
  // Create composite canvas (hidden, for model texture)
  const compositeCanvas = document.createElement('canvas');
  compositeCanvas.width = canvas.width;
  compositeCanvas.height = canvas.height;
  const compositeCtx = compositeCanvas.getContext('2d');
  
  // Initialize composite with drawing canvas
  compositeCtx.drawImage(canvas, 0, 0);
  
  let drawingHandlers = null;
  let updateTextureCallback = null;
  
  return {
    canvas,
    compositeCanvas,
    setupDrawing: (onDrawComplete) => {
      updateTextureCallback = onDrawComplete;
      drawingHandlers = createDrawingHandlers(canvas, ctx, onDrawComplete, compositeCanvas, compositeCtx, updateTextureCallback);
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
      compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
      compositeCtx.drawImage(canvas, 0, 0);
      if (onClearComplete) onClearComplete();
    },
    save: () => {
      // Convert canvas to blob and download
      canvas.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `hoodie-texture-${Date.now()}.png`;
        a.click();
        URL.revokeObjectURL(url);
      }, 'image/png');
    },
    load: () => {
      // Create hidden file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/png,image/jpeg,image/jpg';
      input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const img = new Image();
        img.onload = () => {
          // Clear canvas and draw loaded image
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          
          // Draw scaled to fit canvas dimensions
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          
          // Update composite
          compositeCtx.clearRect(0, 0, compositeCanvas.width, compositeCanvas.height);
          compositeCtx.drawImage(canvas, 0, 0);
          
          // Trigger texture update
          if (updateTextureCallback) {
            updateTextureCallback();
          }
        };
        img.src = URL.createObjectURL(file);
      };
      input.click();
    },
  };
};

export { init };

