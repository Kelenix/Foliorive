"use client";

import { Plus, X } from "lucide-react";
import { type KeyboardEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KEYWORD_LENGTH, MAX_KEYWORDS, normalizeKeyword } from "@/lib/ebook-details";

/**
 * Mots-clés sous forme d'étiquettes. Un mot-clé s'ajoute avec Entrée, une virgule, le bouton
 * « Ajouter » ou en quittant le champ ; plusieurs mots collés avec des virgules sont séparés.
 * Le serveur reçoit la liste dans un champ caché « keywords », séparée par des virgules.
 */
export function KeywordsField({ defaultValue, error }: { defaultValue: string[]; error?: string }) {
  const id = useId();
  const [keywords, setKeywords] = useState(defaultValue);
  const [draft, setDraft] = useState("");
  const full = keywords.length >= MAX_KEYWORDS;

  function add(raw: string) {
    const fresh = raw
      .split(",")
      .map(normalizeKeyword)
      .filter((keyword) => keyword.length >= KEYWORD_LENGTH.min);
    setKeywords((current) => [...new Set([...current, ...fresh])].slice(0, MAX_KEYWORDS));
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault(); // Entrée ne doit pas envoyer le formulaire
      add(draft);
    } else if (event.key === "Backspace" && draft === "" && keywords.length > 0) {
      setKeywords((current) => current.slice(0, -1));
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Mots-clés (facultatif)</Label>
      <input type="hidden" name="keywords" value={keywords.join(",")} />
      {keywords.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Mots-clés ajoutés">
          {keywords.map((keyword) => (
            <li key={keyword} className="inline-flex items-center gap-1 rounded-full bg-peche-pale py-1 pl-3 pr-1 text-sm">
              {keyword}
              <button
                type="button"
                onClick={() => setKeywords((current) => current.filter((item) => item !== keyword))}
                className="rounded-full p-1 text-muted-foreground hover:bg-encre/10 hover:text-encre"
                aria-label={`Retirer le mot-clé ${keyword}`}
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          onChange={(event) => (event.target.value.includes(",") ? add(event.target.value) : setDraft(event.target.value))}
          onKeyDown={onKeyDown}
          onBlur={() => draft.trim() && add(draft)}
          disabled={full}
          placeholder={full ? "Nombre maximum atteint" : "café, barista, recettes"}
          aria-describedby={`${id}-hint`}
          aria-invalid={Boolean(error)}
          enterKeyHint="done"
        />
        <Button type="button" variant="outline" onClick={() => add(draft)} disabled={full || !draft.trim()} aria-label="Ajouter le mot-clé">
          <Plus className="size-4" aria-hidden="true" />
          Ajouter
        </Button>
      </div>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        Les mots que tes lecteurs taperaient pour trouver ce livre. Sépare-les par une virgule ou valide chacun avec Entrée ;{" "}
        {keywords.length}/{MAX_KEYWORDS}.
      </p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
