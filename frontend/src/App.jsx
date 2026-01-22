import React from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import AuthPage from "./pages/AuthPage";
import Profile from "./pages/Profile";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";
import RedirectGoogleAuth from "./components/GoogleRedirectHandler";
import { useAuth } from "./auth";
import MonLogement from "./pages/MonLogement";
import Filters from "./pages/Filters";
import "./App.css";

function App() {
  const { isAuthorized, loading } = useAuth();

  // Petit wrapper: évite le flash (profil → redirect) pendant que l'auth check tourne
  const Protected = ({ children, redirectTo }) => {
    if (loading) return null; // ou un loader si tu veux
    return isAuthorized ? children : <Navigate to={redirectTo} replace />;
  };

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/login/callback" element={<RedirectGoogleAuth />} />

            {/* PAGE D'ACCUEIL */}
            <Route path="/" element={<MonLogement />} />

            {/* AUTH */}
            <Route path="/login" element={<AuthPage initialMethod="login" />} />
            <Route path="/register" element={<AuthPage initialMethod="register" />} />

            {/* PAGES PROTEGEES */}
            <Route
              path="/profil"
              element={
                <Protected redirectTo="/login?redirect=/profil">
                  <Profile />
                </Protected>
              }
            />

            {/* Compat */}
            <Route path="/logement" element={<Navigate to="/" replace />} />

            <Route path="/filters" element={<Filters />} />
            <Route path="/contact" element={<Contact />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;
