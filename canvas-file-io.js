// Canvas File I/O
// Utilities for saving and loading canvas as image files

// Save canvas as PNG download
const saveCanvasAsPNG = (canvas, filename) => {
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `canvas-${Date.now()}.png`;
    a.click();
    URL.revokeObjectURL(url);
  }, 'image/png');
};

// Load image from URL into canvas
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

// Load image file from user file picker
const loadImageFile = (canvas, onComplete) => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/png,image/jpeg,image/jpg';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      if (onComplete) onComplete();
    };
    img.src = URL.createObjectURL(file);
  };
  input.click();
};

export { saveCanvasAsPNG, loadImageToCanvas, loadImageFile };

