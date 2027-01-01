"""Google identities, first workspace membership and browser sessions."""

from sqlalchemy import Column, ForeignKey, Integer, MetaData, String, Table, Text

from app.db.session import engine

metadata = MetaData()
users = Table(
    "users", metadata,
    Column("user_id", String(36), primary_key=True),
    Column("google_subject", String(255), unique=True, nullable=False),
    Column("email", String(320), nullable=False),
    Column("display_name", String(80)),
)
app_grants = Table(
    "app_grants", metadata,
    Column("user_id", ForeignKey(users.c.user_id), primary_key=True),
    Column("kind", String(12), nullable=False),
    Column("expires", Integer, nullable=False),
    Column("revoked_at", Integer),
)

workspaces = Table(
    "workspaces", metadata,
    Column("workspace_id", String(36), primary_key=True),
    Column("name", String(80), nullable=False),
)
members = Table(
    "workspace_members", metadata,
    Column("workspace_id", ForeignKey(workspaces.c.workspace_id), primary_key=True),
    Column("user_id", ForeignKey(users.c.user_id), primary_key=True),
    Column("role", String(20), nullable=False),
    Column("status", String(20), nullable=False),
)
sessions = Table(
    "account_sessions", metadata,
    Column("digest", String(64), primary_key=True),
    Column("user_id", ForeignKey(users.c.user_id), nullable=False),
    Column("expires", Integer, nullable=False, index=True),
)
challenges = Table(
    "google_login_challenges", metadata,
    Column("digest", String(64), primary_key=True),
    Column("nonce", String(64), nullable=False),
    Column("expires", Integer, nullable=False, index=True),
)

blog_recovery = Table(
    "blog_recovery", metadata,
    Column("user_id", ForeignKey(users.c.user_id), primary_key=True),
    Column("scope", String(64), nullable=False),
    Column("key_hex", String(64), nullable=False),
    Column("expires", Integer, nullable=False),
)

blog_entitlements = Table(
    "blog_entitlements", metadata,
    Column("user_id", ForeignKey(users.c.user_id), primary_key=True),
    Column("paid_until", Integer, nullable=False),
)
blog_submissions = Table(
    "blog_submissions", metadata,
    Column("submission_id", String(36), primary_key=True),
    Column("user_id", ForeignKey(users.c.user_id), nullable=False, index=True),
    Column("title", String(160), nullable=False),
    Column("body", Text, nullable=False),
    Column("submitted_at", Integer, nullable=False),
    Column("status", String(20), nullable=False),
)


if __name__ == "__main__":
    metadata.create_all(engine)
