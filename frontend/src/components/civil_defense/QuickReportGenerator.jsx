import React, { useState, useEffect } from 'react';

// Borrador a partir de la última alerta cargada a mano. Nunca incluye salidas del modelo.
const buildReport = (manualAlert) => {
  const now = new Date();
  const date = manualAlert ? now.toLocaleDateString('es-AR') : '--/--/----';
  const time = manualAlert ? now.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }) : '--:--';

  return `BORRADOR DE COMUNICADO - REVISAR ANTES DE DIFUNDIR

FECHA: ${date} HORA: ${time}

MOTIVO: ${manualAlert ? manualAlert.title : '[MOTIVO]'}
ZONA: [COMPLETAR]
FUENTE DE LA INFORMACIÓN: [COMPLETAR]

RECOMENDACIONES:
- Proteger vehículos y objetos al aire libre.
- Asegurar ventanas y techos.
- Mantenerse informado a través de canales oficiales.

FIN DEL COMUNICADO.`;
};

const QuickReportGenerator = ({ manualAlert }) => {
  const [reportText, setReportText] = useState(() => buildReport(manualAlert));

  useEffect(() => {
    setReportText(buildReport(manualAlert));
  }, [manualAlert]);

  const handleGenerateReport = () => {
    navigator.clipboard.writeText(reportText);
    alert('¡Borrador copiado al portapapeles!');
  };

  return (
    <div className="bg-white text-gray-800 p-6 rounded-lg shadow-inner mt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-4">Borrador de Comunicado</h2>
      <textarea
        aria-label="Texto del borrador"
        className="w-full h-64 p-3 border rounded-md bg-gray-50 text-gray-800 font-mono text-sm"
        value={reportText}
        onChange={(e) => setReportText(e.target.value)}
      />
      <div className="mt-4 flex justify-end">
        <button
          onClick={handleGenerateReport}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded disabled:bg-gray-400"
          disabled={!manualAlert}
        >
          Copiar Borrador
        </button>
      </div>
    </div>
  );
};

export default QuickReportGenerator;
