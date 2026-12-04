import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getOverview, getProvenance } from "@/lib/admin-stats";
import { anonClient, cleanup, createEbook, createPendingOrder, createSeller, createUser, serviceClient, signIn, type TestUser } from "./fixtures";

const auth = vi.hoisted(() => ({ staff: false }));
vi.mock("@/lib/auth", () => ({ getAdminContext: async () => (auth.staff ? { isPlatformAdmin: true } : null) }));

const { POST } = await import("@/app/api/visite/route");

let sellerUser: TestUser;
let seller: Awaited<ReturnType<typeof createSeller>>;
let ebook: Awaited<ReturnType<typeof createEbook>>;

beforeAll(async () => {
  sellerUser = await createUser();
  seller = await createSeller(sellerUser);
  ebook = await createEbook(seller.id);
});

afterAll(async () => {
  await serviceClient().from("traffic_daily").delete().eq("seller_id", seller.id);
  await serviceClient().from("activity_log").delete().eq("seller_id", seller.id);
  await cleanup();
});

function visit(body: unknown, userAgent = "Mozilla/5.0 (iPhone)", cookie = "") {
  return POST(
    new Request("http://localhost:3000/api/visite", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "user-agent": userAgent, "content-type": "application/json", cookie },
    }),
  );
}

async function views(source: string) {
  const { data } = await serviceClient()
    .from("traffic_daily")
    .select("views")
    .eq("seller_id", seller.id)
    .eq("ebook_id", ebook.id)
    .eq("source", source)
    .maybeSingle();
  return data?.views ?? 0;
}

describe("mesure des visites", () => {
  it("additionne les visites par jour, page et origine", async () => {
    const body = { source: "tiktok", page: "ebook", sellerId: seller.id, ebookId: ebook.id };
    expect((await visit(body)).status).toBe(204);
    await Promise.all([visit(body), visit(body)]);
    expect(await views("tiktok")).toBe(3);
  });

  it("ignore les robots et refuse une demande invalide", async () => {
    await visit({ source: "instagram", page: "ebook", sellerId: seller.id, ebookId: ebook.id }, "Googlebot/2.1");
    expect(await views("instagram")).toBe(0);
    expect((await visit({ source: "PAS VALIDE", page: "ebook" })).status).toBe(400);
    expect((await visit("pas du json")).status).toBe(400);
  });

  it("ne compte pas les passages du vendeur ou de l'administrateur connecté", async () => {
    const body = { source: "pinterest", page: "ebook", sellerId: seller.id, ebookId: ebook.id };
    const session = "sb-127-auth-token=base64-xyz";
    auth.staff = true;
    expect((await visit(body, undefined, session)).status).toBe(204);
    expect(await views("pinterest")).toBe(0);
    auth.staff = false;
    // Un lecteur connecté (ni vendeur ni administrateur) reste compté.
    await visit(body, undefined, session);
    expect(await views("pinterest")).toBe(1);
    // Les totaux vérifiés plus bas ne comptent pas ce passage de test.
    await serviceClient().from("traffic_daily").delete().eq("seller_id", seller.id).eq("source", "pinterest").throwOnError();
  });

  it("garde un annuaire ou une campagne sous son nom, sur la période choisie", async () => {
    const body = { source: "producthunt", page: "ebook", sellerId: seller.id, ebookId: ebook.id, country: "BE" };
    expect((await visit(body)).status).toBe(204);
    expect((await visit({ ...body, country: "Belgique" })).status).toBe(400);
    const week = await getProvenance(seller.id, 7);
    expect(week.sources.find((row) => row.source === "producthunt")).toMatchObject({ label: "producthunt", channel: "campagnes", visits: 1 });
    expect(week.channels.find((row) => row.channel === "reseaux")).toMatchObject({ label: "Réseaux sociaux", visits: 3 });
    expect(week.visitorCountries.find((row) => row.code === "BE")).toMatchObject({ name: "Belgique", visits: 1 });
    expect(week.daily).toHaveLength(7);
    expect(week.daily.at(-1)?.visits).toBe(4);
  });

  it("efface les compteurs de plus de 25 mois", async () => {
    const old = new Date();
    old.setMonth(old.getMonth() - 26);
    await serviceClient()
      .from("traffic_daily")
      .insert({ day: old.toISOString().slice(0, 10), source: "direct", page: "ebook", seller_id: seller.id, ebook_id: ebook.id, views: 4 })
      .throwOnError();
    const { data: purged } = await serviceClient().rpc("purge_old_traffic").throwOnError();
    expect(purged).toBeGreaterThanOrEqual(1);
    expect(await views("direct")).toBe(0);
    expect((await anonClient().rpc("purge_old_traffic")).error).not.toBeNull();
  });

  it("n'est lisible ni par un visiteur ni par un compte", async () => {
    const anonymous = await anonClient().from("traffic_daily").select("views");
    expect(anonymous.error?.code).toBe("42501");
    const client = await signIn(sellerUser);
    const signedIn = await client.from("traffic_daily").select("views");
    expect(signedIn.error?.code).toBe("42501");
    const rpc = await anonClient().rpc("record_visit", { p_source: "tiktok", p_page: "accueil" });
    expect(rpc.error).not.toBeNull();
  });
});

describe("chiffres de l'administration", () => {
  it("relient les visites et les ventes à leur origine, dans le périmètre du vendeur", async () => {
    const order = await createPendingOrder(ebook);
    await serviceClient()
      .from("orders")
      .update({ status: "paid", paid_at: new Date().toISOString(), source: "tiktok", customer_country: "FR", customer_email: "a@example.com" })
      .eq("id", order.orderId)
      .throwOnError();

    const provenance = await getProvenance(seller.id);
    const tiktok = provenance.sources.find((row) => row.source === "tiktok");
    expect(tiktok).toMatchObject({ visits: 3, sales: 1, cents: 990 });
    expect(provenance.countries).toEqual([{ code: "FR", name: "France", flag: "🇫🇷", sales: 1, cents: 990 }]);

    const overview = await getOverview(seller.id);
    expect(overview.revenue.current).toBe(990);
    expect(overview.sales.current).toBe(1);
    expect(overview.daily).toHaveLength(30);
    expect(overview.daily.at(-1)?.cents).toBe(990);
    expect(overview.topEbooks[0]).toMatchObject({ ebookId: ebook.id, sales: 1 });

    const other = await createSeller(await createUser());
    const elsewhere = await getOverview(other.id);
    expect(elsewhere.revenue.current).toBe(0);
  });

  it("garde le journal et les administrateurs hors de portée des comptes", async () => {
    const client = await signIn(sellerUser);
    expect((await client.from("activity_log").select("id")).error?.code).toBe("42501");
    const admins = await client.from("platform_admins").select("user_id");
    expect(admins.data ?? []).toEqual([]);
    const self = await client.from("platform_admins").insert({ user_id: sellerUser.id });
    expect(self.error?.code).toBe("42501");
  });
});
