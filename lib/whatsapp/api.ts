import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * WhatsApp Cloud API (Meta Graph API) helpers for the Sanaa listing bot.
 *
 * Env (Vercel → Settings → Environment Variables, never in the repo):
 *   WHATSAPP_TOKEN            permanent System User token
 *   WHATSAPP_PHONE_NUMBER_ID  the bot number's "Phone number ID"
 *   WHATSAPP_APP_SECRET       Meta app → App settings → Basic → App secret (signs webhooks)
 *   WHATSAPP_VERIFY_TOKEN     any password you choose; pasted again in Meta → Webhooks
 *   WHATSAPP_ALLOWED_NUMBERS  optional: comma-separated numbers (digits) the bot answers; others are ignored
 */

// WHATSAPP_API_BASE only for local testing against a mock server.
const GRAPH = `${process.env.WHATSAPP_API_BASE?.trim() || "https://graph.facebook.com"}/${process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v23.0"}`;
const env = (k: string) => process.env[k]?.trim() ?? "";

export function whatsappConfigured(): boolean {
  return !!(env("WHATSAPP_TOKEN") && env("WHATSAPP_PHONE_NUMBER_ID") && env("WHATSAPP_APP_SECRET") && env("WHATSAPP_VERIFY_TOKEN"));
}

export const verifyToken = () => env("WHATSAPP_VERIFY_TOKEN");

/** True when `from` may use the bot (WHATSAPP_ALLOWED_NUMBERS unset = everyone Meta delivers). */
export function isAllowedSender(from: string): boolean {
  const list = env("WHATSAPP_ALLOWED_NUMBERS")
    .split(",")
    .map((x) => x.replace(/\D/g, ""))
    .filter(Boolean);
  return list.length === 0 || list.includes(from.replace(/\D/g, ""));
}

/** Checks Meta's X-Hub-Signature-256 header against the raw request body. */
export function validSignature(rawBody: string, header: string | null): boolean {
  const secret = env("WHATSAPP_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"), "hex");
  const got = Buffer.from(header.slice(7), "hex");
  return got.length === expected.length && timingSafeEqual(got, expected);
}

/* ------------------------------------------------------------- sending */

/** WhatsApp's limits for interactive messages (characters). */
const LIMIT = { header: 60, body: 1024, footer: 60, button: 20, rowTitle: 24, rowDesc: 72, listButton: 20 } as const;
const cut = (s: string, n: number) => (Array.from(s).length <= n ? s : `${Array.from(s).slice(0, n - 1).join("")}…`);

export type Button = { id: string; title: string };
export type Row = { id: string; title: string; description?: string };
export type Frame = { header?: string; footer?: string };

async function send(to: string, payload: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${GRAPH}/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...payload }),
    cache: "no-store",
  });
  if (!res.ok) {
    // Log Meta's error code/title only: never the message text or the token.
    const err = (await res.json().catch(() => null)) as { error?: { code?: number; message?: string } } | null;
    console.warn(`[wa] send failed ${res.status} code=${err?.error?.code ?? "?"} ${err?.error?.message ?? ""}`);
  }
}

export function sendText(to: string, body: string, previewUrl = false) {
  return send(to, { type: "text", text: { body: cut(body, 4096), preview_url: previewUrl } });
}

/** Up to 3 reply buttons. */
export function sendButtons(to: string, body: string, buttons: Button[], frame: Frame = {}) {
  return send(to, {
    type: "interactive",
    interactive: {
      type: "button",
      ...(frame.header ? { header: { type: "text", text: cut(frame.header, LIMIT.header) } } : {}),
      body: { text: cut(body, LIMIT.body) },
      ...(frame.footer ? { footer: { text: cut(frame.footer, LIMIT.footer) } } : {}),
      action: { buttons: buttons.slice(0, 3).map((b) => ({ type: "reply", reply: { id: b.id, title: cut(b.title, LIMIT.button) } })) },
    },
  });
}

/** A tap list of up to 10 rows behind one button. */
export function sendList(to: string, body: string, button: string, rows: Row[], frame: Frame = {}) {
  return send(to, {
    type: "interactive",
    interactive: {
      type: "list",
      ...(frame.header ? { header: { type: "text", text: cut(frame.header, LIMIT.header) } } : {}),
      body: { text: cut(body, LIMIT.body) },
      ...(frame.footer ? { footer: { text: cut(frame.footer, LIMIT.footer) } } : {}),
      action: {
        button: cut(button, LIMIT.listButton),
        sections: [
          {
            title: cut(frame.header ?? "Sanaa", LIMIT.rowTitle),
            rows: rows.slice(0, 10).map((r) => ({
              id: r.id,
              title: cut(r.title, LIMIT.rowTitle),
              ...(r.description ? { description: cut(r.description, LIMIT.rowDesc) } : {}),
            })),
          },
        ],
      },
    },
  });
}

/** Marks the seller's message as read (blue ticks), so they know Sanaa saw it. */
export async function markRead(messageId: string): Promise<void> {
  await fetch(`${GRAPH}/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: messageId }),
    cache: "no-store",
  }).catch(() => undefined);
}

/* ------------------------------------------------------------- media */

const MEDIA_MAX = 4_000_000;

/** Downloads a photo the seller sent. Returns null when it is not a usable image. */
export async function downloadMedia(mediaId: string): Promise<{ mime: string; data: Buffer } | null> {
  const auth = { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}` };
  const meta = await fetch(`${GRAPH}/${encodeURIComponent(mediaId)}`, { headers: auth, cache: "no-store" });
  if (!meta.ok) return null;
  const info = (await meta.json()) as { url?: string; mime_type?: string; file_size?: number };
  const mime = (info.mime_type ?? "").split(";")[0].trim();
  if (!info.url || !["image/jpeg", "image/png", "image/webp"].includes(mime) || (info.file_size ?? 0) > MEDIA_MAX) return null;
  const file = await fetch(info.url, { headers: auth, cache: "no-store" });
  if (!file.ok) return null;
  const data = Buffer.from(await file.arrayBuffer());
  return data.length > MEDIA_MAX ? null : { mime, data };
}
