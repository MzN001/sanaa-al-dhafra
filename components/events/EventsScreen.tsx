"use client";

import { Accessibility, ArrowUpRight, Baby, Banknote, Building2, Navigation, CalendarDays, CalendarRange, Info, MapPin, Ticket } from "lucide-react";
import { useMemo, useState } from "react";
import { Segmented } from "@/components/checkout/fields";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { EVENT_KINDS, EVENTS, EVENTS_CHECKED_ON, EVENT_PHOTOS } from "@/data/events";
import type { EventKind, RegionEvent } from "@/data/events";

const STR = {
  en: {
    title: "Events & festivals",
    subtitle: "Festivals and public events across Al Dhafra through the year, with the official page for each one so you can check dates and book.",
    filterLabel: "Show",
    all: "All",
    when: "When",
    where: "Where",
    organiser: "Organised by",
    entry: "Entry",
    price: "Price",
    free: "Free entry",
    paid: "Ticket needed",
    mixed: "Free entry, some areas paid",
    unknown: "Price not stated",
    unknownBody: "The organisers' pages do not say whether entry is free or paid. Check the official page before you go.",
    priceSource: "Price source",
    dates: "Dates",
    onNow: "On now",
    upcoming: "Coming up",
    ended: "This edition has ended",
    official: "Official page",
    map: "Open in Google Maps",
    officialNew: "opens in a new tab",
    noLink: "No official page found yet",
    source: "Where this is stated",
    note: "Dates change every year. Always confirm on the official page before you travel.",
    checked: "Details last checked on {date}.",
    empty: "No events in this group yet.",
    accessOn: "Access filter on",
    accessOff: "Turn off",
    kid: "Kid-friendly",
    wheelchair: "Wheelchair access",
    wheelchairYes: "Stated as accessible",
    wheelchairUnknown: "Not stated by the organisers. Ask them before you go.",
    accessEmptyTitle: "No event matches these access needs",
    accessEmptyBody: "We looked for it: no organiser page says its event is wheelchair accessible or has paved paths, so we do not mark any. Kid-friendly events are marked where the organisers say so. Try the Kid-friendly filter on its own, or turn the filter off to see every event.",
    onlyKid: "Show kid-friendly events",
    showAll: "Show all events",
    count1: "1 event",
    count: "{n} events",
  },
  ar: {
    title: "الفعاليات والمهرجانات",
    subtitle: "مهرجانات وفعاليات عامة في أنحاء الظفرة على مدار السنة، مع الصفحة الرسمية لكل فعالية للتأكد من المواعيد والحجز.",
    filterLabel: "اعرض",
    all: "الكل",
    when: "متى",
    where: "أين",
    organiser: "الجهة المنظمة",
    entry: "الدخول",
    price: "السعر",
    free: "الدخول مجاني",
    paid: "الدخول بتذكرة",
    mixed: "الدخول مجاني، وبعض المناطق برسوم",
    unknown: "السعر غير مذكور",
    unknownBody: "صفحات المنظمين لا تذكر إن كان الدخول مجانيًا أو برسوم. راجع الصفحة الرسمية قبل الذهاب.",
    priceSource: "مصدر السعر",
    dates: "التواريخ",
    onNow: "قائمة الآن",
    upcoming: "قريبًا",
    ended: "انتهت هذه الدورة",
    official: "الصفحة الرسمية",
    map: "افتح في خرائط Google",
    officialNew: "تفتح في تبويب جديد",
    noLink: "لم نجد صفحة رسمية بعد",
    source: "مصدر هذه المعلومة",
    note: "تتغير المواعيد كل سنة. تأكد دائمًا من الصفحة الرسمية قبل السفر.",
    checked: "آخر تحقق من التفاصيل في {date}.",
    empty: "لا توجد فعاليات في هذه المجموعة بعد.",
    accessOn: "تصفية الوصول مفعّلة",
    accessOff: "أوقفها",
    kid: "مناسب للأطفال",
    wheelchair: "الوصول بالكرسي المتحرك",
    wheelchairYes: "مذكور أنه مهيأ",
    wheelchairUnknown: "غير مذكور من المنظمين. اسألهم قبل الذهاب.",
    accessEmptyTitle: "لا توجد فعالية تطابق احتياجات الوصول هذه",
    accessEmptyBody: "لا تذكر أي صفحة للمنظمين أن فعاليتها مهيأة للكراسي المتحركة أو فيها ممرات مرصوفة، لذلك لا نضع هذه العلامة على أي فعالية. نضع علامة «مناسب للأطفال» حيث يذكر المنظمون ذلك. جرّب تصفية «مناسب للأطفال» وحدها، أو أوقف التصفية لرؤية كل الفعاليات.",
    onlyKid: "اعرض الفعاليات المناسبة للأطفال",
    showAll: "اعرض كل الفعاليات",
    count1: "فعالية واحدة",
    count: "{n} فعاليات",
  },
};
type S = (typeof STR)["en"];

