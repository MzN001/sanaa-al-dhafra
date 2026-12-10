/**
 * Host Studio local strings (screen-owned; the shared `host.*` namespace in
 * lib/i18n.ts covers the rest). Use with `useStrings(HOST_STRINGS)`.
 * Placeholders like {town} are filled with `interpolate()` from @/lib/i18n.
 */

const en = {
  progressLabel: "Your progress",
  stepShort: ["Your offer", "Your story", "Publish"],
  done: "done",
  step2Title: "Tell your story",
  lead1: "Tap the one thing you offer. Then pin your location, or choose your town.",
  lead2: "Write the name of your place. If you like, record a short voice note and add a photo.",
  lead3: "Check how visitors will see you, in English and Arabic. When it looks right, tap Publish.",
  continue: "Continue",
  toContinue: "To continue:",
  needCategory: "choose what you offer",
  needPlace: "pin your location or choose your town",
  needName: "write the name of your place",
  and: "and",

  // Step 1 — place
  whereTitle: "Where are you?",
  whereLead: "We use this to put you on the map. Nobody sees your exact spot until you agree.",
  chooseTownInstead: "Choose my town instead",
  changeTown: "Change town",
  chooseTown: "Choose your town",
  nearestTown: "Nearest town: {town}",
  distance: "about {km} km away",
  farAway: "You seem to be outside Al Dhafra. Please check your town below.",
  gpsDenied: "Location sharing is turned off on this device. Please choose your town below.",
  gpsFailedShort: "We couldn’t find you this time. Please choose your town below.",
  yourLocation: "Your location",
  townChosen: "Town chosen: {town}",

  // Step 2
  basicsTitle: "Your place",
  required: "Needed",
  optional: "Optional",
  priceHint: "Your starting price, in dirhams",
  pricePlaceholder: "e.g. 45",
  voiceTitle: "Your voice",
  voiceLangEn: "English",
  voiceLangAr: "العربية",
  recordedFor: "Recorded {time}",
  listening: "Listening… speak now",
  heardTitle: "What we heard",
  storyLabel: "Or type your story",
  storyHint: "You can fix any words here. Write in Arabic or English.",
  storyPlaceholder: "e.g. We cook fresh luqaimat every afternoon. Families are welcome.",
  voiceUnsupported: "Voice typing doesn’t work in this browser. Please type your story below.",
  voiceDenied: "The microphone is blocked. Allow it in your browser settings, or type your story below.",
  voiceNoSpeech: "We didn’t hear anything. Try again a little closer to the phone.",
  voiceFailed: "Voice typing stopped. You can try again, or type below.",
  voiceEmpty: "Nothing was written down. Try again, or type below.",

  // Step 3 — AI
  generating: "Writing your storefront in English and Arabic…",
  regenerate: "Write it again",
  aiOffline: "AI is offline — showing a basic draft.",
  aiReady: "Your storefront is ready to check.",
  photoTitle: "A photo",
  photoDrop: "Tap to choose a photo, or drop one here",
  removePhoto: "Remove photo",
  podLead: "Turn on everything that is true for your place.",

  // Step 3
  aiDraft: "AI draft. You can edit it later",
  inEnglish: "In English",
  inArabic: "In Arabic",
  publishHint: "Publishing shows your place in Explore and the Directory.",
  photoPlaceholder: "No photo yet",

  // Success
  publishedLive: "Published. Your QR card is ready.",
  qrAlt: "QR code preview for {name}",
  qrPreviewNote: "Preview: this code does not scan yet",
  scanEn: "Scan to message on WhatsApp",
  scanAr: "امسح الرمز للمراسلة عبر واتساب",
  saved: "QR card saved to your downloads.",
};

export type HostStrings = typeof en;

