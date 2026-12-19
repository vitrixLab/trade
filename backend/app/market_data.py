"""Collect public USD observations. Run from the repository root with python3 -m backend.app.market_data."""

import argparse
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing, contextmanager
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from hashlib import sha256
from http.client import HTTPException
import json
import os
from pathlib import Path
import sqlite3
import tempfile
import time
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4

from .precise_time import parse_instant


FEEDS = {
    "XAUUSD": ("Gold API", "USD per troy ounce", "spot", "https://api.gold-api.com/price/XAU"),
    "EURUSD": ("ECB via Frankfurter", "USD per EUR", "daily reference", "https://api.frankfurter.dev/v2/providers/ecb/rate/EUR/USD"),
    **{
        f"{base}USD": ("Binance.US", f"USD per {base}", "last trade",
                       f"https://api.binance.us/api/v3/trades?symbol={base}USD&limit=1")
        for base in ("BTC", "ETH", "SOL", "XRP", "DOGE", "ADA", "BNB", "BCH",
                     "LTC", "LINK", "AVAX", "DOT", "XLM", "HBAR")
    },
}
DEFAULT_DIR = Path(__file__).resolve().parents[2] / "data" / "market"


@dataclass(frozen=True)
class ReplayDecision:
    archive_id: str
    decision_at: str
    publication_id: int
    snapshot_id: str
    prefix_sha256: str


def utc(value, *, validate_future=True):
    if value.utcoffset() is None or (
        validate_future and value > datetime.now(timezone.utc) + timedelta(minutes=5)
    ):
        raise ValueError("Expected a dated observation with a valid timezone")
    value = value.astimezone(timezone.utc)
    precision = "microseconds" if value.microsecond % 1000 else "milliseconds"
    return value.isoformat(timespec=precision).replace("+00:00", "Z")


def normalize(symbol, payload, *, validate_future=True):
    """Keep the ECB observation date separate from intraday UTC timestamps."""
    if symbol not in FEEDS:
        raise ValueError("Unsupported USD market series")
    if symbol == "XAUUSD":
        if payload["symbol"] != "XAU" or payload["currency"] != "USD":
            raise ValueError("Unexpected metal or quote currency")
        observed = utc(parse_instant(payload["updatedAt"]),
                       validate_future=validate_future)
        value = payload["price"]
        source_id = observed
    elif symbol == "EURUSD":
        if payload["base"] != "EUR" or payload["quote"] != "USD":
            raise ValueError("Unexpected reference-rate pair")
        day = date.fromisoformat(payload["date"])
        if validate_future and day > datetime.now(timezone.utc).date():
            raise ValueError("Future reference date")
        observed = source_id = day.isoformat()
        value = payload["rate"]
    else:
        trade = payload[0]
        if trade.get("currency", "USD") != "USD" or trade.get("symbol", symbol) != symbol:
            raise ValueError("Unexpected trade currency or pair")
        if type(trade["time"]) is not int or trade["time"] <= 0 or type(trade["id"]) is not int:
            raise ValueError("Invalid trade identity or time")
        observed = utc(datetime.fromtimestamp(trade["time"] / 1000, timezone.utc),
                       validate_future=validate_future)
        source_id = str(trade["id"])
        value = trade["price"]
    price = Decimal(str(value))
    if not price.is_finite() or price <= 0:
        raise ValueError("Expected a positive finite price")
    return observed, source_id, format(price.normalize(), "f")


def retrieve(symbol):
    url = FEEDS[symbol][3]
    raw = None
    observation = None
    error = None
    try:
        request = Request(url, headers={"Accept": "application/json", "User-Agent": "TradeAnalysis/0.1"})
        with urlopen(request, timeout=10) as response:
            raw = response.read(262145)
        if len(raw) > 262144:
            raise ValueError("Oversized provider response")
        payload = json.loads(raw, parse_float=Decimal)
        if payload not in (None, [], {}):
            observation = normalize(symbol, payload)
    except (HTTPException, URLError, OSError, ValueError, TypeError, KeyError, IndexError, InvalidOperation, OverflowError, AttributeError) as exc:
        error = str(exc) or type(exc).__name__
    return symbol, utc(datetime.now(timezone.utc)), raw, observation, error


