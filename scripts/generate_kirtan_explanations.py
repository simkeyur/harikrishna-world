#!/usr/bin/env python3
"""
Generate rich, stanza-by-stanza bilingual (EN + GU) "Explain Simply" entries
for Harikrishna World kirtans.
Strictly follows context/ai-guidelines.md (Mul Swaminarayan Sampraday).

Usage:
  python3 scripts/generate_kirtan_explanations.py --only daily --fresh
  python3 scripts/generate_kirtan_explanations.py --only acharya --batch-size 3
  python3 scripts/generate_kirtan_explanations.py --all
"""
import argparse
import json
import os
import re
import time
import urllib.error
import urllib.request
from pathlib import Path

STRAY_SCRIPT_RE = re.compile(r'[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff]')

ROOT = Path(__file__).resolve().parent.parent
GUIDELINES_PATH = ROOT / "context" / "ai-guidelines.md"
EXPLAIN_DIR = ROOT / "kirtans" / "explain"
MODEL = "gemini-2.5-flash"

COLLECTIONS = {
    "daily": [
        ("kirtans/all_aarti_ashtak_collection.json", None),
        ("kirtans/nitya_kriya.json", "full_chesta"),
        ("kirtans/nitya_kriya.json", "shayan_kirtans"),
        ("kirtans/nitya_kriya.json", "dhyan_chintamani"),
        ("kirtans/nitya_kriya.json", "godi_padas"),
    ],
    "acharya": [("kirtans/acharya_parampara_kirtans.json", None)],
    "devanand": [("kirtans/devanand_swami_kirtans.json", None)],
    "other": [("kirtans/other_paramhansas_kirtans.json", None)],
    "muktanand": [("kirtans/muktanand_swami_kirtans.json", None)],
    "nishkulanand": [("kirtans/nishkulanand_swami_kirtans.json", None)],
    "brahmanand": [("kirtans/brahmanand_swami_kirtans.json", None)],
    "premanand": [("kirtans/premanand_swami_kirtans.json", None)],
}


def load_api_key() -> str:
    key = os.environ.get("GEMINI_KEY") or os.environ.get("GEMINI_API_KEY")
    if key:
        return key.strip()
    env_file = ROOT / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() in ("GEMINI_KEY", "GEMINI_API_KEY"):
                return v.strip().strip('"').strip("'")
    raise RuntimeError("GEMINI_KEY not found in environment or .env")


def load_items(col_name: str):
    items = []
    seen = set()
    for rel_path, section in COLLECTIONS[col_name]:
        data = json.loads((ROOT / rel_path).read_text(encoding="utf-8"))
        if section:
            sec = data.get("sections", {}).get(section, {})
            arr = sec.get("padas") or sec.get("kirtans") or []
        else:
            arr = data if isinstance(data, list) else []
        for it in arr:
            kid = it.get("id")
            if kid and kid not in seen:
                seen.add(kid)
                items.append(it)
    return items


def full_lyrics(it) -> str:
    gu = (it.get("lyrics_gu") or "").strip()
    en = (it.get("lyrics_en") or "").strip()
    if not gu and it.get("stanzas_gu"):
        gu = "\n\n".join(str(s) for s in it["stanzas_gu"])
    if not en and it.get("stanzas_en"):
        en = "\n\n".join(str(s) for s in it["stanzas_en"])
    text = gu[:4500] if gu else en[:4500]
    if gu and en and len(text) < 2500:
        text += "\n---\n" + en[:1500]
    return text


