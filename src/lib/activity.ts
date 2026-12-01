import "server-only";
import type { Json } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";

export type ActivityLevel = "info" | "warning" | "error";

export type ActivityEntry = {
  action: string;
  message: string;
  level?: ActivityLevel;
  actorUserId?: string | null;
  sellerId?: string | null;
  details?: Record<string, Json>;
};

/**
 * Ajoute une ligne au journal d'activité. Un échec d'écriture est signalé dans les logs du
 * serveur sans interrompre l'action principale (vente, publication…).
 */
export async function logActivity(entry: ActivityEntry): Promise<void> {
  const { error } = await createAdminClient()
    .from("activity_log")
    .insert({
      action: entry.action,
      message: entry.message.slice(0, 500),
      level: entry.level ?? "info",
      actor_user_id: entry.actorUserId ?? null,
      seller_id: entry.sellerId ?? null,
      details: entry.details ?? {},
    });
  if (error) console.error("[journal] écriture impossible", { action: entry.action, message: error.message });
}
