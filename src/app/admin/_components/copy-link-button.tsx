"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyLinkButton({ url, label = "Copier le lien public" }: { url: string; label?: string }) {
  const [copied, setCopied] = useState<boolean | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" onClick={copy}>
        {copied ? "Lien copié" : label}
      </Button>
      {copied === false ? (
        <span className="text-xs text-muted-foreground">
          Copie impossible ici. Lien : <span className="select-all break-all">{url}</span>
        </span>
      ) : null}
    </span>
  );
}
