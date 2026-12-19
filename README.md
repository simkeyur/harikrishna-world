# Shikshapatri for Kids

A bilingual, illustrated progressive web app with 212 short lessons in English and Gujarati, the original Sanskrit shlokas, and stars saved on the reader's device.

[Open the published app](https://shikshapatri-for-kids.featherylemon10.chatgpt.site)

## Run locally

From this directory, run `python3 -m http.server 8000` and open <http://localhost:8000/>. No build step or package installation is required.

## Maintain the reader

- `verses.json` contains one entry per shloka, ordered from 1 to 212.
- `scenes/108.webp`, for example, is the illustration for shloka 108. Keep filenames aligned with verse numbers.
- `app.js` contains the reader, topics, discussion questions and bilingual image descriptions.
- `sw.js` caches assets for offline use. Bump the cache version when replacing images, and let the first online visit finish before testing offline.
- Serve the repository root over HTTPS for installation and offline use outside localhost.
