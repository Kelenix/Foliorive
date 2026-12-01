import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getOrderByDownloadToken, getOrderForViewer, refreshPendingOrder, resolveDownload } from "@/lib/orders/access";
import { randomToken } from "@/lib/security";
import { stripe } from "@/lib/stripe";
import { checkoutSession, cleanup, createEbook, createPendingOrder, createSeller, createUser, getOrder, serviceClient } from "./fixtures";

const email = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/email/delivery", () => ({ sendDeliveryEmail: email.send }));

let ebook: Awaited<ReturnType<typeof createEbook>>;

beforeAll(async () => {
  const seller = await createSeller(await createUser());
  ebook = await createEbook(seller.id);
});

afterEach(() => {
  vi.restoreAllMocks();
  email.send.mockReset();
});
afterAll(cleanup);

async function markPaid(orderId: string) {
  await serviceClient()
    .from("orders")
    .update({ status: "paid", paid_at: new Date().toISOString(), customer_email: "lecteur@example.com" })
    .eq("id", orderId)
    .throwOnError();
}

describe("page de confirmation de commande", () => {
  it("s'ouvre avec le cookie posé au moment de l'achat", async () => {
    const order = await createPendingOrder(ebook);
    const viewed = await getOrderForViewer(order.orderId, { cookieSecret: order.secret });
    expect(viewed).toMatchObject({ id: order.orderId, status: "pending", ebookTitle: ebook.title, formats: ["pdf"] });
  });

  it("reste fermée à une autre personne, même avec l'adresse de la page", async () => {
    const order = await createPendingOrder(ebook);
    const stranger = await createUser();
    expect(await getOrderForViewer(order.orderId, {})).toBeNull();
    expect(await getOrderForViewer(order.orderId, { cookieSecret: randomToken() })).toBeNull();
    expect(await getOrderForViewer(order.orderId, { userId: stranger.id })).toBeNull();
    expect(await getOrderForViewer("pas-un-uuid", { cookieSecret: order.secret })).toBeNull();
  });

  it("s'ouvre pour le compte propriétaire de la commande", async () => {
    const buyer = await createUser();
    const order = await createPendingOrder(ebook, { userId: buyer.id });
    expect(await getOrderForViewer(order.orderId, { userId: buyer.id })).not.toBeNull();
  });

  it("finalise la commande si Stripe confirme avant le webhook", async () => {
    const order = await createPendingOrder(ebook);
    email.send.mockResolvedValue(undefined);
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockResolvedValue(checkoutSession(order) as never);

    const viewed = await refreshPendingOrder(order.orderId, { cookieSecret: order.secret });
    expect(viewed?.status).toBe("paid");
    expect(email.send).toHaveBeenCalledTimes(1);
  });

  it("affiche l'attente si Stripe est injoignable", async () => {
    const order = await createPendingOrder(ebook);
    vi.spyOn(stripe().checkout.sessions, "retrieve").mockRejectedValue(new Error("réseau"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const viewed = await refreshPendingOrder(order.orderId, { cookieSecret: order.secret });
    expect(viewed?.status).toBe("pending");
    expect((await getOrder(order.orderId)).status).toBe("pending");
  });
});

describe("téléchargement", () => {
  it("n'est possible qu'une fois la commande payée", async () => {
    const order = await createPendingOrder(ebook);
    const request = { orderId: order.orderId, format: "pdf" as const, credentials: { cookieSecret: order.secret } };
    expect(await resolveDownload(request)).toBeNull();
    await markPaid(order.orderId);
    expect(await resolveDownload(request)).toContain("/object/sign/ebook-files/");
  });

  it("produit un lien valable 5 minutes, avec un nom de fichier propre", async () => {
    const order = await createPendingOrder(ebook);
    await markPaid(order.orderId);
    const link = await resolveDownload({ orderId: order.orderId, format: "pdf", credentials: { cookieSecret: order.secret } });
    const signed = new URL(link!);
    const payload = JSON.parse(Buffer.from(signed.searchParams.get("token")!.split(".")[1], "base64url").toString());
    expect(payload.exp - payload.iat).toBe(300);
    expect(signed.searchParams.get("download")).toBe(`${ebook.slug}.pdf`);

    const file = await fetch(link!);
    expect(file.status).toBe(200);
    expect((await file.text()).startsWith("%PDF")).toBe(true);
  });

  it("refuse un format absent, un jeton inconnu ou un demandeur sans accès", async () => {
    const order = await createPendingOrder(ebook);
    await markPaid(order.orderId);
    expect(await resolveDownload({ orderId: order.orderId, format: "epub", credentials: { cookieSecret: order.secret } })).toBeNull();
    expect(await resolveDownload({ orderId: order.orderId, format: "pdf", credentials: {} })).toBeNull();
    expect(await resolveDownload({ token: randomToken(), format: "pdf" })).toBeNull();
    expect(await getOrderByDownloadToken("trop-court")).toBeNull();
  });

  it("reste ouvert aux acheteurs d'un ebook dépublié", async () => {
    const order = await createPendingOrder(ebook);
    await markPaid(order.orderId);
    await serviceClient().from("ebooks").update({ status: "unpublished" }).eq("id", ebook.id).throwOnError();
    try {
      const link = await resolveDownload({ orderId: order.orderId, format: "pdf", credentials: { cookieSecret: order.secret } });
      expect(link).not.toBeNull();
    } finally {
      await serviceClient().from("ebooks").update({ status: "published" }).eq("id", ebook.id).throwOnError();
    }
  });
});
