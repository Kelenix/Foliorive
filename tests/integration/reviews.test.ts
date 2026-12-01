import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anonClient,
  cleanup,
  createEbook,
  createPendingOrder,
  createSeller,
  createUser,
  serviceClient,
  signIn,
  type TestUser,
} from "./fixtures";

/** Avis des lecteurs : seul un acheteur écrit, chacun ne touche qu'à son avis, la modération reste au serveur. */

let buyer: TestUser;
let otherBuyer: TestUser;
let stranger: TestUser;
let ebook: Awaited<ReturnType<typeof createEbook>>;

async function paidOrder(userId: string) {
  const order = await createPendingOrder(ebook, { userId });
  await serviceClient().from("orders").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", order.orderId).throwOnError();
}

beforeAll(async () => {
  const seller = await createSeller(await createUser());
  ebook = await createEbook(seller.id);
  [buyer, otherBuyer, stranger] = await Promise.all([createUser(), createUser(), createUser()]);
  await paidOrder(buyer.id);
  await paidOrder(otherBuyer.id);
});

afterAll(cleanup);

async function ownReview(user: TestUser) {
  const { data } = await serviceClient().from("reviews").select("*").eq("ebook_id", ebook.id).eq("user_id", user.id).single();
  return data!;
}

describe("écrire un avis", () => {
  it("refuse un lecteur qui n'a pas acheté l'ebook", async () => {
    const client = await signIn(stranger);
    const { error } = await client.from("reviews").insert({ ebook_id: ebook.id, user_id: stranger.id, author_name: "Intrus", rating: 1 });
    expect(error?.code).toBe("42501");
  });

  it("refuse un avis au nom d'un autre compte", async () => {
    const client = await signIn(stranger);
    const { error } = await client.from("reviews").insert({ ebook_id: ebook.id, user_id: buyer.id, author_name: "Faux", rating: 5 });
    expect(error?.code).toBe("42501");
  });

  it("accepte l'avis d'un acheteur, une seule fois", async () => {
    const client = await signIn(buyer);
    const first = await client.from("reviews").insert({ ebook_id: ebook.id, user_id: buyer.id, author_name: "Léa", rating: 4, body: "Très bien." });
    expect(first.error).toBeNull();
    const second = await client.from("reviews").insert({ ebook_id: ebook.id, user_id: buyer.id, author_name: "Léa", rating: 5 });
    expect(second.error?.code).toBe("23505");

    const other = await signIn(otherBuyer);
    await other.from("reviews").insert({ ebook_id: ebook.id, user_id: otherBuyer.id, author_name: "Malik", rating: 2 }).throwOnError();
  });
});

describe("lire les avis", () => {
  it("montre les avis publiés à tous, sans le compte de leur auteur", async () => {
    const { data } = await anonClient().from("reviews").select("author_name, rating").eq("ebook_id", ebook.id).order("author_name");
    expect(data).toEqual([
      { author_name: "Léa", rating: 4 },
      { author_name: "Malik", rating: 2 },
    ]);
    const { error } = await anonClient().from("reviews").select("user_id").eq("ebook_id", ebook.id);
    expect(error?.code).toBe("42501");
  });

  it("calcule la note moyenne des avis publiés", async () => {
    const { data } = await anonClient().from("ebook_ratings").select("review_count, rating_avg").eq("ebook_id", ebook.id).single();
    expect(data).toEqual({ review_count: 2, rating_avg: 3 });
  });
});

describe("modifier un avis", () => {
  it("ne laisse personne toucher à l'avis d'un autre", async () => {
    const client = await signIn(otherBuyer);
    const { id } = await ownReview(buyer);
    await client.from("reviews").update({ rating: 1 }).eq("id", id);
    await client.from("reviews").delete().eq("id", id);
    expect((await ownReview(buyer)).rating).toBe(4);
  });

  it("ne laisse pas l'auteur se republier lui-même un avis masqué", async () => {
    const { id } = await ownReview(otherBuyer);
    await serviceClient().from("reviews").update({ status: "hidden", moderation_reason: "propos" }).eq("id", id).throwOnError();

    const client = await signIn(otherBuyer);
    const { error } = await client.from("reviews").update({ status: "published" }).eq("id", id);
    expect(error?.code).toBe("42501");

    const { data } = await anonClient().from("reviews").select("id").eq("id", id);
    expect(data).toEqual([]);
    const rating = await anonClient().from("ebook_ratings").select("review_count").eq("ebook_id", ebook.id).single();
    expect(rating.data?.review_count).toBe(1);
  });

  it("affiche de nouveau un avis masqué que son auteur corrige", async () => {
    const client = await signIn(otherBuyer);
    const { data: visible } = await client.from("reviews").select("moderation_reason").eq("ebook_id", ebook.id).eq("status", "hidden");
    expect(visible).toEqual([{ moderation_reason: "propos" }]);

    await client.from("reviews").update({ body: "Pas pour moi, mais bien écrit." }).eq("ebook_id", ebook.id).throwOnError();
    const review = await ownReview(otherBuyer);
    expect(review.status).toBe("published");
    expect(review.moderation_reason).toBeNull();
  });

  it("exige une raison pour masquer un avis", async () => {
    const { id } = await ownReview(otherBuyer);
    const { error } = await serviceClient().from("reviews").update({ status: "hidden" }).eq("id", id);
    expect(error?.code).toBe("23514");
  });

  it("laisse l'auteur supprimer son avis", async () => {
    const client = await signIn(otherBuyer);
    await client.from("reviews").delete().eq("ebook_id", ebook.id).throwOnError();
    const { data } = await serviceClient().from("reviews").select("user_id").eq("ebook_id", ebook.id);
    expect(data).toEqual([{ user_id: buyer.id }]);
  });
});
