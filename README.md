# Sanaa Al Dhafra · صناعة الظفرة

A bilingual (English / Arabic, RTL) heritage marketplace for the Al Dhafra
region of Abu Dhabi. Visitors buy local products, book experiences and plan
routes between the six towns. Sellers list by voice and manage orders in the
Pro Seller Hub.

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · `motion` ·
lucide-react · lottie-web · `qrcode` · @anthropic-ai/sdk.

## Run

```bash
npm install
cp .env.example .env.local   # optional: ANTHROPIC_API_KEY for Ask Sanaa
npm run dev                  # http://localhost:3000
npm run lint && npx tsc --noEmit
npm run build                # server build (pages + /api/**)
npm run build:mobile         # static export to ./out (MOBILE_EXPORT=1), for Capacitor later
```

Route handlers live in `route.api.ts` files. That page extension is only
registered in the server build, so the static export has no API. There, the
store runs in **local mode** unless `NEXT_PUBLIC_API_BASE_URL` points at a
deployed server build.

## Routes

| Route | Screen |
| --- | --- |
| `/` | `components/landing/LandingScreen` (seller-first hero, anchor `#how`, Sanaa welcome prompt) |
| `/plan` | `components/landing/PlanScreen` (visitor trip planner) |
| `/explore` | `components/explore/ExploreScreen` (map + routes; reads the store) |
| `/marketplace` | `components/marketplace/MarketplaceScreen` |
| `/voice-sell` | `components/voice/VoiceSellScreen` |
| `/seller-hub` | `components/seller/SellerHubScreen` |
| `/passport` | `components/passport/PassportScreen` |
| `/impact` | `components/impact/ImpactScreen` |
| `/directory` | client redirect to `/marketplace/` |
| `/host` | client redirect to `/voice-sell/` (`components/host/*` is parked) |

All internal links use trailing slashes (`trailingSlash: true`).

## Shell

From top to bottom, every page has:

1. **Comfort Bar** (`components/shell/ComfortBar.tsx`). This is the persistent accessibility strip. It is 56px tall (`--comfort-h`) plus a 1px hairline, and it is **not sticky**. It holds four switches: Large Text, Sunlight High-Contrast, Read-Aloud (ar-AE / en-US) and POD & Family Filter. When the POD filter is on, a row of need chips appears below it.
2. **TopBar**. It is `sticky top-0 z-40` and its height is `--bar-h`: 64px on phones and 72px from 1024px up. The nav links collapse into the `MenuSheet` below 1100px. Offset your own sticky elements with `top-[calc(var(--bar-h)+1rem)]`.
3. **`<main id="main">`**. It is already padded and capped at 1240px wide. The exception is `/`, which is full-bleed.
4. **Footer**.

The opening animation is `components/shell/IntroReveal.tsx`. It plays once per session, is skippable and is disabled under reduced motion. `<Stagger>` and `<PageHeader>` wait for it automatically.

## Design system

- **Colours:**
  - Cream `#F3EEE3`: the page background (`bg-sand` / `bg-cream`).
  - Ink `#111111`: text (`text-ink`).
  - Burnt orange `#D9541E`: the accent (`bg-accent`, `text-accent-ink` for small text).
  - Cards are `#FBF8F2` (`bg-card`) with a hairline `#E0D8C8` (`border-line`).
  - The dark theme uses an ink canvas with `#1A1917` cards. High-contrast and Large Text are applied as `html` data attributes.
- **Rules:**
  - Ink text on an orange fill. Orange *text* only at large sizes; use `text-accent-ink` for small text.
  - Never use colour alone to convey meaning.
- **Fonts:** Jost (`font-display`) for the wordmark and headings; Readex Pro (`font-sans`) for body text and Arabic.
- **Utilities:** `eyebrow`, `display`, `link`, `link-quiet`, `hairline`, `tabular`, `sadu sadu-band|sadu-zigzag|sadu-triangles`.
- **Brand components:**
  - `components/SanaaLogo.tsx`: `<SanaaMark>`, `<SanaaLogo>`, `emblemSvgString()`.
  - `components/brand/SaduBand.tsx`.
- **Buttons:** `components/ui/Button.tsx`.
  - `primary`: ink, turning orange on hover.
  - `secondary`: outline.
  - `accent`, `ghost`.
- **Touch targets:** at least 44px everywhere; 56px in the Comfort Bar.

## Shared data store

| File | Contents |
| --- | --- |
| `lib/store/types.ts` | Listing, Seller, Order, Booking, PassInfo, ReturnAlert, ImpactSnapshot |
| `lib/store/seed.ts` | 39 sample listings (the 28 legacy hosts plus 11 products), sellers, orders and bookings. All are `sample: true` |
| `lib/store/engine.ts` | Pure validators, mutations and `computeImpact`, shared by the server and local mode |
| `lib/store/server.ts` | JSON-file store (`.data/store.json`) with atomic writes, a mutex and photo files |
| `lib/store/client.tsx` | `StoreProvider` plus hooks |
| `app/api/store/**` | REST, SSE and version endpoints |

**The file store does not persist on serverless hosts.** Use a Node server with a persistent disk, or implement `StorageAdapter`.

**Hooks** (from `@/lib/store/client`):
- `useStore`
- `useListings(filter)`, `useListing(id)`
- `useSeller()`, `useMyListings()`, `useSellerOrders()`, `useSellerBookings()`
- `useImpact()`, `useMyActivity()`

**Mutations:**
- `createListing`, `updateListing`, `setListingStatus`, `deleteListing`
- `createOrder`, `createBooking`, `updateOrderStatus`, `updateBookingStatus`
- `pingView`, `fetchPass`

**Sync:**
- Server-sent events (SSE) push changes, with a 4-second poll as fallback.
- `BroadcastChannel` keeps other tabs in step.
- `syncState` is `"live"` or `"local"`.

**Seller identity is device-bound** (a random key whose hash is stored on the server). It is **not real authentication**.

**Contacts:** sample records always open the demo contact sheet. Real listings open `wa.me` (see `isDemoContact()` in `lib/links.ts`).

**Shared market UI:** `components/market` provides `ListingCard`, `KindTag`, `SampleTag`, `VehicleBadge`, `CategoryArt`, `QrCounterCard` (a real, scannable QR code) and the WhatsApp message helpers.

## Ask Sanaa

`/api/ai/ask` streams Claude answers. The system prompt has two cacheable blocks:
- The static region data (`stableSystemPrompt`).
- The **live** listings from the store (`listingsSystemPrompt`).

Without an API key, the panel falls back to the canned answers in `components/shell/askMurshid.ts`.

## Notes

- Never commit `.env.local`, `.data/` or `out/`.
- Some internal identifiers keep the old project name (`useAskMurshid`, `AskMurshidPanel`, the `murshid:*` localStorage keys). Renaming the storage keys would reset users' saved preferences.
