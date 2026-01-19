// components/Map.jsx
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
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

// Composant pour redimensionner la carte automatiquement
function MapResizer() {
  const map = useMap();

  useEffect(() => {
    // Redimensionner la carte quand le composant est monté
    const timeoutId = setTimeout(() => {
      map.invalidateSize();
    }, 100);

    // Redimensionner quand la fenêtre change de taille
    const handleResize = () => {
      map.invalidateSize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, [map]);

  return null;
}

const Map = ({ annonces = [], position }) => {
  // TOUJOURS centrer sur Paris par défaut
  const parisCenter = [48.8566, 2.3522];
  const zoom = 12;

  // Utiliser la position fournie ou Paris par défaut
  const center = position && position.length === 2 ? position : parisCenter;

  // S'assurer que les annonces ont des coordonnées valides
  const validAnnonces = annonces.filter(annonce => 
    annonce.latitude && annonce.longitude &&
    !isNaN(parseFloat(annonce.latitude)) && 
    !isNaN(parseFloat(annonce.longitude))
  );

  useEffect(() => {
    // Forcer le redimensionnement après le rendu
    const timer = setTimeout(() => {
      const mapElement = document.querySelector('.leaflet-container');
      if (mapElement) {
        // Déclencher un événement resize pour que Leaflet se redimensionne
        window.dispatchEvent(new Event('resize'));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [annonces, position]);

  return (
    <div style={{ 
      position: "absolute", 
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      width: "100%",
      height: "100%"
    }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ 
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          borderRadius: "8px"
        }}
        scrollWheelZoom={true}
        whenCreated={(map) => {
          // Redimensionner après la création
          setTimeout(() => {
            map.invalidateSize();
          }, 200);
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapResizer />

        {validAnnonces.map((annonce) => (
          <Marker
            key={annonce.id}
            position={[parseFloat(annonce.latitude), parseFloat(annonce.longitude)]}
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
    </div>
  );
};

export default Map;