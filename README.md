# Harikrishna World

A joyful, bilingual (English & Gujarati) kids' Satsang progressive web app. The first live mini-app inside **Harikrishna World** is **Shikshapatri for Kids** — featuring all 212 illustrated shlokas, original Sanskrit verses and translations, and 12 interactive topic quizzes (150 questions) powered by local SQLite (`sql.js`) + IndexedDB.

## Run locally

From this directory, run `python3 -m http.server 8000` and open <http://localhost:8000/>. No build step or package installation is required.

## Project structure

- `index.html`, `style.css`, `app.js` — Harikrishna World hub, Shikshapatri reader, slider dock, and Quiz Mode.
- `db.js` & `lib/sql-wasm.{js,wasm}` — offline SQLite runtime (`shikshapatri.db` for content/quizzes, IndexedDB-persisted `user.sqlite` for quiz attempts & stars).
- `shikshapatri.db` — SQLite database holding `topics`, `shlokas`, `quizzes`, `quiz_questions`, `quiz_options`, and `quiz_responses` schema.
- `scenes/1.webp`–`scenes/212.webp` — illustrations for all 212 shlokas.
- `scripts/build_db.py` & `scripts/import_quizzes.py` — database rebuild and quiz import helpers.
- `sw.js` — offline service worker (bump `cacheName` when replacing assets or images).
- `firebase.json` & `.firebaserc` — Firebase Hosting config for `harikrishna-world`.
