"""Connections to PostgreSQL."""

from sqlalchemy import URL, Engine, create_engine


def build_engine(url: URL) -> Engine:
    return create_engine(
        url,
        # Replace connections that died, for example after PostgreSQL restarts.
        pool_pre_ping=True,
        connect_args={"connect_timeout": 5},
    )
