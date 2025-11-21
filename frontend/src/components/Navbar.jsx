import React from "react";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/loger.png";
import "../styles/Navbar.css";
import { useAuth } from "../auth";

function Navbar() {
    const { isAuthorized, logout } = useAuth();
    const navigate = useNavigate();

    const goTo = (path) => {
        if (!isAuthorized) {
            navigate(`/login?redirect=${path}`);
        } else {
            navigate(path);
        }
    };

    return (
        <div className="navbar">
            <Link to="/" className="navbar-logo-link">
                <img src={logo} alt="Logo" className="navbar-logo" />
            </Link>

            <ul className="navbar-menu-left">
                <li><Link to="/">Home</Link></li>

                <li>
                    <span 
                        className="navbar-link" 
                        onClick={() => goTo("/logement")}
                    >
                        Mon Logement
                    </span>
                </li>

                <li>
                    <span 
                        className="navbar-link" 
                        onClick={() => goTo("/profil")}
                    >
                        Mon Profil
                    </span>
                </li>

                <li><Link to="/contact">Contact</Link></li>
            </ul>

            <ul className="navbar-menu-right">
                {isAuthorized ? (
                    <li>
                        <button onClick={logout} className="button-link">Logout</button>
                    </li>
                ) : (
                    <>
                        <li>
                            <Link to="/login" className="button-link-login">Log In</Link>
                        </li>
                        <li>
                            <Link to="/register" className="button-link">Register</Link>
                        </li>
                    </>
                )}
            </ul>
        </div>
    );
}

export default Navbar;
