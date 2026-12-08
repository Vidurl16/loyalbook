/**
 * The Viv-a-cious treatment menu, from the salon's own price lists:
 * `viv-a-cious.pdf` (15 pages; pages 8–9, the Soprano Ice laser packages, are retired at the
 * salon's request) and `Cutera Pricelist` (Nd:YAG laser hair removal, singles + packages).
 *
 * Durations come from the price list where it gives them; the rest are sensible defaults the
 * owner can adjust in the admin. Price 0 means "price on request".
 *
 * Bump MENU_VERSION whenever this list changes so the production sync applies it once.
 */
import type { MENU_CATEGORIES } from "../../src/lib/menu";

export const MENU_VERSION = "2026-12-08";

type Category = (typeof MENU_CATEGORIES)[number];

export type MenuItem = {
  name: string;
  category: Category;
  price: number;
  durationMins: number;
  priceFrom?: boolean;
  description?: string;
  bookableDays?: number[];
};

const WED = [3];
const TUE_TO_THU = [2, 3, 4];


function section(category: Category, items: Omit<MenuItem, "category">[]): MenuItem[] {
  return items.map((i) => ({ ...i, category }));
}

/** Cutera Xeo Nd:YAG: one bookable session per area, with the course prices in the description
 *  (the shared terms are in CATEGORY_NOTES). */
function laser(name: string, single: number, four: number, six: number, durationMins: number): Omit<MenuItem, "category"> {
  const r = (n: number) => `R${n.toLocaleString("en-ZA")}`;
  return {
    name,
    price: single,
    durationMins,
    description: `Course of 4 ${r(four)} · course of 6 ${r(six)}.`,
  };
}