const ar: HostStrings = {
  progressLabel: "تقدّمك",
  stepShort: ["ما تقدّمه", "قصتك", "النشر"],
  done: "مكتملة",
  step2Title: "احكِ قصتك",
  lead1: "اضغط على الشيء الذي تقدّمه. ثم ثبّت موقعك، أو اختر مدينتك.",
  lead2: "اكتب اسم مكانك. وإن أحببت، سجّل رسالة صوتية قصيرة وأضف صورة.",
  lead3: "انظر كيف سيراك الزوار بالإنجليزية والعربية. وعندما يعجبك، اضغط نشر.",
  continue: "متابعة",
  toContinue: "للمتابعة:",
  needCategory: "اختر ما تقدّمه",
  needPlace: "ثبّت موقعك أو اختر مدينتك",
  needName: "اكتب اسم مكانك",
  and: "و",

  whereTitle: "أين أنت؟",
  whereLead: "نستخدم هذا لنضعك على الخريطة. لا يرى أحد موقعك الدقيق إلا بموافقتك.",
  chooseTownInstead: "أختار مدينتي بنفسي",
  changeTown: "غيّر المدينة",
  chooseTown: "اختر مدينتك",
  nearestTown: "أقرب مدينة: {town}",
  distance: "على بعد {km} كم تقريبًا",
  farAway: "يبدو أنك خارج منطقة الظفرة. تأكد من مدينتك في الأسفل.",
  gpsDenied: "مشاركة الموقع متوقفة على هذا الجهاز. اختر مدينتك في الأسفل.",
  gpsFailedShort: "لم نتمكن من تحديد موقعك هذه المرة. اختر مدينتك في الأسفل.",
  yourLocation: "موقعك",
  townChosen: "المدينة المختارة: {town}",

  basicsTitle: "مكانك",
  required: "مطلوب",
  optional: "اختياري",
  priceHint: "السعر الذي تبدأ به، بالدرهم",
  pricePlaceholder: "مثال: 45",
  voiceTitle: "صوتك",
  voiceLangEn: "English",
  voiceLangAr: "العربية",
  recordedFor: "مدة التسجيل {time}",
  listening: "نستمع إليك… تحدّث الآن",
  heardTitle: "ما سمعناه",
  storyLabel: "أو اكتب قصتك",
  storyHint: "يمكنك تصحيح أي كلمة هنا. اكتب بالعربية أو الإنجليزية.",
  storyPlaceholder: "مثال: نطبخ اللقيمات طازجة كل عصر، والعائلات مرحّب بها.",
  voiceUnsupported: "الكتابة بالصوت لا تعمل في هذا المتصفح. اكتب قصتك في الأسفل.",
  voiceDenied: "الميكروفون محجوب. اسمح به من إعدادات المتصفح، أو اكتب قصتك في الأسفل.",
  voiceNoSpeech: "لم نسمع شيئًا. حاول مجددًا واقترب قليلًا من الهاتف.",
  voiceFailed: "توقفت الكتابة بالصوت. حاول مجددًا، أو اكتب في الأسفل.",
  voiceEmpty: "لم يُكتب شيء. حاول مجددًا، أو اكتب في الأسفل.",

  generating: "نكتب صفحتك بالإنجليزية والعربية…",
  regenerate: "اكتبها من جديد",
  aiOffline: "الذكاء الاصطناعي غير متاح الآن، وهذه مسودة مبسّطة.",
  aiReady: "صفحتك جاهزة للمراجعة.",
  photoTitle: "صورة",
  photoDrop: "اضغط لاختيار صورة، أو اسحبها إلى هنا",
  removePhoto: "احذف الصورة",
  podLead: "فعّل كل ما ينطبق على مكانك.",

  aiDraft: "مسودة بالذكاء الاصطناعي، يمكنك تعديلها لاحقًا",
  inEnglish: "بالإنجليزية",
  inArabic: "بالعربية",
  publishHint: "النشر يُظهر مكانك في صفحة الاستكشاف وفي الدليل.",
  photoPlaceholder: "لا توجد صورة بعد",

  publishedLive: "تم النشر. بطاقة QR جاهزة.",
  qrAlt: "معاينة رمز QR لـ {name}",
  qrPreviewNote: "معاينة: هذا الرمز لا يعمل بعد",
  scanEn: "Scan to message on WhatsApp",
  scanAr: "امسح الرمز للمراسلة عبر واتساب",
  saved: "حُفظت بطاقة QR في التنزيلات.",
};

export const HOST_STRINGS = { en, ar };

/** "0:07" — Latin digits (UAE usage in both languages). */
export function fmtClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
