"""F1-T3: a fresh database shows the three sample looms."""

from sqlalchemy import text


def test_a_fresh_database_shows_the_sample_looms(database, home, load_samples):
    first = load_samples()

    assert first.returncode == 0, first.stderr
    looms = home()
    assert [(loom.name, loom.strand_count) for loom in looms] == [
        ("Side Project Spec", 8),
        ("Context Engine V1", 7),
        ("Graph RAG & Memory", 6),
    ]
    with database.connect() as connection:
        # Shared strands are stored once, not copied into each loom.
        assert connection.scalar(text("SELECT count(*) FROM strands")) == 16

    again = load_samples()

    assert again.returncode == 1
    assert "already has looms or strands" in again.stderr
    assert home() == looms


def test_samples_never_mix_with_my_own_looms(database, home, load_samples):
    load_samples()
    with database.begin() as connection:
        connection.execute(text("TRUNCATE looms, strands CASCADE"))
        connection.execute(text("INSERT INTO looms (name) VALUES ('My own idea')"))

    refused = load_samples()

    assert refused.returncode == 1
    assert [loom.name for loom in home()] == ["My own idea"]
