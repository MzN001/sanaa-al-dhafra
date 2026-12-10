"use client";

import { Accessibility, Baby, CalendarPlus, CarFront, Footprints, LocateFixed, MapPin, Mountain, Package, Plus, Ticket, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { getStop, getTown, PRICE_UNITS, towns } from "@/data/aldhafra";
import type { PriceUnit, StopId, TownId } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Toggle } from "@/components/ui/Toggle";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import type { TKey } from "@/lib/i18n";
import { LISTING_CATEGORY_META } from "@/lib/store/categories";
import { createListing, updateListing } from "@/lib/store/client";
import { LIMITS, todayDubai } from "@/lib/store/engine";
import { RETURN_ALERTS } from "@/lib/store/seed";
import { DELIVERY_ZONES } from "@/lib/store/types";
import type { Listing, ListingKind, ListingStatus } from "@/lib/store/types";
import { CopyAssist } from "./CopyAssist";
import { Drawer } from "./Drawer";
import { emptyForm, errorsFromStore, formFromListing, hasErrors, rowKey, toInput, toPatch, validateForm } from "./editorModel";
import type { FormErrors, ListingForm } from "./editorModel";
import { CheckRow, Segmented, SelectField, TextArea, TextField } from "./fields";
import { readSellerType } from "./Onboarding";
import { PhotoUploader } from "./PhotoUploader";
import { useToast } from "./shared";
import { SELLER_STRINGS } from "./strings";

export type EditorTarget = { mode: "new" } | { mode: "edit"; listing: Listing } | null;

type DurationKey = keyof (typeof SELLER_STRINGS)["en"]["editor"]["durations"];

