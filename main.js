import * as TileScribbler from './tile-scribbler.js';
import * as ModelViewer from './model-viewer.js';

// Configuration
const CONFIG = {
  tileScribbler: {
    canvasId: 'tile-canvas',
    imagePath: './tile-2-dark.png',
  },
  modelViewer: {
    canvasId: 'canvas',
    modelPath: './hoodie.glb',
    backgroundColor: 0x222222,
    cameraDistance: 5,
    screenWidthPercent: 0.8,
    dragSensitivity: 0.005,
    autoRotationSpeed: 0.001,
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
    sourceCanvas: tileScribbler.canvas,
  });

  if (modelViewer) {
    tileScribbler.setupDrawing(modelViewer.updateTexture);
  }
};

init();



