import { NextResponse } from "next/server";
import { appEnv, siteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

/**
 * Connexion locale par lien à usage unique (npm run connexion:locale), pour tester l'espace
 * vendeur sans configurer Google. Refusée dès que Supabase n'est pas celui de l'ordinateur.
 */
export async function GET(request: Request) {
  const supabaseHost = new URL(appEnv().NEXT_PUBLIC_SUPABASE_URL).hostname;
  if (process.env.NODE_ENV === "production" || !["127.0.0.1", "localhost"].includes(supabaseHost)) {
    return new Response("Introuvable", { status: 404 });
  }

  const params = new URL(request.url).searchParams;
  const tokenHash = params.get("token_hash");
  const next = safeRedirectPath(params.get("suivant"), "/admin");
  if (tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
    if (!error) return NextResponse.redirect(siteUrl(next), 303);
    console.error("[auth] lien local invalide", error.message);
  }
  return NextResponse.redirect(siteUrl("/connexion?erreur=lien"), 303);
}
