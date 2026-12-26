# Architecture

## Current prototype
- React + TypeScript + Vite single-page application.
- Browser-local directory draft storage.
- Client-side search, state filter, and CSV export.
- Clearly marked illustrative records.
- No server, database, authentication, monitoring workers, or payment processing.

## Target architecture
- Web: static React app on Cloudflare Pages.
- Edge/API: Cloudflare Workers with server-side authentication and authorization.
- Data: Postgres (proposed Neon) with tenant-scoped records and append-only evidence/observation history.
- Collection: scheduled jobs, queues, and isolated adapters for vendor sources and service-health probes.
- Alerting: rule evaluation, deduplication, notification routing, and incident timeline.
- Observability: structured logs, metrics, traces, audit events, and operational dashboards.

## Data domains
- Organization and vendor profile.
- Service and endpoint inventory.
- Source evidence and verification events.
- Health observations and incidents.
- User, role, tenant, and audit event.
- Alert rule and delivery record.

## Design rules
Treat raw observations as immutable. Derive current status from recorded observations. Keep source provenance attached to claims. Enforce authorization on every server-side read/write; hiding UI controls is not access control.
