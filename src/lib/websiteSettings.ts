/** Owner-editable website copy, stored in Spa.settings.website. Pure helpers, safe for the browser. */
export type WebsiteSettings = {
  headline: string;
  intro: string;
  phone: string;
  /** WhatsApp number as clients would type it; shown as a "WhatsApp us" link. */
  whatsapp: string;
  hours: string;
  heroImageUrl: string;
  instagram: string;
};

export const WEBSITE_DEFAULTS: WebsiteSettings = {
  headline: "Where beauty\ncomes alive.",
  intro:
    "Hair, nails, skin, lashes, laser and spa treatments in Durban North, by a team who know your name. Browse the full menu with prices, choose a time, and earn points on every visit.",
  phone: "031 564 9251",
  whatsapp: "068 194 2131",
  hours: "",
  heroImageUrl: "/brand/salon-long-gloss.jpg",
  instagram: "",
};

export function websiteFromSettings(settings: unknown): WebsiteSettings {
  const raw = ((settings as { website?: Partial<WebsiteSettings> } | null)?.website ?? {}) as Partial<WebsiteSettings>;
  const picked = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === "string" && v.trim() !== ""));
  return { ...WEBSITE_DEFAULTS, ...picked };
}

/** wa.me link for a South African number: "068 194 2131" → https://wa.me/27681942131 */
export function whatsappHref(number: string) {
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  const intl = digits.startsWith("0") ? `27${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}
