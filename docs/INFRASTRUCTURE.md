# Infrastructure expansion plan

## Stage 0 — secure foundation
Private administrator access, server-side authorization, database migrations, backups, monitoring, dependency scanning, and documented recovery.

## Stage 1 — Atlantic corridor
Initial research scope: ME, NH, MA, RI, CT, NY, NJ, DE, MD, VA, NC, SC, GA, FL. Validate source availability and licensing state by state. Do not imply full state coverage until measured.

## Stage 2 — United States
Expand with source adapters and quality controls for each state and metro. Measure coverage, freshness, source reliability, and verification completion separately.

## Stage 3 — North America
Assess Canadian and Mexican registries, business classifications, language, currency, privacy, retention, and cross-border transfer requirements.

## Stage 4 — Global
Use regional processing and storage where required, localized interfaces, country-specific source adapters, data residency controls, and explicit legal/source reviews. Scale based on measured demand rather than assuming a single global data model fits every jurisdiction.

## Deployment principles
- Deploy the app to a dedicated subdomain only; preserve the apex website and DNS.
- Keep credentials in provider-managed secret storage.
- Separate development, staging, and production.
- Use infrastructure-as-code and reviewed migrations.
- Test rollback, restore, and regional failure procedures.
