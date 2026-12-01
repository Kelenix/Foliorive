"use client";

import { Sparkles } from "lucide-react";
import { type ReactNode, useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyDescription, generateWriting, type WritingState } from "../actions";
import { CopyLinkButton } from "./copy-link-button";
import { FieldError, FormMessage, keepValuesOnSubmit } from "./form-feedback";

type EbookOption = { id: string; title: string; authorName: string; description: string };

const initialState: WritingState = { status: "idle" };

function Proposal({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-ivoire p-4 ring-1 ring-encre/10">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-encre">{title}</p>
        <div className="flex flex-wrap gap-2">
          <CopyLinkButton url={text} label="Copier" />
          {children}
        </div>
      </div>
      <p className="whitespace-pre-line text-[0.95rem] leading-relaxed">{text}</p>
    </div>
  );
}

export function WritingAssistant({ ebooks, initialEbookId, configured }: { ebooks: EbookOption[]; initialEbookId: string; configured: boolean }) {
  const [state, action, pending] = useActionState(generateWriting, initialState);
  const initial = ebooks.find((ebook) => ebook.id === initialEbookId);
  const [ebookId, setEbookId] = useState(initial?.id ?? "");
  const [fields, setFields] = useState({
    title: initial?.title ?? "",
    authorName: initial?.authorName ?? "",
    summary: initial?.description ?? "",
  });
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  function choose(id: string) {
    setEbookId(id);
    const ebook = ebooks.find((item) => item.id === id);
    if (ebook) setFields({ title: ebook.title, authorName: ebook.authorName, summary: ebook.description });
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <form action={action} onSubmit={keepValuesOnSubmit(action)} className="space-y-5 rounded-3xl bg-papier p-5 ring-1 ring-encre/10 sm:p-6" noValidate>
        {ebooks.length > 0 ? (
          <div className="space-y-2">
            <Label htmlFor="ebookId">Ebook</Label>
            <select
              id="ebookId"
              name="ebookId"
              value={ebookId}
              onChange={(event) => choose(event.target.value)}
              className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base"
            >
              <option value="">Aucun, je remplis les champs</option>
              {ebooks.map((ebook) => (
                <option key={ebook.id} value={ebook.id}>
                  {ebook.title}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="space-y-2">
          <Label htmlFor="title">Titre</Label>
          <Input id="title" name="title" value={fields.title} onChange={(event) => setFields({ ...fields, title: event.target.value })} />
          <FieldError state={state} name="title" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="authorName">Auteur</Label>
          <Input id="authorName" name="authorName" value={fields.authorName} onChange={(event) => setFields({ ...fields, authorName: event.target.value })} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="summary">De quoi parle le livre ?</Label>
          <Textarea
            id="summary"
            name="summary"
            rows={7}
            value={fields.summary}
            onChange={(event) => setFields({ ...fields, summary: event.target.value })}
            placeholder="Quelques phrases suffisent : l'histoire ou le sujet, pour qui, ce qu'on y gagne."
          />
          <FieldError state={state} name="summary" />
        </div>
        <FormMessage state={state.status === "error" ? state : { status: "idle" }} />
        <Button type="submit" disabled={pending || !configured} className="w-full sm:w-auto">
          <Sparkles className="size-4" aria-hidden="true" />
          {pending ? "Rédaction en cours…" : "Proposer des textes"}
        </Button>
      </form>

      <div className="space-y-4">
        {state.writing ? (
          <>
            <p className="text-sm text-muted-foreground">
              {state.message} Coût de cette demande : environ {(state.costDollars ?? 0).toLocaleString("fr-FR", { maximumFractionDigits: 3 })} $.
            </p>
            <Proposal title="Description de la fiche" text={state.writing.description}>
              {state.ebookId ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() =>
                    startSaving(async () => {
                      const result = await applyDescription(state.ebookId!, state.writing!.description);
                      setSaved(result.message);
                    })
                  }
                >
                  Utiliser sur la fiche
                </Button>
              ) : null}
            </Proposal>
            {saved ? (
              <p role="status" className="text-sm text-vert">
                {saved}
              </p>
            ) : null}
            {state.writing.hooks.map((hook, index) => (
              <Proposal key={index} title={`Accroche ${index + 1} pour TikTok ou Instagram`} text={hook} />
            ))}
            <Proposal title="Texte de promotion" text={state.writing.promotion} />
            <Proposal title="Hashtags" text={state.writing.hashtags.map((tag) => `#${tag.replace(/^#/, "")}`).join(" ")} />
          </>
        ) : (
          <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-encre/20 p-8 text-center">
            <Sparkles className="size-8 text-vert" aria-hidden="true" />
            <p className="mt-4 max-w-sm text-muted-foreground">
              Les propositions apparaîtront ici : une description pour la fiche, trois accroches pour tes vidéos, un texte de promotion et des hashtags.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
