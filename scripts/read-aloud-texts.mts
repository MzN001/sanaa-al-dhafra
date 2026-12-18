/**
 * Lists the fixed Arabic sentences that get a recorded read-aloud clip
 * (voice-guide prompts and page headers), with the clip key of each.
 *   npx tsx scripts/read-aloud-texts.mts
 */
import { VOICE_STRINGS } from "../components/voice/strings";
import { MARKET_STRINGS } from "../components/marketplace/strings";
import { IMPACT_STRINGS } from "../components/impact/strings";
import { LANDING } from "../components/landing/strings";
import { dictionaries } from "../lib/i18n";
import { clipKey } from "../lib/speech-clips";

const v = VOICE_STRINGS.ar as Record<string, unknown>;
const d = dictionaries.ar as unknown as Record<string, Record<string, string>>;
const head = (title: string, subtitle: string) => `${title}. ${subtitle}`;
const texts: string[] = [
  ...["intro", "heardPrompt", "photoPrompt", "noPhotoPrompt", "thinkingPrompt", "townPrompt", "pricePrompt", "phonePrompt", "reviewPrompt", "livePrompt"].map((k) => String(v[k])),
  head(String(v.title), String(v.subtitle)),
  head(MARKET_STRINGS.ar.title, MARKET_STRINGS.ar.subtitle),
  head(IMPACT_STRINGS.ar.title, IMPACT_STRINGS.ar.subtitle),
  head(LANDING.ar.planTitle, LANDING.ar.planSubtitle),
  head(d.directory.title, d.directory.subtitle),
  head(d.explore.title, d.explore.subtitle),
  head(d.host.title, d.host.subtitle),
  head(d.passport.title, d.passport.subtitle),
  head(d.pages.sellerHubTitle, d.pages.sellerHubSubtitle),
  "طلباتي وتذاكري. كل طلب وحجز قمت به من هذا الجهاز، الأحدث أولًا.",
];
console.log(JSON.stringify(texts.map((t) => ({ key: clipKey(t), chars: t.length, text: t })), null, 1));
