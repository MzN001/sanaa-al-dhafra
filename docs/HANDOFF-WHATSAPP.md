# Handoff: WhatsApp listing bot (context for the next developer or Claude session)

Paste this file into a new Claude session (or point it at
`docs/HANDOFF-WHATSAPP.md`) so it knows where the WhatsApp work stands.
No secrets are in this file: tokens and passwords live only in Vercel.

## What it is

Sellers in Al Dhafra message the Sanaa WhatsApp number. A tap-button bot
(no AI, no Claude API) asks a few questions, takes an optional description
and photo, shows a preview, and on **Publish** creates a listing on the
Sanaa site with the seller's own WhatsApp number. Visitors then contact the
seller directly from the listing.

Rules the team set, keep them:

- **Free and legal only.** No Claude API, no paid services, no card on Meta.
- **The bot never messages visitors, and sellers get no order notifications.**
  Visitors reach sellers through the "Message on WhatsApp" button on the site.
- **Only registered numbers get answers** (`WHATSAPP_ALLOWED_NUMBERS`).
- The website "Chat on WhatsApp" button that opens the bot is **not built
  yet**; the team will do it later.

## Where things stand (19 Dec 2026)

- **Working end to end in production**: "hi" from an allowed phone gets the
  welcome, the flow publishes listings, photos are served from Redis.
- Production: `https://sanaa-al-dhafra.vercel.app`, deployed from `main`.
- `main` has the bot, the privacy page and the delete command
  (merge commits 6d94e21 and 86a36bd).
- Branch `claude/tender-shannon-w78ana` has one commit not yet on `main`:
  **723a929 "Log what the WhatsApp webhook does with each incoming message"**
  (one log line per received / ignored / rejected message, only the last 4
  digits of the number). Merge it into `main` and deploy:
  ```bash
  git checkout main && git pull && git merge origin/claude/tender-shannon-w78ana && git push
  ```
  ```bash
  vercel deploy --prod --yes
  ```

## The conversation (8 steps)

| Step | Bot asks | Seller |
| --- | --- | --- |
| Welcome | Language | العربية / English |
| 1 | Product or service | taps one |
| 2 | Category | 2 quick choices, or **Other** and types it |
| 3 | Town | Liwa / Madinat Zayed / Ghayathi, or **Other area** and types it |
| 4 | Price range | taps a range (no typing); site shows e.g. "AED 50 – 100" |
| 5 | Delivery (products) / car access (services) | taps one |
| 6 | Name buyers see | WhatsApp name, or types another |
| 7 | Extra info (optional) | one message, or Skip |
| 8 | Photos (optional, up to 3) | sends photos, or Skip |
| Preview | Shows the listing | Publish / Start over / Cancel |

Commands at any step: **menu / القائمة** (restart), **cancel / إلغاء**
(stop), **delete / حذف** (removes all listings that number made through
WhatsApp, after a confirm tap). Voice notes get a "text and photos only"
reply.

## Code map

| File | What it does |
| --- | --- |
| `app/api/whatsapp/webhook/route.api.ts` | Meta webhook. GET = verify, POST = signed messages (HMAC with the app secret), allowlist, per-phone queue, work runs in `after()` |
| `lib/whatsapp/api.ts` | Graph API calls: send text / buttons / list, mark read, download media, signature check, allowlist |
| `lib/whatsapp/flow.ts` | Step logic, `handleMessage()` |
| `lib/whatsapp/copy.ts` | All bot wording, Arabic and English, categories, towns, price ranges |
| `lib/whatsapp/session.ts` | Chat progress in Redis (`sanaa:wa:session:<phone>`, 24 h), message de-dup |
| `lib/whatsapp/publish.ts` | Creates the listing and seller (`via: "whatsapp"`), `deleteSellerData()` |
| `lib/store/redis.ts`, `lib/store/server.ts` | Upstash Redis storage (`RedisAdapter`, photos at `/api/store/photos/<id>/`); falls back to files when Redis is not set |
| `lib/priceRange.ts`, `components/checkout/RangeNote.tsx` | Price range display on cards, detail, order and booking sheets |
| `app/privacy/page.tsx`, `components/privacy/PrivacyScreen.tsx` | Privacy and data deletion page (Meta needs it to publish the app) |
| `docs/WHATSAPP.md` | Full setup guide (Vercel variables, Meta webhook, publishing, local testing) |

Next.js notes: API routes are named `route.api.ts` and renamed to `route.ts`
on Vercel by `scripts/vercel-prep.mjs`. `trailingSlash: true`, so the
webhook URL **must end with `/`**.

## Accounts and settings (no secrets)

- **Meta app:** "Sanaa Al Dhafra WA", in business portfolio **Mzn**, mode **Live**.
- **WhatsApp Business Account ID:** 1743273253891546, subscribed to the app
  (`POST 1743273253891546/subscribed_apps` returned success; this was the
  step that made real messages arrive).
- **Bot number:** Meta's free test number **+1 555 656 6400**. It only
  delivers to the (max 5) numbers on the app's recipient list, and its name
  and picture can't be changed ("Test Number").
- **Webhook:** `https://sanaa-al-dhafra.vercel.app/api/whatsapp/webhook/`,
  field **messages** subscribed.
- **Privacy URL:** `/privacy/`, data deletion URL: `/privacy/#delete`.
- **Vercel production variables** (values only in Vercel, never in chat or git):
  `WHATSAPP_TOKEN` (permanent System User token), `WHATSAPP_PHONE_NUMBER_ID`,
  `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_ALLOWED_NUMBERS`,
  `KV_REST_API_URL`, `KV_REST_API_TOKEN` (from the Upstash integration).
  Optional: `SANAA_SITE_URL`.

## Checks

```bash
npx tsc --noEmit && npm run lint && npm run build
```

Lint has 2 old warnings (ListingActions.tsx useCallback, public/sw.js);
0 errors. Local end-to-end testing with a mock Meta API is described in
`docs/WHATSAPP.md` → "Testing locally without Meta".

When the bot doesn't answer, Vercel logs show one of:
`[wa] text from …1234` (received), `[wa] ignored … not in WHATSAPP_ALLOWED_NUMBERS`
(number written differently in Vercel), `[wa] rejected a POST: signature…`
(wrong app secret), `[wa] send failed … code=…` (Meta refused the reply).
No POST at all means Meta isn't sending (app mode or WABA subscription).

## Open items

1. Merge 723a929 into `main` and deploy (above).
2. Website "Chat on WhatsApp" button to start the bot (team will design it):
   link `https://wa.me/15556566400?text=hi`.
3. Branding: the test number shows "Test Number" with no picture. For the
   demo, save the number as "Sanaa Al Dhafra" in the demo phones' contacts.
   For real branding, register a spare SIM number in WhatsApp Manager with
   display name "Sanaa Al Dhafra" (Meta reviews it, ~1–2 days), set the logo
   (`docs/meta-app-icon.png`), then change `WHATSAPP_PHONE_NUMBER_ID` in Vercel
   and redeploy. Replies to seller-started chats are free; don't add a card.
4. Before the demo: make sure every demo phone is on both Meta's recipient
   list and `WHATSAPP_ALLOWED_NUMBERS`; after testing, send **delete** to
   clear test listings.
