export const HUB_TABS = ["overview", "listings", "orders", "registrations", "analytics", "qr"] as const;
export type HubTab = (typeof HUB_TABS)[number];
export const isHubTab = (v: string | null | undefined): v is HubTab => !!v && (HUB_TABS as readonly string[]).includes(v);
