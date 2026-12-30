import React, { useState } from 'react';
import AlertPanel from '../components/civil_defense/AlertPanel';
import RiskMap from '../components/civil_defense/RiskMap';
import QuickReportGenerator from '../components/civil_defense/QuickReportGenerator';
import ManualAlertForm from '../components/civil_defense/ManualAlertForm';

const CivilDefensePage = () => {
  // Estado para datos creados manualmente
  const [manualAlerts, setManualAlerts] = useState([]);
  const [manualZones, setManualZones] = useState([]);

  // Estado para el flujo de creación manual
  const [newZone, setNewZone] = useState(null); // Almacena coordenadas de la zona dibujada
  const [drawKey, setDrawKey] = useState(0); // Key para forzar el reseteo del componente de dibujo

  const handleManualZoneDrawn = (coordinates) => {
    setNewZone({ bounds: coordinates });
  };

  const handleCreateManualAlert = ({ title, color }) => {
    const newManualAlert = {
      id: `manual-${Date.now()}`,
      title: title,
      region: 'Zona Manual',
      time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      color: color
    };
    const newManualZone = {
      name: title,
      color: color,
      bounds: newZone.bounds
    };
    setManualAlerts(prev => [newManualAlert, ...prev]);
    setManualZones(prev => [newManualZone, ...prev]);
    setNewZone(null);
    setDrawKey(prev => prev + 1);
  };

  const handleCancelManualAlert = () => {
    setNewZone(null);
    setDrawKey(prev => prev + 1);
  };

  return (
    <div className="container mx-auto p-6 bg-gray-50 text-gray-800 min-h-screen">
      {newZone && (
        <ManualAlertForm 
          onSubmit={handleCreateManualAlert} 
          onCancel={handleCancelManualAlert} 
        />
      )}

      <h1 className="text-4xl font-bold text-center text-gray-800 mb-8">
        Portal de Comando de Defensa Civil
      </h1>
      
      <p role="note" className="mb-8 p-4 rounded-md border border-amber-300 bg-amber-50 text-amber-900">
        <strong>Las alertas automáticas están desactivadas.</strong> El modelo actual no demostró que pueda anticipar
        granizo. Acá solo aparecen las alertas cargadas a mano en esta sesión: no se guardan ni se envían a nadie.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <AlertPanel alerts={manualAlerts} />
          <QuickReportGenerator manualAlert={manualAlerts[0]} />
        </div>
        
        <div className="lg:col-span-2">
          <RiskMap 
            riskZones={manualZones} 
            onManualZoneDrawn={handleManualZoneDrawn} 
            drawKey={drawKey}
          />
        </div>
      </div>
    </div>
  );
};

export default CivilDefensePage;