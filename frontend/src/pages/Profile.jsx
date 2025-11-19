import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import "../styles/Profile.css";

const Profile = () => {
  const navigate = useNavigate();
  const { user } = useAuth() || {};

  // -------------------------
  // STATES
  // -------------------------
  const [editInfos, setEditInfos] = useState(false);
  const [editCriteres, setEditCriteres] = useState(false);

  const [email, setEmail] = useState(user?.email || "user@gmail.com");
  const [username, setUsername] = useState(user?.username || "Utilisateur");
  const [phone, setPhone] = useState("");
  const [pmr, setPmr] = useState(true);

  const [budgetMax, setBudgetMax] = useState(200000);
  const [surfaceMin, setSurfaceMin] = useState(70);

  const accountCreationDate = useMemo(() => {
    return "27 novembre 2025";
  }, []);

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
  // SAUVEGARDE
  // -------------------------
  const saveInfos = () => {
    console.log("Infos envoyées :", { email, username, phone, pmr, avatarFile });
    setEditInfos(false);
  };

  const saveCriteres = () => {
    console.log("Critères envoyés :", { budgetMax, surfaceMin });
    setEditCriteres(false);
  };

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
            <img src={avatarPreview} className="profile-avatar-img" />
          ) : (
            <div className="profile-avatar-placeholder">
              {username[0]?.toUpperCase() || "U"}
            </div>
          )}
        </div>

        <div className="profile-header-text">
          <h1>{username}</h1>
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

            <p><strong>Email :</strong> {email}</p>
            <p><strong>Nom d’utilisateur :</strong> {username}</p>
            <p><strong>Téléphone :</strong> {phone || "Non renseigné"}</p>
            <p><strong>PMR :</strong> {pmr ? "Oui" : "Non"}</p>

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

            <p><strong>Budget max :</strong> {budgetMax.toLocaleString()} €</p>
            <p><strong>Surface minimum :</strong> {surfaceMin} m²</p>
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
                  <img src={avatarPreview} className="profile-avatar-img" />
                ) : (
                  <div className="profile-avatar-placeholder large">
                    {username[0]?.toUpperCase() || "U"}
                  </div>
                )}
              </div>

              <label className="upload-label">
                <input type="file" accept="image/*" onChange={handleAvatarChange} className="upload-input" />
                Charger une photo
              </label>

              <div className="pmr-toggle">
                PMR :
                <button
                  type="button"
                  className={`pmr-btn ${pmr ? "active" : ""}`}
                  onClick={() => setPmr(true)}
                >
                  OUI
                </button>
                <button
                  type="button"
                  className={`pmr-btn ${!pmr ? "active" : ""}`}
                  onClick={() => setPmr(false)}
                >
                  NON
                </button>
              </div>
            </div>

            {/* Colonne droite */}
            <div className="edit-right">
              <label>Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)} />

              <label>Nom d’utilisateur</label>
              <input value={username} onChange={(e) => setUsername(e.target.value)} />

              <label>Téléphone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+33 ..." />
            </div>

          </div>

          <div className="profile-edit-actions">
            <button className="ghost-btn" onClick={() => setEditInfos(false)}>Annuler</button>
            <button className="primary-btn" onClick={saveInfos}>Enregistrer</button>
          </div>
        </div>
      )}

      {/* =========================================================
           MODE EDIT CRITERES
         ========================================================= */}
      {editCriteres && (
        <div className="profile-edit">
          <h2 className="edit-title">Modifier mes critères</h2>

          <div className="edit-right">
            <label>Budget maximum (€)</label>
            <input type="number" value={budgetMax} onChange={(e) => setBudgetMax(Number(e.target.value))} />

            <label>Surface minimum (m²)</label>
            <input type="number" value={surfaceMin} onChange={(e) => setSurfaceMin(Number(e.target.value))} />
          </div>

          <div className="profile-edit-actions">
            <button className="ghost-btn" onClick={() => setEditCriteres(false)}>Annuler</button>
            <button className="primary-btn" onClick={saveCriteres}>Enregistrer</button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Profile;
