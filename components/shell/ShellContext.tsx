"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

type ShellState = {
  askOpen: boolean;
  /** Question queued for the Ask Sanaa panel (consumed on open). */
  pendingQuestion: string | null;
  openAsk: (question?: string) => void;
  closeAsk: () => void;
  clearPendingQuestion: () => void;
};

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: ReactNode }) {
  const [askOpen, setAskOpen] = useState(false);
  const [pendingQuestion, setPending] = useState<string | null>(null);

  const openAsk = useCallback((question?: string) => {
    if (question) setPending(question);
    setAskOpen(true);
  }, []);
  const closeAsk = useCallback(() => setAskOpen(false), []);
  const clearPendingQuestion = useCallback(() => setPending(null), []);

  const value = useMemo(
    () => ({ askOpen, pendingQuestion, openAsk, closeAsk, clearPendingQuestion }),
    [askOpen, pendingQuestion, openAsk, closeAsk, clearPendingQuestion],
  );
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

function useShell(): ShellState {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error("useShell must be used inside <AppShell>");
  return ctx;
}

/**
 * Open the Ask Sanaa panel from any screen, optionally with a question:
 *   const { openAsk } = useAskMurshid(); openAsk("Sedan-friendly day in Liwa?")
 */
export function useAskMurshid() {
  const { askOpen, openAsk, closeAsk } = useShell();
  return { open: askOpen, openAsk, closeAsk };
}

/** Internal to the shell. */
export { useShell };

/** Preferred name (brand is now Sanaa): same as useAskMurshid(). */
export const useAskSanaa = useAskMurshid;
