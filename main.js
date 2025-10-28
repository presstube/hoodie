import * as TileScribbler from './tile-scribbler.js';
import * as ModelViewer from './model-viewer.js';

// Configuration
const CONFIG = {
  tileScribbler: {
    containerId: 'left-panel',
    imagePath: './tile-2-dark.png',
  },
  modelViewer: {
    canvasId: 'canvas',
    modelPath: './hoodie.glb',
    texturePath: './tile-2-dark.png',
    backgroundColor: 0x222222,
    cameraDistance: 5,
    screenWidthPercent: 0.8,
    dragSensitivity: 0.005,
    autoRotationSpeed: 0.001,
  },
};

// Initialize application
const init = () => {
  TileScribbler.init(CONFIG.tileScribbler);
  ModelViewer.init(CONFIG.modelViewer);
};

init();


