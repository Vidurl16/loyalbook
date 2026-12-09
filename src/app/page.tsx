import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { brand } from "@/lib/brand";
import { Avatar } from "@/components/ui/Avatar";
import { Stars } from "@/components/ui/Stars";
import { formatFromPrice } from "@/lib/format";
import { compareCategories } from "@/lib/menu";
import { getSalonProfile, type SalonProfile } from "@/lib/salonProfile";
import { whatsappHref } from "@/lib/websiteSettings";

export const dynamic = "force-dynamic";

const SPA_ID = process.env.DEFAULT_SPA_ID ?? "";
const LOCATION_ID = process.env.DEFAULT_LOCATION_ID ?? "";

type CategorySummary = { name: string; count: number; prices: number[] };

/** The salon's own photos (from its price list), never stock. */
const SALON_PHOTOS = [
  { src: "/brand/salon-balayage.jpg", alt: "Soft balayage waves" },
  { src: "/brand/salon-sleek-bob.jpg", alt: "A sleek, glossy blunt bob" },
  { src: "/brand/salon-long-gloss.jpg", alt: "Long, smooth, glossy brunette hair" },
];

async function loadCategories(): Promise<CategorySummary[]> {
  const rows = await prisma.service.findMany({
    where: { spaId: SPA_ID, isActive: true },
    select: { category: true, price: true },
  });
  const byCategory = new Map<string, number[]>();
  for (const r of rows) byCategory.set(r.category, [...(byCategory.get(r.category) ?? []), r.price]);
  return Array.from(byCategory, ([name, prices]) => ({ name, count: prices.length, prices })).sort((a, b) =>
    compareCategories(a.name, b.name)
  );
}

async function loadTeam() {
  const staff = await prisma.staff.findMany({
    where: { spaId: SPA_ID },
    include: {
      user: { select: { name: true, image: true } },
      services: { include: { service: { select: { category: true } } } },
    },
    orderBy: { user: { name: "asc" } },
  });
  return staff.map((s) => ({
    id: s.id,
    name: s.user.name ?? "Therapist",
    image: s.user.image,
    color: s.color,
    bio: s.bio,
    specialities: Array.from(new Set(s.services.map((x) => x.service.category))).slice(0, 3),
  }));
}

