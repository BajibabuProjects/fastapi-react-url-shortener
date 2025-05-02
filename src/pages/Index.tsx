
import React from "react";
import UrlShortener from "@/components/UrlShortener";
import UrlHistory from "@/components/UrlHistory";

const Index = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container max-w-6xl mx-auto px-4 py-8">
        <header className="py-8 text-center">
          <h1 className="text-4xl font-bold text-gray-800">
            TinyURL Clone
          </h1>
          <p className="text-xl text-gray-600 mt-2">
            Shorten, share, and track your links
          </p>
        </header>

        <main className="mb-12">
          <UrlShortener />
          <UrlHistory />
        </main>

        <footer className="py-6 text-center text-gray-500 text-sm">
          <p>© {new Date().getFullYear()} TinyURL Clone - Created for demonstration purposes</p>
        </footer>
      </div>
    </div>
  );
};

export default Index;
