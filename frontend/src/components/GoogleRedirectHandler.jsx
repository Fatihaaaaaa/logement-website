import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { GOOGLE_ACCESS_TOKEN } from "../token";

function RedirectGoogleAuth() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    console.log("RedirectGoogleAuth mounted");

    // token renvoyé par ton backend dans l'URL callback
    const accessToken = searchParams.get("access_token");

    // page à rejoindre après login (si fournie)
    const redirect = searchParams.get("redirect") || "/";

    if (accessToken) {
      localStorage.setItem(GOOGLE_ACCESS_TOKEN, accessToken);

      // ✅ On ne vérifie pas ici, c'est AuthProvider qui valide via /api/google/validate_token/
      navigate(redirect, { replace: true });
    } else {
      navigate("/login", { replace: true });
    }
  }, [navigate, searchParams]);

  return <div>Logging In...</div>;
}

export default RedirectGoogleAuth;
