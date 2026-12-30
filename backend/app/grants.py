"""Operator-only individual access management. No public invitation tokens."""
import argparse
from collections import Counter
from datetime import datetime
import time

from sqlalchemy import insert, select, update
from sqlalchemy.orm import Session

from app.db.accounts import app_grants as grants, engine, users


def individual():
    return (users.c.google_subject != "") & ~users.c.google_subject.startswith("beta:")


def expiry(db, user_id):
    return db.scalar(select(grants.c.expires).join(users).where(
        grants.c.user_id == user_id, individual(), grants.c.revoked_at.is_(None),
        grants.c.kind.in_(("invited", "paid")), grants.c.expires > int(time.time())))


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
    if action != "grant" or kind not in ("invited", "paid") or not until or until <= int(time.time()):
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
                  "revoked" if revoked is not None else "expired" if end <= now else
                  "active" if kind in ("invited", "paid") else "invalid")
        counts[reason] += 1
    return dict(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("preview", "inspect", "grant", "revoke"))
    parser.add_argument("--kind", choices=("invited", "paid"), default="invited")
    parser.add_argument("--until", type=datetime.fromisoformat)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    with Session(engine) as db:
        if args.action == "preview":
            print(summary(db))
            return
        if args.action == "grant" and (not args.until or args.until.utcoffset() is None):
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
