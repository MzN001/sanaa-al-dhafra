/**
 * Three one-tap demo "recordings" for live stage testing. Each one plays a
 * simulated recording (waveform + words appearing) and then runs through the
 * REAL endpoint exactly like a microphone capture.
 *
 * None of them speaks a phone number on purpose: a demo must never publish a
 * real-looking number that could reach a stranger. The keypad step shows how
 * a seller adds theirs.
 */

import type { SpokenLang } from "./contract";

export type DemoId = "ar" | "en" | "ur";

export type Demo = {
  id: DemoId;
  lang: SpokenLang;
  /** Simulated transcript, as speech recognition would return it. */
  transcript: string;
};

export const DEMOS: Demo[] = [
  {
    id: "ar",
    lang: "ar-AE",
    // Emirati Arabic: a man in Liwa (Mezairaa) selling Sidr honey jars. PRODUCT.
    // The recorded clip (public/audio/demo/ar.mp3) is an Emirati man's voice, so the speaker is Salem.
    transcript:
      "السلام عليكم، أنا سالم المنصوري من ليوا، بيتنا صوب المزيرعة. عندنا عسل سدر من نحلنا في المزرعة، الغرشة نص كيلو بمية وخمسين درهم. عندي تقريباً عشرين غرشة هالموسم، وأقدر أسلمها في المهرجان أو أوصلها داخل الظفرة.",
  },
  {
    id: "en",
    lang: "en-US",
    // English: a youth guide in Al Marfa offering a mangrove kayak tour. EXPERIENCE.
    transcript:
      "Hi, my name is Khalid Al Hammadi and I'm from Al Marfa. I take people kayaking through the mangroves at sunrise, it's about two hours and I bring the life jackets and water. Kids over eight are welcome. It's 120 dirhams per person and I can take up to six people at a time.",
  },
  {
    id: "ur",
    lang: "ur-PK",
    // Urdu: a garage worker in Ghayathi offering 4x4 tyre deflation & sand recovery. EXPERIENCE (service).
    transcript:
      "السلام علیکم، میرا نام محمد عارف ہے، میں غیاثی میں ایک گیراج میں کام کرتا ہوں۔ صحرا میں جانے سے پہلے میں فور بائی فور گاڑی کے ٹائروں کی ہوا کم کر دیتا ہوں، اور اگر گاڑی ریت میں پھنس جائے تو کھینچ کر نکال بھی دیتا ہوں۔ ٹائروں کی ہوا کم کرنے کے پچاس درہم فی گاڑی ہیں۔",
  },
];

export const getDemo = (id: DemoId) => DEMOS.find((d) => d.id === id)!;
