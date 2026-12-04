import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resolveDownload } from "@/lib/orders/access";
import { closeAbandonedCheckouts, resendDelivery } from "@/lib/orders/fulfillment";
import { stripe } from "@/lib/stripe";
import {
  checkoutSession,
  cleanup,
  createEbook,
  createPendingOrder,
  createSeller,
  createUser,
  getOrder,
  serviceClient,
  webhookRequest,
} from "./fixtures";

const email = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/email/delivery", () => ({ sendDeliveryEmail: email.send }));

const { POST } = await import("@/app/api/stripe/webhook/route");

let seller: Awaited<ReturnType<typeof createSeller>>;
let ebook: Awaited<ReturnType<typeof createEbook>>;

beforeAll(async () => {
  seller = await createSeller(await createUser());
  ebook = await createEbook(seller.id);
});

beforeEach(() => {
  email.send.mockReset();
  email.send.mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterAll(cleanup);

function tokenFromLastEmail(): string {
  const url: string = email.send.mock.lastCall?.[0].downloadUrl;
  return url.split("/telechargement/")[1];
}

describe("webhook Stripe", () => {
  it("refuse une signature invalide sans rien modifier", async () => {
    const order = await createPendingOrder(ebook);
    const response = await POST(
      webhookRequest("checkout.session.completed", checkoutSession(order), { badSignature: true }),
    );
    expect(response.status).toBe(400);
    expect((await getOrder(order.orderId)).status).toBe("pending");
    expect(email.send).not.toHaveBeenCalled();
  });

  it("enregistre le paiement, envoie l'e-mail et ouvre le téléchargement", async () => {
    const order = await createPendingOrder(ebook);
    const response = await POST(
      webhookRequest("checkout.session.completed", checkoutSession(order, { customer_details: { email: "Lectrice@Example.com", address: { country: "be" } } as never })),
    );
    expect(response.status).toBe(200);

    const saved = await getOrder(order.orderId);
    expect(saved.customer_country).toBe("BE");
    expect(saved).toMatchObject({
      status: "paid",
      customer_email: "lectrice@example.com",
      delivery_status: "sent",
      delivery_attempts: 1,
    });
    expect(saved.paid_at).not.toBeNull();

    expect(email.send).toHaveBeenCalledTimes(1);
    const sent = email.send.mock.calls[0][0];
    expect(sent.to).toBe("lectrice@example.com");
    expect(sent.ebookTitle).toBe(ebook.title);
    expect(sent.downloadUrl).toMatch(/^http:\/\/localhost:3000\/telechargement\/[A-Za-z0-9_-]{43}$/);

    const link = await resolveDownload({ token: tokenFromLastEmail(), format: "pdf" });
    expect(link).toContain("/storage/v1/object/sign/ebook-files/");
  });

  it("ne crée ni commande ni e-mail en double si le webhook arrive deux fois", async () => {
    const order = await createPendingOrder(ebook);
    const session = checkoutSession(order);
    await POST(webhookRequest("checkout.session.completed", session));
    const replay = await POST(webhookRequest("checkout.session.completed", session));

    expect(replay.status).toBe(200);
    expect(email.send).toHaveBeenCalledTimes(1);
    expect((await getOrder(order.orderId)).delivery_attempts).toBe(1);
  });

  it("n'envoie qu'un e-mail quand deux webhooks arrivent en même temps", async () => {
    const order = await createPendingOrder(ebook);
    const session = checkoutSession(order);
    const responses = await Promise.all([
      POST(webhookRequest("checkout.session.completed", session)),
      POST(webhookRequest("checkout.session.async_payment_succeeded", session)),
      POST(webhookRequest("checkout.session.completed", session)),
    ]);
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(email.send).toHaveBeenCalledTimes(1);
  });

  it("garde l'accès si l'e-mail échoue, puis permet le renvoi depuis l'administration", async () => {
    email.send.mockRejectedValueOnce(new Error("Resend indisponible"));
    const order = await createPendingOrder(ebook);
    const response = await POST(webhookRequest("checkout.session.completed", checkoutSession(order)));
    expect(response.status).toBe(200);

    const failed = await getOrder(order.orderId);
    expect(failed).toMatchObject({ status: "paid", delivery_status: "failed", delivery_error: "Resend indisponible" });
    const firstToken = tokenFromLastEmail();
    expect(await resolveDownload({ token: firstToken, format: "pdf" })).not.toBeNull();

    const result = await resendDelivery(order.orderId, seller.id);
    expect(result.ok).toBe(true);
    const resent = await getOrder(order.orderId);
    expect(resent).toMatchObject({ delivery_status: "sent", delivery_attempts: 2, delivery_error: null });
    expect(email.send.mock.lastCall?.[0].idempotencyKey).toBe(`livraison-${order.orderId}-2`);

    // Le nouveau lien remplace l'ancien.
    expect(await resolveDownload({ token: tokenFromLastEmail(), format: "pdf" })).not.toBeNull();
    expect(await resolveDownload({ token: firstToken, format: "pdf" })).toBeNull();
  });

  it("refuse le renvoi pour un autre vendeur ou une commande non payée", async () => {
    const order = await createPendingOrder(ebook);
    const intruder = await createSeller(await createUser());
    expect((await resendDelivery(order.orderId, seller.id)).ok).toBe(false);
    expect((await resendDelivery(order.orderId, intruder.id)).ok).toBe(false);
    expect(email.send).not.toHaveBeenCalled();
  });

  it("attend la confirmation d'un paiement différé", async () => {
    const order = await createPendingOrder(ebook);
    await POST(webhookRequest("checkout.session.completed", checkoutSession(order, { payment_status: "unpaid" })));
    expect((await getOrder(order.orderId)).status).toBe("pending");
    expect(email.send).not.toHaveBeenCalled();

    await POST(webhookRequest("checkout.session.async_payment_succeeded", checkoutSession(order)));
    expect((await getOrder(order.orderId)).status).toBe("paid");
    expect(email.send).toHaveBeenCalledTimes(1);
  });

  it("note l'échec ou l'expiration d'un paiement", async () => {
    const failed = await createPendingOrder(ebook);
    const expired = await createPendingOrder(ebook);
    await POST(webhookRequest("checkout.session.async_payment_failed", checkoutSession(failed, { payment_status: "unpaid" })));
    await POST(webhookRequest("checkout.session.expired", checkoutSession(expired, { payment_status: "unpaid" })));
    expect((await getOrder(failed.orderId)).status).toBe("failed");
    expect((await getOrder(expired.orderId)).status).toBe("expired");
  });

  it("retire l'accès après un remboursement total", async () => {
    const order = await createPendingOrder(ebook);
    const session = checkoutSession(order);
    await POST(webhookRequest("checkout.session.completed", session));
    const token = tokenFromLastEmail();

    await POST(
      webhookRequest("charge.refunded", { id: "ch_test", object: "charge", refunded: true, payment_intent: session.payment_intent }),
    );
    expect((await getOrder(order.orderId)).status).toBe("refunded");
    expect(await resolveDownload({ token, format: "pdf" })).toBeNull();
  });

  it("ne valide pas une commande dont le montant ne correspond pas", async () => {
    const order = await createPendingOrder(ebook);
    await POST(webhookRequest("checkout.session.completed", checkoutSession(order, { amount_total: 1 })));
    expect((await getOrder(order.orderId)).status).toBe("pending");
    expect(email.send).not.toHaveBeenCalled();
  });

  it("ignore une session inconnue", async () => {
    const response = await POST(
      webhookRequest("checkout.session.completed", checkoutSession({ orderId: crypto.randomUUID(), sessionId: "cs_test_inconnue" })),
    );
    expect(response.status).toBe(200);
    expect(email.send).not.toHaveBeenCalled();
  });
});

describe("paiements abandonnés", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function abandonedOrder(minutesAgo: number) {
    const order = await createPendingOrder(ebook);
    await serviceClient()
      .from("orders")
      .update({ created_at: new Date(Date.now() - minutesAgo * 60_000).toISOString() })
      .eq("id", order.orderId)
      .throwOnError();
    return order;
  }

  it("ferme les sessions expirées ou inconnues de Stripe, finalise les payées, garde les ouvertes", async () => {
    const expired = await abandonedOrder(60);
    const unknown = await abandonedOrder(60 * 30);
    const paid = await abandonedOrder(60);
    const open = await abandonedOrder(60);
    const recent = await abandonedOrder(5);
    const retrieve = vi.spyOn(stripe().checkout.sessions, "retrieve").mockImplementation((async (id: string) => {
      if (id === unknown.sessionId) throw Object.assign(new Error("No such checkout.session"), { code: "resource_missing" });
      if (id === expired.sessionId) return checkoutSession(expired, { status: "expired", payment_status: "unpaid" });
      if (id === paid.sessionId) return checkoutSession(paid);
      return checkoutSession(open, { id, status: "open", payment_status: "unpaid" });
    }) as never);

    await closeAbandonedCheckouts();

    expect((await getOrder(expired.orderId)).status).toBe("expired");
    expect((await getOrder(unknown.orderId)).status).toBe("expired");
    expect((await getOrder(paid.orderId)).status).toBe("paid");
    expect(email.send).toHaveBeenCalledTimes(1);
    expect((await getOrder(open.orderId)).status).toBe("pending");
    expect((await getOrder(recent.orderId)).status).toBe("pending");
    expect(retrieve.mock.calls.map(([id]) => id)).not.toContain(recent.sessionId);
  });

  it("ne bloque pas la page si Stripe est injoignable", async () => {
    const order = await abandonedOrder(60);
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockRejectedValue(new Error("réseau"));
    await expect(closeAbandonedCheckouts()).resolves.toBeUndefined();
    expect((await getOrder(order.orderId)).status).toBe("pending");
  });
});
