"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { useStrings } from "@/lib/i18n";

/**
 * /privacy/ — privacy policy and data-deletion instructions (also the URLs
 * given to Meta for the WhatsApp app: /privacy/ and /privacy/#delete).
 * Keep it true to what the code does; update it when that changes.
 */

type Section = { id?: string; title: string; body: string[] };
type Strings = { title: string; subtitle: string; updated: string; sections: Section[] };

const REPO = "https://github.com/MzN001/sanaa-al-dhafra";

const S: { en: Strings; ar: Strings } = {
  en: {
    title: "Privacy & data deletion",
    subtitle: "What Sanaa Al Dhafra keeps about you, why, and how to remove it.",
    updated: "Last updated: 19 December 2026",
    sections: [
      {
        title: "Who we are",
        body: [
          "Sanaa Al Dhafra (صناعة الظفرة) is a community marketplace for the Al Dhafra region of Abu Dhabi, built by a small team as a hackathon project. It is free to use and has no advertising.",
        ],
      },
      {
        title: "Listing through WhatsApp",
        body: [
          "When you message the Sanaa WhatsApp number, we receive your WhatsApp number, your WhatsApp profile name, the answers and text you send, and any photos you send. WhatsApp (Meta) delivers these messages to us.",
          "We use them only to build your listing. Your answers in progress are kept for 24 hours and then deleted automatically.",
          "When you tap Publish, your listing becomes public on this website: the title, description, price range, town, photos, the name you chose, and your WhatsApp number, so visitors can contact you directly.",
          "Voice notes and other message types are not stored.",
        ],
      },
      {
        title: "Using the website",
        body: [
          "Your settings (language, theme, text size and similar) stay on your own device.",
          "If you send an order or booking request, the details you enter (for example your name and phone number, both optional) are stored so the seller can see the request.",
          "Some features send the text involved to a service provider to work, for example reading text aloud or the Ask Sanaa assistant.",
        ],
      },
      {
        title: "Where data is kept",
        body: [
          "The website runs on Vercel. Listings, photos and chat progress are stored with Upstash (Redis). WhatsApp messages pass through Meta's WhatsApp Business Platform. These providers may store data outside the UAE.",
          "We do not sell your data or share it with anyone else, and we do not use it for advertising.",
        ],
      },
      {
        id: "delete",
        title: "How to delete your data",
        body: [
          "Send the word “delete” (or “حذف”) to the Sanaa WhatsApp number. After you confirm, every listing and photo published from your number is removed straight away.",
          "To stop a listing that is still in progress, send “cancel”. Unpublished answers are deleted automatically after 24 hours.",
          `For anything else, or to delete an order or booking request, contact the team through the project page: ${REPO}`,
        ],
      },
      {
        title: "Changes",
        body: ["If this policy changes, the new version will be on this page with a new date."],
      },
    ],
  },
  ar: {
    title: "الخصوصية وحذف البيانات",
    subtitle: "ما تحتفظ به صناعة الظفرة عنك، ولماذا، وكيف تحذفه.",
    updated: "آخر تحديث: 19 ديسمبر 2026",
    sections: [
      {
        title: "من نحن",
        body: ["صناعة الظفرة سوق مجتمعي لمنطقة الظفرة في أبوظبي، بناه فريق صغير ضمن مشروع هاكاثون. الاستخدام مجاني وبدون إعلانات."],
      },
      {
        title: "عرض إعلانك عبر واتساب",
        body: [
          "عندما تراسل رقم صناعة الظفرة على واتساب، يصلنا رقمك، واسم ملفك في واتساب، وإجاباتك والنصوص التي ترسلها، وأي صور ترسلها. تنقل واتساب (ميتا) هذه الرسائل إلينا.",
          "نستخدمها فقط لإعداد إعلانك. تُحفظ إجاباتك أثناء الإعداد لمدة 24 ساعة ثم تُحذف تلقائياً.",
          "عند الضغط على «انشر» يصبح إعلانك عاماً على هذا الموقع: العنوان والوصف ونطاق السعر والمدينة والصور والاسم الذي اخترته ورقم واتساب الخاص بك، ليتواصل معك الزوار مباشرة.",
          "لا نحفظ الرسائل الصوتية ولا أنواع الرسائل الأخرى.",
        ],
      },
      {
        title: "استخدام الموقع",
        body: [
          "إعداداتك (اللغة والمظهر وحجم الخط وغيرها) تبقى على جهازك.",
          "إذا أرسلت طلب شراء أو حجز، تُحفظ البيانات التي تكتبها (مثل اسمك ورقمك، وكلاهما اختياري) ليرى البائع الطلب.",
          "بعض الخصائص ترسل النص المعني إلى مزوّد خدمة لكي تعمل، مثل القراءة بصوت عالٍ أو مساعد «اسأل صناعة».",
        ],
      },
      {
        title: "أين تُحفظ البيانات",
        body: [
          "يعمل الموقع على Vercel، وتُحفظ الإعلانات والصور وتقدّم المحادثات لدى Upstash (Redis)، وتمرّ رسائل واتساب عبر منصة واتساب للأعمال من ميتا. قد يحفظ هؤلاء المزوّدون البيانات خارج الإمارات.",
          "لا نبيع بياناتك ولا نشاركها مع أي جهة أخرى، ولا نستخدمها للإعلانات.",
        ],
      },
      {
        id: "delete",
        title: "كيف تحذف بياناتك",
        body: [
          "أرسل كلمة «حذف» (أو delete) إلى رقم صناعة الظفرة على واتساب. بعد التأكيد، تُحذف فوراً كل الإعلانات والصور المنشورة من رقمك.",
          "لإيقاف إعلان لم يكتمل، أرسل «إلغاء». الإجابات غير المنشورة تُحذف تلقائياً بعد 24 ساعة.",
          `لأي طلب آخر، أو لحذف طلب شراء أو حجز، تواصل مع الفريق عبر صفحة المشروع: ${REPO}`,
        ],
      },
      {
        title: "التغييرات",
        body: ["إذا تغيّرت هذه السياسة، ستُنشر النسخة الجديدة في هذه الصفحة بتاريخ جديد."],
      },
    ],
  },
};

function linkify(text: string) {
  const i = text.indexOf(REPO);
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <a href={REPO} className="link" dir="ltr" target="_blank" rel="noreferrer">
        {REPO.replace("https://", "")}
      </a>
      {text.slice(i + REPO.length)}
    </>
  );
}

export function PrivacyScreen() {
  const s = useStrings(S);
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={s.title} subtitle={s.subtitle} />
      <p className="mb-8 text-[0.875rem] text-ink-muted">{s.updated}</p>
      <div className="flex flex-col gap-8">
        {s.sections.map((sec) => (
          <section key={sec.title} id={sec.id} className="scroll-mt-[calc(var(--bar-h)+1rem)] rounded-card border border-line bg-card p-5 sm:p-6">
            <h2 className="font-display text-xl font-medium text-ink">{sec.title}</h2>
            <div className="mt-3 flex flex-col gap-3 text-[1rem] leading-relaxed text-ink-muted [overflow-wrap:anywhere]">
              {sec.body.map((p) => (
                <p key={p}>{linkify(p)}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
