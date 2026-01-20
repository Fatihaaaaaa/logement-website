import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Heart } from "lucide-react";
import { useAuth } from "../auth";
import "../styles/Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth() || {};

  const [editInfos, setEditInfos] = useState(false);

  const [profileData, setProfileData] = useState({
    email: "",
    username: "",
    phone: "",
    pmr: false,
  });

  // Avatar (local)
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  // Favoris
  const favKey = useMemo(() => {
    const uid = user?.id ? String(user.id) : "guest";
    return `favorites_${uid}`;
  }, [user?.id]);

  const [favorites, setFavorites] = useState([]);

  const readFavorites = () => {
    try {
      const raw = localStorage.getItem(favKey);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  };

  const writeFavorites = (arr) => {
    localStorage.setItem(favKey, JSON.stringify(arr));
  };

  useEffect(() => {
    const savedAvatar = localStorage.getItem("userAvatar");
    if (savedAvatar) setAvatarPreview(savedAvatar);
  }, []);

  // Load profile from localStorage + fallback user from auth
  useEffect(() => {
    const savedProfile = localStorage.getItem("userProfile");
    const parsed = savedProfile ? JSON.parse(savedProfile) : {};

    const username = parsed.username || user?.username || "Utilisateur";
    const email = parsed.email || user?.email || "";
    const phone = parsed.phone || "";
    const pmr = parsed.pmr !== undefined ? parsed.pmr : false;

    setProfileData({ username, email, phone, pmr });
  }, [user]);

  // Load favorites
  useEffect(() => {
    setFavorites(readFavorites());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favKey]);

  const initials = useMemo(() => {
    const name = profileData.username || "U";
    return name.trim()?.[0]?.toUpperCase() || "U";
  }, [profileData.username]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleInputChange = (field, value) => {
    setProfileData((prev) => ({ ...prev, [field]: value }));
  };

  const saveInfos = () => {
    localStorage.setItem("userProfile", JSON.stringify(profileData));
    if (avatarFile && avatarPreview) {
      localStorage.setItem("userAvatar", avatarPreview);
    }
    setEditInfos(false);
  };

  const removeFavorite = (id) => {
    const next = favorites.filter((a) => a?.id !== id);
    setFavorites(next);
    writeFavorites(next);
  };

  return (
    <div className="profile-page">
      <div className="profile-top">
        <button className="profile-back-btn" onClick={() => navigate(-1)}>
          ← Retour
        </button>
      </div>

      {/* Compact header card */}
      <div className="profile-compact-card">
        <div className="profile-compact-left">
          <div className="profile-avatar">
            {avatarPreview ? <img src={avatarPreview} alt="Avatar" /> : <span>{initials}</span>}
          </div>

          <div className="profile-compact-main">
            <div className="profile-name-row">
              <div className="profile-name">{profileData.username || "Utilisateur"}</div>

              {!editInfos && (
                <button className="profile-edit-btn" onClick={() => setEditInfos(true)}>
                  ✏️ Modifier
                </button>
              )}
            </div>

            <div className="profile-subtitle">Mon profil</div>

            {!editInfos ? (
              <div className="profile-info-inline">
                <div className="profile-info-item">
                  <span className="profile-info-label">Email</span>
                  <span className="profile-info-value">{profileData.email || "Email non disponible"}</span>
                </div>

                <div className="profile-info-item">
                  <span className="profile-info-label">Téléphone</span>
                  <span className="profile-info-value">{profileData.phone || "Non renseigné"}</span>
                </div>

                <div className="profile-info-item">
                  <span className="profile-info-label">PMR</span>
                  <span className="profile-info-value">{profileData.pmr ? "Oui" : "Non"}</span>
                </div>
              </div>
            ) : (
              <div className="profile-edit-inline">
                <div className="profile-edit-col">
                  <label className="profile-label">Email</label>
                  <input
                    className="profile-input"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="votre@email.com"
                  />
                </div>

                <div className="profile-edit-col">
                  <label className="profile-label">Nom d'utilisateur</label>
                  <input
                    className="profile-input"
                    type="text"
                    value={profileData.username}
                    onChange={(e) => handleInputChange("username", e.target.value)}
                    placeholder="Votre nom"
                  />
                </div>

                <div className="profile-edit-col">
                  <label className="profile-label">Téléphone</label>
                  <input
                    className="profile-input"
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    placeholder="+33 ..."
                  />
                </div>

                <div className="profile-edit-col">
                  <label className="profile-label">PMR</label>
                  <div className="profile-pmr-row">
                    <button
                      type="button"
                      className={`profile-pmr-btn ${profileData.pmr ? "active" : ""}`}
                      onClick={() => handleInputChange("pmr", true)}
                    >
                      OUI
                    </button>
                    <button
                      type="button"
                      className={`profile-pmr-btn ${!profileData.pmr ? "active" : ""}`}
                      onClick={() => handleInputChange("pmr", false)}
                    >
                      NON
                    </button>
                  </div>
                </div>

                <div className="profile-edit-col">
                  <label className="profile-label">Photo</label>
                  <label className="profile-upload-btn">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      style={{ display: "none" }}
                    />
                    📸 Changer
                  </label>
                </div>

                <div className="profile-edit-actions">
                  <button className="profile-ghost-btn" onClick={() => setEditInfos(false)}>
                    Annuler
                  </button>
                  <button className="profile-primary-btn" onClick={saveInfos}>
                    Enregistrer
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Favorites section */}
      <div className="profile-favs-card">
        <div className="profile-favs-header">
          <h2>Mes favoris</h2>
          <span className="profile-favs-badge">{favorites.length}</span>
        </div>

        {favorites.length === 0 ? (
          <div className="profile-favs-empty">
            <div className="profile-heart">💙</div>
            <p>Aucun logement en favoris pour le moment.</p>
          </div>
        ) : (
          <div className="profile-favs-grid">
            {favorites.map((a) => {
              const img =
                a?.images && a.images.length > 0
                  ? a.images[0]
                  : "https://picsum.photos/400/300?random=fav&house";

              return (
                <div key={a.id} className="profile-fav-card">
                  <div className="profile-fav-img">
                    <img
                      src={img}
                      alt={a.titre}
                      onError={(e) => {
                        e.target.src = "https://picsum.photos/400/300?random=fallback";
                      }}
                    />
                  </div>

                  <div className="profile-fav-body">
                    <div className="profile-fav-title">{a.titre}</div>

                    <div className="profile-fav-loc">
                      <MapPin size={16} />
                      <span>{a.ville}</span>
                    </div>

                    <div className="profile-fav-meta">
                      <span>{a.surface} m²</span>
                      <span>{a.pieces} pièces</span>
                    </div>

                    <div className="profile-fav-footer">
                      <div className="profile-fav-price">{a.prix} € / mois</div>

                      <button
                        className="profile-fav-remove"
                        onClick={() => removeFavorite(a.id)}
                        title="Retirer des favoris"
                      >
                        <Heart size={18} />
                        Retirer
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
