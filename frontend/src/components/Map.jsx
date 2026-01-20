// components/Map.jsx (solution custom)
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";

// Fix icônes
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Composant qui gère manuellement le clustering
const ClusterLayer = ({ annonces = [], onMarkerClick }) => {
  const map = useMap();
  const clusterGroupRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Nettoyer l'ancien cluster
    if (clusterGroupRef.current) {
      map.removeLayer(clusterGroupRef.current);
    }

    // Créer un nouveau cluster group
    const markerCluster = L.markerClusterGroup({
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: true,
      zoomToBoundsOnClick: true,
    });

    // Formater les données
    const formattedAnnonces = annonces.map(annonce => {
      if (annonce.fields) {
        return {
          id: annonce.pk || annonce.id,
          ...annonce.fields
        };
      }
      return annonce;
    });

    // Ajouter chaque marqueur au cluster
    formattedAnnonces.forEach(annonce => {
      const lat = parseFloat(annonce.latitude);
      const lng = parseFloat(annonce.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;

      // Icône personnalisée
      const getColorByPrice = (prix) => {
        if (!prix) return '#95a5a6';
        if (prix < 800) return '#27ae60';
        if (prix < 1200) return '#3498db';
        if (prix < 1600) return '#f39c12';
        return '#e74c3c';
      };

      const customIcon = L.divIcon({
        html: `<div style="
          background-color: ${getColorByPrice(annonce.prix)};
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 12px;
          box-shadow: 0 2px 5px rgba(0,0,0,0.3);
        ">
          ${annonce.prix ? `${annonce.prix}€` : '€'}
        </div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
        className: 'custom-marker-cluster'
      });

      // Créer le marqueur
      const marker = L.marker([lat, lng], { icon: customIcon });

      // Ajouter popup
      const popupContent = `
        <div style="max-width: 280px; padding: 10px;">
          <h3 style="margin: 0 0 10px 0; color: #2c3e50;">${annonce.titre || 'Annonce'}</h3>
          <div style="margin: 5px 0;">
            <strong style="color: #e74c3c; font-size: 18px;">${annonce.prix || 'N/A'}€/mois</strong>
          </div>
          <div style="margin: 5px 0; color: #7f8c8d;">
            📍 ${annonce.ville || ''}${annonce.adresse ? `, ${annonce.adresse.split(',')[0]}` : ''}
          </div>
          <div style="margin: 5px 0;">
            🏠 ${annonce.surface || '?'}m² • ${annonce.pieces || '?'} pièce(s)
          </div>
          ${annonce.time ? `<div style="margin: 5px 0;">⏱️ ${annonce.time} min</div>` : ''}
          ${annonce.adverse ? `<div style="margin: 5px 0;">⭐ ${annonce.adverse}/5</div>` : ''}
          ${annonce.url_source ? `
            <div style="margin-top: 10px;">
              <a href="${annonce.url_source}" target="_blank" style="
                background-color: #3498db;
                color: white;
                padding: 8px 16px;
                border-radius: 4px;
                text-decoration: none;
                display: inline-block;
              ">
                Voir l'annonce
              </a>
            </div>
          ` : ''}
        </div>
      `;

      marker.bindPopup(popupContent);

      // Gérer le clic
      if (onMarkerClick) {
        marker.on('click', () => {
          onMarkerClick(annonce);
        });
      }

      // Ajouter au cluster
      markerCluster.addLayer(marker);
    });

    // Ajouter le cluster à la carte
    map.addLayer(markerCluster);
    clusterGroupRef.current = markerCluster;

    // Ajuster la vue
    if (formattedAnnonces.length > 0) {
      try {
        const bounds = markerCluster.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
        }
      } catch (error) {
        console.log("Erreur fitBounds:", error);
      }
    }

    // Nettoyage
    return () => {
      if (clusterGroupRef.current) {
        map.removeLayer(clusterGroupRef.current);
      }
    };
  }, [map, annonces, onMarkerClick]);

  return null;
};

// Composant principal
const Map = ({ annonces = [], onMarkerClick, isSmallMap = false }) => {
  return (
    <div style={{ 
      width: "100%", 
      height: "100%",
      minHeight: "500px",
      position: "relative"
    }}>
      <MapContainer
        center={[48.8566, 2.3522]}
        zoom={12}
        style={{ 
          width: "100%", 
          height: "100%",
          borderRadius: "8px"
        }}
        scrollWheelZoom={!isSmallMap}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClusterLayer annonces={annonces} onMarkerClick={onMarkerClick} />
      </MapContainer>
    </div>
  );
};

export default Map;