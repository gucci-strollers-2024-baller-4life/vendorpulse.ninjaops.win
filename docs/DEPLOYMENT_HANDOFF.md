# Render + DNS launch handoff

## Verified hosting target

- Repository: https://github.com/gucci-strollers-2024-baller-4life/vendorpulse.ninjaops.win
- Render static site: `vendorpulse`
- Render dashboard: https://dashboard.render.com/static/srv-dco11mks728c73fmp1m0
- Current Render hostname: `vendorpulse-a11l.onrender.com`
- Production branch: `main`
- Auto-deploy setting: enabled for commits
- Build command: `npm install && npm run build`
- Publish directory: `dist`
- Custom hostname requested: `vendorpulse.ninjaops.win`

The Render service exists and has a live deployment, but the last successful deployment observed by this session was commit `d725aff5e2dd72fd2122e10e155fc68b5a079b98`. Later Supabase and source-monitoring commits are on GitHub `main`; confirm a new Render deployment has built the current head before DNS cutover.

## 1. Add the custom domain in Render first

In Render Dashboard, open the VendorPulse static site → **Settings** → **Custom Domains** → **Add Custom Domain**. Add exactly:

`vendorpulse.ninjaops.win`

Save it and leave the Render page open for its DNS verification instructions. Render requires the custom domain to be attached to the service before DNS is pointed at it.

## 2. Create only the subdomain DNS record

In the authoritative DNS provider (expected to be Cloudflare), inspect the existing `vendorpulse` records first. Then configure:

| Type | Name | Target | Initial proxy |
|---|---|---|---|
| CNAME | `vendorpulse` | `vendorpulse-a11l.onrender.com` | DNS only |

Use the exact hostname shown in the Render service dashboard. For initial verification, keep the Cloudflare record DNS-only (grey cloud). Once Render reports the custom domain verified and its TLS certificate is issued, proxying can be considered separately.

If an existing `AAAA` record exists specifically for `vendorpulse`, remove only that conflicting subdomain AAAA record while configuring Render. Do not remove or change AAAA records for the apex or unrelated hostnames.

## 3. Strict change boundary

- Change only `vendorpulse.ninjaops.win`.
- Do not change the `ninjaops.win` apex A/AAAA/CNAME records, nameservers, or existing website.
- Do not change MX, SPF, DKIM, DMARC, mail routing, or any other subdomain.
- Preserve the previous `vendorpulse` record and proxy state for rollback.
- Do not change the zone-wide Cloudflare SSL/TLS mode as part of this subdomain task.
- Never put Cloudflare API tokens or Supabase service-role keys in Git, browser code, or logs. Rotate credentials shared in prior chats.

## 4. Complete Supabase provisioning before calling the app production-ready

The app now uses Supabase Auth and Postgres. A successful static deployment alone will initially show the backend setup screen until Supabase is configured:

1. Create/connect the dedicated Supabase project.
2. Apply `supabase/migrations/202612260001_vendorpulse_core.sql`.
3. Deploy the `source-watch` Edge Function.
4. Disable public signup, invite the administrator, and add the verified email to `public.vendorpulse_admins`.
5. Set these **public build-time** variables on the Render static site and redeploy:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Keep `SUPABASE_SERVICE_ROLE_KEY` and `SOURCE_WATCH_CRON_SECRET` server-side in Supabase/cron configuration only. Never use a `VITE_*` prefix for service-role credentials.

See [Supabase setup](SUPABASE_SETUP.md) for the database, Edge Function, and scheduled source-check instructions.

## 5. Verify launch

1. Confirm the latest `main` commit has a successful Render deployment.
2. Confirm `vendorpulse.ninjaops.win` appears under the Render service's Custom Domains and verifies successfully.
3. Confirm DNS resolves `vendorpulse.ninjaops.win` to the Render CNAME target.
4. Confirm HTTPS returns successfully and the Render certificate is issued.
5. Confirm the dashboard renders at `https://vendorpulse.ninjaops.win`.
6. Confirm the existing apex site still works unchanged.

Report the Render deploy ID and commit SHA, custom-domain status, CNAME target/proxy state, DNS lookup, and HTTPS result to the coordinating agent.

## Coordination status at last check

- Render static site exists and is configured for branch `main`, build `npm install && npm run build`, output `dist`.
- Current Render hostname is `vendorpulse-a11l.onrender.com`.
- Render's last live deployment seen by this session is older than the latest Supabase source commits; a current deploy must be verified.
- Public DNS lookup from this session did not resolve `vendorpulse.ninjaops.win`.
- This ChatGPT session can inspect/deploy Render services but has no Cloudflare DNS mutation tool or Render custom-domain mutation action. The Cloudflare-connected agent/operator must add the domain in Render, update the single CNAME above, and verify it.
