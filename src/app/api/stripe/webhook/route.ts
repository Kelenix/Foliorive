import { handleStripeEvent } from "@/lib/orders/webhook";
import { verifyWebhook } from "@/lib/stripe";

/**
 * Webhook Stripe. La signature est vérifiée sur le corps brut. Une erreur de traitement
 * renvoie 500 pour que Stripe réessaie : chaque traitement est sans effet s'il est rejoué.
 */
export async function POST(request: Request) {
  const payload = await request.text();

  let event;
  try {
    event = verifyWebhook(payload, request.headers.get("stripe-signature"));
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error("[webhook] traitement impossible", { type: event.type, id: event.id, error });
    return new Response("Erreur de traitement", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}
