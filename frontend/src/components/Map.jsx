// components/Map.jsx - Version simplifiée et stable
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
const ClusterLayer = ({ 
  annonces = [], 
  onMarkerClick, 
  isSmallMap = false, 
  isModalOpen = false,
  initialPosition = [48.814, 2.387],
  initialZoom = 13
}) => {
  const map = useMap();
  const clusterGroupRef = useRef(null);
  const markersRef = useRef({});
  const lastStableStateRef = useRef({ 
    center: L.latLng(initialPosition[0], initialPosition[1]), 
    zoom: initialZoom 
  });
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (!map) return;

    // Si le modal est ouvert, on gèle temporairement
    if (isModalOpen) {
      // Désactiver temporairement sans supprimer les contrôles
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
      map.tap?.disable();
      
      // Restaurer à la fermeture du modal
      return () => {
        map.dragging.enable();
        map.scrollWheelZoom.enable();
        map.doubleClickZoom.enable();
        map.boxZoom.enable();
        map.keyboard.enable();
        map.tap?.enable();
      };
    }

    // Nettoyer l'ancien cluster
    if (clusterGroupRef.current) {
      map.removeLayer(clusterGroupRef.current);
    }

    // Créer un nouveau cluster group AVEC zoomToBoundsOnClick: false
    const markerCluster = L.markerClusterGroup({
      maxClusterRadius: 60,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: false,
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

      // Stocker le marqueur
      markersRef.current[annonce.id] = marker;

      // Gérer le clic SUR le marqueur
      marker.on('click', function(e) {
        // Empêcher TOUT comportement par défaut
        L.DomEvent.stop(e);
        L.DomEvent.stopPropagation(e);
        
        // Sauvegarder la position actuelle
        const currentCenter = map.getCenter();
        const currentZoom = map.getZoom();
        lastStableStateRef.current = { center: currentCenter, zoom: currentZoom };
        
        // Appeler le callback
        if (onMarkerClick) {
          onMarkerClick(annonce);
        }
        
        // Immédiatement restaurer la position
        setTimeout(() => {
          map.setView(currentCenter, currentZoom, {
            animate: false,
            duration: 0
          });
        }, 10);
        
        return false;
      });

      // Ajouter le marqueur au cluster
      markerCluster.addLayer(marker);
    });

    // Gestionnaire pour les CLUSTERS seulement
    markerCluster.on('clusterclick', function(a) {
      const cluster = a.layer;
      const markerCount = cluster.getChildCount();
      
      // Sauvegarder la position avant
      const currentCenter = map.getCenter();
      const currentZoom = map.getZoom();
      lastStableStateRef.current = { center: currentCenter, zoom: currentZoom };
      
      if (markerCount > 1) {
        // Pour les clusters: zoomer
        cluster.zoomToBounds({
          padding: [50, 50],
          maxZoom: 16
        });
      } else if (markerCount === 1) {
        // Si c'est un cluster avec un seul marqueur
        const marker = cluster.getAllChildMarkers()[0];
        if (marker && onMarkerClick && marker.options.originalAnnonce) {
          // Sauvegarder la position
          lastStableStateRef.current = { center: currentCenter, zoom: currentZoom };
          
          // Ouvrir le modal
          onMarkerClick(marker.options.originalAnnonce);
          
          // Restaurer la position
          setTimeout(() => {
            map.setView(currentCenter, currentZoom, { animate: false });
          }, 10);
        }
      }
    });

    // Ajouter le cluster à la carte
    map.addLayer(markerCluster);
    clusterGroupRef.current = markerCluster;

    // IMPORTANT: NE PAS appeler fitBounds automatiquement
    // La carte garde sa position actuelle
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      // Seulement au premier rendu, utiliser la position initiale
      if (initialPosition && initialZoom) {
        map.setView(
          L.latLng(initialPosition[0], initialPosition[1]), 
          initialZoom, 
          { animate: false }
        );
      }
    } else {
      // Après le premier rendu, toujours restaurer la dernière position stable
      if (lastStableStateRef.current.center && lastStableStateRef.current.zoom) {
        map.setView(
          lastStableStateRef.current.center, 
          lastStableStateRef.current.zoom, 
          { animate: false }
        );
      }
    }

    // Nettoyage
    return () => {
      if (clusterGroupRef.current) {
        map.removeLayer(clusterGroupRef.current);
      }
      markersRef.current = {};
    };
  }, [map, annonces, onMarkerClick, isSmallMap, isModalOpen, initialPosition, initialZoom]);

  return null;
};

// Composant principal
const Map = ({ 
  annonces = [], 
  onMarkerClick, 
  className = "",
  style = {},
  position = [48.814, 2.387],
  zoom = 13,
  isSmallMap = false,
  isModalOpen = false
}) => {
  return (
    <div className={`map-container ${className}`} style={style}>
      <MapContainer
        center={position}
        zoom={zoom}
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
        <ClusterLayer 
          annonces={annonces} 
          onMarkerClick={onMarkerClick} 
          isSmallMap={isSmallMap}
          isModalOpen={isModalOpen}
          initialPosition={position}
          initialZoom={zoom}
        />
      </MapContainer>
    </div>
  );
};

export default Map;