"use client";

import { type ComponentProps, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { type ActionState, updateProfile } from "../actions";
import { FieldError, FormMessage, initialActionState, keepValuesOnSubmit } from "./form-feedback";

type ProfileValues = {
  displayName: string;
  slug: string;
  bio: string;
  legalName: string;
  legalAddress: string;
  legalSiret: string;
  contactEmail: string;
  vatNotice: string;
  linkTiktok: string;
  linkInstagram: string;
  linkYoutube: string;
  linkFacebook: string;
  linkWebsite: string;
};

const LINK_INPUT = { autoCapitalize: "none", autoCorrect: "off", spellCheck: false, maxLength: 300 } as const;

function Field({
  name,
  label,
  defaultValue,
  hint,
  state,
  ...props
}: {
  name: keyof ProfileValues;
  label: string;
  defaultValue: string;
  hint?: string;
  state: ActionState;
} & ComponentProps<"input">) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={defaultValue} aria-invalid={Boolean(state.fieldErrors?.[name])} {...props} />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      <FieldError state={state} name={name} />
    </div>
  );
}

export function ProfileForm({ profile }: { profile: ProfileValues }) {
  const [state, action, pending] = useActionState(updateProfile, initialActionState);

  return (
    <form action={action} onSubmit={keepValuesOnSubmit(action)} className="space-y-10" noValidate>
      <fieldset className="space-y-6">
        <legend className="font-heading text-xl font-semibold">Ta boutique</legend>
        <Field name="displayName" label="Nom ou marque" defaultValue={profile.displayName} maxLength={80} state={state} />
        <Field
          name="slug"
          label="Adresse de ta boutique"
          defaultValue={profile.slug}
          hint={`Ta page boutique : /boutique/${profile.slug}. À mettre dans ta bio TikTok et Instagram.`}
          state={state}
        />
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea id="bio" name="bio" defaultValue={profile.bio} rows={4} maxLength={1000} />
          <FieldError state={state} name="bio" />
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="font-heading text-xl font-semibold">Tes réseaux</legend>
        <p className="text-sm text-muted-foreground">
          Écris @toncompte ou colle le lien de ton profil. Les icônes apparaissent sur ta page boutique.
        </p>
        <div className="grid gap-6 sm:grid-cols-2">
          <Field name="linkTiktok" label="TikTok" defaultValue={profile.linkTiktok} placeholder="@toncompte" state={state} {...LINK_INPUT} />
          <Field name="linkInstagram" label="Instagram" defaultValue={profile.linkInstagram} placeholder="@toncompte" state={state} {...LINK_INPUT} />
          <Field name="linkYoutube" label="YouTube" defaultValue={profile.linkYoutube} placeholder="@tachaine" state={state} {...LINK_INPUT} />
          <Field name="linkFacebook" label="Facebook" defaultValue={profile.linkFacebook} placeholder="tapage" state={state} {...LINK_INPUT} />
          <Field name="linkWebsite" label="Site web" defaultValue={profile.linkWebsite} placeholder="monsite.fr" state={state} {...LINK_INPUT} />
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="font-heading text-xl font-semibold">Informations légales</legend>
        <p className="text-sm text-muted-foreground">
          Affichées dans les mentions légales, les CGV et la politique de confidentialité.
        </p>
        <Field name="legalName" label="Nom ou raison sociale" defaultValue={profile.legalName} maxLength={160} state={state} />
        <Field name="legalAddress" label="Adresse" defaultValue={profile.legalAddress} maxLength={300} state={state} />
        <Field name="legalSiret" label="SIRET (si tu en as un)" defaultValue={profile.legalSiret} maxLength={40} state={state} />
        <Field name="contactEmail" label="E-mail de contact" type="email" defaultValue={profile.contactEmail} state={state} />
        <Field
          name="vatNotice"
          label="Mention TVA (facultatif)"
          defaultValue={profile.vatNotice}
          placeholder="TVA non applicable, art. 293 B du CGI"
          hint="Affichée dans les CGV. Laisse vide si tu n'en as pas besoin."
          maxLength={160}
          state={state}
        />
      </fieldset>

      <FormMessage state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : "Enregistrer le profil"}
      </Button>
    </form>
  );
}
