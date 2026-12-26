"""Append-only observation store.

Every check is written as one JSON line and never modified. Current state is a
projection over the log, so history cannot be corrupted by a bad write.
"""
from __future__ import annotations

import json
import os
import pathlib


def store_path() -> pathlib.Path:
    p = pathlib.Path(os.environ.get("VENDORPULSE_STORE", "./data/observations.jsonl"))
    p.parent.mkdir(parents=True, exist_ok=True)
    return p


def append(observation: dict) -> None:
    with store_path().open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(observation, sort_keys=True) + "\n")


def latest() -> dict:
    """Most recent observation per source."""
    out: dict = {}
    path = store_path()
    if not path.exists():
        return out
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            try:
                obs = json.loads(line)
            except json.JSONDecodeError:
                continue
            out[obs.get("source", "?")] = obs
    return out
