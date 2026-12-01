import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { resolveDownload } from "@/lib/orders/access";
import { orderCookieName } from "@/lib/orders/checkout";

const formatSchema = z.enum(["pdf", "epub"]);

/**
 * Délivre un lien de fichier valable 5 minutes, après vérification de l'accès :
 * soit par le jeton du lien de l'e-mail, soit par la commande (cookie d'achat ou compte).
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const format = formatSchema.safeParse(params.get("format"));
  const token = params.get("jeton");
  const orderId = params.get("commande");

  let link: string | null = null;
  let fallback = siteUrl("/");

  if (format.success && token) {
    link = await resolveDownload({ token, format: format.data });
    fallback = siteUrl(`/telechargement/${encodeURIComponent(token)}`);
  } else if (format.success && orderId) {
    const cookieStore = await cookies();
    const user = await getCurrentUser();
    link = await resolveDownload({
      orderId,
      format: format.data,
      credentials: { cookieSecret: cookieStore.get(orderCookieName(orderId))?.value, userId: user?.id },
    });
    fallback = siteUrl(`/commande/${encodeURIComponent(orderId)}`);
  }

  const response = NextResponse.redirect(link ?? fallback, 303);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
