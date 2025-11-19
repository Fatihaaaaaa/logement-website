import {
  Building,
  Filter,
  Home,
  LogOut,
  MapPin,
  Search,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../auth";

// Composant Card avec styles inline
function Card({ children, className = "" }) {
  return (
    <div
      className={className}
      style={{
        backgroundColor: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        boxShadow:
          "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
        padding: "1.25rem",
      }}
    >
      {children}
    </div>
  );
}

// Composant Button CORRIGÉ - suppression du className inutilisé
function Button({ children, variant = "primary", ...props }) {
  const baseStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.5rem",
    padding: "0.5rem 1rem",
    borderRadius: "8px",
    fontWeight: "500",
    fontSize: "0.875rem",
    cursor: "pointer",
    transition: "all 0.2s",
    border: "1px solid transparent",
    textDecoration: "none",
  };

  const variants = {
    primary: {
      backgroundColor: "#2563eb",
      color: "white",
      borderColor: "#2563eb",
    },
    outline: {
      backgroundColor: "transparent",
      color: "#111827",
      borderColor: "#e5e7eb",
    },
  };

  const style = {
    ...baseStyle,
    ...variants[variant],
    ...props.style,
  };

  return (
    <button style={style} {...props}>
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

  // Données simulées pour les démos
  const demoAnnonces = [
    { id: 1, titre: "Appartement lumineux", ville: "Paris", prix: 1200 },
    { id: 2, titre: "Studio moderne", ville: "Lyon", prix: 800 },
    { id: 3, titre: "Maison avec jardin", ville: "Marseille", prix: 1500 },
  ];

  const displayAnnonces = annonces.length > 0 ? annonces : demoAnnonces;

  // Styles inline pour tout le composant
  const styles = {
    appContainer: {
      minHeight: "100vh",
      backgroundColor: "#ffffff",
    },
    header: {
      backgroundColor: "#ffffff",
      borderBottom: "1px solid #e5e7eb",
      position: "sticky",
      top: 0,
      zIndex: 100,
    },
    headerContent: {
      maxWidth: "1200px",
      margin: "0 auto",
      padding: "1rem 1.5rem",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    },
    logoSection: {
      display: "flex",
      alignItems: "center",
      gap: "0.75rem",
    },
    logoContainer: {
      width: "2.5rem",
      height: "2.5rem",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    logoImage: {
      width: "2rem",
      height: "2rem",
      objectFit: "contain",
    },
    logoText: {
      fontSize: "1.25rem",
      fontWeight: "700",
      color: "#111827",
    },
    navMenu: {
      display: "flex",
      gap: "0.5rem",
    },
    navBtn: {
      padding: "0.5rem 0.75rem",
      fontSize: "0.8rem",
    },
    mainContent: {
      maxWidth: "1200px",
      margin: "0 auto",
      padding: "2rem 1.5rem",
    },
    contentLayout: {
      display: "grid",
      gridTemplateColumns: "1fr 1.5fr",
      gap: "2rem",
      alignItems: "start",
    },
    panelHeader: {
      marginBottom: "1.5rem",
    },
    sectionTitle: {
      fontSize: "1.5rem",
      fontWeight: "700",
      color: "#111827",
      marginBottom: "0.5rem",
    },
    listingsCount: {
      backgroundColor: "#2563eb",
      color: "white",
      padding: "0.25rem 0.75rem",
      borderRadius: "1rem",
      fontSize: "0.875rem",
      fontWeight: "500",
      display: "inline-block",
    },
    searchSection: {
      display: "flex",
      gap: "0.75rem",
      marginBottom: "1.5rem",
    },
    searchBar: {
      flex: 1,
      position: "relative",
      display: "flex",
      alignItems: "center",
    },
    searchInput: {
      width: "100%",
      padding: "0.75rem 0.75rem 0.75rem 2.5rem",
      border: "1px solid #e5e7eb",
      borderRadius: "8px",
      fontSize: "0.875rem",
      backgroundColor: "#ffffff",
    },
    iconSm: {
      width: "1rem",
      height: "1rem",
      flexShrink: 0,
    },
    listingCard: {
      marginBottom: "1rem",
      transition: "box-shadow 0.2s",
    },
    listingTitle: {
      fontSize: "1.125rem",
      fontWeight: "600",
      color: "#111827",
      marginBottom: "0.5rem",
    },
    listingLocation: {
      display: "flex",
      alignItems: "center",
      gap: "0.5rem",
      color: "#6b7280",
      fontSize: "0.875rem",
      marginBottom: "0.75rem",
    },
    listingFeatures: {
      display: "flex",
      gap: "0.5rem",
      marginBottom: "1rem",
      flexWrap: "wrap",
    },
    feature: {
      backgroundColor: "#f9fafb",
      color: "#6b7280",
      padding: "0.25rem 0.5rem",
      borderRadius: "0.375rem",
      fontSize: "0.75rem",
      fontWeight: "500",
    },
    listingFooter: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
    },
    priceSection: {
      display: "flex",
      alignItems: "baseline",
      gap: "0.25rem",
    },
    price: {
      fontSize: "1.25rem",
      fontWeight: "700",
      color: "#2563eb",
    },
    pricePeriod: {
      fontSize: "0.875rem",
      color: "#6b7280",
    },
    mapCard: {
      height: "calc(100vh - 8rem)",
      minHeight: "600px",
      display: "flex",
      flexDirection: "column",
    },
    mapHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "1.25rem",
      borderBottom: "1px solid #e5e7eb",
    },
    mapTitle: {
      fontSize: "1.125rem",
      fontWeight: "600",
      color: "#111827",
    },
    mapBadge: {
      backgroundColor: "#f9fafb",
      color: "#6b7280",
      padding: "0.25rem 0.75rem",
      borderRadius: "1rem",
      fontSize: "0.75rem",
      fontWeight: "500",
    },
    mapContainer: {
      flex: 1,
      backgroundColor: "#f9fafb",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "2rem",
    },
    mapIcon: {
      width: "3rem",
      height: "3rem",
      color: "#2563eb",
      marginBottom: "1rem",
      opacity: "0.7",
    },
    mapPlaceholderTitle: {
      fontSize: "1.125rem",
      fontWeight: "600",
      marginBottom: "0.5rem",
      color: "#111827",
    },
    mapPlaceholderSubtitle: {
      fontSize: "0.875rem",
      marginBottom: "1.5rem",
      color: "#6b7280",
    },
    mapStats: {
      display: "flex",
      gap: "0.75rem",
    },
    stat: {
      backgroundColor: "#ffffff",
      color: "#111827",
      padding: "0.5rem 1rem",
      borderRadius: "8px",
      fontSize: "0.875rem",
      fontWeight: "500",
      border: "1px solid #e5e7eb",
    },
    loadingState: {
      textAlign: "center",
      padding: "3rem 1rem",
      color: "#6b7280",
    },
    loadingSpinner: {
      width: "2rem",
      height: "2rem",
      border: "2px solid #e5e7eb",
      borderTop: "2px solid #2563eb",
      borderRadius: "50%",
      animation: "spin 1s linear infinite",
      margin: "0 auto 1rem",
    },
  };

  return (
    <div style={styles.appContainer}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <div style={styles.logoSection}>
            <div style={styles.logoContainer}>
              <img
                src="/synergie-logo.png"
                alt="Logo Synergie"
                style={{
                  ...styles.logoImage,
                  filter: "brightness(0)", // Ajout de cette ligne pour rendre le logo noir
                }}
                onError={(e) => {
                  // Fallback si l'image ne charge pas
                  e.target.style.display = "none";
                  e.target.nextSibling.style.display = "flex";
                }}
              />
              <div
                style={{
                  display: "none",
                  width: "2rem",
                  height: "2rem",
                  backgroundColor: "#2563eb",
                  borderRadius: "6px",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  fontWeight: "bold",
                  fontSize: "0.9rem",
                }}
              >
                S
              </div>
            </div>
            <h1 style={styles.logoText}>Synergie</h1>
          </div>

          <nav style={styles.navMenu}>
            <Button
              variant="outline"
              style={styles.navBtn}
              onClick={() => (window.location.href = "/")}
            >
              <Home style={styles.iconSm} />
              <span>Home</span>
            </Button>
            <Button variant="outline" style={styles.navBtn}>
              <Building style={styles.iconSm} />
              <span>Logement</span>
            </Button>

            {isAuthorized ? (
              <>
                <Button
                  variant="outline"
                  style={styles.navBtn}
                  onClick={handleProfile}
                >
                  <User style={styles.iconSm} />
                  <span>Mon profil</span>
                </Button>
                <Button
                  variant="outline"
                  style={styles.navBtn}
                  onClick={handleLogout}
                >
                  <LogOut style={styles.iconSm} />
                  <span>Log out</span>
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                style={styles.navBtn}
                onClick={() => (window.location.href = "/login")}
              >
                <User style={styles.iconSm} />
                <span>Se connecter</span>
              </Button>
            )}
          </nav>
        </div>
      </header>

      <main style={styles.mainContent}>
        <div style={styles.contentLayout}>
          {/* Section gauche - Liste des logements */}
          <div>
            <div style={styles.panelHeader}>
              <h2 style={styles.sectionTitle}>Liste des logements</h2>
              <div style={styles.listingsCount}>
                {displayAnnonces.length} logements disponibles
              </div>
            </div>

            {/* Barre de recherche et filtres */}
            <div style={styles.searchSection}>
              <div style={styles.searchBar}>
                <Search
                  style={{
                    ...styles.iconSm,
                    position: "absolute",
                    left: "0.75rem",
                  }}
                />
                <input
                  type="text"
                  placeholder="Rechercher un logement..."
                  style={styles.searchInput}
                />
              </div>
              <Button variant="outline" style={{ whiteSpace: "nowrap" }}>
                <Filter style={styles.iconSm} />
                Filtres
              </Button>
            </div>

            {/* Liste des logements */}
            <div>
              {loading ? (
                <div style={styles.loadingState}>
                  <div style={styles.loadingSpinner}></div>
                  <p>Chargement des annonces...</p>
                </div>
              ) : (
                displayAnnonces.map((annonce) => (
                  <Card key={annonce.id} style={styles.listingCard}>
                    <div>
                      <h3 style={styles.listingTitle}>{annonce.titre}</h3>
                      <div style={styles.listingLocation}>
                        <MapPin style={styles.iconSm} />
                        <span>{annonce.ville}</span>
                      </div>
                      <div style={styles.listingFeatures}>
                        <span style={styles.feature}>3 pièces</span>
                        <span style={styles.feature}>70m²</span>
                        <span style={styles.feature}>Balcon</span>
                      </div>
                      <div style={styles.listingFooter}>
                        <div style={styles.priceSection}>
                          <span style={styles.price}>{annonce.prix} €</span>
                          <span style={styles.pricePeriod}>/ mois</span>
                        </div>
                        <Button
                          style={{
                            padding: "0.5rem 1rem",
                            fontSize: "0.875rem",
                          }}
                        >
                          Voir détails
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Section droite - Carte */}
          <div style={{ position: "sticky", top: "2rem" }}>
            <Card style={styles.mapCard}>
              <div style={styles.mapHeader}>
                <h3 style={styles.mapTitle}>Carte interactive</h3>
                <span style={styles.mapBadge}>Carte de la liste</span>
              </div>
              <div style={styles.mapContainer}>
                <MapPin style={styles.mapIcon} />
                <p style={styles.mapPlaceholderTitle}>Carte à intégrer ici</p>
                <p style={styles.mapPlaceholderSubtitle}>
                  Localisation des logements
                </p>
                <div style={styles.mapStats}>
                  <span style={styles.stat}>
                    {displayAnnonces.length} logements
                  </span>
                  <span style={styles.stat}>
                    {new Set(displayAnnonces.map((a) => a.ville)).size} villes
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </main>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  );
};

export default HomePage;
