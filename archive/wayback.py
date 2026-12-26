"""Capture vendor source pages in the Internet Archive and record evidence.

Authenticated Save Page Now requests use the Internet Archive's LOW auth
header. Anonymous requests are rate-limited and are considered successful only
when Save Page Now redirects to a concrete Wayback snapshot URL.
"""
from __future__ import annotations

import datetime as dt
import os
import time
from urllib.parse import urlsplit

import requests

SPN2 = "https://web.archive.org/save"
SPN2_STATUS = "https://web.archive.org/save/status"
ANONYMOUS_MIN_INTERVAL_SECONDS = 21.0
_last_anonymous_request = 0.0


def _credentials() -> tuple[str, str] | None:
    key = os.environ.get("WAYBACK_ACCESS_KEY")
    secret = os.environ.get("WAYBACK_SECRET_KEY")
    return (key, secret) if key and secret else None


def _snapshot_url(timestamp: str | None, url: str) -> str | None:
    if not timestamp:
        return None
    return f"https://web.archive.org/web/{timestamp}/{url}"


def _anonymous_rate_limit() -> None:
    """Stay below the public anonymous Save Page Now request limit."""
    global _last_anonymous_request
    elapsed = time.monotonic() - _last_anonymous_request
    remaining = ANONYMOUS_MIN_INTERVAL_SECONDS - elapsed
    if remaining > 0:
        time.sleep(remaining)
    _last_anonymous_request = time.monotonic()


def save(url: str, timeout: int = 90) -> dict:
    """Request an archive capture and return a timestamped observation."""
    started = dt.datetime.now(dt.timezone.utc)
    obs = {
        "kind": "wayback",
        "source": url,
        "observed_at": started.isoformat(),
        "status": "outcome_unknown",
        "ok": False,
        "snapshot": None,
    }
    headers = {
        "User-Agent": "VendorPulseArchive/0.2 (+https://github.com/gucci-strollers-2024-baller-4life/vendorpulse.ninjaops.win)",
        "Accept": "application/json",
    }

    try:
        creds = _credentials()
        if creds:
            # Save Page Now expects Authorization: LOW access_key:secret_key,
            # not HTTP Basic authentication.
            headers["Authorization"] = f"LOW {creds[0]}:{creds[1]}"
            response = requests.post(
                SPN2,
                data={"url": url, "capture_all": "1"},
                headers=headers,
                timeout=timeout,
            )
            response.raise_for_status()
            job = response.json()
            job_id = job.get("job_id")
            if not job_id:
                raise RuntimeError("Save Page Now accepted no job_id; capture outcome is unknown.")

            obs["job_id"] = job_id
            terminal = False
            for _ in range(30):
                time.sleep(5)
                status_response = requests.get(
                    f"{SPN2_STATUS}/{job_id}",
                    params={"timestamp": int(time.time())},
                    headers=headers,
                    timeout=30,
                )
                status_response.raise_for_status()
                state = status_response.json()
                if state.get("status") == "success":
                    timestamp = str(state.get("timestamp") or "")
                    obs["archive_timestamp"] = timestamp or None
                    obs["snapshot"] = _snapshot_url(timestamp, url)
                    obs["status"] = "success" if obs["snapshot"] else "success_without_timestamp"
                    obs["ok"] = bool(obs["snapshot"])
                    if not obs["ok"]:
                        obs["error"] = "Archive reported success but returned no timestamp."
                    terminal = True
                    break
                if state.get("status") == "error":
                    obs["status"] = "failed"
                    obs["error"] = str(state.get("message") or "Save Page Now reported an error.")[:300]
                    terminal = True
                    break
            if not terminal:
                # Do not automatically resubmit: an accepted request can finish
                # even when the status endpoint is slow or temporarily unavailable.
                obs["status"] = "outcome_unknown"
                obs["error"] = "Save Page Now job did not reach a terminal state before polling timed out."
        else:
            _anonymous_rate_limit()
            response = requests.get(
                f"{SPN2}/{url}",
                headers={"User-Agent": headers["User-Agent"]},
                timeout=timeout,
                allow_redirects=True,
            )
            response.raise_for_status()
            final_url = response.url
            final_path = urlsplit(final_url).path
            if urlsplit(final_url).netloc.lower() == "web.archive.org" and final_path.startswith("/web/"):
                obs["status"] = "success"
                obs["snapshot"] = final_url
                obs["ok"] = True
                obs["archive_timestamp"] = final_path.split("/", 3)[2] if len(final_path.split("/", 3)) > 2 else None
            else:
                obs["status"] = "outcome_unknown"
                obs["error"] = "Save request returned without redirecting to a confirmed Wayback snapshot."
    except requests.Timeout as exc:
        obs["status"] = "outcome_unknown"
        obs["error"] = f"Request timed out; capture may still have been accepted: {str(exc)[:220]}"
    except Exception as exc:  # noqa: BLE001
        obs["status"] = "failed"
        obs["error"] = str(exc)[:300]

    obs["elapsed_s"] = round(
        (dt.datetime.now(dt.timezone.utc) - started).total_seconds(), 1
    )
    return obs
