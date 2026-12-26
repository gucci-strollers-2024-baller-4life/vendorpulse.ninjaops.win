# Archive evidence pipeline

## What it does

GitHub Actions runs `.github/workflows/archive.yml` every six hours (UTC, at minute 17) and supports manual dispatch. Each pass reads the URL list in `vendors.yaml`, asks the Internet Archive's Save Page Now endpoint to capture each configured page, and appends one JSON observation per URL to `data/observations.jsonl`.

Each observation records:
- The vendor name and source URL.
- The request/observation time in UTC.
- Capture status (confirmed success, failure, or outcome unknown).
- The Wayback snapshot URL and archive timestamp when returned.
- Elapsed time and an error summary when relevant.

The workflow commits the JSONL ledger back to `main`. The `.gitignore` rules explicitly allow `data/observations.jsonl` while excluding other runtime files under `data/`.

## Manual first run

In GitHub, open **Actions → Archive vendor pages → Run workflow** and select `main`. Review the job output and the resulting archive commit. The scheduled workflow runs independently thereafter.

## Credentials and rate limits

- When `WAYBACK_ACCESS_KEY` and `WAYBACK_SECRET_KEY` are configured as GitHub Actions repository or environment secrets, the collector uses the Save Page Now `Authorization: LOW access_key:secret_key` header and polls the returned job ID.
- Without those secrets, the collector uses the anonymous Save Page Now redirect flow and spaces requests to stay below the public anonymous capture rate.
- A request timeout is recorded as `outcome_unknown`, not automatically retried, because the Archive may have accepted the request even though the client timed out.
- A green archive workflow means all captures were confirmed. Failed or inconclusive captures are still committed to the log, then the workflow is marked failed for visibility.

## Evidence limitations

A Wayback snapshot is a useful independent, timestamped reference, but it is not a cryptographic notarization or a guarantee that every asset, script, or dynamic state was captured. Snapshots may be incomplete, blocked, delayed, excluded, or unavailable later.

The JSONL ledger is append-only by the automation's normal behavior and is versioned by Git commits, but repository administrators can edit files or rewrite history. For stronger tamper evidence, add signed commits and periodically publish a digest of the ledger to an independently controlled transparency or timestamping service.

Do not interpret a captured vendor status page as proof that a supplier is reliable or unreliable. It is time-stamped source evidence for human review, not an automatic verdict.
