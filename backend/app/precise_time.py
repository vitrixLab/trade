"""Reject loss of timing information at the datetime boundary."""

from datetime import datetime
import re


def parse_instant(text: str) -> datetime:
    # fromisoformat silently drops fractional digits after the sixth.
    for fraction in re.findall(r"[.,]([0-9]+)", text):
        if fraction[6:].strip("0"):
            raise ValueError("Timestamp exceeds microsecond precision")
    return datetime.fromisoformat(text[:-1] + "+00:00" if text.endswith(("z", "Z")) else text)
