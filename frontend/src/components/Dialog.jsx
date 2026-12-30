import React, { useEffect, useId, useRef } from 'react';

/** Ventana sobre la página. Usa <dialog>: el navegador se ocupa del foco y de cerrar con Escape. */
const Dialog = ({ title, onClose, children }) => {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="w-[calc(100%-2rem)] max-w-lg p-0 rounded-lg shadow-xl bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 backdrop:bg-black/60"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <h2 id={titleId} className="text-xl font-bold break-words min-w-0">{title}</h2>
          <button onClick={() => ref.current.close()} className="shrink-0 border border-gray-300 dark:border-gray-600 px-3 py-1 rounded-md font-semibold">Cerrar</button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

export default Dialog;
