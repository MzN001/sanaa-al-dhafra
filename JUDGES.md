# For the judges: Sanaa Al Dhafra, working MVP

Everything you need to check the MVP, in one file.

| | |
| --- | --- |
| **Live site** | https://sanaa-al-dhafra.vercel.app |
| **Video** | https://youtu.be/XjwqhVxkDAw |
| **Track** | Track 2: Community, "From visitors to opportunity" |
| **Full write-up** | [README.md](README.md) · user testing in [TESTING.md](TESTING.md) |

## Try it in two minutes

No sign-up, no install. Open the live site on a phone or a laptop.

1. **List something by voice.** Open [List by voice](https://sanaa-al-dhafra.vercel.app/voice-sell/), tap an example demo or the microphone, and say what you sell and the price in Arabic, English, Urdu or Hindi. Sanaa writes the listing in Arabic and English. Add a photo, tap **Publish**.
2. **Find it as a buyer.** Open the [Marketplace](https://sanaa-al-dhafra.vercel.app/marketplace/). Your listing is there. Open any listing and tap **Request delivery / pickup**, then **Message … on WhatsApp**: WhatsApp opens to the seller with the order already written.
3. **Open the accessibility bar** (the tab on the left edge of every page): large text, sunlight contrast, read aloud, and the easy access and family filter.
4. **See the rest:** [Events](https://sanaa-al-dhafra.vercel.app/events/) (twelve festivals), [Plan a trip](https://sanaa-al-dhafra.vercel.app/plan/), [Passport](https://sanaa-al-dhafra.vercel.app/passport/), [Impact](https://sanaa-al-dhafra.vercel.app/impact/).

The **WhatsApp listing bot** cannot be tried from your phone: it runs on Meta's free test number, which only answers the few phones registered with it. It is shown working in the video and in the screenshots under [List on WhatsApp](README.md#list-on-whatsapp).

## Hardware

None. Sanaa is software: a website that also works as a phone app in the browser. The video and the [screenshots](README.md#screenshots) show it working.

## How it works

### How the data flows

```mermaid
flowchart LR
  subgraph Seller["Seller in Al Dhafra"]
    V["Speaks one sentence<br/>(Arabic, English, Urdu, Hindi)"]
    T["Types one sentence"]
    W["WhatsApp chat<br/>taps through 8 steps"]
  end

  subgraph Site["Sanaa (Next.js on Vercel)"]
    AI["Listing writer<br/>/api/voice-to-listing<br/>AI model, or built-in writer"]
    BOT["WhatsApp webhook<br/>/api/whatsapp/webhook<br/>fixed questions, no AI"]
    ENG["Store engine<br/>validates and saves<br/>lib/store/engine.ts"]
    API["Store API<br/>/api/store/**<br/>REST + live updates (SSE)"]
  end

  DB[("Upstash Redis<br/>listings, sellers,<br/>orders, photos")]

  subgraph Buyer["Visitor / buyer"]
    M["Marketplace, map,<br/>trip planner, events"]
    O["Order or booking request"]
    WA["WhatsApp opens to the seller<br/>with the order written"]
  end

  V --> AI
  T --> AI
  AI --> ENG
  W -->|"Meta WhatsApp Cloud API"| BOT --> ENG
  ENG <--> DB
  DB --> API --> M
  M --> O --> ENG
  O --> WA
  WA -.->|"direct chat, no payment through Sanaa"| Seller
```

In words:

1. A seller makes a listing one of three ways: speaking, typing, or tapping through a WhatsApp chat.
2. Spoken or typed words go to the listing writer, which returns a listing in Arabic and English with the town and price filled in. The WhatsApp bot builds the listing from the buttons the seller tapped.
3. The store engine checks the listing and saves it in the database.
4. Every open browser gets the new listing within seconds, so it shows in the marketplace, on the map and in trip plans.
5. A buyer sends an order request. Sanaa saves it and opens WhatsApp to the seller with the order text ready. Buyer and seller agree and pay each other directly. Sanaa never handles money.

### How the data is structured

```mermaid
erDiagram
  SELLER ||--o{ LISTING : publishes
  LISTING ||--o{ ORDER : "product orders"
  LISTING ||--o{ BOOKING : "experience bookings"
  SELLER {
    string id
    string name
    string whatsapp
    string town
    string via "set when listed on WhatsApp"
  }
  LISTING {
    string id
    string kind "product or experience"
    string title "Arabic and English"
    string description "Arabic and English"
    string category
    string town
    number priceAED
    object priceRange "min and max, optional"
    string photos
    string status
  }
  ORDER {
    string id
    string listingId
    number qty
    string method "pickup or delivery"
    string status
  }
  BOOKING {
    string id
    string listingId
    string date
    number groupSize
    string passCode
    string status
  }
```

The full types are in [`lib/store/types.ts`](lib/store/types.ts). The 25 real businesses are in [`lib/store/directory-data.ts`](lib/store/directory-data.ts), the festivals in [`data/events.ts`](data/events.ts).

## Technical notes

**Built with:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4. Hosted on Vercel, data in Upstash Redis.

**Run it:**

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. No keys are needed: without them the site stores data in a local file and uses its built-in listing writer. Optional keys are listed in [`.env.example`](.env.example).

```bash
npm run lint && npx tsc --noEmit && npm run build
```

**Where the code is:**

| Part | Where | What it does |
| --- | --- | --- |
| Voice and typed listing | [`components/voice/`](components/voice), [`app/api/voice-to-listing/`](app/api/voice-to-listing) | Records speech in the browser, turns the words into a listing in two languages, asks only for what is missing |
| WhatsApp bot | [`lib/whatsapp/`](lib/whatsapp), [`app/api/whatsapp/webhook/`](app/api/whatsapp/webhook) | Checks Meta's signature, walks the seller through 8 steps with buttons, publishes the listing. Setup in [docs/WHATSAPP.md](docs/WHATSAPP.md) |
| Store | [`lib/store/`](lib/store), [`app/api/store/`](app/api/store) | One engine for validation and saving, Redis or file storage, live updates to every browser |
| Marketplace and orders | [`components/marketplace/`](components/marketplace), [`components/checkout/`](components/checkout), [`components/market/whatsapp.ts`](components/market/whatsapp.ts) | Browse, order or book, hand over to the seller's WhatsApp |
| Accessibility bar and read aloud | [`components/shell/ComfortBar.tsx`](components/shell/ComfortBar.tsx), [`lib/speech.ts`](lib/speech.ts), [`app/api/tts/`](app/api/tts) | Large text, sunlight contrast, access filter, and a voice that reads pages, steps and listings |
| Events, trip planner, passport, impact | [`components/events/`](components/events), [`components/landing/`](components/landing), [`components/passport/`](components/passport), [`components/impact/`](components/impact) | The visitor side |

More detail is in the README under [For developers](README.md#for-developers).

## Novelty

What is new is not one feature but what is joined together, for one region. The README compares it with what already exists in [What is new here, and what already exists](README.md#what-is-new-here-and-what-already-exists).

| What is new | Where to see it |
| --- | --- |
| **A listing from one spoken sentence, in four languages, published in two.** Built for sellers who do not fill in forms. | [List by voice](https://sanaa-al-dhafra.vercel.app/voice-sell/) · [`app/api/voice-to-listing/route.api.ts`](app/api/voice-to-listing/route.api.ts) |
| **A listing made entirely inside WhatsApp with taps**, for elders and People of Determination who never open a website. No AI, no paid service. | The video · [`lib/whatsapp/flow.ts`](lib/whatsapp/flow.ts) · [README](README.md#list-on-whatsapp) |
| **One place for both sides.** A listing made in the morning is a marketplace card, a pin on the map and a stop in a visitor's trip plan the same day. | [Plan a trip](https://sanaa-al-dhafra.vercel.app/plan/) · [`lib/store/engine.ts`](lib/store/engine.ts) |
| **Access as part of finding a place.** One switch narrows the marketplace, map and events to wheelchair access, a paved path or kid-friendly, and each marked place links to where that is stated. | Accessibility bar on any page · [`components/shell/ComfortBar.tsx`](components/shell/ComfortBar.tsx) |
| **Hear Instructions everywhere.** Any page, step or listing can be read out loud in Arabic or English. | The Listen button with Read aloud on · [`lib/speech.ts`](lib/speech.ts) |
| **No cut and no card.** Orders go straight to the seller's WhatsApp with the text written; Sanaa never touches the money. | Any listing → Request → Message on WhatsApp · [`components/market/whatsapp.ts`](components/market/whatsapp.ts) |

## What is real, and what is sample or simulated

**Live and real**

- The website, its database and every page linked above. Anything you publish stays.
- Listing by voice and by typing, with the AI listing writer switched on.
- The marketplace, orders and bookings, and the hand-over to the seller's WhatsApp.
- The 25 businesses in the marketplace: real, each linked to the public page it came from.
- The listings marked **Real user**: made by two testers outside the team, in Arabic and in English ([TESTING.md](TESTING.md)).
- The twelve events: each fact was read on the source the card links to.
- The accessibility bar and read aloud.
- The WhatsApp bot: it publishes real listings to the live site.

**Limited**

- **WhatsApp bot:** runs on Meta's free test number because of budget, so it only answers the few phone numbers registered with it. A real business number would open it to everyone.
- **Seller sign-in:** a seller is recognised by their device, not by a password. It is not real authentication.
- **Moderation:** anyone can publish with no review yet.

**Sample, illustrative or simulated**

- **Photos** of the listed businesses are free-licence, illustrative images, and are labelled "Illustrative photo" on each card.
- **Impact page:** shows sample figures next to live ones, marked differently. The **Live only** switch hides the sample figures.
- **Sample records** in the code are hidden from the marketplace; where one appears it carries a Sample tag and opens a demo contact sheet, not a real number.
- **The example demos** on the voice page play recorded example sellers. They are examples, not real people.
- **Passport return offer:** the discount code is a concept. There is no partner agreement behind it yet.
- **Payments:** none. Sanaa does not take or simulate payments.

**Not done yet:** an agreement with a local Al Dhafra body, a formal accessibility audit, and a measured AI cost per listing. The README says the same in [Feasibility](README.md#feasibility-could-this-run-for-real).
