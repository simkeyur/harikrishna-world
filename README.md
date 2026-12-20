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


## Harikrishna Gems

Open **Play > Harikrishna Gems** (`#gems`) for a bilingual match-three game with ten levels in Chhapaiya Garden. Swap adjacent tiles by tapping or swiping, or select tiles with Enter/Space and move focus with arrow keys. Matching four creates a row or column gem. Matching five creates a rainbow gem, which can swap with any neighboring tile to collect its type. Hints are free. Invalid swaps preserve moves, and boards without a legal move refresh automatically.

Stars, sound preferences, and the current round are saved locally on the device. The game works offline once its assets have been cached. Sound starts off, and animation respects reduced-motion preferences. Maharaj's tile uses the existing portrait. The supporting characters and Play icons use the WebP sheets in `games/`. Swaps and cascades animate unless reduced motion is enabled.

The game rules are in `games/gems-engine.js`, with UI in `games/gems.js` and styling in `games/gems.css`. Run the deterministic rules and session tests with `node scripts/test_gems.cjs`.

## Smruti Jodi

Open Play > Smruti Jodi (`#memory`) and choose 4, 6, or 8 pairs. Turn over two cards per turn. Matching cards stay visible. The fewest turns wins a personal best for that board size. Each size saves its own deck and completed pairs locally. Shuffle & restart resets the selected round.

The three games share navigation in `games/menu.js`. Run `node scripts/test_memory.cjs` for Smruti Jodi and menu checks.

## Picture Puzzle

Open Play > Picture Puzzle (`#puzzle`). Choose one of six Shikshapatri scenes and 6, 12 or 20 pieces. Tap any two movable pieces or drag one onto another to swap. Correct pieces lock in place. Peek shows the entire scene without spending a move. Progress is saved locally for each picture and size. Shuffle restarts the current puzzle.

Run `node scripts/test_puzzle.cjs` for interaction and progress checks.

## Shri Hari Shangar

Open Play > Shri Hari Shangar (`#shangar`). Undo, Original, Save and Download sit in a bar under the picture; categories scroll sideways with a picture on each tab. Choose one of three Utsav or three Vastra looks, or mix individual pieces. The Vastra looks pair a pleated fan pagh with a one-shoulder khes and dhoti. Each khes includes a jeweled waistband and appears under Tops. Four curved mukuts and matching jhumkas can be selected independently. The Utsav sets include a large pagh, flared angarkha, draped lengha and matching mojaris. Use Darshan for an unobstructed portrait. Download saves a 1080 × 1920 PNG. Favorites and the current outfit stay in this browser. Use the trash button under a favorite to remove it without changing the current outfit. Undo delete restores removed favorites in reverse order until you save a new favorite or reload. Undo retains the last 50 changes until reload.

The extracted murti and six artwork sheets are in `games/shangar/`. Source crop coordinates and layer placements in `games/shangar.js` use a 990 × 1760 reference stage. Run `node scripts/test_shangar.cjs` to check wardrobe interactions using a simulated canvas.

## Bhagavad Gita

Open Read > Bhagavad Gita (`#gita`). Every chapter has a page at `#gita/N` and every shloka at `#gita/N/V`. Each shloka shows the Sanskrit text, the transliteration and word meanings in English, plus the translation and explanation in English or Gujarati. Gujarati chapter summaries live in `scripts/gita_summaries_gu.json`. The slider dock, swipe and arrow keys move between shlokas, continuing into the next or previous chapter. The last shloka read is saved locally.

The content is from gitagyan.in. `gita/chapters.json` and `gita/1.json`–`gita/18.json` are built by `scripts/build_gita.py` from the gitagyan site repo's `www/assets` folder. The service worker caches the Gita data for offline reading.

## Vachanamrut for Kids

Open Read > Vachanamrut (`#vach`). The 11 places (Partharo, Gadhada I … Khagol Bhugol) are at `#vach/N` and each Vachanamrut at `#vach/N/ID`. A page shows the place picture, a kids' teaching in big text, a "Let's talk" question, and "Read full Vachanamrut" with the original setting and text in English or Gujarati. The slider dock, swipe and arrow keys move through a place and continue into the next one.

Only places whose teachings are written are open; the rest show "Coming soon". Gadhada I (78) is done. Teachings live in `scripts/vach_kids/*.json` (`en`, `gu`, `talk_en`, `talk_gu` per Vachanamrut id). Each completed place also gets a Quiz Time quiz that picks 10 random questions from its Vachanamruts.

Content and quiz questions are from vachanamrutapp.github.io. Rebuild with `python3 scripts/build_vachanamrut.py path/to/vachanamrutapp.github.io/www`. Opened Vachanamruts are cached for offline reading.

## Bhagvatam for Kids (Dasham Skandh)

Open Read > Bhagvatam (`#bhag`). Chapters are grouped into the 15 phases of the Dasham Skandh, each with its picture. A chapter (`#bhag/N`) shows its summary, three "Let's talk" questions and its shlokas. A shloka page (`#bhag/N/V`) shows the Sanskrit, a kids' retelling in big text, and the original translation in English or Gujarati. Combined shlokas are labelled with their range, e.g. 10.1.5–7.

Chapters 1–3 are live (144 shlokas); the rest show "Coming soon". Kids' retellings and questions live in `scripts/bhag_kids/ch<N>.json` (verse number → [English, Gujarati], plus `talk`). Adding a file there and rebuilding opens that chapter.

Content is from gitagyan.in. Rebuild with `python3 scripts/build_bhagvatam.py path/to/gitagyan.github.io/www/bhagvatam`. Opened chapters are cached for offline reading.

## Navigation, Settings and dark mode

Top-level pages (Home, Play, Read, Watch, Settings) are the five tabs in the bottom dock on phones and in the header on desktop. Every page below them shows a thin sticky bar under the header with one back button to its parent page and the page title. Pages set it with `setSubnav({back, label, title})` (games through `gameMenu()`).

Settings (`#settings`) holds language, appearance (Automatic follows the device, Light, Dark) and Add to Home Screen. Dark mode is `html[data-theme=dark]`; a small inline script in `index.html` applies it before the page draws. Game boards keep their bright colours in dark mode.

## Word Hunt

Open Play > Word Hunt (`#words`). Each theme has five words on a 7 × 7 board. Mandir uses rows and columns. Shangar adds diagonals, and Bhakti allows both downward diagonal directions. Gujarati tiles keep vowel signs and joined letters together.

Drag across a word or tap its two ends in either order. Use arrow keys to move, Enter or Space to select, and Escape to cancel. Hint shows the first tile, then the full word. Shuffle starts a fresh board for the current theme. The browser saves progress separately for each language and theme.

Run `node scripts/test_words.cjs` for board, interaction, persistence and game list checks.