def connect(directory):
    directory.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(directory / "observations.sqlite", timeout=30)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE IF NOT EXISTS retrievals (
            id INTEGER PRIMARY KEY, symbol TEXT NOT NULL, provider TEXT NOT NULL, url TEXT NOT NULL,
            retrieved_at TEXT NOT NULL, status TEXT NOT NULL, error TEXT, payload BLOB
        );
        CREATE INDEX IF NOT EXISTS retrieval_time ON retrievals(symbol, retrieved_at DESC, id DESC);
        CREATE TABLE IF NOT EXISTS replay_publications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            retrieval_id INTEGER NOT NULL UNIQUE REFERENCES retrievals(id)
        );
        CREATE TABLE IF NOT EXISTS replay_archive (
            singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
            archive_id TEXT NOT NULL
        );
        INSERT OR IGNORE INTO replay_archive VALUES (1, lower(hex(randomblob(16))));
        CREATE TABLE IF NOT EXISTS observations (
            id INTEGER PRIMARY KEY, retrieval_id INTEGER NOT NULL REFERENCES retrievals(id),
            symbol TEXT NOT NULL, provider TEXT NOT NULL, observed_at TEXT NOT NULL,
            source_id TEXT NOT NULL, value TEXT NOT NULL,
            UNIQUE(symbol, provider, observed_at, source_id, value)
        );
        CREATE INDEX IF NOT EXISTS observation_time ON observations(symbol, observed_at DESC, id DESC);
        CREATE TABLE IF NOT EXISTS last_seen (
            observation_id INTEGER PRIMARY KEY REFERENCES observations(id),
            retrieval_id INTEGER NOT NULL REFERENCES retrievals(id),
            retrieved_at TEXT NOT NULL
        );
    """)
    return db


def history(db, symbol, limit):
    return [dict(row) for row in db.execute("""
        SELECT o.observed_at AS observedAt, o.value, o.provider,
               COALESCE(s.retrieved_at, r.retrieved_at) AS retrievedAt, r.url
        FROM observations o JOIN retrievals r ON r.id = o.retrieval_id
        LEFT JOIN last_seen s ON s.observation_id = o.id
        WHERE o.symbol = ? ORDER BY rtrim(o.observed_at, 'Z') DESC, rtrim(retrievedAt, 'Z') DESC,
        COALESCE(s.retrieval_id, r.id) DESC LIMIT ?
    """, (symbol, limit))]


def replay_frontier(db):
    if not db.execute("""
        SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'replay_archive'
    """).fetchone():
        raise ValueError("Archive has no replay publication log")
    row = db.execute("""
        SELECT archive_id, (SELECT COALESCE(MAX(id), 0) FROM replay_publications)
        FROM replay_archive WHERE singleton = 1
    """).fetchone()
    if row is None:
        raise ValueError("Archive has no replay identity")
    return tuple(row)


@contextmanager
def _archive_read_snapshot(db):
    # Keep verification and replay on one SQLite view without committing any
    # transaction the caller already owns.
    db.execute("SAVEPOINT replay_read")
    try:
        yield
    finally:
        db.execute("RELEASE replay_read")


def _publication_prefix_sha256(db, publication_id):
    digest = sha256(b"trade/replay-publication-prefix/v1\n")
    for row in db.execute("""
        SELECT p.id, p.retrieval_id, r.symbol, r.provider, r.url,
               r.retrieved_at, r.status, r.error, r.payload
        FROM replay_publications p LEFT JOIN retrievals r ON r.id = p.retrieval_id
        WHERE p.id <= ?
        ORDER BY p.id
    """, (publication_id,)):
        # Canonical JSON frames each row and distinguishes NULL, TEXT and BLOB.
        fields = [{"blob": value.hex()} if isinstance(value, bytes) else value for value in row]
        digest.update(json.dumps(fields, ensure_ascii=True, separators=(",", ":"), allow_nan=False).encode("ascii"))
        digest.update(b"\n")
    return digest.hexdigest()


def decision_receipt_path(db):
    archive = db.execute("SELECT file FROM pragma_database_list WHERE name = 'main'").fetchone()[0]
    if not archive:
        raise ValueError("Decision capture receipts require a file-backed archive")
    return Path(archive).with_suffix(".decisions.sqlite")


def capture_replay_decision(db):
    """Capture the live publication boundary and persist its original receipt."""
    if db.in_transaction:
        raise ValueError("Capture the decision on a connection without an active transaction")
    with _archive_read_snapshot(db):
        archive_id, publication_id = replay_frontier(db)
        decision_at = utc(datetime.now(timezone.utc), validate_future=False)
        prefix_sha256 = _publication_prefix_sha256(db, publication_id)
    decision = ReplayDecision(archive_id, decision_at, publication_id, uuid4().hex, prefix_sha256)
    # The receipt is independent of the archive writer's lock. A decision can
    # record what a read-only connection saw while a publication is pending.
    try:
        with closing(sqlite3.connect(decision_receipt_path(db), timeout=30)) as receipts, receipts:
            receipts.execute("""
                CREATE TABLE IF NOT EXISTS decision_receipts (
                    snapshot_id TEXT PRIMARY KEY NOT NULL,
                    archive_id TEXT NOT NULL,
                    decision_at TEXT NOT NULL,
                    publication_id INTEGER NOT NULL CHECK (publication_id >= 0)
                )
            """)
            receipts.execute("""
                CREATE TABLE IF NOT EXISTS decision_prefixes (
                    snapshot_id TEXT PRIMARY KEY NOT NULL REFERENCES decision_receipts(snapshot_id),
                    sha256 TEXT NOT NULL
                )
            """)
            receipts.execute("""
                INSERT INTO decision_receipts (snapshot_id, archive_id, decision_at, publication_id)
                VALUES (?, ?, ?, ?)
            """, (decision.snapshot_id, archive_id, decision_at, publication_id))
            receipts.execute("INSERT INTO decision_prefixes VALUES (?, ?)", (decision.snapshot_id, prefix_sha256))
    except sqlite3.Error as exc:
        raise ValueError("Could not record the decision capture receipt") from exc
    return decision


def verify_decision_receipt(db, decision):
    text_fields = (decision.snapshot_id, decision.archive_id, decision.decision_at, decision.prefix_sha256)
    if type(decision.publication_id) is not int or any(type(value) is not str for value in text_fields):
        raise ValueError("Invalid decision snapshot fields")
    receipt_uri = decision_receipt_path(db).resolve().as_uri() + "?mode=ro"
    try:
        with closing(sqlite3.connect(receipt_uri, uri=True)) as receipts:
            recorded = receipts.execute("""
                SELECT archive_id, decision_at, publication_id
                FROM decision_receipts WHERE snapshot_id = ?
            """, (decision.snapshot_id,)).fetchone()
            if recorded is None:
                raise ValueError("No capture receipt for this decision snapshot")
            if recorded != (decision.archive_id, decision.decision_at, decision.publication_id):
                raise ValueError("Decision snapshot does not match the original capture receipt")
            has_prefixes = receipts.execute("""
                SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'decision_prefixes'
            """).fetchone()
            prefix = receipts.execute("SELECT sha256 FROM decision_prefixes WHERE snapshot_id = ?",
                                      (decision.snapshot_id,)).fetchone() if has_prefixes else None
    except sqlite3.Error as exc:
        raise ValueError("Decision capture receipt store is unavailable") from exc
    if prefix is None:
        raise ValueError("Decision capture receipt has no archive prefix digest")
    # The caller must retain the original decision outside the mutable archive.
    if prefix[0] != decision.prefix_sha256:
        raise ValueError("Receipt prefix does not match the captured decision")
    return prefix[0]


def history_as_of(db, symbol, limit, as_of, *, decision=None, feature_close=None):
    """Replay the captured decision's publications through the feature close."""
    if decision is None:
        raise ValueError("Replay requires the original decision snapshot")
    if feature_close is None:
        feature_close = as_of
    if as_of.utcoffset() is None or feature_close.utcoffset() is None:
        raise ValueError("Include a UTC offset for each historical cutoff")
    as_of, feature_close = (moment.astimezone(timezone.utc) for moment in (as_of, feature_close))
    if feature_close > as_of:
        raise ValueError("Feature close cannot follow the decision cutoff")
    expected_prefix = verify_decision_receipt(db, decision)
    if decision.decision_at != utc(as_of, validate_future=False):
        raise ValueError("Decision cutoff must match the captured decision")
    cutoff = utc(as_of, validate_future=False).removesuffix("Z")
    event_cutoff = (feature_close.date().isoformat() if symbol == "EURUSD"
                    else utc(feature_close, validate_future=False).removesuffix("Z"))
    with _archive_read_snapshot(db):
        archive_id, current_publication_id = replay_frontier(db)
        if decision.archive_id != archive_id:
            raise ValueError("Captured decision belongs to a different archive")
        if not 0 <= decision.publication_id <= current_publication_id:
            raise ValueError("Captured publication boundary is unavailable in this archive")
        if _publication_prefix_sha256(db, decision.publication_id) != expected_prefix:
            raise ValueError("Archive publication prefix does not match the capture receipt")
        return _replay_quotes(db, symbol, limit, cutoff, event_cutoff, decision)


