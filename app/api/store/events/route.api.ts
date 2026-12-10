import { corsHeaders, preflight } from "@/lib/ai/http";
import { currentVersion, onChange } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * GET → text/event-stream. Sends "event: version" with {"version":n} on
 * connect and on every change; a comment heartbeat every 20s. Also re-checks
 * the store file every 3s so writes from another process are noticed.
 */
export async function GET(req: Request) {
  const enc = new TextEncoder();
  let last = -1;
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (v: number) => {
        if (v === last) return;
        last = v;
        try {
          controller.enqueue(enc.encode(`event: version\ndata: {"version":${v}}\n\n`));
        } catch {
          cleanup();
        }
      };
      controller.enqueue(enc.encode("retry: 3000\n\n"));
      send((await currentVersion()).version);
      const off = onChange(send);
      const check = setInterval(() => {
        currentVersion().then((v) => send(v.version)).catch(() => undefined);
      }, 3000);
      const beat = setInterval(() => {
        try {
          controller.enqueue(enc.encode(": ping\n\n"));
        } catch {
          cleanup();
        }
      }, 20000);
      cleanup = () => {
        off();
        clearInterval(check);
        clearInterval(beat);
        try {
          controller.close();
        } catch {
          /* closed */
        }
      };
      req.signal.addEventListener("abort", () => cleanup(), { once: true });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      ...corsHeaders(req),
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
