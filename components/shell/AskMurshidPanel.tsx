"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CloudOff, RotateCcw, SendHorizontal, Sparkles, Square, SquarePen, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ASK_GREETING, ASK_SUGGESTIONS, cannedAnswer } from "@/components/shell/askMurshid";
import { useShell } from "@/components/shell/ShellContext";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { askStream, getAiHealth, invalidateAiHealth, isAbortError } from "@/lib/aiClient";
import type { AskMessage } from "@/lib/aiClient";
import { cn } from "@/lib/cn";
import type { Bilingual } from "@/lib/i18n";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";

/**
 * done      — finished AI answer (or the greeting)
 * streaming — AI answer arriving
 * stopped   — the visitor pressed Stop
 * cut       — stream broke after some text arrived
 * offline   — canned answer (AI not configured, or the request failed)
 */
type MsgState = "done" | "streaming" | "stopped" | "cut" | "offline";
type Msg = {
  id: string;
  role: "assistant" | "user";
  text: Bilingual | string;
  state: MsgState;
  /** Assistant: the question it answers (for retry). */
  question?: string;
  /** Offline answer caused by a failure (so "Try again" makes sense). */
  failed?: boolean;
  /** Type the text out (canned answers). */
  typed?: boolean;
};

const GREETING: Msg = { id: "greeting", role: "assistant", text: ASK_GREETING, state: "done", typed: true };
const HISTORY_LIMIT = 16;

/** Very light markdown → plain text: drop bold/heading markers, keep line breaks and "-" bullets. */
const tidy = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/^#{1,6}\s+/gm, "");

/** Types `text` out character by character. Visual only; the panel announces full text separately. */
function TypedText({ text, onDone }: { text: string; onDone?: () => void }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(reduced ? text.length : 0);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (reduced) {
      doneRef.current?.();
      return;
    }
    let i = 0;
    const step = Math.max(1, Math.round(text.length / 140));
    const id = window.setInterval(() => {
      i = Math.min(text.length, i + step);
      setN(i);
      if (i >= text.length) {
        window.clearInterval(id);
        doneRef.current?.();
      }
    }, 18);
    return () => window.clearInterval(id);
  }, [text, reduced]);

  return (
    <span aria-hidden>
      {text.slice(0, n)}
      {n < text.length && <Caret />}
    </span>
  );
}

function Caret() {
  return <span className="ms-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] animate-pulse bg-terracotta" />;
}

/**
 * "Ask Sanaa" assistant panel. Desktop: glass panel on the inline-end side,
 * just under the top bar. Phones: bottom sheet with a scrim.
 * Live answers stream from /api/ai/ask; when the AI is offline the original
 * canned replies are used, with a small notice.
 */