def _replay_quotes(db, symbol, limit, cutoff, event_cutoff, decision):
    latest = {}
    # Replay the raw responses to retain every transition. The indexed bound
    # includes the cutoff millisecond; both eligibility checks precede LIMIT.
    for retrieval_id, provider, url, retrieved, payload in db.execute("""
        SELECT r.id, r.provider, r.url, r.retrieved_at, r.payload
        FROM retrievals r JOIN replay_publications p ON p.retrieval_id = r.id
        WHERE r.symbol = ? AND r.retrieved_at <= ? AND r.status IN ('saved', 'unchanged')
          AND rtrim(r.retrieved_at, 'Z') <= ? AND p.id <= ?
        ORDER BY rtrim(r.retrieved_at, 'Z'), r.id
    """, (symbol, cutoff[:23] + "Z", cutoff, decision.publication_id)):
        # The collector already applied its clock-based validation on ingestion.
        observed, source_id, value = normalize(
            symbol, json.loads(payload, parse_float=Decimal), validate_future=False,
        )
        if observed.removesuffix("Z") <= event_cutoff:
            latest[(provider, observed, source_id)] = (retrieval_id, dict(
                observedAt=observed, value=value, provider=provider, retrievedAt=retrieved,
                visibleBy=decision.decision_at, url=url,
            ))
    ordered = sorted(latest.values(), key=lambda item: (
        item[1]["observedAt"].removesuffix("Z"), item[1]["retrievedAt"].removesuffix("Z"), item[0]
    ), reverse=True)
    return [record for _, record in ordered[:limit]]


