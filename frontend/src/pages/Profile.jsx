import React, { useEffect, useMemo, useState } from "react";
import { MapPin, RefreshCw, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import api from "../api";
import "../styles/Profile.css";

const LOCAL_FAVORITES_KEY = "favoriteAnnonces"; // même clé que MonLogement (ancien local)
const PLACEHOLDER_IMG = "https://picsum.photos/800/500?random=fav";

const normalizeFavorites = (data) => {
  // backend: [{ annonce: {...} }, ...]
  // local:   [{...annonce}, ...]
  if (!Array.isArray(data)) return [];
  return data
    .map((item) => (item?.annonce ? item.annonce : item))
    .filter((a) => a && a.id);
};

const getAnnonceThumb = (annonce) => {
  const imgs = annonce?.images;
  if (Array.isArray(imgs) && imgs.length > 0 && typeof imgs[0] === "string") return imgs[0];
  return PLACEHOLDER_IMG;
};

const Profile = () => {
  const navigate = useNavigate();
  const { user, updateUser, isAuthorized } = useAuth();

  const [editInfos, setEditInfos] = useState(false);

  const [profileData, setProfileData] = useState({
    email: "",
    username: "",
    phone: "",
    pmr: true,
  });

  const [avatarPreview, setAvatarPreview] = useState(null);

  // Favoris
  const [favorites, setFavorites] = useState([]);
  const [favLoading, setFavLoading] = useState(true);
  const [favSource, setFavSource] = useState("api"); // "api" | "local"

  const accountCreationDate = useMemo(() => {
    if (user?.date_created) {
      return new Date(user.date_created).toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    return null;
  }, [user]);

  // Base depuis backend (email + username)
  useEffect(() => {
    setProfileData((prev) => ({
      ...prev,
      email: user?.email || "",
      username: user?.username || "",
    }));
  }, [user]);

  // Extras local (phone, pmr)
  useEffect(() => {
    const saved = localStorage.getItem("userProfileExtras");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      setProfileData((prev) => ({
        ...prev,
        phone: parsed.phone ?? prev.phone,
        pmr: parsed.pmr ?? prev.pmr,
      }));
    } catch {
      // ignore
    }
  }, []);

  // Avatar local
  useEffect(() => {
    const savedAvatar = localStorage.getItem("userAvatar");
    if (savedAvatar) setAvatarPreview(savedAvatar);
  }, []);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result; // data:image/...;base64,...
      setAvatarPreview(base64);
      localStorage.setItem("userAvatar", base64);
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (field, value) => {
    setProfileData((prev) => ({ ...prev, [field]: value }));
  };

  const loadFavoritesFromLocal = () => {
    try {
      const raw = localStorage.getItem(LOCAL_FAVORITES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const normalized = normalizeFavorites(parsed);
      setFavorites(normalized);
      setFavSource("local");
    } catch {
      setFavorites([]);
      setFavSource("local");
    }
  };

  const loadFavorites = async () => {
    setFavLoading(true);

    // si pas connecté: fallback local (sinon profil inaccessible normalement, mais safe)
    if (!isAuthorized) {
      loadFavoritesFromLocal();
      setFavLoading(false);
      return;
    }

    try {
      const res = await api.get("/api/favorites/");
      const normalized = normalizeFavorites(res.data);

      if (normalized.length === 0) {
        // évite “ça dit ajouté mais je vois rien”
        loadFavoritesFromLocal();
      } else {
        setFavorites(normalized);
        setFavSource("api");
      }
    } catch (e) {
      console.error("Erreur chargement favoris:", e);
      loadFavoritesFromLocal();
    } finally {
      setFavLoading(false);
    }
  };

  useEffect(() => {
    loadFavorites();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthorized]);

  const removeFavorite = async (annonceId) => {
    if (!annonceId) return;

    // local remove
    if (favSource === "local") {
      const next = favorites.filter((a) => a.id !== annonceId);
      setFavorites(next);
      localStorage.setItem(LOCAL_FAVORITES_KEY, JSON.stringify(next));
      return;
    }

    // api remove
    try {
      await api.delete(`/api/favorites/${annonceId}/`);
      setFavorites((prev) => prev.filter((a) => a.id !== annonceId));
    } catch (e) {
      console.error("Erreur suppression favoris:", e);
      alert("❌ Impossible de retirer des favoris.");
    }
  };

  const saveInfos = async () => {
    try {
      const cleanUsername = (profileData.username || "").trim().replace(/\s+/g, "_");
      if (!cleanUsername) {
        alert("❌ Nom d'utilisateur vide.");
        return;
      }

      // update username backend
      const res = await api.patch("/api/user/", { username: cleanUsername });
      updateUser?.(res.data);

      // extras local
      localStorage.setItem(
        "userProfileExtras",
        JSON.stringify({ phone: profileData.phone, pmr: profileData.pmr })
      );

      setEditInfos(false);
      alert("✅ Sauvegardé !");
    } catch (e) {
      console.error("Erreur save profil:", e?.response?.data || e);
      alert("❌ Erreur de sauvegarde (username invalide ou token).");
    }
  };

  return (
    <div className="profile-wrap">
      <div className="profile-page">
        <button className="back-btn" onClick={() => navigate(-1)}>
          ← Retour
        </button>

        {/* Header */}
        <div className="profile-header">
          <div className="profile-avatar-wrapper">
            {avatarPreview ? (
              <img src={avatarPreview} className="profile-avatar-img" alt="Avatar" />
            ) : (
              <div className="profile-avatar-placeholder">
                {profileData.username?.[0]?.toUpperCase() || "U"}
              </div>
            )}
          </div>

          <div className="profile-header-text">
            <h1>{profileData.username || "Mon profil"}</h1>
            <p>Mon Profil</p>
          </div>
        </div>

        {/* MODE AFFICHAGE */}
        {!editInfos && (
          <div className="profile-content">
            {/* Infos */}
            <section className="profile-card">
              <div className="profile-card-header">
                <h2>Informations</h2>
                <button className="ghost-btn" onClick={() => setEditInfos(true)}>
                  Modifier
                </button>
              </div>

              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <span className="profile-label">Email</span>
                  <span className="profile-value">{profileData.email || "-"}</span>
                </div>

                <div className="profile-info-item">
                  <span className="profile-label">Nom d'utilisateur</span>
                  <span className="profile-value">{profileData.username || "-"}</span>
                </div>

                <div className="profile-info-item">
                  <span className="profile-label">Téléphone</span>
                  <span className="profile-value">{profileData.phone || "Non renseigné"}</span>
                </div>

                <div className="profile-info-item">
                  <span className="profile-label">PMR</span>
                  <span className="profile-value">{profileData.pmr ? "Oui" : "Non"}</span>
                </div>
              </div>

              {accountCreationDate && (
                <p className="profile-creation-date">
                  Compte créé le <span>{accountCreationDate}</span>
                </p>
              )}
            </section>

            {/* Favoris */}
            <section className="profile-card">
              <div className="profile-card-header">
                <div className="profile-fav-header-left">
                  <h2>Mes favoris</h2>
                  <span className="profile-fav-badge">
                    {favorites.length} logement{favorites.length > 1 ? "s" : ""}
                  </span>
                </div>

                <button className="ghost-btn" onClick={loadFavorites} title="Rafraîchir">
                  <RefreshCw size={16} />
                  Rafraîchir
                </button>
              </div>

              {favLoading ? (
                <p className="muted">Chargement…</p>
              ) : favorites.length === 0 ? (
                <p className="muted">
                  Aucun favori pour le moment. Va sur une annonce puis “Ajouter aux favoris”.
                </p>
              ) : (
                <div className="fav-grid">
                  {favorites.map((annonce) => (
                    <div key={annonce.id} className="fav-card" data-testid="favori-item">
                      <div className="fav-img-container">
                        <img
                          src={getAnnonceThumb(annonce)}
                          alt={annonce.titre}
                          className="fav-img"
                          onError={(e) => {
                            e.currentTarget.src = PLACEHOLDER_IMG;
                          }}
                        />
                      </div>

                      <div className="fav-body">
                        <h3 className="fav-title">{annonce.titre}</h3>

                        <div className="fav-location">
                          <MapPin size={16} />
                          <span>{annonce.ville}</span>
                        </div>

                        <div className="fav-features">
                          <span>{annonce.surface} m²</span>
                          <span>{annonce.pieces} pièces</span>
                        </div>

                        <div className="fav-footer">
                          <span className="fav-price">{annonce.prix} € / mois</span>

                          <button
                            className="ghost-btn fav-remove"
                            onClick={() => removeFavorite(annonce.id)}
                            title="Retirer des favoris"
                          >
                            <Trash2 size={16} />
                            Retirer
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {!favLoading && favSource === "local" && (
                <p className="muted tiny" style={{ marginTop: "12px" }}>
                  (Affichage depuis tes favoris locaux, pas depuis l’API.)
                </p>
              )}
            </section>
          </div>
        )}

        {/* MODE EDIT */}
        {editInfos && (
          <div className="profile-edit">
            <h2 className="edit-title">Modifier mes informations</h2>

            <div className="profile-edit-grid">
              <div className="edit-left">
                <div className="profile-avatar-wrapper large">
                  {avatarPreview ? (
                    <img src={avatarPreview} className="profile-avatar-img" alt="Avatar" />
                  ) : (
                    <div className="profile-avatar-placeholder large">
                      {profileData.username?.[0]?.toUpperCase() || "U"}
                    </div>
                  )}
                </div>

                <label className="upload-label">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="upload-input"
                  />
                  📸 Charger une photo
                </label>

                <div className="pmr-toggle">
                  <span>PMR :</span>
                  <div className="pmr-buttons">
                    <button
                      type="button"
                      className={`pmr-btn ${profileData.pmr ? "active" : ""}`}
                      onClick={() => handleInputChange("pmr", true)}
                    >
                      OUI
                    </button>
                    <button
                      type="button"
                      className={`pmr-btn ${!profileData.pmr ? "active" : ""}`}
                      onClick={() => handleInputChange("pmr", false)}
                    >
                      NON
                    </button>
                  </div>
                </div>
              </div>

              <div className="edit-right">
                <label>Email</label>
                <input type="email" value={profileData.email} disabled className="edit-input" />
                <p className="hint">L’email vient de ton compte (non modifiable ici).</p>

                <label>Nom d'utilisateur</label>
                <input
                  type="text"
                  value={profileData.username}
                  onChange={(e) => handleInputChange("username", e.target.value)}
                  className="edit-input"
                  placeholder="Votre nom d'utilisateur"
                />

                <label>Téléphone</label>
                <input
                  type="tel"
                  value={profileData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="+33 6 12 34 56 78"
                  className="edit-input"
                />
              </div>
            </div>

            <div className="profile-edit-actions">
              <button className="ghost-btn" onClick={() => setEditInfos(false)}>
                ❌ Annuler
              </button>
              <button className="primary-btn" onClick={saveInfos}>
                💾 Enregistrer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
