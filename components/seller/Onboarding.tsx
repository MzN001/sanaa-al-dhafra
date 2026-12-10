"use client";

import { Coffee, Compass, MonitorSmartphone, Store, Tractor } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import type { FormEvent } from "react";
import { towns } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import { SaduBand } from "@/components/brand/SaduBand";
import { Button } from "@/components/ui/Button";
import { useStrings, useT } from "@/lib/i18n";
import { riseItem, staggerContainer } from "@/lib/motion";
import { normalizeWhatsapp } from "@/lib/store/engine";
import { useSeller } from "@/lib/store/client";
import type { Seller } from "@/lib/store/types";
import { Segmented, SelectField, TextField } from "./fields";
import { SELLER_STRINGS } from "./strings";

export type SellerType = "shop" | "cafe" | "farm" | "guide";
const TYPE_KEY = "sanaa:hub:type:v1";

export function readSellerType(): SellerType {
  try {
    const v = localStorage.getItem(TYPE_KEY);
    if (v === "shop" || v === "cafe" || v === "farm" || v === "guide") return v;
  } catch {
    /* ignore */
  }
  return "shop";
}
export function writeSellerType(t: SellerType) {
  try {
    localStorage.setItem(TYPE_KEY, t);
  } catch {
    /* ignore */
  }
}

export type ProfileDraft = { nameEn: string; nameAr: string; town: TownId; whatsapp: string; type: SellerType };
export type ProfileErrors = Partial<Record<"name" | "whatsapp", string>>;

export function draftFromSeller(s: Seller | null): ProfileDraft {
  return {
    nameEn: s?.name.en ?? "",
    nameAr: s?.name.ar ?? "",
    town: s?.town ?? "liwa",
    whatsapp: s?.whatsapp ? `+${s.whatsapp}` : "",
    type: readSellerType(),
  };
}

/** Client validation mirroring lib/store/engine (name pair + WhatsApp). */
export function validateProfile(d: ProfileDraft, s: { nameError: string; whatsappError: string }): { errors: ProfileErrors; whatsapp?: string } {
  const errors: ProfileErrors = {};
  if (!d.nameEn.trim() && !d.nameAr.trim()) errors.name = s.nameError;
  if (d.nameEn.length > 80 || d.nameAr.length > 80) errors.name = s.nameError;
  let whatsapp: string | undefined;
  try {
    whatsapp = normalizeWhatsapp(d.whatsapp);
  } catch {
    errors.whatsapp = s.whatsappError;
  }
  return { errors, whatsapp };
}

/** The shared profile fields (onboarding and the edit sheet). */
export function ProfileFields({ draft, setDraft, errors }: { draft: ProfileDraft; setDraft: (d: ProfileDraft) => void; errors: ProfileErrors }) {
  const s = useStrings(SELLER_STRINGS).onboard;
  const { l } = useT();
  const typeIcon = { shop: Store, cafe: Coffee, farm: Tractor, guide: Compass } as const;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label={s.nameEn}
          value={draft.nameEn}
          onChange={(e) => setDraft({ ...draft, nameEn: e.target.value })}
          placeholder={s.namePlaceholderEn}
          maxLength={80}
          dir="ltr"
          autoComplete="organization"
          error={errors.name}
        />
        <TextField
          label={s.nameAr}
          value={draft.nameAr}
          onChange={(e) => setDraft({ ...draft, nameAr: e.target.value })}
          placeholder={s.namePlaceholderAr}
          maxLength={80}
          dir="rtl"
          lang="ar"
          hint={s.nameHint}
          error={errors.name ? s.nameHint : undefined}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={s.town} value={draft.town} onChange={(e) => setDraft({ ...draft, town: e.target.value as TownId })}>
          {towns.map((t) => (
            <option key={t.id} value={t.id}>
              {l(t.name)}
            </option>
          ))}
        </SelectField>
        <TextField
          label={s.whatsapp}
          value={draft.whatsapp}
          onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
          inputMode="tel"
          type="tel"
          autoComplete="tel"
          dir="ltr"
          placeholder="+971 50 123 4567"
          hint={s.whatsappHint}
          error={errors.whatsapp}
        />
      </div>
      <Segmented<SellerType>
        legend={s.type}
        value={draft.type}
        onChange={(type) => setDraft({ ...draft, type })}
        columns={2}
        options={(["shop", "cafe", "farm", "guide"] as const).map((v) => {
          const Icon = typeIcon[v];
          return { value: v, label: s.types[v], icon: <Icon aria-hidden className="size-4 shrink-0" /> };
        })}
      />
    </div>
  );
}

export function DeviceNote({ compact = false }: { compact?: boolean }) {
  const s = useStrings(SELLER_STRINGS).onboard;
  return (
    <div className="flex gap-3 rounded-card border border-line bg-cream-deep/60 p-4">
      <MonitorSmartphone aria-hidden className="mt-0.5 size-5 shrink-0 text-ink" />
      <div>
        <p className="font-medium">{s.deviceTitle}</p>
        {!compact && <p className="mt-1 text-sm text-ink-muted">{s.deviceBody}</p>}
      </div>
    </div>
  );
}

export function Onboarding() {
  const S = useStrings(SELLER_STRINGS);
  const s = S.onboard;
  const { createSeller } = useSeller();
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromSeller(null));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const { errors: errs, whatsapp } = validateProfile(draft, s);
    setErrors(errs);
    if (Object.keys(errs).length || !whatsapp) return;
    setBusy(true);
    setFailed(false);
    try {
      writeSellerType(draft.type);
      const en = draft.nameEn.trim();
      const ar = draft.nameAr.trim();
      await createSeller({ name: { en: en || ar, ar: ar || en }, town: draft.town, whatsapp, kind: "pro" });
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <motion.div variants={staggerContainer(0.07)} initial="hidden" animate="show" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12">
      <motion.form variants={riseItem} onSubmit={submit} noValidate className="rounded-card border border-line bg-card p-6 shadow-card sm:p-8">
        <p className="eyebrow text-accent-ink">{s.eyebrow}</p>
        <h2 className="mt-2 text-2xl font-medium sm:text-[1.75rem]">{s.title}</h2>
        <p className="mt-2 max-w-[56ch] text-ink-muted">{s.body}</p>
        <SaduBand variant="zigzag" tone="muted" height={10} className="my-6" />
        <ProfileFields draft={draft} setDraft={setDraft} errors={errors} />
        {failed && (
          <p role="alert" className="mt-5 font-medium text-accent-ink">
            {s.failed}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" loading={busy}>
            {s.submit}
          </Button>
          <Button href="/voice-sell/" variant="ghost">
            {S.voiceLink}
          </Button>
        </div>
      </motion.form>
      <motion.aside variants={riseItem} className="flex flex-col gap-4 lg:pt-2">
        <DeviceNote />
      </motion.aside>
    </motion.div>
  );
}