function Section({ id, title, children, icon }: { id: string; title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-4 border-t border-line pt-7 first:border-t-0 first:pt-0">
      <h3 id={`${id}-h`} className="mb-5 flex items-center gap-2 text-lg font-medium sm:text-xl">
        {icon}
        {title}
      </h3>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}

export function ListingEditor({ target, sellerTown, onClose }: { target: EditorTarget; sellerTown: TownId; onClose: () => void }) {
  const S = useStrings(SELLER_STRINGS);
  const s = S.editor;
  const { t, l, fmtDate } = useT();
  const toast = useToast();
  const [form, setForm] = useState<ListingForm>(() => emptyForm(sellerTown, "shop"));
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [duration, setDuration] = useState<DurationKey | "">("");
  const [durationNote, setDurationNote] = useState(false);
  const [locating, setLocating] = useState(false);
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const open = target !== null;
  const editing = target?.mode === "edit" ? target.listing : null;

  // Reset the form whenever the drawer opens for a new target.
  useEffect(() => {
    if (!target) return;
    const next = target.mode === "edit" ? formFromListing(target.listing) : emptyForm(sellerTown, readSellerType());
    Promise.resolve().then(() => {
      setForm(next);
      setErrors({});
      setDuration("");
      setDurationNote(false);
      setPinMsg(null);
    });
  }, [target, sellerTown]);

  const set = <K extends keyof ListingForm>(k: K, v: ListingForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const town = getTown(form.town);
  const windows = RETURN_ALERTS.filter((a) => a.town === form.town && a.window.end >= todayDubai());

  const setKind = (kind: ListingKind) =>
    setForm((f) => ({
      ...f,
      kind,
      unit: kind === "product" ? (["person", "group", "vehicle", "workshop"].includes(f.unit) ? "item" : f.unit) : ["kg", "item", "box", "jar", "bottle"].includes(f.unit) ? "person" : f.unit,
      category: LISTING_CATEGORY_META.find((c) => c.id === f.category)?.primaryKind === kind ? f.category : (LISTING_CATEGORY_META.find((c) => c.primaryKind === kind)?.id ?? f.category),
    }));

  const locate = () => {
    if (!("geolocation" in navigator)) {
      setPinMsg(s.pinFailed);
      return;
    }
    setLocating(true);
    setPinMsg(null);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        const { latitude: lat, longitude: lng } = p.coords;
        if (lat < 21.5 || lat > 26 || lng < 50.5 || lng > 56.5) {
          setPinMsg(s.pinOutside);
          return;
        }
        setForm((f) => ({ ...f, pin: { kind: "custom", geo: { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 } } }));
      },
      () => {
        setLocating(false);
        setPinMsg(s.pinFailed);
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  const pinLabel =
    form.pin.kind === "custom"
      ? interpolate(s.pinCustom, { lat: form.pin.geo.lat.toFixed(4), lng: form.pin.geo.lng.toFixed(4) })
      : form.stop
        ? interpolate(s.pinStop, { stop: l(getStop(form.stop)!.name) })
        : interpolate(s.pinTown, { town: l(town.name) });

  const addDuration = () => {
    if (!duration) return;
    const d = s.durations[duration];
    const lineEn = interpolate(s.durationLine.en, { d: d.en });
    const lineAr = interpolate(s.durationLine.ar, { d: d.ar });
    setForm((f) => ({
      ...f,
      descEn: f.descEn.includes(lineEn) ? f.descEn : `${f.descEn.trim()}${f.descEn.trim() ? "\n\n" : ""}${lineEn}`,
      descAr: f.descAr.includes(lineAr) ? f.descAr : `${f.descAr.trim()}${f.descAr.trim() ? "\n\n" : ""}${lineAr}`,
    }));
    setDurationNote(true);
  };

  const focusFirstError = () => {
    requestAnimationFrame(() => {
      const el = bodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-error="true"]');
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (el && "focus" in el) el.focus({ preventScroll: true });
    });
  };

  const save = async () => {
    const errs = validateForm(form, s);
    setErrors(errs);
    if (hasErrors(errs)) {
      focusFirstError();
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await updateListing(editing.id, toPatch(form));
        toast(s.saved);
      } else {
        await createListing(toInput(form));
        toast(form.status === "draft" ? s.createdDraft : s.created);
      }
      onClose();
    } catch (e) {
      setErrors(errorsFromStore(e, s));
      focusFirstError();
    } finally {
      setSaving(false);
    }
  };

  const saveLabel = saving ? s.saving : form.status === "draft" ? s.saveDraft : editing ? s.save : s.saveNew;
  const titleForAlt = form.titleEn || form.titleAr || s.newTitle;
  const countAside = (n: number, max: number) => (
    <span className={cn("tabular text-[0.8125rem]", n > max ? "text-accent-ink" : "text-ink-subtle")}>{interpolate(s.chars, { count: n, max })}</span>
  );

  return (
    <Drawer
      open={open}
      onClose={onClose}
      eyebrow={editing ? s.editTitle : s.newTitle}
      title={editing ? l(editing.title) : s.newTitle}
      footer={
        <>
          {errors.form && (
            <p role="alert" className="text-sm font-medium text-accent-ink sm:me-auto">
              {errors.form}
            </p>
          )}
          {!errors.form && hasErrors(errors) && (
            <p role="alert" className="text-sm font-medium text-accent-ink sm:me-auto">
              {s.fixErrors}
            </p>
          )}
          <Button variant="secondary" onClick={onClose}>
            {s.cancel}
          </Button>
          <Button onClick={save} loading={saving}>
            {saveLabel}
          </Button>
        </>
      }
    >
      <div ref={bodyRef} className="mx-auto flex max-w-[52rem] flex-col gap-9">
        {/* 1 · basics */}
        <Section id="ed-basics" title={s.sectionBasics}>
          <div className="grid gap-5 md:grid-cols-2">
            <Segmented<ListingKind>
              legend={s.kind}
              value={form.kind}
              onChange={(k) => !editing && setKind(k)}
              options={[
                { value: "product", label: t("market.product"), icon: <Package aria-hidden className="size-4" /> },
                { value: "experience", label: t("market.experience"), icon: <Ticket aria-hidden className="size-4" /> },
              ].filter((o) => !editing || o.value === form.kind) as Array<{ value: ListingKind; label: string; icon: ReactNode }>}
            />
            <SelectField label={s.category} value={form.category} onChange={(e) => set("category", e.target.value as ListingForm["category"])}>
              {[...LISTING_CATEGORY_META]
                .sort((a, b) => Number(b.primaryKind === form.kind) - Number(a.primaryKind === form.kind))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {l(c.name)}
                  </option>
                ))}
            </SelectField>
          </div>
        </Section>

        {/* 2 · text + AI */}
        <Section id="ed-text" title={s.sectionText}>
          <p className="-mt-2 text-sm text-ink-muted">{s.textHint}</p>
          <CopyAssist form={form} onApply={(p) => setForm((f) => ({ ...f, ...p }))} />
          <div className="grid gap-5 md:grid-cols-2">
            <TextField
              label={s.titleEn}
              dir="ltr"
              lang="en"
              value={form.titleEn}
              onChange={(e) => set("titleEn", e.target.value)}
              error={errors.title}
              aside={countAside(form.titleEn.length, LIMITS.titleChars)}
              data-autofocus
            />
            <TextField
              label={s.titleAr}
              dir="rtl"
              lang="ar"
              value={form.titleAr}
              onChange={(e) => set("titleAr", e.target.value)}
              error={errors.title ? " " : undefined}
              aside={countAside(form.titleAr.length, LIMITS.titleChars)}
            />
            <TextArea
              label={s.descEn}
              dir="ltr"
              lang="en"
              rows={7}
              value={form.descEn}
              onChange={(e) => set("descEn", e.target.value)}
              error={errors.description}
              aside={countAside(form.descEn.length, LIMITS.descriptionChars)}
            />
            <TextArea
              label={s.descAr}
              dir="rtl"
              lang="ar"
              rows={7}
              value={form.descAr}
              onChange={(e) => set("descAr", e.target.value)}
              error={errors.description ? " " : undefined}
              aside={countAside(form.descAr.length, LIMITS.descriptionChars)}
            />
          </div>
        </Section>

        {/* 3 · photos */}
        <Section id="ed-photos" title={s.sectionPhotos}>
          <div data-error={errors.photos ? "true" : undefined} tabIndex={errors.photos ? -1 : undefined}>
            <PhotoUploader photos={form.photos} onChange={(p) => set("photos", p)} error={errors.photos} alt={titleForAlt} />
          </div>
        </Section>

        {/* 4 · price + place */}
        <Section id="ed-price" title={s.sectionPrice}>
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              label={s.price}
              inputMode="numeric"
              dir="ltr"
              value={form.price}
              onChange={(e) => set("price", e.target.value.replace(/[^\d]/g, ""))}
              error={errors.price}
              placeholder="0"
            />
            <SelectField label={s.unit} value={form.unit} onChange={(e) => set("unit", e.target.value as PriceUnit)}>
              {PRICE_UNITS.map((u) => (
                <option key={u} value={u}>
                  {t(`common.per.${u}` as TKey)}
                </option>
              ))}
            </SelectField>
            <SelectField
              label={s.town}
              value={form.town}
              onChange={(e) => setForm((f) => ({ ...f, town: e.target.value as TownId, stop: "", pin: { kind: "town" } }))}
            >
              {towns.map((tw) => (
                <option key={tw.id} value={tw.id}>
                  {l(tw.name)}
                </option>
              ))}
            </SelectField>
            {town.stops?.length ? (
              <SelectField
                label={s.stop}
                value={form.stop}
                onChange={(e) => setForm((f) => ({ ...f, stop: e.target.value as StopId | "", pin: f.pin.kind === "custom" ? f.pin : { kind: e.target.value ? "stop" : "town" } }))}
              >
                <option value="">{s.noStop}</option>
                {town.stops.map((st) => (
                  <option key={st.id} value={st.id}>
                    {l(st.name)}
                  </option>
                ))}
              </SelectField>
            ) : null}
          </div>
          <div className="flex flex-col gap-3 rounded-xl border border-line bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
              <div>
                <p className="text-[0.9375rem] font-medium">{s.pin}</p>
                <p className="text-ink-muted" aria-live="polite">
                  {pinLabel}
                </p>
                {pinMsg && <p className="mt-1 text-sm text-accent-ink">{pinMsg}</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {form.pin.kind === "custom" ? (
                <Button variant="secondary" onClick={() => setForm((f) => ({ ...f, pin: { kind: f.stop ? "stop" : "town" } }))}>
                  {s.pinReset}
                </Button>
              ) : (
                <Button variant="secondary" icon={LocateFixed} onClick={locate} loading={locating}>
                  {locating ? s.pinLocating : s.pinUseMine}
                </Button>
              )}
            </div>
          </div>
        </Section>

        {/* 5 · product / experience specifics */}
        {form.kind === "product" ? (
          <Section id="ed-product" title={s.sectionProduct}>
            <TextField
              label={s.stock}
              inputMode="numeric"
              dir="ltr"
              value={form.stock}
              onChange={(e) => set("stock", e.target.value.replace(/[^\d]/g, ""))}
              error={errors.stock}
              className="sm:max-w-[14rem]"
            />
            <fieldset className="min-w-0" data-error={errors.zones ? "true" : undefined} tabIndex={errors.zones ? -1 : undefined}>
              <legend className="mb-1.5 text-[0.9375rem] font-medium">{s.zones}</legend>
              <div className="grid gap-2 md:grid-cols-3">
                {DELIVERY_ZONES.map((z) => (
                  <CheckRow
                    key={z}
                    checked={form.zones.includes(z)}
                    onChange={(on) => set("zones", on ? [...form.zones, z] : form.zones.filter((x) => x !== z))}
                    label={t(`market.zones.${z}`)}
                    desc={s.zoneDesc[z]}
                  />
                ))}
              </div>
              <p className={cn("mt-1.5 text-sm", errors.zones ? "font-medium text-accent-ink" : "text-ink-subtle")}>{errors.zones ?? s.zonesHint}</p>
            </fieldset>
          </Section>
        ) : (
          <Section id="ed-exp" title={s.sectionExperience}>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                label={s.capacity}
                inputMode="numeric"
                dir="ltr"
                value={form.capacity}
                onChange={(e) => set("capacity", e.target.value.replace(/[^\d]/g, ""))}
                error={errors.capacity}
                hint={s.capacityHint}
              />
              <div className="flex flex-col gap-2">
                <SelectField label={s.duration} value={duration} onChange={(e) => (setDuration(e.target.value as DurationKey | ""), setDurationNote(false))}>
                  <option value="">{s.durationNone}</option>
                  {(Object.keys(s.durations) as DurationKey[]).map((k) => (
                    <option key={k} value={k}>
                      {l(s.durations[k])}
                    </option>
                  ))}
                </SelectField>
                {duration && (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button variant="secondary" onClick={addDuration}>
                      {s.durationAdd}
                    </Button>
                    {durationNote && (
                      <span role="status" className="text-sm text-ink-muted">
                        {s.durationAdded}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
            <div data-error={errors.sessions ? "true" : undefined} tabIndex={errors.sessions ? -1 : undefined}>
              <p className="text-[0.9375rem] font-medium">{s.sessions}</p>
              <p className={cn("text-sm", errors.sessions ? "font-medium text-accent-ink" : "text-ink-subtle")}>{errors.sessions ?? s.sessionsHint}</p>
              {form.sessions.length > 0 && (
                <ul className="mt-3 flex flex-col gap-3">
                  {form.sessions.map((r, i) => (
                    <li key={r.id} className="grid grid-cols-[1fr_auto] items-end gap-3 rounded-xl border border-line bg-card p-3 sm:grid-cols-[1.3fr_1fr_1fr_auto]">
                      <TextField
                        label={s.sessionDate}
                        type="date"
                        dir="ltr"
                        min={todayDubai()}
                        value={r.date}
                        onChange={(e) => set("sessions", form.sessions.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)))}
                        className="col-span-2 sm:col-span-1"
                      />
                      <TextField
                        label={s.sessionTime}
                        type="time"
                        dir="ltr"
                        value={r.time}
                        onChange={(e) => set("sessions", form.sessions.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))}
                      />
                      <TextField
                        label={s.sessionCap}
                        inputMode="numeric"
                        dir="ltr"
                        value={r.capacity}
                        placeholder={form.capacity}
                        onChange={(e) => set("sessions", form.sessions.map((x, j) => (j === i ? { ...x, capacity: e.target.value.replace(/[^\d]/g, "") } : x)))}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`${s.removeSession} (${r.date || i + 1})`}
                        onClick={() => set("sessions", form.sessions.filter((_, j) => j !== i))}
                        icon={Trash2}
                      />
                    </li>
                  ))}
                </ul>
              )}
              {form.sessions.length < LIMITS.sessionsMax && (
                <Button
                  variant="secondary"
                  icon={CalendarPlus}
                  className="mt-3"
                  onClick={() => set("sessions", [...form.sessions, { id: `sess-${rowKey()}`, date: todayDubai(new Date(Date.now() + 7 * 86400_000)), time: "16:00", capacity: "" }])}
                >
                  {s.addSession}
                </Button>
              )}
            </div>
          </Section>
        )}

        {/* 6 · access */}
        <Section id="ed-access" title={s.sectionAccess}>
          <Segmented<"sedan" | "4x4">
            legend={s.vehicle}
            value={form.sedanOk ? "sedan" : "4x4"}
            onChange={(v) => set("sedanOk", v === "sedan")}
            options={[
              { value: "sedan", label: s.sedan, desc: s.sedanDesc, icon: <CarFront aria-hidden className="size-4" /> },
              { value: "4x4", label: s.only4x4, desc: s.only4x4Desc, icon: <Mountain aria-hidden className="size-4" /> },
            ]}
          />
          <div className="grid gap-1 rounded-xl border border-line bg-card p-1.5 md:grid-cols-3">
            <Toggle checked={form.pod.wheelchair} onChange={(v) => set("pod", { ...form.pod, wheelchair: v })} label={s.wheelchair} icon={Accessibility} />
            <Toggle checked={form.pod.pavedPath} onChange={(v) => set("pod", { ...form.pod, pavedPath: v })} label={s.pavedPath} icon={Footprints} />
            <Toggle checked={form.pod.kidFriendly} onChange={(v) => set("pod", { ...form.pod, kidFriendly: v })} label={s.kidFriendly} icon={Baby} />
          </div>
        </Section>

        {/* 7 · discount codes */}
        <Section id="ed-codes" title={s.sectionCodes}>
          <p className="-mt-2 text-sm text-ink-muted">{s.codesHint}</p>
          <p className="text-sm text-ink-muted">
            {windows.length
              ? interpolate(s.codesWindows, {
                  town: l(town.name),
                  windows: windows.map((w) => `${fmtDate(`${w.window.start}T12:00:00Z`, { day: "numeric", month: "short" })} – ${fmtDate(`${w.window.end}T12:00:00Z`)}`).join(" · "),
                })
              : interpolate(s.codesNoWindows, { town: l(town.name) })}
          </p>
          {form.codes.length > 0 && (
            <ul className="flex flex-col gap-3" data-error={errors.codes ? "true" : undefined}>
              {form.codes.map((c, i) => {
                const rowErr = errors.codeRows?.[c.key];
                return (
                  <li key={c.key} className="grid grid-cols-[1fr_auto] items-start gap-3 rounded-xl border border-line bg-card p-3 sm:grid-cols-[1.4fr_0.8fr_auto_auto] sm:items-end">
                    <TextField
                      label={s.code}
                      dir="ltr"
                      value={c.code}
                      maxLength={16}
                      autoCapitalize="characters"
                      onChange={(e) => set("codes", form.codes.map((x, j) => (j === i ? { ...x, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") } : x)))}
                      error={rowErr?.code}
                      className="col-span-2 sm:col-span-1"
                    />
                    <TextField
                      label={s.pct}
                      inputMode="numeric"
                      dir="ltr"
                      value={c.pct}
                      onChange={(e) => set("codes", form.codes.map((x, j) => (j === i ? { ...x, pct: e.target.value.replace(/[^\d]/g, "") } : x)))}
                      error={rowErr?.pct}
                    />
                    <label className="flex min-h-12 cursor-pointer items-center gap-2 self-end text-[0.9375rem]">
                      <input
                        type="checkbox"
                        checked={c.offSeasonOnly}
                        onChange={(e) => set("codes", form.codes.map((x, j) => (j === i ? { ...x, offSeasonOnly: e.target.checked } : x)))}
                        className="size-5 accent-[var(--terracotta)]"
                      />
                      {s.offSeasonOnly}
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      icon={Trash2}
                      aria-label={interpolate(s.removeCode, { code: c.code || i + 1 })}
                      onClick={() => set("codes", form.codes.filter((_, j) => j !== i))}
                      className="self-end"
                    />
                  </li>
                );
              })}
            </ul>
          )}
          {form.codes.length < LIMITS.codesMax ? (
            <Button
              variant="secondary"
              icon={Plus}
              className="self-start"
              onClick={() => set("codes", [...form.codes, { key: rowKey(), code: "", pct: "20", offSeasonOnly: true }])}
            >
              {s.addCode}
            </Button>
          ) : (
            <p className="text-sm text-ink-muted">{interpolate(s.codesMax, { max: LIMITS.codesMax })}</p>
          )}
        </Section>

        {/* 8 · status */}
        <Section id="ed-status" title={s.sectionStatus}>
          <Segmented<ListingStatus>
            legend={s.status}
            value={form.status}
            onChange={(v) => set("status", v)}
            columns={3}
            options={(["live", "draft", "paused"] as const).map((st) => ({ value: st, label: t(`market.status.${st}`), desc: s.statusDesc[st] }))}
          />
        </Section>
      </div>
    </Drawer>
  );
}
