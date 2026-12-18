"use client";

import { motion } from "motion/react";
import { Camera, CircleCheck, ClipboardCheck, Keyboard, Mic, RotateCcw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { PriceUnit, TownId } from "@/data/aldhafra";
import { getTown } from "@/data/aldhafra";
import { PageHeader } from "@/components/shell/PageHeader";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import type { Bilingual } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { cancelSpeech, playClip, speak, useSpeech } from "@/lib/speech";
import { createListing, forgetSeller, StoreError, useStore } from "@/lib/store/client";
import type { Listing, ListingInput, PhotoKind } from "@/lib/store/types";
import { useRecognitionSupport } from "./browser";
import { EXPERIENCE_UNITS, parseDraft, PRODUCT_UNITS, VOICE_DEMO_WHATSAPP } from "./contract";
import type { SpokenLang, VoiceDraft, VoiceResponse } from "./contract";
import { DoneStep } from "./DoneStep";
import { fallbackDraft } from "./fallback";
import { ListenStep } from "./ListenStep";
import type { EntryVia, InputMode } from "./ListenStep";
import { PhoneStep, PriceStep, TownStep } from "./MissingSteps";
import { NoPhotoStep } from "./NoPhotoStep";
import { PhotoStep } from "./PhotoStep";
import { ReviewStep } from "./ReviewStep";
import type { SellerChoice } from "./ReviewStep";
import { VOICE_STRINGS } from "./strings";
import type { VoiceStrings } from "./strings";
import { GuideToggle } from "./ui";

type Step = "listen" | "photo" | "thinking" | "town" | "price" | "phone" | "nophoto" | "review" | "done";

/* ------------------------------------------------------- voice guide */

export type Guide = {
  /** Auto-guidance on (the user can mute it). Explicit "hear" buttons always speak. */
  on: boolean;
  speaking: boolean;
  say: (text: string) => void;
  toggle: (text: string) => void;
  stop: () => void;
};

const GUIDE_KEY = "sanaa:voice-guide:v1";
const GUIDE_ID = "voice-guide";
const guideListeners = new Set<() => void>();
const readGuide = () => {
  try {
    return localStorage.getItem(GUIDE_KEY) !== "off";
  } catch {
    return true;
  }
};
function writeGuide(on: boolean) {
  try {
    localStorage.setItem(GUIDE_KEY, on ? "on" : "off");
  } catch {
    /* private mode */
  }
  guideListeners.forEach((l) => l());
}
const subscribeGuide = (cb: () => void) => {
  guideListeners.add(cb);
  return () => guideListeners.delete(cb);
};

/* --------------------------------------------------------- endpoint */

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const ENDPOINT = API_BASE ? `${API_BASE}/api/voice-to-listing/` : STATIC_EXPORT ? null : "/api/voice-to-listing/";

async function buildDraft(transcript: string, spokenLang: SpokenLang, uiLocale: "en" | "ar", hasPhoto: boolean, signal: AbortSignal): Promise<VoiceResponse> {
  if (ENDPOINT) {
    try {
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript, spokenLang, uiLocale, hasPhoto }),
        signal,
      });
      if (res.ok) {
        const j = (await res.json()) as { draft?: unknown; source?: unknown };
        const draft = parseDraft(j.draft);
        if (draft) return { draft, source: j.source === "ai" ? "ai" : "fallback" };
      }
    } catch (e) {
      if (signal.aborted) throw e;
    }
  }
  return { draft: fallbackDraft({ transcript }), source: "fallback" };
}

/**
 * Next screen: ask for whatever is still missing, one big-choice screen at a
 * time. With no photo yet, the "your listing has no photo" choice comes once,
 * right before the review (the category is known by then, so an illustrative
 * photo can be offered).
 */
function nextAfterDraft(d: VoiceDraft, phoneSkipped: boolean, askPhoto: boolean): Step {
  if (!d.town) return "town";
  if (d.priceAED === null) return "price";
  if (!d.whatsapp && !phoneSkipped) return "phone";
  return askPhoto ? "nophoto" : "review";
}

const STEP_INDEX: Record<Step, number> = { listen: 0, photo: 1, thinking: 2, town: 2, price: 2, phone: 2, nophoto: 1, review: 2, done: 3 };

