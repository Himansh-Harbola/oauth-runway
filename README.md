# OAuth Runway

**How long until my users can connect this app, and what do I do first?**

**Try it: https://oauth-runway-six.vercel.app**

A developer who builds an AI agent types an app, such as Slack or Gmail. The site answers for three cases: just me, my first customers, anyone. It shows the work, the provider's wait, and the steps in order, each with who acts: the developer's agent, the developer, a customer or the provider. Every fact links to the sentence it came from. A guide can be shared as a page, as Markdown, or as a prompt for a coding agent.

![The home page. Slack's three answers stand as rows on the left and as three runways on the right.](docs/home.jpg)

## The problem, and why this slice

An OAuth app is your product's registration with a provider; users see its name when they connect. Creating one takes minutes. Getting it approved can take weeks, and the rule that decides between the two is rarely on the setup page. Composio's 99 public setup guides show every click, and none says how long the provider's review takes. So this site answers that question and links to Composio's guides for the clicks.

It has 10 library guides, and an agent that investigates any other app while you watch. The ten differ in what stands in the way:

| What stands in the way | Apps |
|---|---|
| Nothing: no review | GitHub, Notion |
| A review that takes weeks, or has no date | Slack, Google (Gmail), HubSpot, Shopify |
| The customer's administrator | Microsoft |
| Rules on who may apply | Spotify, LinkedIn, DocuSign |

## Where to look first

1. [Slack](https://oauth-runway-six.vercel.app/g/slack), once for "Just me" and once for "Anyone". That is the whole idea.
2. An app nobody prepared: type its name on the home page and watch.
3. [How we checked](https://oauth-runway-six.vercel.app/checked).

## Run it

Node 22.18 or newer.

```
npm install
npm run dev
# open http://127.0.0.1:3000
```

Without any key you get the library with 543 facts and their quotes, a first answer for 2,580 apps from a copy of Composio's catalog, nine recorded runs, and live runs that list raw findings instead of writing a guide. `npm test` needs none either. `OFFLINE=1` skips the few tests that open public pages.

For full live guides, copy `.env.example` to `.env`:

| Key | What it adds |
|---|---|
| `GEMINI_API_KEY`, or Claude (below) | Live runs write a full guide. With both, one covers for the other |
| `TAVILY_API_KEY` | Search that keeps working. The services without a key refuse after about 100 calls an hour |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_` pair that Vercel sets | Live guides survive on a host. On a laptop they are files in `.data` |

For Claude:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

After `ant auth login`, also set `LLM_PROVIDER=anthropic`. `npm run keys` tests every key.

To put it online: [docs/put-it-online.md](docs/put-it-online.md).

## How it works

```
a name or an address
  catalog      a first answer at once, without a model
  company      two hints must agree on who is meant, or the site asks for the website
  pages        a model picks from a numbered list, never an address of its own
  facts        a model writes a fact and copies the sentence it rests on
  check        code finds that sentence on the page. A second model tries to prove the fact wrong
  look again   more pages for what is still open, and a second reading of rules the first one passed over
  guide        a model fills in two forms. Code removes what has no source
  answer       code works out the difficulty, the hours and the wait
```

The model has no tools: it gets text and returns data. Steps: `lib/pipeline/`. Prompts: `lib/prompts.ts`. Checks: `lib/check.ts` and `lib/guard.ts`. Rules for the answer: `lib/levels.ts`. The 3D airfield: `components/ui/airfield.ts`.

## Key decisions

1. **One question for every app: who needs to connect?** Slack takes about an hour for yourself and up to 12 weeks for anyone.
2. **Your work and the provider's wait are never one number.** Work is our estimate. A wait is the provider's own figure, or our sum of several. Where there is none, the bar has no end.
3. **Code gives the verdict, not the model.** In our tests one wrong word from a model turned Slack into "Self-serve".
4. **No quote, no fact.** Code must find the quote on the page, and a number must be in the quote.
5. **A second model argues against the first.** Most mistakes were true quotes under a sentence that said too much.
6. **Fixed steps instead of a free agent.** Easier to stop and check, and no web page can give it orders.
7. **Failures are shown.** A refused search, an unread page and an open question stand on the guide.

What we turned down, and why these ten apps: [docs/decisions.md](docs/decisions.md).

## What we tested, corrected, and could not verify

- **Setup attempts at 4 providers:** Notion and Linear by script, GitHub and Google through their forms. We never went past a consent screen, so no token, no administrator's approval and no review was tested. [docs/setup-attempts.md](docs/setup-attempts.md)
- **The library:** a second model opened the page behind 435 of the 543 facts and tried to prove them wrong. 68 facts were changed. 108 were read by one model only: 94 that were added while checking, and 14 that the second model did not open. None of them decides an answer.
- **A last sample** of 19 statements from all ten guides against that evening's pages: 12 true, 7 incomplete, 0 wrong. The seven gaps are closed. The biggest: from February 1, 2027 external AI agents must use Google's own servers for Gmail.
- **17 real runs with a free Gemini key**, on eleven apps without a guide here: 2 to 6.5 out of 10, after 96 to 227 seconds. 6 of the 17 were wrong for one group of users, and 5 more left an answer open that the provider's pages give. One of these ended without a guide. Five apps, drawn by chance, got 5, 3.5, 3, 3 and 4. Before that, 22 guides that the agent made from files got 4 to 8.5 out of 10. Who graded, and how: [docs/trials.md](docs/trials.md)
- **Corrected:** 14 pieces of advice that are still around and no longer true, and 24 mistakes of our own. [docs/corrections.md](docs/corrections.md)
- **Open:** 34 questions about the ten providers. Each guide lists its own, with an email that asks them. And no person has read the facts yet.

## Limitations

- 10 library guides, not 100. A live run covers the rest, with less certainty. [Adding one](docs/add-a-guide.md) takes five steps.
- Code proves that a sentence is on a page, not that we understood it. It cannot tell an optional listing from a required one.
- The agent reads public pages in English and sees nothing behind a login.
- The public copy runs on a free Gemini key, which carries about 20 live runs a day.
- Facts carry the day they were read. Nothing re-reads them.

More: [docs/limits.md](docs/limits.md)
