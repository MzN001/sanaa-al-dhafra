"use client";

/**
 * Host Studio draft: ONE reducer for the whole wizard (no persistence).
 * Side effects owned here: GPS lookup, the simulated publish delay, and
 * revoking photo object URLs. Dictation itself lives in VoiceNote.
 */

import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import type { CategoryId, Geo, TownId } from "@/data/aldhafra";
import { towns } from "@/data/aldhafra";
import type { Locale, PodNeeds } from "@/lib/prefs";

export type StepIndex = 0 | 1 | 2;
export type GpsStatus = "idle" | "locating" | "pinned" | "failed" | "denied" | "unsupported";
export type PublishStatus = "idle" | "publishing" | "published";

export type Draft = {
  step: StepIndex;
  /** +1 forward, -1 back (drives the slide direction). */
  direction: 1 | -1;
  /** True after the first step change — headings take focus from then on. */
  navigated: boolean;
  category: CategoryId | null;
  gps: GpsStatus;
  geo: Geo | null;
  /** Distance (km) from the pinned spot to the nearest town. */
  nearestKm: number | null;
  town: TownId | null;
  townPickerOpen: boolean;
  /** null = follow the app language. */
  voiceLang: Locale | null;
  /** The owner's story: dictated (and/or typed), in voiceLang. */
  story: string;
  photoUrl: string | null;
  name: string;
  /** Digits only. */
  price: string;
  pod: PodNeeds;
  publish: PublishStatus;
};

type Action =
  | { type: "category"; id: CategoryId }
  | { type: "gpsStart" }
  | { type: "gpsPinned"; geo: Geo; town: TownId; km: number }
  | { type: "gpsFailed"; status: "failed" | "denied" | "unsupported" }
  | { type: "town"; id: TownId }
  | { type: "townPicker"; open: boolean }
  | { type: "voiceLang"; lang: Locale }
  | { type: "story"; value: string }
  | { type: "photo"; url: string | null }
  | { type: "name"; value: string }
  | { type: "price"; value: string }
  | { type: "pod"; key: keyof PodNeeds; value: boolean }
  | { type: "go"; step: StepIndex }
  | { type: "publishStart" }
  | { type: "publishDone" }
  | { type: "reset" };

/** Story length cap (matches the API). */
export const STORY_MAX = 1500;
const PUBLISH_MS = 1200;

const INITIAL: Draft = {
  step: 0,
  direction: 1,
  navigated: false,
  category: null,
  gps: "idle",
  geo: null,
  nearestKm: null,
  town: null,
  townPickerOpen: false,
  voiceLang: null,
  story: "",
  photoUrl: null,
  name: "",
  price: "",
  pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
  publish: "idle",
};

function reducer(s: Draft, a: Action): Draft {
  switch (a.type) {
    case "category":
      return { ...s, category: a.id };
    case "gpsStart":
      return { ...s, gps: "locating" };
    case "gpsPinned":
      return { ...s, gps: "pinned", geo: a.geo, town: a.town, nearestKm: a.km, townPickerOpen: false };
    case "gpsFailed":
      return { ...s, gps: a.status, geo: null, nearestKm: null, townPickerOpen: true };
    case "town":
      return { ...s, town: a.id };
    case "townPicker":
      return { ...s, townPickerOpen: a.open };
    case "voiceLang":
      return { ...s, voiceLang: a.lang };
    case "story":
      return { ...s, story: a.value.slice(0, STORY_MAX) };
    case "photo":
      return { ...s, photoUrl: a.url };
    case "name":
      return { ...s, name: a.value.slice(0, 60) };
    case "price":
      return { ...s, price: a.value.replace(/\D/g, "").slice(0, 5) };
    case "pod":
      return { ...s, pod: { ...s.pod, [a.key]: a.value } };
    case "go":
      return { ...s, step: a.step, direction: a.step > s.step ? 1 : -1, navigated: true };
    case "publishStart":
      return s.publish === "idle" ? { ...s, publish: "publishing" } : s;
    case "publishDone":
      return { ...s, publish: "published" };
    case "reset":
      return { ...INITIAL, direction: -1, navigated: true, voiceLang: s.voiceLang };
  }
}

/** Great-circle distance in km. */
function haversineKm(a: Geo, b: Geo): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestTown(geo: Geo): { town: TownId; km: number } {
  let best = { town: towns[0].id, km: Infinity };
  for (const t of towns) {
    const km = haversineKm(geo, t.geo);
    if (km < best.km) best = { town: t.id, km };
  }
  return { town: best.town, km: Math.round(best.km) };
}

/** Pinned further than this from every town → "you seem outside Al Dhafra". */
export const FAR_KM = 150;

export function useHostDraft() {
  const [draft, dispatch] = useReducer(reducer, INITIAL);
  /** Bumped on reset so a late GPS answer from an old draft is ignored. */
  const gpsRequest = useRef(0);

  // Simulated publish.
  useEffect(() => {
    if (draft.publish !== "publishing") return;
    const id = window.setTimeout(() => dispatch({ type: "publishDone" }), PUBLISH_MS);
    return () => window.clearTimeout(id);
  }, [draft.publish]);

  // Revoke each photo URL when it is replaced/removed and on unmount.
  useEffect(() => {
    const url = draft.photoUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [draft.photoUrl]);

  const pinGps = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      dispatch({ type: "gpsFailed", status: "unsupported" });
      return;
    }
    const req = ++gpsRequest.current;
    dispatch({ type: "gpsStart" });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (req !== gpsRequest.current) return;
        const geo = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const { town, km } = nearestTown(geo);
        dispatch({ type: "gpsPinned", geo, town, km });
      },
      (err) => {
        if (req !== gpsRequest.current) return;
        dispatch({ type: "gpsFailed", status: err.code === err.PERMISSION_DENIED ? "denied" : "failed" });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 120000 },
    );
  }, []);

  const actions = useMemo(
    () => ({
      setCategory: (id: CategoryId) => dispatch({ type: "category", id }),
      pinGps,
      setTown: (id: TownId) => dispatch({ type: "town", id }),
      setTownPicker: (open: boolean) => dispatch({ type: "townPicker", open }),
      setVoiceLang: (lang: Locale) => dispatch({ type: "voiceLang", lang }),
      setStory: (value: string) => dispatch({ type: "story", value }),
      setPhoto: (url: string | null) => dispatch({ type: "photo", url }),
      setName: (value: string) => dispatch({ type: "name", value }),
      setPrice: (value: string) => dispatch({ type: "price", value }),
      setPod: (key: keyof PodNeeds, value: boolean) => dispatch({ type: "pod", key, value }),
      go: (step: StepIndex) => dispatch({ type: "go", step }),
      publish: () => dispatch({ type: "publishStart" }),
      reset: () => {
        gpsRequest.current++;
        dispatch({ type: "reset" });
      },
    }),
    [pinGps],
  );

  /** What still blocks "Continue" on each step (empty = ready). */
  const missing = useMemo(
    () => ({
      0: [!draft.category && "category", !draft.town && "place"].filter(Boolean) as Array<"category" | "place">,
      1: (draft.name.trim() ? [] : ["name"]) as Array<"name">,
      2: [] as never[],
    }),
    [draft.category, draft.town, draft.name],
  );

  return { draft, actions, missing };
}

export type HostActions = ReturnType<typeof useHostDraft>["actions"];
