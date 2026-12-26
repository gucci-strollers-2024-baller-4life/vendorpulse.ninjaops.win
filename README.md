# VendorPulse

Vendor health monitoring for teams that would rather find out from a dashboard than from a customer.

VendorPulse polls the third-party services your product depends on, records what it sees, and tells you
when something drifts: an API that got slower, a certificate that expires next week, a status page that
flipped to degraded, a quota that is quietly heading for the ceiling.

## What it tracks

- **Availability** - status page state, uptime percentage, incident history
- **Latency** - p50 and p95 response times per endpoint, with rolling baselines
- **Certificates** - expiry windows and chain validity
- **Quotas** - remaining allowance and burn rate for metered APIs
- **Drift** - schema or payload shape changes between consecutive checks

## Design

Checks run as independent workers so one slow vendor cannot stall the rest. Every observation is stored
as an immutable record; the current state is a projection over those records, which means history is
always reconstructable and a bad deploy cannot corrupt the past.

```
vendorpulse/
  collectors/     vendor-specific probes
  store/          observation log and projections
  alerting/       threshold and drift rules
  web/            dashboard
```

## Quickstart

```bash
git clone https://github.com/gucci-strollers-2024-baller-4life/vendorpulse.ninjaops.win.git
cd vendorpulse.ninjaops.win
cp .env.example .env
make dev
```

The dashboard comes up on `http://localhost:8080`.

## Status

Early. Collectors and the observation store work; alerting is in progress and the web dashboard is a
skeleton. Interfaces are not stable yet.

## License

MIT
