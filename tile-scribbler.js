// Tile Scribbler Module
// Handles the left panel tile image display

const init = (config) => {
  const { containerId, imagePath } = config;
  const container = document.getElementById(containerId);
  
  if (!container) {
    console.error(`Container ${containerId} not found`);
    return;
  }

  // Image is already in HTML, could add interactivity here in future
  console.log('Tile scribbler initialized');
};

export { init };

