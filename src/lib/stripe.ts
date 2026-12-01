import "server-only";
import Stripe from "stripe";
import { stripeEnv } from "@/lib/env";

let client: Stripe | undefined;

export function stripe(): Stripe {
  client ??= new Stripe(stripeEnv().STRIPE_SECRET_KEY, {
    appInfo: { name: "Foliorive" },
  });
  return client;
}

/** Vérifie la signature Stripe et renvoie l'événement. Lève une erreur si elle est invalide. */
export function verifyWebhook(payload: string, signature: string | null): Stripe.Event {
  if (!signature) throw new Error("Signature Stripe absente");
  return stripe().webhooks.constructEvent(payload, signature, stripeEnv().STRIPE_WEBHOOK_SECRET);
}
