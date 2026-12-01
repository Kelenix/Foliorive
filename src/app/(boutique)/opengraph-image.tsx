import { ImageResponse } from "next/og";
import { BrandOgImage, OG_SIZE } from "@/lib/og";

export const alt = "Foliorive : trouve ta prochaine lecture.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(<BrandOgImage />, size);
}