export function AskMurshidPanel() {
  const { askOpen, closeAsk, pendingQuestion, clearPendingQuestion } = useShell();
  const { t, l, isRTL, locale } = useT();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const counter = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const stickRef = useRef(true);

  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);
  const [typingId, setTypingId] = useState<string | null>("greeting");
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [announce, setAnnounce] = useState("");
  const [aiReady, setAiReady] = useState<boolean | null>(null);

  const text = (m: Msg) => (typeof m.text === "string" ? m.text : l(m.text));
  const update = (id: string, patch: Partial<Msg>) => setMessages((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));

  // Abort any stream when the shell unmounts.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Check the AI once the panel opens (cached for a minute in aiClient).
  useEffect(() => {
    if (!askOpen) return;
    let live = true;
    void getAiHealth().then((ok) => live && setAiReady(ok));
    return () => {
      live = false;
    };
  }, [askOpen]);

  const history = useCallback((): AskMessage[] => {
    const out: AskMessage[] = [];
    for (const m of messagesRef.current) {
      if (m.id === "greeting") continue;
      const s = typeof m.text === "string" ? m.text : m.text.en;
      if (m.role === "user") out.push({ role: "user", content: s });
      else if ((m.state === "done" || m.state === "stopped" || m.state === "cut") && s.trim()) out.push({ role: "assistant", content: s });
    }
    return out.slice(-HISTORY_LIMIT);
  }, []);

  const offlineAnswer = useCallback(
    (id: string, question: string, failed: boolean) => {
      const answer = cannedAnswer(question);
      setMessages((ms) => {
        const exists = ms.some((m) => m.id === id);
        const msg: Msg = { id, role: "assistant", text: answer, state: "offline", question, failed, typed: true };
        return exists ? ms.map((m) => (m.id === id ? msg : m)) : [...ms, msg];
      });
      setTypingId(id);
      setAnnounce(`${l(answer)} ${t("ask.offline")}`);
    },
    [l, t],
  );

  /** Ask `q`. With `retryId`, re-answer that assistant message instead of adding a new question. */
  const ask = useCallback(
    async (q: string, retryId?: string) => {
      const question = q.trim();
      if (!question) return;
      abortRef.current?.abort();
      abortRef.current = null;
      const n = ++counter.current;
      const id = retryId ?? `a${n}`;
      stickRef.current = true;

      if (retryId) {
        // Drop the failed answer so the history ends on the question again.
        setMessages((ms) => ms.filter((m) => m.id !== retryId));
        messagesRef.current = messagesRef.current.filter((m) => m.id !== retryId);
      } else {
        const user: Msg = { id: `u${n}`, role: "user", text: question, state: "done" };
        setMessages((ms) => [...ms, user]);
        messagesRef.current = [...messagesRef.current, user];
        setInput("");
      }
      setBusy(true);
      setAnnounce("");

      const ok = await getAiHealth(Boolean(retryId));
      if (n !== counter.current) return; // superseded (new question or new chat)
      setAiReady(ok);
      if (!ok) {
        await new Promise((r) => setTimeout(r, 450));
        if (n !== counter.current) return;
        offlineAnswer(id, question, Boolean(retryId));
        setBusy(false);
        return;
      }

      const ctrl = new AbortController();
      abortRef.current = ctrl;
      const hist = history();
      setMessages((ms) => [...ms, { id, role: "assistant", text: "", state: "streaming", question }]);

      let got = "";
      try {
        const full = await askStream(
          hist,
          locale,
          (s) => {
            got = s;
            update(id, { text: s });
          },
          ctrl.signal,
        );
        got = full;
        update(id, { text: full.trim() ? full : l(cannedAnswer(question)), state: full.trim() ? "done" : "offline" });
        setAnnounce(full);
      } catch (err) {
        if (isAbortError(err) || ctrl.signal.aborted) {
          update(id, { state: "stopped" });
          setAnnounce(got ? `${got} ${t("ask.stopped")}` : t("ask.stopped"));
        } else if (got.trim()) {
          update(id, { state: "cut" });
          setAnnounce(`${got} ${t("ask.interrupted")}`);
        } else {
          invalidateAiHealth();
          offlineAnswer(id, question, true);
        }
      } finally {
        // Only the current request may clear "busy" (a newer question may already be running).
        if (abortRef.current === ctrl) {
          abortRef.current = null;
          setBusy(false);
        }
      }
    },
    [history, l, locale, offlineAnswer, t],
  );

  const stop = () => abortRef.current?.abort();

  const newChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    counter.current++;
    setBusy(false);
    setMessages([GREETING]);
    messagesRef.current = [GREETING];
    setTypingId(null);
    setAnnounce("");
    setInput("");
    stickRef.current = true;
    inputRef.current?.focus({ preventScroll: true });
  };

  // Open: remember focus, focus the input, run a queued question.
  useEffect(() => {
    if (!askOpen) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAsk();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [askOpen, closeAsk]);

  useEffect(() => {
    if (askOpen && pendingQuestion) {
      clearPendingQuestion();
      void ask(pendingQuestion);
    }
  }, [askOpen, pendingQuestion, clearPendingQuestion, ask]);

  // Follow new text — unless the visitor scrolled up to read.
  const onScroll = () => {
    const el = listRef.current;
    if (el) stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  };
  useEffect(() => {
    const el = listRef.current;
    if (el && stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, busy, typingId]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    void ask(input);
  };

  const conversationStarted = messages.some((m) => m.role === "user");
  const lastId = messages[messages.length - 1]?.id;

  return (
    <AnimatePresence>
      {askOpen && (
        <>
          <motion.div
            key="ask-scrim"
            aria-hidden
            className="fixed inset-0 z-[44] bg-scrim lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAsk}
          />
          <motion.section
            key="ask-panel"
            data-ask-panel
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            initial={{ opacity: 0, x: isRTL ? -16 : 16, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.45, ease: EASE_OUT } }}
            exit={{ opacity: 0, x: isRTL ? -12 : 12, transition: { duration: 0.2 } }}
            className={cn(
              "glass-light fixed z-[45] flex flex-col overflow-hidden rounded-[var(--radius-panel)] shadow-float",
              "inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] max-h-[min(82dvh,46rem)]",
              "lg:inset-x-auto lg:end-4 lg:top-[calc(var(--bar-h)+0.25rem)] lg:bottom-4 lg:max-h-none lg:w-[25rem]",
            )}
          >
            {/* Header */}
            <div className="flex items-center gap-2 border-b border-line py-4 ps-5 pe-3">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-terracotta-soft text-terracotta">
                <Sparkles className="size-5" strokeWidth={1.8} />
              </span>
              <div className="ms-1 min-w-0 flex-1 leading-tight">
                <h2 id={titleId} className="text-lg font-semibold">
                  {t("ask.title")}
                </h2>
                <p className="mt-0.5 line-clamp-2 text-sm text-ink-muted">{aiReady === false ? t("ask.offline") : t("ask.disclaimer")}</p>
              </div>
              {conversationStarted && (
                <button
                  type="button"
                  onClick={newChat}
                  aria-label={t("ask.newChat")}
                  title={t("ask.newChat")}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
                >
                  <SquarePen aria-hidden className="size-[1.375rem]" />
                </button>
              )}
              <button
                type="button"
                onClick={closeAsk}
                aria-label={t("ask.closePanel")}
                className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
              >
                <X aria-hidden className="size-6" />
              </button>
            </div>

            {/* Conversation */}
            <div ref={listRef} onScroll={onScroll} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5">
              {messages.map((m) => {
                const s = m.state === "offline" || m.typed ? text(m) : tidy(text(m));
                if (m.role === "user") {
                  return (
                    <div key={m.id} className="max-w-[85%] self-end">
                      <p className="sr-only">{t("ask.you")}</p>
                      <div dir="auto" className="rounded-2xl rounded-ee-md bg-ink px-4 py-3 whitespace-pre-wrap text-sand">
                        {s}
                      </div>
                    </div>
                  );
                }
                const streaming = m.state === "streaming";
                const finished = !streaming && typingId !== m.id && s.trim().length > 0;
                return (
                  <div key={m.id} className="max-w-[92%] self-start">
                    <p className="mb-1.5 text-[0.8125rem] font-medium text-ink-muted">{t("ask.assistant")}</p>
                    {streaming && !s ? (
                      <div className="flex items-center gap-1.5 rounded-2xl rounded-ss-md bg-sand-deep/80 px-4 py-4" aria-label={t("ask.typing")} role="status">
                        {[0, 1, 2].map((i) => (
                          <motion.span
                            key={i}
                            className="size-2 rounded-full bg-ink-muted"
                            animate={{ opacity: [0.3, 1, 0.3] }}
                            transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div dir="auto" className="rounded-2xl rounded-ss-md bg-sand-deep/80 px-4 py-3 leading-relaxed whitespace-pre-wrap">
                        {typingId === m.id ? (
                          <TypedText key={`${m.id}-${s.length}`} text={s} onDone={() => setTypingId(null)} />
                        ) : (
                          <span aria-hidden>
                            {s}
                            {streaming && <Caret />}
                          </span>
                        )}
                        {!streaming && <span className="sr-only">{s}</span>}
                      </div>
                    )}

                    {(m.state === "offline" || m.state === "cut" || m.state === "stopped") && m.id !== "greeting" && (
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          {m.state === "offline" && <CloudOff aria-hidden className="size-4 shrink-0" />}
                          {m.state === "offline" ? t("ask.offline") : m.state === "cut" ? t("ask.interrupted") : t("ask.stopped")}
                        </span>
                        {(m.failed || m.state === "cut") && m.question && m.id === lastId && !busy && (
                          <button
                            type="button"
                            onClick={() => void ask(m.question!, m.id)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 font-medium text-ink underline-offset-4 hover:bg-sand-deep hover:underline"
                          >
                            <RotateCcw aria-hidden className="size-4" />
                            {t("ask.retryAi")}
                          </button>
                        )}
                      </div>
                    )}

                    {finished && <SpeakButton text={s} size="icon" className="mt-2" />}
                  </div>
                );
              })}
              {busy && !messages.some((m) => m.state === "streaming") && (
                <div className="flex items-center gap-1.5 self-start rounded-2xl bg-sand-deep/80 px-4 py-4" aria-label={t("ask.typing")} role="status">
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      className="size-2 rounded-full bg-ink-muted"
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </div>
              )}
              {/* Announced once per finished answer — not per token. */}
              <div aria-live="polite" aria-atomic="true" className="sr-only">
                {announce}
              </div>
            </div>

            {/* Suggestions + input */}
            <div className="border-t border-line px-5 pt-4 pb-5">
              {!conversationStarted && (
                <>
                  <p className="mb-2.5 text-sm font-medium text-ink-muted">{t("ask.suggestionsTitle")}</p>
                  <div className="mb-4 flex flex-col gap-2">
                    {ASK_SUGGESTIONS.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        disabled={busy}
                        onClick={() => void ask(l(s.question))}
                        className="flex min-h-11 items-center gap-3 rounded-2xl border border-line bg-card px-4 py-2.5 text-start text-[0.9375rem] transition-colors hover:border-line-strong hover:bg-sand-deep disabled:opacity-50"
                      >
                        <Sparkles aria-hidden className="size-4 shrink-0 text-terracotta" />
                        {l(s.question)}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <form onSubmit={onSubmit} className="flex items-center gap-2">
                <label htmlFor={`${titleId}-input`} className="sr-only">
                  {t("ask.inputLabel")}
                </label>
                <input
                  id={`${titleId}-input`}
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={t("ask.inputPlaceholder")}
                  autoComplete="off"
                  enterKeyHint="send"
                  maxLength={2000}
                  dir="auto"
                  className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-card px-5 text-base transition-colors focus-visible:border-ink"
                />
                {busy && messages.some((m) => m.state === "streaming") ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label={t("ask.stop")}
                    title={t("ask.stop")}
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-sand transition-[filter] hover:brightness-110"
                  >
                    <Square aria-hidden className="size-4" fill="currentColor" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label={t("ask.send")}
                    disabled={!input.trim() || busy}
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-terracotta text-on-terracotta transition-[filter,opacity] hover:brightness-95 disabled:opacity-45"
                  >
                    <SendHorizontal aria-hidden className="size-5 rtl:-scale-x-100" />
                  </button>
                )}
              </form>
            </div>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}
