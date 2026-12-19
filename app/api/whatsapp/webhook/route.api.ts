import { after } from "next/server";
import { isAllowedSender, markRead, validSignature, verifyToken, whatsappConfigured } from "@/lib/whatsapp/api";
import { handleMessage, type Incoming } from "@/lib/whatsapp/flow";
import { firstDelivery } from "@/lib/whatsapp/session";

/**
 * WhatsApp webhook for the Sanaa listing bot (Meta → this server).
 *
 *   GET  ?hub.mode=subscribe&hub.verify_token=…&hub.challenge=…   Meta's one-time check
 *   POST  message events, signed with the app secret (X-Hub-Signature-256)
 *
 * Answers Meta with 200 straight away and handles the messages afterwards
 * (Meta retries anything slower). Setup steps: docs/WHATSAPP.md.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const token = verifyToken();
  if (sp.get("hub.mode") === "subscribe" && token && sp.get("hub.verify_token") === token) {
    return new Response(sp.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("forbidden", { status: 403 });
}

type WaMessage = {
  id: string;
  from: string;
  type: string;
  text?: { body?: string };
  image?: { id?: string };
  interactive?: { type?: string; button_reply?: { id?: string }; list_reply?: { id?: string } };
  button?: { payload?: string; text?: string };
};
type WaValue = { contacts?: Array<{ wa_id?: string; profile?: { name?: string } }>; messages?: WaMessage[] };
type WaBody = { object?: string; entry?: Array<{ changes?: Array<{ field?: string; value?: WaValue }> }> };

function toIncoming(m: WaMessage): Incoming {
  if (m.type === "text" && m.text?.body) return { type: "text", text: m.text.body };
  if (m.type === "interactive") {
    const id = m.interactive?.button_reply?.id ?? m.interactive?.list_reply?.id;
    if (id) return { type: "choice", id };
  }
  if (m.type === "button" && m.button?.text) return { type: "text", text: m.button.text };
  if (m.type === "image" && m.image?.id) return { type: "image", mediaId: m.image.id };
  return { type: "other" };
}

/** Messages from one seller are handled one at a time, in order (photos often arrive together). */
const g = globalThis as typeof globalThis & { __sanaaWaQueue?: Map<string, Promise<void>> };
const queues = (g.__sanaaWaQueue ??= new Map());

function enqueue(from: string, job: () => Promise<void>): Promise<void> {
  const prev = queues.get(from) ?? Promise.resolve();
  const run = prev.then(job, job).catch((e: unknown) => console.warn("[wa] handler failed", e instanceof Error ? `${e.name}: ${e.message}` : "unknown"));
  queues.set(from, run);
  void run.finally(() => {
    if (queues.get(from) === run) queues.delete(from);
  });
  return run;
}

export async function POST(req: Request) {
  if (!whatsappConfigured()) {
    console.warn("[wa] webhook called but WHATSAPP_* environment variables are not set");
    return new Response("not configured", { status: 503 });
  }
  const raw = await req.text();
  if (raw.length > 1_000_000 || !validSignature(raw, req.headers.get("x-hub-signature-256"))) {
    console.warn("[wa] rejected a POST: signature does not match WHATSAPP_APP_SECRET");
    return new Response("bad signature", { status: 401 });
  }

  let body: WaBody;
  try {
    body = JSON.parse(raw) as WaBody;
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const jobs: Array<() => Promise<void>> = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      const value = change.value ?? {};
      // Status updates (sent / delivered / read) carry no messages: nothing to do.
      for (const m of value.messages ?? []) {
        if (!m.from || !m.id) continue;
        const tail = `…${m.from.slice(-4)}`;
        if (!isAllowedSender(m.from)) {
          console.log(`[wa] ignored ${m.type ?? "message"} from ${tail}: not in WHATSAPP_ALLOWED_NUMBERS`);
          continue;
        }
        console.log(`[wa] ${m.type ?? "message"} from ${tail}`);
        const profileName = value.contacts?.find((c) => c.wa_id === m.from)?.profile?.name;
        jobs.push(() =>
          enqueue(m.from, async () => {
            if (!(await firstDelivery(m.id))) return;
            void markRead(m.id);
            await handleMessage(m.from, toIncoming(m), profileName);
          }),
        );
      }
    }
  }

  if (jobs.length) after(() => Promise.all(jobs.map((j) => j())).then(() => undefined));
  return new Response("ok", { status: 200 });
}
