import React, { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import "../styles/Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth() || {};

  // -------------------------
  // STATES GLOBAUX DU PROFIL
  // -------------------------
  const [editInfos, setEditInfos] = useState(false);
  const [editCriteres, setEditCriteres] = useState(false);

  // États persistants pour les données du profil
  const [profileData, setProfileData] = useState({
    email: "",
    username: "",
    phone: "",
    pmr: true,
    budgetMax: 200000,
    surfaceMin: 70
  });

  // -------------------------
  // DATE DE CRÉATION RÉELLE
  // -------------------------
  const accountCreationDate = useMemo(() => {
    // Si l'utilisateur a une date de création dans l'auth, on l'utilise
    if (user?.date_created) {
      return new Date(user.date_created).toLocaleDateString('fr-FR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    
    // Sinon, on utilise la date actuelle (comme si le compte venait d'être créé)
    return new Date().toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, [user]);

  // -------------------------
  // CHARGEMENT DES DONNÉES AU DÉMARRAGE
  // -------------------------
  useEffect(() => {
    // Charger les données depuis le localStorage ou utiliser les valeurs par défaut
    const savedProfile = localStorage.getItem('userProfile');
    
    if (savedProfile) {
      setProfileData(JSON.parse(savedProfile));
    } else {
      // Valeurs par défaut
      setProfileData({
        email: user?.email || "user@gmail.com",
        username: user?.username || "Utilisateur",
        phone: "",
        pmr: true,
        budgetMax: 200000,
        surfaceMin: 70
      });
    }
  }, [user]);

  // -------------------------
  // PHOTO DE PROFIL
  // -------------------------
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  // -------------------------
  // GESTION DES MODIFICATIONS
  // -------------------------
  const handleInputChange = (field, value) => {
    setProfileData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // -------------------------
  // SAUVEGARDE RÉELLE
  // -------------------------
  const saveInfos = () => {
    // Sauvegarder dans le localStorage
    localStorage.setItem('userProfile', JSON.stringify(profileData));
    
    console.log("✅ Informations sauvegardées :", profileData);
    
    // Mettre à jour l'avatar s'il y en a un nouveau
    if (avatarFile) {
      localStorage.setItem('userAvatar', avatarPreview);
      console.log("✅ Avatar sauvegardé");
    }
    
    setEditInfos(false);
    alert("✅ Vos informations ont été sauvegardées !");
  };

  const saveCriteres = () => {
    // Sauvegarder dans le localStorage
    localStorage.setItem('userProfile', JSON.stringify(profileData));
    
    console.log("✅ Critères sauvegardés :", { 
      budgetMax: profileData.budgetMax, 
      surfaceMin: profileData.surfaceMin 
    });
    
    setEditCriteres(false);
    alert("✅ Vos critères ont été sauvegardés !");
  };

  // -------------------------
  // CHARGER L'AVATAR AU DÉMARRAGE
  // -------------------------
  useEffect(() => {
    const savedAvatar = localStorage.getItem('userAvatar');
    if (savedAvatar) {
      setAvatarPreview(savedAvatar);
    }
  }, []);

  // -------------------------
  // RENDU
  // -------------------------
  return (
    <div className="profile-page">

      {/* ---- BOUTON RETOUR ---- */}
      <button className="back-btn" onClick={() => navigate(-1)}>
        ← Retour
      </button>

      {/* ---- AVATAR + NOM ---- */}
      <div className="profile-header">
        <div className="profile-avatar-wrapper">
          {avatarPreview ? (
            <img src={avatarPreview} className="profile-avatar-img" alt="Avatar" />
          ) : (
            <div className="profile-avatar-placeholder">
              {profileData.username[0]?.toUpperCase() || "U"}
            </div>
          )}
        </div>

        <div className="profile-header-text">
          <h1>{profileData.username}</h1>
          <p>Mon Profil</p>
        </div>
      </div>

      {/* =========================================================
           MODE AFFICHAGE (AUCUNE SECTION EN ÉDITION)
         ========================================================= */}
      {!editInfos && !editCriteres && (
        <div className="profile-content">

          {/* INFOS */}
          <section className="profile-card">
            <div className="profile-card-header">
              <h2>Informations</h2>
              <button className="ghost-btn" onClick={() => setEditInfos(true)}>
                Modifier
              </button>
            </div>

            <p><strong>Email :</strong> {profileData.email}</p>
            <p><strong>Nom d'utilisateur :</strong> {profileData.username}</p>
            <p><strong>Téléphone :</strong> {profileData.phone || "Non renseigné"}</p>
            <p><strong>PMR :</strong> {profileData.pmr ? "Oui" : "Non"}</p>

            <p className="profile-creation-date">
              Compte créé le <span>{accountCreationDate}</span>
            </p>
          </section>

          {/* CRITERES */}
          <section className="profile-card">
            <div className="profile-card-header">
              <h2>Critères</h2>
              <button className="ghost-btn" onClick={() => setEditCriteres(true)}>
                Modifier
              </button>
            </div>

            <p><strong>Budget max :</strong> {profileData.budgetMax.toLocaleString()} €</p>
            <p><strong>Surface minimum :</strong> {profileData.surfaceMin} m²</p>
          </section>

        </div>
      )}

      {/* =========================================================
           MODE EDIT INFOS
         ========================================================= */}
      {editInfos && (
        <div className="profile-edit">
          <h2 className="edit-title">Modifier mes informations</h2>

          <div className="profile-edit-grid">

            {/* Colonne gauche */}
            <div className="edit-left">
              <div className="profile-avatar-wrapper large">
                {avatarPreview ? (
                  <img src={avatarPreview} className="profile-avatar-img" alt="Avatar" />
                ) : (
                  <div className="profile-avatar-placeholder large">
                    {profileData.username[0]?.toUpperCase() || "U"}
                  </div>
                )}
              </div>

              <label className="upload-label">
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="upload-input" />
                📸 Charger une photo
              </label>

              <div className="pmr-toggle">
                <span>PMR :</span>
                <div className="pmr-buttons">
                  <button
                    type="button"
                    className={`pmr-btn ${profileData.pmr ? "active" : ""}`}
                    onClick={() => handleInputChange('pmr', true)}
                  >
                    OUI
                  </button>
                  <button
                    type="button"
                    className={`pmr-btn ${!profileData.pmr ? "active" : ""}`}
                    onClick={() => handleInputChange('pmr', false)}
                  >
                    NON
                  </button>
                </div>
              </div>
            </div>

            {/* Colonne droite */}
            <div className="edit-right">
              <label>Email</label>
              <input 
                type="email"
                value={profileData.email} 
                onChange={(e) => handleInputChange('email', e.target.value)}
                className="edit-input"
                placeholder="votre@email.com"
              />

              <label>Nom d'utilisateur</label>
              <input 
                type="text"
                value={profileData.username} 
                onChange={(e) => handleInputChange('username', e.target.value)}
                className="edit-input"
                placeholder="Votre nom d'utilisateur"
              />

              <label>Téléphone</label>
              <input 
                type="tel"
                value={profileData.phone} 
                onChange={(e) => handleInputChange('phone', e.target.value)}
                placeholder="+33 1 23 45 67 89"
                className="edit-input"
              />
            </div>

          </div>

          <div className="profile-edit-actions">
            <button className="ghost-btn" onClick={() => setEditInfos(false)}>❌ Annuler</button>
            <button className="primary-btn" onClick={saveInfos}>💾 Enregistrer</button>
          </div>
        </div>
      )}

      {/* =========================================================
           MODE EDIT CRITERES
         ========================================================= */}
      {editCriteres && (
        <div className="profile-edit">
          <h2 className="edit-title">Modifier mes critères</h2>

          <div className="edit-right full-width">
            <label>Budget maximum (€)</label>
            <input 
              type="number" 
              value={profileData.budgetMax} 
              onChange={(e) => handleInputChange('budgetMax', Number(e.target.value))}
              className="edit-input"
              min="0"
              step="1000"
            />

            <label>Surface minimum (m²)</label>
            <input 
              type="number" 
              value={profileData.surfaceMin} 
              onChange={(e) => handleInputChange('surfaceMin', Number(e.target.value))}
              className="edit-input"
              min="0"
              step="5"
            />
          </div>

          <div className="profile-edit-actions">
            <button className="ghost-btn" onClick={() => setEditCriteres(false)}>❌ Annuler</button>
            <button className="primary-btn" onClick={saveCriteres}>💾 Enregistrer</button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Profile;