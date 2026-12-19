"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SaduBand } from "@/components/brand/SaduBand";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { useStrings } from "@/lib/i18n";
import { LANDING } from "./strings";

/** Closing band: quiet text columns, one per audience. */
export function AudienceBand() {
  const s = useStrings(LANDING);
  return (
    <section aria-labelledby="audience-title" className="mx-auto w-full max-w-[var(--content-max)] px-5 pb-20 sm:px-8 lg:px-10">
      <SaduBand variant="band" height={12} tone="ink" fade className="mb-10" />
      <h2 id="audience-title" className="sr-only">
        {s.audienceTitle}
      </h2>
      <Stagger inView className="grid gap-8 sm:grid-cols-2 sm:gap-10 xl:grid-cols-4">
        {s.audiences.map((a) => (
          <StaggerItem key={a.who} className="flex flex-col gap-2 xl:border-s xl:border-line xl:ps-6 xl:first:border-s-0 xl:first:ps-0">
            <h3 className="text-[1.125rem] font-medium">{a.who}</h3>
            <p className="text-[0.9375rem] leading-snug text-ink-muted">{a.body}</p>
            <p className="mt-1 flex flex-wrap gap-x-5">
              {a.links.map((x) => (
                <Link key={x.href} href={x.href} className="link inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium">
                  {x.label}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              ))}
            </p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
