import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { ORDER_COOKIE_MAX_AGE, orderCookieName, startCheckout } from "@/lib/orders/checkout";
import { isTrafficSource } from "@/lib/traffic";

const inputSchema = z.object({ ebookId: z.uuid() });

/** « Acheter l'ebook » : crée la commande et la session Stripe, puis redirige vers Checkout. */
export async function POST(request: Request) {
  const form = await request.formData();
  const input = inputSchema.safeParse({ ebookId: form.get("ebookId") });
  if (!input.success) {
    return NextResponse.redirect(siteUrl("/"), 303);
  }

  try {
    const user = await getCurrentUser();
    const source = form.get("source");
    const result = await startCheckout(input.data.ebookId, user, isTrafficSource(source) ? source : "direct");
    if (!result.ok) return NextResponse.redirect(siteUrl("/"), 303);

    const response = NextResponse.redirect(result.checkoutUrl, 303);
    response.cookies.set(orderCookieName(result.orderId), result.confirmationSecret, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ORDER_COOKIE_MAX_AGE,
    });
    return response;
  } catch (error) {
    console.error("[paiement] création de la session impossible", error);
    const referer = request.headers.get("referer");
    const back = referer?.startsWith(siteUrl("/ebooks/")) ? new URL(referer) : new URL(siteUrl("/"));
    back.searchParams.set("erreur", "paiement");
    return NextResponse.redirect(back, 303);
  }
}
