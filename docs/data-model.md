# Data model

Status: **accepted for basic displays** (US-1, F1-T1). Review it again when the first AI feature starts. The reasons behind it are in the decision log under F1 in [US-1](stories/US-1-looms-home.md).

```
looms ──< loom_strands >── strands
```

## The rule for where a column lives

Ask what the fact depends on.

| It depends on | It lives in | Example |
|---|---|---|
| the strand alone | `strands` | its title |
| the loom alone | `looms` | its goal |
| both together | `loom_strands` | when it was added here, what it means here |

This is second normal form: with a two-part key, every other column must depend on the whole key.
It also decides what an edit changes: a `strands` edit shows everywhere, and a `loom_strands` edit shows only in that loom.

## What can be edited

| Field | Changes |
|---|---|
| Strand title, source link | everywhere |
| Text of my own notes | everywhere |
| Captured text of a paper, article or thread | not editable, because it is the evidence |
| Takeaway: what this strand means for this loom | only in this loom |

## Tables for F1

```sql
CREATE TABLE looms (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL CHECK (btrim(name) <> ''),
  goal        text NOT NULL DEFAULT '',
  problem     text NOT NULL DEFAULT '',
  limits      text[] NOT NULL DEFAULT '{}',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz
);

CREATE TABLE strands (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind         text NOT NULL CHECK (kind IN ('paper', 'note', 'article', 'social', 'media')),
  title        text NOT NULL CHECK (btrim(title) <> ''),
  content      text NOT NULL,
  source_label text NOT NULL DEFAULT '',
  source_url   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE loom_strands (
  loom_id    bigint NOT NULL REFERENCES looms (id) ON DELETE CASCADE,
  strand_id  bigint NOT NULL REFERENCES strands (id) ON DELETE CASCADE,
  takeaway   text,
  added_by   text NOT NULL DEFAULT 'me' CHECK (added_by IN ('me', 'loomis')),
  added_at   timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (loom_id, strand_id)
);

-- The primary key already serves "strands in this loom". This serves "looms using this strand".
CREATE INDEX loom_strands_strand_id_idx ON loom_strands (strand_id);
```

- **IDs** come from a sequence, so a deleted strand's number is not handed out again and old citations can't point to the wrong idea.
- **Deleting** a loom or a strand removes only its memberships. The app archives looms and never deletes a strand along with one.
- **Fixed lists** are `CHECK` constraints instead of Postgres enum types, because values are easier to change later.
- **`updated_at`** is set by the application on every edit.

## The home page query

Count and last activity are calculated, never stored. Activity means adding a strand, or editing the loom or a takeaway in it. Opening a loom does not count, and neither does editing a shared strand.

```sql
SELECT l.id, l.name, l.goal,
       count(ls.strand_id) AS strand_count,
       greatest(l.updated_at, max(ls.updated_at)) AS last_activity
FROM looms l
LEFT JOIN loom_strands ls ON ls.loom_id = l.id
WHERE l.archived_at IS NULL
GROUP BY l.id
ORDER BY last_activity DESC, l.id DESC;  -- on a tie, the newer loom comes first
```

## Added later, without reshaping the tables above

| Feature | Adds |
|---|---|
| F3 | `strand_readings` (what a model extracted), `strand_links`, `concepts`, `strand_concepts` |
| F4 | `loom_summaries` |
| F5, F6 | `strand_embeddings` (pgvector), a text search index on `strands`, `conversations`, `messages`, `message_citations` |
| Hosting | `users`, and an owner on `looms` and `strands` |

Anything a model derives from a strand also stores a hash of the text it read. If the strand is edited, the hashes differ and we know to redo it.
