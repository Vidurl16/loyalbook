# Deployment & Environment

Each salon (Perfect 10, Vivacious, +1) runs the **same codebase** as its own
Vercel project with its **own database** and branding env. Clone by creating a
new Vercel project from this repo and setting the env vars below.

## Required environment variables

| Var | Purpose |
|-----|---------|
| `DATABASE_URL` | Postgres connection string (Neon or Supabase). Per-salon, unique. To share one server between salons, append `?schema=<salon>`; migrations and the app both honour it. |
| `NEXTAUTH_URL` | Deployment URL (e.g. `https://perfect10.co.za`). |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32`. |
| `DEFAULT_SPA_ID` | Seeded Spa id for this salon (server-side tenant). |
| `DEFAULT_LOCATION_ID` | Seeded Location id (server-side tenant). |
| `NEXT_PUBLIC_SPA_ID` | Same Spa id, exposed to the client. |
| `NEXT_PUBLIC_LOCATION_ID` | Same Location id, exposed to the client. |

## Image uploads (Vercel Blob)

| Var | Purpose |
|-----|---------|
| `BLOB_READ_WRITE_TOKEN` | Set automatically when a Blob store is connected to the project (`vercel blob create-store <name>`). |

Admins upload straight from the browser to Blob via `/api/media/upload`;
photos are resized client-side before upload.

## Email (Resend)

| Var | Purpose |
|-----|---------|
| `RESEND_API_KEY` | Enables OTP, campaigns and win-back. Without it, emails are logged not sent (dev). |
| `EMAIL_FROM` | Verified sender, e.g. `Perfect 10 <hello@perfect10.co.za>`. |
| `CRON_SECRET` | Bearer secret protecting `/api/cron/winback`. |
| `WINBACK_DAYS` | Inactivity threshold, default `60`. |

The win-back cron is scheduled weekly in `vercel.json`.

## Auth providers (optional)

| Var | Purpose |
|-----|---------|
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Enables "Continue with Google". |

## Branding (per salon)

| Var | Default (Viv-a-cious; the Perfect 10 deployment sets all of these) |
|-----|---------|
| `NEXT_PUBLIC_BRAND_NAME` | `Viv-a-cious` |
| `NEXT_PUBLIC_BRAND_ACCENT` | `#fe329c` |
| `NEXT_PUBLIC_BRAND_ACCENT_DARK` | `#d41d7f` |
| `NEXT_PUBLIC_BRAND_BG` | `#ffffff` |
| `NEXT_PUBLIC_BRAND_LOGO` | `/brand/vivacious-logo.png` |
| `NEXT_PUBLIC_BRAND_TAGLINE` | `Hair & Beauty` |

## First deploy

1. Create the Supabase project and copy `DATABASE_URL`.
2. Set all env vars in Vercel.
3. `vercel.json` build runs `prisma migrate deploy` automatically.
   Migrations use a direct database connection: `DIRECT_URL` if set, otherwise the Neon URL
   without `-pooler` (`prisma.config.ts`). Through the pooler, Postgres advisory locks can stick
   and every build fails with P1002, so the build also sets `PRISMA_SCHEMA_DISABLE_ADVISORY_LOCK=1`.
   Production builds run one at a time, so the lock isn't needed there.
4. Seed the salon's Spa/Location/services, then set the `*_SPA_ID` / `*_LOCATION_ID` vars.

## Viv-a-cious treatment menu

The price list lives in `prisma/data/vivacious-menu.ts`. Each Vercel **production** build of the
Viv-a-cious deployment runs `scripts/sync-vivacious-menu.ts` after migrations. It applies the menu
once per `MENU_VERSION`, then does nothing, so the owner's edits in Dashboard → Treatments are kept.
It never runs for other brands or preview builds. To publish a revised price list, edit the file and
bump `MENU_VERSION`. Run it against a local database with `npm run menu:sync`.

Opening hours are set in Dashboard → Settings → Opening hours. Treatments nobody is trained for
are booked against those hours and arrive unassigned, so bookings work before the team is set up.

## Viv-a-cious go-live checklist (viv-a-cious.co.za)

DNS for `viv-a-cious.co.za` is at Kenesis (`dns1/dns2.kenesispro.com`). Checked 9 Dec 2026:

| Record | Now | Leave or change |
|--------|-----|-----------------|
| `@` A | `165.73.140.39` (old Kenesis website) | **Change** to the A record Vercel shows (usually `76.76.21.21`) |
| `www` A | `165.73.140.39` | **Replace** with a CNAME to the value Vercel shows (usually `cname.vercel-dns.com`) |
| `@` MX | `10 mail.viv-a-cious.co.za` | **Leave**: this is the salon's email |
| `mail` A | `197.221.14.62` | **Leave**: the mail server, separate from the website |
| `@` TXT | `v=spf1 mx a include:spf.host-h.net ?all` | Leave; extend for Resend below |

1. Vercel → project **vivacious** → Settings → Domains: add `viv-a-cious.co.za` and
   `www.viv-a-cious.co.za` (redirect `www` to the apex). Copy the records Vercel asks for.
2. Kenesis DNS: change only the `@` and `www` web records above. Never touch MX or `mail`.
3. Vercel env (Production): set `NEXTAUTH_URL=https://viv-a-cious.co.za`, then redeploy.
4. Once Vercel shows the domain as valid, sign in at the new address to check.

**Email (Resend)**, for marketing campaigns, the weekly win-back email and mystery-shopper
invitations (the site sends no booking-confirmation emails today):

1. resend.com → Domains → add `viv-a-cious.co.za`. Add the records it lists at Kenesis. They sit on
   `resend._domainkey` and `send` (MX + TXT), so they don't clash with the salon's own MX.
2. Vercel env (Production): `RESEND_API_KEY`, `EMAIL_FROM="Viv-a-cious <hello@viv-a-cious.co.za>"`,
   `CRON_SECRET` (`openssl rand -base64 32`), optionally `WINBACK_DAYS`. Redeploy.

**Google sign-in** is optional. The "Continue with Google" button only shows once
`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. Create an OAuth client in Google Cloud
with redirect URI `https://viv-a-cious.co.za/api/auth/callback/google`.

**Preview deployments** need the same `DATABASE_URL`-style variables in Vercel's *Preview*
environment (ideally a separate database) or preview links will show no data.
