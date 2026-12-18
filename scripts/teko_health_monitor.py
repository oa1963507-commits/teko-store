"""Independent, read-only uptime check. Never logs credentials or order data."""
import json
import re
import sys
import time
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
CONFIG = (ROOT / "owner-config.js").read_text(encoding="utf-8")
PROJECT_URL = re.search(r"projectUrl:\s*['\"]([^'\"]+)['\"]", CONFIG).group(1)
PUBLIC_KEY = re.search(r"publicKey:\s*['\"]([^'\"]+)['\"]", CONFIG).group(1)
if not PUBLIC_KEY.startswith("sb_publishable_"):
    raise SystemExit("Expected public publishable key; refusing to transmit another credential.")
if PROJECT_URL != "https://kopsyfhpcilafuesgjti.supabase.co":
    raise SystemExit("Unexpected project URL; verify config before running.")

def get(url, headers=None):
    request = Request(url, headers={"User-Agent": "TEKO-Store-Health-Monitor/1.0", **(headers or {})})
    with urlopen(request, timeout=15) as response:
        if response.status != 200:
            raise RuntimeError("Non-200 response")
        return response.read(262144)

def storefront():
    return b"teko" in get("https://teko-store.pages.dev/").lower()

def owner_page():
    return b"teko" in get("https://teko-store.pages.dev/owner.html").lower()

def database():
    body = get(PROJECT_URL + "/rest/v1/rpc/teko_monitor_health",
               {"apikey": PUBLIC_KEY, "Accept": "application/json"})
    return json.loads(body) is True

def check(label, probe):
    for attempt in range(2):
        try:
            if probe():
                print(f"PASS: {label}")
                return True
        except Exception:
            pass  # No response body, URL parameters or credentials in logs.
        if attempt == 0:
            time.sleep(5)
    print(f"FAIL: {label}", file=sys.stderr)
    return False

if __name__ == "__main__":
    results = [check("Public storefront", storefront),
               check("Owner console page", owner_page),
               check("Database reachable and order monitoring report fresh", database)]
    sys.exit(0 if all(results) else 1)
