import { Suspense } from "react";
import { AdminSkeleton } from "../_components/admin-skeleton";
import type { Metadata } from "next";
import Image from "next/image";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { publicMediaUrl } from "@/lib/storage";
import { CopyLinkButton } from "../_components/copy-link-button";
import { ProfileForm } from "../_components/profile-form";
import { UploadField } from "../_components/upload-field";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const { seller } = await requireSeller("/admin/profil");
  const avatarUrl = publicMediaUrl(seller.avatar_path);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <h1 className="mb-6 text-3xl">Profil</h1>
        <ProfileForm
          profile={{
            displayName: seller.display_name,
            slug: seller.slug,
            bio: seller.bio,
            legalName: seller.legal_name,
            legalAddress: seller.legal_address,
            legalSiret: seller.legal_siret,
            contactEmail: seller.contact_email,
            vatNotice: seller.vat_notice,
          }}
        />
      </section>

      <aside className="space-y-6">
        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-xl">Photo ou logo</h2>
          {avatarUrl ? (
            <div className="relative size-28 overflow-hidden rounded-full bg-muted">
              <Image src={avatarUrl} alt="Photo actuelle" fill sizes="112px" className="object-cover" />
            </div>
          ) : null}
          <UploadField
            kind="avatar"
            label={avatarUrl ? "Remplacer l'image" : "Ajouter une image"}
            hint="JPG, PNG ou WebP, 5 Mo au maximum. Une image carrée rend mieux."
          />
        </section>
        <section className="space-y-3 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-xl">Lien pour ta bio</h2>
          <p className="break-all text-sm text-muted-foreground">{siteUrl(`/boutique/${seller.slug}`)}</p>
          <CopyLinkButton url={siteUrl(`/boutique/${seller.slug}`)} label="Copier le lien" />
        </section>
      </aside>
    </div>
  );
}
