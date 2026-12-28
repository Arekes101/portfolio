import '@fontsource/notable/latin.css';
import '@fontsource-variable/bodoni-moda/opsz.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

// The dot lands on the letters, so their real shapes must be known before the first frame.
const fonts = Promise.all([document.fonts.load('1em Notable'), document.fonts.load('1em "Bodoni Moda Variable"')]);
const patience = new Promise((resolve) => setTimeout(resolve, 1500));
await Promise.race([fonts.catch(() => {}), patience]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
