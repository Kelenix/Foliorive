"use client";

import { Notice, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PageShell>
      <Notice title="Un souci est survenu." action={<Button onClick={reset}>Réessayer</Button>}>
        <p>La page n&apos;a pas pu se charger. Réessaie dans un instant.</p>
      </Notice>
    </PageShell>
  );
}
