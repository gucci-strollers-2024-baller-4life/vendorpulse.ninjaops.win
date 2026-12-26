"""Megaarchive: snapshot vendor pages into the Wayback Machine and record it.

This is the piece that makes the archive live and time-stamped rather than a
one-off crawl. Every run asks the Internet Archive to capture the URL now, then
stores the resulting snapshot URL next to the observation, so the record points
at a third-party copy that cannot be quietly rewritten.
"""
from __future__ import annotations

import datetime as dt
import os
import time

import requests

SPN2 = "https://web.archive.org/save"
SPN2_STATUS = "https://web.archive.org/save/status"


def _credentials() -> tuple[str, str] | None:
    key = os.environ.get("WAYBACK_ACCESS_KEY")
    secret = os.environ.get("WAYBACK_SECRET_KEY")
    if key and secret:
        return key, secret
    return None


def save(url: str, timeout: int = 90) -> dict:
    """Ask the Internet Archive to capture url now. Returns an observation."""
    started = dt.datetime.now(dt.timezone.utc)
    obs = {"kind": "wayback", "source": url, "observed_at": started.isoformat()}
    creds = _credentials()
    headers = {"User-Agent": "vendorpulse-megaarchive/0.1"}
    try:
        if creds:
            r = requests.post(
                SPN2,
                data={"url": url, "capture_all": "on"},
                auth=creds,
                headers=headers,
                timeout=timeout,
            )
            r.raise_for_status()
            job = r.json()
            job_id = job.get("job_id")
            obs["job_id"] = job_id
            for _ in range(30):
                time.sleep(5)
                s = requests.get(f"{SPN2_STATUS}/{job_id}", auth=creds, timeout=30).json()
                if s.get("status") in ("success", "error"):
                    obs["status"] = s.get("status")
                    obs["snapshot"] = (
                        f"https://web.archive.org/web/{s.get('timestamp')}/{url}"
                        if s.get("timestamp")
                        else None
                    )
                    break
        else:
            r = requests.get(f"{SPN2}/{url}", headers=headers, timeout=timeout, allow_redirects=True)
            obs["status"] = "ok" if r.status_code < 400 else f"http_{r.status_code}"
            obs["snapshot"] = r.url
        obs["ok"] = obs.get("status") in ("ok", "success")
    except Exception as exc:  # noqa: BLE001
        obs["ok"] = False
        obs["error"] = str(exc)[:300]
    obs["elapsed_s"] = round((dt.datetime.now(dt.timezone.utc) - started).total_seconds(), 1)
    return obs
