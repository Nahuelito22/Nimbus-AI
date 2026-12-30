import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';

function MapEvents({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.wrap()) });
  return null;
}

// Leaflet no se entera si el contenedor cambia de alto: sin esto quedan zonas grises.
function FitToContainer() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

const MapComponent = ({ coords, onMapClick }) => (
  <section className="bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 p-4 sm:p-6 rounded-lg shadow-md flex flex-col">
    <h2 className="text-xl font-bold mb-4">Punto de consulta</h2>
    <div className="h-80 lg:h-auto lg:min-h-[32rem] lg:flex-1 rounded-lg overflow-hidden relative z-0">
      <MapContainer center={[coords.lat, coords.lon]} zoom={8} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />
        <Marker position={[coords.lat, coords.lon]} />
        <FitToContainer />
        <MapEvents onMapClick={onMapClick} />
      </MapContainer>
    </div>
  </section>
);

export default MapComponent;
