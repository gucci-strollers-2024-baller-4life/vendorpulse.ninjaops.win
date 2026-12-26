"""Collector for Statuspage.io style status pages.

Most vendors expose the same shape at /api/v2/summary.json, which is the
cheapest thing to poll and the most stable.
"""
from __future__ import annotations

import datetime as dt
import requests

TIMEOUT = 15


def collect(status_url: str) -> dict:
    """Return one observation for a Statuspage.io vendor."""
    url = status_url.rstrip("/") + "/api/v2/summary.json"
    started = dt.datetime.now(dt.timezone.utc)
    try:
        r = requests.get(url, timeout=TIMEOUT, headers={"User-Agent": "vendorpulse/0.1"})
        r.raise_for_status()
        body = r.json()
        elapsed = (dt.datetime.now(dt.timezone.utc) - started).total_seconds()
        components = {
            c.get("name"): c.get("status")
            for c in body.get("components", [])
            if c.get("group") is False or c.get("group") is None
        }
        incidents = [
            {
                "name": i.get("name"),
                "status": i.get("status"),
                "impact": i.get("impact"),
                "created_at": i.get("created_at"),
            }
            for i in body.get("incidents", [])
        ]
        return {
            "kind": "statuspage",
            "source": status_url,
            "observed_at": started.isoformat(),
            "ok": True,
            "latency_ms": int(elapsed * 1000),
            "indicator": (body.get("status") or {}).get("indicator"),
            "description": (body.get("status") or {}).get("description"),
            "components": components,
            "incidents": incidents,
        }
    except Exception as exc:  # noqa: BLE001 - an observation records failure too
        elapsed = (dt.datetime.now(dt.timezone.utc) - started).total_seconds()
        return {
            "kind": "statuspage",
            "source": status_url,
            "observed_at": started.isoformat(),
            "ok": False,
            "latency_ms": int(elapsed * 1000),
            "error": str(exc)[:300],
        }
