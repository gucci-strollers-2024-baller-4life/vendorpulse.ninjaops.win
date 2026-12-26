"""One scheduled archive pass: capture each configured URL and append results."""
from __future__ import annotations

import pathlib
import sys

import yaml

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from archive.wayback import save  # noqa: E402
from store.observations import append  # noqa: E402


def main() -> int:
    config_path = pathlib.Path("vendors.yaml")
    if not config_path.exists():
        print("vendors.yaml is missing", file=sys.stderr)
        return 2

    config = yaml.safe_load(config_path.read_text(encoding="utf-8")) or {}
    count = 0
    failures = 0
    for vendor in config.get("vendors", []):
        vendor_name = str(vendor.get("name", "unnamed"))
        for url in vendor.get("archive", []):
            observation = save(str(url))
            observation["vendor"] = vendor_name
            append(observation)
            count += 1
            if not observation.get("ok"):
                failures += 1
            print(
                f"{observation.get('status', 'unknown')!s:18} "
                f"{vendor_name:16} {url} -> {observation.get('snapshot')}"
            )

    print(f"requested {count} captures; {count - failures} confirmed; {failures} failed or unknown")
    # The workflow commits observations even when a capture fails, then marks
    # the run failed so maintainers see the problem instead of a false green.
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
