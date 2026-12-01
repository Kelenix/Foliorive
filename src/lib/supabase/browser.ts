import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

/** Client navigateur, utilisé uniquement pour envoyer un fichier vers une adresse signée. */
export function createBrowserSupabase() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  );
}
