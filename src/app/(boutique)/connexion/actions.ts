"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { NEXT_PATH_COOKIE } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { safeRedirectPath } from "@/lib/security";
import { createClient } from "@/lib/supabase/server";

/** Bouton Google coupé avec GOOGLE_AUTH_ENABLED=false (par exemple tant que Google n'est pas configuré). */
export async function isGoogleAuthEnabled() {
  return process.env.GOOGLE_AUTH_ENABLED !== "false";
}

export async function signInWithGoogle(formData: FormData) {
  if (!(await isGoogleAuthEnabled())) redirect("/connexion");
  const next = safeRedirectPath(String(formData.get("next") ?? ""), "/bibliotheque");
  const cookieStore = await cookies();
  cookieStore.set(NEXT_PATH_COOKIE, next, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: siteUrl("/auth/callback"),
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[auth] connexion Google impossible", error?.message);
    redirect(`/connexion?erreur=google&suivant=${encodeURIComponent(next)}`);
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// Connexion par code à 6 chiffres envoyé par e-mail -------------------------------------------

export type CodeState = {
  step: "email" | "code";
  email: string;
  message?: string;
  error?: string;
};

const emailSchema = z.email();

/** Envoie un code à 6 chiffres. Un compte est créé à la première connexion. */
export async function requestCode(_previous: CodeState, formData: FormData): Promise<CodeState> {
  const typed = String(formData.get("email") ?? "").trim().slice(0, 320);
  const email = emailSchema.safeParse(typed.toLowerCase());
  // On rend ce qui a été tapé pour que la personne corrige sans tout ressaisir.
  if (!email.success) return { step: "email", email: typed, error: "Indique une adresse e-mail valide." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({ email: email.data, options: { shouldCreateUser: true } });
  if (error) {
    if (error.status === 429 || error.code === "over_email_send_rate_limit") {
      return { step: "email", email: email.data, error: "Trop de demandes. Attends une minute avant de redemander un code." };
    }
    console.error("[auth] envoi du code impossible", error.message);
    return { step: "email", email: email.data, error: "Le code n'a pas pu être envoyé. Réessaie dans un instant." };
  }
  return { step: "code", email: email.data, message: `Code envoyé à ${email.data}. Regarde aussi dans les indésirables.` };
}

const verifySchema = z.object({
  email: z.email(),
  token: z.string().trim().regex(/^\d{6}$/, "Le code contient 6 chiffres."),
});

/** Vérifie le code, ouvre la session, rattache les achats invités, puis renvoie vers la page voulue. */
export async function verifyCode(_previous: CodeState, formData: FormData): Promise<CodeState> {
  const email = String(formData.get("email") ?? "");
  const parsed = verifySchema.safeParse({ email, token: formData.get("token") });
  if (!parsed.success) return { step: "code", email, error: "Le code contient 6 chiffres." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ email: parsed.data.email, token: parsed.data.token, type: "email" });
  if (error) {
    if (error.code === "user_banned") return { step: "code", email, error: "Ce compte est bloqué. Contacte la boutique." };
    return { step: "code", email, error: "Code incorrect ou expiré. Vérifie-le ou demande un nouveau code." };
  }

  const { error: claimError } = await supabase.rpc("claim_guest_orders");
  if (claimError) console.error("[auth] rattachement des achats impossible", claimError.message);
  redirect(safeRedirectPath(String(formData.get("next") ?? ""), "/bibliotheque"));
}
