import type { Enums } from "@/lib/supabase/database.types";

export const EBOOK_STATUS_LABELS: Record<Enums<"ebook_status">, string> = {
  draft: "Brouillon",
  published: "Publié",
  unpublished: "Dépublié",
};

export const ORDER_STATUS_LABELS: Record<Enums<"order_status">, string> = {
  pending: "En attente",
  paid: "Payée",
  expired: "Expirée",
  failed: "Échouée",
  refunded: "Remboursée",
};

export const DELIVERY_STATUS_LABELS: Record<Enums<"delivery_status">, string> = {
  pending: "À envoyer",
  sending: "Envoi en cours",
  sent: "Envoyé",
  failed: "Échec",
};
