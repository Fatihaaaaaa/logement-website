import { Filter, MapPin, Search, Maximize2, Minimize2, ArrowUpDown } from "lucide-react";
import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import api from "../api";
import Map from "../components/Map";
import Filters from "./Filters";
import "../styles/MonLogement.css";

function Card({ children, className = "" }) {
  return <div className={`ml-card ${className}`}>{children}</div>;
}

function Button({ children, variant = "primary", className = "", ...props }) {
  return (
    <button className={`ml-btn ml-btn-${variant} ${className}`} {...props}>
      {children}
    </button>
  );
}

const FAVORITES_KEY = "favoriteAnnonces";

const MonLogement = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthorized } = useAuth();

  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortOrder, setSortOrder] = useState('newest');

  // Modal "Voir plus"
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Map expand
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapContainerRef = useRef(null);

  // Filters popup
  const [showFilters, setShowFilters] = useState(false);

  // Favorites localStorage
  const [favorites, setFavorites] = useState([]);

  // Toast
  const [toast, setToast] = useState({ show: false, message: "", type: "info" });
  const toastTimerRef = useRef(null);

  const showToast = (message, type = "info") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((t) => ({ ...t, show: false }));
    }, 2200);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Charger favoris au démarrage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setFavorites(Array.isArray(parsed) ? parsed : []);
    } catch {
      setFavorites([]);
    }
  }, []);

  const favoriteIds = useMemo(() => new Set(favorites.map((a) => a?.id)), [favorites]);
  const isFavorite = (annonceId) => favoriteIds.has(annonceId);

  const persistFavorites = (next) => {
    setFavorites(next);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("favoritesUpdated"));
  };

  const toggleFavorite = (annonce) => {
    if (!annonce?.id) return;

    if (!isAuthorized) {
      showToast("Connecte-toi pour ajouter aux favoris.", "warning");
      navigate(`/login?redirect=/`);
      return;
    }

    const already = isFavorite(annonce.id);

    if (already) {
      const next = favorites.filter((a) => a?.id !== annonce.id);
      persistFavorites(next);
      showToast("Logement retiré des favoris.", "info");
    } else {
      const next = [{ ...annonce }, ...favorites];
      persistFavorites(next);
      showToast("Logement ajouté aux favoris ✅", "success");
    }
  };

  // Fonction de tri
  const sortAnnonces = useCallback((annonces) => {
    if (!annonces.length) return annonces;
    
    const sorted = [...annonces].sort((a, b) => {
      const dateA = new Date(a.created_at || a.updated_at || '1970-01-01');
      const dateB = new Date(b.created_at || b.updated_at || '1970-01-01');
      
      if (sortOrder === 'newest') {
        return dateB - dateA;
      } else {
        return dateA - dateB;
      }
    });
    
    return sorted;
  }, [sortOrder]);

  // Utilisez useMemo pour optimiser le tri et le filtrage
  const filteredAndSortedAnnonces = useMemo(() => {
    const filtered = annonces.filter((annonce) => {
      const s = searchTerm.toLowerCase();
      return (
        annonce.titre?.toLowerCase().includes(s) ||
        annonce.ville?.toLowerCase().includes(s) ||
        annonce.description?.toLowerCase().includes(s)
      );
    });
    
    return sortAnnonces(filtered);
  }, [annonces, searchTerm, sortAnnonces]);

  const getAnnonceImages = (annonce) => {
    if (!annonce) return [];
    if (annonce.images && annonce.images.length > 0) return annonce.images;
    return ["https://picsum.photos/400/300?random=default&house"];
  };

  const getUniqueCities = () => {
    const cities = filteredAndSortedAnnonces.map((a) => a.ville).filter(Boolean);
    return new Set(cities).size;
  };

  const getMapPosition = () => {
    if (filteredAnnonces.length === 0) return [48.8566, 2.3522];
    const annoncesWithCoords = filteredAnnonces.filter((a) => a.latitude && a.longitude);
    if (annoncesWithCoords.length === 0) return [48.8566, 2.3522];
    if (annoncesWithCoords.length === 1) {
      return [annoncesWithCoords[0].latitude, annoncesWithCoords[0].longitude];
    }
    return [48.8566, 2.3522];
  };

  const openAnnonce = (annonce, event) => {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    setSelectedAnnonce(annonce);
    setCurrentImageIndex(0);
  };

  const closeAnnonce = () => setSelectedAnnonce(null);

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

  const handleFilters = () => setShowFilters(true);
  const toggleMapSize = () => setMapExpanded((v) => !v);
  const handleMarkerClick = (annonce) => openAnnonce(annonce, null);

  useEffect(() => {
    if (mapContainerRef.current) {
      setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 300);
    }
  }, [mapExpanded]);

  // Load annonces (filtres backend via query params)
  useEffect(() => {
    const query = location.state?.filtersQuery || "";
    setLoading(true);

    const url = query ? `/api/annonces/?${query}` : "/api/annonces/";

    api
      .get(url)
      .then((res) => {
        setAnnonces(res.data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur annonces:", err);
        setLoading(false);
      });
  }, [location.state]);

  return (
    <div className="ml-container">
      {toast.show && (
        <div className={`ml-toast ml-toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}

      <div className={`ml-layout ${mapExpanded ? "ml-layout-expanded" : ""}`}>
        <div className={`ml-list-panel ${mapExpanded ? "ml-list-minimized" : ""}`}>
          <div className="ml-header">
            <h2 className="ml-title">Liste des logements</h2>
            <div className="ml-counter">{filteredAndSortedAnnonces.length} logements disponibles</div>
          </div>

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

            {/* Bouton de tri */}
            <button 
              className="ml-sort-button"
              onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
              title={sortOrder === 'newest' ? "Trier du plus ancien au plus récent" : "Trier du plus récent au plus ancien"}
            >
              <ArrowUpDown size={18} />
              <span>{sortOrder === 'newest' ? "Plus récent" : "Plus ancien"}</span>
            </button>

            <button className="ml-filter-button" onClick={handleFilters}>
              <Filter size={18} />
              <span>Filtres</span>
            </button>
          </div>

          <div className={`ml-grid ${mapExpanded ? "ml-grid-minimized" : ""}`}>
            {loading ? (
              <div className="ml-loading">
                <div className="ml-spinner"></div> Chargement...
              </div>
            ) : filteredAndSortedAnnonces.length > 0 ? (
              filteredAndSortedAnnonces.map((annonce) => {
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
                        <Button onClick={(e) => openAnnonce(annonce, e)}>Voir plus</Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            ) : (
              <div className="ml-no-results">
                <p>Aucune annonce trouvée {searchTerm && `pour "${searchTerm}"`}</p>
              </div>
            )}
          </div>
        </div>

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

            <div className="ml-map-container" ref={mapContainerRef}>
              <Map
                key="main-map"
                position={[48.814, 2.387]}
                annonces={filteredAndSortedAnnonces}
                onMarkerClick={handleMarkerClick}
                zoom={13}
                isModalOpen={!!selectedAnnonce}
              />
            </div>

            <div className="ml-stats">
              <span>{filteredAndSortedAnnonces.length} logements</span>
              <span>{getUniqueCities()} villes</span>
            </div>
          </Card>
        </div>
      </div>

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
                {getAnnonceImages(selectedAnnonce).map((_, idx) => (
                  <span
                    key={idx}
                    className={"ml-slider-dot" + (idx === currentImageIndex ? " active" : "")}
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

                  {(selectedAnnonce.created_at || selectedAnnonce.updated_at) && (
                    <div className="ml-detail-item">
                      <span className="ml-detail-label">📅 Date d'ajout</span>
                      <span className="ml-detail-value">
                        {new Date(selectedAnnonce.created_at || selectedAnnonce.updated_at).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="ml-modal-right">
              <div className="ml-modal-map-section">
                <h3>Localisation</h3>
                <div className="ml-modal-map-container">
                  {selectedAnnonce.latitude && selectedAnnonce.longitude ? (
                    <Map
                      position={[selectedAnnonce.latitude, selectedAnnonce.longitude]}
                      annonces={[selectedAnnonce]}
                      zoom={15}
                      isSmallMap={true}
                      onMarkerClick={() => {}}
                    />
                  ) : (
                    <div className="ml-no-coords">
                      <p>Coordonnées non disponibles</p>
                    </div>
                  )}
                </div>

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

              <div className="ml-modal-actions">
                <Button variant="primary" style={{ flex: 1 }}>
                  Contacter le propriétaire
                </Button>

                <Button
                  variant="outline"
                  style={{ flex: 1 }}
                  className={isFavorite(selectedAnnonce.id) ? "ml-fav-active" : ""}
                  onClick={() => toggleFavorite(selectedAnnonce)}
                >
                  {isFavorite(selectedAnnonce.id) ? "Retirer des favoris" : "Ajouter aux favoris"}
                </Button>
              </div>

              {!isAuthorized && (
                <p style={{ marginTop: "10px", fontSize: "0.9rem", opacity: 0.8 }}>
                  Connecte-toi pour ajouter aux favoris.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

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
