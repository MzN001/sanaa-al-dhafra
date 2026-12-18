# User testing — Sanaa Al Dhafra

Requirement: two real people outside the team use the working core themselves,
and we record what happened and what we learned. Testers can be anywhere; a
live link is fine.

Live link: https://sanaa-al-dhafra.vercel.app

## What is real and what is simulated

- The 25 businesses, their towns and their phone numbers are real, taken from
  public sources (each listing links its source).
- Their photos are illustrative, not the businesses' own.
- The map is a stylised drawing of the region; road distances and drive times
  are estimates from a simplified road network, not live navigation.
- The trip planner on the live site runs on a built-in planner (no live AI
  model is connected), choosing among the real businesses.
- The Impact page figures are simulated sample data.

## Tasks for each tester (about 10 minutes)

Do not help unless they are stuck for more than a minute; note where they got
stuck. Ask them to think out loud, or to send a voice note / screen recording.

1. Open the link on your phone. In one sentence, what is this site for?
2. Plan a trip: choose Sedan, 1 Day and two interests, then press
   "Generate AI Road Trip". Does the route make sense to you?
3. Open one stop from the route. Can you find its phone number?
4. Go to Marketplace and find a place to eat in Madinat Zayed.
5. Open it and press Call (you can cancel before it dials).
6. Switch the site to Arabic (AR at the top), then back to English.
7. Open Explore Routes and tap a town on the map.
8. What was confusing? What would make you actually use this?

## Record

Two real people outside the team tested the working core, the seller listing
flow, in December 2026. Both agreed to have their listing and mobile number
shown on the site. They are not named in this document. Their listings are
live in the marketplace: https://sanaa-al-dhafra.vercel.app/marketplace/

![The testers' listings in the marketplace](docs/tester-listings-dec18.jpg)

Only what was reported back to us is written here. Where something was not
recorded, it says so rather than guessing.

### Tester 1: seller of honey and dates, Madinat Zayed

- Relation to team: outside the team.
- What they did: made a listing themselves, **in Arabic**.
- What they listed: honey in small boxes at 20 AED a box, and dates in small
  boxes at 15 AED a box.
- Photo: had no photo of their own to hand and asked for a realistic stock
  picture to be used.
- Result on the site: two product listings (honey, dates), each in Arabic and
  English, with their mobile number as the contact.
- Device, date of the session, time taken and where they got stuck: not recorded.
- Their own words: not recorded.

### Tester 2: tourism services, Liwa

- Relation to team: outside the team.
- What they did: made a listing themselves, **in English**.
- What they listed: tourism services for visitors, starting from 79 AED.
- Photo: same request, a realistic stock picture.
- Result on the site: one experience listing in Arabic and English, with their
  mobile number as the contact.
- Device, date of the session, time taken and where they got stuck: not recorded.
- Their own words: not recorded.

### Evidence

- The three live listings (link and screenshot above).
- The listing data as stored: `lib/store/community-data.ts`.

## What we learned

These are our own conclusions from what the two testers listed and asked for.

- **One seller, two products, two prices.** Tester 1 described honey and dates
  in one go, each with its own price. A listing holds one price, so this had
  to become two listings. *To change:* let one spoken or typed description
  produce several listings.
- **"Starting from" prices.** Tester 2's price is a starting price, not a fixed
  one. The site shows a single figure per person. *To change:* a "from" option
  on the price.
- **Sellers often have no photo ready.** Both asked for a realistic stock
  photo. This is the case the "Use an illustrative photo" choice was built
  for, and both listings use it, labelled "Illustrative photo".
- **The town was missing.** Neither report included the seller's town; we had
  to ask afterwards. The flow already asks for a town when it cannot find one,
  and this confirms that step is needed.
- **Listings on the live demo do not persist.** The demo has no permanent
  database, so the testers' listings were saved into the site's own data to
  keep them. *To change:* a real database.
- **Both languages were used.** One tester chose Arabic and the other English,
  which supports keeping the two languages equal.

### Still to record

Next time, note for each tester the device, how long the listing took, where
they hesitated, and a sentence in their own words.
