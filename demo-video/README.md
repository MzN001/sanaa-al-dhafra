# Sanaa Al Dhafra demo video

A 2 minute 20 second, 1920x1080, 30 fps demo video built with [Remotion](https://www.remotion.dev).
Composition id: `SanaaDemo` (4,200 frames).

## Commands

Run everything from this `demo-video` folder.

```bash
npm install                 # once
npm run dev                 # preview and scrub in Remotion Studio
npx remotion render SanaaDemo out/sanaa-al-dhafra-demo.mp4   # render the MP4
```

`npm run render` does the same render. The first render downloads Remotion's
headless browser (about 130 MB).

To refresh the inputs:

```bash
npm run screens     # re-capture the real site screens from the live site
npm run voiceover   # re-generate the narration and subtitle timings
```

## Timeline

| Time | Scene | What is shown |
| --- | --- | --- |
| 0:00 to 0:22 | 1. Liwa Festival | Animated: the camera drops from the sky into the festival, a visitor walks up to a shop wall and scans its QR code, then the camera goes over his shoulder into the phone, which becomes the real home page |
| 0:22 to 0:58 | 2. The site | Real screens: comfort bar, large text, sunlight contrast, Arabic, trip planner (sedan / 4x4), planned route, map of the towns, marketplace |
| 0:58 to 1:42 | 3. The shopkeeper | Zoom out of the phone to the animated shopkeeper recording his listing by voice; live Arabic transcription, then the listing, WhatsApp message and QR card |
| 1:42 to 2:20 | 4. Coming back | Zoom back into the site: Pro Seller Hub, the six-town passport, the off-season return offer, closing card |

## How it is put together

- `src/theme.ts`: colours, fonts and the scene timeline in frames.
- `src/script.json`: the narration text and when each line starts.
- `src/voiceover.json`: written by `npm run voiceover`: clip lengths and subtitle cues.
- `src/parts.tsx`: camera helpers (`PhoneDive`, `Shots`), labels and subtitles.
- `src/SanaaDemo.tsx`: the four scenes and the closing card.
- `scripts/capture-screens.mjs`: opens the live site in installed Edge or Chrome and saves 1920x1080 screenshots to `public/screens/`.
- `scripts/generate-voiceover.mjs`: Microsoft Edge online text-to-speech (no key needed) through `msedge-tts`. Change the voice with `VOICE=en-GB-RyanNeural npm run voiceover`.

Camera moves use Remotion's `interpolate()` with easing curves and `spring()` for the pop-in pieces.

## What is real and what is illustrated

- The character shots are AI-generated animation (Kling 4.5 on Higgsfield, 480p) made from the two illustrated scene pictures. The clips are in `public/clips/` as MP4 and as numbered frames, which is what the video plays.
- Every website screen is a screenshot of the live site at https://sanaa-al-dhafra.vercel.app.
- In scene 3 the listing photo card is a real screenshot from the site's listing flow. The title, WhatsApp message and QR card beside it are drawn for the video to explain what the flow produces.
- The passport stamp animation in scene 4 is drawn over the real passport page.
