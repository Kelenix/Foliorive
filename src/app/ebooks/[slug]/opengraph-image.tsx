import { ImageResponse } from "next/og";
import { getPublishedEbook } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { BrandOgImage, loadCoverForOg, OG_COLORS, OG_SIZE, OgMark } from "@/lib/og";

export const alt = "Couverture, titre et prix de l'ebook sur Foliorive";
export const size = OG_SIZE;
export const contentType = "image/png";

const { vert, ivoire, peche, encre } = OG_COLORS;

/** Aperçu partagé d'un ebook : sa couverture, son titre, son auteur et son prix du jour. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ebook = await getPublishedEbook(slug);
  if (!ebook) return new ImageResponse(<BrandOgImage />, size);
  const cover = await loadCoverForOg(ebook.coverUrl);

  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: ivoire, color: encre }}>
      {cover ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 470, height: "100%", background: peche }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- image générée, pas une page */}
          <img src={cover} alt="" width={300} height={450} style={{ borderRadius: 8, objectFit: "cover", transform: "rotate(-3deg)", boxShadow: "0 24px 48px rgba(28,41,40,0.35)" }} />
        </div>
      ) : null}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: "64px 72px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: vert }}>
          <div style={{ display: "flex", padding: 8, borderRadius: 12, background: vert }}>
            <OgMark size={30} />
          </div>
          <div style={{ fontSize: 34, fontWeight: 700 }}>Foliorive</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: ebook.title.length > 40 ? 54 : 68, fontWeight: 700, lineHeight: 1.05 }}>{ebook.title}</div>
          <div style={{ fontSize: 32, color: "#4B5A58" }}>{`de ${ebook.authorName}`}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex", padding: "14px 28px", borderRadius: 999, background: vert, color: ivoire, fontSize: 40, fontWeight: 700 }}>
            {formatPrice(ebook.priceCents, ebook.currency)}
          </div>
          {ebook.onSale ? (
            <div style={{ fontSize: 30, color: "#4B5A58", textDecoration: "line-through" }}>{formatPrice(ebook.listPriceCents, ebook.currency)}</div>
          ) : null}
        </div>
      </div>
    </div>,
    size,
  );
}
