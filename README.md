# **MIT LICENSE — OPEN SOURCE**

See [LICENSE](LICENSE) for the complete MIT terms.

```text
██╗   ██╗███████╗███╗   ██╗██████╗  ██████╗ ██╗   ██╗██╗     ███████╗███████╗
██║   ██║██╔════╝████╗  ██║██╔══██╗██╔═══██╗██║   ██║██║     ██╔════╝██╔════╝
██║   ██║█████╗  ██╔██╗ ██║██║  ██║██║   ██╗██║   ██║██║     ███████╗█████╗
╚██╗ ██╔╝██╔══╝  ██║╚██╗██║██║  ██║██║   ██║██║   ██║██║     ╚════██║██╔══╝
 ╚████╔╝ ███████╗██║ ╚████║██████╔╝╚██████╔╝╚██████╔╝███████║███████║███████╗
  ╚═══╝  ╚══════╝╚═╝  ╚═══╝╚═════╝  ╚═════╝  ╚══════╝╚══════╝╚══════╝╚══════╝
```

# VendorPulse

**Evidence-backed vendor intelligence and service-health monitoring for the systems and businesses teams depend on.**

Live hosting address: [https://vendorpulse-a11l.onrender.com](https://vendorpulse-a11l.onrender.com)  
Production hostname target: **https://vendorpulse.ninjaops.win**

## Product

VendorPulse is a private-first administrator workspace for discovering organizations, classifying vendor capabilities, tracking the evidence behind business claims, and monitoring third-party data sources for changes.

The application is being built around three pillars:

1. **Vendor directory:** searchable organizations, trades, service regions, websites, public contact channels, and verification state.
2. **Evidence ledger:** source URLs, source types, retrieval timestamps, review states, claim-level confidence, and immutable verification events.
3. **Federal awards:** official USAspending.gov award records linked to recipient profiles, without treating award receipt as a qualification or automatic verification.
3. **Monitoring:** opt-in hourly checks of source pages, content hashes, HTTP status, changed-page alerts, and optional AI change summaries.
4. **Archive evidence:** six-hourly Wayback captures of selected vendor/status pages, with UTC observation timestamps and snapshot URLs committed to a versioned JSONL ledger.

## Current implementation

- React + TypeScript + Vite dashboard.
- Supabase client integration for password sign-in and live Postgres queries.
- Supabase RLS migration with an administrator allowlist and admin-only policies.
- Source records, claim records, verification events, and monitored-service schema.
- Source-watch Edge Function with HTTPS-only URL checks, same-host redirect policy, bounded response size, SHA-256 change detection, and review-queue updates.
- Optional AI summaries through a server-side OpenAI API key. AI summaries do not verify a company or change its verification state.
- Hourly runner at `npm run audit:sources`, intended for a scheduled Render Cron Job.
- CSV export and source-aware vendor creation workflow.

**Important provisioning status:** the Supabase migration and Edge Function are committed to this repository, but they are not live until a dedicated Supabase project is connected, the migration/function are deployed, the administrator email is allowlisted, and the public project URL/anon key are configured on the Render web build. The hosted page will show a backend setup screen until those steps are complete. It no longer presents fictional vendor rows as real data.

## Secure setup

Follow [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).

Browser environment variables (public by design):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Server-only / Edge Function secrets:
- `SUPABASE_SERVICE_ROLE_KEY` — managed by Supabase Edge Functions; never expose to the browser.
- `SOURCE_WATCH_CRON_SECRET` — unique secret for the scheduled monitor.
- `OPENAI_API_KEY` — optional; only used for cautious source-change summaries.
- `OPENAI_MODEL` — optional model override.

Public sign-ups should remain disabled. Invite the administrator through Supabase Auth, then add that verified email to `public.vendorpulse_admins`. Every business-data table is protected by RLS. Do not rely on hiding UI controls as an authorization mechanism.

## Archive evidence

The [Archive vendor pages workflow](.github/workflows/archive.yml) captures the URLs listed in `vendors.yaml` every six hours and on manual dispatch. Confirmed snapshot URLs and UTC observation timestamps are appended to `data/observations.jsonl` and committed to the repository. The detailed behavior and manual first-run steps are in [docs/ARCHIVE.md](docs/ARCHIVE.md).

A snapshot is independent timestamped source evidence, not a guarantee of complete capture or a cryptographic notarization. Failed and inconclusive outcomes are recorded, and the workflow flags them rather than presenting them as successful archives.

## Source-monitoring semantics

Hourly polling is not the same as hourly truth verification. The monitor:
- Fetches only administrator-approved HTTPS source URLs.
- Records status, check timestamp, and SHA-256 content hash.
- Flags page changes for review.
- Can produce an optional AI-written description of the changed source excerpt.
- Never updates a vendor to verified, removes a negative event, or makes a reputational conclusion automatically.

A human reviewer must assess the source itself and approve any consequential change. No company is seeded with invented records. Add companies only with traceable evidence from authoritative or licensed sources.

## Geographic roadmap

**Initial directory scope:** Atlantic corridor from Maine through Florida (ME, NH, MA, RI, CT, NY, NJ, DE, MD, VA, NC, SC, GA, FL).

**United States:** expand through state-by-state authoritative licensing, business registry, procurement, and relevant public-record integrations. Publish measured source coverage and freshness; never imply comprehensive coverage without evidence.

**North America and global:** add country-specific registries, trade classifications, language/localization, currency, regional processing, data-residency controls, and jurisdiction-specific retention policies after legal and data-rights review. These are roadmap objectives, not deployed coverage.

## Data rights and research integrity

- Track source URL, source type, retrieval date, and verification state.
- Distinguish allegations, filings, administrative actions, and final judgments.
- Do not label a company or person fraudulent or unsafe based on unverified allegations.
- Independently compile from lawful public sources and appropriately licensed data.
- Do not reproduce third-party directory compilations, descriptions, photos, or proprietary content without written permission.
- Respect source terms, privacy laws, rate limits, and retention obligations.

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env
npm run dev
npm run build
npm run preview
```

## Deployment

Current static host: [vendorpulse-a11l.onrender.com](https://vendorpulse-a11l.onrender.com). Render service `vendorpulse` deploys from `main` with `npm install && npm run build` and publishes `dist`.

Production hostname target: **https://vendorpulse.ninjaops.win**

The custom hostname is not yet verified. Add `vendorpulse.ninjaops.win` in the Render service's Settings → Custom Domains, then configure a DNS CNAME:

- Name: `vendorpulse`
- Target: `vendorpulse-a11l.onrender.com`
- Initial Cloudflare proxy mode: DNS only until Render verifies the hostname and issues TLS.

Do not change the `ninjaops.win` apex or any unrelated DNS records. Follow [the full Render + DNS launch handoff](docs/DEPLOYMENT_HANDOFF.md).

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time variables in the Render static site's Environment settings. Keep service-role and cron secrets server-side as described in [Supabase setup](docs/SUPABASE_SETUP.md).

## License

MIT. See [LICENSE](LICENSE).

*VendorPulse — Discover. Verify. Monitor. Connect. Scale.*
