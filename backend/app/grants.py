"""Operator-only individual access management. No public invitation tokens."""
import argparse
from collections import Counter
from datetime import datetime
import time

from sqlalchemy import insert, inspect, select, update
from sqlalchemy.orm import Session

from app.db.accounts import app_grants as grants, engine, users


def _matches_table(schema, table):
    columns = {column["name"]: column for column in schema.get_columns(table.name)}
    dialect = schema.bind.dialect
    return (
        set(columns) == set(table.c.keys())
        and schema.get_pk_constraint(table.name)["constrained_columns"] == ["user_id"]
        and all(columns[c.name]["nullable"] == c.nullable and
                columns[c.name]["type"].compile(dialect=dialect) == c.type.compile(dialect=dialect)
                for c in table.c)
    )


def prepare_schema(connection, *, apply=False):
    """Only add the personal grant table to an existing account database."""
    schema = inspect(connection)
    tables = set(schema.get_table_names())
    if (users.name not in tables or not _matches_table(schema, users)
            or not any(key["column_names"] == ["google_subject"]
                       for key in schema.get_unique_constraints(users.name))):
        raise ValueError("Incompatible account schema. Verify the database before continuing.")
    if grants.name not in tables:
        if not apply:
            return "missing"
        grants.create(connection, checkfirst=True)
        schema = inspect(connection)
    if (not _matches_table(schema, grants)
            or not any(fk["constrained_columns"] == ["user_id"] and fk["referred_table"] == users.name
                       and fk["referred_columns"] == ["user_id"] for fk in schema.get_foreign_keys(grants.name))):
        raise ValueError("Incompatible grant schema. No automatic repair.")
    return "ready"


def individual():
    return (users.c.google_subject != "") & ~users.c.google_subject.startswith("beta:")


# Reserved for individual demo accounts only. Never interpret expired paid
# or invited grants as permanent. Existing non-null SQLite schema is unchanged.
MANUAL_DEMO = -1


def expiry(db, user_id):
    return db.scalar(select(grants.c.expires).join(users).where(
        grants.c.user_id == user_id, individual(), grants.c.revoked_at.is_(None),
        ((grants.c.kind == "demo") & (grants.c.expires == MANUAL_DEMO)) |
        (grants.c.kind.in_(("invited", "paid")) & (grants.c.expires > int(time.time())))))


def manage(db, action, user_id, until=None, kind="invited"):
    if not db.scalar(select(users.c.user_id).where(users.c.user_id == user_id, individual())):
        raise ValueError("Choose an existing individual account")
    row = db.execute(select(grants).where(grants.c.user_id == user_id).with_for_update()).first()
    target = update(grants).where(grants.c.user_id == user_id)
    if action == "inspect":
        return "active" if expiry(db, user_id) else "inactive"
    if action == "revoke":
        db.execute(target.where(grants.c.revoked_at.is_(None)).values(revoked_at=int(time.time())))
        return "inactive"
    if action == "grant" and kind == "demo" and until is None:
        if row and row.kind != "demo" and row.revoked_at is None and row.expires > int(time.time()):
            raise ValueError("Revoke existing active access before changing to demo")
        until = MANUAL_DEMO
    elif action != "grant" or kind not in ("invited", "paid") or not until or until <= int(time.time()):
        raise ValueError("Specify a valid kind and future expiry")
    values = dict(expires=until, kind=kind, revoked_at=None)
    if row:
        db.execute(target.values(**values))
    else:
        db.execute(insert(grants).values(user_id=user_id, **values))
    return "active"


def summary(db):
    now = int(time.time())
    counts = Counter()
    for person, end, revoked, kind in db.execute(select(
            individual(), grants.c.expires, grants.c.revoked_at, grants.c.kind
    ).select_from(users.outerjoin(grants))):
        reason = ("shared" if not person else "ungranted" if end is None else
                  "revoked" if revoked is not None else
                  "demo" if kind == "demo" and end == MANUAL_DEMO else
                  "expired" if end <= now else
                  "active" if kind in ("invited", "paid") else "invalid")
        counts[reason] += 1
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("prepare", "preview", "inspect", "grant", "revoke"))
    parser.add_argument("--kind", choices=("invited", "paid", "demo"), default="invited")
    parser.add_argument("--until", type=datetime.fromisoformat)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    if args.action == "prepare":
        from pathlib import Path
        if engine.dialect.name == "sqlite" and not Path(engine.url.database or "").is_file():
            parser.error("Expected an existing account database file")
        with engine.begin() as connection:
            result = prepare_schema(connection, apply=args.apply)
        print("Grant schema", result)
        return
    with Session(engine) as db:
        if args.action == "preview":
            print(summary(db))
            return
        if args.kind == "demo" and args.until:
            parser.error("Demo access is manually revoked. Omit --until.")
        if args.action == "grant" and args.kind != "demo" and (not args.until or args.until.utcoffset() is None):
            parser.error("--until must include a UTC offset")
        from getpass import getpass
        user_id = getpass("Verified individual user ID: ").strip()
        result = manage(db, args.action, user_id,
                        int(args.until.timestamp()) if args.until else None, args.kind)
        if args.apply:
            db.commit()
        print("Applied" if args.apply else "Preview only", result)


if __name__ == "__main__":
    main()
