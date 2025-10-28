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

  const getCanvasCoords = (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e) => {
    isDrawing = true;
    const coords = getCanvasCoords(e);
    lastX = coords.x;
    lastY = coords.y;
  };

  const draw = (e) => {
    if (!isDrawing) return;
    
    const coords = getCanvasCoords(e);
    
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    
    lastX = coords.x;
    lastY = coords.y;
    
    // Call update callback for real-time updates
    onDrawComplete();
  };

  const stopDrawing = () => {
    if (isDrawing) {
      isDrawing = false;
    }
  };

  canvas.addEventListener('mousedown', startDrawing);
  canvas.addEventListener('mousemove', draw);
  canvas.addEventListener('mouseup', stopDrawing);
  canvas.addEventListener('mouseleave', stopDrawing);
  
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