def call_gemini(api_key: str, system_prompt: str, batch: list):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent?key={api_key}"
    prompt_items = []
    for it in batch:
        prompt_items.append({
            "id": it["id"],
            "title_en": it.get("title_en") or "",
            "title_gu": it.get("title_gu") or "",
            "writer_en": it.get("writer_en") or "",
            "category_en": it.get("category_en") or "",
            "lyrics": full_lyrics(it),
        })

    user_prompt = (
        "Generate RICH, VIVID, SPECIFIC, kid-friendly bilingual (English & Gujarati) 'Explain Simply' entries for each kirtan below.\n"
        "IMPORTANT:\n"
        "- Do NOT write short, generic, copy-pasted summaries! Every single sentence must reflect the ACTUAL imagery, names, details, and verses of that specific kirtan.\n"
        "- NEVER copy or quote whole original lyrics verbatim in `verses_gu` or `verses_en`! In `verses_gu`, ALWAYS paraphrase each stanza into simple, modern, everyday Gujarati prose that an 8-year-old can easily understand.\n"
        "- Cover EVERY stanza/verse in `verses_en` and `verses_gu` (up to 10 stanzas) with a short label (e.g., `Pad 1:`, `Stanza 2:`) so a child can follow along line by line while singing.\n"
        "- Always follow Mul Swaminarayan Sampraday rules: Shreeji Maharaj is the Supreme God, and Shreeji Maharaj & Shree Krishna are one and the same.\n"
        "- LANGUAGE PURITY: Use ONLY English (Latin script) in *_en fields and ONLY Gujarati script (with standard punctuation/numbers) in *_gu fields. NEVER output Chinese, Japanese, Korean, Arabic, Cyrillic, or any other unrelated script.\n"
        "- Return a JSON array with one object per kirtan using these exact keys:\n"
        "{\n"
        '  "id": "<same id>",\n'
        '  "meaning_en": "3-5 warm, vivid sentences describing the exact scene, feeling, who wrote it, and what makes this kirtan special",\n'
        '  "meaning_gu": "૩-૫ સરળ, રસપ્રદ અને સચોટ ગુજરાતી વાક્યો (આ જ કીર્તનની ખાસિયત અને ભાવ સાથે)",\n'
        '  "verses_en": ["Refrain (Tek): ...", "1 (...): ...", "2 (...): ..."],\n'
        '  "verses_gu": ["ટેક: ...", "૧ (...): ...", "૨ (...): ..."],\n'
        '  "lesson_en": "1-2 concrete, heartfelt sentences tied directly to this kirtan\'s message",\n'
        '  "lesson_gu": "આ કીર્તનના ભાવ સાથે જોડાયેલી ૧-૨ સરળ, વ્યવહારુ શીખ",\n'
        '  "words_en": ["Word — simple meaning", "... (4 to 6 actual words from the lyrics)"],\n'
        '  "words_gu": ["શબ્દ — સરળ અર્થ", "... (૪ થી ૬ કીર્તનના અઘરા શબ્દો)"]\n'
        "}\n\n"
        "Kirtans:\n" + json.dumps(prompt_items, ensure_ascii=False)
    )

    payload = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.3,
            "responseMimeType": "application/json",
        },
    }

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                body = json.loads(resp.read().decode("utf-8"))
            text = body["candidates"][0]["content"]["parts"][0]["text"]
            parsed = json.loads(text)
            if isinstance(parsed, dict):
                parsed = parsed.get("items") or parsed.get("explanations") or [parsed]
            return parsed
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="ignore")[:300]
            if e.code in (429, 500, 503) and attempt < 4:
                wait_s = 6 * (attempt + 1)
                print(f"  HTTP {e.code}, retrying in {wait_s}s...", flush=True)
                time.sleep(wait_s)
                continue
            raise RuntimeError(f"Gemini HTTP {e.code}: {err_body}")
        except Exception as e:
            if attempt < 4:
                wait_s = 4 * (attempt + 1)
                print(f"  Error ({e}), retrying in {wait_s}s...", flush=True)
                time.sleep(wait_s)
                continue
            raise


