"""Paper BTC/USD scenario for PythonAnywhere 2. Offline unless a mode is selected."""

import argparse
import json
from pathlib import Path
import sys
import time

from dotenv import dotenv_values

# Isolated Python (-I) omits the application directory from sys.path.
if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).resolve().parent))


from app.ai.paper_trade import paper_request, scenario


def generate(config):
    from app.ai.openrouter import OpenRouterClient
    from app.ai.research import MemoOutput, build_memo_messages, parse_json_object

    key = config.get("OPENROUTER_API_KEY") or ""
    model = (config.get("AI_MODEL") or "").strip()
    if not key.strip() or not model or config.get("AI_PROVIDER") != "openrouter":
        raise ValueError("missing provider settings")
    request = paper_request()
    with OpenRouterClient(api_key=key, model=model, base_url="https://openrouter.ai/api/v1",
                          max_retries=0, max_tokens=1024, timeout=60) as client:
        result = client.complete(build_memo_messages(request), subject="openrouter-smoke")
    memo = MemoOutput.model_validate(parse_json_object(result.content))
    return result.model, memo


def hosted(config, mode):
    """Use the deployment guide's short-lived smoke-test identity in memory."""
    import httpx
    from jose import jwt

    secret = config.get("SECRET_KEY") or ""
    if len(secret) < 32:
        return "Check the AI backend's private SECRET_KEY."
    token = jwt.encode(
        {"sub": "openrouter-smoke", "role": "researcher", "exp": int(time.time()) + 300},
        secret, algorithm=config.get("ALGORITHM") or "HS256",
    )
    url = "https://vitrixlab2.pythonanywhere.com/api/v1/ai/mock-trades"
    headers = {"Authorization": f"Bearer {token}"}
    try:
        with httpx.Client(timeout=90, headers=headers, follow_redirects=False) as client:
            if mode == "history":
                response = client.get(url)
            else:
                response = client.post(url, params={"refresh": mode == "refresh"})
            response.raise_for_status()
            result = response.json()
            if mode != "history":
                sample = result["sample"]
                replay = client.post(url, params={"cache_only": True})
                replay.raise_for_status()
                if replay.json() != {"cached": True, "sample": sample}:
                    return "Cache verification failed. Check --history before retrying."
                history = client.get(url)
                history.raise_for_status()
                if sample not in history.json()["samples"]:
                    return "Sample missing from recent history."
                print("History and cache verified:", sample["id"])
    except httpx.HTTPStatusError as exc:
        return f"AI API HTTP {exc.response.status_code}. Check deployment and authentication."
    except (httpx.HTTPError, ValueError, KeyError, TypeError):
        return "AI API verification failed. Check --history before retrying."
    print(json.dumps(result, indent=2, ensure_ascii=True))
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--generate", action="store_true", help="direct provider test without storage")
    modes.add_argument("--api", action="store_true", help="reuse or generate a saved sample on vitrixlab2")
    modes.add_argument("--history", action="store_true", help="read saved API samples without generation")
    modes.add_argument("--refresh", action="store_true", help="generate and save a new billable API sample")
    args = parser.parse_args(argv)
    if args.api or args.history or args.refresh:
        mode = "history" if args.history else "refresh" if args.refresh else "api"
        return hosted(dotenv_values(Path.home() / "trade-data/.env", interpolate=False), mode)
    print(scenario(), flush=True)
    if not args.generate:
        return 0
    try:
        from app.ai.openrouter import AIProviderError
        config = dotenv_values(Path.home() / "trade-data/.env", interpolate=False)
        model, memo = generate(config)
    except (ValueError, OSError, ImportError):
        return "Check backend dependencies, private settings and provider response format."
    except AIProviderError:
        # Never print credential-bearing exceptions or raw completion payloads.
        return "OpenRouter generation failed. Check pa_openrouter.py and provider access."
    print("\nAI hypothesis | Human review required |", model)
    for title, value in [("Summary", memo.executive_summary), ("Bull", memo.bull_case),
                         ("Base", memo.base_case), ("Bear", memo.bear_case),
                         ("Confidence", memo.confidence)]:
        print(f"\n{title}: {value}")
    print("\nInvalidation conditions:")
    for item in memo.invalidation_conditions:
        print("-", item)
    return 0


if __name__ == "__main__":
    sys.exit(main())
