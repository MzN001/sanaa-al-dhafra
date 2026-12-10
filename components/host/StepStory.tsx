"use client";

import { Camera, HeartHandshake, Mic, Store } from "lucide-react";
import { useId } from "react";
import { POD_ICONS, POD_KEYS } from "@/components/hosts/PodBadges";
import { Toggle } from "@/components/ui/Toggle";
import { useStrings, useT } from "@/lib/i18n";
import { PhotoField } from "./PhotoField";
import { SectionTitle, StepHeading } from "./StepChrome";
import { HOST_STRINGS } from "./strings";
import type { Draft, HostActions } from "./useHostDraft";
import { VoiceNote } from "./VoiceNote";

const inputCls =
  "block min-h-12 w-full rounded-2xl border border-line bg-card px-4 text-base text-ink transition-colors duration-200 " +
  "hover:border-line-strong focus:border-ink focus-visible:outline-[3px] focus-visible:outline-offset-2";

export function StepStory({ draft, actions, eyebrow, autoFocus }: { draft: Draft; actions: HostActions; eyebrow: string; autoFocus: boolean }) {
  const { t, locale } = useT();
  const s = useStrings(HOST_STRINGS);
  const nameId = useId();
  const priceId = useId();
  const priceHintId = useId();
  const voiceLang = draft.voiceLang ?? locale;

  return (
    <div>
      <StepHeading eyebrow={eyebrow} title={s.step2Title} lead={s.lead2} autoFocus={autoFocus} />

      {/* (1) Basics — the only required part */}
      <section aria-labelledby="host-basics">
        <SectionTitle icon={Store} id="host-basics">
          {s.basicsTitle}
        </SectionTitle>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor={nameId} className="mb-2 flex flex-wrap items-baseline gap-x-2 font-semibold">
              {t("host.nameLabel")}
              <span className="text-sm font-medium text-terracotta-ink">({s.required})</span>
            </label>
            <input
              id={nameId}
              type="text"
              autoComplete="organization"
              maxLength={60}
              required
              aria-required="true"
              value={draft.name}
              onChange={(e) => actions.setName(e.target.value)}
              placeholder={t("host.namePlaceholder")}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor={priceId} className="mb-2 flex flex-wrap items-baseline gap-x-2 font-semibold">
              {t("host.priceLabel")}
              <span className="text-sm font-medium text-ink-muted">({s.optional})</span>
            </label>
            <div className="relative">
              <input
                id={priceId}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete="off"
                aria-describedby={priceHintId}
                value={draft.price}
                onChange={(e) => actions.setPrice(e.target.value)}
                placeholder={s.pricePlaceholder}
                className={`${inputCls} tabular pe-16`}
              />
              <span aria-hidden className="pointer-events-none absolute inset-y-0 end-5 flex items-center font-medium text-ink-muted">
                {t("common.aed")}
              </span>
            </div>
            <p id={priceHintId} className="mt-2 text-sm text-ink-muted">
              {s.priceHint}
            </p>
          </div>
        </div>
      </section>

      {/* (2) Voice + photo */}
      <div className="mt-12 grid grid-cols-1 gap-12 border-t border-line pt-10 lg:grid-cols-2 lg:gap-10">
        <section aria-labelledby="host-voice">
          <SectionTitle icon={Mic} id="host-voice" note={s.optional}>
            {s.voiceTitle}
          </SectionTitle>
          <VoiceNote lang={voiceLang} story={draft.story} onLang={actions.setVoiceLang} onStory={actions.setStory} />
        </section>
        <section aria-labelledby="host-photo">
          <SectionTitle icon={Camera} id="host-photo" note={s.optional}>
            {s.photoTitle}
          </SectionTitle>
          <PhotoField url={draft.photoUrl} onChange={actions.setPhoto} />
        </section>
      </div>

      {/* (3) Access & family */}
      <section aria-labelledby="host-pod" className="mt-12 border-t border-line pt-10">
        <SectionTitle icon={HeartHandshake} id="host-pod" note={s.optional}>
          {t("host.podTitle")}
        </SectionTitle>
        <p className="-mt-2 mb-5 text-ink-muted">{s.podLead}</p>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {POD_KEYS.map((k) => (
            <Toggle
              key={k}
              layout="row"
              icon={POD_ICONS[k]}
              checked={draft.pod[k]}
              onChange={(v) => actions.setPod(k, v)}
              label={t(`pod.${k}Long`)}
              className="border border-line bg-card"
            />
          ))}
        </div>
      </section>
    </div>
  );
}