type Phase = "now" | "upcoming" | "ended" | null;

/** Where today falls against an edition with confirmed dates (compared as YYYY-MM-DD). */
function phaseOf(e: RegionEvent, today: string): Phase {
  if (!e.edition) return null;
  if (today < e.edition.start) return "upcoming";
  if (today > e.edition.end) return "ended";
  return "now";
}

const ORDER: Record<string, number> = { now: 0, upcoming: 1, none: 2, ended: 3 };

/**
 * /events — festivals and public events in Al Dhafra, each with its official
 * page. Every fact shown comes from data/events.ts, where each entry names the
 * page it was read on; anything a source does not state is left out.
 */
export function EventsScreen() {
  const s = useStrings(STR);
  const { l, fmtDate, fmtNumber } = useT();
  const prefs = usePrefs();
  // The header's "Easy access & family" filter narrows this page too: an event must be marked for every need that is switched on.
  const pod = prefs.podFilter ? prefs.podNeeds : null;
  const [kind, setKind] = useState<EventKind | "all">("all");
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const kinds = EVENT_KINDS.filter((k) => EVENTS.some((e) => e.kind === k.id));
  const shown = useMemo(
    () =>
      EVENTS.filter((e) => kind === "all" || e.kind === kind)
        .filter((e) => !pod || ((!pod.wheelchair || !!e.access?.wheelchair) && (!pod.pavedPath || !!e.access?.pavedPath) && (!pod.kidFriendly || !!e.access?.kidFriendly)))
        .map((e) => ({ e, phase: phaseOf(e, today) }))
        // On now, then coming up (soonest first), then undated, then ended (most recent first).
        .sort((a, b) => {
          const byPhase = ORDER[a.phase ?? "none"] - ORDER[b.phase ?? "none"];
          if (byPhase) return byPhase;
          const x = a.e.edition?.start ?? "";
          const y = b.e.edition?.start ?? "";
          return a.phase === "ended" ? y.localeCompare(x) : x.localeCompare(y);
        }),
    [kind, today, pod],
  );

  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<EventKind | "all">
          value={kind}
          onChange={setKind}
          label={s.filterLabel}
          layoutId="events-kind"
          className="max-w-full overflow-x-auto"
          options={[{ id: "all", label: s.all }, ...kinds.map((k) => ({ id: k.id, label: l(k.label) }))]}
        />
        <p className="tabular flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.875rem] text-ink-muted">
          {pod && (
            <span className="inline-flex items-center gap-2">
              <Accessibility aria-hidden className="size-4 text-ink" />
              {s.accessOn}
              <button type="button" onClick={() => prefs.setPodFilter(false)} className="min-h-9 font-medium text-ink underline underline-offset-4 hover:text-accent-ink">
                {s.accessOff}
              </button>
            </span>
          )}
          <span aria-live="polite">{shown.length === 1 ? s.count1 : s.count.replace("{n}", fmtNumber(shown.length))}</span>
        </p>
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-card border border-line bg-card px-4 py-3 text-[0.9375rem] text-ink-muted">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />
        <span>
          {s.note} {s.checked.replace("{date}", fmtDate(`${EVENTS_CHECKED_ON}T12:00:00Z`, { day: "numeric", month: "long", year: "numeric" }))}
        </span>
      </p>

      {shown.length === 0 && pod ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-card border border-dashed border-line-strong bg-card px-6 py-12 text-center">
          <Accessibility aria-hidden className="size-8 text-ink-subtle" strokeWidth={1.5} />
          <p className="text-[1.25rem] font-semibold text-ink">{s.accessEmptyTitle}</p>
          <p className="max-w-xl text-ink-muted">{s.accessEmptyBody}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => prefs.setPodNeeds({ wheelchair: false, pavedPath: false, kidFriendly: true })}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-[0.9375rem] font-medium text-[var(--on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
            >
              <Baby aria-hidden className="size-4" />
              {s.onlyKid}
            </button>
            <button
              type="button"
              onClick={() => prefs.setPodFilter(false)}
              className="inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-[0.9375rem] font-medium text-ink transition-colors hover:border-accent hover:text-accent-ink"
            >
              {s.showAll}
            </button>
          </div>
        </div>
      ) : shown.length === 0 ? (
        <p className="mt-6 rounded-card border border-dashed border-line-strong bg-card px-6 py-12 text-center text-ink-muted">{s.empty}</p>
      ) : (
        <Stagger as="ul" className="mt-6 grid gap-5 lg:grid-cols-2" stagger={0.05}>
          {shown.map(({ e, phase }) => (
            <StaggerItem as="li" key={e.id} className="min-w-0">
              <EventCard e={e} phase={phase} s={s} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </>
  );
}

function EventCard({ e, phase, s }: { e: RegionEvent; phase: Phase; s: S }) {
  const { l, locale, fmtDate } = useT();
  const kind = EVENT_KINDS.find((k) => k.id === e.kind)!;
  const photo = EVENT_PHOTOS[e.id];
  const other = locale === "ar" ? e.name.en : e.name.ar;
  const day = (d: string) => fmtDate(`${d}T12:00:00Z`, { day: "numeric", month: "short", year: "numeric" });
  const speech = `${l(e.name)}. ${l(e.about)} ${s.when}: ${l(e.season)}. ${s.where}: ${l(e.place)}.`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-line bg-card p-5 shadow-card sm:p-6">
      {photo && (
        <figure className="relative -mx-5 -mt-5 mb-5 h-44 bg-cream-deep sm:-mx-6 sm:-mt-6 sm:h-52">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/photos/events/${e.id}.jpg`} alt={l(e.name)} width={1200} height={600} loading="lazy" decoding="async" className="size-full object-cover" />
          <figcaption className="absolute end-2 bottom-2 rounded-full bg-card/90 px-2.5 py-1 text-[0.6875rem] font-medium text-ink">
            {locale === "ar" ? "الصورة" : "Photo"}: {l(photo.credit)}
          </figcaption>
        </figure>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex h-7 items-center rounded-full border border-line-strong px-2.5 text-[0.75rem] font-semibold tracking-[0.06em] text-ink uppercase">{l(kind.label)}</span>
        {phase && (
          <span
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[0.75rem] font-semibold tracking-[0.04em] uppercase",
              phase === "now" ? "bg-[var(--brand)] text-[var(--on-brand)]" : phase === "upcoming" ? "bg-accent text-on-accent" : "border border-line text-ink-muted",
            )}
          >
            {phase === "now" && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
            {phase === "now" ? s.onNow : phase === "upcoming" ? s.upcoming : s.ended}
          </span>
        )}
        {e.access?.kidFriendly && (
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-[0.75rem] font-semibold tracking-[0.04em] text-ink uppercase">
            <Baby aria-hidden className="size-3.5 text-accent-ink" />
            {s.kid}
          </span>
        )}
        <span className="ms-auto">
          <SpeakButton text={speech} size="icon" />
        </span>
      </div>

      <h2 className="mt-3 font-display text-[1.375rem] leading-tight font-semibold text-ink">{l(e.name)}</h2>
      {other && other !== l(e.name) && (
        <p lang={locale === "ar" ? "en" : "ar"} dir={locale === "ar" ? "ltr" : "rtl"} className="mt-1 text-start text-[0.9375rem] text-ink-muted">
          {other}
        </p>
      )}

      <p className="mt-3 leading-relaxed text-ink">{l(e.about)}</p>

      {e.highlights.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {e.highlights.map((h) => (
            <li key={h.en} className="rounded-full bg-cream-deep px-2.5 py-1 text-[0.8125rem] text-ink">
              {l(h)}
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-4 grid gap-x-5 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">
        <Fact icon={CalendarRange} label={s.when}>
          {l(e.season)}
        </Fact>
        <Fact icon={MapPin} label={s.where}>
          {l(e.place)}
        </Fact>
        {e.edition && (
          <Fact icon={CalendarDays} label={`${s.dates} · ${l(e.edition.label)}`}>
            <span className="tabular">
              {day(e.edition.start)} – {day(e.edition.end)}
            </span>
          </Fact>
        )}
        {e.organiser && (
          <Fact icon={Building2} label={s.organiser}>
            {l(e.organiser)}
          </Fact>
        )}
        {e.entry && (
          <Fact icon={Ticket} label={s.entry}>
            {l(e.entry)}
          </Fact>
        )}
        {e.access && (
          <Fact icon={Baby} label={s.kid}>
            {l(e.access.note)}
          </Fact>
        )}
        <Fact icon={Accessibility} label={s.wheelchair}>
          {e.access?.wheelchair ? s.wheelchairYes : e.wheelchairNote ? l(e.wheelchairNote.text) : s.wheelchairUnknown}
          {e.wheelchairNote && (
            <>
              {" "}
              <a href={e.wheelchairNote.source.url} target="_blank" rel="noopener noreferrer" className="link text-[0.8125rem] text-ink-muted">
                {e.wheelchairNote.source.name}
              </a>
            </>
          )}
        </Fact>
      </dl>

      <section aria-label={s.price} className="mt-4 rounded-card border border-line bg-cream-deep/50 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Banknote aria-hidden className="size-4 text-accent-ink" />
          <h3 className="text-[0.75rem] font-semibold tracking-[0.05em] text-ink-muted uppercase">{s.price}</h3>
          <span
            className={cn(
              "inline-flex h-7 items-center rounded-full px-2.5 text-[0.8125rem] font-semibold",
              e.price ? (e.price.kind === "paid" ? "bg-accent text-on-accent" : "bg-[var(--brand)] text-[var(--on-brand)]") : "border border-line-strong text-ink-muted",
            )}
          >
            {e.price ? s[e.price.kind] : s.unknown}
          </span>
        </div>
        {e.price ? (
          <>
            <ul className="mt-3 flex flex-col gap-1.5 text-[0.9375rem] leading-snug text-ink">
              {e.price.lines.map((p) => (
                <li key={p.en} className="flex gap-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-ink-subtle" />
                  <span className="tabular min-w-0">{l(p)}</span>
                </li>
              ))}
            </ul>
            {e.price.note && <p className="mt-2 text-[0.8125rem] text-ink-muted">{l(e.price.note)}</p>}
            <a href={e.price.source.url} target="_blank" rel="noopener noreferrer" className="link mt-1 inline-flex min-h-9 items-center text-[0.8125rem] text-ink-muted">
              {s.priceSource}: {e.price.source.name}
            </a>
          </>
        ) : (
          <p className="mt-2 text-[0.875rem] text-ink-muted">{s.unknownBody}</p>
        )}
      </section>

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-5">
        {e.link ? (
          <a
            href={e.link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--brand)] px-5 text-[0.9375rem] font-medium text-[var(--on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
          >
            {e.link.label ? l(e.link.label) : s.official}
            <ArrowUpRight aria-hidden className="size-4 rtl:-scale-x-100" />
            <span className="sr-only">({s.officialNew})</span>
          </a>
        ) : (
          <span className="text-[0.875rem] text-ink-subtle">{s.noLink}</span>
        )}
        {e.map && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.map)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:border-accent hover:text-accent-ink"
          >
            <Navigation aria-hidden className="size-4" />
            {s.map}
            <span className="sr-only">({s.officialNew})</span>
          </a>
        )}
        <a href={e.source.url} target="_blank" rel="noopener noreferrer" className="link ms-auto inline-flex min-h-11 items-center text-[0.8125rem] text-ink-muted">
          {s.source}: {e.source.name}
        </a>
      </div>
    </article>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />
      <div className="min-w-0">
        <dt className="text-[0.75rem] font-semibold tracking-[0.05em] text-ink-muted uppercase">{label}</dt>
        <dd className="mt-0.5 text-[0.9375rem] leading-snug text-ink [overflow-wrap:anywhere]">{children}</dd>
      </div>
    </div>
  );
}
