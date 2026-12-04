import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anonClient,
  cleanup,
  clientForUserId,
  createEbook,
  createPendingOrder,
  createSeller,
  createUser,
  serviceClient,
  signIn,
  type TestUser,
} from "./fixtures";

/** Règles d'accès en base : ce qu'un visiteur, un lecteur et un vendeur peuvent lire ou modifier. */

let sellerUser: TestUser;
let otherSellerUser: TestUser;
let reader: TestUser;
let seller: Awaited<ReturnType<typeof createSeller>>;
let otherSeller: Awaited<ReturnType<typeof createSeller>>;
let published: Awaited<ReturnType<typeof createEbook>>;
let draft: Awaited<ReturnType<typeof createEbook>>;
let othersEbook: Awaited<ReturnType<typeof createEbook>>;

beforeAll(async () => {
  sellerUser = await createUser();
  otherSellerUser = await createUser();
  reader = await createUser();
  seller = await createSeller(sellerUser);
  otherSeller = await createSeller(otherSellerUser);
  published = await createEbook(seller.id);
  draft = await createEbook(seller.id, { published: false });
  othersEbook = await createEbook(otherSeller.id);
});

afterAll(cleanup);

describe("visiteur anonyme", () => {
  it("voit les ebooks publiés mais pas les brouillons", async () => {
    const { data } = await anonClient().from("ebooks").select("id").in("id", [published.id, draft.id]);
    expect(data?.map((row) => row.id)).toEqual([published.id]);
  });

  it("ne lit aucune commande", async () => {
    await createPendingOrder(published);
    const { data, error } = await anonClient().from("orders").select("id");
    expect(data ?? []).toHaveLength(0);
    expect(error?.code ?? "42501").toBe("42501");
  });

  it("ne lit pas le compte lié à un vendeur", async () => {
    const { error } = await anonClient().from("sellers").select("user_id").eq("id", seller.id);
    expect(error?.code).toBe("42501");
  });

  it("ne peut rien écrire", async () => {
    const { error } = await anonClient().from("ebooks").update({ title: "Piraté" }).eq("id", published.id);
    expect(error?.code).toBe("42501");
  });
});

describe("lecteur connecté sans profil vendeur", () => {
  it("ne peut ni créer ni modifier un ebook", async () => {
    const client = await signIn(reader);
    const insert = await client.from("ebooks").insert({ seller_id: seller.id, slug: "intrus-ebook", title: "Intrus" });
    expect(insert.error?.code).toBe("42501");

    const update = await client.from("ebooks").update({ price_cents: 50 }).eq("id", published.id).select();
    expect(update.data ?? []).toHaveLength(0);
    const { data: unchanged } = await serviceClient().from("ebooks").select("price_cents").eq("id", published.id).single();
    expect(unchanged?.price_cents).toBe(990);
  });

  it("ne voit pas les ventes d'un vendeur", async () => {
    const client = await signIn(reader);
    const { data } = await client.from("orders").select("id").eq("seller_id", seller.id);
    expect(data).toEqual([]);
  });
});

describe("vendeur", () => {
  it("modifie ses ebooks et voit ses brouillons", async () => {
    const client = await signIn(sellerUser);
    const { data } = await client.from("ebooks").update({ title: "Nouveau titre" }).eq("id", draft.id).select("title");
    expect(data).toEqual([{ title: "Nouveau titre" }]);
  });

  it("ne touche pas aux ebooks d'un autre vendeur", async () => {
    const client = await signIn(sellerUser);
    const { data } = await client.from("ebooks").update({ price_cents: 50 }).eq("id", othersEbook.id).select();
    expect(data).toEqual([]);
    const insert = await client.from("ebooks").insert({ seller_id: otherSeller.id, slug: "vol-de-catalogue", title: "Vol" });
    expect(insert.error?.code).toBe("42501");
  });

  it("ne change pas la propriété d'un ebook", async () => {
    const client = await signIn(sellerUser);
    const { error } = await client.from("ebooks").update({ seller_id: otherSeller.id } as never).eq("id", draft.id);
    expect(error).not.toBeNull();
  });

  it("voit ses ventes sans les empreintes de secrets", async () => {
    const client = await signIn(sellerUser);
    const { data } = await client.from("orders").select("id").eq("seller_id", seller.id);
    expect(data?.length).toBeGreaterThan(0);
    const secrets = await client.from("orders").select("confirmation_secret_hash");
    expect(secrets.error?.code).toBe("42501");
  });
});

