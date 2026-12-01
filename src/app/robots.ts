import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

/**
 * Seules les routes techniques sont bloquées. Les pages privées (administration, commande,
 * connexion…) portent « noindex » : les bloquer ici empêcherait les robots de lire cette consigne.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/"] },
    sitemap: siteUrl("/sitemap.xml"),
  };
}
