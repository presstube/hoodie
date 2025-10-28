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
const createDrawingHandlers = (canvas, ctx, onDrawComplete) => {
  let isDrawing = false;
  let lastX = 0;
  let lastY = 0;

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
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    // Calculate coordinates (may be outside bounds)
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    
    // Normalize to wrap around canvas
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

  const startDrawing = (e) => {
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastX = coords.x;
    lastY = coords.y;
    
    // Add document listeners for global mouse tracking
    document.addEventListener('mousemove', draw);
    document.addEventListener('mouseup', stopDrawing);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const coords = getCanvasCoords(e);
    
    // Check if coordinates wrapped - if so, just update position without drawing
    if (hasWrapped(lastX, lastY, coords.x, coords.y, canvas.width, canvas.height)) {
      lastX = coords.x;
      lastY = coords.y;
      return;
    }
    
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
    
    // Call update callback for real-time updates
    onDrawComplete();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      isDrawing = false;
      // Remove document listeners
      document.removeEventListener('mousemove', draw);
      document.removeEventListener('mouseup', stopDrawing);
    }
  };

  canvas.addEventListener('mousedown', startDrawing);
  canvas.style.cursor = 'crosshair';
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
  
  return {
    canvas,
    setupDrawing: (onDrawComplete) => {
      createDrawingHandlers(canvas, ctx, onDrawComplete);
    },
  };
};

export { init };

