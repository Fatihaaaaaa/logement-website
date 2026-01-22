import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Filters.css";

const Filters = ({ onClose }) => {
  const [ville, setVille] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [surfaceMin, setSurfaceMin] = useState("");
  const [surfaceMax, setSurfaceMax] = useState("");
  const [pieces, setPieces] = useState("");

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    const params = new URLSearchParams();

    if (ville) params.set("ville", ville);
    if (priceMin) params.set("prix_min", priceMin);
    if (priceMax) params.set("prix_max", priceMax);
    if (surfaceMin) params.set("surface_min", surfaceMin);
    if (surfaceMax) params.set("surface_max", surfaceMax);
    if (pieces) params.set("pieces", pieces);

    const query = params.toString();

    // ✅ On navigue vers la home, MonLogement va appeler /api/annonces/?query
    navigate("/", { state: { filtersQuery: query } });
    onClose?.();
  };

  const handleClearFilters = () => {
    setVille("");
    setPriceMin("");
    setPriceMax("");
    setSurfaceMin("");
    setSurfaceMax("");
    setPieces("");

    // Option: recharger tout de suite la liste complète
    navigate("/", { state: { filtersQuery: "" } });
    onClose?.();
  };

  return (
    <div className="filters-form-container">
      <button className="filters-close-button" onClick={onClose}>
        ✖
      </button>

      <form className="filters-form" onSubmit={handleSubmit}>
        <h2>Filtres de recherche</h2>

        <div className="filters-form-group">
          <label>Ville</label>
          <input
            value={ville}
            onChange={(e) => setVille(e.target.value)}
            placeholder="Ex: Paris, Lyon, Marseille..."
          />
        </div>

        <div className="filters-form-group">
          <label>Prix (€ / mois)</label>
          <div className="filters-range-inputs">
            <input
              type="number"
              placeholder="Prix min"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              min="0"
            />
            <span className="filters-range-separator"></span>
            <input
              type="number"
              placeholder="Prix max"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              min="0"
            />
          </div>
        </div>

        <div className="filters-form-group">
          <label>Surface (m²)</label>
          <div className="filters-range-inputs">
            <input
              type="number"
              placeholder="Surface min"
              value={surfaceMin}
              onChange={(e) => setSurfaceMin(e.target.value)}
              min="0"
            />
            <span className="filters-range-separator"></span>
            <input
              type="number"
              placeholder="Surface max"
              value={surfaceMax}
              onChange={(e) => setSurfaceMax(e.target.value)}
              min="0"
            />
          </div>
        </div>

        <div className="filters-form-group">
          <label>Nombre de pièces</label>
          <input
            type="number"
            placeholder="Ex: 2, 3, 4..."
            value={pieces}
            onChange={(e) => setPieces(e.target.value)}
            min="1"
          />
        </div>

        <button type="submit" className="filters-submit-button">
          🔍 Appliquer les filtres
        </button>

        <button type="button" className="filters-clear-button" onClick={handleClearFilters}>
          🗑️ Effacer les filtres
        </button>
      </form>
    </div>
  );
};

export default Filters;
