// components/Map.jsx
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";

// Configuration des icônes Leaflet
let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

const Map = ({ annonces = [] }) => {
  // Centrer sur Paris par défaut
  const parisCenter = [48.8566, 2.3522];
  const zoom = 12; // Zoom plus proche pour Paris

  return (
    <MapContainer
      center={parisCenter}
      zoom={zoom}
      style={{ height: "100%", width: "100%", borderRadius: "8px" }}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {annonces.map((annonce) => (
        <Marker
          key={annonce.id}
          position={[annonce.latitude, annonce.longitude]}
        >
          <Popup>
            <div style={{ minWidth: "200px" }}>
              <strong>{annonce.titre}</strong>
              <br />
              📍 {annonce.ville}
              <br />
              🏠 {annonce.surface} m² - {annonce.pieces} pièce(s)
              <br />
              💰 {annonce.prix} € / mois
              <br />
              <small>{annonce.adresse}</small>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
};

export default Map;
