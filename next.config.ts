import type { NextConfig } from "next";

// cacheComponents ficou desligado de propósito: quase toda tela do app
// depende da sessão (cookies), e com ele ligado cada leitura de sessão
// precisa de <Suspense>. Religar quando houver telas públicas que valham o cache.
const nextConfig: NextConfig = {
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
