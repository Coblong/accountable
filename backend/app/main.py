"""The FastAPI app. `app` is what uvicorn runs; tests call create_app() with their own database."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import config
from .db import has_tables, init_db, make_engine
from .errors import install_error_handlers
from .routers import activities, contacts, dashboard, deals, meta, organizations, testing


def prepare_database(engine) -> bool:
    """Create the tables and load the sample data when the database is new (DAT-2).
    Returns True when it seeded."""
    if has_tables(engine):
        return False
    from .seed import seed

    init_db(engine)
    with engine.begin() as conn:
        seed(conn, config.today())
    return True


def create_app(database_url: str | None = None) -> FastAPI:
    engine = make_engine(database_url or config.database_url())

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        prepare_database(engine)
        yield
        engine.dispose()

    app = FastAPI(title="VOGO CRM", lifespan=lifespan)
    app.state.engine = engine
    # Only answer requests addressed to this machine by name, so a web page that points
    # its own domain at 127.0.0.1 (DNS rebinding) can't read or change the data.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
    install_error_handlers(app)

    for module in (meta, organizations, contacts, deals, activities, dashboard):
        app.include_router(module.router, prefix="/api")
    if config.test_mode():
        app.include_router(testing.router, prefix="/api")
    return app


app = create_app()
