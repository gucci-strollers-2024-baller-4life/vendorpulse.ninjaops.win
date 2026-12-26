"""One collection pass over every configured vendor."""
from __future__ import annotations

import pathlib
import sys

import yaml

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from collectors.statuspage import collect   # noqa: E402
from store.observations import append       # noqa: E402


def main() -> int:
    cfg = yaml.safe_load(pathlib.Path("vendors.yaml").read_text(encoding="utf-8"))
    for vendor in cfg.get("vendors", []):
        obs = collect(vendor["status_url"])
        append(obs)
        state = obs.get("indicator") if obs.get("ok") else "unreachable"
        print(f"{vendor['name']:10} {state:12} {obs.get('latency_ms')}ms")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
