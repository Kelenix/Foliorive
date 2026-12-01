import { brand } from "@/lib/brand";

/** Format des images de partage (WhatsApp, Facebook, X, LinkedIn…). */
export const OG_SIZE = { width: 1200, height: 630 };

const { vert, ivoire, peche, encre } = brand.colors;

/** Pictogramme Foliorive : une page au coin pêche. */
export function OgMark({ size = 56 }: { size?: number }) {
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size * 1.15,
        borderRadius: size * 0.18,
        backgroundImage: `linear-gradient(225deg, ${peche} 0%, ${peche} 27%, ${ivoire} 27%, ${ivoire} 100%)`,
      }}
    />
  );
}

/** Image de partage de la marque : accueil, pages d'information, ebook introuvable. */
export function BrandOgImage() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        background: vert,
        color: ivoire,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <OgMark />
        <div style={{ fontSize: 52, fontWeight: 700 }}>{brand.name}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.02, maxWidth: 950 }}>Trouve ta prochaine lecture.</div>
        <div style={{ fontSize: 36, color: peche }}>{brand.tagline}</div>
      </div>
    </div>
  );
}

/**
 * Couverture prête pour l'image de partage : seuls le PNG et le JPEG sont lisibles par le
 * générateur. Pour un autre format, l'image se contente du titre et du prix.
 */
export async function loadCoverForOg(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (!isPng && !isJpeg) return null;
    return `data:image/${isPng ? "png" : "jpeg"};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

export const OG_COLORS = { vert, ivoire, peche, encre };
