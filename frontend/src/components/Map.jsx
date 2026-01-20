// components/Map.jsx
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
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
function MapResizer({ isSmallMap }) {
  const map = useMap();

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      map.invalidateSize();
    }, isSmallMap ? 50 : 100);

    const handleResize = () => {
      map.invalidateSize();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
    };
  }, [map, isSmallMap]);

  return null;
}

const Map = ({ annonces = [], position, zoom = 12, isSmallMap = false, onMarkerClick }) => {
  const parisCenter = [48.8566, 2.3522];
  const defaultZoom = isSmallMap ? 15 : 12;
  const center = position && position.length === 2 ? position : parisCenter;

  const validAnnonces = annonces.filter(annonce => 
    annonce.latitude && annonce.longitude &&
    !isNaN(parseFloat(annonce.latitude)) && 
    !isNaN(parseFloat(annonce.longitude))
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      const mapElement = document.querySelector('.leaflet-container');
      if (mapElement) {
        window.dispatchEvent(new Event('resize'));
      }
    }, isSmallMap ? 100 : 300);

    return () => clearTimeout(timer);
  }, [annonces, position, isSmallMap]);

  const handleMarkerClick = (annonce, event) => {
    if (onMarkerClick) {
      event.originalEvent.stopPropagation();
      event.originalEvent.preventDefault();
      onMarkerClick(annonce);
    }
  };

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
        zoom={zoom || defaultZoom}
        style={{ 
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          borderRadius: "8px"
        }}
        scrollWheelZoom={isSmallMap}
        dragging={isSmallMap}
        whenCreated={(map) => {
          setTimeout(() => {
            map.invalidateSize();
          }, isSmallMap ? 50 : 200);
        }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapResizer isSmallMap={isSmallMap} />

        {validAnnonces.map((annonce) => (
          <Marker
            key={annonce.id}
            position={[parseFloat(annonce.latitude), parseFloat(annonce.longitude)]}
            eventHandlers={{
              click: (e) => handleMarkerClick(annonce, e)
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
};

export default Map;