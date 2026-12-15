# Sanaa Al Dhafra demo video

A 2 minute, 1920x1080, 30 fps demo video built with [Remotion](https://www.remotion.dev).
Composition id: `SanaaDemo` (3,600 frames).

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
npm run music       # re-compose the background track (synthesised in code, nothing downloaded)
npm run screens:phone   # re-capture the phone-size screens shown on the characters' phones
```

## Timeline

| Time | Scene | What is shown |
| --- | --- | --- |
| 0:00 to 0:21 | 1. Liwa Festival | Tilt down from the sunset sky onto the painted festival; a visitor scans a shop's QR code; the camera goes over his shoulder onto his phone, which shows the real site and then becomes it |
| 0:21 to 0:50 | 2. The site | Real screens: comfort bar, large text, sunlight contrast, Arabic, trip planner, planned route, map of the towns, marketplace |
| 0:50 to 1:28 | 3. The seller | Out of the marketplace on the shopkeeper's phone and round to his face; he records his listing by voice; live Arabic transcription, then the listing, WhatsApp message and QR card; back into the phone |
| 1:28 to 2:00 | 4. Coming back | Pro Seller Hub, the six-town passport, the off-season return offer, closing card |

## How it is put together

- `src/theme.ts`: colours, fonts and the scene timeline in frames.
- `src/script.json`: the narration text and when each line starts.
- `src/voiceover.json`: written by `npm run voiceover`: clip lengths and subtitle cues.
- `src/parts.tsx`: camera helpers (`PhoneDive`, `Shots`), labels and subtitles.
- `src/SanaaDemo.tsx`: the four scenes and the closing card.
- `scripts/capture-screens.mjs`: opens the live site in installed Edge or Chrome and saves 1920x1080 screenshots to `public/screens/`.
- `scripts/track-screen.mjs`: finds the white phone screen in each frame of a clip and saves its corners to `src/tracks/`; `src/pinned.tsx` uses them to pin the real site onto the phone.
- `scripts/make-music.mjs`: composes the background music (pad, plucked melody, frame drum) and writes `public/audio/music.wav`.
- `scripts/generate-voiceover.mjs`: Microsoft Edge online text-to-speech (no key needed) through `msedge-tts`. Change the voice with `VOICE=en-GB-RyanNeural npm run voiceover`.

Camera moves use Remotion's `interpolate()` with easing curves and `spring()` for the pop-in pieces.

## What is real and what is illustrated

- The character shots are AI-generated animation (Kling 4.5 on Higgsfield, 480p) made from three painted pictures in `public/scenes/` (`p-guy`, `p-shop`, `p-festival`). The clips are in `public/clips/` as MP4 and as numbered frames, which is what the video plays. An earlier 3D-style cut used the `h-*` clips; its script is kept in `src/script-v1.json`.
- Every website screen is a screenshot of the live site at https://sanaa-al-dhafra.vercel.app.
- In scene 3 the listing photo card is a real screenshot from the site's listing flow. The title, WhatsApp message and QR card beside it are drawn for the video to explain what the flow produces.
- The passport stamp animation in scene 4 is drawn over the real passport page.

## Showcase video (Brag)

A second composition, `Brag`, is a 97-second walkthrough of the site with narration: real screens in a browser window, a cursor clicking the real controls, and the Arabic listing line spoken by the same narrator. Source is in `src/brag/`.

```bash
npm run brag:voice    # record the narration (Edge online TTS, Brian multilingual)
npm run brag:music    # build the beat-snapped timeline and compose the music
npm run brag:render   # render to ../brag-output/brag.mp4
```

## Step-by-step walkthrough (Walk)

The `Walk` composition shows the real site full screen in eight numbered steps, with an orange box and label on the part being explained. Steps, screens, highlight boxes and narration are all in `src/walk/beats.json`.

```bash
npm run walk:voice    # record the narration, one clip per sentence
npm run walk:render   # render to ../brag-output/sanaa-walkthrough.mp4
```

Voice: ElevenLabs is used when a key is available, otherwise the free Edge voice. Set `ELEVENLABS_API_KEY`, or save the key as the only line of `demo-video/.elevenlabs-key` (git-ignored). `ELEVENLABS_VOICE` picks a different voice id.
