<p align="center">
  <img src="docs/banner.jpg" alt="Sanaa Al Dhafra: say what you sell, Sanaa writes your listing" width="100%">
</p>

<h1 align="center">
  <img src="docs/logo.png" alt="" width="72"><br>
  Sanaa Al Dhafra · صناعة الظفرة
</h1>

<p align="center">
  <b>The local marketplace, events guide and trip planner of Al Dhafra, Abu Dhabi.</b><br>
  Farms, home kitchens, craft makers and hosts list what they sell by speaking, by typing<br>
  or by chatting on WhatsApp, in Arabic or English, and the listing appears in both languages.
</p>

<p align="center">
  <a href="https://sanaa-al-dhafra.vercel.app"><b>Open the live site →</b></a>
</p>

<p align="center">
  <a href="https://sanaa-al-dhafra.vercel.app/voice-sell/">List by voice</a> ·
  <a href="https://sanaa-al-dhafra.vercel.app/marketplace/">Marketplace</a> ·
  <a href="https://sanaa-al-dhafra.vercel.app/events/">Events</a> ·
  <a href="https://sanaa-al-dhafra.vercel.app/explore/">Explore map</a> ·
  <a href="https://sanaa-al-dhafra.vercel.app/plan/">Plan a trip</a> ·
  <a href="https://sanaa-al-dhafra.vercel.app/orders/">Orders</a>
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-1e3f32">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-1e3f32">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-1e3f32">
  <img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind_CSS-v4-1e3f32">
  <img alt="Arabic and English" src="https://img.shields.io/badge/العربية_·_English-RTL-2f7d5b">
</p>

## The idea

Al Dhafra is the largest region of Abu Dhabi and one of its quietest online. The
Sidr honey, the dates, the sadu weaving, the home-cooked machboos, the desert
camps and the family farms are all there, but most of the people behind them
have no website, no shop page and no time to fill in forms in a second language.
Visitors drive through on the way to Liwa and never find them.

**Sanaa Al Dhafra closes that gap with one sentence.** A seller taps the
microphone and says, in their own Arabic, what they make and what it costs.
Sanaa writes a clean listing in Arabic *and* English, picks out the town and
the price, and puts it in front of buyers who can reach them directly on
WhatsApp. No forms, no app to download, no middleman taking a cut.

## Who it's for

| | Who | What they get |
| --- | --- | --- |
| 🍯 | **Farmers and producers** (honey, dates, camel milk) | A shop window without building a shop. Speak once, be found in two languages. |
| 🧵 | **Home kitchens and craft makers** (sadu, talli, bakhoor, luqaimat) | A way to sell from home, including for sellers who are more comfortable speaking than typing, or who would rather do it all in a WhatsApp chat. |
| ⛺ | **Hosts** (desert camps, farm visits, majlis dining, guides) | Bookings from visitors who are already planning a route past their door. |
| 🚙 | **Visitors and road-trippers** | Real local places instead of the same five hotels, and a route built around their car, their time and their interests. |
| 👨‍👩‍👧 | **Families, elders and People of Determination** | Large text, sunlight contrast, read-aloud and an accessibility filter one tap away on every screen, plus an events guide that says what is known about access before they travel. |
| 🏛️ | **The region** | Spending that stays local and spreads across all six towns instead of pooling in one. |

## Tested by real people

Two real people outside the team used the listing flow themselves, one in
Arabic and one in English, and their listings are live in the marketplace
today: honey and dates from Madinat Zayed, and tourism services in Liwa.

<p align="center">
  <img src="docs/tester-listings-dec19.jpg" alt="Marketplace showing the listings made by the two testers" width="100%">
</p>

A third person outside the team tried the visitor side on his own phone. He
told us the Explore map was cramped and that he expected to see events under
the listings; both were changed the same day.

What we learned from all three, and what we changed because of it, is written
up in [TESTING.md](TESTING.md).

## Accessibility: built for elders and People of Determination

