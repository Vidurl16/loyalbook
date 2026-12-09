# LoyalBook — salon booking + loyalty platform

One codebase, deployed once per salon (Viv-a-cious, Perfect 10, …). Each deployment
has its **own database** and its own branding via `NEXT_PUBLIC_BRAND_*` env vars
(`src/lib/brand.ts`; defaults are Viv-a-cious). See `DEPLOY.md` for env vars.

Client docs for Viv-a-cious live in the repo root: `Vivacious-Website-Proposal-October-2026.pdf`
(what was promised) and `Vivacious-Owners-Guide-December-2026.pdf` (how the owner runs it, step by
step with screenshots; supersedes the October guide). Behaviour should match those documents. The
guide is built from `docs/owner-guide/guide.html` with `node docs/owner-guide/render.cjs`; update it
(and its `shots/`) when admin screens change.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · tRPC v11 · Prisma 7 + Postgres ·
NextAuth v4 (credentials + Google) · Tailwind v4 · Vercel (Blob for images, cron for win-back) ·
Resend for email · Vitest.

## Layout

- `src/app/` — client pages (`/`, `/book`, `/gallery`, `/account`, `/mystery-shopper`) and the
  admin panel under `/dashboard` (owner + staff; `dashboard/layout.tsx` gates it).
- `src/server/routers/` — tRPC routers. `ownerProcedure` for owner-only data (mystery shopper
  identities), `adminProcedure` for owner + staff, `protectedProcedure` for signed-in clients.
- `src/server/booking.ts` — `bookSlot`, the one place a booking is validated and made (client's own booking and
  the salon's "+ New booking" for a client). `src/server/bookingEmails.ts` sends the confirmation email.
- `src/lib/points.ts` — all points maths (earning and voucher value). Use it; don't inline formulas.
- `src/lib/format.ts` — `formatRand`, and `formatPrice` for treatment prices (0 = "Price on request").
- `prisma/` — schema, migrations (`prisma migrate deploy` runs on build), `seed.ts`.
- `prisma/data/vivacious-menu.ts` — the Viv-a-cious price list; synced once per `MENU_VERSION` on production builds (see `DEPLOY.md`).
- Root `*.ts` scripts: `create-admin.ts`, `seed-therapists.ts` (sample data, dev only), and older
  Perfect 10 one-off data scripts.

## Viv-a-cious design

Light and feminine: white/blush ground (`#faf6f5`, borders `#efdcd8`), ink `#232122`, hot pink
`#fe329c` / `#d41d7f` used sparingly for emphasis, `rounded-sm`, display font for headings.
Admin pages follow `src/app/dashboard/settings/page.tsx` (dark sidebar, white `Section` cards).

## Working

- Local: Postgres, `.env` from `.env.example`, `npx prisma migrate deploy`, then
  `node node_modules/.bin/jiti prisma/seed.ts`, `seed-therapists.ts`, `create-admin.ts`.
- Checks: `npx tsc --noEmit`, `npm test`, `npx eslint src`.
- Branch from `main`; never push to `main` directly.
