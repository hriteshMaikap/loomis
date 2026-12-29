"""F1-T4: the API lists looms with their strand count and last activity."""

from datetime import UTC, datetime

import httpx
from sqlalchemy import text


def test_with_no_looms_the_list_is_empty(database, start_loomis):
    response = httpx.get(f"{start_loomis().url}/api/looms")

    assert response.status_code == 200
    assert response.json() == []


def test_the_sample_looms_are_listed_with_count_and_activity(
    database, load_samples, start_loomis
):
    load_samples()

    looms = httpx.get(f"{start_loomis().url}/api/looms").json()

    assert [(loom["name"], loom["strand_count"]) for loom in looms] == [
        ("Side Project Spec", 8),
        ("Context Engine V1", 7),
        ("Graph RAG & Memory", 6),
    ]
    assert looms[1]["goal"] == "Ship state-aware retrieval prototype"
    ages = [
        (datetime.now(UTC) - datetime.fromisoformat(loom["last_activity"])).days
        for loom in looms
    ]
    assert ages == [3, 3, 6]

    # The home page draws each strand, and a shared one runs into both looms.
    drawn = [{thread["strand_id"] for thread in loom["threads"]} for loom in looms]
    assert [len(strands) for strands in drawn] == [8, 7, 6]
    assert len(set.union(*drawn)) == 16
    assert {thread["kind"] for loom in looms for thread in loom["threads"]} == {
        "paper", "note", "article", "social", "media",
    }


def test_only_activity_inside_a_loom_moves_it_up(database, start_loomis):
    """The rule agreed in D5."""
    url = f"{start_loomis().url}/api/looms"

    def change(sql: str) -> list[tuple[str, int]]:
        with database.begin() as connection:
            connection.execute(text(sql))
        return [(loom["name"], loom["strand_count"]) for loom in httpx.get(url).json()]

    # An empty loom is listed too, and archived ones are not.
    assert change("""
        INSERT INTO looms (name, updated_at, archived_at) VALUES
            ('Old', now() - interval '9 days', NULL),
            ('Recent', now() - interval '5 days', NULL),
            ('Archived', now(), now())
    """) == [("Recent", 0), ("Old", 0)]

    # Adding a strand counts, even though the loom's own row is untouched.
    assert change("""
        WITH strand AS (INSERT INTO strands (kind, title, content)
                        VALUES ('note', 'Shared', 'Text') RETURNING id)
        INSERT INTO loom_strands (loom_id, strand_id, updated_at)
        SELECT looms.id, strand.id,
               now() - CASE name WHEN 'Old' THEN interval '3 days' ELSE interval '4 days' END
        FROM looms, strand WHERE archived_at IS NULL
    """) == [("Old", 1), ("Recent", 1)]

    # Editing a takeaway counts, for that loom only.
    assert change("""
        UPDATE loom_strands SET takeaway = 'Use this here', updated_at = now() - interval '2 days'
        WHERE loom_id = (SELECT id FROM looms WHERE name = 'Recent')
    """) == [("Recent", 1), ("Old", 1)]

    # Editing the shared strand itself does not.
    before = httpx.get(url).json()
    change("UPDATE strands SET title = 'New title', updated_at = now()")
    assert httpx.get(url).json() == before

    # Editing the loom counts.
    assert change("UPDATE looms SET goal = 'Ship', updated_at = now() WHERE name = 'Old'") == [
        ("Old", 1),
        ("Recent", 1),
    ]
