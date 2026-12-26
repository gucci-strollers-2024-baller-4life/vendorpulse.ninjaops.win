# Supabase deployment and security setup

VendorPulse uses Supabase Auth + Postgres with row-level security (RLS). The browser only receives the project URL and anon/publishable key. The service-role key is never placed in the browser, in Git, or in a `VITE_*` variable.

## Provisioning sequence
1. Create a dedicated Supabase project for VendorPulse in a region near the initial Atlantic Coast users.
2. Apply `supabase/migrations/202612260001_vendorpulse_core.sql`.
3. In Supabase Auth, disable public sign-ups. Invite the administrator account; require verified email before sign-in.
4. Add the administrator's lower-case verified email to `public.vendorpulse_admins` using the SQL Editor:
   ```sql
   insert into public.vendorpulse_admins(email)
   values (lower('YOUR_VERIFIED_ADMIN_EMAIL'))
   on conflict (email) do nothing;
   ```
5. Deploy the `source-watch` Edge Function from this repository using the Supabase CLI or connected Supabase integration.
6. Set Edge Function secrets:
   - `SOURCE_WATCH_CRON_SECRET`: a unique random secret used only by the scheduled job.
   - `OPENAI_API_KEY`: optional; only used to summarize source changes. Without it, hash/status monitoring still works.
   - `OPENAI_MODEL`: optional model name, default `gpt-4.1-mini`.
7. Configure hourly scheduling to call `POST /functions/v1/source-watch` with the `x-cron-secret` header. The repository includes `npm run audit:sources` for a Render Cron Job; set `SUPABASE_URL` and `SOURCE_WATCH_CRON_SECRET` in the cron service's server-side environment.
8. Set only these public values on the Render static site's Environment settings, then redeploy:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

## Security design
- RLS policies require `public.is_vendorpulse_admin()` on every business-data table.
- Admin allowlist table has no browser grants; only database owners/service role can modify it.
- Public sign-ups stay disabled; use Supabase Auth invitations for additional team members.
- Vendor records default to `unverified`; source changes open review work, never auto-verify a business.
- Source polling is opt-in per URL, HTTPS-only, blocks local/IP-literal hosts, does not follow redirects, limits response size, and stores hashes/status rather than copying whole pages.
- AI change summaries are optional and provider-key gated. AI is instructed to summarize only evidence and must not change verification state.
- Do not store API keys or service-role credentials in GitHub files or frontend environment variables.

## Current limitation
This repository contains the database migration and Edge Function source code, but they are not live until a Supabase project is connected, the migration and function are deployed, and the Render static site receives the public project URL/anon key at build time. Real vendor records must be sourced and reviewed; the application intentionally ships with no fabricated companies.
