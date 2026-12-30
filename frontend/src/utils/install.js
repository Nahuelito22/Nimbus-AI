import { useSyncExternalStore } from 'react';

// El navegador avisa una sola vez, a veces antes de que se dibuje la página: por eso se guarda acá.
let promptEvent = null;
const listeners = new Set();

const update = (event) => {
  promptEvent = event;
  listeners.forEach((listener) => listener());
};

export const setUpInstall = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    update(event);
  });
  window.addEventListener('appinstalled', () => update(null));
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Sin aviso de falta de conexión:', err));
  }
};

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// En iPhone y iPad no hay ventana de instalación: se agrega desde el menú Compartir
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** 'prompt' si el navegador ofrece instalar, 'ios' si hay que explicarlo, null si no corresponde. */
export const useInstallMode = () => {
  const event = useSyncExternalStore(subscribe, () => promptEvent);
  if (isInstalled()) return null;
  if (event) return 'prompt';
  return isIos() ? 'ios' : null;
};

export const askToInstall = async () => {
  const event = promptEvent;
  if (!event) return;
  update(null); // Cada aviso se puede usar una sola vez
  await event.prompt();
};
