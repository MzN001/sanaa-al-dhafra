"use client";

import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, CircleCheck, MapPin, MessageCircle, Moon, Percent, Sparkles, Ticket } from "lucide-react";
import { useState } from "react";
import { useAskMurshid } from "@/components/shell/ShellContext";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Sheet } from "@/components/ui/Sheet";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { getStop, getTown, offSeasonAlert } from "@/data/aldhafra";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { Crescent, StarField } from "./NightSky";
import { CopyCode } from "./ReturnAlertList";
import { STRINGS } from "./strings";

/** Number of nights in an inclusive ISO date window. */
function nightsIn(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) + 1;
}

type Props = {
  held: boolean;
  onHold: () => void;
  /** Announce a status message (aria-live in the screen). */
  announce: (msg: string) => void;
  /** The 40% return code, shown (copyable) once the pass is held. */
  code?: string;
};

export function OffSeasonCard({ held, onHold, announce, code }: Props) {
  const { t, tn, l, fmtDate, fmtPercent } = useT();
  const s = useStrings(STRINGS);
  const { openAsk } = useAskMurshid();
  const [open, setOpen] = useState(false);

  const a = offSeasonAlert;
  const start = fmtDate(a.window.start, { day: "numeric", month: "short" });
  const end = fmtDate(a.window.end);
  const windowText = t("passport.window", { start, end });
  const nights = tn("nights", nightsIn(a.window.start, a.window.end));
  const pct = fmtPercent(a.discountPct / 100);
  const stop = a.stop ? getStop(a.stop) : undefined;
  const place = [stop ? l(stop.name) : null, l(getTown(a.town).name)].filter(Boolean).join(" · ");
  const savedText = interpolate(s.passSaved, { start, end });

  const speech = `${t("passport.offSeasonLabel")}. ${l(a.title)}. ${l(a.body)}. ${s.offSeasonDates}: ${windowText}. ${s.offSeasonWhere}: ${place}.`;

  const confirm = () => {
    onHold();
    setOpen(false);
    announce(savedText);
  };

  return (
    <>
      <Card as="section" tone="dusk" padding="none" aria-labelledby="offseason-title" className="overflow-hidden">
        {/* sky */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{ backgroundImage: "radial-gradient(120% 95% at 85% 0%, var(--dusk-2) 0%, var(--dusk) 62%)" }}
        />
        <StarField className="absolute inset-0 size-full" />

        <div className="relative grid grid-cols-1 gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          {/* text column */}
          <div className="flex min-w-0 flex-col items-start">
            <div className="flex w-full items-start justify-between gap-4">
              <Badge tone="dark" icon={Moon}>
                {t("passport.offSeasonLabel")}
              </Badge>
              <SpeakButton text={speech} size="icon" tone="dark" />
            </div>

            <h2 id="offseason-title" className="mt-5 max-w-[30ch] text-2xl font-semibold text-glass-fg sm:text-[2rem]">
              {l(a.title)}
            </h2>
            <p className="mt-4 max-w-[56ch] text-glass-muted">{l(a.body)}</p>

            <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-4">
              <div className="flex items-start gap-3">
                <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0 text-glass-muted" />
                <div>
                  <dt className="text-sm text-glass-muted">{s.offSeasonDates}</dt>
                  <dd className="font-medium text-glass-fg">
                    {windowText} <span className="text-glass-muted">· {nights}</span>
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-glass-muted" />
                <div>
                  <dt className="text-sm text-glass-muted">{s.offSeasonWhere}</dt>
                  <dd className="font-medium text-glass-fg">{place}</dd>
                </div>
              </div>
            </dl>

            <div className="mt-10 flex w-full flex-wrap items-center gap-4">
              <AnimatePresence mode="wait" initial={false}>
                {held ? (
                  <motion.div
                    key="held"
                    className="flex flex-wrap items-center gap-4"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                  >
                    <p className="inline-flex items-center gap-2 font-medium text-glass-fg">
                      <CircleCheck aria-hidden className="size-5 shrink-0" />
                      {s.passSavedShort}
                    </p>
                    {code && <CopyCode code={code} tone="dark" />}
                    <Button variant="glass" icon={MessageCircle} className="border border-white/25" onClick={() => openAsk(s.askQuestion)}>
                      {s.planWithMurshid}
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div key="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
                    <Button variant="accent" size="lg" icon={Ticket} onClick={() => setOpen(true)}>
                      {l(a.cta)}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* moon + discount */}
          <div className="order-first flex items-center gap-6 lg:order-none lg:flex-col lg:items-end lg:justify-between lg:gap-8">
            <Crescent className="size-14 shrink-0 text-glass-fg sm:size-16" />
            <div className="flex flex-col lg:items-end">
              <Badge tone="dark" icon={Sparkles} className="mb-3 self-start lg:self-end">
                {t("passport.bortle", { n: a.bortle })}
              </Badge>
              <p className="tabular text-[3.5rem] font-semibold leading-none text-terracotta sm:text-[4.5rem] [html[data-contrast=high]_&]:text-glass-fg">
                {pct}
              </p>
              <p className="mt-2 text-sm text-glass-muted lg:text-end">{s.discountCaption}</p>
            </div>
          </div>
        </div>
      </Card>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={s.sheetTitle}
        description={interpolate(s.sheetBody, { pct, nights })}
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="accent" icon={Ticket} onClick={confirm}>
              {s.sheetConfirm}
            </Button>
          </>
        }
      >
        <ul className="flex flex-col gap-4">
          <li className="flex items-start gap-3">
            <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0 text-terracotta" />
            <span>
              <span className="block text-sm text-ink-muted">{s.offSeasonDates}</span>
              <span className="font-medium">
                {windowText} · {nights}
              </span>
            </span>
          </li>
          <li className="flex items-start gap-3">
            <MapPin aria-hidden className="mt-0.5 size-5 shrink-0 text-terracotta" />
            <span>
              <span className="block text-sm text-ink-muted">{s.offSeasonWhere}</span>
              <span className="font-medium">{place}</span>
            </span>
          </li>
          <li className="flex items-start gap-3">
            <Percent aria-hidden className="mt-0.5 size-5 shrink-0 text-terracotta" />
            <span className="font-medium">
              {/* EN: "40% off your return pass" · AR: "خصم 40٪ على تذكرة العودة" */}
              {s.discountCaption.startsWith("off") ? `${pct} ${s.discountCaption}` : `${t("passport.discount", { pct })} ${s.discountCaption}`}
            </span>
          </li>
        </ul>
        <p className="mt-6 text-sm text-ink-muted">{s.sheetNoPay}</p>
      </Sheet>
    </>
  );
}
