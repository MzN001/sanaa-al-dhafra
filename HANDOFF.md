# Sanaa Al Dhafra — handoff notes

Read this first if you are picking the project up (human or AI assistant).
Everything here was true on 15 December 2026.

## What it is

Sanaa Al Dhafra (صناعة الظفرة) is a bilingual English/Arabic (RTL) local
marketplace and trip planner for the Al Dhafra region of Abu Dhabi, built for a
hackathon ("Track 2: Community"). Visitors plan a road trip, browse businesses
on a marketplace and a map, and contact them; sellers can list by voice.

- Live site: https://sanaa-al-dhafra.vercel.app
- Code: https://github.com/MzN001/sanaa-al-dhafra (public, branch `main`)

## Run it

```
git clone https://github.com/MzN001/sanaa-al-dhafra
cd sanaa-al-dhafra
npm install
npm run dev        # http://localhost:3000
```

Optional: copy `.env.example` to `.env.local` and add your own
`ANTHROPIC_API_KEY`. Without a key everything still works on offline
fallbacks (the trip planner uses a built-in planner, the assistant uses canned
answers). The live site currently has NO key set, so it runs on fallbacks.

Checks: `npx tsc --noEmit` and `npm run lint` (0 errors expected; a couple of
warnings are known). Do not run `npm run build` while the dev server is running.

## Stack and layout

Next.js 15 App Router, React 19, TypeScript, Tailwind v4, `motion` for
animation, `lucide-react` icons. No database.

| Where | What |
| --- | --- |
| `app/` | Pages: `/` (landing, seller-first), `/plan` (trip planner), `/marketplace`, `/explore` (map), `/voice-sell`, `/seller-hub`, `/impact`, `/passport` |
| `app/api/**/route.api.ts` | API routes. Named `route.api.ts` on purpose (mobile export); `scripts/vercel-prep.mjs` renames them to `route.ts` on Vercel via the `vercel-build` script |
| `app/globals.css` | All design tokens, light/dark/high-contrast themes, the background wash, drifting green shapes, iPhone-style switches (appended at the end of the file) |
| `components/landing/` | Hero (`HeroShowcase.tsx`), planner, "How It Works" scroll animation, trip logic (`trip.ts`) |
| `components/market/`, `components/checkout/` | Listing cards, detail sheet, order/booking flow |
| `lib/store/` | Data store: `types.ts`, `engine.ts`, `server.ts`, `client.tsx`, `seed.ts` |
| `lib/store/directory-data.ts` | The 25 REAL businesses shown on the site |
| `lib/store/visibility.ts` | `SHOW_SAMPLES` switch (currently `false`) |
| `lib/i18n.ts` | All shared EN/AR strings |
| `public/photos/` | Listing photos + `CREDITS.txt` |

Token names in `globals.css` are historical: `sand` = page background,
`terracotta`/`accent` = emerald green. Brand green is `--brand: #1e3f32`.

## Data: what is real and what is not

- **25 real businesses** (hotels, restaurants, cafés, perfume/honey shops, one
  recovery service) in `lib/store/directory-data.ts`. Each phone number was read
  on the linked source page. They are tagged "Real business", have no price,
  rating or ordering, and only offer a **Call** button. They have not signed up
  to the platform.
- **WhatsApp**: only Bake Al Arab has a WhatsApp button (its chain-wide line,
  from its own website). No other business publishes a WhatsApp number we could
  confirm. Do not add a WhatsApp button for a number that is merely a mobile.
- **Photos on those 25 are illustrative** free-licence images, not the
  businesses' own pictures, and the cards say "Illustrative photo".
- **39 invented sample listings** still exist in `lib/store/seed.ts` but are
  hidden from every visitor view (`SHOW_SAMPLES = false`). The sample orders
  behind the Impact page still reference them.
- **Hero photo** (`public/photos/hero-drive.webp`) was supplied by the owner and
  upscaled. It shows acacia savanna, which is not Al Dhafra scenery.
- Nothing was found for Al Sila or Delma Island, and no real guides, farms or
  craft shops with a confirmable number.

Rules we kept: never publish a phone number that was not seen on a page of the
business; never copy a business's own copyrighted photos; never invent people
or businesses and present them as real.

## Storage caveat

The store is a JSON file (`.data/store.json`, git-ignored). On Vercel it lives
in `/tmp`, which is wiped between deployments and cold starts, so **listings
created through the site do not persist on the live site**. Anything that must
stay has to be added in code (`directory-data.ts` or `seed.ts`). After changing
seed data locally: stop the dev server, delete `.data/store.json`, restart.

## Deploying

The live site is on the owner's Vercel account, project `sanaa-al-dhafra`.
GitHub auto-deploy is NOT connected, so a push alone does not update the site.
The owner deploys with `vercel deploy --prod --yes` from the project folder.
A collaborator needs either push access to the repo plus the owner running that
command, or to be added to the Vercel project, or their own Vercel project.

## Open work

1. **Two real seller listings (hackathon requirement: tested with two real
   people).** Needed from each person: display name and consent to be listed,
   what they offer and its price in AED, town (Liwa, Madinat Zayed, Al Marfa,
   Ghayathi, Al Sila, Delma), WhatsApp number, and one or two photos they took
   themselves. Add them as normal orderable listings (`sample: false`, no
   `directory` field) in `lib/store/seed.ts` so they persist, with the photos in
   `public/photos/`. Then have each person place an order on the other's
   listing and screenshot the WhatsApp message as proof.
2. **Not yet checked after the latest design changes:** phone width, Arabic
   layout, the Explore, Voice Listing, Seller Hub and Passport pages, and
   Sunlight contrast mode.
3. **Impact page** figures are still built from sample orders.
4. **`ANTHROPIC_API_KEY` on Vercel** is not set; the owner must add it in the
   Vercel project settings for live AI answers.
5. `NEXT_PUBLIC_DEMO_WHATSAPP` (number that sample listings' WhatsApp buttons
   open) was never set; irrelevant while samples are hidden.
6. A replacement hero photo of real Liwa / Empty Quarter scenery would fit
   better than the current one.
