import "server-only";
import { createClient } from "@supabase/supabase-js";
import { appEnv, supabaseSecretEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * Client avec la clé secrète : contourne la RLS. Réservé au serveur, et toujours après une
 * vérification d'accès explicite (commandes, paiements, liens signés).
 */
export function createAdminClient() {
  return createClient<Database>(
    appEnv().NEXT_PUBLIC_SUPABASE_URL,
    supabaseSecretEnv().SUPABASE_SECRET_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
