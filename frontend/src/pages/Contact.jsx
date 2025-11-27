import React from "react";
import "../styles/Contact.css";

const Contact = () => {
    return (
        <div className="contact-page">

            <div className="contact-box">
                <h1 className="contact-title">Contactez-nous</h1>
                <p className="contact-subtitle">
                    Une question ? Un souci ? Nous sommes là pour vous aider.
                </p>

                <form className="contact-form">

                    <div className="form-group">
                        <label>Nom complet</label>
                        <input type="text" placeholder="Votre nom" required />
                    </div>

                    <div className="form-group">
                        <label>Email</label>
                        <input type="email" placeholder="Votre email" required />
                    </div>

                    <div className="form-group">
                        <label>Message</label>
                        <textarea placeholder="Écrivez votre message..." required />
                    </div>

                    <button type="submit" className="contact-btn">
                        Envoyer le message
                    </button>
                </form>
            </div>

            {/* optionnel : coordonnées à droite */}
            <div className="contact-info">
                <h2>Nos Coordonnées</h2>
                <p>📍 Adresse : Paris, France</p>
                <p>📧 Email : support@logement.fr</p>
                <p>📞 Téléphone : +33 5 55 44 33 22</p>
            </div>

        </div>
    );
};

export default Contact;
