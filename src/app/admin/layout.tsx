import type { Metadata } from "next";
import { Suspense } from "react";
import { getAdminContext } from "@/lib/auth";
import { AdminNav } from "./_components/admin-nav";

export const metadata: Metadata = {
  title: { default: "Administration", template: "%s · Administration Foliorive" },
  robots: { index: false, follow: false },
};

async function Navigation() {
  const context = await getAdminContext();
  if (!context) return null;
  return (
    <AdminNav
      access={{ isPlatformAdmin: context.isPlatformAdmin, isSeller: context.seller !== null, email: context.user.email }}
    />
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-dvh flex-col bg-ivoire lg:flex-row">
      <Suspense fallback={<div className="hidden w-72 shrink-0 border-r border-encre/10 bg-papier lg:block" />}>
        <Navigation />
      </Suspense>
      <div className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">{children}</div>
    </div>
  );
}
