# Harikrishna World — TODO

## 1. Kirtan "Explain Simply" — Remaining Nand Santo Collections

- **Status:** **DONE — 1,530/1,530** kirtans across all 8 collections (`daily.json` **56/56**, `acharya.json` **20/20**, `devanand.json` **64/64**, `other.json` **87/87**, `muktanand.json` **173/173**, `nishkulanand.json` **172/172**, `brahmanand.json` **269/269**, `premanand.json` **689/689**) with the rich 4-part bilingual format (`m_en`/`m_gu`, `v_en`/`v_gu`, `l_en`/`l_gu`, `w_en`/`w_gu`).
- **Guidelines:** Follows `context/ai-guidelines.md` (Mul Swaminarayan Sampraday, Shreeji Maharaj = Supreme God, Shreeji Maharaj & Shree Krishna are one and the same).
- **Verification:** All 8 files generated via subagents directly (zero external API calls or API keys). Verified across all 1,530 entries: **0** missing IDs, **0** empty fields, **0** stray CJK/Cyrillic/Arabic/Devanagari characters, **0** Gujarati leakage in English fields, and **0** verbatim Gujarati lyric copies (`daily.json` regenerated cleanly from scratch at 353 KB).
- **Offline cache:** Updated and passed `node scripts/update_offline.cjs && node scripts/test_offline.cjs` (saint `kirtans/explain/*.json` remain dynamically cached via `sw.js`).
