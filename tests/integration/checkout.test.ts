import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { hashToken } from "@/lib/security";
import { stripe } from "@/lib/stripe";
import { cleanup, createEbook, createSeller, createUser, serviceClient } from "./fixtures";

const auth = vi.hoisted(() => ({ user: null as { id: string; email: string } | null }));
vi.mock("@/lib/auth", () => ({ getCurrentUser: async () => auth.user }));

const { POST } = await import("@/app/api/checkout/route");
const { startCheckout } = await import("@/lib/orders/checkout");

let seller: Awaited<ReturnType<typeof createSeller>>;
let published: Awaited<ReturnType<typeof createEbook>>;
let draft: Awaited<ReturnType<typeof createEbook>>;

beforeAll(async () => {
  seller = await createSeller(await createUser());
  published = await createEbook(seller.id, { priceCents: 1490 });
  draft = await createEbook(seller.id, { published: false });
});

afterEach(() => {
  vi.restoreAllMocks();
  auth.user = null;
});
afterAll(cleanup);

function mockStripeSession() {
  return vi.spyOn(stripe().checkout.sessions, "create").mockImplementation(
    async (params) =>
      ({ id: `cs_test_${params?.client_reference_id}`, url: "https://checkout.stripe.com/c/pay/test" }) as never,
  );
}

describe("création de la session de paiement", () => {
  it("prend le prix en base et crée une commande en attente", async () => {
    const create = mockStripeSession();
    const result = await startCheckout(published.id, null);
    if (!result.ok) throw new Error("paiement refusé");

    const params = create.mock.calls[0][0]!;
    expect(params.mode).toBe("payment");
    expect(params.line_items?.[0].price_data?.unit_amount).toBe(1490);
    expect(params.line_items?.[0].price_data?.currency).toBe("eur");
    expect(params.consent_collection?.terms_of_service).toBe("required");
    expect(params.customer_email).toBeUndefined();
    const expiresIn = params.expires_at! - Date.now() / 1000;
    expect(expiresIn).toBeGreaterThan(30 * 60);
    expect(expiresIn).toBeLessThanOrEqual(35 * 60);
    expect(params.success_url).toBe(`http://localhost:3000/commande/${result.orderId}`);

    const { data: order } = await serviceClient().from("orders").select("*").eq("id", result.orderId).single();
    expect(order).toMatchObject({
      status: "pending",
      amount_cents: 1490,
      seller_id: seller.id,
      user_id: null,
      stripe_checkout_session_id: `cs_test_${result.orderId}`,
      confirmation_secret_hash: hashToken(result.confirmationSecret),
    });
  });

  it("préremplit l'e-mail et associe la commande au compte connecté", async () => {
    const create = mockStripeSession();
    const buyer = await createUser();
    const result = await startCheckout(published.id, { id: buyer.id, email: buyer.email, firstName: null });
    if (!result.ok) throw new Error("paiement refusé");

    expect(create.mock.calls[0][0]?.customer_email).toBe(buyer.email);
    const { data: order } = await serviceClient().from("orders").select("user_id").eq("id", result.orderId).single();
    expect(order?.user_id).toBe(buyer.id);
  });

  it("applique le prix promo en cours et garde le prix normal et l'origine", async () => {
    const create = mockStripeSession();
    const promo = await createEbook(seller.id, { priceCents: 1000 });
    await serviceClient()
      .from("ebooks")
      .update({ sale_price_cents: 690, sale_starts_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("id", promo.id)
      .throwOnError();

    const result = await startCheckout(promo.id, null, "tiktok");
    if (!result.ok) throw new Error("paiement refusé");
    expect(create.mock.calls[0][0]?.line_items?.[0].price_data?.unit_amount).toBe(690);
    const { data: order } = await serviceClient().from("orders").select("amount_cents, list_price_cents, source").eq("id", result.orderId).single();
    expect(order).toEqual({ amount_cents: 690, list_price_cents: 1000, source: "tiktok" });
  });

  it("ignore une promotion terminée", async () => {
    const create = mockStripeSession();
    const ended = await createEbook(seller.id, { priceCents: 1000 });
    await serviceClient()
      .from("ebooks")
      .update({ sale_price_cents: 690, sale_ends_at: new Date(Date.now() - 60_000).toISOString() })
      .eq("id", ended.id)
      .throwOnError();
    await startCheckout(ended.id, null);
    expect(create.mock.calls[0][0]?.line_items?.[0].price_data?.unit_amount).toBe(1000);
  });

  it("refuse un ebook non publié sans contacter Stripe", async () => {
    const create = mockStripeSession();
    expect(await startCheckout(draft.id, null)).toEqual({ ok: false, reason: "unavailable" });
    expect(create).not.toHaveBeenCalled();
  });
});

describe("POST /api/checkout", () => {
  function buy(ebookId: string) {
    const body = new FormData();
    body.set("ebookId", ebookId);
    return POST(new Request("http://localhost:3000/api/checkout", { method: "POST", body }));
  }

  it("redirige vers Stripe et pose un cookie d'accès protégé", async () => {
    mockStripeSession();
    const response = await buy(published.id);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("https://checkout.stripe.com/c/pay/test");
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^foliorive_commande_[0-9a-f-]{36}=/);
    expect(cookie).toContain("HttpOnly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
  });

  it("revient sur la fiche avec un message si Stripe échoue", async () => {
    vi.spyOn(stripe().checkout.sessions, "create").mockRejectedValue(new Error("Stripe indisponible"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const body = new FormData();
    body.set("ebookId", published.id);
    const response = await POST(
      new Request("http://localhost:3000/api/checkout", {
        method: "POST",
        body,
        headers: { referer: `http://localhost:3000/ebooks/${published.slug}` },
      }),
    );
    expect(response.headers.get("location")).toBe(`http://localhost:3000/ebooks/${published.slug}?erreur=paiement`);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("transmet l'origine de la visite et ignore une valeur inconnue", async () => {
    mockStripeSession();
    const body = new FormData();
    body.set("ebookId", published.id);
    body.set("source", "instagram");
    await POST(new Request("http://localhost:3000/api/checkout", { method: "POST", body }));
    body.set("source", "<script>");
    await POST(new Request("http://localhost:3000/api/checkout", { method: "POST", body }));
    const { data } = await serviceClient().from("orders").select("source").eq("ebook_id", published.id).order("created_at", { ascending: false }).limit(2);
    expect(data?.map((row) => row.source)).toEqual(["direct", "instagram"]);
  });

  it("ignore un identifiant invalide", async () => {
    const create = mockStripeSession();
    const response = await buy("pas-un-uuid");
    expect(response.headers.get("location")).toBe("http://localhost:3000/");
    expect(create).not.toHaveBeenCalled();
  });
});