def read_snapshot(directory):
    """Read the representation published for the public collection endpoint."""
    snapshot = json.loads((directory / "latest.json").read_bytes())
    if (not isinstance(snapshot, dict) or snapshot.get("currency") != "USD"
            or not isinstance(snapshot.get("series"), list)):
        raise ValueError("Expected a USD market snapshot with a series list")
    for row in snapshot["series"]:
        if (not isinstance(row, dict) or not isinstance(row.get("symbol"), str)
                or row["symbol"] not in FEEDS):
            raise ValueError("Unsupported USD market series")
        unit = FEEDS[row["symbol"]][1]
        for item in (row, row.get("observation")):
            if item is not None and (
                not isinstance(item, dict) or item.get("currency", "USD") != "USD"
                or item.get("unit", unit) != unit
            ):
                raise ValueError("Market series conflicts with its USD quote unit")
    return snapshot


def minute_baseline(db, symbol, last):
    """Find the saved price closest to one minute ago, allowing for polling jitter."""
    if not last or last["status"] not in ("saved", "unchanged"):
        return None
    target = datetime.fromisoformat(last["retrievedAt"].replace("Z", "+00:00")) - timedelta(minutes=1)
    sample = db.execute("""
        SELECT retrieved_at FROM retrievals
        WHERE symbol = ? AND rtrim(retrieved_at, 'Z') BETWEEN rtrim(?, 'Z') AND rtrim(?, 'Z')
          AND status IN ('saved', 'unchanged')
        ORDER BY ABS(julianday(retrieved_at) - julianday(?)), id DESC LIMIT 1
    """, (symbol, utc(target - timedelta(seconds=15)), utc(target + timedelta(seconds=15)), utc(target))).fetchone()
    if not sample:
        return None
    # Repeated trades share an observation. Reconstruct the latest known value at that poll.
    previous = db.execute("""
        SELECT o.value FROM observations o JOIN retrievals r ON o.retrieval_id = r.id
        WHERE o.symbol = ? AND rtrim(r.retrieved_at, 'Z') <= rtrim(?, 'Z')
        ORDER BY rtrim(o.observed_at, 'Z') DESC, rtrim(r.retrieved_at, 'Z') DESC, r.id DESC LIMIT 1
    """, (symbol, sample["retrieved_at"])).fetchone()
    return previous["value"] if previous else None


