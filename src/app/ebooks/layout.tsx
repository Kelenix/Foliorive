import type { ReactNode } from "react";
import { PublicChrome } from "@/components/public-chrome";

export default function Layout({ children }: { children: ReactNode }) {
  return <PublicChrome>{children}</PublicChrome>;
}
