import "server-only";

import { getTown } from "@/data/aldhafra";
import { formatPriceRange } from "@/lib/priceRange";
import { storePhotoBytes } from "@/lib/store/server";
import type { PriceRange } from "@/lib/store/types";
import { downloadMedia, sendButtons, sendList, sendText } from "@/lib/whatsapp/api";
import {
  BRAND,
  CANCEL_WORDS,
  CATEGORY,
  DELETE,
  DELETE_WORDS,
  DELIVERY,
  DELIVERY_BUTTONS,
  DONE,
  EXTRA,
  footer,
  GENERAL,
  KIND,
  MAX_PHOTOS,
  MENU_WORDS,
  NAME,
  PHOTO,
  PREVIEW,
  PRICE,
  PRICE_RANGES,
  QUICK_CATEGORIES,
  QUICK_TOWNS,
  TOWN,
  WELCOME,
  ZONES_FOR,
} from "@/lib/whatsapp/copy";
import { deleteSellerData, guessCategory, listingLink, listingTitle, matchTown, placeLabel, publishListing } from "@/lib/whatsapp/publish";
import { loadSession, newSession, saveSession, type Session, type Step } from "@/lib/whatsapp/session";

/**
 * The Sanaa listing conversation. One call per incoming WhatsApp message:
 * read the seller's saved step, apply their answer, save, ask the next
 * question. All wording lives in lib/whatsapp/copy.ts.
 *
 *   welcome/language → 1 kind → 2 category (or Other: typed) → 3 town (or Other: typed)
 *   → 4 price range → 5 delivery / car access → 6 name → 7 extra info (optional)
 *   → 8 photos (optional) → preview → publish → link
 */

export type Incoming =
  | { type: "text"; text: string }
  | { type: "choice"; id: string }
  | { type: "image"; mediaId: string }
  | { type: "other" };