def publish_latest(db, directory):
    # Serialize publishers. A slow collector cannot overwrite a newer committed observation.
    with db:
        db.execute("BEGIN IMMEDIATE")
        rows = []
        for symbol, (provider, unit, kind, url) in FEEDS.items():
            last = db.execute("""
                SELECT retrieved_at AS retrievedAt, status FROM retrievals WHERE symbol = ?
                ORDER BY rtrim(retrieved_at, 'Z') DESC, id DESC LIMIT 1
            """, (symbol,)).fetchone()
            values = history(db, symbol, 1)
            baseline = minute_baseline(db, symbol, last)
            rows.append(dict(symbol=symbol, provider=provider, unit=unit, kind=kind, url=url,
                             **({"minuteBaseline": baseline} if baseline else {}),
                             lastAttempt=dict(last) if last else None, observation=next(iter(values), None)))
        output = tempfile.NamedTemporaryFile(mode="w", dir=directory, delete=False)
        temp_path = Path(output.name)
        try:
            with output:
                json.dump({"currency": "USD", "series": rows}, output, allow_nan=False)
                output.flush()
                os.fsync(output.fileno())
            os.replace(temp_path, directory / "latest.json")
        finally:
            temp_path.unlink(missing_ok=True)


def refine_legacy_gold_observation(db, provider, observation):
    observed, source_id, value = observation
    if len(observed) == 24:
        return

    # Older archives used the truncated event time as the gold quote identity.
    # Match the original payload before rekeying, since the same millisecond
    # can contain several distinct quotes with the same price.
    legacy_time = observed[:23] + "Z"
    legacy = db.execute("""
        SELECT o.id, r.payload FROM observations o
        JOIN retrievals r ON r.id = o.retrieval_id
        WHERE o.symbol = 'XAUUSD' AND o.provider = ? AND o.observed_at = ?
          AND o.source_id = ? AND o.value = ?
    """, (provider, legacy_time, legacy_time, value)).fetchone()
    if legacy is None:
        return
    try:
        original = normalize("XAUUSD", json.loads(legacy["payload"], parse_float=Decimal),
                             validate_future=False)
    except (ValueError, TypeError, KeyError, InvalidOperation, OverflowError, RecursionError):
        # Without a provable identity, preserve the legacy row and its raw evidence.
        return
    if original == observation:
        db.execute("UPDATE OR IGNORE observations SET observed_at = ?, source_id = ? WHERE id = ?",
                   (observed, source_id, legacy["id"]))


def collect(symbols=tuple(FEEDS), directory=None):
    symbols = tuple(dict.fromkeys(symbols))
    if not symbols or any(symbol not in FEEDS for symbol in symbols):
        raise ValueError("Choose a supported symbol: " + ", ".join(FEEDS))
    directory = Path(directory or os.getenv("MARKET_DATA_DIR") or DEFAULT_DIR)
    with ThreadPoolExecutor(max_workers=min(6, len(symbols))) as pool:
        batch = list(pool.map(retrieve, symbols))
    report = []
    with closing(connect(directory)) as db:
        with db:
            for symbol, retrieved_at, raw, observation, error in batch:
                provider, _, _, url = FEEDS[symbol]
                status = "error" if error is not None else "empty"
                run_id = db.execute("""
                    INSERT INTO retrievals(symbol, provider, url, retrieved_at, status, error, payload)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                """, (symbol, provider, url, retrieved_at, status, error, raw)).lastrowid
                if observation:
                    if symbol == "XAUUSD":
                        refine_legacy_gold_observation(db, provider, observation)
                    cursor = db.execute("""
                        INSERT INTO observations(retrieval_id, symbol, provider, observed_at, source_id, value)
                        VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(symbol, provider, observed_at, source_id, value) DO NOTHING
                    """, (run_id, symbol, provider, *observation))
                    status = "saved" if cursor.rowcount else "unchanged"
                    db.execute("""
                        INSERT INTO last_seen(observation_id, retrieval_id, retrieved_at)
                        SELECT id, ?, ? FROM observations WHERE symbol=? AND provider=? AND observed_at=? AND source_id=? AND value=?
                        ON CONFLICT(observation_id) DO UPDATE SET
                        retrieval_id=excluded.retrieval_id, retrieved_at=excluded.retrieved_at
                        WHERE (rtrim(excluded.retrieved_at, 'Z'), excluded.retrieval_id)
                            > (rtrim(last_seen.retrieved_at, 'Z'), last_seen.retrieval_id)
                    """, (run_id, retrieved_at, symbol, provider, *observation))
                    db.execute("UPDATE retrievals SET status=? WHERE id=?", (status, run_id))
                report.append(dict(symbol=symbol, retrievalId=run_id, status=status, error=error))
        # The marker's order becomes observable only when this transaction commits.
        with db:
            db.executemany("INSERT INTO replay_publications (retrieval_id) VALUES (?)",
                           ((row["retrievalId"],) for row in report))
        publish_latest(db, directory)
    return report


