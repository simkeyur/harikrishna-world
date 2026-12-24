# Task: a kids' version of all 701 Bhagavad Gita verses (English and Gujarati)

You are the lead agent. Split the work below between subagents, check what they return, and fix what fails.
Everyone, subagents included, must first read `context/ai-guidelines.md` sections 1 and 2, and this whole file.

## What to make

For every verse, one short retelling a 7 to 12 year old understands on first reading, in English and in Gujarati.
It is shown below the real verse in a devotional app for families, so it must be true to the verse.

- **Read from:** `gita/<chapter>.json`. Each row has `v` (verse number), `sa` (Sanskrit), `w` (word meanings), `en` and `gu` (translations), `en_m` and `gu_m` (grown-up explanations). `gita/chapters.json` has a simple summary of each chapter.
- **Write to:** `scripts/gita_kids/`, one file per job, named as in the job list.
- **Change nothing else.** Never edit `gita/*.json`, the app, or another job's file. Do not commit or push.

Format: valid UTF-8 JSON, the verse number as the key, then `[English, Gujarati]`:

```json
{
"13": ["…", "…"],
"14": ["…", "…"]
}
```

## How to write each verse

1. **Meaning first.** Work from the Sanskrit `sa` and the word meanings `w`. Use `en` and `gu` to help, but they have mistakes: if they disagree with the Sanskrit, follow the Sanskrit. Do not copy ideas from `en_m` or `gu_m` that are not in the verse.
2. **Say what this verse says.** Someone who knows the Gita should recognise which verse it is. Never write a general moral that would fit any verse.
3. **Length:** aim for 15 to 25 words, up to 35 for a verse that is a long list. Use 2 or 3 short sentences, each about 18 words and never over 23, instead of one long one. Gujarati the same.
4. **Easy words.** No "transcend", "attachment", "equanimity", "sense objects", "material nature". Say it plainly: "Do your best, and don't keep worrying about the prize." Keep loved words such as bhakti, dharma, yoga, seva and atma, and explain a hard one in a few words when it appears.
5. **One small picture is allowed** (a lamp, a river, a school test) if it makes the verse clearer. The verse's own pictures, such as changing old clothes or a lamp in a windless place, come first. The picture must never replace the meaning.
6. **Get the speaker right.** Look for `उवाच` in the Sanskrit, and read back to the last one if there is none. Chapter 1 is mostly Sanjaya, Duryodhana and Arjuna, not Shree Krishna.
7. **Verses that share one sentence** (such as 2.62 and 2.63, or lists like 12.13 to 12.19) must read well alone and in order. Do not merge or skip any, and do not write "same as before".
8. **Vary the openings.** Do not start verse after verse with "Shree Krishna says".
9. **Gujarati is written fresh, not translated from your English.** It should sound like a loving grandparent talking to a child. Use respectful forms for Bhagwan (શ્રીકૃષ્ણ કહે છે, આપે છે). Gujarati letters only, Gujarati digits, and no Devanagari.
10. **Plain text only.** No Markdown, emoji, verse numbers or notes inside the text.

## Faith rules

- Shree Krishna is Bhagwan. In this app Shreeji Maharaj and Shree Krishna are one and the same. Never compare them, and never call Shree Krishna only a hero, teacher or character.
- In the Gita, name the speaker as the verse does: **Shree Krishna**, not Maharaj. Never write that Maharaj says a Gita verse.
- **When Shree Krishna is speaking, keep His own words:** "I", "Me", "dear to Me" (હું, મને, મારામાં). Do not switch to "reaches Shree Krishna" or "dear to Him" partway. Name Him only where the speaker changes.
- Do not use અક્ષર as a name for the unseen truth (12.1, 12.3). In this app it can be mistaken for something else. Write "જેનો કદી નાશ થતો નથી".
- Do not add teachings from other groups or gurus. Do not invent a quote, promise, story or event.
- Say nothing against any other religion or people.

## Lessons from the chapter 12 trial

**`scripts/gita_kids/ch12.json` is finished. Read it before writing: it is the style to match. Do not change it.**

- **Letting go of the fruit** (phala-tyaga: 2.47, 12.11, 12.12, chapter 18) means not holding on to the reward. "Stop worrying about results" is only part of it. Write "let go of wanting the prize".
- **No additions:** do not add "don't worry", "warmly" or "promises" if the verse does not say it.
- **Both languages must say the same thing.** "Repeating a habit" and "ગોખ્યા કરવું" (learning by heart) are different ideas.
- **Finish each Gujarati sentence.** "જે ગુસ્સો કરતો નથી. તે મને વહાલો છે." is broken in two. Write "જે ગુસ્સો કરતો નથી, તે મને વહાલો છે."
- **Spelling:** દૃઢ (not દ્રઢ), તત્ત્વ (not તત્વ), જેમનાં મન (not જેમના મન), મારી તરફ (not મારા તરફ).