/** /voice-sell/?mode=type opens with the typing box (read on the client; the page stays static). */
const noopSubscribe = () => () => {};
const readTypeQuery = () => {
  try {
    return new URLSearchParams(window.location.search).get("mode") === "type";
  } catch {
    return false;
  }
};

/** Guide prompts that have a recorded Arabic clip in public/audio/guide-ar/<key>.wav. */
const GUIDE_CLIPS = ["intro", "heardPrompt", "photoPrompt", "thinkingPrompt", "townPrompt", "pricePrompt", "phonePrompt", "reviewPrompt", "livePrompt"] as const;

/* ============================================================ screen */

export function VoiceSellScreen() {
  const s = useStrings(VOICE_STRINGS);
  const { locale } = useT();
  const { ready, identity } = useStore();
  const { speakingId } = useSpeech();
  const guideOn = useSyncExternalStore(subscribeGuide, readGuide, () => true);

  const [step, setStep] = useState<Step>("listen");
  const [spokenLang, setSpokenLang] = useState<SpokenLang | null>(null);
  const [transcript, setTranscript] = useState("");
  const [heardLang, setHeardLang] = useState<SpokenLang>("en-US");
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoKind, setPhotoKind] = useState<PhotoKind>("own");
  /** The no-photo question was answered for this draft (do not ask twice). */
  const [photoAsked, setPhotoAsked] = useState(false);
  const typeQuery = useSyncExternalStore(noopSubscribe, readTypeQuery, () => false);
  const [inputChoice, setInputChoice] = useState<InputMode>(null);
  const inputMode: InputMode = inputChoice ?? (typeQuery ? "type" : null);
  const [entryVia, setEntryVia] = useState<EntryVia>("voice");
  const recognition = useRecognitionSupport();
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [source, setSource] = useState<"ai" | "fallback">("ai");
  const [phoneSkipped, setPhoneSkipped] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [useNewSeller, setUseNewSeller] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<Listing | null>(null);
  const [listenKey, setListenKey] = useState(0);

  const lang: SpokenLang = spokenLang ?? (locale === "ar" ? "ar-AE" : "en-US");

  /* ---- guide speech (read regardless of the Read-Aloud comfort switch) */
  const gestured = useRef(false);
  const speaking = speakingId === GUIDE_ID;
  /** Guide text shown on screen when the device cannot speak this language. */
  const [caption, setCaption] = useState<string | null>(null);
  const sayGuide = useCallback(
    (text: string) => {
      const viaVoice = () => {
        const ok = speak(text, locale, GUIDE_ID);
        setCaption(ok ? null : text);
        return ok;
      };
      // Arabic guide prompts have recorded clips, so they play on every device.
      const key = locale === "ar" ? GUIDE_CLIPS.find((k) => s[k] === text) : undefined;
      if (key) {
        setCaption(null);
        return playClip(`/audio/guide-ar/${key}.wav`, GUIDE_ID, viaVoice) || viaVoice();
      }
      return viaVoice();
    },
    [locale, s],
  );
  const guide = useMemo<Guide>(
    () => ({
      on: guideOn,
      speaking,
      say: (text) => sayGuide(text),
      toggle: (text) => (speaking ? cancelSpeech() : sayGuide(text)),
      stop: () => cancelSpeech(),
    }),
    [guideOn, speaking, sayGuide],
  );

  const promptFor = useCallback(
    (st: Step, str: VoiceStrings): string | null =>
      ({ listen: null, photo: str.photoPrompt, thinking: str.thinkingPrompt, town: str.townPrompt, price: str.pricePrompt, phone: str.phonePrompt, nophoto: str.noPhotoPrompt, review: str.reviewPrompt, done: str.livePrompt })[st],
    [],
  );

  // On each step change: move focus to the step heading and (after a user gesture) speak its prompt.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    const h = document.querySelector<HTMLElement>("[data-voice-flow] [data-step-heading]");
    h?.focus({ preventScroll: true });
    const p = promptFor(step, s);
    setCaption(null);
    if (p && gestured.current && guideOn) sayGuide(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on step changes
  }, [step]);

  useEffect(() => () => cancelSpeech(), []);

  /* ------------------------------------------------------- thinking */
  const abortRef = useRef<AbortController | null>(null);
  const runAi = useCallback(
    async (text: string, sl: SpokenLang, hasPhoto: boolean) => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      setStep("thinking");
      try {
        const started = Date.now();
        const r = await buildDraft(text, sl, locale, hasPhoto, ac.signal);
        // Keep the "building" screen readable for a moment, even when instant.
        const wait = 1400 - (Date.now() - started);
        if (wait > 0) await new Promise((res) => setTimeout(res, wait));
        if (ac.signal.aborted) return;
        setDraft(r.draft);
        setSource(r.source);
        setPhoneSkipped(false);
        setFixing(false);
        setError(null);
        setPhotoAsked(false);
        setStep(nextAfterDraft(r.draft, false, !hasPhoto));
      } catch {
        /* aborted */
      }
    },
    [locale],
  );
  useEffect(() => () => abortRef.current?.abort(), []);

  /* --------------------------------------------------------- edits */
  const after = (d: VoiceDraft, skipped = phoneSkipped) => setStep(fixing ? "review" : nextAfterDraft(d, skipped, !photo && !photoAsked));

  const pickTown = (town: TownId) => {
    if (!draft) return;
    const d = { ...draft, town, stop: town === "liwa" ? draft.stop : null, missing: draft.missing.filter((m) => m !== "town") };
    setDraft(d);
    after(d);
  };
  const pickPrice = (priceAED: number, priceUnit: PriceUnit) => {
    if (!draft) return;
    const d = { ...draft, priceAED, priceUnit };
    setDraft(d);
    after(d);
  };
  const pickPhone = (local: string) => {
    if (!draft) return;
    const d = { ...draft, whatsapp: `971${local.slice(1)}` };
    setDraft(d);
    setPhoneSkipped(false);
    after(d, false);
  };
  const skipPhone = () => {
    if (!draft) return;
    setPhoneSkipped(true);
    after(draft, true);
  };
  const flipKind = () => {
    if (!draft) return;
    const kind = draft.kind === "product" ? "experience" : "product";
    const units = kind === "product" ? PRODUCT_UNITS : EXPERIENCE_UNITS;
    setDraft({
      ...draft,
      kind,
      priceUnit: draft.priceUnit && units.includes(draft.priceUnit) ? draft.priceUnit : units[0],
      deliveryZones: kind === "product" ? (draft.deliveryZones.length ? draft.deliveryZones : ["festival-pickup", "al-dhafra-delivery"]) : [],
    });
  };
  const fix = (f: "town" | "price" | "phone" | "photo") => {
    setFixing(true);
    // Own photo → the photo screen (retake / remove); none or an illustrative photo → the photo choice.
    setStep(f !== "photo" ? f : photo && photoKind === "own" ? "photo" : "nophoto");
  };

  /* ---------------------------------------------------------- photo */
  const pickOwnPhoto = (p: string | null) => {
    setPhoto(p);
    setPhotoKind("own");
  };
  const photoNext = () => {
    // First time: build the draft. Later (from the no-photo choice or review): back to the review.
    if (!draft) return void runAi(transcript, heardLang, !!photo);
    setPhotoAsked(true);
    setStep(photo ? "review" : "nophoto");
  };
  const chooseIllustrative = (src: string) => {
    setPhoto(src);
    setPhotoKind("illustrative");
    setPhotoAsked(true);
    setStep("review");
  };
  const continueWithoutPhoto = () => {
    if (photoKind !== "own") setPhoto(null);
    setPhotoKind("own");
    setPhotoAsked(true);
    setStep("review");
  };
  const addOwnPhoto = () => {
    if (photoKind !== "own") setPhoto(null);
    setPhotoKind("own");
    setStep("photo");
  };
  const sayAgain = () => {
    abortRef.current?.abort();
    cancelSpeech();
    setTranscript("");
    setDraft(null);
    setFixing(false);
    setPhotoAsked(false);
    // An illustrative photo was chosen for the old words; the new words may need another one.
    if (photoKind !== "own") {
      setPhoto(null);
      setPhotoKind("own");
    }
    setListenKey((k) => k + 1);
    setStep("listen");
  };
  /** Back to the very first step with nothing kept: words, photo, answers, draft. */
  const startOver = () => {
    abortRef.current?.abort();
    cancelSpeech();
    setTranscript("");
    setDraft(null);
    setPhoto(null);
    setPhotoKind("own");
    setPhotoAsked(false);
    setPhoneSkipped(false);
    setFixing(false);
    setUseNewSeller(false);
    setInputChoice(null);
    setEntryVia("voice");
    setError(null);
    setPublished(null);
    setPublishing(false);
    setListenKey((k) => k + 1);
    setStep("listen");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const listAnother = () => {
    sayAgain();
    setPhoto(null);
    setPublished(null);
    setError(null);
  };

  /* ------------------------------------------------- preview + seller */
  const spokenName: Bilingual = useMemo(() => {
    if (draft?.sellerName) return draft.sellerName;
    if (draft?.town) {
      const t = getTown(draft.town);
      return { en: interpolate(s.sellerFallback.en, { town: t.name.en }), ar: interpolate(s.sellerFallback.ar, { townAr: t.name.ar }) };
    }
    return s.sellerFallbackPlain;
  }, [draft, s]);

  const existing = identity?.seller ?? null;
  const namesDiffer = !!existing && !!draft?.sellerName && existing.name.en.trim().toLowerCase() !== draft.sellerName.en.trim().toLowerCase() && existing.name.ar.trim() !== draft.sellerName.ar.trim();
  const sellerChoice: SellerChoice = existing && namesDiffer ? { existing: existing.name, spoken: spokenName, useNew: useNewSeller } : null;
  const willUseExisting = !!existing && !(sellerChoice?.useNew ?? false);
  const phone = draft?.whatsapp ?? null;

  const preview: Listing | null = useMemo(() => {
    if (!draft || !draft.town || draft.priceAED === null) return null;
    const town = getTown(draft.town);
    return {
      id: "voice-preview",
      kind: draft.kind,
      title: draft.title,
      description: draft.description,
      category: draft.category,
      sellerId: "preview",
      sellerName: willUseExisting && existing ? existing.name : spokenName,
      town: draft.town,
      ...(draft.stop ? { stop: draft.stop } : {}),
      geo: town.geo,
      x: town.x,
      y: town.y,
      priceAED: draft.priceAED,
      priceUnit: draft.priceUnit ?? (draft.kind === "product" ? "item" : "person"),
      photos: photo ? [photo] : [],
      ...(photo ? { photoKind } : {}),
      pod: draft.pod,
      sedanOk: draft.sedanOk,
      whatsapp: phone ?? (willUseExisting && existing ? existing.whatsapp : ""),
      ...(draft.kind === "product" ? { stockQty: draft.stockQty ?? undefined, deliveryZones: draft.deliveryZones } : { capacity: draft.capacity ?? undefined }),
      source: "voice",
      sample: false,
      status: "live",
      createdAt: "",
      updatedAt: "",
      views: 0,
    };
  }, [draft, photo, photoKind, phone, spokenName, willUseExisting, existing]);

  const publish = async () => {
    if (!draft || !preview) return;
    setPublishing(true);
    setError(null);
    cancelSpeech();
    try {
      if (sellerChoice?.useNew) forgetSeller();
      const input: ListingInput = {
        kind: draft.kind,
        title: draft.title,
        description: draft.description,
        category: draft.category,
        town: preview.town,
        ...(preview.stop ? { stop: preview.stop } : {}),
        priceAED: preview.priceAED,
        priceUnit: preview.priceUnit,
        photos: photo ? [photo] : [],
        // Marks illustrative / AI pictures so every card and detail sheet labels them.
        ...(photo ? { photoKind } : {}),
        pod: draft.pod,
        sedanOk: draft.sedanOk,
        ...(phone ? { whatsapp: phone } : willUseExisting ? {} : { whatsapp: VOICE_DEMO_WHATSAPP }),
        ...(draft.kind === "product"
          ? { deliveryZones: draft.deliveryZones.length ? draft.deliveryZones : ["festival-pickup", "al-dhafra-delivery"], ...(draft.stockQty !== null ? { stockQty: Math.min(draft.stockQty, 10_000) } : {}) }
          : draft.capacity !== null
            ? { capacity: draft.capacity }
            : {}),
        source: "voice",
        status: "live",
      };
      const listing = await createListing(input, { name: spokenName, town: preview.town, whatsapp: phone ?? VOICE_DEMO_WHATSAPP, kind: "voice" });
      setPublished(listing);
      setStep("done");
    } catch (e) {
      const code = e instanceof StoreError ? e.message : "";
      setError(code ? `${s.publishFailed} (${code})` : s.publishFailed);
    } finally {
      setPublishing(false);
    }
  };

  /* ------------------------------------------------------------ view */
  const stepIdx = STEP_INDEX[step];
  const typingNow = step === "listen" ? inputMode === "type" || (inputMode === null && recognition === false) : entryVia === "typed";
  /** Typed sellers get "Write it again" instead of "Say it again" on later screens. */
  const sf: VoiceStrings = entryVia === "typed" && step !== "listen" ? { ...s, sayAgain: s.writeAgain } : s;
  const photoLabel = !photo ? s.photoNone : photoKind === "illustrative" ? s.photoIllustrative : s.photoOwn;
  const STEPS: Array<{ label: string; icon: LucideIcon }> = [
    typingNow ? { label: s.steps.write, icon: Keyboard } : { label: s.steps.speak, icon: Mic },
    { label: s.steps.photo, icon: Camera },
    { label: s.steps.check, icon: ClipboardCheck },
    { label: s.steps.live, icon: CircleCheck },
  ];

  return (
    <>
      <PageHeader
        title={s.title}
        subtitle={s.subtitle}
        speakText={`${s.title}. ${s.subtitle}`}
        actions={<GuideToggle on={guideOn} onToggle={() => (guideOn ? (cancelSpeech(), writeGuide(false)) : writeGuide(true))} onLabel={s.guideOn} offLabel={s.guideOff} />}
      />

      <div
        data-voice-flow
        className="mx-auto w-full max-w-[42rem]"
        onPointerDownCapture={() => (gestured.current = true)}
        onKeyDownCapture={() => (gestured.current = true)}
      >
        {caption && (
          <div role="status" className="mb-5 rounded-card border-[1.5px] border-accent/45 bg-card p-4 shadow-card">
            <p className="text-[1.0625rem] leading-relaxed font-medium text-ink">{caption}</p>
            <p className="mt-2 text-[0.8125rem] text-ink-subtle">
              {locale === "ar"
                ? "هذا الجهاز لا يحتوي على صوت عربي، لذلك نعرض التعليمات مكتوبة."
                : "This device has no voice for this language, so the instructions are shown as text."}
            </p>
          </div>
        )}
        {/* Progress: icon + word, never colour alone */}
        <nav aria-label={interpolate(s.stepOf, { n: stepIdx + 1 })} className="mb-6 sm:mb-8">
          <ol className="grid grid-cols-4 gap-2">
            {STEPS.map((st, i) => {
              const state = i < stepIdx ? "done" : i === stepIdx ? "current" : "todo";
              return (
                <li key={st.label} aria-current={state === "current" ? "step" : undefined} className="flex flex-col items-center gap-1.5 text-center">
                  <span
                    className={cn(
                      "grid size-10 place-items-center rounded-full border-2 transition-colors sm:size-12",
                      state === "current" && "border-accent bg-accent text-on-accent",
                      state === "done" && "border-ink bg-ink text-cream",
                      state === "todo" && "border-line-strong text-ink-muted",
                    )}
                  >
                    {state === "done" ? <CircleCheck aria-hidden className="size-6" /> : <st.icon aria-hidden className="size-5 sm:size-6" />}
                  </span>
                  <span className={cn("text-[0.9375rem] leading-tight", state === "current" ? "font-semibold text-ink" : "text-ink-muted")}>{st.label}</span>
                </li>
              );
            })}
          </ol>
        </nav>
        {step !== "listen" && step !== "done" && (
          <div className="-mt-3 mb-5 flex justify-center sm:-mt-4">
            <button
              type="button"
              onClick={startOver}
              disabled={publishing}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-[0.9375rem] font-medium text-ink-muted transition-colors hover:border-accent hover:text-accent-ink disabled:opacity-45"
            >
              <RotateCcw aria-hidden className="size-4 rtl:-scale-x-100" />
              {locale === "ar" ? "ابدأ من جديد" : "Start over"}
            </button>
          </div>
        )}

        {!ready ? (
          <div aria-busy="true" aria-label={s.loading} className="flex flex-col items-center gap-6 rounded-card border border-line bg-card p-8">
            <Skeleton className="h-14 w-60" rounded="rounded-full" />
            <Skeleton className="size-44" rounded="rounded-full" />
            <SkeletonText lines={2} className="w-full max-w-xs" />
          </div>
        ) : (
          <motion.section
              key={step === "listen" ? `listen-${listenKey}` : step}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } }}
            >
              {step === "listen" && (
                <ListenStep
                  s={s}
                  guide={guide}
                  spokenLang={lang}
                  onSpokenLang={setSpokenLang}
                  inputMode={inputMode}
                  onInputMode={setInputChoice}
                  initialTranscript={transcript}
                  onDone={(text, sl, via) => {
                    setTranscript(text);
                    setHeardLang(sl);
                    setEntryVia(via);
                    setStep("photo");
                  }}
                />
              )}
              {step === "photo" && <PhotoStep s={s} guide={guide} photo={photo} onPhoto={pickOwnPhoto} onNext={photoNext} />}
              {step === "thinking" && <Thinking s={s} typed={entryVia === "typed"} />}
              {step === "town" && draft && <TownStep s={sf} guide={guide} onSayAgain={sayAgain} value={draft.town} onPick={pickTown} />}
              {step === "price" && draft && <PriceStep s={sf} guide={guide} onSayAgain={sayAgain} kind={draft.kind} value={draft.priceAED} unit={draft.priceUnit} onDone={pickPrice} />}
              {step === "phone" && draft && <PhoneStep s={sf} guide={guide} onSayAgain={sayAgain} onDone={pickPhone} onSkip={skipPhone} />}
              {step === "nophoto" && draft && (
                <NoPhotoStep
                  s={s}
                  guide={guide}
                  listing={draft}
                  current={photo && photoKind === "illustrative" ? photo : null}
                  onOwn={addOwnPhoto}
                  onIllustrative={chooseIllustrative}
                  onContinue={continueWithoutPhoto}
                />
              )}
              {step === "review" && preview && (
                <ReviewStep
                  s={sf}
                  guide={guide}
                  preview={preview}
                  hasPhone={!!phone || (willUseExisting && existing?.whatsapp !== VOICE_DEMO_WHATSAPP)}
                  offline={source === "fallback"}
                  sellerChoice={sellerChoice}
                  onSellerChoice={setUseNewSeller}
                  onFlipKind={flipKind}
                  onFix={fix}
                  photoLabel={photoLabel}
                  onPublish={() => void publish()}
                  publishing={publishing}
                  error={error}
                  onSayAgain={sayAgain}
                />
              )}
              {step === "done" && published && <DoneStep s={s} guide={guide} published={published} onAnother={listAnother} />}
            </motion.section>
        )}

        <p className="mt-14 border-t border-line pt-6 text-center text-[1rem] text-ink-muted">
          <Link href="/seller-hub/" className="link-quiet inline-flex min-h-11 items-center">
            {s.proHub}
          </Link>
        </p>
      </div>
    </>
  );
}

