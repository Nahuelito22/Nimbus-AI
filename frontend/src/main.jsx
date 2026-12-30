import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext'; // La extensión .jsx se resuelve automáticamente
import { ThemeProvider } from './context/ThemeContext';
import './index.css';
import App from './App.jsx';
import { setUpInstall } from './utils/install';

setUpInstall();

// Si se publicó una versión nueva, los archivos de la anterior ya no existen: se recarga una vez para tomarla
window.addEventListener('vite:preloadError', (event) => {
  const last = Number(sessionStorage.getItem('nimbusReload') || 0);
  if (Date.now() - last > 60000) {
    event.preventDefault();
    sessionStorage.setItem('nimbusReload', String(Date.now()));
    window.location.reload();
  }
});

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);