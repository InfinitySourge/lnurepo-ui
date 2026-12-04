import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { initializeTheme } from './theme.js';
import { initializeLanguage } from './i18n/language.js';
import { startEntra } from './entra.js';

initializeTheme();
initializeLanguage();

function render() {
  createRoot(document.getElementById('root')).render(
    <BrowserRouter>
      <App />
    </BrowserRouter>,
  );
}

// Finish a returning Entra redirect before the app asks the API who the user is.
startEntra().catch(() => {}).finally(render);
