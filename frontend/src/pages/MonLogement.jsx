import {
  Filter,
  MapPin,
  Search
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import "../styles/MonLogement.css"; // tu vas le créer ensuite

import { Navigate } from "react-router-dom";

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
  const { isAuthorized } = useAuth();

  // 🛑 Redirection si pas connecté
  if (!isAuthorized) {
    return <Navigate to="/login" replace />;
  }

  useEffect(() => {
    fetch(`http://localhost:8000/api/annonces/`)
      .then((res) => res.json())
      .then((data) => {
        setAnnonces(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const getUniqueCities = () => {
    return new Set(annonces.map((a) => a.ville)).size;
  };

  return (
    <div className="ml-container">

      <div className="ml-layout">

        {/* LISTE DES LOGEMENTS */}
        <div className="ml-list-panel">

          <div className="ml-header">
            <h2 className="ml-title">Liste des logements</h2>
            <div className="ml-counter">{annonces.length} logements disponibles</div>
          </div>

          {/* Recherche */}
          <div className="ml-search">
            <div className="ml-search-bar">
              <Search className="ml-icon" />
              <input
                type="text"
                placeholder="Rechercher un logement..."
                className="ml-search-input"
              />
            </div>
            <Button variant="outline" className="ml-filter-btn">
              <Filter className="ml-icon-sm" />
              Filtres
            </Button>
          </div>

          {/* Résultats */}
          <div className="ml-list-container">
            {loading ? (
              <div className="ml-loading">
                <div className="ml-spinner"></div>
                Chargement...
              </div>
            ) : annonces.length > 0 ? (
              annonces.map((annonce) => (
                <Card key={annonce.id} className="ml-list-item">
                  <h3 className="ml-item-title">{annonce.titre}</h3>

                  <div className="ml-location">
                    <MapPin className="ml-icon-sm" />
                    {annonce.ville}
                  </div>

                  <div className="ml-features">
                    <span>{annonce.surface || 50} m²</span>
                    <span>{annonce.pieces || 3} pièces</span>
                  </div>

                  <div className="ml-footer">
                    <span className="ml-price">{annonce.prix} € / mois</span>
                    <Button>Voir détails</Button>
                  </div>
                </Card>
              ))
            ) : (
              <p>Aucune annonce trouvée.</p>
            )}
          </div>

        </div>

        {/* CARTE */}
        <div className="ml-map-panel">
          <Card className="ml-map-card">
            <h3 className="ml-map-title">Carte</h3>

            <div className="ml-map-placeholder">
              <MapPin className="ml-map-icon" />
              <p>Carte à venir</p>
              <div className="ml-stats">
                <span>{annonces.length} logements</span>
                <span>{getUniqueCities()} villes</span>
              </div>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
};

export default MonLogement;
