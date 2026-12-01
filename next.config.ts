import type { NextConfig } from "next";

const supabaseUrl = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321");
const supabaseIsLocal = ["127.0.0.1", "localhost"].includes(supabaseUrl.hostname);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  // Les adresses de commande et de téléchargement ne partent jamais vers un autre site.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Image Docker pour le VPS : serveur autonome et léger (voir Dockerfile).
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Bouton des outils Next.js (ordinateur uniquement) : à droite, pour ne pas cacher le menu de l'administration.
  devIndicators: { position: "bottom-right" },
  images: {
    remotePatterns: [new URL(`${supabaseUrl.origin}/storage/v1/object/public/**`)],
    // Uniquement quand Supabase tourne en local (Docker) : jamais en production.
    dangerouslyAllowLocalIP: supabaseIsLocal,
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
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
