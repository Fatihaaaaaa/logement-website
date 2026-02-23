// components/Map.jsx
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "../styles/Map.css";
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.markercluster";

// Fix icônes Leaflet
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const colorByCategory = (cat) => {
  if (cat === "health") return "#1e88e5"; // bleu
  if (cat === "markets") return "#e53935"; // rouge
  if (cat === "transport") return "#f1c40f"; // jaune
  return "#757575";
};

const labelByCategory = (cat) => {
  if (cat === "health") return "Santé";
  if (cat === "markets") return "Marché";
  if (cat === "transport") return "Transport";
  return "POI";
};

// Layer clustering + POIs
const ClusterLayer = ({
  annonces = [],
  pois = [],
  onMarkerClick,
  isSmallMap = false,
  isModalOpen = false,
}) => {
  const map = useMap();
  const clusterGroupRef = useRef(null);
  const markersRef = useRef({});
  const poiLayerRef = useRef(null);
  const lastStableStateRef = useRef({ center: null, zoom: null });

  // ✅ 1) Freeze interactions (sans empêcher le rendu des markers/POI)
  useEffect(() => {
    if (!map) return;

    if (!lastStableStateRef.current.center) {
      lastStableStateRef.current = { center: map.getCenter(), zoom: map.getZoom() };
    }

    const originalInvalidateSize = map.invalidateSize;

    if (isModalOpen) {
      // lock interactions
      map.dragging.disable();
      map.scrollWheelZoom.disable();
      map.doubleClickZoom.disable();
      map.boxZoom.disable();
      map.keyboard.disable();
      map.tap?.disable();

      // éviter les panning auto quand le modal s’ouvre
      map.invalidateSize = function (options = {}) {
        if (lastStableStateRef.current.center && lastStableStateRef.current.zoom) {
          this.setView(lastStableStateRef.current.center, lastStableStateRef.current.zoom, {
            animate: false,
            duration: 0,
          });
        }
        return this;
      };

      return () => {
        map.invalidateSize = originalInvalidateSize;
        map.dragging.enable();
        map.scrollWheelZoom.enable();
        map.doubleClickZoom.enable();
        map.boxZoom.enable();
        map.keyboard.enable();
        map.tap?.enable();
        setTimeout(() => map.invalidateSize({ pan: false }), 50);
      };
    }

    // non modal: restore just in case
    map.invalidateSize = originalInvalidateSize;
  }, [map, isModalOpen]);

  // ✅ 2) Render markers + POIs (même si modal ouvert)
  useEffect(() => {
    if (!map) return;

    // Create a dedicated pane for POIs (always above tiles)
    if (!map.getPane("poiPane")) {
      map.createPane("poiPane");
      map.getPane("poiPane").style.zIndex = 650; // above markerPane (600) in Leaflet
    }

    // Clean previous layers
    if (clusterGroupRef.current) map.removeLayer(clusterGroupRef.current);
    if (poiLayerRef.current) map.removeLayer(poiLayerRef.current);
    markersRef.current = {};

    const markerCluster = L.markerClusterGroup({
      maxClusterRadius: 60,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: false,
      disableClusteringAtZoom: 17,
      iconCreateFunction: function (cluster) {
        const count = cluster.getChildCount();
        let sizeClass = "cluster-small";
        if (count >= 10 && count < 30) sizeClass = "cluster-medium";
        if (count >= 30) sizeClass = "cluster-large";

        return L.divIcon({
          html: `<div class="cluster-icon ${sizeClass}">${count}</div>`,
          className: "custom-cluster",
          iconSize: L.point(40, 40),
        });
      },
    });

    // Format annonces (Django pk/fields)
    const formattedAnnonces = (annonces || []).map((a) => {
      if (!a) return a;
      if (a.fields) return { id: a.pk || a.id, ...a.fields };
      return a;
    });

    const getColorByPrice = (prix) => {
      if (!prix) return "price-unknown";
      if (prix < 800) return "price-low";
      if (prix < 1200) return "price-medium";
      if (prix < 1600) return "price-high";
      return "price-premium";
    };

    const getTextSizeClass = (prix) => {
      if (!prix) return "text-normal";
      const str = prix.toString();
      if (str.length <= 3) return "text-normal";
      if (str.length === 4) return "text-small";
      return "text-very-small";
    };

    // Add annonces markers
    formattedAnnonces.forEach((annonce) => {
      if (!annonce) return;

      const lat = parseFloat(annonce.latitude);
      const lng = parseFloat(annonce.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      const customIcon = L.divIcon({
        html: `<div class="marker-icon ${getColorByPrice(annonce.prix)} ${getTextSizeClass(annonce.prix)}">
            ${annonce.prix ? `${annonce.prix}€` : "€"}
          </div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        popupAnchor: [0, -17],
        className: "custom-marker",
      });

      const marker = L.marker([lat, lng], {
        icon: customIcon,
        originalAnnonce: annonce,
      });

      markersRef.current[annonce.id] = marker;

      marker.on("click", function (e) {
        L.DomEvent.stop(e);
        L.DomEvent.stopPropagation(e);

        const currentCenter = map.getCenter();
        const currentZoom = map.getZoom();
        lastStableStateRef.current = { center: currentCenter, zoom: currentZoom };

        onMarkerClick?.(annonce);

        setTimeout(() => map.setView(currentCenter, currentZoom, { animate: false, duration: 0 }), 10);
        return false;
      });

      markerCluster.addLayer(marker);
    });

    markerCluster.on("clusterclick", function (a) {
      const cluster = a.layer;
      const markerCount = cluster.getChildCount();

      if (markerCount > 1) {
        cluster.zoomToBounds({ padding: [50, 50], maxZoom: 16 });
      } else if (markerCount === 1) {
        const marker = cluster.getAllChildMarkers()[0];
        if (marker && marker.options.originalAnnonce) {
          const currentCenter = map.getCenter();
          const currentZoom = map.getZoom();
          onMarkerClick?.(marker.options.originalAnnonce);
          setTimeout(() => map.setView(currentCenter, currentZoom, { animate: false }), 10);
        }
      }
    });

    map.addLayer(markerCluster);
    clusterGroupRef.current = markerCluster;

    // ===== POIs layer =====
    const poiLayer = L.layerGroup([], { pane: "poiPane" });

    (pois || []).forEach((p) => {
      if (!p) return;

      const lat = parseFloat(p.lat ?? p.latitude);
      const lng = parseFloat(p.lng ?? p.longitude ?? p.lon);
      if (isNaN(lat) || isNaN(lng)) return;

      const cat = p.category || "poi";
      const color = colorByCategory(cat);

      const circle = L.circleMarker([lat, lng], {
        pane: "poiPane",
        radius: 10,
        weight: 3,
        opacity: 1,
        fillOpacity: 0.95,
        color,
        fillColor: color,
        className: `poi-circle poi-${cat}`,
      });

      const wc =
        p.wheelchair === "yes"
          ? "✅ Accessible PMR"
          : p.wheelchair === "limited"
          ? "⚠️ PMR limité"
          : p.wheelchair === "no"
          ? "❌ Non PMR"
          : "ℹ️ PMR non renseigné";

      const mode = p.mode ? String(p.mode).toUpperCase() : null;
      const line = p.line || p.ref || p.route_ref || null;

      circle.bindTooltip(
        `
        <div class="poi-tooltip">
          <div class="poi-tooltip-header">
            <span class="poi-badge poi-badge-${cat}">${labelByCategory(cat)}</span>
            <span class="poi-dist">${p.distance_m ?? "?"} m</span>
          </div>
          <div class="poi-name">${p.name || "Point d'intérêt"}</div>
          <div class="poi-sub">${mode ? `${mode} • ` : ""}${p.type || ""}${line ? ` • Ligne ${line}` : ""}</div>
          <div class="poi-wc">${wc}</div>
        </div>
        `,
              {
        direction: "top",
        offset: [0, -18],
        opacity: 0.98,
        sticky: true,          // ✅ reste visible quand tu bouges un peu
        interactive: true,     // ✅ meilleur comportement sur click
        className: "poi-tooltip-wrapper",
      }

      );
      circle.on("click", () => {
  map.panTo([lat, lng], { animate: true });
});


      poiLayer.addLayer(circle);
    });

    poiLayer.addTo(map);
    poiLayerRef.current = poiLayer;

    // ===== Adjust view =====
    // - Small map/modal: on garde le center donné par props (pas fitBounds)
    // - Big map: fitBounds sur annonces si dispo
    if (!isSmallMap && !isModalOpen && formattedAnnonces.length > 0) {
      try {
        const bounds = markerCluster.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
          lastStableStateRef.current = { center: map.getCenter(), zoom: map.getZoom() };
        }
      } catch (error) {
        console.log("Erreur fitBounds:", error);
      }
    } else {
      // keep stable (no surprise pan)
      const currentCenter = map.getCenter();
      const currentZoom = map.getZoom();
      lastStableStateRef.current = { center: currentCenter, zoom: currentZoom };
    }

    return () => {
      if (clusterGroupRef.current) map.removeLayer(clusterGroupRef.current);
      if (poiLayerRef.current) map.removeLayer(poiLayerRef.current);
      markersRef.current = {};
    };
  }, [map, annonces, pois, onMarkerClick, isSmallMap, isModalOpen]);

  return null;
};

// ✅ IMPORTANT: const Map = ...
const Map = ({
  annonces = [],
  pois = [],
  onMarkerClick,
  className = "",
  style = {},
  position = [48.814, 2.387],
  zoom = 13,
  isSmallMap = false,
  isModalOpen = false,
}) => {
  return (
    <div className={`map-container ${className}`} data-testid="map-container" style={style}>
      <MapContainer
        center={position}
        zoom={zoom}
        className="leaflet-map"
        scrollWheelZoom={true}
        zoomControl={true}
        whenCreated={(m) => setTimeout(() => m.invalidateSize(), 200)}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClusterLayer
          annonces={annonces}
          pois={pois}
          onMarkerClick={onMarkerClick}
          isSmallMap={isSmallMap}
          isModalOpen={isModalOpen}
        />
      </MapContainer>
    </div>
  );
};

export default Map;