def looks_copied_gu(verses_gu, lyrics_gu: str) -> bool:
    if not verses_gu or not lyrics_gu:
        return False
    lyric_words = set(re.findall(r'[\u0a80-\u0aff]{2,}', lyrics_gu))
    if not lyric_words:
        return False
    copied_count = 0
    for line in verses_gu:
        # Strip label prefix before colon
        body = line.split(':', 1)[1] if ':' in line else line
        words = re.findall(r'[\u0a80-\u0aff]{2,}', body)
        if len(words) >= 6:
            overlap = sum(1 for w in words if w in lyric_words) / len(words)
            if overlap >= 0.72:
                copied_count += 1
    return copied_count >= max(2, len(verses_gu) // 2)


def process_collection(api_key: str, system_prompt: str, col_name: str, batch_size: int = 3, fresh: bool = False):
    EXPLAIN_DIR.mkdir(parents=True, exist_ok=True)
    out_path = EXPLAIN_DIR / f"{col_name}.json"
    if fresh and out_path.exists():
        out_path.unlink()
    existing = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}

    items = load_items(col_name)
    # Only skip items that already have rich stanza-by-stanza entries (v_en & v_gu)
    todo = [it for it in items if it["id"] not in existing or not existing[it["id"]].get("v_en")]
    print(f"[{col_name}] total={len(items)}, rich_done={len(items) - len(todo)}, todo={len(todo)}", flush=True)
    if not todo:
        return

    for i in range(0, len(todo), batch_size):
        batch = todo[i : i + batch_size]
        print(f"  Batch {i // batch_size + 1}/{(len(todo) + batch_size - 1) // batch_size} ({len(batch)} items)...", flush=True)
        results = call_gemini(api_key, system_prompt, batch)
        valid_items = {it["id"]: it for it in batch}
        added = 0
        for r in results:
            kid = r.get("id")
            if kid in valid_items and r.get("meaning_en") and r.get("meaning_gu"):
                raw_blob = json.dumps(r, ensure_ascii=False)
                if STRAY_SCRIPT_RE.search(raw_blob):
                    print(f"  Rejected {kid}: stray non-EN/GU script detected (will retry on resume)", flush=True)
                    continue
                if looks_copied_gu(r.get("verses_gu") or [], valid_items[kid].get("lyrics_gu") or ""):
                    print(f"  Rejected {kid}: verses_gu copied raw lyrics verbatim (will retry on resume)", flush=True)
                    continue
                existing[kid] = {
                    "m_en": str(r["meaning_en"]).strip(),
                    "m_gu": str(r["meaning_gu"]).strip(),
                    "v_en": [str(x).strip() for x in (r.get("verses_en") or []) if str(x).strip()][:12],
                    "v_gu": [str(x).strip() for x in (r.get("verses_gu") or []) if str(x).strip()][:12],
                    "l_en": str(r.get("lesson_en") or "").strip(),
                    "l_gu": str(r.get("lesson_gu") or "").strip(),
                    "w_en": [str(x).strip() for x in (r.get("words_en") or []) if str(x).strip()][:6],
                    "w_gu": [str(x).strip() for x in (r.get("words_gu") or []) if str(x).strip()][:6],
                }
                added += 1
        out_path.write_text(json.dumps(existing, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        print(f"  Saved {added}/{len(batch)} (rich saved: {sum(1 for v in existing.values() if v.get('v_en'))}/{len(items)})", flush=True)
        if i + batch_size < len(todo):
            time.sleep(1.0)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--only", choices=list(COLLECTIONS.keys()), help="Generate for one collection")
    parser.add_argument("--all", action="store_true", help="Generate for all collections")
    parser.add_argument("--batch-size", type=int, default=3)
    parser.add_argument("--fresh", action="store_true", help="Delete existing file and start fresh")
    args = parser.parse_args()

    if not args.only and not args.all:
        parser.error("Specify --only <collection> or --all")

    api_key = load_api_key()
    system_prompt = GUIDELINES_PATH.read_text(encoding="utf-8")
    targets = [args.only] if args.only else list(COLLECTIONS.keys())
    for col in targets:
        process_collection(api_key, system_prompt, col, batch_size=args.batch_size, fresh=args.fresh)


if __name__ == "__main__":
    main()
