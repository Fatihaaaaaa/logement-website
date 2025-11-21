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

        // ⭐⭐ CHANGEMENT ICI : Utiliser la bonne URL ⭐⭐
        const successRegister = await register({
          username,
          email,
          password,
        });

        if (successRegister) {
          setSuccess("Registration successful. Please login.");
          setTimeout(() => navigate("/login"), 1500);
        } else {
          setError("Registration failed. Please try again.");
        }
      }
    } catch (err) {
      console.error("❌ ERREUR:", err);
      console.error("❌ Response:", err.response);
      console.error("❌ Data:", err.response?.data);

      if (err.response?.data) {
        const errorData = err.response.data;
        if (typeof errorData === "object") {
          const errorMessages = Object.values(errorData).flat();
          setError(errorMessages.join(", "));
        } else {
          setError(errorData || "Something went wrong.");
        }
      } else {
        setError("Something went wrong. Please check the console.");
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
      {!loading ? (
        <form onSubmit={handleSubmit} className="form">
          <h2>{method === "register" ? "Register" : "Login"}</h2>
          {error && <div className="error-message">{error}</div>}
          {success && <div className="success-message">{success}</div>}

          <div className="form-group">
            <label>Username:</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          {method === "register" && (
            <div className="form-group">
              <label>Email:</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label>Password:</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="form-button" disabled={loading}>
            {loading
              ? "Processing..."
              : method === "register"
              ? "Register"
              : "Login"}
          </button>

          <button
            type="button"
            className="google-button"
            onClick={handleGoogleLogin}
            disabled={loading}
          >
            <img src={google} className="google-icon" alt="Google" />
            {method === "register"
              ? "Register with Google"
              : "Login with Google"}
          </button>
        </form>
      ) : (
        <div className="spinner">Loading...</div>
      )}
    </div>
  );
};

export default AuthForm;
