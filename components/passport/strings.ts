/** Screen-local strings for the Passport screen (use with useStrings). */

export type PassportStrings = {
  progressEyebrow: string;
  progressRest: string;
  trackLabel: string;
  nodeStamped: string;
  nodeReady: string;
  nodeLocked: string;
  goToStamp: string;
  allReadyTitle: string;
  allReadyBody: string;
  findHost: string;
  allDoneTitle: string;
  gridTitle: string;
  gridIntro: string;
  resetStamps: string;
  resetDone: string;
  stampArtLabel: string;
  lockedArtLabel: string;
  readyArtLabel: string;
  offSeasonDates: string;
  offSeasonWhere: string;
  discountCaption: string;
  sheetTitle: string;
  sheetBody: string;
  sheetNoPay: string;
  sheetConfirm: string;
  passSaved: string;
  passSavedShort: string;
  planWithMurshid: string;
  askQuestion: string;
  and: string;
  fromBooking: string;
  passesTitle: string;
  passesIntro: string;
  alertsTitle: string;
  alertsIntro: string;
  moreAlerts: string;
  codeLabel: string;
  noPasses: string;
  findExperience: string;
};

export const STRINGS: { en: PassportStrings; ar: PassportStrings } = {
  en: {
    progressEyebrow: "Your journey",
    progressRest: "of {total} towns stamped",
    trackLabel: "Stamp progress",
    nodeStamped: "{town}: stamped",
    nodeReady: "{town}: ready to stamp",
    nodeLocked: "{town}: locked",
    goToStamp: "Go to stamp",
    allReadyTitle: "Every ready stamp is collected",
    allReadyBody: "Visit a host in {towns} to unlock the rest.",
    findHost: "Find a host",
    allDoneTitle: "All six towns stamped",
    gridTitle: "Your stamps",
    gridIntro: "One stamp for each town. Visit a local host, then come back and stamp it here.",
    resetStamps: "Reset my stamps",
    resetDone: "Your stamps were reset.",
    stampArtLabel: "{town} passport stamp",
    lockedArtLabel: "{town} stamp, locked",
    readyArtLabel: "{town} stamp, ready",
    offSeasonDates: "Dates",
    offSeasonWhere: "Where",
    discountCaption: "off your return pass",
    sheetTitle: "Hold your return pass?",
    sheetBody: "We’ll keep a {pct} return pass for {nights} under the new moon. Nothing to pay now: you book and pay the host directly when you come back.",
    sheetNoPay: "No payment is taken in the app.",
    sheetConfirm: "Hold my pass",
    passSaved: "Return pass saved for {start} – {end}.",
    passSavedShort: "Return pass saved",
    planWithMurshid: "Plan the night with Sanaa",
    askQuestion: "What should I bring for a new-moon night at Tal Mor’eb?",
    and: " and ",
    fromBooking: "From your booking",
    passesTitle: "Your passes",
    passesIntro: "Digital passes for the experiences you booked. Show one on arrival.",
    alertsTitle: "Off-season return alerts",
    alertsIntro: "Come back in the quiet season for 40% off. Switch on the alerts you want; your codes stay here.",
    moreAlerts: "More return offers",
    codeLabel: "Your 40% return code",
    noPasses: "Book an experience in the marketplace and its pass appears here, with a stamp for that town.",
    findExperience: "Find an experience",
  },
  ar: {
    progressEyebrow: "رحلتك",
    progressRest: "من {total} مدن مختومة",
    trackLabel: "تقدّم الأختام",
    nodeStamped: "{town}: مختومة",
    nodeReady: "{town}: جاهزة للختم",
    nodeLocked: "{town}: مقفلة",
    goToStamp: "انتقل إلى الختم",
    allReadyTitle: "جمعت كل الأختام الجاهزة",
    allReadyBody: "زر مضيفًا في {towns} لفتح بقية الأختام.",
    findHost: "ابحث عن مضيف",
    allDoneTitle: "خُتمت المدن الست كلها",
    gridTitle: "أختامك",
    gridIntro: "ختم واحد لكل مدينة. زر مضيفًا محليًا، ثم عُد واختم هنا.",
    resetStamps: "أعد ضبط أختامي",
    resetDone: "تمت إعادة ضبط أختامك.",
    stampArtLabel: "ختم جواز {town}",
    lockedArtLabel: "ختم {town}، مقفل",
    readyArtLabel: "ختم {town}، جاهز",
    offSeasonDates: "التواريخ",
    offSeasonWhere: "المكان",
    discountCaption: "على تذكرة العودة",
    sheetTitle: "هل نحجز لك تذكرة العودة؟",
    sheetBody: "سنحتفظ لك بتذكرة عودة بخصم {pct} لمدة {nights} في ليالي المحاق. لا شيء تدفعه الآن؛ تحجز وتدفع للمضيف مباشرة عند عودتك.",
    sheetNoPay: "لا يتم أي دفع داخل التطبيق.",
    sheetConfirm: "احجز تذكرتي",
    passSaved: "تم حفظ تذكرة العودة للفترة {start} – {end}.",
    passSavedShort: "تم حفظ تذكرة العودة",
    planWithMurshid: "خطّط لليلة مع صناعة",
    askQuestion: "ماذا أحضر لليلة المحاق في تل مرعب؟",
    and: " و",
    fromBooking: "من حجزك",
    passesTitle: "تذاكرك",
    passesIntro: "تذاكر رقمية للتجارب التي حجزتها. أظهر التذكرة عند الوصول.",
    alertsTitle: "تنبيهات العودة خارج الموسم",
    alertsIntro: "عُد في الموسم الهادئ بخصم 40٪. فعّل التنبيهات التي تريدها، وتبقى رموزك هنا.",
    moreAlerts: "عروض عودة أخرى",
    codeLabel: "رمز عودتك بخصم 40٪",
    noPasses: "احجز تجربة من السوق وستظهر تذكرتها هنا مع ختم تلك المدينة.",
    findExperience: "ابحث عن تجربة",
  },
};
