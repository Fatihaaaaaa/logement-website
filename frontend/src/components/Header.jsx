import React from "react";
import "../styles/Header.css";
import bgwoman from "../assets/bg-woman.jpg";


const Header = () => {
    return (
        <header className="header">
            <img src={bgwoman} alt="Background woman" className="header-bg" />
            <div className="header-content">
                <h1>tu cherches  un logement ?????</h1>
                <h3>t'es au bon endroit!!!!!!</h3>
                <button>trouver mon logement</button>
            </div>
           
        </header>
    )
}

export default Header;