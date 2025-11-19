import {
  Building,
  Filter,
  Home,
  LogOut,
  Mail,
  MapPin,
  Search,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../auth";
import "../styles/Home.css";

// Composant Card
function Card({ children, className = "" }) {
  return <div className={`card ${className}`}>{children}</div>;
}

// Composant Button
function Button({ children, variant = "primary", ...props }) {
  return (
    <button className={`btn btn-${variant}`} {...props}>
      {children}
    </button>
  );
}

const HomePage = () => {
  const [annonces, setAnnonces] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthorized, logout } = useAuth();

  useEffect(() => {
    console.log("Tentative de chargement des annonces...");

    fetch(`http://localhost:8000/api/annonces/`)
      .then((res) => {
        console.log("Réponse reçue:", res);
        return res.json();
      })
      .then((data) => {
        console.log("Données reçues:", data);
        setAnnonces(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur de chargement des annonces:", err);
        setLoading(false);
      });
  }, []);

  const handleLogout = () => {
    logout();
  };

  const handleProfile = () => {
    window.location.href = "/profil";
  };

  const handleContact = () => {
    window.location.href = "/contact";
  };

  const getUniqueCities = () => {
    return new Set(annonces.map((a) => a.ville)).size;
  };

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <div className="logo-section">
            <div className="logo-container">
              <img
                src="/synergie-logo.png"
                alt="Logo Synergie"
                className="logo-image"
                onError={(e) => {
                  // Fallback si l'image ne charge pas
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "flex";
                }}
              />
              <div className="logo-fallback">S</div>
            </div>
            <h1 className="logo-text">Synergie</h1>
          </div>

          <nav className="nav-menu">
            <Button
              variant="outline"
              className="nav-btn"
              onClick={() => (window.location.href = "/")}
            >
              <Home className="icon-sm" />
              <span>Home</span>
            </Button>
            <Button variant="outline" className="nav-btn">
              <Building className="icon-sm" />
              <span>Logement</span>
            </Button>

            {/* Bouton Contact ajouté ici */}
            <Button
              variant="outline"
              className="nav-btn"
              onClick={handleContact}
            >
              <Mail className="icon-sm" />
              <span>Contact</span>
            </Button>

            {isAuthorized ? (
              <>
                <Button
                  variant="outline"
                  className="nav-btn"
                  onClick={handleProfile}
                >
                  <User className="icon-sm" />
                  <span>Mon profil</span>
                </Button>
                <Button
                  variant="outline"
                  className="nav-btn"
                  onClick={handleLogout}
                >
                  <LogOut className="icon-sm" />
                  <span>Log out</span>
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                className="nav-btn"
                onClick={() => (window.location.href = "/login")}
              >
                <User className="icon-sm" />
                <span>Se connecter</span>
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main className="main-content">
        <div className="content-layout">
          {/* Section gauche - Liste des logements */}
          <div className="listings-panel">
            <div className="panel-header">
              <h2 className="section-title">Liste des logements</h2>
              <div className="listings-count">
                {annonces.length} logements disponibles
              </div>
            </div>

            {/* Barre de recherche et filtres */}
            <div className="search-section">
              <div className="search-bar">
                <Search className="search-icon" />
                <input
                  type="text"
                  placeholder="Rechercher un logement..."
                  className="search-input"
                />
              </div>
              <Button variant="outline" className="filter-btn">
                <Filter className="icon-sm" />
                Filtres
              </Button>
            </div>

            {/* Liste des logements */}
            <div className="listings-container">
              {loading ? (
                <div className="loading-state">
                  <div className="loading-spinner"></div>
                  <p>Chargement des annonces...</p>
                </div>
              ) : annonces.length > 0 ? (
                annonces.map((annonce) => (
                  <Card key={annonce.id} className="listing-card">
                    <div>
                      <h3 className="listing-title">{annonce.titre}</h3>
                      <div className="listing-location">
                        <MapPin className="icon-sm" />
                        <span>
                          {annonce.ville}{" "}
                          {annonce.adresse && `- ${annonce.adresse}`}
                        </span>
                      </div>
                      <div className="listing-features">
                        <span className="feature">
                          {annonce.pieces || 3} pièces
                        </span>
                        <span className="feature">
                          {annonce.surface || 70}m²
                        </span>
                        {annonce.adverse && (
                          <span className="feature">⭐ {annonce.adverse}</span>
                        )}
                      </div>
                      <div className="listing-footer">
                        <div className="price-section">
                          <span className="price">{annonce.prix} €</span>
                          <span className="price-period">/ mois</span>
                        </div>
                        <Button className="details-btn">Voir détails</Button>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <Card className="empty-state">
                  <div className="empty-icon">🏠</div>
                  <p className="empty-text">
                    Aucune annonce disponible pour le moment.
                  </p>
                </Card>
              )}
            </div>
          </div>

          {/* Section droite - Carte */}
          <div className="map-panel">
            <Card className="map-card">
              <div className="map-header">
                <h3 className="map-title">Carte interactive</h3>
                <span className="map-badge">Carte de la liste</span>
              </div>
              <div className="map-container">
                <div className="map-placeholder">
                  <MapPin className="map-icon" />
                  <p className="map-placeholder-title">Carte à intégrer ici</p>
                  <p className="map-placeholder-subtitle">
                    Localisation des logements
                  </p>
                  <div className="map-stats">
                    <span className="stat stat-logements">
                      {annonces.length} logements
                    </span>
                    <span className="stat stat-villes">
                      {getUniqueCities()} villes
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default HomePage;
