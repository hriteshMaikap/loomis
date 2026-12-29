"""F2-T1: looms can be created, edited, archived and restored."""

import httpx
from sqlalchemy import text


def names(api: httpx.Client, **params) -> list[str]:
    return [loom["name"] for loom in api.get("/looms", params=params).json()]


def test_creating_a_loom_needs_only_a_name(database, start_loomis):
    with httpx.Client(base_url=f"{start_loomis().url}/api") as api:
        created = api.post("/looms", json={"name": "  Running club "})

        assert created.status_code == 201
        assert created.json()["name"] == "Running club"
        assert names(api) == ["Running club"]

        for refused in ({}, {"name": ""}, {"name": "   "}, {"name": "x" * 121}):
            assert api.post("/looms", json=refused).status_code == 422
        # Two looms may share a name. Their ids tell them apart.
        again = api.post("/looms", json={"name": "Running club", "goal": "Run 10k"})
        assert again.status_code == 201
        assert again.json()["id"] != created.json()["id"]
        assert names(api) == ["Running club", "Running club"]


def test_editing_changes_only_what_is_sent(database, start_loomis):
    with httpx.Client(base_url=f"{start_loomis().url}/api") as api:
        first = api.post("/looms", json={"name": "First", "goal": "Keep me"}).json()["id"]
        api.post("/looms", json={"name": "Second"})
        assert names(api) == ["Second", "First"]

        edited = api.patch(f"/looms/{first}", json={"problem": "No time", "limits": ["Evenings"]})

        assert edited.status_code == 200
        saved = api.get(f"/looms/{first}").json()
        assert (saved["name"], saved["goal"]) == ("First", "Keep me")
        assert (saved["problem"], saved["limits"]) == ("No time", ["Evenings"])
        # An edit is activity, so the loom moves up.
        assert names(api) == ["First", "Second"]

        assert api.patch(f"/looms/{first}", json={"name": " "}).status_code == 422
        assert api.patch(f"/looms/{first}", json={"name": None}).status_code == 422
        assert api.get(f"/looms/{first}").json() == saved
        assert api.patch(f"/looms/{first}", json={"goal": ""}).json()["goal"] == ""
        assert api.patch("/looms/999", json={"goal": "x"}).status_code == 404


def test_archiving_hides_a_loom_and_restoring_brings_it_back_whole(
    database, load_samples, start_loomis
):
    load_samples()
    with httpx.Client(base_url=f"{start_loomis().url}/api") as api:
        before = api.get("/looms").json()
        loom = before[-1]

        assert api.put(f"/looms/{loom['id']}/archive").status_code == 200
        assert loom["name"] not in names(api)
        assert names(api, archived=True) == [loom["name"]]
        with database.connect() as connection:
            assert connection.scalar(text("SELECT count(*) FROM strands")) == 16

        assert api.delete(f"/looms/{loom['id']}/archive").status_code == 200
        # Same strands, same last activity, same place.
        assert api.get("/looms").json() == before
        assert api.put("/looms/999/archive").status_code == 404
