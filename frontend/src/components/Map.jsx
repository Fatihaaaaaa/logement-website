// components/Map.jsx - Solution radicale
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "../styles/Map.css";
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
  const markersRef = useRef({});
  const lastCenterRef = useRef(null);
  const lastZoomRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    // Sauvegarder la position et le zoom actuels
    lastCenterRef.current = map.getCenter();
    lastZoomRef.current = map.getZoom();

    // Nettoyer l'ancien cluster
    if (clusterGroupRef.current) {
      map.removeLayer(clusterGroupRef.current);
    }

    // Créer un nouveau cluster group AVEC zoomToBoundsOnClick: false
    const markerCluster = L.markerClusterGroup({
      maxClusterRadius: 60,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: false, // IMPORTANT: Désactivé pour tous
      disableClusteringAtZoom: 17,
      
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        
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

    // Créer un gestionnaire de popup personnalisé
    const createPopup = (annonce) => {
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

      return L.popup({
        maxWidth: 350,
        minWidth: 300,
        className: 'custom-popup',
        autoClose: false,
        closeOnClick: false,
        closeButton: true,
        autoPan: false,
        autoPanPadding: [0, 0],
        keepInView: false
      }).setContent(popupContent);
    };

    // Ajouter chaque marqueur au cluster
    formattedAnnonces.forEach(annonce => {
      const lat = parseFloat(annonce.latitude);
      const lng = parseFloat(annonce.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;

      // Créer l'icône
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
        originalAnnonce: annonce,
        bounceOnAdd: false,
        riseOnHover: false
      });

      // Créer et attacher la popup
      const popup = createPopup(annonce);
      marker.bindPopup(popup);

      // Stocker le marqueur
      markersRef.current[annonce.id] = marker;

      // Gérer le clic SUR le marqueur
      marker.on('click', function(e) {
        // 1. Sauvegarder la position actuelle AVANT toute action
        const currentCenter = map.getCenter();
        const currentZoom = map.getZoom();
        
        // 2. Arrêter tous les événements
        L.DomEvent.stop(e);
        L.DomEvent.stopPropagation(e);
        
        // 3. Fermer toutes les autres popups
        markerCluster.eachLayer(function(otherLayer) {
          if (otherLayer instanceof L.Marker && otherLayer !== marker && otherLayer.isPopupOpen()) {
            otherLayer.closePopup();
          }
        });
        
        // 4. Ouvrir la popup
        this.openPopup();
        
        // 5. IMMÉDIATEMENT restaurer la position si elle a changé
        setTimeout(() => {
          const newCenter = map.getCenter();
          const newZoom = map.getZoom();
          
          if (currentCenter.toString() !== newCenter.toString() || currentZoom !== newZoom) {
            map.setView(currentCenter, currentZoom, {
              animate: false
            });
          }
        }, 10);
        
        // 6. Appeler le callback
        if (onMarkerClick) {
          onMarkerClick(annonce);
        }
        
        return false;
      });

      // Ajouter le marqueur au cluster
      markerCluster.addLayer(marker);
    });

    // Gestionnaire pour les CLUSTERS seulement
    markerCluster.on('clusterclick', function(a) {
      const cluster = a.layer;
      const markerCount = cluster.getChildCount();
      
      // Sauvegarder la position AVANT
      const beforeCenter = map.getCenter();
      const beforeZoom = map.getZoom();
      
      if (markerCount > 1) {
        // Pour les clusters: zoomer
        cluster.zoomToBounds({
          padding: [50, 50],
          maxZoom: 16
        });
        
        // Restaurer immédiatement si c'était un marqueur unique
        setTimeout(() => {
          const afterCenter = map.getCenter();
          const afterZoom = map.getZoom();
          
          // Vérifier si le zoom a vraiment changé (sinon c'était un marqueur unique)
          if (beforeZoom === afterZoom && beforeCenter.toString() === afterCenter.toString()) {
            // C'était probablement un marqueur unique dans un cluster
            // On ne fait rien, le gestionnaire de marqueur s'en occupe
          }
        }, 50);
      }
    });

    // Gérer les marqueurs spiderfiés
    markerCluster.on('spiderfied', (event) => {
      event.markers.forEach(marker => {
        marker.off('click');
        
        marker.on('click', function(e) {
          const currentCenter = map.getCenter();
          const currentZoom = map.getZoom();
          
          L.DomEvent.stop(e);
          L.DomEvent.stopPropagation(e);
          
          // Fermer toutes les autres popups
          markerCluster.eachLayer(function(otherLayer) {
            if (otherLayer instanceof L.Marker && otherLayer !== marker && otherLayer.isPopupOpen()) {
              otherLayer.closePopup();
            }
          });
          
          this.openPopup();
          
          // Restaurer la position si nécessaire
          setTimeout(() => {
            const newCenter = map.getCenter();
            const newZoom = map.getZoom();
            
            if (currentCenter.toString() !== newCenter.toString() || currentZoom !== newZoom) {
              map.setView(currentCenter, currentZoom, {
                animate: false
              });
            }
          }, 10);
          
          if (onMarkerClick && marker.options.originalAnnonce) {
            onMarkerClick(marker.options.originalAnnonce);
          }
          
          return false;
        });
      });
    });

    // Ajouter le cluster à la carte
    map.addLayer(markerCluster);
    clusterGroupRef.current = markerCluster;

    // Ajuster la vue initiale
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

    // Surveiller les changements de vue pour détecter les recentrages non désirés
    const onMoveEnd = () => {
      lastCenterRef.current = map.getCenter();
      lastZoomRef.current = map.getZoom();
    };

    map.on('moveend', onMoveEnd);

    // Nettoyage
    return () => {
      if (clusterGroupRef.current) {
        map.removeLayer(clusterGroupRef.current);
      }
      markersRef.current = {};
      map.off('moveend', onMoveEnd);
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