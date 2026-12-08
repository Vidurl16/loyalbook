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
4. Seed the salon's Spa/Location/services, then set the `*_SPA_ID` / `*_LOCATION_ID` vars.

## Viv-a-cious treatment menu

The price list lives in `prisma/data/vivacious-menu.ts`. Each Vercel **production** build of the
Viv-a-cious deployment runs `scripts/sync-vivacious-menu.ts` after migrations. It applies the menu
once per `MENU_VERSION`, then does nothing, so the owner's edits in Dashboard → Treatments are kept.
It never runs for other brands or preview builds. To publish a revised price list, edit the file and
bump `MENU_VERSION`. Run it against a local database with `npm run menu:sync`.

Opening hours are set in Dashboard → Settings → Opening hours. Treatments nobody is trained for
are booked against those hours and arrive unassigned, so bookings work before the team is set up.
