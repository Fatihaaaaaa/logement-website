import { Filter, MapPin, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import Map from "../components/Map";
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
  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const { isAuthorized } = useAuth();

  // Modal "Voir plus"
  const [selectedAnnonce, setSelectedAnnonce] = useState(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Filtrer les annonces basé sur la recherche
  const filteredAnnonces = annonces.filter(
    (annonce) =>
      annonce.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      annonce.ville?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      annonce.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Fonction pour obtenir les images d'une annonce
  const getAnnonceImages = (annonce) => {
    if (!annonce) return [];

    // Utilise directement les images de l'annonce
    if (annonce.images && annonce.images.length > 0) {
      return annonce.images;
    }

    // Fallback simple si pas d'images
    return ["https://picsum.photos/400/300?random=default&house"];
  };

  const getUniqueCities = () => {
    const cities = filteredAnnonces
      .map((annonce) => annonce.ville)
      .filter(Boolean);
    return [...new Set(cities)].length;
  };

  const getMapPosition = () => {
    if (filteredAnnonces.length === 0) {
      return [46.603354, 1.888334]; // Centre de la France
    }

    // Filtrer les annonces avec des coordonnées valides
    const annoncesWithCoords = filteredAnnonces.filter(
      (annonce) => annonce.latitude && annonce.longitude
    );

    if (annoncesWithCoords.length === 0) {
      return [46.603354, 1.888334];
    }

    const avgLat =
      annoncesWithCoords.reduce((sum, annonce) => sum + annonce.latitude, 0) /
      annoncesWithCoords.length;
    const avgLng =
      annoncesWithCoords.reduce((sum, annonce) => sum + annonce.longitude, 0) /
      annoncesWithCoords.length;

    return [avgLat, avgLng];
  };

  const openAnnonce = (annonce) => {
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

  useEffect(() => {
    const fetchAnnonces = async () => {
      try {
        setLoading(true);

        console.log("🌐 Fetching data from Django API...");

        const response = await fetch("http://localhost:8000/api/annonces/");

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        console.log("📥 Données reçues de l'API:", data);

        setAnnonces(data);
      } catch (err) {
        console.error("❌ Erreur lors du fetch:", err);
        setAnnonces([]);
      } finally {
        setLoading(false);
      }
    };

    fetchAnnonces();
  }, []);

  if (!isAuthorized) return <Navigate to="/login" replace />;

  return (
    <div className="ml-container">
      <div className="ml-layout">
        {/* PANEL GAUCHE */}
        <div className="ml-list-panel">
          <div className="ml-header">
            <h2 className="ml-title">Liste des logements</h2>
            <div className="ml-counter">
              {filteredAnnonces.length} logements disponibles
            </div>
          </div>

          {/* SEARCH */}
          <div className="ml-search">
            <div className="ml-search-bar">
              <Search className="ml-icon" />
              <input
                type="text"
                placeholder="Rechercher un logement..."
                className="ml-search-input"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Button variant="outline" className="ml-filter-btn">
              <Filter className="ml-icon-sm" />
              Filtres
            </Button>
          </div>

          {/* GRID DES LOGEMENTS */}
          <div className="ml-grid">
            {loading ? (
              <div className="ml-loading">
                <div className="ml-spinner"></div> Chargement...
              </div>
            ) : filteredAnnonces.length > 0 ? (
              filteredAnnonces.map((annonce) => {
                const images = getAnnonceImages(annonce);

                return (
                  <Card key={annonce.id} className="ml-annonce-card">
                    {/* IMAGE EN HAUT */}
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

                    {/* CONTENU */}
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
                      <Button onClick={() => openAnnonce(annonce)}>
                        Voir plus
                      </Button>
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

        {/* PANEL DROIT (CARTE) */}
        <div className="ml-map-panel">
          <Card className="ml-map-card">
            <h3 className="ml-map-title">Carte des logements</h3>
            <div className="ml-map-container">
              <Map position={getMapPosition()} annonces={filteredAnnonces} />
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
          <div className="ml-modal" onClick={(e) => e.stopPropagation()}>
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
                      e.target.src =
                        "https://picsum.photos/600/400?random=modal";
                    }}
                  />
                </div>

                <button className="ml-modal-slider-btn" onClick={nextImage}>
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
            </div>

            <div className="ml-modal-right">
              <h3>Détails du logement</h3>
              <p>{selectedAnnonce.description}</p>

              <div className="ml-modal-infos">
                <p>
                  <strong>Ville :</strong> {selectedAnnonce.ville}
                </p>
                <p>
                  <strong>Adresse :</strong>{" "}
                  {selectedAnnonce.adresse || "Non spécifiée"}
                </p>
                <p>
                  <strong>Surface :</strong> {selectedAnnonce.surface} m²
                </p>
                <p>
                  <strong>Pièces :</strong> {selectedAnnonce.pieces}
                </p>
                <p>
                  <strong>Prix :</strong> {selectedAnnonce.prix} € / mois
                </p>
                {selectedAnnonce.time && (
                  <p>
                    <strong>Temps de transport :</strong> {selectedAnnonce.time}{" "}
                    min
                  </p>
                )}
                {selectedAnnonce.adverse && (
                  <p>
                    <strong>Note :</strong> {selectedAnnonce.adverse}/5
                  </p>
                )}
              </div>

              <div className="ml-modal-map">
                <h4>Localisation</h4>
                <div className="ml-modal-map-container">
                  <Map
                    position={[
                      selectedAnnonce.latitude || 48.8566,
                      selectedAnnonce.longitude || 2.3522,
                    ]}
                    annonces={[selectedAnnonce]}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MonLogement;
