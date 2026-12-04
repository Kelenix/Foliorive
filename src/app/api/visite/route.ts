import { z } from "zod";
import { getAdminContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isTrafficSource } from "@/lib/traffic";

const visitSchema = z.object({
  source: z.string().refine(isTrafficSource),
  page: z.enum(["accueil", "boutique", "ebook", "categorie"]),
  sellerId: z.uuid().nullable().default(null),
  ebookId: z.uuid().nullable().default(null),
  // Pays estimé d'après le fuseau horaire de l'appareil (aucune adresse IP n'est lue).
  country: z.string().regex(/^[A-Z]{2}$/).nullable().default(null),
});

const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse/i;

/**
 * Vendeur ou administrateur connecté : ses propres passages faussaient les chiffres.
 * La session n'est vérifiée que si un cookie de connexion existe (cas rare côté visiteurs).
 */
async function isStaff(request: Request): Promise<boolean> {
  if (!/sb-[^=]*-auth-token/.test(request.headers.get("cookie") ?? "")) return false;
  return Boolean(await getAdminContext().catch(() => null));
}

/**
 * Compte une visite (jour, origine, page). Aucun cookie de mesure, aucune adresse IP,
 * aucun identifiant : seuls des totaux par jour sont conservés.
 */
export async function POST(request: Request) {
  if (BOTS.test(request.headers.get("user-agent") ?? "") || (await isStaff(request))) {
    return new Response(null, { status: 204 });
  }

  let body: unknown;
  try {
    body = JSON.parse(await request.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const visit = visitSchema.safeParse(body);
  if (!visit.success) return new Response(null, { status: 400 });

  const { error } = await createAdminClient().rpc("record_visit", {
    p_source: visit.data.source,
    p_page: visit.data.page,
    p_seller_id: visit.data.sellerId ?? undefined,
    p_ebook_id: visit.data.ebookId ?? undefined,
    p_country: visit.data.country ?? undefined,
  });
  if (error) console.error("[visites] compteur non mis à jour", error.message);
  return new Response(null, { status: 204 });
}
