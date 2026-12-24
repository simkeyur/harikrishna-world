# Harikrishna World — TODO

## 1. Kirtan "Explain Simply" — Remaining Nand Santo Collections

- **Status:** `daily.json` (**56/56** Aarti, Ashtak, Chesta, Shayan, Murti Dhyan, Godi Padas) is **DONE** with the rich 4-part format (`m_en`/`m_gu`, `v_en`/`v_gu`, `l_en`/`l_gu`, `w_en`/`w_gu`), zero stray characters, and verified anti-copy Gujarati paraphrasing.
- **Guidelines:** Always follow `context/ai-guidelines.md` (Mul Swaminarayan Sampraday, Shreeji Maharaj = Supreme God, Shreeji Maharaj & Shree Krishna are one and the same).
- **Remaining collections (1,474 kirtans):** Note that earlier partial files (`acharya.json`, `devanand.json`, `other.json`, `muktanand.json`, `brahmanand.json`, `premanand.json`) were generated with the old short format; `generate_kirtan_explanations.py` automatically skips only entries that already have rich `v_en` & `v_gu`, so running it resumes cleanly into the rich format.
- **Built-in quality guards** in `scripts/generate_kirtan_explanations.py`:
  - `STRAY_SCRIPT_RE`: rejects stray CJK, Cyrillic, or Arabic characters.
  - `looks_copied_gu`: rejects `verses_gu` entries that copy raw Gujarati lyrics verbatim (>72% overlap).
  - Full lyrics passed (up to 4,500 chars), `temperature=0.3`.

### Commands to resume
```bash
python3 scripts/generate_kirtan_explanations.py --only acharya --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only devanand --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only other --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only muktanand --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only nishkulanand --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only brahmanand --batch-size 4 --fresh
python3 scripts/generate_kirtan_explanations.py --only premanand --batch-size 4 --fresh
```
After generation:
- Run a stray-script + empty-field verification scan across `kirtans/explain/*.json`.
- Keep saint `kirtans/explain/*.json` dynamically cached via `sw.js` (`/kirtans/` route) so initial install stays fast.
- Update offline manifest if needed: `node scripts/update_offline.cjs && node scripts/test_offline.cjs`.
