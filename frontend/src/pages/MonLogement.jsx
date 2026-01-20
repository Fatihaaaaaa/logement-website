import { Filter, MapPin, Search, Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { Navigate, useLocation } from "react-router-dom"; // Retiré useNavigate
import { useAuth } from "../auth";
import Map from "../components/Map";
import Filters from "./Filters"; 
import "../styles/MonLogement.css";

function Card({ children, className = "" }) {
  return <div className={`ml-card ${className}`}>{children}</div>;
}

function Button({ children, variant = "primary", ...props }) {
  return (
    <button className={`ml-btn ml-btn-${variant}`} {...props}>
      {children}
    </button>
  );
}

const MonLogement = () => {
  const location = useLocation();
  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { isAuthorized } = useAuth();

  // Modal "Voir plus"
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  
  // État pour l'agrandissement de la carte
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapContainerRef = useRef(null);

  // NEW: Filters popup state
  const [showFilters, setShowFilters] = useState(false);

  const filteredAnnonces = annonces.filter(
    (annonce) =>
      annonce.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      annonce.ville?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      annonce.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getAnnonceImages = (annonce) => {
    if (!annonce) return [];
    if (annonce.images && annonce.images.length > 0) {
      return annonce.images;
    }
    return ["https://picsum.photos/400/300?random=default&house"];
  };

  const getUniqueCities = () => {
    const cities = filteredAnnonces.map((annonce) => annonce.ville).filter(Boolean);
    return [...new Set(cities)].length;
  };

  const getMapPosition = () => {
    if (filteredAnnonces.length === 0) {
      return [48.8566, 2.3522]; // Paris par défaut
    }

    const annoncesWithCoords = filteredAnnonces.filter(
      (annonce) => annonce.latitude && annonce.longitude
    );

    if (annoncesWithCoords.length === 0) {
      return [48.8566, 2.3522]; // Paris si pas de coordonnées
    }

    // Si une seule annonce, centrer dessus
    if (annoncesWithCoords.length === 1) {
      return [annoncesWithCoords[0].latitude, annoncesWithCoords[0].longitude];
    }

    // Calculer le centre moyen des annonces
    const avgLat =
      annoncesWithCoords.reduce((sum, annonce) => sum + annonce.latitude, 0) /
      annoncesWithCoords.length;

    const avgLng =
      annoncesWithCoords.reduce((sum, annonce) => sum + annonce.longitude, 0) /
      annoncesWithCoords.length;

    return [avgLat, avgLng];
  };

  const openAnnonce = (annonce, event) => {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    setSelectedAnnonce(annonce);
    setCurrentImageIndex(0);
  };

  const closeAnnonce = () => {
    setSelectedAnnonce(null);
  };

  const nextImage = () => {
    if (!selectedAnnonce) return;
    const images = getAnnonceImages(selectedAnnonce);
    if (images.length === 0) return;
    setCurrentImageIndex((prev) => (prev + 1) % images.length);
  };

  const prevImage = () => {
    if (!selectedAnnonce) return;
    const images = getAnnonceImages(selectedAnnonce);
    if (images.length === 0) return;
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  // OLD: navigate("/filters")
  // NEW: open popup
  const handleFilters = () => setShowFilters(true);

  const toggleMapSize = () => {
    setMapExpanded(!mapExpanded);
  };

  // Fonction pour gérer le clic sur un marqueur de la carte
  const handleMarkerClick = (annonce) => {
    console.log("📍 Marqueur cliqué sur la carte:", annonce.titre);
    openAnnonce(annonce, null); // Ouvrir directement le modal
  };

  // Redimensionner la carte quand elle est agrandie/réduite
  useEffect(() => {
    if (mapContainerRef.current) {
      // Forcer le redimensionnement de la carte après un délai
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 300);
    }
  }, [mapExpanded]);

  useEffect(() => {
    if (location.state?.annonces) {
      setAnnonces(location.state.annonces);
      setLoading(false);
    } else {
      setLoading(true);
      fetch(`http://localhost:8000/api/annonces/`)
        .then((res) => res.json())
        .then((data) => {
          setAnnonces(data);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Erreur:", err);
          setLoading(false);
        });
    }
  }, [location.state]);

  if (!isAuthorized) return <Navigate to="/login" replace />;

  return (
    <div className="ml-container">
      <div className={`ml-layout ${mapExpanded ? "ml-layout-expanded" : ""}`}>
        {/* PANEL GAUCHE - LISTE */}
        <div className={`ml-list-panel ${mapExpanded ? "ml-list-minimized" : ""}`}>
          <div className="ml-header">
            <h2 className="ml-title">Liste des logements</h2>
            <div className="ml-counter">
              {filteredAnnonces.length} logements disponibles
            </div>
          </div>

          {/* BARRE DE RECHERCHE */}
          <div className="ml-search-container">
            <div className="ml-search-bar">
              <Search className="ml-search-icon" size={18} />
              <input
                type="text"
                placeholder="Rechercher un logement..."
                className="ml-search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <button className="ml-filter-button" onClick={handleFilters}>
              <Filter size={18} />
              <span>Filtres</span>
            </button>
          </div>

          {/* GRID DES LOGEMENTS */}
          <div className={`ml-grid ${mapExpanded ? "ml-grid-minimized" : ""}`}>
            {loading ? (
              <div className="ml-loading">
                <div className="ml-spinner"></div> Chargement...
              </div>
            ) : filteredAnnonces.length > 0 ? (
              filteredAnnonces.map((annonce) => {
                const images = getAnnonceImages(annonce);
                return (
                  <Card 
                    key={annonce.id} 
                    className={`ml-annonce-card ${mapExpanded ? "ml-annonce-minimized" : ""}`}
                  >
                    <div className="ml-annonce-img-container">
                      <img
                        src={images[0]}
                        alt={annonce.titre}
                        className="ml-annonce-img"
                        onError={(e) => {
                          e.target.src = "https://picsum.photos/400/300?random=default";
                        }}
                      />
                    </div>

                    <div style={{ flex: 1 }}>
                      <h3 className="ml-item-title">{annonce.titre}</h3>

                      <div className="ml-location">
                        <MapPin className="ml-icon-sm" />
                        {annonce.ville}
                      </div>

                      <div className="ml-features">
                        <span>{annonce.surface} m²</span>
                        <span>{annonce.pieces} pièces</span>
                      </div>

                      <div className="ml-footer">
                        <span className="ml-price">{annonce.prix} € / mois</span>
                        <Button 
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            openAnnonce(annonce, e);
                          }}
                        >
                          Voir plus
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            ) : (
              <div className="ml-no-results">
                <p>
                  Aucune annonce trouvée {searchTerm && `pour "${searchTerm}"`}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* PANEL DROIT - CARTE */}
        <div className={`ml-map-panel ${mapExpanded ? "ml-map-expanded" : ""}`}>
          <Card className="ml-map-card">
            <div className="ml-map-header">
              <h3 className="ml-map-title">Carte des logements</h3>
              <button 
                className="ml-expand-button"
                onClick={toggleMapSize}
                title={mapExpanded ? "Réduire la carte" : "Agrandir la carte"}
              >
                {mapExpanded ? (
                  <>
                    <Minimize2 size={18} />
                    <span>Réduire</span>
                  </>
                ) : (
                  <>
                    <Maximize2 size={18} />
                    <span>Agrandir</span>
                  </>
                )}
              </button>
            </div>
            
            {/* CONTENEUR DE LA CARTE */}
            <div 
              className="ml-map-container"
              ref={mapContainerRef}
              key={`map-container-${mapExpanded}`}
            >
              <Map 
                position={getMapPosition()} 
                annonces={filteredAnnonces}
                onMarkerClick={handleMarkerClick}
              />
            </div>
            
            <div className="ml-stats">
              <span>{filteredAnnonces.length} logements</span>
              <span>{getUniqueCities()} villes</span>
            </div>
          </Card>
        </div>
      </div>

      {/* MODAL VOIR PLUS - AVEC PETITE CARTE */}
      {selectedAnnonce && (
        <div className="ml-modal-backdrop" onClick={closeAnnonce}>
          <div className="ml-modal-with-map" onClick={(e) => e.stopPropagation()}>
            <button className="ml-modal-close" onClick={closeAnnonce}>
              ×
            </button>

            <div className="ml-modal-left">
              <h2 className="ml-modal-title">{selectedAnnonce.titre}</h2>

              <div className="ml-slider">
                <button className="ml-slider-btn" onClick={prevImage}>
                  ‹
                </button>
                <div className="ml-slider-image-wrapper">
                  <img
                    src={getAnnonceImages(selectedAnnonce)[currentImageIndex]}
                    alt={selectedAnnonce.titre}
                    className="ml-slider-image"
                    onError={(e) => {
                      e.target.src = "https://picsum.photos/600/400?random=modal";
                    }}
                  />
                </div>
                <button className="ml-slider-btn next" onClick={nextImage}>
                  ›
                </button>
              </div>

              <div className="ml-slider-dots">
                {getAnnonceImages(selectedAnnonce).map((img, idx) => (
                  <span
                    key={idx}
                    className={
                      "ml-slider-dot" +
                      (idx === currentImageIndex ? " active" : "")
                    }
                  />
                ))}
              </div>

              <div className="ml-modal-infos-full">
                <h3>Description</h3>
                <p className="ml-modal-description">{selectedAnnonce.description}</p>
                
                <div className="ml-modal-details-grid">
                  <div className="ml-detail-item">
                    <span className="ml-detail-label">📍 Ville</span>
                    <span className="ml-detail-value">{selectedAnnonce.ville}</span>
                  </div>
                  
                  <div className="ml-detail-item">
                    <span className="ml-detail-label">🏠 Surface</span>
                    <span className="ml-detail-value">{selectedAnnonce.surface} m²</span>
                  </div>
                  
                  <div className="ml-detail-item">
                    <span className="ml-detail-label">🚪 Pièces</span>
                    <span className="ml-detail-value">{selectedAnnonce.pieces}</span>
                  </div>
                  
                  <div className="ml-detail-item">
                    <span className="ml-detail-label">💰 Prix</span>
                    <span className="ml-detail-value">{selectedAnnonce.prix} € / mois</span>
                  </div>
                  
                  {selectedAnnonce.adresse && (
                    <div className="ml-detail-item">
                      <span className="ml-detail-label">📍 Adresse</span>
                      <span className="ml-detail-value">{selectedAnnonce.adresse}</span>
                    </div>
                  )}
                  
                  {selectedAnnonce.time && (
                    <div className="ml-detail-item">
                      <span className="ml-detail-label">⏱️ Transport</span>
                      <span className="ml-detail-value">{selectedAnnonce.time} min</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="ml-modal-right">
              {/* PETITE CARTE DANS LE MODAL */}
              <div className="ml-modal-map-section">
                <h3>Localisation</h3>
                <div className="ml-modal-map-container">
                  {/* Carte centrée sur le logement */}
                  {selectedAnnonce.latitude && selectedAnnonce.longitude ? (
                    <Map 
                      position={[
                        selectedAnnonce.latitude,
                        selectedAnnonce.longitude
                      ]} 
                      annonces={[selectedAnnonce]}
                      zoom={15}
                      isSmallMap={true}
                      onMarkerClick={() => {}} // Vide pour éviter les doubles ouverts
                    />
                  ) : (
                    <div className="ml-no-coords">
                      <p>Coordonnées non disponibles</p>
                    </div>
                  )}
                </div>
                
                {/* Informations de localisation */}
                <div className="ml-location-details">
                  <div className="ml-location-item">
                    <MapPin size={16} />
                    <span>{selectedAnnonce.ville}</span>
                  </div>
                  {selectedAnnonce.adresse && (
                    <div className="ml-location-item">
                      <span className="ml-address">{selectedAnnonce.adresse}</span>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Boutons d'action */}
              <div className="ml-modal-actions">
                <Button variant="primary" style={{ flex: 1 }}>
                  Contacter le propriétaire
                </Button>
                <Button variant="outline" style={{ flex: 1 }}>
                  Ajouter aux favoris
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW: FILTERS POPUP MODAL */}
      {showFilters && (
        <div className="ml-modal-backdrop filters-backdrop" onClick={() => setShowFilters(false)}>
          <div className="ml-modal filters-modal" onClick={(e) => e.stopPropagation()}>
            <button className="ml-modal-close" onClick={() => setShowFilters(false)}>
              ×
            </button>
            <Filters onClose={() => setShowFilters(false)} />
          </div>
        </div>
      )}
    </div>
  );
};

export default MonLogement;