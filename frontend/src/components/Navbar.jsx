import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/loger.png";
import "../styles/Navbar.css";
import { useAuth } from "../auth";

function Navbar() {
    const { isAuthorized, logout } = useAuth();

    return (
        <div className="navbar">
            <Link to="/" className="navbar-logo-link">
                <img src={logo} alt="Logo" className="navbar-logo" />
            </Link>

            <ul className="navbar-menu-left">
                <li><Link to="/">home</Link></li>
                <li><Link to="/logement">Mon Logement</Link></li>
                <li><Link to="/profil">Mon Profil</Link></li>
                <li><Link to="/contact">Contact</Link></li>
            </ul>

            <ul className="navbar-menu-right">
                {isAuthorized ? (
                    <>
                        <li>
                            <button onClick={logout} className="button-link">
                                Logout
                            </button>
                        </li>
                    </>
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