Many of the people Sanaa is meant for are older sellers, people with low
vision, people who find reading or typing hard, and families travelling with a
wheelchair or small children. We want every one of them to be able to use the
site and enjoy the region, not only the people who find screens easy. So the
accessibility tools are not hidden in a settings page. They sit in an
**Accessibility bar on the left edge of every screen**: one tab that the
visitor opens and closes whenever they like. Inside are four large switches
with an icon and a word each, and the choices are remembered on the device.

| Switch | What it does | Who it helps |
| --- | --- | --- |
| **Large text** | Makes everything on the site 20% bigger, and the layout reflows so nothing is cut off. | Elders and anyone with weak eyesight. |
| **Sunlight contrast** | Switches to a strong black-and-white look with thick outlines and no glass or shadow effects. | Low vision, and anyone reading a phone outdoors in desert sun. |
| **Read aloud** | Adds a listen button to pages, cards and steps, and speaks the listing steps out loud, in Arabic or English, in a natural voice. | People who cannot read small text, or who read little. |
| **Easy access & family** | Shows only places and events that fit your needs, such as wheelchair access, a paved path or child-friendly. | Wheelchair users, families with strollers, visitors with elders. |

**Listing without reading or typing**

- A seller can make a whole listing **by speaking**, in their own Arabic. Typing is there as an equal choice for people who cannot or prefer not to speak.
- With **Read aloud** switched on, each step is explained out loud in Arabic or English. Every step also has its own "Hear instructions" button, and the same instructions are always on screen as text.
- The demo on the listing page plays with sound in Arabic, English and Urdu, with a Mute button for anyone who prefers it silent.
- The phone number step uses a **big on-screen number pad** instead of a small keyboard.
- Steps are short, one question at a time, with one large main button.

**Easier for hands and eyes**

- Buttons and links are large: at least 44 px almost everywhere, and 56 px for the switches in the Accessibility bar, so they are easy to hit with shaky or large fingers.
- Meaning is never carried by colour alone. Every control has an icon and a text label, which also helps colour-blind users.
- Light and dark themes, plus the high-contrast mode.
- Animations switch off for people who have asked their device to reduce motion.

**Keyboard and screen readers**

- A "Skip to content" link, visible focus outlines, and menus and popups that can be closed with Escape.
- Arabic and English text are each marked with their language and direction, so screen readers pronounce them correctly, and the Arabic layout is truly right-to-left.

**What we have not done yet:** the site has not had a formal accessibility audit or testing with screen-reader users, so we do not claim a WCAG level. That is the next step.

<p align="center">
  <img src="docs/access-filter-dec19.jpg" alt="The Accessibility bar open on the left of the marketplace, with the Easy access filter on and Wheelchair chosen: the list narrows to the five matching places" width="100%">
</p>

The "Easy access & family" switch narrows the marketplace, the map and the events list to entries whose own page, or Abu Dhabi's official tourism listing, states the feature. Each of those listings links to where it is stated. We never guess: where an organiser says nothing about wheelchair access, the site says exactly that and suggests asking before the trip.

## Feasibility: could this run for real?

Short answer: yes, and cheaply. It already runs on the public internet, for
nothing, and the parts that would cost money at real scale are small and known.

### Who runs it

**Today:** the team that built it. The site, its database and the WhatsApp bot
are all live, and nobody has to be online for a seller to publish a listing or
for a visitor to find one.

**To run it for real, it needs three small jobs, not a company:**

| Job | What it involves | How much time |
| --- | --- | --- |
| Keeping listings honest | Reading new listings and removing ones that are fake, unsafe or not from Al Dhafra. Today anyone can publish with no review, which is the main thing to fix before a public launch. | A few minutes a day at the start |
| Helping sellers get started | Showing a seller the microphone or the WhatsApp chat once. After the first listing they do it themselves. | Occasional, most at festivals and markets |
| Keeping the events page current | Checking festival dates and prices against the official pages each season. | A few hours a season |

The natural home for those jobs is a local body that already knows the
sellers, such as a community association, a municipality office or a festival
organiser. **We do not have an agreement with any of them yet**, and we are not
claiming one.

### What it costs

**Today: almost nothing.** Every service the live site uses is on a free plan, except the AI listing writer, which is paid per use.

