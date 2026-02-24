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
  const [sortOrder, setSortOrder] = useState("newest"); // newest | oldest
  const [filterWarnings, setFilterWarnings] = useState([]);

  // Modal "Voir plus"
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // POIs autour (backend Django)
  const [poiData, setPoiData] = useState({
    markets: [],
    health: [],
    transport: { metro: [], rer: [], bus: [] },
    best: {},
  });
  const [poiLoading, setPoiLoading] = useState(false);
  const [poiError, setPoiError] = useState("");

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
    toastTimerRef.current = setTimeout(() => setToast((t) => ({ ...t, show: false })), 2200);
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

  // ===== Fetch POIs autour du logement sélectionné =====
  useEffect(() => {
    const fetchAround = async () => {
      if (!selectedAnnonce?.latitude || !selectedAnnonce?.longitude) {
        setPoiData({
          markets: [],
          health: [],
          transport: { metro: [], rer: [], bus: [] },
          best: {},
        });
        setPoiError("");
        return;
      }

      setPoiLoading(true);
      setPoiError("");

      try {
        const lat = parseFloat(selectedAnnonce.latitude);
        const lng = parseFloat(selectedAnnonce.longitude);
        const radius = 1200;

        const res = await api.get(`/api/pois/around/?lat=${lat}&lng=${lng}&radius=${radius}`);
        const data = res.data || {};

        // ✅ normalize côté front (robuste)
        const markets = Array.isArray(data.markets) ? data.markets : [];

        // health attendu = liste. Si jamais backend renvoie un objet, on combine
        let health = [];
        if (Array.isArray(data.health)) {
          health = data.health;
        } else if (data.health && typeof data.health === "object") {
          const a = Array.isArray(data.health.pharmacy) ? data.health.pharmacy : [];
          const b = Array.isArray(data.health.hospital) ? data.health.hospital : [];
          health = [...a, ...b].filter(Boolean);
        }

        const transport = data.transport || {};
        const metro = Array.isArray(transport.metro) ? transport.metro : [];
        const rer = Array.isArray(transport.rer) ? transport.rer : [];
        const bus = Array.isArray(transport.bus) ? transport.bus : [];

        setPoiData({
          markets,
          health,
          transport: { metro, rer, bus },
          best: data.best || {},
        });
      } catch (e) {
        console.error("Erreur POI around:", e);
        setPoiData({
          markets: [],
          health: [],
          transport: { metro: [], rer: [], bus: [] },
          best: {},
        });
        setPoiError("Impossible de charger les informations autour (OSM).");
      } finally {
        setPoiLoading(false);
      }
    };

    fetchAround();
  }, [selectedAnnonce]);

  // ===== Données "best" pour les cercles colorés sur la map =====
  const bestPOIsForMap = useMemo(() => {
  const b = poiData?.best || {};
  const arr = [];

  if (b.health) arr.push({ ...b.health, category: "health", id: `health-${b.health.osm_id}` });
  if (b.markets) arr.push({ ...b.markets, category: "markets", id: `markets-${b.markets.osm_id}` });

  const t = b.transport;

  // cas 1: backend renvoie directement un POI
  if (t && !Array.isArray(t) && typeof t === "object" && t.lat && t.lng) {
    arr.push({ ...t, category: "transport", id: `transport-${t.osm_id}` });
    return arr;
  }

  // cas 2: backend renvoie {metro:[..], rer:[..], bus:[..]}
  if (t && typeof t === "object") {
    const one = (t.metro?.[0] || t.rer?.[0] || t.bus?.[0]);
    if (one) arr.push({ ...one, category: "transport", id: `transport-${one.osm_id}` });
  }

  return arr;
}, [poiData]);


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

  const sortAnnonces = useCallback(
    (items) => {
      if (!items.length) return items;

      const sorted = [...items].sort((a, b) => {
        const dateA = new Date(a.created_at || a.updated_at || "1970-01-01");
        const dateB = new Date(b.created_at || b.updated_at || "1970-01-01");
        return sortOrder === "newest" ? dateB - dateA : dateA - dateB;
      });

      return sorted;
    },
    [sortOrder]
  );

  const filteredAndSortedAnnonces = useMemo(() => {
    const s = searchTerm.toLowerCase();
    const filtered = annonces.filter((annonce) => {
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

  const getMapPosition = () => [48.814, 2.387];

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
      setTimeout(() => window.dispatchEvent(new Event("resize")), 300);
    }
  }, [mapExpanded]);

  // Load annonces (filtres backend via query params)
  useEffect(() => {
    const query = location.state?.filtersQuery || "";
    setLoading(true);

    const url = query ? `/api/annonces/?${query}` : "/api/annonces/";

    /*api
      .get(url)
      .then((res) => {
        setAnnonces(res.data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur annonces:", err);
        setLoading(false);
      });
  }, [location.state]);*/

    api.get(url)
      .then((res) => {
        // ✅ Avant : res.data était un tableau
        // ✅ Maintenant : res.data = { results: [...], warnings: [...] }
        setAnnonces(res.data.results || []);
        setFilterWarnings(res.data.warnings || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur annonces:", err);
        setLoading(false);
      });
    }, [location.state]);

  // ===== UI helpers POI =====
  const pmrLabel = (wheelchair) => {
    if (wheelchair === "yes") return { text: "Accessible PMR", icon: "✅" };
    if (wheelchair === "limited") return { text: "PMR limité", icon: "⚠️" };
    if (wheelchair === "no") return { text: "Non accessible PMR", icon: "❌" };
    return { text: "PMR non renseigné", icon: "ℹ️" };
  };

  const PoiCard = ({ p }) => {
    const pmr = pmrLabel(p.wheelchair);
    return (
      <div
        style={{
          border: "1px solid rgba(0,0,0,0.08)",
          borderRadius: "12px",
          padding: "12px",
          background: "#fff",
        }}
      >
        <div style={{ fontWeight: 800 }}>{p.name || "Sans nom"}</div>
        <div style={{ opacity: 0.85, fontSize: "0.92rem", marginTop: 2 }}>
        Type : {p.type || "-"}
        {p.mode ? ` · ${String(p.mode).toUpperCase()}` : ""}
        {p.line ? ` · Ligne ${p.line}` : ""}
        {" · "}
        {p.distance_m ?? "?"} m
      </div>
        {p.address && (
          <div style={{ opacity: 0.8, fontSize: "0.9rem", marginTop: 4 }}>{p.address}</div>
        )}
        <div style={{ marginTop: 6, fontSize: "0.92rem" }}>
          ♿ {pmr.icon} {pmr.text}
        </div>
      </div>
    );
  };

  const SectionPOI = ({ title, emoji, list, maxItems = 1 }) => {
    const safeList = Array.isArray(list) ? list : [];
    const label = `Top ${maxItems}`;

    return (
      <div style={{ marginTop: 14 }}>
        <div style={{ fontWeight: 900, marginBottom: 10 }}>
          {emoji} {title} ({label})
        </div>

        {poiLoading ? (
          <p style={{ opacity: 0.8 }}>Chargement…</p>
        ) : poiError ? (
          <p style={{ color: "#c0392b" }}>{poiError}</p>
        ) : safeList.length === 0 ? (
          <p style={{ opacity: 0.75 }}>Aucun résultat trouvé autour.</p>
        ) : (
          <div style={{ display: "grid", gap: "10px" }}>
            {safeList.slice(0, maxItems).map((p) => (
              <PoiCard key={`${p.category}-${p.osm_id}`} p={p} />
            ))}
          </div>
        )}
      </div>
    );
  };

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
            {filterWarnings.length > 0 && (
              <div className="ml-filter-warnings">
                ⚠️ Certains filtres n'ont pas été appliqués :
                <ul>
                  {filterWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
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

            <button
              className="ml-sort-button"
              data-testid="sort-select"
              onClick={() => setSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
              title={sortOrder === "newest" ? "Trier du plus ancien au plus récent" : "Trier du plus récent au plus ancien"}
            >
              <ArrowUpDown size={18} />
              <span>{sortOrder === "newest" ? "Plus récent" : "Plus ancien"}</span>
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
                    <div className="ml-annonce-img-container" data-testid="annonce-card">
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
          <Card className="ml-map-card" data-testid="unique-card">
            <div className="ml-map-header">
              <h3 className="ml-map-title">Carte des logements</h3>

              <button
                className="ml-expand-button"
                data-testid="expand-map-button"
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

            <div className="ml-map-container" ref={mapContainerRef} key={`map-${mapExpanded}`}>
              <Map
                position={getMapPosition()}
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
          <div className="ml-modal-with-map" data-testid="annonce-detail" onClick={(e) => e.stopPropagation()}>
            <button className="ml-modal-close" data-testid="detail-close" onClick={closeAnnonce}>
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
                  <span key={idx} className={"ml-slider-dot" + (idx === currentImageIndex ? " active" : "")} />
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

                  {(selectedAnnonce.created_at || selectedAnnonce.updated_at) && (
                    <div className="ml-detail-item">
                      <span className="ml-detail-label">📅 Date d'ajout</span>
                      <span className="ml-detail-value">
                        {new Date(selectedAnnonce.created_at || selectedAnnonce.updated_at).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                  )}
                </div>

                {/* ✅ AUTOUR DU LOGEMENT */}
                <div style={{ marginTop: 18 }}>
                  <h3 style={{ marginBottom: 10 }}>Autour du logement (PMR)</h3>

                  {/* ✅ 2 marchés */}
                  <SectionPOI title="Marchés / commerces" emoji="🛒" list={poiData?.markets} maxItems={2} />

                  {/* ✅ santé = 2 : pharmacie + hopital/cabinet */}
                  <SectionPOI title="Santé (pharmacie + hôpital/cabinet)" emoji="🏥" list={poiData?.health} maxItems={2} />

                  {/* ✅ transport = 1 seul par catégorie */}
                  <div style={{ marginTop: 14 }}>
                    <div style={{ fontWeight: 900, marginBottom: 10 }}>🚍 Transport (le plus proche et accessible)</div>
                    <SectionPOI title="Métro" emoji="🚇" list={poiData?.transport?.metro} maxItems={1} />
                    <SectionPOI title="RER / Train" emoji="🚆" list={poiData?.transport?.rer} maxItems={1} />
                    <SectionPOI title="Bus" emoji="🚌" list={poiData?.transport?.bus} maxItems={1} />
                  </div>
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
                      pois={bestPOIsForMap}   // ✅ 3 points: bleu/rouge/jaune
                      zoom={15}
                      isSmallMap={true}
                      onMarkerClick={() => {}}
                      isModalOpen={true}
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
