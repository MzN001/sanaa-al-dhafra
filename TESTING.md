# User testing — Sanaa Al Dhafra

Requirement: at least two real people outside the team use the working core themselves,
and we record what happened and what we learned. Testers can be anywhere; a
live link is fine.

Live link: https://sanaa-al-dhafra.vercel.app

## What is real and what is simulated

- The 25 businesses, their towns and their phone numbers are real, taken from
  public sources (each listing links its source).
- Their photos are illustrative, not the businesses' own.
- The map is a stylised drawing of the region; road distances and drive times
  are estimates from a simplified road network, not live navigation.
- When the two sellers tested, the live site had no AI model connected, so
  their listings were written by the built-in writer. Since 19 December 2026
  the AI model is connected: the listing writer and Ask Sanaa use it. The trip
  planner chooses among the real businesses.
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

Three real people outside the team tested the site in December 2026. Two of
them tested the working core, the seller listing flow, and agreed to have their
listing and mobile number shown on the site. The third tested the visitor side
on his own phone. They are not named in this document. Their listings are
live in the marketplace: https://sanaa-al-dhafra.vercel.app/marketplace/

![The testers' listings in the marketplace](docs/tester-listings-dec19.jpg)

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

### Tester 3: visitor on an Android phone

- Relation to team: outside the team.
- When: 19 December 2026.
- What they did: opened the live site on their own Android phone, used the
  Explore page (the map and the listings under it), and sent us a screenshot
  with comments on WhatsApp.
- What they reported: under the map they saw only product listings, and asked
  for events to be shown the same way. The map itself was cramped on the phone:
  the town names sat on top of each other.
- Their own words (WhatsApp, about the row under the map): "I see listings of
  product", then "Below that another same scroll card with title events".
- What we changed, the same day:
  - An **Events** row now sits under the listings row on the Explore page, with
    the same card size, one card per festival.
  - The phone map is now a wider canvas that slides sideways, so the towns are
    further apart and their names no longer overlap.
- Time taken and where else they hesitated: not recorded.

### Evidence

- The three live listings (link and screenshot above).
- Tester 3's changes on the live Explore page, on a phone: https://sanaa-al-dhafra.vercel.app/explore/ (screenshot in the README, "Phone Explore page").
- The listing data as stored: `lib/store/community-data.ts`.

## What we learned

These are our own conclusions from what the two testers listed and asked for.

- **One seller, two products, two prices.** Tester 1 described honey and dates
  in one go, each with its own price. A listing holds one price, so this had
  to become two listings. **Not changed yet:** one spoken or typed description
  still produces one listing.
- **"Starting from" prices.** Tester 2's price is a starting price, not a fixed
  one. The site showed a single figure per person. **Changed:** a listing can
  now carry a price range, shown on the card as, for example, "AED 50 – 100" or
  "Up to AED 100". The WhatsApp listing chat asks for a range instead of one
  figure.
- **Sellers often have no photo ready.** Both asked for a realistic stock
  photo. This is the case the "Use an illustrative photo" choice was built
  for, and both listings use it, labelled "Illustrative photo".
- **The town was missing.** Neither report included the seller's town; we had
  to ask afterwards. The flow already asks for a town when it cannot find one,
  and this confirms that step is needed.
- **Listings on the live demo did not persist.** The demo had no permanent
  database, so the testers' listings were saved into the site's own data to
  keep them. **Changed:** the live site now stores listings and photos in a
  database (Upstash Redis), so a new listing stays.
- **Both languages were used.** One tester chose Arabic and the other English,
  which supports keeping the two languages equal.
- **Visitors look for events next to places.** Tester 3 expected events on the
  Explore page, not only on their own page. **Changed:** see tester 3 above.
- **A map that fits a desktop does not fit a phone.** Six towns in the width of
  a phone were unreadable. **Changed:** see tester 3 above.

## From one comment to a change: the Events row

This is the clearest case of a tester's comment turning into something on the
live site, so it is written out in full.

**What the tester saw.** Tester 3 opened the Explore page on his phone. Under
the map there was one row of cards to swipe through, and every card was a
product or a place. He wrote: "I see listings of product". Then he asked for
"another same scroll card with title events" below it.

**Why we agreed with him.** We had built an Events page with twelve Al Dhafra
festivals, but it was a separate page, reached from the menu. A visitor
standing on the map, deciding where to drive, had no sign that a festival was
on nearby. Two of the region's biggest events, the Al Dhafra Festival and the
Liwa International Festival, were running on the day he tested. He was looking
at a map of the region during festival season and the map said nothing about
it. That was our mistake in how we had arranged the site, and he found it in
under a minute.

**What we built, the same day.**

- A second row on the Explore page, directly under the listings row and the
  same card size, titled "Events".
- One card for each of the twelve festivals, showing the event's photo, its
  name, its dates and where it is held.
- Events that are on now come first and carry an "On now" label, then the ones
  coming up, then the ones that have ended.
- An "All events" link beside the title, and every card opens the Events page.

**What his second point led to.** In the same message he sent a screenshot in
which the six town names on the map sat on top of each other. We redrew the
phone map 1.7 times wider than the screen so it slides sideways, opening on
the eastern side where most places are. Tapping a town still zooms in as
before.

**How we checked it.** At phone width on the live site: the Events row shows
twelve cards, the map opens on the eastern side, sliding it shows the western
towns, and zooming into a town and back out works. The desktop layout was
confirmed unchanged.

**What is still open.** The cards open the Events page as a whole rather than
the one event that was tapped. We have not yet gone back to the tester to ask
whether the result is what he had in mind.

**What we took from it.** We had tested the site mostly as its builders, going
page by page. He used it the way a visitor does: one page, one question
("what is here?"). The lesson is to put related things where the visitor
already is, not where they fit our menu.

## What we changed, in short

| What testing showed | Status |
| --- | --- |
| A "starting from" price does not fit one fixed figure | Changed: price ranges on listings |
| Listings on the live site disappeared | Changed: stored in a database |
| Sellers already run their business in WhatsApp and have no photo ready | Changed: a seller can now list by chatting on WhatsApp, with photos optional (see README, "List on WhatsApp") |
| On a phone, the Explore map was cramped and showed no events (tester 3) | Changed the same day: a wider map that slides, and an Events row |
| One description with two products | Not changed yet |

## Our own testing on phones (the team, 19 December 2026)

This section is **the team's own testing, not outside users**. It is here
because each point led to a change the same day, and each change is in the
repository's history.

- **The WhatsApp listing chat, end to end.** Two registered phones made listings
  through the bot on the live site (a farm visit in Madinat Zayed, and
  chocolate dates in Liwa). The first test listing was then removed with the
  bot's own **delete** command, and we checked on the live site that it was
  gone.
  - *Found:* a seller who types a whole sentence as the category gets that
    sentence as the listing's title. **Not fixed yet.**
  - *Found:* at first no messages reached the site at all. The cause was on
    Meta's side (the business account was not subscribed to the app), found by
    reading the site's request logs. **Fixed**, and the webhook now logs what
    it does with each message.
- **Home page on a phone.** The cards over the hero picture covered it.
  **Changed:** on phones they now only touch its corners.
- **Accessibility tab on a phone.** Screenshots showed the new tab covering
  card text. **Changed:** it is a slim handle on phones.

### Still to record

Next time, note for each tester the device, how long the listing took, where
they hesitated, and a sentence in their own words.
