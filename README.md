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
- `sw.js` — offline service worker. After changing any file, run `node scripts/update_offline.cjs` so phones download only what changed (the deploy also runs it). The `core` list is downloaded on the first visit and may not exceed 8 MB. Everything else belongs in a pack.
  On a weak connection, saved pictures, sounds and fonts appear at once, and if the page has not arrived after three seconds the saved copy opens instead. Saved app files are only replaced a whole release at a time.
- `offline.js` — saves a pack when its game or book is opened, or all of them from Settings > Use without internet. With the browser's data saver on, only the files a page shows are saved.
- `firestore.rules` — who may read and write the database. The deploy does not publish these. After a change, run `firebase deploy --only firestore:rules`. A new game or section that is counted in `sync.js` must be listed here first.
- Visits are counted only on harikrishna.world and the two Firebase addresses, never on localhost or preview links. Open the site once with `?track=off` to stop counting your own browser, or `?track=on` to undo it.
- `countries.json` — turns a time zone into a country for the visitor map in the Admin Dashboard. Built by `scripts/build_countries.py`.
- `scripts/run_tests.cjs` — runs every `scripts/test_*.cjs`. The deploy runs it first and stops if any test fails.
- `firebase.json` & `.firebaserc` — Firebase Hosting config for `harikrishna-world`.


## Akshar Udaan

Open **Play > Akshar Udaan** (`#loks`). A child chooses Garud, a rath or a mayur (peacock) viman, the rides named in Vachanamrut Gadhada Pratham 1, and flies from Mrutyulok (our round Earth) to Swarglok, Satyalok, Golok and Akshardham, and feels how time changes on the way: one day in Swarglok is one Earth year, and one blink of Brahma is 40,000 years. The ride flies by itself. Tap or slide (or use Left and Right) to steer. At Satyalok one of five stories from the shastras is told, a new one on each journey, with a Skip button. Above Satyalok the ride stops at Virat-Purush, crosses the eight coverings, stops at Pradhan-Purush, and crosses the line where maya ends. Beyond maya it stops at Mahapurush, Badrikashram, Kshirsagar, Vaikunth, Shwetdwip and Bhuma Purush. Height shows greatness, not a place on a map. The way from Golok to Akshardham follows Bhaktachintamani 159, and Harikrishna Maharaj's murti is on the throne. Flowers and peacock feathers float along the way to collect for Maharaj. In Akshardham the child can shower them on Him once on each journey, in the same mix they collected, and the bucket empties. The last stop and the number collected are saved on the device until the journey is finished.

The journey, words and controls are in `games/lok-yatra/lok.js`, with the cards styled in `lok.css`. The 3D scenes are drawn with three.js, which loads only when the game opens: `world.js` holds the loks and the camera, `space.js` the stars and Earth, `near.js` the dhams near Earth, `beyond.js` everything between Satyalok and Golok, `dham.js` the way in and the throne, and `kit.js` the shared shapes. Slower phones get a slightly softer picture to stay smooth. The game shares the murti photo in `games/nitya-puja/`. Sources and open questions are in `context/brahma-time.md`. Run `node scripts/test_loks.cjs` to play the whole journey on a simulated page. It uses a stand-in for the 3D world, so check visual changes in a browser.

The Earth picture `earth.webp` is made from NASA's Blue Marble (Visible Earth, NASA Earth Observatory). three.js r170 is in `lib/three.module.min.js` under the MIT licence in `lib/three-license.txt`.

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

## Nitya Seva

Home and Play open Dudh Abhishek (`#shangar/abhishek`) to pour milk. Hold the picture or the pour button and slide sideways to steer. With keyboard focus, hold Space or Enter and use the arrow keys. Choose White, Kesar or Rose before pouring. Milk stays on the murti and in the basin across tab and language changes until rinsed, reset or reloaded. Choose Jal Abhishek (`#shangar/jal`) and hold the pour button to rinse both sides, or press on one side of the picture to rinse it selectively. While holding Space, use Left or Right to steer and Down to center. The animation uses timed paths fitted to the original murti and separate falling drops. Run `node scripts/test_abhishek.cjs` for the interaction tests.

