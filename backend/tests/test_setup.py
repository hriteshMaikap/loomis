"""F1-T2: loomis starts with one command and creates its tables."""

import httpx
import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError


def test_one_command_starts_loomis_on_an_empty_database(database, home, start_loomis):
    loomis = start_loomis()

    response = httpx.get(f"{loomis.url}/health")

    assert response.status_code == 200
    assert response.json() == {"healthy": True, "checks": {"database": True}}
    assert home() == []


def test_saved_looms_survive_a_restart(database, home, start_loomis):
    first = start_loomis()
    with database.begin() as connection:
        connection.execute(text("""
            WITH loom AS (INSERT INTO looms (name) VALUES ('Context Engine') RETURNING id),
                 strand AS (INSERT INTO strands (kind, title, content)
                            VALUES ('note', 'Prune first', 'Keep or drop.') RETURNING id)
            INSERT INTO loom_strands (loom_id, strand_id) SELECT loom.id, strand.id FROM loom, strand
        """))
    first.stop()

    start_loomis()

    assert [(loom.name, loom.strand_count) for loom in home()] == [("Context Engine", 1)]


def test_the_tables_protect_what_i_save(database, start_loomis):
    start_loomis()
    with database.begin() as connection:
        connection.execute(text("INSERT INTO looms (name) VALUES ('One'), ('Two')"))
        connection.execute(text(
            "INSERT INTO strands (kind, title, content) VALUES ('note', 'Shared', 'Text')"
        ))
        connection.execute(text(
            "INSERT INTO loom_strands (loom_id, strand_id) VALUES (1, 1), (2, 1)"
        ))

    for refused in (
        "INSERT INTO looms (name) VALUES ('  ')",
        "INSERT INTO strands (kind, title, content) VALUES ('tweet', 'Title', 'Text')",
        "INSERT INTO loom_strands (loom_id, strand_id) VALUES (1, 1)",
        "INSERT INTO loom_strands (loom_id, strand_id) VALUES (1, 99)",
    ):
        with pytest.raises(IntegrityError), database.begin() as connection:
            connection.execute(text(refused))

    with database.begin() as connection:
        connection.execute(text("DELETE FROM looms WHERE id = 1"))
    with database.connect() as connection:
        assert connection.scalar(text("SELECT count(*) FROM strands")) == 1
        assert connection.scalar(text("SELECT count(*) FROM loom_strands")) == 1