async function loadReviews() {
  if (!LOCATION_ID) return [];
  return prisma.review.findMany({
    where: { locationId: LOCATION_ID, isPublished: true, consentToPublish: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    take: 3,
  });
}

export default async function HomePage() {
  const [categories, team, reviews, profile] = await Promise.all([loadCategories(), loadTeam(), loadReviews(), getSalonProfile()]);

  return (
    <main>
      <Hero profile={profile} />
      <Treatments categories={categories} />
      <Team team={team} />
      {reviews.length > 0 && <Reviews reviews={reviews} />}
      <MembersBand />
      <Visit profile={profile} />
    </main>
  );
}

function Hero({ profile }: { profile: SalonProfile }) {
  return (
    <section className="container-x grid gap-7 py-6 md:min-h-[calc(100dvh-64px)] md:grid-cols-2 md:items-center md:gap-10 md:py-16">
      <div className="order-2 md:order-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={brand.logoUrl} alt={profile.name} className="hero-in mb-6 h-auto w-[150px] md:mb-10 md:w-[240px]" style={{ "--i": 0 } as React.CSSProperties} />
        <p className="hero-in eyebrow mb-5" style={{ "--i": 1 } as React.CSSProperties}>{profile.address.split(",").slice(-2).join(" ·")}</p>
        <h1 className="hero-in display-xl whitespace-pre-line" style={{ "--i": 2 } as React.CSSProperties}>{profile.headline}</h1>
        <p className="hero-in mt-5 max-w-md text-[16px] leading-relaxed text-ink-soft md:mt-6" style={{ "--i": 3 } as React.CSSProperties}>{profile.intro}</p>
        <div className="hero-in mt-7 flex flex-col gap-3 sm:flex-row md:mt-9" style={{ "--i": 4 } as React.CSSProperties}>
          <Link href="/book" className="btn-primary">
            Book a treatment
          </Link>
          <Link href="/gallery" className="btn-outline">
            See the gallery
          </Link>
        </div>
        <p className="hero-in mt-7 text-[13px] text-muted" style={{ "--i": 5 } as React.CSSProperties}>
          Members earn points on every visit.{" "}
          <Link href="/signup" className="text-pink-dark underline-offset-4 hover:underline">
            Join free
          </Link>
        </p>
      </div>
      <div className="order-1 md:order-2">
        <div className="hero-image relative aspect-[5/4] overflow-hidden rounded-sm bg-shell md:aspect-[4/5]">
          <div className="parallax h-full w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={profile.heroImageUrl} alt={`Hair by ${profile.name}`} className="h-full w-full object-cover" />
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, action }: { eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-6">
      <div>
        <p data-reveal="fade" className="eyebrow mb-3 flex items-center gap-3">
          <span data-reveal="line" aria-hidden className="inline-block h-px w-8 bg-pink" />
          {eyebrow}
        </p>
        <h2 data-reveal className="display-lg">{title}</h2>
      </div>
      {action && (
        <div data-reveal="fade" data-reveal-delay="200">
          {action}
        </div>
      )}
    </div>
  );
}

function Treatments({ categories }: { categories: CategorySummary[] }) {
  if (categories.length === 0) return null;
  return (
    <section className="border-t border-hairline bg-shell">
      <div className="container-x py-16 md:py-24">
        <SectionHeading
          eyebrow="The menu"
          title="Every treatment, every price."
          action={
            <Link href="/book" className="btn-ghost hidden sm:inline-flex">
              Full menu →
            </Link>
          }
        />
        <div data-reveal-stagger className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link
              key={c.name}
              href={`/book?category=${encodeURIComponent(c.name)}`}
              className="card-interactive flex flex-col justify-between gap-6 p-5"
            >
              <span className="font-display text-[20px] leading-tight text-ink">{c.name}</span>
              <span className="flex flex-col gap-1 text-[11px] uppercase tracking-[0.18em]">
                <span className="text-ink-soft">{formatFromPrice(c.prices)}</span>
                <span className="text-muted">{c.count} treatments</span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Team({ team }: { team: Awaited<ReturnType<typeof loadTeam>> }) {
  if (team.length === 0) return null;
  return (
    <section id="team" className="container-x scroll-mt-20 py-16 md:py-24">
      <SectionHeading eyebrow="The team" title="Choose who looks after you." />
      <div data-reveal-stagger className="no-scrollbar -mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-4">
        {team.map((t) => (
          <article key={t.id} className="card flex w-[260px] shrink-0 snap-start flex-col p-6 md:w-auto">
            <Avatar name={t.name} imageUrl={t.image} color={t.color} size="lg" />
            <h3 className="mt-5 font-display text-[22px] text-ink">{t.name}</h3>
            {t.specialities.length > 0 && (
              <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-blush-deep">{t.specialities.join(" · ")}</p>
            )}
            {t.bio && <p className="mt-3 line-clamp-3 text-[14px] leading-relaxed text-ink-soft">{t.bio}</p>}
            <Link href={`/book?staff=${t.id}`} className="btn-ghost mt-auto pt-5 text-pink-dark hover:text-pink">
              Book with {t.name.split(" ")[0]} →
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function Reviews({ reviews }: { reviews: Awaited<ReturnType<typeof loadReviews>> }) {
  return (
    <section className="border-t border-hairline bg-shell">
      <div className="container-x py-16 md:py-24">
        <SectionHeading eyebrow="Kind words" title="What clients say." />
        <div data-reveal-stagger className="grid gap-4 md:grid-cols-3">
          {reviews.map((r) => (
            <figure key={r.id} className="card flex flex-col p-6">
              <Stars rating={r.rating} />
              <blockquote className="mt-4 font-display text-[19px] leading-snug text-ink">“{r.body}”</blockquote>
              <figcaption className="mt-auto pt-5 text-[11px] uppercase tracking-[0.18em] text-muted">
                {r.authorName}
                {r.serviceName ? ` · ${r.serviceName}` : ""}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function MembersBand() {
  return (
    <section className="container-x py-16 md:py-24">
      <div data-reveal="image" className="grid items-center gap-8 rounded-sm bg-ink px-7 py-12 text-paper md:grid-cols-[1.2fr_1fr] md:px-14 md:py-16">
        <div data-reveal data-reveal-delay="350">
          <p className="eyebrow mb-4 text-blush">Loyalty</p>
          <h2 className="font-display text-[clamp(28px,4vw,40px)] leading-[1.1]">
            Points on every visit.
            <br />
            Vouchers at the till.
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-paper/75">
            Join free, earn automatically when a treatment is completed, and turn points into a Rand-value voucher
            code to show in the salon. No app to download.
          </p>
        </div>
        <div data-reveal data-reveal-delay="500" className="flex flex-col gap-3 sm:flex-row md:justify-end">
          <Link href="/signup" className="btn border-paper bg-paper text-ink hover:bg-blush hover:border-blush">
            Join free
          </Link>
          <Link href="/account/rewards" className="btn border-paper/40 text-paper hover:border-paper">
            My rewards
          </Link>
        </div>
      </div>
    </section>
  );
}

function Visit({ profile }: { profile: SalonProfile }) {
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${profile.name} ${profile.address}`)}`;
  const suburb = profile.address.split(",").map((s) => s.trim()).filter(Boolean).at(-2) ?? profile.address;
  const wa = profile.whatsapp ? whatsappHref(profile.whatsapp) : null;
  return (
    <section className="border-t border-hairline">
      <div className="container-x grid gap-10 py-16 md:grid-cols-2 md:py-24">
        <div data-reveal>
          <p className="eyebrow mb-3 flex items-center gap-3">
            <span data-reveal="line" aria-hidden className="inline-block h-px w-8 bg-pink" />
            Visit
          </p>
          <h2 className="display-lg">Find us in {suburb}.</h2>
          <address className="mt-6 whitespace-pre-line text-[16px] not-italic leading-relaxed text-ink-soft">
            {profile.address}
            {profile.phone && (
              <>
                <br />
                <a href={`tel:${profile.phone.replace(/\s+/g, "")}`} className="hover:text-ink">
                  Call {profile.phone}
                </a>
              </>
            )}
            {wa && (
              <>
                <br />
                <a href={wa} target="_blank" rel="noreferrer" className="hover:text-ink">
                  WhatsApp {profile.whatsapp}
                </a>
              </>
            )}
          </address>
          {profile.hours && (
            <div className="mt-6">
              <p className="eyebrow mb-2">Hours</p>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{profile.hours}</p>
            </div>
          )}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a href={mapsHref} target="_blank" rel="noreferrer" className="btn-outline">
              Open in Maps
            </a>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="btn-outline">
                WhatsApp us
              </a>
            )}
            <Link href="/book" className="btn-primary">
              Book a treatment
            </Link>
          </div>
        </div>
        <figure className="self-center">
          <div className="grid grid-cols-3 gap-2 md:gap-3">
            {SALON_PHOTOS.map((photo, i) => (
              <div key={photo.src} className={`${i === 1 ? "md:translate-y-6" : ""}`}>
                <div data-reveal="image" className="photo-zoom aspect-[3/4] overflow-hidden rounded-sm bg-shell">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.alt} loading="lazy" className="h-full w-full object-cover" />
                </div>
              </div>
            ))}
          </div>
          <figcaption className="mt-4 text-[11px] uppercase tracking-[0.18em] text-muted md:mt-10">Recent work, done in the salon</figcaption>
        </figure>
      </div>
    </section>
  );
}
