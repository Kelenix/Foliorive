import "server-only";
import { isWriterConfigured } from "@/lib/ai/writer";
import { closeAbandonedCheckouts } from "@/lib/orders/fulfillment";
import { stripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import packageJson from "../../package.json";

export type CheckStatus = "ok" | "warning" | "error" | "off";

export type SystemCheck = { key: string; label: string; status: CheckStatus; detail: string };

const dateTime = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Paris" });

async function timed<T>(work: () => PromiseLike<T>): Promise<{ result: T; ms: number }> {
  const start = performance.now();
  const result = await work();
  return { result, ms: Math.round(performance.now() - start) };
}

function failure(key: string, label: string, error: unknown): SystemCheck {
  return { key, label, status: "error", detail: error instanceof Error ? error.message : String(error) };
}

async function database(): Promise<SystemCheck> {
  try {
    const { result, ms } = await timed(() => createAdminClient().from("sellers").select("id", { count: "exact", head: true }));
    if (result.error) throw new Error(result.error.message);
    return { key: "db", label: "Base de données", status: ms > 1000 ? "warning" : "ok", detail: `Répond en ${ms} ms.` };
  } catch (error) {
    return failure("db", "Base de données", error);
  }
}

async function storage(): Promise<SystemCheck> {
  try {
    const { data, error } = await createAdminClient().storage.getBucket("ebook-files");
    if (error || !data) throw new Error(error?.message ?? "Espace introuvable");
    return { key: "storage", label: "Fichiers des ebooks", status: data.public ? "error" : "ok", detail: data.public ? "L'espace des fichiers est public : à corriger." : "Espace privé disponible." };
  } catch (error) {
    return failure("storage", "Fichiers des ebooks", error);
  }
}

async function payments(): Promise<SystemCheck[]> {
  const key = process.env.STRIPE_SECRET_KEY;
  const results: SystemCheck[] = [];
  if (!key) {
    results.push({ key: "stripe", label: "Paiements Stripe", status: "off", detail: "Non configuré : ajoute STRIPE_SECRET_KEY." });
  } else {
    try {
      await stripe().balance.retrieve();
      const live = key.startsWith("sk_live_");
      results.push({ key: "stripe", label: "Paiements Stripe", status: live ? "ok" : "warning", detail: live ? "Mode réel : les paiements sont encaissés." : "Mode test : aucun vrai paiement n'est encaissé." });
    } catch (error) {
      results.push(failure("stripe", "Paiements Stripe", error));
    }
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    results.push({ key: "webhook", label: "Confirmation des paiements", status: "off", detail: "Non configuré : ajoute STRIPE_WEBHOOK_SECRET." });
  } else {
    const { data } = await createAdminClient()
      .from("activity_log")
      .select("created_at")
      .eq("action", "commande.payee")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    results.push(
      data
        ? { key: "webhook", label: "Confirmation des paiements", status: "ok", detail: `Dernier paiement confirmé le ${dateTime.format(new Date(data.created_at))}.` }
        : { key: "webhook", label: "Confirmation des paiements", status: "warning", detail: "Secret configuré, aucun paiement confirmé pour l'instant." },
    );
  }
  return results;
}

async function deliveries(): Promise<SystemCheck[]> {
  const admin = createAdminClient();
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const dayAgo = new Date(Date.now() - 86_400_000).toISOString();
  const [failed, stale] = await Promise.all([
    admin.from("orders").select("id", { count: "exact", head: true }).eq("status", "paid").eq("delivery_status", "failed"),
    admin.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending").lt("created_at", hourAgo).gt("created_at", dayAgo),
  ]);
  const failedCount = failed.count ?? 0;
  const staleCount = stale.count ?? 0;
  return [
    process.env.RESEND_API_KEY
      ? { key: "email", label: "E-mails de livraison", status: failedCount > 0 ? "warning" : "ok", detail: failedCount > 0 ? `${failedCount} livraison(s) en échec : renvoie le lien depuis Revenus et paiements.` : `Expéditeur : ${process.env.EMAIL_FROM ?? "non défini"}.` }
      : { key: "email", label: "E-mails de livraison", status: "off", detail: "Non configuré : ajoute RESEND_API_KEY. Les liens s'affichent dans les logs du serveur." },
    { key: "pending", label: "Paiements en attente", status: staleCount > 0 ? "warning" : "ok", detail: staleCount > 0 ? `${staleCount} paiement(s) sans confirmation depuis plus d'une heure : vérifie le webhook Stripe.` : "Aucun paiement bloqué." },
  ];
}

export async function getSystemStatus() {
  await closeAbandonedCheckouts();
  const [db, files, pay, delivery] = await Promise.all([database(), storage(), payments(), deliveries()]);
  const checks: SystemCheck[] = [
    db,
    files,
    ...pay,
    ...delivery,
    isWriterConfigured()
      ? { key: "ai", label: "Assistant d'écriture IA", status: "ok", detail: "Clé configurée." }
      : { key: "ai", label: "Assistant d'écriture IA", status: "off", detail: "Non configuré : ajoute ANTHROPIC_API_KEY." },
  ];
  return {
    checks,
    info: [
      { label: "Version de Foliorive", value: packageJson.version },
      { label: "Node.js", value: process.version },
      { label: "Environnement", value: process.env.NODE_ENV === "production" ? "Production" : "Développement" },
      { label: "Heure du serveur", value: dateTime.format(new Date()) },
    ],
  };
}
