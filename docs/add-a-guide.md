# Add a library guide

1. Put the facts in `library/<slug>.json`, in the shape of `library/notion.json`.
2. Let somebody else, or another model, try to prove them wrong. Add a row to the first table in `docs/corrections.md`.
3. Name the apps it covers in `data/families.json`.
4. With a model key, set `LLM_PROVIDER=auto` and run `npm run library -- <slug>`. It writes `guides/<slug>.json`.
5. Run `node scripts/counts.ts` and `npm test`. The tests compare each quote with its passage, and name the numbers in this file that have to change.

To add something to a guide that is already written, put it under `added` in `library/<slug>.json`: new facts, a sentence for a step that exists, or a whole step. `library/slack.json` has one of each. `npm run library` puts them in and checks every sentence again. No model is needed.

When a person has read the facts behind the answers, put the date in `personReadAt`, both in `library/<slug>.json` and in `guides/<slug>.json`, and do step 5 again. The mark becomes "Checked guide".
