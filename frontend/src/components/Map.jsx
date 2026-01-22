// components/Map.jsx - Version sans styles inline
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "../styles/Map.css"; // Importez votre fichier CSS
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
      maxClusterRadius: 60,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      disableClusteringAtZoom: 17,
      
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        
        // Taille dynamique basée sur le nombre
        let sizeClass = 'cluster-small';
        if (count >= 10 && count < 30) sizeClass = 'cluster-medium';
        if (count >= 30) sizeClass = 'cluster-large';
        
        return L.divIcon({
          html: `<div class="cluster-icon ${sizeClass}">${count}</div>`,
          className: 'custom-cluster',
          iconSize: L.point(40, 40)
        });
      }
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

    // Fonction helper pour la couleur
    const getColorByPrice = (prix) => {
      if (!prix) return 'price-unknown';
      if (prix < 800) return 'price-low';
      if (prix < 1200) return 'price-medium';
      if (prix < 1600) return 'price-high';
      return 'price-premium';
    };

    // Fonction helper pour la taille de texte
    const getTextSizeClass = (prix) => {
      if (!prix) return 'text-normal';
      const str = prix.toString();
      if (str.length <= 3) return 'text-normal';
      if (str.length === 4) return 'text-small';
      return 'text-very-small';
    };

    // Ajouter chaque marqueur au cluster
    formattedAnnonces.forEach(annonce => {
      const lat = parseFloat(annonce.latitude);
      const lng = parseFloat(annonce.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;

      // Créer l'icône avec des classes CSS
      const customIcon = L.divIcon({
        html: `
          <div class="marker-icon ${getColorByPrice(annonce.prix)} ${getTextSizeClass(annonce.prix)}">
            ${annonce.prix ? `${annonce.prix}€` : '€'}
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -17],
        className: 'custom-marker'
      });

      // Créer le marqueur
      const marker = L.marker([lat, lng], { 
        icon: customIcon,
        originalAnnonce: annonce
      });

      // Ajouter popup
      const popupContent = `
        <div class="popup-content">
          <h3 class="popup-title">${annonce.titre || 'Annonce'}</h3>
          
          <div class="popup-price-section">
            <span class="popup-price">${annonce.prix || 'N/A'}€</span>
            <span class="price-badge ${getColorByPrice(annonce.prix)}">
              ${annonce.prix ? getPriceCategory(annonce.prix) : 'Prix'}
            </span>
          </div>
          
          <div class="popup-info">
            <span class="popup-icon">📍</span>
            <span>${annonce.ville || ''}${annonce.adresse ? `, ${annonce.adresse.split(',')[0]}` : ''}</span>
          </div>
          
          <div class="popup-info">
            <span class="popup-icon">🏠</span>
            <span>${annonce.surface || '?'}m² • ${annonce.pieces || '?'} pièce(s)</span>
          </div>
          
          ${annonce.time ? `
            <div class="popup-info">
              <span class="popup-icon">⏱️</span>
              <span>${annonce.time} min de transport</span>
            </div>
          ` : ''}
          
          ${annonce.adverse ? `
            <div class="popup-info">
              <span class="popup-icon">⭐</span>
              <span>${annonce.adverse}/5</span>
            </div>
          ` : ''}
          
          ${annonce.url_source ? `
            <div class="popup-actions">
              <a href="${annonce.url_source}" target="_blank" class="popup-link">
                👁️ Voir l'annonce complète
              </a>
            </div>
          ` : ''}
        </div>
      `;

      marker.bindPopup(popupContent, {
        maxWidth: 350,
        minWidth: 300,
        className: 'custom-popup'
      });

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
          map.fitBounds(bounds, { 
            padding: [50, 50], 
            maxZoom: 14
          });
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

// Helper function pour catégoriser les prix
const getPriceCategory = (prix) => {
  if (!prix) return 'Non spécifié';
  if (prix < 800) return 'Économique';
  if (prix < 1200) return 'Standard';
  if (prix < 1600) return 'Confort';
  return 'Premium';
};

// Composant principal
const Map = ({ 
  annonces = [], 
  onMarkerClick, 
  className = "",
  style = {}
}) => {
  return (
    <div className={`map-container ${className}`} style={style}>
      <MapContainer
        center={[48.8566, 2.3522]}
        zoom={12}
        className="leaflet-map"
        scrollWheelZoom={true}
        zoomControl={true}
        whenCreated={(map) => {
          setTimeout(() => map.invalidateSize(), 200);
        }}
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