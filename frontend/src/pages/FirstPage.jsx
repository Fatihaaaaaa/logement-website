import React from "react";
import "../styles/FirstPage.css";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import logerImg from "../assets/maison_loupe.png";

const Home = () => {
    const navigate = useNavigate();
    const { isAuthorized } = useAuth();

    const goLogement = () => {
        if (!isAuthorized) {
            navigate("/login?redirect=/logement");
        } else {
            navigate("/logement");
        }
    };

    return (
        <div className="home-container">
            <div className="home-left">
                <h1 className="home-title">Tu cherches un logement ?</h1>
                <p className="home-subtitle">Tu es au bon endroit !</p>
                
                <div className="home-line"></div>
                <button className="cta-home" onClick={goLogement}>
                    Trouver mon logement
                </button>

            </div>

            <div className="home-right">
                <img src={logerImg} alt="logement" className="home-image" />
            </div>
        </div>
    );
};

export default Home;
