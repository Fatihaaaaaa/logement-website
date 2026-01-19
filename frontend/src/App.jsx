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
  const { isAuthorized } = useAuth();

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/login/callback" element={<RedirectGoogleAuth />} />

            {/* PAGE D'ACCUEIL = MonLogement */}
            <Route 
              path="/" 
              element={isAuthorized ? <MonLogement /> : <Navigate to="/login?redirect=/" />} 
            />

            {/* AUTH */}
            <Route path="/login" element={<AuthPage initialMethod="login" />} />
            <Route path="/register" element={<AuthPage initialMethod="register" />} />

            {/* PAGES PROTEGÉES */}
            <Route 
              path="/profil" 
              element={isAuthorized ? <Profile /> : <Navigate to="/login?redirect=/profil" />} 
            />

            {/* Redirection de /logement vers / pour compatibilité */}
            <Route path="/logement" element={<Navigate to="/" replace />} />

            <Route
              path="/filters" 
              element={isAuthorized ? <Filters /> : <Navigate to="/login?redirect=/filters" />} 
            />

            <Route path="/contact" element={<Contact />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;