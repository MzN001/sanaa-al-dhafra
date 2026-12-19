# Sanaa WhatsApp listing bot

Sellers in Al Dhafra chat with the Sanaa WhatsApp number. The bot asks a few
questions with tap buttons, takes an optional description and photos, and
publishes the listing on the marketplace with the seller's own WhatsApp number.
Visitors then contact the seller directly. The bot never messages visitors.

## The conversation

Any first message ("hi", "السلام عليكم", …) starts it.

| Step | The bot asks | The seller |
| --- | --- | --- |
| Welcome | Language | taps العربية / English |
| 1 | Product or service | taps one |
| 2 | Category | taps one of 2 quick choices, or **Other** and types it |
| 3 | Town | picks Liwa / Madinat Zayed / Ghayathi, or **Other area** and types it |
| 4 | Price range | picks a range (no typing); the site shows it as "AED 50 – 100" |
| 5 | Delivery (products) or car access (services) | taps one |
| 6 | Name buyers see | taps their WhatsApp name, or types another |
| 7 | Extra info (optional) | types one message, or taps Skip |
| 8 | Photos (optional, up to 3) | sends photos, or taps Skip |
| Preview | Shows the listing | Publish / Start over / Cancel |
| Published | Sends the link | – |

Typing **menu** / **القائمة** restarts; **cancel** / **إلغاء** stops;
**delete** / **حذف** removes everything the seller listed through WhatsApp
(after a confirm tap).

- All wording, in Arabic and English: `lib/whatsapp/copy.ts`
- The step logic: `lib/whatsapp/flow.ts`
- Publishing to the store: `lib/whatsapp/publish.ts`
- The webhook Meta calls: `app/api/whatsapp/webhook/route.api.ts`

No Claude API is used: the title comes from the chosen category and town (or
the seller's own words for "Other"), the description is the seller's extra
info (or a short default line). With no photo, a labelled illustrative photo
for the category is used, as on the rest of the site.

## Going live (one time)

### 1. Vercel: environment variables

Vercel → project **sanaa-al-dhafra** → **Settings → Environment Variables**.
Add each for **Production** (and Preview if you use it):

| Name | Value |
| --- | --- |
| `WHATSAPP_TOKEN` | the permanent System User token |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta app → WhatsApp → API Setup → **Phone number ID** of the test number |
| `WHATSAPP_APP_SECRET` | Meta app → **App settings → Basic → App secret** (click Show) |
| `WHATSAPP_VERIFY_TOKEN` | a password you make up, e.g. `sanaa-hook-2026`; used again in step 3 |
| `WHATSAPP_ALLOWED_NUMBERS` | the team's numbers, digits only, comma-separated, e.g. `971501234567,971559876543`; anyone else is ignored |

The Upstash variables (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) are added by the
Upstash integration; nothing to do. Optional: `SANAA_SITE_URL` if the site
moves from `https://sanaa-al-dhafra.vercel.app`.

### 2. Deploy

```bash
vercel deploy --prod --yes
```

Environment variables only apply to deployments made after they were added.

### 3. Meta: connect the webhook

Meta app → **WhatsApp → Configuration** → **Webhook → Edit**:

- **Callback URL:** `https://sanaa-al-dhafra.vercel.app/api/whatsapp/webhook/`
  (the **slash at the end** matters)
- **Verify token:** the same password as `WHATSAPP_VERIFY_TOKEN`
- **Verify and save**, then under **Webhook fields** subscribe to **messages**.

### 4. Meta: publish the app (free)

While the app is in **Development** mode Meta only sends its own test
webhooks; real messages from phones never reach the site. Publishing is free
and needs no business verification or payment.

Meta app → **App settings → Basic**:

- **Privacy Policy URL:** `https://sanaa-al-dhafra.vercel.app/privacy/`
- **User data deletion:** choose *Data deletion instructions URL* and enter
  `https://sanaa-al-dhafra.vercel.app/privacy/#delete`
- **App icon:** upload `docs/meta-app-icon.png` (1024 × 1024)
- **Category:** *Business and pages* (or the closest match)
- **Save changes**

Then switch **App mode** from Development to **Live** (top bar, or
**Publish** in the left menu) and confirm.

### 5. Test

From one of the allowed phones, send "hi" to the bot number.

## Storage

With Upstash Redis connected, listings, photos and chat progress are kept in
Redis (`lib/store/server.ts` → `RedisAdapter`), so they survive Vercel
restarts. Records that come from code (the 25 real businesses, community
listings) are refreshed from code on every read, so editing
`lib/store/directory-data.ts` still shows after a deploy.

To remove test listings, send **delete** to the bot from that phone. A
developer can also use the Upstash console (Vercel → Storage → sanaa-store →
Open in Upstash → Data Browser).

## Limits to know

- **Test number:** Meta only delivers to the (max 5) numbers on the app's
  recipient list. `WHATSAPP_ALLOWED_NUMBERS` makes the bot ignore anyone else
  as well.
- Text and photos only; voice notes get a polite "text and photos only" reply.
- The seller is identified by their WhatsApp number; there is no login.

## Testing locally without Meta

`WHATSAPP_API_BASE` points the bot at a mock server instead of
`https://graph.facebook.com`, so the whole conversation can be played by
posting signed webhook events to `http://localhost:3000/api/whatsapp/webhook/`
(sign the raw body with HMAC-SHA256 and `WHATSAPP_APP_SECRET`, header
`X-Hub-Signature-256: sha256=<hex>`).
