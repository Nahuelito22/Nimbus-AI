import React, { useState } from 'react';
import Dialog from '../Dialog';
import { askToInstall, useInstallMode } from '../../utils/install';

function InstallButton() {
  const mode = useInstallMode();
  const [open, setOpen] = useState(false);

  if (!mode) return null;

  return (
    <>
      <button onClick={() => (mode === 'prompt' ? askToInstall() : setOpen(true))} className="hover:text-white">Instalar app</button>
      {open && (
        <Dialog title="Instalar Nimbus" onClose={() => setOpen(false)}>
          <ol className="list-decimal pl-5 space-y-2 text-base">
            <li>Tocá el botón Compartir del navegador.</li>
            <li>Elegí “Agregar a inicio”.</li>
            <li>Confirmá con “Agregar”.</li>
          </ol>
        </Dialog>
      )}
    </>
  );
}

export default InstallButton;
