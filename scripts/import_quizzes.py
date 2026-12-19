#!/usr/bin/env python3
"""Validate and import the 12 topic quizzes JSON files into shikshapatri.db."""
import json
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "shikshapatri.db"
SCRATCH = Path("/Users/simkeyur/.gemini/antigravity/brain/a6f612f5-51aa-4978-aad5-d751b00cce4c/scratch")
INPUT_FILES = [
    SCRATCH / "quizzes_1_3.json",
    SCRATCH / "quizzes_4_6.json",
    SCRATCH / "quizzes_7_9.json",
    SCRATCH / "quizzes_10_12.json",
]

QUIZ_SCHEMA = """
CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY,
  sort_order INTEGER NOT NULL,
  topic_id INTEGER NOT NULL REFERENCES topics(id),
  start_shloka INTEGER NOT NULL,
  end_shloka INTEGER NOT NULL,
  title_en TEXT NOT NULL,
  title_gu TEXT NOT NULL,
  desc_en TEXT NOT NULL,
  desc_gu TEXT NOT NULL,
  color TEXT NOT NULL
);
"""


def main() -> None:
    all_quizzes = []
    for path in INPUT_FILES:
        if not path.exists():
            raise SystemExit(f"Missing quiz file: {path}")
        chunk = json.loads(path.read_text(encoding="utf-8"))
        all_quizzes.extend(chunk)

    all_quizzes.sort(key=lambda q: q["id"])
    assert len(all_quizzes) == 12, f"Expected 12 quizzes, got {len(all_quizzes)}"

    conn = sqlite3.connect(DB_PATH)
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.executescript(QUIZ_SCHEMA)

        # Ensure quiz_questions has quiz_id column
        cols = {r[1] for r in conn.execute("PRAGMA table_info(quiz_questions)")}
        if "quiz_id" not in cols:
            conn.execute("ALTER TABLE quiz_questions ADD COLUMN quiz_id INTEGER REFERENCES quizzes(id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz ON quiz_questions(quiz_id)")

        # Clear existing quiz rows so re-imports are idempotent
        conn.execute("DELETE FROM quiz_options")
        conn.execute("DELETE FROM quiz_questions")
        conn.execute("DELETE FROM quizzes")

        total_q = 0
        total_opts = 0
        dash_hits = []
        valid_shlokas = {r[0] for r in conn.execute("SELECT id FROM shlokas")}

        for qz in all_quizzes:
            conn.execute(
                """INSERT INTO quizzes
                   (id, sort_order, topic_id, start_shloka, end_shloka,
                    title_en, title_gu, desc_en, desc_gu, color)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    qz["id"],
                    qz.get("sort_order", qz["id"]),
                    qz["topic_id"],
                    qz["start_shloka"],
                    qz["end_shloka"],
                    qz["title_en"],
                    qz["title_gu"],
                    qz["desc_en"],
                    qz["desc_gu"],
                    qz["color"],
                ),
            )
            questions = qz["questions"]
            if not (10 <= len(questions) <= 15):
                raise SystemExit(f"Quiz {qz['id']} has {len(questions)} questions (expected 10-15)")

            for q in questions:
                sid = int(q["shloka_id"])
                if sid not in valid_shlokas:
                    raise SystemExit(f"Invalid shloka_id {sid} in quiz {qz['id']}")
                opts = q["options"]
                if len(opts) != 4:
                    raise SystemExit(f"Quiz {qz['id']} shloka {sid} has {len(opts)} options (expected 4)")
                correct_count = sum(1 for o in opts if o.get("is_correct"))
                if correct_count != 1:
                    raise SystemExit(f"Quiz {qz['id']} shloka {sid} has {correct_count} correct options (expected 1)")

                # Clean any accidental em/en dashes check
                for field in (q["question_en"], q["question_gu"], q["explanation_en"], q["explanation_gu"]):
                    if "—" in field or "–" in field:
                        dash_hits.append((qz["id"], sid, field[:60]))

                cur = conn.execute(
                    """INSERT INTO quiz_questions
                       (quiz_id, shloka_id, question_en, question_gu,
                        explanation_en, explanation_gu, difficulty, is_active)
                       VALUES (?, ?, ?, ?, ?, ?, ?, 1)""",
                    (
                        qz["id"],
                        sid,
                        q["question_en"].strip(),
                        q["question_gu"].strip(),
                        q["explanation_en"].strip(),
                        q["explanation_gu"].strip(),
                        int(q.get("difficulty", 1)),
                    ),
                )
                qid = cur.lastrowid
                total_q += 1

                for idx, o in enumerate(opts, start=1):
                    for field in (o["text_en"], o["text_gu"]):
                        if "—" in field or "–" in field:
                            dash_hits.append((qz["id"], sid, field[:60]))
                    conn.execute(
                        """INSERT INTO quiz_options
                           (question_id, sort_order, text_en, text_gu, is_correct)
                           VALUES (?, ?, ?, ?, ?)""",
                        (
                            qid,
                            idx,
                            o["text_en"].strip(),
                            o["text_gu"].strip(),
                            1 if o.get("is_correct") else 0,
                        ),
                    )
                    total_opts += 1

        conn.execute(
            "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('total_quizzes', ?)",
            (str(len(all_quizzes)),),
        )
        conn.execute(
            "INSERT OR REPLACE INTO app_meta (key, value) VALUES ('total_quiz_questions', ?)",
            (str(total_q),),
        )
        conn.commit()

        assert conn.execute("PRAGMA foreign_key_check").fetchall() == []
        integrity = conn.execute("PRAGMA integrity_check").fetchone()[0]
        conn.execute("VACUUM")
        print(f"Imported 12 quizzes, {total_q} questions, {total_opts} options into {DB_PATH.name}")
        print(f"Integrity: {integrity} | Dash hits: {len(dash_hits)}")
        if dash_hits:
            for h in dash_hits[:10]:
                print("  DASH:", h)
    finally:
        conn.close()


if __name__ == "__main__":
    main()
