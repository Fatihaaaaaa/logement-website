"use client";

import { MapPin } from "lucide-react";
import React, { useEffect, useState } from "react";

// 🟦 Modern Card
function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-xl shadow-md p-5 border border-gray-100 ${className}`}
    >
      {children}
    </div>
  );
}

// 🟦 Modern CardContent
function CardContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`space-y-2 ${className}`}>{children}</div>;
}

// 🟦 Modern Button
function Button({
  children,
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { className?: string }) {
  return (
    <button
      className={`px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition shadow-sm ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// 🟦 Type des données
type Annonce = {
  id: number;
  titre: string;
  ville: string;
  prix: number;
};

export default function HomePage() {
  const [annonces, setAnnonces] = useState<Annonce[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("API =", process.env.NEXT_PUBLIC_API_URL);

    fetch(`${process.env.NEXT_PUBLIC_API_URL}/annonces/`)
      .then((res) => res.json())
      .then((data: Annonce[]) => {
        setAnnonces(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Erreur de chargement des annonces:", err);
        setLoading(false);
      });
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <h1 className="text-3xl font-bold mb-6 text-center text-blue-600">
        Synergie — Recherche de logements
      </h1>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Annonces */}
        <section>
          <h2 className="text-red-700 font-semibold mb-4">Annonces récentes</h2>

          {loading ? (
            <p>Chargement des annonces...</p>
          ) : annonces.length > 0 ? (
            annonces.map((annonce) => (
              <Card
                key={annonce.id}
                className="hover:shadow-lg transition-all mb-4"
              >
                <CardContent>
                  <h3 className="text-lg font-bold text-gray-900">
                    {annonce.titre}
                  </h3>
                  <p className="text-gray-600">{annonce.ville}</p>

                  <p className="text-blue-600 font-semibold text-lg">
                    {annonce.prix} €
                  </p>

                  <Button className="mt-2">Voir détails</Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="text-red-400">Aucune annonce disponible.</p>
          )}
        </section>

        {/* Carte */}
        <section>
          <h2 className="text-red-500 font-semibold mb-4">Carte interactive</h2>

          <div className="bg-white rounded-2xl shadow p-4 flex items-center justify-center h-[500px] border border-gray-100">
            <MapPin className="text-blue-500 w-8 h-8 mr-2" />
            <span className="text-gray-600">Carte à intégrer ici</span>
          </div>
        </section>
      </div>
    </main>
  );
}
