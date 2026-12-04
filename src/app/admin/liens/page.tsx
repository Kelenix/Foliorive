import type { Metadata } from "next";
import { Suspense } from "react";
import { listSellerEbooks, listShortLinks } from "@/lib/admin";
import { requireSeller } from "@/lib/auth";
import { siteUrl } from "@/lib/env";
import { shortLinkSourceLabel } from "@/lib/short-links";
import { AdminSkeleton } from "../_components/admin-skeleton";
import { CopyLinkButton } from "../_components/copy-link-button";
import { PageHeader, Panel } from "../_components/dashboard";
import { DeleteShortLinkButton, ShortLinkForm } from "../_components/short-link-form";

export const metadata: Metadata = { title: "Liens courts" };

export default function ShortLinksPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <ShortLinks />
    </Suspense>
  );
}

async function ShortLinks() {
  const { seller } = await requireSeller("/admin/liens");
  const [links, ebooks] = await Promise.all([listShortLinks(seller.id), listSellerEbooks(seller.id)]);
  const host = new URL(siteUrl()).host;

  return (
    <>
      <PageHeader
        title="Liens courts"
        description={`Des liens faciles à mettre dans ta bio Instagram ou TikTok, comme ${host}/ig. Chaque lien compte ses clics et indique d'où viennent tes visiteurs.`}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel title="Nouveau lien">
          <ShortLinkForm host={host} ebooks={ebooks.map(({ id, title }) => ({ id, title }))} />
        </Panel>

        <Panel title="Mes liens" description={links.length === 0 ? "Aucun lien pour l'instant." : undefined}>
          {links.length > 0 ? (
            <ul className="divide-y divide-encre/10">
              {links.map((link) => (
                <li key={link.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="break-all font-heading text-lg">
                      {host}/{link.code}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Vers {link.ebookTitle ? `« ${link.ebookTitle} »` : "ta boutique"} · {shortLinkSourceLabel(link.source)} ·{" "}
                      {link.clicks} clic{link.clicks > 1 ? "s" : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <CopyLinkButton url={siteUrl(`/${link.code}`)} label="Copier" />
                    <DeleteShortLinkButton id={link.id} />
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </Panel>
      </div>
    </>
  );
}
