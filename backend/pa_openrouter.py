"""Check PythonAnywhere 2's private OpenRouter configuration using curl."""

import argparse
import json
from pathlib import Path
import subprocess
import sys

from dotenv import dotenv_values


BASE = "https://openrouter.ai/api/v1"


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--generate", action="store_true",
                        help="send one potentially billable synthetic chat request")
    args = parser.parse_args(argv)
    path = Path.home() / "trade-data" / ".env"
    try:
        config = dotenv_values(path, interpolate=False)
    except (OSError, UnicodeError):
        return "Cannot read ~/trade-data/.env"
    key = config.get("OPENROUTER_API_KEY") or ""
    if not key or not key.isascii() or not key.isprintable() or any(c.isspace() for c in key):
        return "Missing or invalid OPENROUTER_API_KEY in ~/trade-data/.env"
    if (config.get("OPENROUTER_BASE_URL") or BASE).rstrip("/") != BASE:
        return "Expected the official OpenRouter base URL"

    # Ignore curlrc, never follow redirects, and pass credentials only on stdin.
    cmd = ["curl", "-q", "--silent", "--max-time", "60", "--header", "@-",
           "--write-out", "\n%{http_code}"]
    if args.generate:
        model = config.get("AI_MODEL")
        if not model or key in model:
            return "Check AI_MODEL in ~/trade-data/.env"
        body = {"model": model, "max_tokens": 64, "messages": [
            {"role": "user", "content": "Reply only with OPENROUTER_CONNECTION_SUCCESS"}
        ]}
        cmd.extend(["--header", "Content-Type: application/json", "--data-binary",
                    json.dumps(body), BASE + "/chat/completions"])
    else:
        cmd.append(BASE + "/key")
    try:
        result = subprocess.run(cmd, input=f"Authorization: Bearer {key}\n".encode(),
                                capture_output=True, timeout=65)
    except (OSError, subprocess.TimeoutExpired):
        return "Could not run curl or request timed out"
    if result.returncode:
        return f"curl failed (exit {result.returncode}). Check network and proxy settings."
    raw, _, status = result.stdout.rpartition(b"\n")
    if len(status) != 3 or not status.isdigit():
        return "Missing HTTP status"
    print("OpenRouter HTTP", status.decode())
    if status != b"200":
        return "OpenRouter request failed"
    try:
        data = json.loads(raw)
        if args.generate:
            reply = data["choices"][0]["message"]["content"]
            if isinstance(reply, str) and reply.strip() == "OPENROUTER_CONNECTION_SUCCESS":
                print("Generation verified")
                return 0
        elif isinstance(data["data"], dict):
            print("Key authenticated")
            return 0
    except (KeyError, IndexError, TypeError, ValueError):
        pass
    return "Unexpected provider response. Verification inconclusive."


if __name__ == "__main__":
    sys.exit(main())
