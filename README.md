# **MIT LICENSE — OPEN SOURCE**

See [LICENSE](LICENSE) for the complete MIT terms.

```text
██╗   ██╗███████╗███╗   ██╗██████╗  ██████╗ ██╗   ██╗██╗     ███████╗███████╗
██║   ██║██╔════╝████╗  ██║██╔══██╗██╔═══██╗██║   ██║██║     ██╔════╝██╔════╝
██║   ██║█████╗  ██╔██╗ ██║██║  ██║██║   ██║██║   ██║██║     ███████╗█████╗
╚██╗ ██╔╝██╔══╝  ██║╚██╗██║██║  ██║██║   ██║██║   ██║██║     ╚════██║██╔══╝
 ╚████╔╝ ███████╗██║ ╚████║██████╔╝╚██████╔╝╚██████╔╝███████╗███████║███████╗
  ╚═══╝  ╚══════╝╚═╝  ╚═══╝╚═════╝  ╚═════╝  ╚═════╝ ╚══════╝╚══════╝╚══════╝
```

# VendorPulse

**Vendor intelligence and service-health visibility for the businesses and systems teams depend on.**

Production hostname target: **https://vendorpulse.ninjaops.win**

VendorPulse is a private-first workspace combining two related capabilities:

1. **Vendor directory and qualification intelligence** — discover organizations, classify capabilities and service regions, and maintain evidence-backed research records.
2. **Vendor/service health monitoring** — track the operational health of third-party services and dependencies, including availability, latency, certificates, quotas, incidents, and change/drift signals.

The current React application is an interactive frontend prototype. Demo records are illustrative; live data collection, persistence, authentication, alerts, billing, and monitoring workers are not yet connected.

## Product capabilities

- Searchable vendor directory with trade, geography, and research-status filters.
- Add and maintain draft vendor entries in browser-local storage.
- CSV export of the current directory.
- Evidence-first review workflow: source URL, retrieval date, confidence, verification state, and reviewer notes.
- Planned service monitoring: status-page ingestion, HTTP checks, latency percentiles, TLS certificate expiry, quota burn, and schema/payload drift.
- Planned alerts, incident timelines, dashboards, and API integrations.

## Coverage strategy

**Initial directory geography:** Maine through Florida along the Atlantic corridor (ME, NH, MA, RI, CT, NY, NJ, DE, MD, VA, NC, SC, GA, FL).

**United States expansion:** broaden state-by-state and metro-by-metro using lawful public records, authoritative licensing sources, procurement records, company-published information, and appropriately licensed datasets.

**North America:** evaluate Canadian and Mexican business registries, trade classifications, language, currency, data residency, and local legal requirements before launch.

**Global infrastructure:** regional ingestion and processing, localization, multi-currency support, country-specific source adapters, tenant isolation, regional data controls, and documented retention policies. These are roadmap objectives, not current coverage or deployed infrastructure.

## Evidence, privacy, and data rights

- Store provenance for each material claim: source URL, source type, retrieval timestamp, and verification status.
- Distinguish company statements, public filings, allegations, administrative actions, and final judgments.
- Do not label a company or person as fraudulent or unsafe based on unverified allegations.
- Compile independently from lawful public sources and licensed data. Do not copy a third-party directory's protected compilation, descriptions, images, or content without written permission.
- Respect source terms, robots policies where applicable, privacy laws, and applicable data-retention requirements.
- Do not place API keys, database credentials, or private tokens in browser code or Git history.

## Architecture direction

```text
apps/
  web/                 React + TypeScript SPA
services/
  api/                 authenticated application API (planned)
  collectors/          source and service-health adapters (planned)
  scheduler/           recurring checks and ingestion (planned)
packages/
  domain/              shared types and validation (planned)
  integrations/        source/provider adapters (planned)
docs/
  ARCHITECTURE.md
  INFRASTRUCTURE.md
  ROADMAP.md
```

**Current implementation:** Vite + React + TypeScript SPA, client-side demo data, browser-local persistence, CSV export.

**Proposed production stack:** Cloudflare Pages/Workers, server-side authorization, Neon Postgres, scheduled Workers/queues for collection, and provider-side secrets. Components are proposals until provisioned and tested.

## Local development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
npm run build
npm run preview
```

Vite prints the local development URL after startup.

## Cloudflare deployment target

See [the Cloudflare Pages + DNS handoff runbook](docs/DEPLOYMENT_HANDOFF.md) for the exact production publishing and subdomain activation steps.


- Build command: `npm run build`
- Output directory: `dist`
- Custom hostname target: `vendorpulse.ninjaops.win`

Create a Pages project and attach only the `vendorpulse.ninjaops.win` hostname. Do not modify the apex `ninjaops.win` DNS record or its existing website. Configure administrator access at the edge and enforce authorization again in server-side APIs before storing non-public information.

## Security status

This repository is **not production-secure yet**. The frontend prototype has no real login, server-side authorization, database, payment processing, or live monitoring. A hidden page or client-side gate is not security. Before real users or sensitive records are enabled, implement MFA, secure server-side sessions, role checks, audit events, rate limiting, encrypted backups, retention controls, dependency scanning, and incident response procedures.

## Roadmap

1. Stabilize SPA, accessibility, responsive layout, tests, and CI.
2. Implement administrator authentication and server-side API.
3. Add database schema, provenance ledger, and audit history.
4. Add authoritative source adapters and a review/verification workflow.
5. Add service-health collectors, scheduling, alerting, and incident history.
6. Add controlled subscriber access and billing only after security and data-rights review.
7. Expand nationwide, then evaluate international jurisdictions and regional infrastructure.

## License

MIT. See [LICENSE](LICENSE).

*VendorPulse — Discover. Verify. Monitor. Connect. Scale.*