export const VIVACIOUS_MENU: MenuItem[] = [
  ...section("Hair Colour", [
    { name: "Full Colour", price: 995, priceFrom: true, durationMins: 120, description: "Depending on length." },
    { name: "Full Head of Highlights", price: 1100, priceFrom: true, durationMins: 150 },
    { name: "Half Head of Highlights", price: 995, priceFrom: true, durationMins: 120 },
    { name: "Balayage", price: 950, priceFrom: true, durationMins: 180, description: "Hand-painted, soft, natural-looking colour." },
    { name: "Per Foil", price: 100, priceFrom: true, durationMins: 15, description: "Individual foils for a few targeted highlights." },
    { name: "Dry & Iron (after colour)", price: 100, priceFrom: true, durationMins: 30, description: "Finish after a colour service." },
    { name: "Roots", price: 495, priceFrom: true, durationMins: 90, description: "Regrowth colour. Includes a blow-wave." },
    { name: "Hairline", price: 350, priceFrom: true, durationMins: 60, description: "Hairline touch-up colour. Includes a blow-wave." },
    { name: "Toner", price: 450, priceFrom: true, durationMins: 45, description: "Neutralise brassiness and refresh your tone." },
    { name: "Glossing", price: 495, priceFrom: true, durationMins: 45, description: "High-shine gloss for colour that looks freshly done." },
  ]),

  ...section("Hair Styling", [
    { name: "Wash, Dry & Iron", price: 200, priceFrom: true, durationMins: 45 },
    { name: "Wash, Blow-wave & Iron", price: 300, priceFrom: true, durationMins: 60 },
    { name: "Brush Curls (Curly Blow-wave)", price: 400, durationMins: 60 },
    { name: "Curls", price: 350, priceFrom: true, durationMins: 45 },
    { name: "Wash & Set Contract (3 + 1 free)", price: 750, priceFrom: true, durationMins: 45, description: "Book four wash-and-sets, pay for three." },
    { name: "Hair Extensions (clip-in, tape-in, sew-in)", price: 0, durationMins: 60, description: "Clip-in, tape-in and sew-in extensions. Book a consultation for a quote." },
  ]),

  ...section("Hair Treatments", [
    { name: "Sweet Treatment", price: 950, priceFrom: true, durationMins: 180, description: "Smoothing treatment for frizz-free, manageable hair." },
    { name: "Microkeratin", price: 1500, priceFrom: true, durationMins: 180, description: "Keratin smoothing for long-lasting softness and shine." },
    { name: "Japanese Silk", price: 1100, priceFrom: true, durationMins: 180, description: "Silky, straight, glossy results." },
    { name: "Hair Botox", price: 1100, priceFrom: true, durationMins: 120, description: "Deep reconstruction that fills damaged strands and restores shine." },
    { name: "QiQi", price: 3500, priceFrom: true, durationMins: 240, description: "QiQi hair-straightening system for long-lasting, low-maintenance hair." },
    { name: "Wella Basic Basin Treatment", price: 250, priceFrom: true, durationMins: 30 },
    { name: "Wella Ampoule", price: 350, priceFrom: true, durationMins: 30 },
    { name: "Wella Intensive Treatment", price: 400, priceFrom: true, durationMins: 45 },
    { name: "Wella Emulsion Treatment", price: 400, priceFrom: true, durationMins: 45 },
    { name: "WellaPlex Treatment", price: 350, priceFrom: true, durationMins: 45, description: "Bond-building treatment that protects and repairs." },
  ]),

  ...section("Cuts", [
    { name: "Wash, Cut & Set", price: 350, priceFrom: true, durationMins: 60 },
    { name: "Cut Only", price: 175, priceFrom: true, durationMins: 30 },
    { name: "Add-on Cut", price: 200, priceFrom: true, durationMins: 30, description: "A cut added to another hair service." },
    { name: "Gents Cut", price: 200, priceFrom: true, durationMins: 30 },
    { name: "Girls Cut (12 & under)", price: 150, priceFrom: true, durationMins: 30 },
    { name: "Boys Cut (12 & under)", price: 95, priceFrom: true, durationMins: 30 },
    { name: "Baby Cut", price: 75, priceFrom: true, durationMins: 20 },
  ]),

  ...section("Bridal & Make-up", [
    { name: "Bridal Make-up", price: 850, priceFrom: true, durationMins: 90 },
    { name: "Make-up Trial", price: 450, durationMins: 60, bookableDays: TUE_TO_THU, description: "Try your look before the big day." },
    { name: "Full Glam Make-up", price: 650, priceFrom: true, durationMins: 60 },
    { name: "Soft Glam Make-up", price: 550, priceFrom: true, durationMins: 60 },
    { name: "Add-on Strip Lashes", price: 200, durationMins: 15 },
    { name: "Add-on Cluster Lashes", price: 300, durationMins: 30 },
    { name: "Bridal Hair", price: 750, priceFrom: true, durationMins: 90 },
    { name: "Hollywood Waves", price: 400, priceFrom: true, durationMins: 60 },
    { name: "Upstyle", price: 350, durationMins: 60 },
    { name: "Spiral Curls", price: 350, priceFrom: true, durationMins: 60 },
    { name: "Dressing", price: 300, durationMins: 30, description: "Help getting dressed in traditional or bridal wear." },
  ]),

  ...section("Nails", [
    { name: "Gelish Dip Overlay (full colour)", price: 400, durationMins: 60 },
    { name: "Gelish Dip French Overlay", price: 420, durationMins: 75 },
    { name: "Gelish Dip Tips (full colour)", price: 450, durationMins: 90 },
    { name: "Gelish Dip Tips (French)", price: 480, durationMins: 90 },
    { name: "Gelish Dip Fill", price: 360, durationMins: 60 },
    { name: "Gelish Dip Designer Nails", price: 500, durationMins: 90 },
    { name: "Gelish Dip Soak Off", price: 100, durationMins: 30 },
    { name: "Acrylic Overlay (full colour)", price: 420, durationMins: 75 },
    { name: "Acrylic Overlay (ombré)", price: 450, durationMins: 75 },
    { name: "Acrylic French Overlay", price: 450, durationMins: 75 },
    { name: "Acrylic Tips (full colour)", price: 450, durationMins: 90 },
    { name: "Acrylic Tips (French)", price: 480, durationMins: 90 },
    { name: "Acrylic Tips (ombré)", price: 495, durationMins: 90 },
    { name: "Acrylic Designer Nails", price: 550, durationMins: 120 },
    { name: "Acrylic Soak Off", price: 150, durationMins: 45 },
    { name: "Soft Gel Tips + Gelish", price: 450, durationMins: 90 },
    { name: "Soft Gel Tips + Gelish with Back Fill", price: 350, durationMins: 75 },
    { name: "Gel Hands (Lola Lee)", price: 300, durationMins: 45 },
    { name: "Gel Feet (Lola Lee)", price: 250, durationMins: 45 },
    { name: "Gel Hands & Feet Combo (Lola Lee)", price: 500, durationMins: 90 },
    { name: "Gel Soak Off", price: 80, durationMins: 30 },
    { name: "Nail Repair", price: 50, durationMins: 15, description: "Per nail." },
    { name: "Nail Art", price: 40, durationMins: 10, description: "Per nail." },
  ]),

  ...section("Hands & Feet", [
    { name: "Spa Manicure", price: 220, durationMins: 40 },
    { name: "Express Pedicure", price: 280, durationMins: 45 },
    { name: "Deluxe Pedicure", price: 350, durationMins: 60 },
    { name: "Add-on Gel Toes", price: 200, durationMins: 30 },
    { name: "Foot Peel", price: 380, durationMins: 30 },
    { name: "Buff & Paint (hands)", price: 120, durationMins: 30 },
    { name: "Buff & Paint (feet)", price: 110, durationMins: 30 },
  ]),

  ...section("Brows & Lashes", [
    { name: "Brow Mapping", price: 100, durationMins: 20 },
    { name: "Eyebrow Tint", price: 100, durationMins: 15 },
    { name: "Eyelash Tint", price: 110, durationMins: 20 },
    { name: "Brow Dye", price: 150, durationMins: 20 },
    { name: "Lash Dye", price: 200, durationMins: 30 },
    { name: "Brow Lamination + Dye", price: 450, durationMins: 60 },
    { name: "Lash Lift + Dye", price: 400, durationMins: 60 },
    { name: "Classic Lashes: Full Set", price: 600, durationMins: 120 },
    { name: "Classic Lashes: 2-Week Fill", price: 350, durationMins: 60 },
    { name: "Classic Lashes: 3-Week Fill", price: 410, durationMins: 75 },
    { name: "Volume Lashes: Full Set", price: 650, durationMins: 150 },
    { name: "Volume Lashes: 2-Week Fill", price: 390, durationMins: 75 },
    { name: "Volume Lashes: 3-Week Fill", price: 450, durationMins: 90 },
    { name: "Lash Soak Off", price: 150, durationMins: 30 },
  ]),

  ...section("Waxing", [
    ...(
      [
        ["Midbrow", 50, 10], ["Eyebrow", 100, 15], ["Upper Lip", 50, 10], ["Lower Lip", 50, 10], ["Chin", 50, 10],
        ["Full Face", 200, 30], ["Sides of Face", 70, 15], ["Ear", 70, 10], ["Nose", 70, 10], ["Neck", 80, 15],
        ["Underarm", 100, 15], ["Half Arm", 120, 20], ["Full Arm", 210, 30], ["Nipple", 70, 10], ["Umbilical", 70, 10],
        ["Chest", 300, 30], ["Tummy", 300, 20], ["Back", 300, 30], ["Bikini", 220, 20], ["Brazilian", 290, 30],
        ["Hollywood", 320, 40], ["½ Leg", 180, 30], ["¾ Leg", 200, 40], ["Full Leg", 250, 45],
      ] as const
    ).map(([area, price, durationMins]) => ({
      name: `${area} Wax`,
      price,
      durationMins,
    })),
  ]),

  ...section("Permanent Make-up & Tattoo", [
    { name: "Powder Brows", price: 1500, durationMins: 150 },
    { name: "Microblading", price: 1500, durationMins: 150 },
    { name: "Ombré Brows", price: 1700, durationMins: 150 },
    { name: "Powder Brows Touch-up", price: 750, durationMins: 90 },
    { name: "Microblading Touch-up", price: 750, durationMins: 90 },
    { name: "Ombré Brows Touch-up", price: 950, durationMins: 90 },
    { name: "Eyeliner (top)", price: 950, durationMins: 120 },
    { name: "Eyeliner (bottom)", price: 950, durationMins: 120 },
    { name: "Lip Blush", price: 1750, durationMins: 150 },
    { name: "Lip Line", price: 1000, durationMins: 120 },
    { name: "Tattoo Application & Removal", price: 0, durationMins: 60, description: "Call or WhatsApp us for pricing." },
  ]),

  ...section("Facials & Peels", [
    { name: "Microneedling", price: 1000, durationMins: 60 },
    { name: "Dermaplaning", price: 380, durationMins: 45, description: "Gently removes dead skin and fine vellus hair for smoother, brighter skin." },
    { name: "Lamelle Essentials Hydrating & Calming Facial", price: 675, durationMins: 60, description: "For dry and sensitive skin." },
    { name: "Lamelle Essentials Age Prevention Treatment", price: 675, durationMins: 60, description: "For ageing skin." },
    { name: "Lamelle Professional Lactifirm Peel", price: 730, durationMins: 60, description: "For ageing skin." },
    { name: "Lamelle Rice Bran AO Peel", price: 680, durationMins: 30 },
    { name: "Lamelle Professional Alpha Peel 20", price: 695, durationMins: 60 },
    { name: "Lamelle Retistore & Resistore Plus", price: 1290, priceFrom: true, durationMins: 20, description: "R1,290 – R1,530." },
    { name: "Lamelle Microneedling (anti-ageing / scar)", price: 1250, priceFrom: true, durationMins: 90, description: "80 – 90 minutes. R1,250 – R1,500." },
    { name: "Lamelle Professional Beta Peel", price: 780, durationMins: 60, description: "For hyperpigmentation. 30 – 60 minutes." },
    { name: "Lamelle Retinol (add-on)", price: 187, durationMins: 15, description: "Added to a hyperpigmentation treatment." },
    { name: "Lamelle Essentials Deep Cleanse or Purifying Treatment", price: 675, durationMins: 60, description: "For problematic, acne-prone skin." },
    { name: "Lamelle Professional Beta Plus Peel", price: 675, durationMins: 60, description: "For problematic, acne-prone skin. 30 – 60 minutes." },
  ]),

  ...section(
    "DermaClear Facials",
    (
      [
        ["Normal Skin", 780, 40], ["Acne / Oily Skin", 700, 40], ["Sensitive Skin", 800, 40], ["Dry Skin", 700, 40],
        ["T-zone Intense", 500, 25], ["Neck", 500, 25], ["Décolleté", 550, 25],
        ["Face & Neck Combo", 1000, 50], ["Face, Neck & Décolleté", 1250, 60],
      ] as const
    ).map(([area, price, durationMins]) => ({
      name: `DermaClear: ${area}`,
      price,
      durationMins,
    }))
  ),

  ...section("Harmony XL Pro", [
    ...(
      [
        ["Lip Plumping", 500, 30], ["Full Face", 1600, 60], ["Half Face", 1200, 45], ["Eyes / Mouth", 700, 30],
        ["Neck", 1000, 45], ["Hands", 1000, 45], ["Chest / Décolleté", 1300, 45], ["Full Face + Neck", 2150, 75],
        ["Full Face, Neck & Décolleté", 2700, 90], ["Pigmentation & Rejuvenation", 1200, 45],
      ] as const
    ).map(([area, price, durationMins]) => ({
      name: `ClearLift: ${area}`,
      price,
      durationMins,
    })),
    ...(
      [
        ["Full Face", 950, 45], ["Half Face", 650, 30], ["Back", 1650, 60], ["Acne + Rejuvenation Combo", 1200, 60],
        ["Skin Tag Removal", 100, 15],
      ] as const
    ).map(([area, price, durationMins]) => ({
      name: `ClearSkin: ${area}`,
      price,
      durationMins,
    })),
  ]),

  ...section("Laser Hair Removal", [
    laser("Upper Lip", 360, 1296, 1944, 15),
    laser("Chin & Lower Lip", 360, 1296, 1944, 15),
    laser("Nose", 204, 735, 1112, 15),
    laser("Side Burns", 450, 1620, 2430, 15),
    laser("Half Face", 960, 3456, 5184, 30),
    laser("Full Face", 1170, 4212, 6318, 30),
    laser("Neck Front", 420, 1512, 2268, 15),
    laser("Underarm", 600, 2160, 3240, 15),
    laser("Half Arm Upper", 750, 2700, 4050, 30),
    laser("Half Arm Lower", 750, 2700, 4050, 30),
    laser("Full Arm", 1200, 4320, 6480, 45),
    laser("Chest", 780, 2808, 4212, 30),
    laser("Stomach", 780, 2808, 4212, 30),
    laser("Nipple", 300, 1080, 1620, 15),
    laser("Umbilical", 300, 1080, 1620, 15),
    laser("Upper Back", 1200, 4320, 6480, 45),
    laser("Lower Back", 1200, 4320, 6480, 45),
    laser("Bikini Panty Line", 660, 2376, 3564, 20),
    laser("Extended Bikini", 900, 3240, 4860, 30),
    laser("Hollywood", 1080, 3888, 5832, 30),
    laser("Buttock", 900, 3240, 4860, 30),
    laser("Half Leg Upper", 1188, 4278, 6415, 45),
    laser("Half Leg Lower", 1188, 4278, 6415, 45),
    laser("Full Leg", 1920, 6912, 10365, 60),
  ]),

  ...section(
    "Body Contouring",
    (
      [
        ["Full Face", 1300, 20], ["Full Face including Neck", 1500, 30], ["Bra Bulge", 1300, 30], ["Love Handles", 1300, 30],
        ["Abdomen (standard)", 1000, 30], ["Abdomen (large)", 1300, 45], ["Navel / C-section Fat Pocket", 800, 20],
        ["Arms", 1500, 30], ["Buttocks", 1500, 45], ["Thighs: Front & Inner", 1500, 45], ["Thighs: Back & Outer", 1500, 45],
        ["Calves", 1000, 30],
      ] as const
    ).map(([area, price, durationMins]) => ({ name: `Contouring: ${area}`, price, durationMins }))
  ),

  ...section("Massage", [
    { name: "Indian Head Massage", price: 300, durationMins: 30 },
    { name: "Swedish / Aromatherapy Back & Neck Massage", price: 350, durationMins: 30 },
    { name: "Swedish Full Body Massage", price: 600, durationMins: 60 },
    { name: "Foot Massage with Exfoliation", price: 300, durationMins: 30 },
    { name: "Pregnancy Massage: Full Body", price: 650, durationMins: 60 },
    { name: "Pregnancy Massage: Back", price: 400, durationMins: 30 },
  ]),

  ...section("Spa Hydrobar", [
    ...(
      [
        ["Signature", 450, 800, 45, "Halo water head spa, shampoo & conditioner, head massage, scalp stimulation & steam, basic dry-off."],
        ["Deluxe", 850, 1600, 90, "Halo water head spa, shampoo & conditioner, express Lamelle facial, scalp stimulation & steam, basic dry-off."],
        ["Prestige", 1200, 2200, 120, "Halo water head spa, shampoo & conditioner, Indian head & neck massage, DermaClear treatment, scalp stimulation & steam, foot soak, scrub & massage, basic dry-off."],
      ] as const
    ).flatMap(([tier, single, couple, durationMins, includes]) => [
      { name: `Hydrobar ${tier} (single)`, price: single, durationMins, description: includes },
      { name: `Hydrobar ${tier} (couple)`, price: couple, durationMins, description: `For two. ${includes}` },
    ]),
    { name: "Hydrobar Extra: Swedish Back Massage", price: 250, durationMins: 30 },
    { name: "Hydrobar Extra: Gel Toes", price: 200, durationMins: 30 },
    { name: "Hydrobar Extra: Foot Peel", price: 300, durationMins: 30 },
    { name: "Hydrobar Extra: Blow-wave Set", price: 185, durationMins: 30 },
  ]),

  ...section("Pensioners' Wednesday", [
    { name: "Pensioners: Clip & File + Buff & Paint", price: 80, durationMins: 30, bookableDays: WED, description: "Hands or feet." },
    { name: "Pensioners: Wash, Cut & Set", price: 200, durationMins: 60, bookableDays: WED },
    { name: "Pensioners: Wash, Cut & Finger Dry", price: 150, durationMins: 45, bookableDays: WED },
  ]),
];
