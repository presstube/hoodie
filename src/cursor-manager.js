// Cursor Manager
// Manages custom DOM cursor element for canvas

// Create custom cursor DOM element
const createCustomCursor = (size, color) => {
  const cursor = document.createElement('div');
  cursor.id = 'custom-cursor';
  cursor.style.cssText = `
    position: fixed;
    width: ${size}px;
    height: ${size}px;
    background: ${color};
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    display: none;
    transform: translate(-50%, -50%);
  `;
  return cursor;
};

// Initialize cursor manager
const init = (canvas, config = {}) => {
  const { size = 5, color = '#ffffff' } = config;
  
  const cursor = createCustomCursor(size, color);
  document.body.appendChild(cursor);
  
  const show = (e) => {
    cursor.style.display = 'block';
    cursor.style.left = e.clientX + 'px';
    cursor.style.top = e.clientY + 'px';
  };
  
  const hide = () => {
    cursor.style.display = 'none';
  };
  
  const setColor = (newColor) => {
    cursor.style.background = newColor;
  };
  
  // Wire to canvas events
  canvas.addEventListener('mouseenter', show);
  canvas.addEventListener('mousemove', show);
  canvas.addEventListener('mouseleave', hide);
  
  return { show, hide, setColor };
};

export { init };

