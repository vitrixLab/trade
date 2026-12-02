"""Application path constants.

Kept in a lightweight module so that config.py and market_data.py can share
DEFAULT_DIR without importing the heavier market_data module (which pulls in
argparse, main(), and all feed definitions) at settings load time.
"""

from pathlib import Path

DEFAULT_DIR = Path(__file__).resolve().parents[2] / "data" / "market"
