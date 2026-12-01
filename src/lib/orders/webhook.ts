import "server-only";
import type Stripe from "stripe";
import { fulfillCheckoutSession, markCheckoutClosed, markPaymentRefunded } from "./fulfillment";

/** Traite un événement Stripe déjà vérifié. Chaque branche est sans effet si rejouée. */
export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await fulfillCheckoutSession(event.data.object);
      return;
    case "checkout.session.async_payment_failed":
      await markCheckoutClosed(event.data.object.id, "failed");
      return;
    case "checkout.session.expired":
      await markCheckoutClosed(event.data.object.id, "expired");
      return;
    case "charge.refunded": {
      const charge = event.data.object;
      const intent =
        typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
      if (charge.refunded && intent) await markPaymentRefunded(intent);
      return;
    }
    default:
      return;
  }
}