## Verses that need care

Stay truthful, but choose words a parent would be happy to read aloud.

- **War and death:** "the fight", "the battle", "die". No blood or gore, even in 11.26 to 11.30. Never make it sound as if a child should hurt anyone. Where Shree Krishna tells Arjuna to fight, make clear that Arjuna is a warrior whose duty is to protect what is right.
- **The soul after death (2.11 to 2.30):** gentle and calm, for a child who may have lost someone. Never make death sound attractive or unimportant.
- **Desire and lust:** "wanting too much" or "greedy wishes". Nothing about romance or the body. For 3.38, 7.11, 10.28 and 14.3 to 14.4, give the main idea simply.
- **Family, women and caste (1.40 to 1.44, 4.13, 9.32, 18.41 to 18.47):** never suggest that anyone is lower because of birth, being a girl, or their work. 1.40 to 1.44 are Arjuna's worries, so write "Arjuna is worried that…". For 9.32, the point is that Bhagwan's door is open to everyone.
- **Hell, demons and "sinners" (chapter 16):** talk about bad habits and choices that pull us down, not about bad people. Do not frighten.
- **18.66:** not "leave your religion". It means: let go of every other support, come to Shree Krishna alone, and do not be afraid.
- **Food and fasting (6.16 to 6.17, 17.7 to 17.10):** eating and sleeping the right amount. Never suggest a child should eat less.

## Examples of the right style

- 2.47: `["Your job is to do your work well. The result is not in your hands, so don't work only for a prize, and don't stop trying either.", "તમારું કામ છે મન દઈને મહેનત કરવાનું. પરિણામ આપણા હાથમાં નથી, તેથી ફક્ત ઇનામ માટે કામ ન કરીએ, અને કામ કરવાનું છોડી પણ ન દઈએ."]`
- 9.26: `["A leaf, a flower, a fruit or a little water: whatever someone offers Me with love and a pure heart, I happily accept.", "પાંદડું, ફૂલ, ફળ કે થોડું પાણી: જે કોઈ મને પ્રેમથી અને ચોખ્ખા મનથી ધરાવે, તે હું રાજી થઈને સ્વીકારું છું."]`
- 2.22: `["When clothes get old, we take them off and wear new ones. In the same way, when a body grows old, the atma leaves it and takes a new one.", "કપડાં જૂનાં થાય ત્યારે આપણે તે બદલીને નવાં પહેરીએ છીએ. એ જ રીતે શરીર જૂનું થાય ત્યારે આત્મા તેને છોડીને નવું શરીર ધારણ કરે છે."]`

Bad: "This verse teaches us to be good and always do the right thing." (fits any verse)

## Jobs

One subagent for each job. Run about 5 at a time.

| Files | Verses |
|---|---|
| `ch1_a` `ch1_b` | 1–24, 25–47 |
| `ch2_a` `ch2_b` `ch2_c` | 1–24, 25–48, 49–72 |
| `ch3_a` `ch3_b` | 1–22, 23–43 |
| `ch4_a` `ch4_b` | 1–21, 22–42 |
| `ch5` | 1–29 |
| `ch6_a` `ch6_b` | 1–24, 25–47 |
| `ch7` | 1–30 |
| `ch8` | 1–28 |
| `ch9` | 1–34 |
| `ch10_a` `ch10_b` | 1–21, 22–42 |
| `ch11_a` `ch11_b` | 1–28, 29–55 |
| `ch12` | 1–20 |
| `ch13` | 1–35 |
| `ch14` | 1–27 |
| `ch15` | 1–20 |
| `ch16` | 1–24 |
| `ch17` | 1–28 |
| `ch18_a` `ch18_b` `ch18_c` | 1–26, 27–52, 53–78 |

Each subagent gets: its file name and verses, the order to read this file and the guidelines, and the chapter summary. For a `_b` or `_c` part, it also reads the five verses before its first one, so it knows who is speaking.
It writes the verses itself. Never produce the text with a script, a template or a translation service.

## Order of work

1. **Trial:** do `ch12` only. Run `python3 scripts/check_gita_kids.py ch12`, show me all 20 verses in both languages, and **stop until I approve the style**. *(Done. Chapter 12 is approved once the user says so in chat.)*
2. **Write** the other jobs.
3. **Check:** run `python3 scripts/check_gita_kids.py`. Send every error back to a subagent. Never edit the checker to make it pass.
4. **Review:** give each finished file to a *different* subagent. It compares every verse with the Sanskrit and word meanings, and looks for a wrong meaning, a wrong speaker, a broken faith or care rule, hard words, and Gujarati that sounds translated. It fixes the file directly.
5. **Finish:** run the checker again until it says `701 of 701`. Then report how many verses the review changed, and list every verse where you were unsure of the meaning, so a person can check it.