const norm = (s: string) => s.trim().toLowerCase().replace(/[«»"'.!؟?]/g, "");

/* ------------------------------------------------------------ questions */

/** Sends the question for the seller's current step (with an optional note above it). */
async function ask(to: string, s: Session, note?: string): Promise<void> {
  const L = s.lang;
  const body = (b: string) => (note ? `${note}\n\n${b}` : b);
  const header = BRAND[L];

  switch (s.step) {
    case "lang":
      return sendButtons(to, body(WELCOME.body), WELCOME.buttons, { header: WELCOME.header, footer: WELCOME.footer });

    case "kind":
      return sendButtons(
        to,
        body(KIND[L].body),
        [
          { id: "kind:product", title: KIND[L].product },
          { id: "kind:experience", title: KIND[L].experience },
        ],
        { header, footer: footer(L, 1) },
      );

    case "category": {
      const kind = s.kind ?? "product";
      return sendButtons(
        to,
        body(kind === "product" ? CATEGORY[L].product : CATEGORY[L].experience),
        [...QUICK_CATEGORIES[kind].map((c) => ({ id: `cat:${c.id}`, title: c.title[L] })), { id: "cat:other", title: CATEGORY[L].other }],
        { header, footer: footer(L, 2) },
      );
    }

    case "categoryOther":
      return sendText(to, body(CATEGORY[L].otherAsk));

    case "town":
      return sendList(
        to,
        body(TOWN[L].body),
        TOWN[L].button,
        [
          ...QUICK_TOWNS.map((id) => ({ id: `town:${id}`, title: getTown(id).name[L] })),
          { id: "town:other", title: TOWN[L].other, description: TOWN[L].otherDesc },
        ],
        { header, footer: footer(L, 3) },
      );

    case "townOther":
      return sendText(to, body(TOWN[L].otherAsk));

    case "price":
      return sendList(
        to,
        body(PRICE[L].body),
        PRICE[L].button,
        PRICE_RANGES[s.kind ?? "product"].map((r) => ({ id: `price:${r.min}-${r.max ?? ""}`, title: formatPriceRange(L, r) })),
        { header, footer: footer(L, 4) },
      );

    case "delivery": {
      const B = DELIVERY_BUTTONS[L];
      return s.kind === "experience"
        ? sendButtons(
            to,
            body(DELIVERY[L].experience),
            [
              { id: "car:any", title: B.anyCar },
              { id: "car:4x4", title: B.fourByFour },
            ],
            { header, footer: footer(L, 5) },
          )
        : sendButtons(
            to,
            body(DELIVERY[L].product),
            [
              { id: "del:pickup", title: B.pickup },
              { id: "del:dhafra", title: B.dhafra },
              { id: "del:uae", title: B.uae },
            ],
            { header, footer: footer(L, 5) },
          );
    }

    case "name":
      if (!s.profileName) return sendText(to, body(NAME[L].ask));
      return sendButtons(
        to,
        body(NAME[L].body),
        [
          { id: "name:use", title: NAME[L].use(s.profileName) },
          { id: "name:type", title: NAME[L].other },
        ],
        { header, footer: footer(L, 6) },
      );

    case "nameType":
      return sendText(to, body(NAME[L].ask));

    case "extra":
      return sendButtons(to, body(EXTRA[L].body), [{ id: "extra:skip", title: EXTRA[L].skip }], { header, footer: footer(L, 7) });

    case "photo":
      return s.photos.length
        ? sendButtons(to, body(PHOTO[L].got(s.photos.length)), [{ id: "photo:next", title: PHOTO[L].next }], { header, footer: footer(L, 8) })
        : sendButtons(to, body(PHOTO[L].body), [{ id: "photo:skip", title: PHOTO[L].skip }], { header, footer: footer(L, 8) });

    case "preview":
      return sendButtons(
        to,
        body(previewText(to, s)),
        [
          { id: "pv:publish", title: PREVIEW[L].publish },
          { id: "pv:restart", title: PREVIEW[L].restart },
          { id: "pv:cancel", title: PREVIEW[L].cancel },
        ],
        { header },
      );

    case "deleteConfirm":
      return sendButtons(
        to,
        body(DELETE[L].ask),
        [
          { id: "del-data:yes", title: DELETE[L].yes },
          { id: "del-data:keep", title: DELETE[L].keep },
        ],
        { header },
      );

    case "done":
      return;
  }
}

function previewText(phone: string, s: Session): string {
  const L = s.lang;
  const P = PREVIEW[L];
  const zoneKey = s.zones?.includes("uae-wide") ? "uae" : s.zones?.includes("al-dhafra-delivery") ? "dhafra" : "pickup";
  const lines = [
    P.title,
    "",
    `*${listingTitle(s)[L]}*`,
    `💰 ${s.range ? formatPriceRange(L, s.range) : "—"}`,
    `📍 ${placeLabel(s)[L]}`,
    s.kind === "experience" ? (s.sedanOk === false ? P.car.fourByFour : P.car.any) : P.zones[zoneKey],
    `👤 ${s.name ?? s.profileName ?? ""} · +${phone}`,
    s.photos.length ? P.photos(s.photos.length) : P.noPhoto,
  ];
  if (s.extra) lines.push("", ...s.extra.slice(0, 400).split("\n").map((x) => `> ${x}`));
  lines.push("", P.ask);
  return lines.join("\n");
}

/* --------------------------------------------------------------- answers */

function next(s: Session, step: Step) {
  s.step = step;
}

/** Applies a tapped option. Returns false when it doesn't belong to the current step. */
function applyChoice(s: Session, id: string): boolean {
  const [k, v] = id.split(":");
  switch (s.step) {
    case "lang":
      if (k !== "lang" || (v !== "ar" && v !== "en")) return false;
      s.lang = v;
      next(s, "kind");
      return true;
    case "kind":
      if (k !== "kind" || (v !== "product" && v !== "experience")) return false;
      s.kind = v;
      next(s, "category");
      return true;
    case "category":
    case "categoryOther":
      if (k !== "cat") return false;
      if (v === "other") {
        next(s, "categoryOther");
        return true;
      }
      if (!QUICK_CATEGORIES[s.kind ?? "product"].some((c) => c.id === v)) return false;
      s.category = v as Session["category"];
      s.customCategory = undefined;
      next(s, "town");
      return true;
    case "town":
    case "townOther":
      if (k !== "town") return false;
      if (v === "other") {
        next(s, "townOther");
        return true;
      }
      if (!QUICK_TOWNS.includes(v as (typeof QUICK_TOWNS)[number])) return false;
      s.town = v as Session["town"];
      s.customPlace = undefined;
      next(s, "price");
      return true;
    case "price": {
      if (k !== "price") return false;
      const [lo, hi] = (v ?? "").split("-");
      const range: PriceRange = hi ? { min: Number(lo), max: Number(hi) } : { min: Number(lo) };
      if (!PRICE_RANGES[s.kind ?? "product"].some((r) => r.min === range.min && r.max === range.max)) return false;
      s.range = range;
      next(s, "delivery");
      return true;
    }
    case "delivery":
      if (s.kind === "experience") {
        if (k !== "car" || (v !== "any" && v !== "4x4")) return false;
        s.sedanOk = v === "any";
      } else {
        if (k !== "del" || (v !== "pickup" && v !== "dhafra" && v !== "uae")) return false;
        s.zones = ZONES_FOR[v];
      }
      next(s, "name");
      return true;
    case "name":
    case "nameType":
      if (k !== "name") return false;
      if (v === "use" && s.profileName) {
        s.name = s.profileName;
        next(s, "extra");
      } else next(s, "nameType");
      return true;
    case "extra":
      if (id !== "extra:skip") return false;
      s.extra = undefined;
      next(s, "photo");
      return true;
    case "photo":
      if (id !== "photo:skip" && id !== "photo:next") return false;
      next(s, "preview");
      return true;
    default:
      return false;
  }
}

/** Applies typed text. Returns a note to show when the text doesn't fit the step. */
function applyText(s: Session, raw: string): string | null {
  const text = raw.trim().replace(/\s+/g, " ");
  const tooShort = Array.from(text).length < 2;
  switch (s.step) {
    case "category":
    case "categoryOther":
      // Typing at the category step counts as "Other".
      if (tooShort) return GENERAL[s.lang].tooShort;
      s.customCategory = text.slice(0, 80);
      s.category = guessCategory(text, s.kind ?? "product");
      next(s, "town");
      return null;
    case "town":
    case "townOther": {
      if (tooShort) return GENERAL[s.lang].tooShort;
      const id = matchTown(text);
      if (id) {
        s.town = id;
        s.customPlace = undefined;
      } else {
        // Not one of the six towns: keep their words, pin the map at Madinat Zayed (the region's centre).
        s.town = "madinat-zayed";
        s.customPlace = text.slice(0, 80);
      }
      next(s, "price");
      return null;
    }
    case "lang": {
      const t = text.toLowerCase();
      if (t.includes("english") || t === "en") s.lang = "en";
      else if (t.includes("عرب")) s.lang = "ar";
      else return GENERAL[s.lang].tapOption;
      next(s, "kind");
      return null;
    }
    case "name":
    case "nameType":
      // Typing a name instead of tapping a button is fine too.
      if (tooShort) return GENERAL[s.lang].tooShort;
      s.name = text.slice(0, 80);
      next(s, "extra");
      return null;
    case "extra":
      if (tooShort) return GENERAL[s.lang].tooShort;
      s.extra = raw.trim().slice(0, 1500);
      next(s, "photo");
      return null;
    default:
      return GENERAL[s.lang].tapOption;
  }
}

/* --------------------------------------------------------------- entry */

/** Handles one incoming message from `from` (digits, with country code). */
export async function handleMessage(from: string, msg: Incoming, profileName?: string): Promise<void> {
  const saved = await loadSession(from);
  const typed = msg.type === "text" ? norm(msg.text) : "";

  // "delete" at any time: confirm first, then remove everything this number published.
  if (DELETE_WORDS.includes(typed)) {
    const s = saved ?? newSession(profileName?.trim());
    // Before a language was chosen, guess it from the word they typed.
    if (!saved || saved.step === "lang") s.lang = /[a-z]/.test(typed) ? "en" : "ar";
    s.step = "deleteConfirm";
    await saveSession(from, s);
    return ask(from, s);
  }
  if (saved?.step === "deleteConfirm" && msg.type === "choice" && msg.id.startsWith("del-data:")) {
    saved.step = "done";
    saved.listingId = undefined;
    await saveSession(from, saved);
    if (msg.id !== "del-data:yes") return sendText(from, DELETE[saved.lang].kept);
    try {
      const n = await deleteSellerData(from);
      return sendText(from, DELETE[saved.lang].done(n));
    } catch (e) {
      console.warn("[wa] delete failed", e instanceof Error ? `${e.name}: ${e.message}` : "unknown");
      return sendText(from, DONE[saved.lang].failed);
    }
  }

  // A repeat tap on "Publish" after publishing: don't create a duplicate.
  if (saved?.step === "done" && msg.type === "choice" && msg.id === "pv:publish" && saved.listingId) {
    return sendText(from, DONE[saved.lang].already(listingLink(saved.listingId)), true);
  }

  // No conversation yet, the last one finished, or the seller asked for the menu: welcome.
  if (!saved || saved.step === "done" || MENU_WORDS.includes(typed) || (msg.type === "choice" && msg.id === "pv:restart")) {
    const s = newSession(profileName?.trim() || saved?.profileName);
    // "Start over" keeps the language they already chose.
    if (saved && msg.type === "choice" && msg.id === "pv:restart") {
      s.lang = saved.lang;
      s.step = "kind";
    }
    await saveSession(from, s);
    return ask(from, s);
  }

  const s = saved;
  if (profileName?.trim()) s.profileName = profileName.trim();

  if (CANCEL_WORDS.includes(typed) || (msg.type === "choice" && msg.id === "pv:cancel")) {
    s.step = "done";
    s.listingId = undefined;
    await saveSession(from, s);
    return sendText(from, GENERAL[s.lang].cancelled);
  }

  // Preview → Publish.
  if (s.step === "preview" && msg.type === "choice" && msg.id === "pv:publish") {
    try {
      const { id, title } = await publishListing(from, s);
      s.step = "done";
      s.listingId = id;
      await saveSession(from, s);
      return sendText(from, DONE[s.lang].live(title[s.lang], listingLink(id)), true);
    } catch (e) {
      console.warn("[wa] publish failed", e instanceof Error ? `${e.name}: ${e.message}` : "unknown");
      return sendText(from, DONE[s.lang].failed);
    }
  }

  let note: string | undefined;
  if (msg.type === "choice") {
    if (!applyChoice(s, msg.id)) note = GENERAL[s.lang].tapOption;
  } else if (msg.type === "text") {
    note = applyText(s, msg.text) ?? undefined;
  } else if (msg.type === "image") {
    if (s.step === "photo") {
      const got = await downloadMedia(msg.mediaId).catch(() => null);
      const url = got ? await storePhotoBytes(got.mime, got.data).catch(() => null) : null;
      if (!url) note = PHOTO[s.lang].failed;
      else {
        s.photos.push(url);
        if (s.photos.length >= MAX_PHOTOS) s.step = "preview";
      }
    } else note = GENERAL[s.lang].tapOption;
  } else {
    note = GENERAL[s.lang].textOnly;
  }

  // Without a WhatsApp profile name there is nothing to offer: ask them to type one.
  if (s.step === "name" && !s.profileName) s.step = "nameType";
  await saveSession(from, s);
  return ask(from, s, note);
}
