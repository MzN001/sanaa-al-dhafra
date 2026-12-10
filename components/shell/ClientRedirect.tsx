"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useT } from "@/lib/i18n";

/**
 * Client-side redirect page — works in BOTH the server build and the static
 * mobile export (where next.config redirects and server redirect() don't run).
 * Keeps ?query and #hash. Renders a visible fallback link meanwhile.
 */
export function ClientRedirect({ to }: { to: string }) {
  const router = useRouter();
  const { t } = useT();
  useEffect(() => {
    router.replace(`${to}${window.location.search}${window.location.hash}`);
  }, [router, to]);
  return (
    <p className="py-16 text-center text-ink-muted">
      {t("pages.redirecting")}{" "}
      <a href={to} className="link">
        {to}
      </a>
    </p>
  );
}
