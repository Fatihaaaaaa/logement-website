import { Link } from "react-router-dom";
import logo from "../assets/loger.png";
import { useAuth } from "../auth";
import "../styles/Navbar.css";

function Navbar() {
  const { isAuthorized, logout } = useAuth();

  return (
    <div className="navbar">
      <div className="navbar-brand">
        <img src={logo} alt="Logo" className="navbar-logo" />
        <span className="navbar-brand-text">Synergie</span>
      </div>

      <ul className="navbar-menu-left">
        <li>
          <Link to="/" className="navbar-link">
            Home
          </Link>
        </li>

        <li>
          <Link
            to={isAuthorized ? "/logement" : "/login"}
            className="navbar-link"
          >
            Mon Logement
          </Link>
        </li>

        <li>
          <Link
            to={isAuthorized ? "/profil" : "/login"}
            className="navbar-link"
          >
            Mon Profil
          </Link>
        </li>

        <li>
          <Link to="/contact" className="navbar-link">
            Contact
          </Link>
        </li>
      </ul>

      <ul className="navbar-menu-right">
        {isAuthorized ? (
          <li>
            <button onClick={logout} className="button-link">
              Logout
            </button>
          </li>
        ) : (
          <>
            <li>
              <Link to="/login" className="button-link-login">
                Log In
              </Link>
            </li>
            <li>
              <Link to="/register" className="button-link">
                Register
              </Link>
            </li>
          </>
        )}
      </ul>
    </div>
  );
}

export default Navbar;
