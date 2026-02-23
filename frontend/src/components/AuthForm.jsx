import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import google from "../assets/google.png";
import { useAuth } from "../auth";
import "../styles/AuthForm.css";

const AuthForm = ({ method }) => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const navigate = useNavigate();
  const { login, register } = useAuth();

  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      if (method === "login") {
        const successLogin = await login({ username, password });

        if (successLogin) {
          navigate(redirectTo, { replace: true });
        } else {
          setError("Login failed. Please check your credentials.");
        }
      } else {
        console.log("🔄 Tentative d'inscription...");

        const successRegister = await register({
          username,
          email,
          password,
        });

        if (successRegister) {
          setSuccess("Inscription réussie ! Redirection...");
          setTimeout(() => navigate(redirectTo, { replace: true }), 1500);
        } else {
          setError("L'inscription a échoué. Veuillez réessayer.");
        }
      }
    } catch (err) {
      console.error("❌ ERREUR:", err);

      if (err.response?.data) {
        const errorData = err.response.data;
        if (typeof errorData === "object") {
          const errorMessages = Object.values(errorData).flat();
          setError(errorMessages.join(", "));
        } else {
          setError(errorData || "Une erreur est survenue.");
        }
      } else {
        setError("Une erreur est survenue. Veuillez vérifier la console.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = "http://localhost:8000/accounts/google/login/";
  };

  return (
    <div className="form-container">
      <form onSubmit={handleSubmit} className="form">
        <h2>{method === "register" ? "Créer un compte" : "Se connecter"}</h2>
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <div className="form-group">
          <label for="username">Nom d'utilisateur:</label>
          <input id="username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        {method === "register" && (
          <div className="form-group">
            <label for="email">Email:</label>
            <input id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
            />
          </div>
        )}

        <div className="form-group">
          <label for="password">Mot de passe:</label>
          <input id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <button type="submit" className="form-button" disabled={loading} data-testid="register-button">
          {loading
            ? "Traitement en cours..."
            : method === "register"
            ? "S'inscrire"
            : "Se connecter"}
        </button>

        <button
          type="button"
          className="google-button"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <img src={google} className="google-icon" alt="Google" />
          {method === "register"
            ? "S'inscrire avec Google"
            : "Se connecter avec Google"}
        </button>
      </form>
    </div>
  );
};

export default AuthForm;
