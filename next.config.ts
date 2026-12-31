import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sortie autonome : le build produit .next/standalone/server.js, utilisé par l'image Docker.
  output: "standalone",
  images: {
    // Les photos envoyées depuis l'admin sont servies par /api/uploads/...
    localPatterns: [{ pathname: "/api/uploads/**" }, { pathname: "/photos/**" }, { pathname: "/brand/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