| Part | What it is for | Cost today | At real scale |
| --- | --- | --- | --- |
| Hosting (Vercel) | Serves the site and its API | Free plan | The free plan is for non-commercial use, so a real launch needs the paid plan: USD 20 a month at Vercel's listed price (checked 19 December 2026) |
| Database (Upstash Redis) | Keeps listings, photos and chat progress | Free plan | Pay for what is used once the free allowance is passed |
| WhatsApp bot (Meta Cloud API) | The listing chat | Free test number | A real business number. Replies inside a chat that the seller started are free on Meta's platform, and this bot only ever replies |
| Read-aloud voice (ElevenLabs) | Natural Arabic and English voice | Free plan | Optional. Without it the site reads aloud with the phone's own voice, at no cost |
| Listing writer and Ask Sanaa (Claude) | Turns a spoken sentence into a polished bilingual listing, and answers visitors' questions | Paid per use, on the team's own key | A small charge per listing or question. If the key is missing or the model fails, the site falls back to its own built-in writer, at no cost |

Two honest notes on that table:

- **The AI is the only part that costs money today.** It is switched on in the
  live site: a spoken or typed sentence is written into a listing by the AI
  model, and Ask Sanaa answers with it. We have not yet measured the cost per
  listing, and the site keeps working on its built-in writer if the AI is off.
- **Everything else needs no card on file today**, which is why a small team
  could build and test all of it.

What sellers and visitors pay: **nothing.** There is no commission, no listing
fee and no account. A buyer contacts the seller directly on WhatsApp or by
phone, and the money goes from one to the other.

### Who benefits

| Who | What changes for them |
| --- | --- |
| Farmers, home kitchens and craft makers | They can be found online without a website, a shop page or typing in a second language. A sentence, spoken or sent on WhatsApp, is enough. |
| Hosts and guides | Visitors planning a drive find them on the map and in the trip planner, and contact them directly. |
| Visitors | Real local places and the region's festivals in one place, with a route that fits their car and their time. |
| Elders, families and People of Determination | Large text, strong contrast, read-aloud and an access filter on every page, and events that say what is known about access before they travel. |
| The region | Visitors who come for one festival see what else there is across the six towns, so spending spreads beyond one place and one season. |

**What would stop it:** sellers not hearing about it, and listings going stale.
Both are solved by the same thing, a local body that sellers already trust
introducing it to them, which is why that partnership is the next step and not
more features.

## Events and festivals

Al Dhafra's year is full of festivals, and most visitors only hear about one of
them. The **Events** page puts twelve of the region's festivals and public
events in one place, from the Al Dhafra Festival and the Liwa Dates Festival to
the sea festivals near Al Mirfa, at Al Sila and on Dalma Island.

<p align="center">
  <img src="docs/events-photos-dec19.jpg" alt="Events page: the Al Dhafra Festival and Liwa International Festival cards, each with a photo of the event, dates, place, organiser, wheelchair access, prices and links" width="100%">
</p>

Each event card shows:

- **A photo of the event**, taken from its official announcement and credited on the card.
- **When and where**, with the dates of the current or latest edition and who organises it.
- **Price**: free entry, ticketed, or free with some paid areas, with the ticket prices where a source states them and a link to that source.
- **Open in Google Maps**, so a family can check the drive before leaving.
- **The official page**, where one exists, to confirm dates and book.
- **Kid-friendly** and **Wheelchair access** lines, so families, elders and People of Determination know what to expect before they travel.

Every fact on the page was read on the source it links to, and anything we could not confirm is left out rather than guessed. Dates change every year, so the page shows when the details were last checked and tells visitors to confirm on the official page.

## List on WhatsApp

Many sellers in Al Dhafra already run their whole business from WhatsApp. So a
seller can also make a listing without opening the website at all: they message
the Sanaa number, tap a few buttons, and the listing is published on the site
with their own WhatsApp number on it. Buyers then contact them directly from
the listing.

<p align="center">
  <img src="docs/list-on-whatsapp.jpg" alt="The listing page with three ways to list: Speak, Type it instead, and List on WhatsApp" width="100%">