Choose Kesar Chandan (`#shangar/chandan`) for finger strokes, dots or Full lep. Tap a cheek or either side of the forehead for saffron strands, or use Kesar to cover the mastak, cheeks, shoulders and upper chest. Toggle Archa to add saffron and cream strokes above the brows. Archa hides forehead strands while keeping cheek and chest strands visible. Tap the forehead to switch back to strands. Undo reverses an application or Clear. Paste stays on exposed areas in Shangaar, Darshan and PNG downloads. Current looks and favorites include the chandan strokes, saffron strands and handheld item. Run `node scripts/test_chandan.cjs` for the brush tests.

The Shangaar tab (`#shangar`) opens the wardrobe directly. Suvarna, Rangoli and Moti apply complete outfits while keeping your chandan. New visitors start with the original murti. Moving from Chandan to Shangaar starts a fresh outfit with the current offering. Original removes wardrobe pieces while keeping the offering. Opening Shangaar directly resumes the last outfit. Favorites stay available. Mix the separate ghagharo, khes, kalgi, ornaments, velvet backgrounds and gadi with the existing paghs and dupattas. In hand includes a rose, bouquets, staffs and a pink rumal. Undo, Original, Save and Download sit in a bar under the picture; categories scroll sideways with a picture on each tab. Choose one of three Utsav or three Vastra looks, or mix individual pieces. The Vastra looks pair a pleated fan pagh with a one-shoulder khes and dhoti. Each khes includes a jeweled waistband and appears under Tops. Four curved mukuts and matching jhumkas can be selected independently. The Utsav sets include a large pagh, flared angarkha, draped lengha and matching mojaris. Use Darshan for an unobstructed portrait. Aarti opens the current portrait and plays the bundled recording once. Hold the picture or the button to move the thali clockwise. Release to lower it while the recording continues. Space and Enter work on the focused button. Closing Aarti or hiding the page stops playback. Run `node scripts/test_aarti.cjs` to check Aarti controls and offline audio ranges. Download saves a 1080 × 1920 PNG. Favorites and the current outfit stay in this browser. Use the trash button under a favorite to remove it without changing the current outfit. Undo delete restores removed favorites in reverse order until you save a new favorite or reload. Undo retains the last 50 changes until reload.

Artwork stays in `games/shangar/`. In `games/nitya-seva/`, `catalog.js` defines pieces and presets, `wardrobe.js` handles stored outfits and migration, `stage.js` loads artwork and renders the 990 × 1760 reference stage, and `index.js` manages the UI and lifecycle. Run `node scripts/test_shangar.cjs` to check wardrobe interactions using a simulated canvas.

## Bhagavad Gita

Open Read > Bhagavad Gita (`#gita`). Every chapter has a page at `#gita/N` and every shloka at `#gita/N/V`. Each shloka shows the Sanskrit text, the transliteration and word meanings in English, plus the translation and explanation in English or Gujarati. Gujarati chapter summaries live in `scripts/gita_summaries_gu.json`. The slider dock, swipe and arrow keys move between shlokas, continuing into the next or previous chapter. The last shloka read is saved locally.

The content is from gitagyan.in. `gita/chapters.json` and `gita/1.json`–`gita/18.json` are built by `scripts/build_gita.py` from the gitagyan site repo's `www/assets` folder. The simple retelling of every verse is ours: it lives in `scripts/gita_kids/`, is checked by `scripts/check_gita_kids.py`, and `scripts/add_gita_kids.py` puts it into `gita/N.json`. The service worker caches the Gita data for offline reading.

## Vachanamrut for Kids

