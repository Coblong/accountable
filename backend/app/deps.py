"""Shared FastAPI dependencies."""

from datetime import date

from fastapi import Request
from sqlalchemy import Engine

from . import config


def get_engine(request: Request) -> Engine:
    return request.app.state.engine


def get_today() -> date:
    return config.today()