</p>

On the site's listing page, "List on WhatsApp" sits beside "Speak" and "Type it
instead". It opens the chat with the Sanaa bot.

> **Who can use it today:** we are a student team on a limited budget, so the bot runs on Meta's free test number. That number only works with a small set of selected phone numbers, which for now are the team's own. A message from any other number gets no reply. Everything else about the bot is real: it publishes real listings to the live site.

The chat is in Arabic or English and takes eight short steps, almost all of
them taps rather than typing:

| Step | The bot asks | The seller |
| --- | --- | --- |
| Welcome | Language | taps العربية or English |
| 1 | Product or service | taps one |
| 2 | Category | taps a choice, or **Other** and types it |
| 3 | Town | taps Liwa, Madinat Zayed or Ghayathi, or **Other area** and types it |
| 4 | Price range | taps a range; the site shows, for example, "AED 50 – 100" |
| 5 | Delivery (products) or car access (services) | taps one |
| 6 | The name buyers see | keeps their WhatsApp name, or types another |
| 7 | Extra details (optional) | sends one message, or skips |
| 8 | Photos (optional, up to 3) | sends photos, or skips |
| Preview | Shows the listing | taps **Publish**, **Start over** or **Cancel** |

At any point the seller can send **menu** to start again, **cancel** to stop,
or **delete** to remove every listing their number made, after a confirm tap.
What is kept and how to delete it is explained on the site's
[privacy page](https://sanaa-al-dhafra.vercel.app/privacy/).

How it is built, and its limits today:

- **No AI and no paid service.** The bot is a fixed set of questions and buttons on Meta's WhatsApp Cloud API. Replies to chats that sellers start are free.
- **It only talks to sellers.** The bot never messages visitors and sends sellers no order notifications. Visitors reach a seller through the "Message on WhatsApp" button on the listing.
- **Listings stay.** Listings, photos and chat progress are stored in Upstash Redis, so they no longer disappear from the live site.
- **Selected numbers only, for now.** Because of a limited budget it runs on Meta's free test number, which works only with the few phone numbers registered with the app. Opening it to every seller needs a real business number approved by Meta.
- **One tap from the site.** The "List on WhatsApp" button on the listing page opens the bot's chat with "hi" ready to send.

Setup is in [docs/WHATSAPP.md](docs/WHATSAPP.md); where the work stands is in [docs/HANDOFF-WHATSAPP.md](docs/HANDOFF-WHATSAPP.md).

## Watch the video

<p align="center">
  <a href="https://youtu.be/XjwqhVxkDAw"><img src="https://img.youtube.com/vi/XjwqhVxkDAw/maxresdefault.jpg" alt="Watch the Sanaa Al Dhafra video on YouTube" width="80%"></a>
</p>

<p align="center">
  <a href="https://youtu.be/XjwqhVxkDAw"><b>▶ Watch Sanaa Al Dhafra on YouTube</b></a>
</p>

## Why it stands out

- **Voice first, Arabic first.** The listing flow was designed for someone who has never filled in an online form. With Read aloud on, an Arabic voice talks them through every step.
- **Open to everyone.** Elders, people with low vision, people who read little and families with a wheelchair or small children get the same site as everyone else, with the tools they need one tap away.
- **Meets sellers where they are.** Three ways to list: speak, type, or chat on WhatsApp, the app most sellers already use every day.
- **Bilingual by default.** Every listing exists in Arabic and English from the moment it is published, with a proper right-to-left layout rather than a translated afterthought.
- **Honest by design.** Listed businesses are real, each with a link to its public source. WhatsApp buttons appear only where the business publishes a number. Illustrative photos are labelled as illustrative.
- **Built for the phone in your hand.** Bottom tabs, a side menu and a big welcome popup make it feel like an app, with nothing to install.
- **Community track, community shaped.** Built for the hackathon's *Track 2: Community*, with the aim of putting real Al Dhafra sellers in front of real buyers.

## Where it's going

- A real, Meta-approved business number for the WhatsApp bot, so any seller can use it, with the Sanaa name and logo on the chat.
- More towns, more sellers, and seller-owned photos in place of illustrative ones.

## What it does

| | |
| --- | --- |
| 🎙️ **List by voice or by typing** | A seller says or writes one sentence, in Arabic or English. Sanaa turns it into a listing in both languages, with the town and price filled in. |
| 💬 **List on WhatsApp** | From the listing page or straight from WhatsApp, a seller chats with the Sanaa bot, taps through eight short steps in Arabic or English, and the listing is published with their own WhatsApp number. |
| 🛍️ **Marketplace of real local businesses and sellers** | Listings from real community sellers, plus 25 real Al Dhafra businesses from public sources, each with its source link, a Call button, and WhatsApp only where the business publishes one. |
| 🧭 **Trip planner** | Pick a vehicle, how much time you have and what you enjoy. Sanaa suggests a route between local places. |
| 🎪 **Events and festivals** | Twelve Al Dhafra festivals and public events with dates, place, prices, a Google Maps link, the official page and what is known about access. |
| 🧾 **Orders and passes** | A visitor's own orders and booking passes on one page, with order numbers and status. |
| 🔊 **Read aloud in Arabic and English** | Pages, cards and listing steps can be read out loud in a natural voice, for people who prefer listening to reading. |
| ♿ **Accessibility bar** | Large text, sunlight contrast, read-aloud, and an accessibility and family filter, in a bar on the left of every page that opens and closes. |
| 📱 **Feels like an app on phones** | Bottom tab bar, slide-in side menu, and a big welcome popup in both languages. |

## Screenshots

<p align="center">
  <img src="docs/home-camp-dec19.jpg" alt="Home page: Say what you sell, Sanaa writes it for you, with the desert camp scene and its moving campfire, the rotating feature card, the card that cycles through marketplace listings, and the Accessibility tab on the left edge" width="100%">
</p>

<p align="center">
  <img src="docs/phone-welcome-v2.jpg" alt="Phone: Sanaa welcome popup, sell or host, or visiting" width="31%">
  &nbsp;
  <img src="docs/phone-home-v2.jpg" alt="Phone home page: the camp scene with the marketplace card above it and the example card below" width="31%">
</p>

<p align="center">
  <img src="docs/phone-list-v3.jpg" alt="Phone listing page: Speak, Type it instead and List on WhatsApp" width="31%">
  &nbsp;
  <img src="docs/phone-market-v2.jpg" alt="Phone: a tester's listing in the marketplace, with the Real user badge and the bottom tab bar" width="31%">
  &nbsp;
  <img src="docs/phone-explore-v2.jpg" alt="Phone Explore page: the listings row with the Events row under it" width="31%">
</p>

<p align="center">
  <img src="docs/plan-dec19.jpg" alt="Plan Your Trip page" width="100%">
</p>

## Good to know

- Listed businesses are real and taken from public pages; their photos are illustrative, free-licence images and are labelled as such (credits in `public/photos/CREDITS.txt`).
- Listings on the live site are stored in Upstash Redis and stay. Without Redis configured (for example when run locally) the store falls back to a file.
- Because of a limited budget, the WhatsApp bot runs on Meta's free test number and currently works with selected phone numbers only (see "List on WhatsApp").
- The live site has its AI key set, so listings and Ask Sanaa use the AI model. Without an `ANTHROPIC_API_KEY` (for example when run locally) the AI features fall back to a simpler built-in writer.
- User testing with two real people is recorded in [TESTING.md](TESTING.md); a project handoff is in [HANDOFF.md](HANDOFF.md), and the WhatsApp bot's handoff is in [docs/HANDOFF-WHATSAPP.md](docs/HANDOFF-WHATSAPP.md).

---

# For developers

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
| `/events` | `components/events/EventsScreen` (festivals and public events; data in `data/events.ts`) |
| `/orders` | `components/checkout/OrdersScreen` (the visitor's own orders and passes) |
| `/voice-sell` | `components/voice/VoiceSellScreen` |
| `/seller-hub` | `components/seller/SellerHubScreen` |
| `/passport` | `components/passport/PassportScreen` |
| `/impact` | `components/impact/ImpactScreen` |
| `/privacy` | `components/privacy/PrivacyScreen` (privacy and data deletion) |
| `/api/whatsapp/webhook/` | Meta webhook for the WhatsApp listing bot (`lib/whatsapp/*`); the address must end with `/` |
| `/directory` | client redirect to `/marketplace/` |
| `/host` | client redirect to `/voice-sell/` (`components/host/*` is parked) |

All internal links use trailing slashes (`trailingSlash: true`).

## Shell

Every page has:

1. **Accessibility bar** (`components/shell/ComfortBar.tsx`). A tab fixed to the left edge that opens a panel and closes again; it starts closed, takes no space in the page and has no animation. The panel holds four switches: Large Text, Sunlight High-Contrast, Read-Aloud and POD & Family Filter. When the POD filter is on, the need chips and the links to the marketplace, map and events appear under the switches.
2. **TopBar** (plus, under 768px, an app-style **bottom tab bar**, `components/shell/BottomTabs.tsx`). It is `sticky top-0 z-40` and its height is `--bar-h`: 64px on phones and 72px from 1024px up. The nav links collapse into the `MenuSheet` below 1280px. Offset your own sticky elements with `top-[calc(var(--bar-h)+1rem)]`.
3. **`<main id="main">`**. It is already padded and capped at 1240px wide. The exception is `/`, which is full-bleed.
4. **Footer**.

The opening animation is `components/shell/IntroReveal.tsx`. It plays once per session, is skippable and is disabled under reduced motion. `<Stagger>` and `<PageHeader>` wait for it automatically.

## Design system

- **Colours** (tokens in `app/globals.css`; some token names are historical):
  - Page background: soft green-white `#E3EDE5` (`bg-sand`).
  - Brand: deep green `#1E3F32` (`--brand`); the accent tokens (`bg-accent`, `text-accent-ink`) are emerald.
  - A dark theme, Sunlight High-Contrast and Large Text are applied as `html` data attributes.
- **Rule:** never use colour alone to convey meaning.
- **Fonts:** Plus Jakarta Sans for Latin text; IBM Plex Sans Arabic for Arabic.
- **Utilities:** `eyebrow`, `display`, `link`, `link-quiet`, `hairline`, `tabular`, `sadu sadu-band|sadu-zigzag|sadu-triangles`.
- **Brand components:**
  - `components/SanaaLogo.tsx`: `<SanaaMark>`, `<SanaaLogo>`, `emblemSvgString()`.
  - `components/brand/SaduBand.tsx`.
- **Buttons:** `components/ui/Button.tsx`.
  - `primary`: ink, turning orange on hover.
  - `secondary`: outline.
  - `accent`, `ghost`.
- **Touch targets:** at least 44px almost everywhere (the phone Accessibility tab is a slim 18px handle); 56px for the Accessibility bar switches.

## Shared data store

| File | Contents |
| --- | --- |
| `lib/store/types.ts` | Listing, Seller, Order, Booking, PassInfo, ReturnAlert, ImpactSnapshot |
| `lib/store/directory-data.ts` | 25 real Al Dhafra businesses from public sources, each with its source link |
| `lib/store/seed.ts` | Seeds the store: the real directory plus sample records (samples are hidden, see `lib/store/visibility.ts`) |
| `lib/store/engine.ts` | Pure validators, mutations and `computeImpact`, shared by the server and local mode |
| `lib/store/server.ts` | The store: Upstash Redis when `KV_REST_API_URL` / `KV_REST_API_TOKEN` are set, otherwise a JSON file (`.data/store.json`) with atomic writes, a mutex and photo files |
| `lib/store/redis.ts` | Small Upstash Redis client over its REST API |
| `lib/store/client.tsx` | `StoreProvider` plus hooks |
| `app/api/store/**` | REST, SSE and version endpoints |

**The file store does not persist on serverless hosts.** On Vercel the store uses Upstash Redis, which does persist; without it, use a Node server with a persistent disk.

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
