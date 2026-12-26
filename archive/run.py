"""One megaarchive pass: archive every configured URL and log the result."""
from __future__ import annotations

import pathlib
import sys

import yaml

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from archive.wayback import save          # noqa: E402
from store.observations import append    # noqa: E402


def main() -> int:
    cfg = yaml.safe_load(pathlib.Path("vendors.yaml").read_text(encoding="utf-8"))
    count = 0
    for vendor in cfg.get("vendors", []):
        for url in vendor.get("archive", []):
            obs = save(url)
            append(obs)
            count += 1
            print(f"{obs.get('status')!s:10} {url} -> {obs.get('snapshot')}")
    print(f"archived {count} urls")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
