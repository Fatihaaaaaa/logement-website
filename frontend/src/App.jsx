import React, { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import { useAuth } from "./auth";
import "./App.css";

// Chargement différé des pages (code splitting automatique)
const AuthPage = lazy(() => import("./pages/AuthPage"));
const Profile = lazy(() => import("./pages/Profile"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const RedirectGoogleAuth = lazy(() => import("./components/GoogleRedirectHandler"));
const MonLogement = lazy(() => import("./pages/MonLogement"));
const Filters = lazy(() => import("./pages/Filters"));

function App() {
  const { isAuthorized, loading } = useAuth();

  const Protected = ({ children, redirectTo }) => {
    if (loading) return null;
    return isAuthorized ? children : <Navigate to={redirectTo} replace />;
  };

  return (
    <BrowserRouter>
      <div className="app">
        <Navbar />
        <main className="main-content">
          {/* Suspense affiche un fallback pendant le chargement du chunk */}
          <Suspense fallback={<div>Chargement...</div>}>
            <Routes>
              <Route path="/login/callback" element={<RedirectGoogleAuth />} />
              <Route path="/" element={<MonLogement />} />
              <Route path="/login" element={<AuthPage initialMethod="login" />} />
              <Route path="/register" element={<AuthPage initialMethod="register" />} />
              <Route
                path="/profil"
                element={
                  <Protected redirectTo="/login?redirect=/profil">
                    <Profile />
                  </Protected>
                }
              />
              <Route path="/logement" element={<Navigate to="/" replace />} />
              <Route path="/filters" element={<Filters />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;