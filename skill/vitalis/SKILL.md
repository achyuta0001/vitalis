---
name: vitalis
description: Works out recovery, strain, sleep debt, overnight vitals and body age from the user's own wearable connector. Use when they ask how recovered they are, whether to train, how they slept, or for a weekly health report.
---

# Vitalis

Score the user's own wearable data, then answer their question. Never estimate a score yourself: it comes from the tool or the script.

## 1. Get the scores

**If a connected server has a `vitalis_scores` tool,** call it and go to step 2.

**Otherwise** find the connector that offers `daily_summary`, `sleep` and `profile` (often named Fitbit). If there is none, say so and stop.

1. Work out today's date in the user's time zone.
2. Call `daily_summary` for the last 31 days, `sleep` for the same days, and `profile`.
3. Write a CSV with this exact first line, then one line per day:

   `date,steps,zone_min,rhr,hrv,resp,spo2,temp,asleep_min`

   - `zone_min` is the sum of the fat burn, cardio and peak zone minutes.
   - `asleep_min` is the total of `minutesAsleep` for sleep that ended on that date.
   - Copy the values as they are. Leave a cell empty when there is no reading. Never fill a gap with a guess, an average or 0.
4. Run `node scripts/run.mjs data.csv --today YYYY-MM-DD --age AGE`. Add `--goal MINUTES` or `--wake HH:MM` if the user has said what they aim for. Leave out `--age` if it is unknown.
5. Check three random rows of the CSV against the tool results before you use the output.

## 2. Answer

- Lead with the answer to their question, then the two or three numbers behind it.
- Compare with their own usual range, not with other people.
- If `recovery.current` is false, say the score is from an earlier day because today hasn't synced.
- If `earlier_nights` is under 14, call it an early read.
- If `recovery` is null, say it needs last night plus three earlier nights.
- `body_age` has no number until 21 nights. Give the count instead.
- Pass on anything in `alerts`.

## Limits

- These are home-made wellness scores. They are not medical, and not Fitbit's or WHOOP's.
- Don't diagnose. For chest pain, fainting, trouble breathing or anything that worries them, tell them to get medical help.
- Don't suggest doses of medicine or supplements.
- If they are pregnant, ill or have a heart condition, say the scores may not fit them and their clinician's advice comes first.
