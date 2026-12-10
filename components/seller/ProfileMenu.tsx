"use client";

import { ChevronDown, LogOut, UserPen } from "lucide-react";
import { useId, useRef, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { Sheet } from "@/components/ui/Sheet";
import { formatPhone } from "@/lib/links";
import { useStrings, useT } from "@/lib/i18n";
import { useSeller } from "@/lib/store/client";
import type { Seller } from "@/lib/store/types";
import { DeviceNote, draftFromSeller, ProfileFields, validateProfile, writeSellerType } from "./Onboarding";
import type { ProfileDraft, ProfileErrors } from "./Onboarding";
import { ConfirmSheet, useToast } from "./shared";
import { SELLER_STRINGS } from "./strings";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "");
}

/** Avatar button → menu (edit profile / sign out of this device). */
export function ProfileMenu({ seller }: { seller: Seller }) {
  const S = useStrings(SELLER_STRINGS);
  const { l } = useT();
  const { updateSellerProfile, forgetSeller } = useSeller();
  const toast = useToast();
  const btn = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft>(() => draftFromSeller(seller));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [busy, setBusy] = useState(false);
  const name = l(seller.name);

  const save = async () => {
    const { errors: errs, whatsapp } = validateProfile(draft, S.onboard);
    setErrors(errs);
    if (Object.keys(errs).length || !whatsapp) return;
    setBusy(true);
    try {
      writeSellerType(draft.type);
      const en = draft.nameEn.trim();
      const ar = draft.nameAr.trim();
      await updateSellerProfile({ name: { en: en || ar, ar: ar || en }, town: draft.town, whatsapp });
      toast(S.profile.saved);
      setEditing(false);
    } catch {
      toast(S.listings.actionFailed, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`${S.profile.menu}: ${name}`}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 items-center gap-2.5 rounded-full border border-line-strong bg-card py-1 ps-1 pe-3 transition-colors hover:border-accent"
      >
        <span aria-hidden className="grid size-9 place-items-center rounded-full bg-ink font-display text-sm font-medium uppercase text-cream">
          {initials(name)}
        </span>
        <span className="max-w-[12rem] truncate text-[0.9375rem] font-medium">{name}</span>
        <ChevronDown aria-hidden className="size-4 text-ink-muted" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={btn} label={S.profile.menu} align="end" className="w-[19rem]">
        <div id={menuId} className="p-2">
          <div className="px-3 pt-2 pb-3">
            <p className="truncate font-medium">{name}</p>
            <p className="text-sm text-ink-muted">
              {l(getTown(seller.town).name)} · <span dir="ltr">{formatPhone(seller.whatsapp)}</span>
            </p>
            <p className="mt-2 text-[0.8125rem] text-ink-subtle">{S.profile.deviceNote}</p>
          </div>
          <div className="hairline" />
          <button
            type="button"
            onClick={() => {
              setDraft(draftFromSeller(seller));
              setErrors({});
              setOpen(false);
              setEditing(true);
            }}
            className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start hover:bg-cream-deep"
          >
            <UserPen aria-hidden className="size-[1.125rem]" />
            {S.profile.edit}
          </button>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setSigningOut(true);
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start hover:bg-cream-deep"
          >
            <LogOut aria-hidden className="size-[1.125rem] rtl:-scale-x-100" />
            {S.profile.signOut}
          </button>
        </div>
      </Popover>

      <Sheet
        open={editing}
        onClose={() => setEditing(false)}
        title={S.profile.editTitle}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(false)}>
              {S.editor.cancel}
            </Button>
            <Button onClick={save} loading={busy}>
              {S.profile.save}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-6">
          <ProfileFields draft={draft} setDraft={setDraft} errors={errors} />
          <DeviceNote compact />
        </div>
      </Sheet>

      <ConfirmSheet
        open={signingOut}
        title={S.profile.signOutTitle}
        body={S.profile.signOutBody}
        confirmLabel={S.profile.signOutConfirm}
        cancelLabel={S.editor.cancel}
        onClose={() => setSigningOut(false)}
        onConfirm={() => {
          setSigningOut(false);
          forgetSeller();
        }}
      />
    </div>
  );
}