/* ------------------------------------------------------------ thinking */

function Thinking({ s, typed }: { s: VoiceStrings; typed: boolean }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => Math.min(x + 1, s.thinkingSteps.length - 1)), 1600);
    return () => window.clearInterval(id);
  }, [s.thinkingSteps.length]);
  return (
    <div className="flex flex-col items-center gap-8 py-6 text-center" aria-busy="true">
      <div className="relative grid size-36 place-items-center">
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-4 border-line border-t-accent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
        />
        {typed ? <Keyboard aria-hidden className="absolute size-12 text-ink" /> : <Mic aria-hidden className="absolute size-12 text-ink" />}
      </div>
      <h2 tabIndex={-1} data-step-heading className="text-[2rem] font-semibold leading-tight outline-none sm:text-[2.5rem]">
        {s.thinkingTitle}
      </h2>
      <ol className="flex flex-col gap-3 text-start" aria-live="polite">
        {s.thinkingSteps.map((t, n) => (
          <li key={t} className={cn("flex items-center gap-3 text-[1.25rem] transition-opacity", n <= i ? "opacity-100" : "opacity-40")}>
            {n < i ? <CircleCheck aria-hidden className="size-7 text-accent-ink" /> : <span aria-hidden className={cn("size-7 rounded-full border-2", n === i ? "border-accent" : "border-line-strong")} />}
            {t}
          </li>
        ))}
      </ol>
    </div>
  );
}