describe("règles de publication", () => {
  it("fige l'adresse d'un ebook dès sa première publication", async () => {
    const client = await signIn(sellerUser);
    const { error } = await client.from("ebooks").update({ slug: "nouvelle-adresse" }).eq("id", published.id);
    expect(error?.message).toContain("ebook_slug_locked");
  });

  it("refuse de publier un ebook sans fichier", async () => {
    const empty = await createEbook(seller.id, { published: false, withFile: false });
    const client = await signIn(sellerUser);
    const { error } = await client.from("ebooks").update({ status: "published" }).eq("id", empty.id);
    expect(error?.message).toContain("ebook_file_missing");
  });

  it("accepte jusqu'à 8 points « Ce que tu vas apprendre » et un nombre de pages", async () => {
    const client = await signIn(sellerUser);
    const points = ["Choisir son café", "Régler la mouture"];
    await client.from("ebooks").update({ learning_points: points, page_count: 64 }).eq("id", draft.id).throwOnError();
    const { data } = await serviceClient().from("ebooks").select("learning_points, page_count").eq("id", draft.id).single();
    expect(data).toEqual({ learning_points: points, page_count: 64 });

    const tooMany = await client.from("ebooks").update({ learning_points: Array.from({ length: 9 }, (_, i) => `Point ${i}`) }).eq("id", draft.id);
    expect(tooMany.error?.code).toBe("23514");
    const empty = await client.from("ebooks").update({ learning_points: [""] }).eq("id", draft.id);
    expect(empty.error?.code).toBe("23514");
    const pages = await client.from("ebooks").update({ page_count: 0 }).eq("id", draft.id);
    expect(pages.error?.code).toBe("23514");
  });
});

describe("catégories et mots-clés", () => {
  it("la liste des catégories est publique mais personne ne la modifie", async () => {
    const { data } = await anonClient().from("categories").select("slug, name").order("position");
    expect(data?.length).toBeGreaterThan(10);
    expect(data?.[0]).toEqual({ slug: "romans", name: "Romans" });
    const client = await signIn(sellerUser);
    const insert = await client.from("categories").insert({ slug: "piratage", name: "Piratage" });
    expect(insert.error?.code).toBe("42501");
  });

  it("accepte une catégorie de la liste et 15 mots-clés en minuscules, sans doublon", async () => {
    const client = await signIn(sellerUser);
    const keywords = Array.from({ length: 15 }, (_, i) => `mot ${i}`);
    await client.from("ebooks").update({ category_slug: "cuisine-boissons", keywords }).eq("id", draft.id).throwOnError();
    const { data } = await serviceClient().from("ebooks").select("category_slug, keywords").eq("id", draft.id).single();
    expect(data).toEqual({ category_slug: "cuisine-boissons", keywords });

    const unknown = await client.from("ebooks").update({ category_slug: "inconnue" }).eq("id", draft.id);
    expect(unknown.error?.code).toBe("23503");
    for (const invalid of [[...keywords, "mot 15"], ["Café"], ["café", "café"], ["a"]]) {
      const { error } = await client.from("ebooks").update({ keywords: invalid }).eq("id", draft.id);
      expect(error?.code).toBe("23514");
    }
  });
});

