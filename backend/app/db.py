"""Tables and the engine. SQLAlchemy Core with generic types only, so the same
schema works on SQLite now and Postgres (Supabase) later."""

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    Engine,
    Enum,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
    inspect,
)

from .stages import KIND_KEYS, STAGE_KEYS, STATUS_KEYS

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("website", String(500)),
    Column("industry", String(100)),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("email", String(320)),
    Column("phone", String(50)),
    Column("job_title", String(100)),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="SET NULL"),
        index=True,
    ),
    Column(
        "status",
        Enum(*STATUS_KEYS, name="contact_status", create_constraint=True),
        nullable=False,
    ),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column(
        "organization_id",
        Integer,
        ForeignKey("organizations.id", ondelete="SET NULL"),
        index=True,
    ),
    Column(
        "contact_id",
        Integer,
        ForeignKey("contacts.id", ondelete="SET NULL"),
        index=True,
    ),
    Column(
        "stage",
        Enum(*STAGE_KEYS, name="deal_stage", create_constraint=True),
        nullable=False,
    ),
    Column("value_pence", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False, default=0),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
    CheckConstraint("value_pence >= 0", name="deal_value_not_negative"),
    CheckConstraint("probability >= 0 AND probability <= 100", name="deal_probability_range"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column(
        "kind",
        Enum(*KIND_KEYS, name="activity_kind", create_constraint=True),
        nullable=False,
    ),
    Column(
        "contact_id",
        Integer,
        ForeignKey("contacts.id", ondelete="SET NULL"),
        index=True,
    ),
    Column(
        "deal_id",
        Integer,
        ForeignKey("deals.id", ondelete="CASCADE"),
        index=True,
    ),
    Column("description", Text, nullable=False),
    Column("occurred_on", Date, nullable=False),
    Column("follow_up_on", Date),
    Column("follow_up_done", Boolean, nullable=False, default=False),
    Column("created_at", DateTime, nullable=False),
    Column("updated_at", DateTime, nullable=False),
)

# Deleting a record's rows in this order never trips a foreign key.
TABLES_CHILD_FIRST = [activities, deals, contacts, organizations]


def make_engine(url: str) -> Engine:
    is_sqlite = url.startswith("sqlite")
    connect_args = {"check_same_thread": False} if is_sqlite else {}
    engine = create_engine(url, connect_args=connect_args)
    if is_sqlite:
        # The only SQLite-specific line in the backend: SQLite leaves foreign keys off.
        @event.listens_for(engine, "connect")
        def _foreign_keys_on(dbapi_conn, _record):
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return engine


def has_tables(engine: Engine) -> bool:
    return inspect(engine).has_table("organizations")


def init_db(engine: Engine) -> None:
    metadata.create_all(engine)
