import React from 'react';

// Aviso obligatorio junto a cualquier salida del modelo V3.1.
const ExperimentalNotice = () => (
  <div role="note" className="p-3 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-sm text-left">
    <p className="font-semibold">Resultado experimental (V3.1)</p>
    <p>
      En su prueba, con la configuración actual, este modelo no detectó ninguno de los 10 granizos. No uses este
      número para tomar decisiones. Para alertas, consultá al Servicio Meteorológico Nacional y a Defensa Civil.
    </p>
  </div>
);

export default ExperimentalNotice;
