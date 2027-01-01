"""One isolated, synthetic account. USD amounts are in hundred-millionths.

Prices in cents times 0.001-unit lots times 1000 give exact cash units.
A multiplier of 1001 or 999 includes the 0.1% fee on either side.
"""
from decimal import Decimal
from dataclasses import replace
from contextlib import closing
import sqlite3
import json
from uuid import UUID, uuid4

import httpx

from app.ai.paper_bot import FIXTURE_MODEL, Session, history, run_tick
from app.ai.paper_proposal import PaperMarket, PaperWallet, plan_paper
from app.db.ai_audit import AuditLedger

USD = 100_000_000
PAIRS = {"BTCUSD": (6240000, 2000), "ETHUSD": (320000, 200), "SOLUSD": (14800, 10)}
MOVES = (0, -3, -6, 0, 4, 8, 2, -4)
DEPTH = 10


def prices(step, symbol):
    start, spread = PAIRS[symbol]
    bid = start + spread * MOVES[step % len(MOVES)]
    return bid, bid + spread


def dollars(value):
    return format(Decimal(value) / USD, "f")


class DemoBook:
    def __init__(self, path):
        if path.is_symlink():
            raise ValueError("Refusing linked database")
        if path.exists():
            with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
                if db.execute("PRAGMA application_id").fetchone()[0] != 141004:
                    raise ValueError("Expected a dedicated simulation database")
        else:
            with closing(sqlite3.connect(path)) as db:
                db.execute("PRAGMA application_id=141004")
        self.audit = AuditLedger(path)
        self.audit.prepare()
        with self.audit._db() as db:
            db.executescript("""
              CREATE TABLE IF NOT EXISTS demo_state(
                id INTEGER PRIMARY KEY CHECK(id=1), owner TEXT, actor TEXT,
                revision INTEGER DEFAULT 0, step INTEGER DEFAULT 0, favorite TEXT DEFAULT 'BTCUSD',
                due INTEGER, last_run TEXT DEFAULT 'Off');
              CREATE TABLE IF NOT EXISTS demo_schedule(
                id INTEGER PRIMARY KEY CHECK(id=1), last_step INTEGER);
              CREATE TABLE IF NOT EXISTS demo_orders(
                id TEXT PRIMARY KEY, symbol TEXT, side TEXT, price INTEGER,
                lots INTEGER, remaining INTEGER, state TEXT, created INTEGER);
              CREATE TABLE IF NOT EXISTS demo_events(
                sequence INTEGER PRIMARY KEY, at INTEGER, kind TEXT, order_id TEXT,
                symbol TEXT, cash INTEGER, lots INTEGER, fee INTEGER, price INTEGER);
            """)
            db.execute("BEGIN IMMEDIATE")
            if db.execute("INSERT OR IGNORE INTO demo_state(id,owner,actor) VALUES(1,?,?)",
                          (str(uuid4()), str(uuid4()))).rowcount:
                db.execute("INSERT INTO demo_events(at,kind,cash,symbol,lots,fee) "
                           "VALUES(unixepoch(),'opening',?,'BTCUSD',20,0)", (10000 * USD,))
            row = self.state(db)
            self.session = Session(UUID(row["owner"]), UUID(row["actor"]),
                                   lambda owner, actor: (str(owner), str(actor)) == (row["owner"], row["actor"]))

    @staticmethod
    def state(db):
        return db.execute("SELECT * FROM demo_state WHERE id=1").fetchone()

    def snapshot(self, db, now):
        state = self.state(db)
        cash = db.execute("SELECT sum(cash) FROM demo_events").fetchone()[0]
        held = dict(db.execute("SELECT symbol,sum(lots) FROM demo_events GROUP BY symbol"))
        locked = dict.fromkeys(PAIRS, 0)
        reserved = 0
        orders = db.execute("SELECT * FROM demo_orders WHERE state='open' ORDER BY rowid").fetchall()
        for order in orders:
            if order["side"] == "bid":
                reserved += order["remaining"] * order["price"] * 1001
            else:
                locked[order["symbol"]] += order["remaining"]
        wallet = PaperWallet(dollars(cash), dollars(reserved), 500, 1000)
        markets = []
        for symbol in PAIRS:
            bid, ask = prices(state["step"], symbol)
            markets.append(PaperMarket(symbol, now, Decimal(bid)/100, Decimal(ask)/100,
                1000000, "0.01", "0.001", "0.001", 1, "0.001", 1000,
                Decimal(held.get(symbol, 0))/1000, Decimal(locked[symbol])/1000, 1000))
        return state, wallet, markets, orders

    def observe(self, quotes, now, max_age):
        """Indicative passive sizes only. Never update the replay or write a fill."""
        if set(quotes) != set(PAIRS):
            raise ValueError("Incomplete snapshot")
        with self.audit._db("ro") as db:
            db.execute("BEGIN")
            state, wallet, markets, orders = self.snapshot(db, now)
        observations = []
        for m in markets:
            q = quotes[m.symbol]
            if (q.symbol != m.symbol or not 0 <= now - q.quoted_at <= max_age
                    or not 0 < q.bid < q.ask):
                raise ValueError("Invalid quote")
            observations.append(replace(m, quoted_at=q.quoted_at, bid=Decimal(q.bid)/100,
                                        ask=Decimal(q.ask)/100))
        plans = plan_paper(wallet, observations, favorites=[], now=now, max_age=max_age)
        blocked = {(o["symbol"], o["side"]) for o in orders}
        rows = []
        for plan in sorted(plans, key=lambda p: ((p.ask-p.bid)/p.bid, p.symbol)):
            rows.append({"symbol": plan.symbol, "at": plan.quoted_at,
                         "bid": f"{plan.bid:.2f}", "ask": f"{plan.ask:.2f}",
                         "spread_bps": f"{(plan.ask-plan.bid)*10000/plan.bid:.3f}",
                         "bid_units": "0" if (plan.symbol, "bid") in blocked else str(plan.bid_units),
                         "ask_units": "0" if (plan.symbol, "ask") in blocked else str(plan.ask_units)})
        return {"revision": state["revision"], "quotes": rows, "as_of": now}

    def view(self, now):
        with self.audit._db("ro") as db:
            db.execute("BEGIN")
            s, wallet, markets, orders = self.snapshot(db, now)
            plans = plan_paper(wallet, markets, favorites=[s["favorite"]], now=now)
            events = [dict(r) for r in db.execute("SELECT e.*,o.lots AS original,o.remaining,o.state FROM demo_events e LEFT JOIN demo_orders o ON o.id=e.order_id ORDER BY sequence DESC LIMIT 50")]
            holdings = {m.symbol: str(m.holdings) for m in markets}
        runs = []
        for r in history(self.session, self.audit):
            answer = json.loads(r["response"]) if r["response"] else {}
            runs.append({"at": r["started"], "status": r["status"], "ranked": answer.get("ranked", []),
                         "automatic": r["scheduled"]})
        curve = [prices(i, s["favorite"])[0] / 100 for i in range(max(-12, s["step"]-24), s["step"]+1)]
        return {"curve": curve, "revision": s["revision"], "step": s["step"], "favorite": s["favorite"],
                "due": s["due"], "last": s["last_run"], "cash": str(wallet.cash),
                "reserved": str(wallet.reserved_cash), "spendable": str(plans[0].spendable),
                "pairs": [{"symbol": p.symbol, "held": holdings[p.symbol], "available": str(p.available_units),
                           "bid": str(p.bid), "ask": str(p.ask), "bidLots": int(p.bid_units*1000),
                           "askLots": int(p.ask_units*1000)} for p in plans],
                "orders": [dict(o) for o in orders], "events": events, "runs": runs}

    def change(self, action, revision, now, *, symbol="", side="", lots=0, order_id=""):
        with self.audit._db() as db:
            db.execute("BEGIN IMMEDIATE")
            s, wallet, markets, orders = self.snapshot(db, now)
            if type(revision) is not int or s["revision"] != revision:
                raise ValueError("The book changed. Refresh and review again.")
            if action == "place":
                if symbol not in PAIRS or side not in ("bid", "ask") or type(lots) is not int or lots <= 0:
                    raise ValueError("Invalid order")
                plan = next(p for p in plan_paper(wallet, markets, favorites=[], now=now) if p.symbol == symbol)
                maximum = plan.bid_units if side == "bid" else plan.ask_units
                price = prices(s["step"], symbol)[side == "ask"]
                if lots > maximum * 1000 or lots * price < 100000:
                    raise ValueError("Order exceeds available size or is below $1")
                if any(o["symbol"] == symbol and o["side"] == side for o in orders):
                    raise ValueError("Cancel the open order on this side first")
                oid = uuid4().hex
                db.execute("INSERT INTO demo_orders VALUES(?,?,?,?,?,?,'open',?)",
                           (oid, symbol, side, price, lots, lots, now))
                self.event(db, now, side, oid, symbol, price)
            elif action == "cancel":
                order = next((o for o in orders if o["id"] == order_id), None)
                if not order:
                    raise ValueError("Order is no longer open")
                db.execute("UPDATE demo_orders SET state='cancelled' WHERE id=?", (order_id,))
                self.event(db, now, "cancel", order_id, order["symbol"], order["price"])
            elif action == "step":
                db.execute("UPDATE demo_state SET step=step+1")
                for order in orders:
                    self.match(db, order, s["step"] + 1, now)
            elif action == "favorite" and symbol in PAIRS:
                db.execute("UPDATE demo_state SET favorite=?", (symbol,))
            elif action in ("start", "pause"):
                db.execute("UPDATE demo_state SET due=?,last_run=?",
                           (now + 3600 if action == "start" else None, "Scheduled" if action == "start" else "Paused"))
            else:
                raise ValueError("Unknown action")
            db.execute("UPDATE demo_state SET revision=revision+1")

    @staticmethod
    def event(db, now, kind, oid, symbol, price, cash=0, lots=0, fee=0):
        db.execute("INSERT INTO demo_events(at,kind,order_id,symbol,cash,lots,fee,price) VALUES(?,?,?,?,?,?,?,?)",
                   (now, kind, oid, symbol, cash, lots, fee, price))

    def match(self, db, order, step, now):
        bid, ask = prices(step, order["symbol"])
        buy = order["side"] == "bid"
        if (buy and ask > order["price"]) or (not buy and bid < order["price"]):
            return
        lots = min(DEPTH, order["remaining"])
        price = ask if buy else bid
        fee = lots * price
        remaining = order["remaining"] - lots
        db.execute("UPDATE demo_orders SET remaining=?,state=? WHERE id=?",
                   (remaining, "open" if remaining else "filled", order["id"]))
        self.event(db, now, "buy" if buy else "sell", order["id"], order["symbol"], price,
                   fee * (-1001 if buy else 999), lots if buy else -lots, fee)

    def recover_fixture(self, now):
        """Resolve abandoned mock runs only. Never retry a provider request."""
        with self.audit._db() as db:
            db.execute("BEGIN IMMEDIATE")
            rows = db.execute("""SELECT call_id, payload FROM ai_attempts JOIN ai_calls ON id=call_id
                               WHERE owner=? AND actor=? AND status='pending' AND started<=?""",
                              (str(self.session.owner), str(self.session.actor), now - 300)).fetchall()
            for row in rows:
                if json.loads(row["payload"]).get("model") == FIXTURE_MODEL:
                    db.execute("UPDATE ai_attempts SET status='interrupted' WHERE call_id=?", (row["call_id"],))
            db.execute("""UPDATE demo_state SET last_run='Interrupted'
                          WHERE last_run='Running' AND due<=?""", (now + 3300,))

    def research(self, now, scheduled=False):
        with self.audit._db() as db:
            db.execute("BEGIN IMMEDIATE")
            s, wallet, markets, _ = self.snapshot(db, now)
            if scheduled:
                if s["due"] is None or now < s["due"]:
                    return "idle"
                prior = db.execute("SELECT last_step FROM demo_schedule WHERE id=1").fetchone()
                if prior and prior[0] == s["step"]:
                    db.execute("UPDATE demo_state SET due=?,last_run='No new market step'", (now + 3600,))
                    return "unchanged"
                db.execute("UPDATE demo_state SET due=?, last_run='Running' WHERE id=1", (now + 3600,))
        def reply(request):
            rows = json.loads(json.loads(request.content)["messages"][1]["content"])
            rows.sort(key=lambda r: Decimal(r["ask"])/Decimal(r["bid"]))
            content = json.dumps({"ranked": [r["symbol"] for r in rows]})
            return httpx.Response(200, json={"model": FIXTURE_MODEL, "usage": {"cost": 0},
                "choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": content}}]})
        status = "Skipped"
        try:
            result = run_tick(self.session, self.audit, wallet, markets, [s["favorite"]],
                              request_id=uuid4(), model=FIXTURE_MODEL, scheduled=scheduled,
                              transport=httpx.MockTransport(reply), clock=lambda: now)
            status = result["status"]
            return status
        finally:
            if scheduled:
                with self.audit._db() as db:
                    claimed = db.execute("UPDATE demo_state SET last_run=? WHERE due=? AND last_run='Running'",
                                         (status, now + 3600)).rowcount
                    if claimed and status in ("review", "abstain"):
                        db.execute("INSERT OR REPLACE INTO demo_schedule VALUES(1,?)", (s["step"],))
