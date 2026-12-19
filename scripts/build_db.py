#!/usr/bin/env python3
"""Build shikshapatri.db from verses.json and app.js (one-time migration / rebuild helper)."""
import json
import sqlite3
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "shikshapatri.db"
VERSES_PATH = ROOT / "verses.json"
APP_JS_PATH = ROOT / "app.js"

SCHEMA = """
PRAGMA foreign_keys = ON;

CREATE TABLE app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE topics (
  id INTEGER PRIMARY KEY,
  start_shloka INTEGER NOT NULL,
  end_shloka INTEGER NOT NULL,
  title_en TEXT NOT NULL,
  title_gu TEXT NOT NULL,
  color TEXT NOT NULL,
  default_prompt_en TEXT NOT NULL,
  default_prompt_gu TEXT NOT NULL
);

CREATE TABLE shlokas (
  id INTEGER PRIMARY KEY,
  topic_id INTEGER NOT NULL REFERENCES topics(id),
  kids_en TEXT NOT NULL,
  kids_gu TEXT NOT NULL,
  sanskrit TEXT NOT NULL,
  orig_en TEXT NOT NULL,
  orig_gu TEXT NOT NULL,
  alt_en TEXT,
  alt_gu TEXT,
  prompt_en TEXT,
  prompt_gu TEXT,
  is_adult_rule INTEGER NOT NULL DEFAULT 0 CHECK (is_adult_rule IN (0, 1)),
  image_path TEXT NOT NULL
);

CREATE TABLE quiz_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shloka_id INTEGER NOT NULL REFERENCES shlokas(id),
  question_en TEXT NOT NULL,
  question_gu TEXT NOT NULL,
  explanation_en TEXT,
  explanation_gu TEXT,
  difficulty INTEGER NOT NULL DEFAULT 1 CHECK (difficulty BETWEEN 1 AND 3),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE quiz_options (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question_id INTEGER NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL,
  text_en TEXT NOT NULL,
  text_gu TEXT NOT NULL,
  is_correct INTEGER NOT NULL DEFAULT 0 CHECK (is_correct IN (0, 1)),
  UNIQUE (question_id, sort_order)
);

CREATE TABLE quiz_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  shloka_id INTEGER NOT NULL,
  question_id INTEGER NOT NULL,
  selected_option_id INTEGER,
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  answered_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_shlokas_topic ON shlokas(topic_id);
CREATE INDEX idx_quiz_questions_shloka ON quiz_questions(shloka_id);
CREATE INDEX idx_quiz_options_question ON quiz_options(question_id);
CREATE INDEX idx_quiz_responses_shloka ON quiz_responses(shloka_id);
CREATE INDEX idx_quiz_responses_question ON quiz_responses(question_id);
"""


def extract_metadata() -> dict:
    """Load topics, custom prompts, and alt descriptions from existing DB or legacy app.js."""
    if DB_PATH.exists():
        conn = sqlite3.connect(DB_PATH)
        try:
            topics = [
                [r[0], r[1], r[2], r[3], r[4], r[5]]
                for r in conn.execute(
                    "SELECT start_shloka, title_en, title_gu, color, default_prompt_en, default_prompt_gu FROM topics ORDER BY id"
                )
            ]
            prompts = {
                str(r[0]): [r[1], r[2]]
                for r in conn.execute(
                    "SELECT id, prompt_en, prompt_gu FROM shlokas WHERE prompt_en IS NOT NULL ORDER BY id"
                )
            }
            descriptions = [
                [r[0], r[1]]
                for r in conn.execute("SELECT alt_en, alt_gu FROM shlokas ORDER BY id")
            ]
            if len(topics) == 9 and len(descriptions) == 212:
                return {"topics": topics, "prompts": prompts, "descriptions": descriptions}
        finally:
            conn.close()

    src = APP_JS_PATH.read_text(encoding="utf-8")
    topics_start = src.index("const topics=[")
    topics_end = src.index("\nconst end=", topics_start)
    topics_code = src[topics_start:topics_end]

    q_start = src.index("function question(k,x){\nlet a={")
    q_obj_start = src.index("{", q_start + len("function question(k,x){\n"))
    q_obj_end = src.index("}[k]", q_obj_start) + 1
    prompts_code = "const prompts=" + src[q_obj_start:q_obj_end]

    d_start = src.index("const descriptions=[")
    d_end = src.index("function scene(", d_start)
    desc_code = src[d_start:d_end]

    script = f"""
{topics_code}
{prompts_code}
{desc_code}
console.log(JSON.stringify({{ topics, prompts, descriptions }}));
"""
    out = subprocess.check_output(["node", "-e", script], text=True)
    return json.loads(out)


def main() -> None:
    verses = json.loads(VERSES_PATH.read_text(encoding="utf-8"))
    extracted = extract_metadata()
    topics = extracted["topics"]
    prompts = extracted["prompts"]
    descriptions = extracted["descriptions"]

    if len(verses) != 212:
        raise SystemExit(f"Expected 212 verses, got {len(verses)}")
    if len(descriptions) != 212:
        raise SystemExit(f"Expected 212 descriptions, got {len(descriptions)}")

    tmp_path = DB_PATH.with_suffix(".db.tmp")
    if tmp_path.exists():
        tmp_path.unlink()

    conn = sqlite3.connect(tmp_path)
    try:
        conn.executescript(SCHEMA)
        conn.executemany(
            "INSERT INTO app_meta (key, value) VALUES (?, ?)",
            [
                ("schema_version", "1"),
                ("total_shlokas", str(len(verses))),
                ("total_topics", str(len(topics))),
                ("source", "shikshapatri-kids + vachanamrut.in"),
            ],
        )

        for idx, t in enumerate(topics):
            start_s = int(t[0])
            end_s = (int(topics[idx + 1][0]) if idx + 1 < len(topics) else 213) - 1
            conn.execute(
                """INSERT INTO topics
                   (id, start_shloka, end_shloka, title_en, title_gu, color, default_prompt_en, default_prompt_gu)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                (idx, start_s, end_s, t[1], t[2], t[3], t[4], t[5]),
            )

        for k, v in enumerate(verses, start=1):
            topic_id = max(i for i, t in enumerate(topics) if int(t[0]) <= k)
            alt = descriptions[k - 1]
            p = prompts.get(str(k))
            adult = 1 if 123 <= k < 203 else 0
            conn.execute(
                """INSERT INTO shlokas
                   (id, topic_id, kids_en, kids_gu, sanskrit, orig_en, orig_gu,
                    alt_en, alt_gu, prompt_en, prompt_gu, is_adult_rule, image_path)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    k,
                    topic_id,
                    v[0],
                    v[1],
                    v[2],
                    v[3],
                    v[4],
                    alt[0] if alt else None,
                    alt[1] if alt else None,
                    p[0] if p else None,
                    p[1] if p else None,
                    adult,
                    f"scenes/{k}.webp",
                ),
            )

        conn.commit()
        # Sanity checks
        assert conn.execute("PRAGMA foreign_key_check").fetchall() == []
        assert conn.execute("SELECT COUNT(*) FROM topics").fetchone()[0] == 9
        assert conn.execute("SELECT COUNT(*) FROM shlokas").fetchone()[0] == 212
        conn.execute("VACUUM")
    finally:
        conn.close()

    tmp_path.replace(DB_PATH)
    size_kb = DB_PATH.stat().st_size / 1024
    print(f"Built {DB_PATH.name}: {size_kb:.1f} KB (9 topics, 212 shlokas, {len(prompts)} custom prompts, {len(descriptions)} alt descriptions)")


if __name__ == "__main__":
    main()
