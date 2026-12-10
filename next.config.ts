import type { NextConfig } from "next";

// cacheComponents ficou desligado de propósito: quase toda tela do app
// depende da sessão (cookies), e com ele ligado cada leitura de sessão
// precisa de <Suspense>. Religar quando houver telas públicas que valham o cache.
const nextConfig: NextConfig = {
  // O print do post vai para uma server action. O celular já reduz a imagem
  // (~300 KB), mas o padrão de 1 MB é apertado para prints grandes.
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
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
