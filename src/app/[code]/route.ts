import { notFound } from "next/navigation";
import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/env";
import { isShortCode, shortLinkPath } from "@/lib/short-links";
import { createAdminClient } from "@/lib/supabase/admin";
import { isBot } from "@/lib/traffic";

/**
 * Lien court : foliorive.com/ig mène à la page choisie par le vendeur, avec le réseau d'origine.
 * Les pages du site passent avant cette route ; un mot inconnu donne la page « introuvable ».
 */
export async function GET(request: Request, { params }: RouteContext<"/[code]">) {
  const code = (await params).code.toLowerCase();
  if (!isShortCode(code)) notFound();

  const { data, error } = await createAdminClient().rpc("follow_short_link", {
    p_code: code,
    p_count: !isBot(request.headers.get("user-agent")),
  });
  if (error) console.error("[lien-court] lecture impossible", { code, message: error.message });
  const link = data?.[0];
  if (!link) notFound();

  const response = NextResponse.redirect(siteUrl(shortLinkPath(link)), 307);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex");
  return response;
}
