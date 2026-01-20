import { Filter, MapPin, Search, Maximize2, Minimize2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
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

const FAVORITES_KEY = "favoriteAnnonces"; // localStorage key

const MonLogement = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const { isAuthorized } = useAuth();

  // Modal "Voir plus"
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Map expand
  const [mapExpanded, setMapExpanded] = useState(false);
  const mapContainerRef = useRef(null);

  // ✅ Filters popup
  const [showFilters, setShowFilters] = useState(false);

  // ✅ Favorites
  const [favorites, setFavorites] = useState([]); // array of annonce objects

  // ✅ Toast
  const [toast, setToast] = useState({ show: false, message: "", type: "info" });
  const toastTimerRef = useRef(null);

  const showToast = (message, type = "info") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((t) => ({ ...t, show: false }));
    }, 2200);
  };

  // Load favorites at start
  useEffect(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setFavorites(Array.isArray(parsed) ? parsed : []);
    } catch {
      setFavorites([]);
    }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((a) => a?.id)),
    [favorites]
  );

  const isFavorite = (annonceId) => favoriteIds.has(annonceId);

  const persistFavorites = (next) => {
    setFavorites(next);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  };

  const toggleFavorite = (annonce) => {
    if (!annonce?.id) return;

    if (!isAuthorized) {
      showToast("Connecte-toi pour ajouter aux favoris.", "warning");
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

  // Filter annonces with search input
  const filteredAnnonces = annonces.filter((annonce) => {
    const s = searchTerm.toLowerCase();
    return (
      annonce.titre?.toLowerCase().includes(s) ||
      annonce.ville?.toLowerCase().includes(s) ||
      annonce.description?.toLowerCase().includes(s)
    );
  });

  const getAnnonceImages = (annonce) => {
    if (!annonce) return [];
    if (annonce.images && annonce.images.length > 0) return annonce.images;
    return ["https://picsum.photos/400/300?random=default&house"];
  };

  const getUniqueCities = () => {
    const cities = filteredAnnonces.map((a) => a.ville).filter(Boolean);
    return [...new Set(cities)].length;
  };

  const getMapPosition = () => {
    if (filteredAnnonces.length === 0) return [48.8566, 2.3522];

    const annoncesWithCoords = filteredAnnonces.filter(
      (a) => a.latitude && a.longitude
    );
    if (annoncesWithCoords.length === 0) return [48.8566, 2.3522];

    if (annoncesWithCoords.length === 1) {
      return [
        annoncesWithCoords[0].latitude,
        annoncesWithCoords[0].longitude,
      ];
    }

    const avgLat =
      annoncesWithCoords.reduce((sum, a) => sum + a.latitude, 0) /
      annoncesWithCoords.length;
    const avgLng =
      annoncesWithCoords.reduce((sum, a) => sum + a.longitude, 0) /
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

  // ✅ Filters popup open
  const handleFilters = () => setShowFilters(true);

  const toggleMapSize = () => setMapExpanded((v) => !v);

  const handleMarkerClick = (annonce) => {
    openAnnonce(annonce, null);
  };

  // Resize map on expand
  useEffect(() => {
    if (mapContainerRef.current) {
      setTimeout(() => {
        window.dispatchEvent(new Event("resize"));
      }, 300);
    }
  }, [mapExpanded]);

  // Load annonces
  useEffect(() => {
    if (location.state?.annonces) {
      setAnnonces(location.state.annonces);
      setLoading(false);
      return;
    }

    setLoading(true);
    fetch("http://localhost:8000/api/annonces/")
      .then((res) => res.json())
      .then((data) => {
        setAnnonces(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("❌ Erreur de chargement:", err);
        setLoading(false);
      });
  }, [location.state]);

  // ✅ OPTION: si vous voulez protéger cette page (comme main)
  // Si tu veux laisser accessible même sans login, commente ces 2 lignes.
  if (!isAuthorized) return <Navigate to="/login" replace />;

  return (
    <div className="ml-container">
      {/* ✅ Toast */}
      {toast.show && (
        <div className={`ml-toast ml-toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}

      <div className={`ml-layout ${mapExpanded ? "ml-layout-expanded" : ""}`}>
        {/* PANEL GAUCHE */}
        <div className={`ml-list-panel ${mapExpanded ? "ml-list-minimized" : ""}`}>
          <div className="ml-header">
            <h2 className="ml-title">Liste des logements</h2>
            <div className="ml-counter">
              {filteredAnnonces.length} logements disponibles
            </div>
          </div>

          {/* SEARCH + FILTERS */}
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

          {/* GRID */}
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
                    className={`ml-annonce-card ${
                      mapExpanded ? "ml-annonce-minimized" : ""
                    }`}
                  >
                    <div className="ml-annonce-img-container">
                      <img
                        src={images[0]}
                        alt={annonce.titre}
                        className="ml-annonce-img"
                        onError={(e) => {
                          e.target.src =
                            "https://picsum.photos/400/300?random=default";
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
                {annonces.length === 0 && !loading && (
                  <p>Aucune annonce disponible pour le moment.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* PANEL DROIT - MAP */}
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

      {/* MODAL VOIR PLUS */}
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
                    className={
                      "ml-slider-dot" + (idx === currentImageIndex ? " active" : "")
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
                  {isFavorite(selectedAnnonce.id)
                    ? "Retirer des favoris"
                    : "Ajouter aux favoris"}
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

      {/* ✅ FILTERS POPUP */}
      {showFilters && (
        <div className="ml-modal-backdrop filters-backdrop" onClick={() => setShowFilters(false)}>
          <div className="filters-modal" onClick={(e) => e.stopPropagation()}>
            <Filters onClose={() => setShowFilters(false)} />
          </div>
        </div>
      )}
    </div>
  );
};

export default MonLogement;
