"use client";

import { Building, Filter, Home, LogOut, MapPin, User } from "lucide-react";
import Image from "next/image";
import React, { useEffect, useState } from "react";

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow ${className}`}
    >
      {children}
    </div>
  );
}

function Button({
  children,
  className = "",
  variant = "primary",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  className?: string;
  variant?: "primary" | "secondary" | "outline";
}) {
  const baseClasses =
    "px-4 py-2 rounded-lg transition-all font-medium flex items-center gap-2";
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-sm",
    secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200",
    outline: "border border-gray-300 text-gray-700 hover:bg-gray-50",
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${className}`}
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
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-380 mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 flex items-center justify-center overflow-hidden">
                <Image
                  src="/synergie-logo.png"
                  alt="Logo Synergie"
                  width={36}
                  height={36}
                  className="object-contain filter brightness-0"
                />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 whitespace-nowrap">
                Synergie
              </h1>
            </div>

            <nav className="flex items-center gap-2">
              <Button
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap text-sm"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span className="truncate">Home</span>
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap text-sm"
              >
                <Building className="w-4 h-4 shrink-0" />
                <span className="truncate">Logement</span>
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap text-sm"
              >
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">Mon profil</span>
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap text-sm"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="truncate">Log out</span>
              </Button>
            </nav>
          </div>
        </div>
      </header>

      <div className="max-w-380 mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">
                  Liste des logements
                </h2>
                <p className="text-gray-600 mt-1">
                  {annonces.length} logements disponibles
                </p>
              </div>
              <Button
                variant="outline"
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <Filter className="w-4 h-4" />
                Filtres
              </Button>
            </div>

            <div className="space-y-4">
              {loading ? (
                <div className="flex justify-center py-12">
                  <p className="text-gray-600">Chargement des annonces...</p>
                </div>
              ) : annonces.length > 0 ? (
                annonces.map((annonce) => (
                  <Card
                    key={annonce.id}
                    className="hover:border-blue-300 transition-colors"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          {annonce.titre}
                        </h3>
                        <div className="flex items-center text-gray-600 mb-3">
                          <MapPin className="w-4 h-4 mr-1 shrink-0" />
                          <span className="truncate">{annonce.ville}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-2xl font-bold text-blue-600 whitespace-nowrap">
                            {annonce.prix} €
                          </span>
                          <Button className="bg-blue-600 hover:bg-blue-700 text-white whitespace-nowrap">
                            Voir détails
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <Card className="text-center py-12">
                  <p className="text-gray-500">
                    Aucune annonce disponible pour le moment.
                  </p>
                </Card>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <Card className="sticky top-8 h-[calc(100vh-120px)] min-h-[600px]">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Carte interactive
                </h3>
                <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                  Carte de la liste
                </span>
              </div>
              <div className="bg-gray-100 rounded-lg h-[calc(100%-60px)] flex flex-col items-center justify-center text-gray-500 p-6">
                <MapPin className="w-20 h-20 text-blue-500 mb-4" />
                <p className="text-xl font-medium text-center mb-2">
                  Carte à intégrer ici
                </p>
                <p className="text-base text-center text-gray-400 mb-4">
                  Localisation des logements
                </p>
                <div className="flex gap-3">
                  <span className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium">
                    {annonces.length} logements
                  </span>
                  <span className="bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-medium">
                    {annonces.length} villes
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