Open Read > Vachanamrut (`#vach`). The 11 places (Partharo, Gadhada I … Khagol Bhugol) are at `#vach/N` and each Vachanamrut at `#vach/N/ID`. A page shows the place picture, a kids' teaching in big text, a "Let's talk" question, and "Read full Vachanamrut" with the original setting and text in English or Gujarati. The slider dock, swipe and arrow keys move through a place and continue into the next one.

Only places whose teachings are written are open; the rest show "Coming soon". Gadhada I (78) is done. Teachings live in `scripts/vach_kids/*.json` (`en`, `gu`, `talk_en`, `talk_gu` per Vachanamrut id). Each completed place also gets a Quiz Time quiz that picks 10 random questions from its Vachanamruts.

Content and quiz questions are from vachanamrutapp.github.io. Rebuild with `python3 scripts/build_vachanamrut.py path/to/vachanamrutapp.github.io/www`. Opened Vachanamruts are cached for offline reading.

## Bhagvatam for Kids (Dasham Skandh)

Open Read > Bhagvatam (`#bhag`). Chapters are grouped into the 15 phases of the Dasham Skandh, each with its picture. A chapter (`#bhag/N`) shows its summary, three "Let's talk" questions and its shlokas. A shloka page (`#bhag/N/V`) shows the Sanskrit, a kids' retelling in big text, and the original translation in English or Gujarati. Combined shlokas are labelled with their range, e.g. 10.1.5–7.

Chapters 1–3 are live (144 shlokas); the rest show "Coming soon". Kids' retellings and questions live in `scripts/bhag_kids/ch<N>.json` (verse number → [English, Gujarati], plus `talk`). Adding a file there and rebuilding opens that chapter.

Content is from gitagyan.in. Rebuild with `python3 scripts/build_bhagvatam.py path/to/gitagyan.github.io/www/bhagvatam`. Opened chapters are cached for offline reading.

## Navigation, Settings and dark mode

The four tabs are Home, Play, Niyam and Study, in the bottom dock on phones and in the header on desktop. Play and Niyam open a small menu: Games and Watch under Play, and the daily seva, puja and kirtans under Niyam. Settings opens from the header. Pages below the tabs show a thin sticky bar under the header with a Back button to the parent page, the page title and a Home button. Pages set it with `setSubnav({back, title, reading})` (games through `gameMenu()`). `reading` adds a second line naming the book.

Settings (`#settings`) holds language, appearance (Light or Dark, starting with Light), Google sign-in and sync, Saarthi AI chat memory, saving for offline use and Add to Home Screen. The device's own dark mode setting is not followed. Dark mode is `html[data-theme=dark]`; a small inline script in `index.html` applies it before the page draws. Game boards keep their bright colours in dark mode.

## Word Hunt

Open Play > Word Hunt (`#words`). Each theme has five words on a 7 × 7 board. Mandir uses rows and columns. Shangar adds diagonals, and Bhakti allows both downward diagonal directions. Gujarati tiles keep vowel signs and joined letters together.

Drag across a word or tap its two ends in either order. Use arrow keys to move, Enter or Space to select, and Escape to cancel. Hint shows the first tile, then the full word. Shuffle starts a fresh board for the current theme. The browser saves progress separately for each language and theme.

Run `node scripts/test_words.cjs` for board, interaction, persistence and game list checks.

## Watch uploads

Run `python3 scripts/watch_feed.py --serve 8136` from the project root to preview Watch with a live feed at `http://127.0.0.1:8136/#watch`. A plain static server uses the bundled snapshot. Run `python3 scripts/watch_feed.py` to regenerate that snapshot.

Watch checks the latest 15 public uploads from Bal Ghanshyam Toons on entry and on Refresh. The Firebase Hosting workflow checks the channel about every 15 minutes and publishes scheduled changes only if the feed differs from production. YouTube caching and GitHub queue delays may add time. Curated categories and bilingual title overrides remain in `playlists.js`. The device keeps the last successful list if the feed cannot be reached.