def boundary_millis(text):
    moment = parse_instant(text)
    if len(text) == 10:
        moment = moment.replace(tzinfo=timezone.utc)
    if moment.tzinfo is None:
        raise ValueError("Include a UTC offset for intraday boundaries")
    if moment.microsecond % 1000:
        raise ValueError("Candle boundaries must align to milliseconds")
    return (moment - datetime(1970, 1, 1, tzinfo=timezone.utc)) // timedelta(milliseconds=1)


def ingest_bars(instrument_id, interval, start, end, directory=None):
    """Save closed Binance.US candles fully contained in [start, end)."""
    if instrument_id not in ("BTCUSD", "ETHUSD"):
        raise ValueError("Free exchange OHLCV is available for BTCUSD and ETHUSD; collect XAUUSD as spot")
    if interval not in ("1m", "5m", "15m", "30m", "1h", "1d", "1w", "1mo"):
        raise ValueError("Unsupported candle interval")
    since, until = boundary_millis(start), boundary_millis(end)
    if since >= until:
        raise ValueError("Start must precede end")
    until = min(until, int(datetime.now(timezone.utc).timestamp() * 1000))
    directory = Path(directory or os.getenv("MARKET_DATA_DIR") or DEFAULT_DIR)
    retrieved = saved = 0
    with closing(connect(directory)) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS bars(
            symbol TEXT, interval TEXT, open_ms INTEGER, close_ms INTEGER, open TEXT, high TEXT,
            low TEXT, close TEXT, volume TEXT, retrieved_at TEXT, url TEXT, raw TEXT,
            PRIMARY KEY(symbol, interval, open_ms, raw)
        )""")
        while since < until:
            params = urlencode(dict(symbol=instrument_id, interval="1M" if interval == "1mo" else interval,
                                    startTime=since, endTime=until - 1, limit=1000))
            url = "https://api.binance.us/api/v3/klines?" + params
            with urlopen(url, timeout=15) as response:
                page = json.load(response)
            if not isinstance(page, list):
                raise ValueError("Expected a candle list")
            received = utc(datetime.now(timezone.utc))
            previous = since - 1
            with db:
                for row in page:
                    if not isinstance(row, list) or len(row) < 7:
                        raise ValueError("Incomplete Binance.US candle")
                    opened, closed = row[0], row[6]
                    if not (type(opened) is int and type(closed) is int and previous < opened <= closed and opened < until):
                        raise ValueError("Invalid or unordered Binance.US candle")
                    previous = opened
                    if closed >= until:
                        continue
                    try:
                        o, h, low, c, volume = map(Decimal, row[1:6])
                    except (InvalidOperation, TypeError, ValueError) as exc:
                        raise ValueError("Invalid OHLCV values") from exc
                    if not (all(v.is_finite() for v in (o, h, low, c, volume))
                            and 0 < low <= min(o, c) <= max(o, c) <= h and volume >= 0):
                        raise ValueError("Invalid OHLCV values")
                    cursor = db.execute("""
                        INSERT INTO bars VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT(symbol, interval, open_ms, raw) DO NOTHING
                    """, (instrument_id, interval, opened, closed, *row[1:6], received, url,
                          json.dumps(row, separators=(",", ":"))))
                    retrieved += 1
                    saved += cursor.rowcount
            if len(page) < 1000:
                break
            since = previous + 1
    return dict(instrument_id=instrument_id, interval=interval, status="completed" if retrieved else "empty",
                retrieved=retrieved, inserted=saved)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(os.getenv("MARKET_DATA_DIR") or DEFAULT_DIR))
    commands = parser.add_subparsers(dest="command", required=True)
    fetch = commands.add_parser("collect", help="Fetch and persist one observation per selected series")
    fetch.add_argument("symbols", nargs="*", metavar="SYMBOL")
    fetch.add_argument("--every", type=int, metavar="SECONDS", help="Repeat in the foreground until interrupted")
    read = commands.add_parser("history", help="Read previously saved observations, newest first")
    read.add_argument("symbol", choices=FEEDS)
    read.add_argument("--limit", type=int, default=20)
    read.add_argument("--as-of", metavar="TIMESTAMP", help="Replay observations visible by this decision time")
    read.add_argument("--feature-close", metavar="TIMESTAMP", help="Event cutoff for replay (defaults to --as-of)")
    read.add_argument("--decision-snapshot", type=Path, help="Decision JSON from capture-decision")
    commands.add_parser("capture-decision", help="Capture the committed publication boundary as JSON")
    bars = commands.add_parser("bars", help="Backfill closed Binance.US OHLCV candles between UTC boundaries")
    bars.add_argument("symbol", choices=("BTCUSD", "ETHUSD"))
    bars.add_argument("interval")
    bars.add_argument("start")
    bars.add_argument("end")
    args = parser.parse_args()
    if args.command == "bars":
        print(json.dumps(ingest_bars(args.symbol, args.interval, args.start, args.end, args.directory), indent=2))
        return 0
    if args.command == "capture-decision":
        uri = (args.directory / "observations.sqlite").resolve().as_uri() + "?mode=ro"
        with closing(sqlite3.connect(uri, uri=True)) as db:
            try:
                decision = capture_replay_decision(db)
            except ValueError as exc:
                parser.error(str(exc))
        print(json.dumps(asdict(decision), indent=2))
        return 0
    if args.command == "collect":
        symbols = args.symbols or FEEDS
        if any(symbol not in FEEDS for symbol in symbols):
            parser.error("Supported symbols: " + ", ".join(FEEDS))
        if args.every is not None and args.every < 30:
            parser.error("--every must be at least 30 seconds")
        try:
            while True:
                result = collect(symbols, args.directory)
                print(json.dumps(result, indent=2), flush=True)
                if args.every is None:
                    return int(any(row["status"] in ("empty", "error") for row in result))
                time.sleep(args.every)
        except KeyboardInterrupt:
            return 130
    if not 1 <= args.limit <= 10000:
        parser.error("--limit must be between 1 and 10000")
    if args.feature_close is not None and args.as_of is None:
        parser.error("--feature-close requires --as-of")
    if (args.decision_snapshot is None) != (args.as_of is None):
        parser.error("--decision-snapshot and --as-of must be used together")
    if args.as_of is not None:
        feature_close = None
        try:
            cutoff = parse_instant(args.as_of)
            if args.feature_close is not None:
                feature_close = parse_instant(args.feature_close)
            if cutoff.utcoffset() is None or (feature_close is not None and feature_close.utcoffset() is None):
                raise ValueError
        except ValueError:
            parser.error("--as-of and --feature-close must be timestamps with UTC offsets")
        try:
            decision = ReplayDecision(**json.loads(args.decision_snapshot.read_bytes()))
        except (OSError, TypeError, ValueError) as exc:
            parser.error(f"Invalid decision snapshot: {exc}")
        uri = (args.directory / "observations.sqlite").resolve().as_uri() + "?mode=ro"
        with closing(sqlite3.connect(uri, uri=True)) as db:
            try:
                rows = history_as_of(db, args.symbol, args.limit, cutoff, decision=decision,
                                     feature_close=feature_close)
            except ValueError as exc:
                parser.error(str(exc))
            print(json.dumps(rows, indent=2))
        return 0
    with closing(connect(args.directory)) as db:
        print(json.dumps(history(db, args.symbol, args.limit), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
