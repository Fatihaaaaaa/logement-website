// components/Map.jsx
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

// Créer une icône personnalisée simple

const Map = ({ position, annonces = [] }) => {
  const zoom = 13;

  // Position par défaut (centre de la France)
  const defaultPosition = position || [46.603354, 1.888334];

  return (
    <MapContainer
      center={defaultPosition}
      zoom={zoom}
      style={{ height: "100%", width: "100%", borderRadius: "8px" }}
      scrollWheelZoom={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {/* Marqueurs pour toutes les annonces */}
      {annonces.map((annonce) => (
        <Marker
          key={annonce.id}
          position={[
            annonce.latitude || defaultPosition[0],
            annonce.longitude || defaultPosition[1],
          ]}
        >
          <Popup>
            <div>
              <strong>{annonce.titre}</strong>
              <br />
              {annonce.ville}
              <br />
              {annonce.prix} € / mois
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default Map;
