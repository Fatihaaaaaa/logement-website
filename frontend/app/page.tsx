"use client";
import { MapPin } from "lucide-react"; // make sure lucide-react is installed
import { useEffect, useState } from "react";

// Simple Card component
function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white rounded-2xl shadow p-4 ${className}`}>
      {children}
    </div>
  );
}

// Simple CardContent component
function CardContent({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`p-4 ${className}`}>{children}</div>;
}

// Simple Button component
import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string;
};

function Button({ children, className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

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
      .then((data) => {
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
        <section>
          <h2 className="text-red-700 font-semibold mb-4">Annonces récentes</h2>

          {loading ? (
            <p>Chargement des annonces...</p>
          ) : annonces.length > 0 ? (
            annonces.map((annonce) => (
              <Card
                key={annonce.id}
                className="mb-4 hover:shadow-lg transition"
              >
                <CardContent className="p-4">
                  <h3 className="text-lg font-bold">{annonce.titre}</h3>
                  <p className="text-sm text-gray-600">{annonce.ville}</p>
                  <p className="text-blue-500 font-semibold mt-2">
                    {annonce.prix} €
                  </p>
                  <Button className="mt-3">Voir détails</Button>
                </CardContent>
              </Card>
            ))
          ) : (
            <p className="text-red-400">Aucune annonce disponible.</p>
          )}
        </section>

        <section>
          <h2 className="text-red-500 font-semibold mb-4">Carte interactive</h2>
          <div className="bg-white rounded-2xl shadow p-4 flex items-center justify-center h-[500px]">
            <MapPin className="text-blue-500 w-8 h-8 mr-2" />
            <span className="text-gray-600">Carte à intégrer ici</span>
          </div>
        </section>
      </div>
    </main>
  );
}
