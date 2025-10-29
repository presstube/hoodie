import * as TileScribbler from './tile-scribbler.js';
import * as ModelViewer from './model-viewer.js';

// Configuration
const CONFIG = {
  tileScribbler: {
    canvasId: 'tile-canvas',
    imagePath: './src/assets/tile-2-dark.png',
  },
  modelViewer: {
    canvasId: 'canvas',
    modelPath: './src/assets/hoodie_with_hood_up.glb',
    backgroundColor: 0x222222,
    cameraDistance: 5,
    screenWidthPercent: 0.8,
    modelScale: 0.3,
    dragSensitivity: 0.005,
    // autoRotationSpeed: 0.001,
    autoRotationSpeed: 0,
  },
};

// Initialize application
const init = async () => {
  const tileScribbler = await TileScribbler.init(CONFIG.tileScribbler);
  
  if (!tileScribbler) {
    console.error('Failed to initialize tile scribbler');
    return;
  }

  const modelViewer = await ModelViewer.init({
    ...CONFIG.modelViewer,
    sourceCanvas: tileScribbler.compositeCanvas, // Use composite canvas for texture
  });

  if (modelViewer) {
    tileScribbler.setupDrawing(modelViewer.updateTexture);
    
    // Setup clear button
    const clearBtn = document.getElementById('clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        tileScribbler.clear(modelViewer.updateTexture);
      });
    }
    
    // Setup save button
    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        tileScribbler.save();
      });
    }
    
    // Setup load button
    const loadBtn = document.getElementById('load-btn');
    if (loadBtn) {
      loadBtn.addEventListener('click', () => {
        tileScribbler.load();
      });
    }
    
    // Setup color swatches
    const swatchBtns = document.querySelectorAll('.swatch-btn');
    swatchBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        // Remove active class from all
        swatchBtns.forEach(b => b.classList.remove('active'));
        // Add active class to clicked
        btn.classList.add('active');
        // Set color
        const color = btn.dataset.color;
        tileScribbler.setColor(color);
      });
    });
    
    // Set default active (white)
    const whiteBtn = document.querySelector('.swatch-btn[data-color="#ffffff"]');
    if (whiteBtn) whiteBtn.classList.add('active');
  }
};

init();