describe("rattachement des achats invités", () => {
  async function paidGuestOrder(email: string) {
    const order = await createPendingOrder(published);
    await serviceClient()
      .from("orders")
      .update({ status: "paid", customer_email: email.toLowerCase(), paid_at: new Date().toISOString() })
      .eq("id", order.orderId)
      .throwOnError();
    return order.orderId;
  }

  it("rattache un achat dont l'e-mail correspond à l'adresse confirmée du compte", async () => {
    const buyer = await createUser({ email: `Acheteuse-${Date.now()}@Foliorive.test` });
    const orderId = await paidGuestOrder(buyer.email);
    const client = await signIn(buyer);

    const { data: claimed } = await client.rpc("claim_guest_orders");
    expect(claimed).toBe(1);
    const { data } = await client.from("orders").select("id").eq("user_id", buyer.id);
    expect(data?.map((row) => row.id)).toEqual([orderId]);
  });

  it("ne rattache rien si l'e-mail diffère", async () => {
    const buyer = await createUser();
    await paidGuestOrder(`autre-${Date.now()}@foliorive.test`);
    const client = await signIn(buyer);
    const { data: claimed } = await client.rpc("claim_guest_orders");
    expect(claimed).toBe(0);
  });

  it("ne rattache rien tant que l'adresse n'est pas confirmée", async () => {
    const buyer = await createUser({ confirmed: false });
    const orderId = await paidGuestOrder(buyer.email);
    const client = clientForUserId(buyer.id);

    const { data: claimed, error } = await client.rpc("claim_guest_orders");
    expect(error).toBeNull();
    expect(claimed).toBe(0);
    const { data } = await serviceClient().from("orders").select("user_id").eq("id", orderId).single();
    expect(data?.user_id).toBeNull();
  });

  it("n'est pas appelable sans être connecté", async () => {
    const { error } = await anonClient().rpc("claim_guest_orders");
    expect(error).not.toBeNull();
  });
});

describe("liens courts", () => {
  const code = () => `t-${Math.random().toString(36).slice(2, 10)}`;

  it("le vendeur crée un lien vers son ebook, mais pas vers celui d'un autre vendeur", async () => {
    const client = await signIn(sellerUser);
    const own = await client.from("short_links").insert({ code: code(), seller_id: seller.id, ebook_id: published.id, source: "instagram" });
    expect(own.error).toBeNull();
    const foreign = await client.from("short_links").insert({ code: code(), seller_id: seller.id, ebook_id: othersEbook.id, source: "instagram" });
    expect(foreign.error?.code).toBe("42501");
    const forOther = await client.from("short_links").insert({ code: code(), seller_id: otherSeller.id, source: "instagram" });
    expect(forOther.error?.code).toBe("42501");
  });

  it("un vendeur ne voit ni ne supprime les liens d'un autre, et personne ne fausse le compteur", async () => {
    const theirs = code();
    await serviceClient().from("short_links").insert({ code: theirs, seller_id: otherSeller.id, source: "tiktok" }).throwOnError();
    const client = await signIn(sellerUser);
    const { data } = await client.from("short_links").select("code").eq("code", theirs);
    expect(data).toEqual([]);
    await client.from("short_links").delete().eq("code", theirs);
    const { count } = await serviceClient().from("short_links").select("id", { count: "exact", head: true }).eq("code", theirs);
    expect(count).toBe(1);

    const tampered = await client.from("short_links").update({ clicks: 999 }).eq("seller_id", seller.id);
    expect(tampered.error?.code).toBe("42501");
    const { error } = await anonClient().rpc("follow_short_link", { p_code: theirs });
    expect(error?.code).toBe("42501");
  });

  it("suivre un lien compte le clic, sauf pour un aperçu, et mène à la boutique si l'ebook n'est plus publié", async () => {
    const link = code();
    await serviceClient().from("short_links").insert({ code: link, seller_id: seller.id, ebook_id: draft.id, source: "instagram" }).throwOnError();
    const { data } = await serviceClient().rpc("follow_short_link", { p_code: link });
    expect(data).toEqual([{ seller_slug: seller.slug, ebook_slug: null, source: "instagram" }]);
    await serviceClient().rpc("follow_short_link", { p_code: link, p_count: false });
    const { data: row } = await serviceClient().from("short_links").select("clicks").eq("code", link).single();
    expect(row?.clicks).toBe(1);
  });
});
