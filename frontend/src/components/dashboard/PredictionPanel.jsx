import React from 'react';
import Gauge from './Gauge';
import ExperimentalNotice from './ExperimentalNotice';

const PredictionPanel = ({ isLoading, error, prediction }) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-md">
      <h2 className="text-xl font-bold mb-4">Resultado de Predicción</h2>
      <div className="text-center">
        {isLoading && <p>Obteniendo predicción...</p>}
        {error && <p className="text-red-500">Error: {error}</p>}
        {prediction ? (
          <>
            <Gauge probability={prediction.probabilidad_granizo} />
            <ExperimentalNotice />
          </>
        ) : (
          !isLoading && <p className="text-gray-500">Haz clic en el mapa para seleccionar una ubicación y luego presiona "Predecir".</p>
        )}
      </div>
    </div>
  );
};

export default PredictionPanel;
