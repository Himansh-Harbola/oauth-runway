# OAuth Runway

**How long until my users can connect this app, and what do I do first?**

**Try it: https://oauth-runway-six.vercel.app**

A developer who builds an AI agent types an app, such as Slack or Gmail. The site answers for three cases: just me, my first customers, anyone. It shows the work, the provider's wait, and the steps in order, each with who acts: the developer's agent, the developer, a customer or the provider. Every fact links to the sentence it came from. A guide can be shared as a page, as Markdown, or as a prompt for a coding agent.

![The home page. Slack's three answers stand as rows on the left and as three runways on the right.](docs/home.jpg)

## The problem, and why this slice

Creating an OAuth app takes minutes. Getting it approved can take weeks, and the rule that decides between the two is rarely on the setup page. Composio's 99 public setup guides show every click, and a script that read them all found none that says how long the provider's review takes.

So this site answers that question and links to Composio's guides for the clicks. It has 10 library guides, and an agent that investigates any other app while you watch.

## Where to look first

1. [Slack](https://oauth-runway-six.vercel.app/g/slack), once for "Just me" and once for "Anyone". That is the whole idea.
2. An app nobody prepared: type its name on the home page and watch.
3. [How we checked](https://oauth-runway-six.vercel.app/checked): what we tried, what we had wrong, what nobody has proven.

## Run it

Node 22.18 or newer.

```
npm install
npm run dev
# open http://127.0.0.1:3000
```

Without any key you get:

- the library: 508 facts with their exact quotes, as pages, Markdown and JSON
- a first answer for 2,580 apps, from a copy of Composio's catalog
- nine recorded runs of the agent, each with the grade another model gave it
- a check of the sign-in link you built
- live runs that search and read real pages, then list raw findings instead of writing a guide

`npm test` needs no key. A few tests open public pages; `OFFLINE=1` skips them.

## Keys

Copy `.env.example` to `.env`. `npm run keys` asks every service one small question.

| Key | What it adds |
|---|---|
| `GEMINI_API_KEY`, or Claude (below) | Live runs write a full guide. With both, one takes over when the other is over its limit |
| `TAVILY_API_KEY` | Search that keeps working. The services without a key refuse after about 100 calls an hour |
| `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_` pair that Vercel sets | Live guides survive on a host. On a laptop they are files in `.data` |

For Claude:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

After `ant auth login`, also set `LLM_PROVIDER=anthropic`. The site notices a key by itself, but not a sign-in.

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

The model has no tools: it gets text and returns data. Steps: `lib/pipeline/`. Prompts: `lib/prompts.ts`. Checks: `lib/check.ts` and `lib/guard.ts`. Rules for the answer: `lib/levels.ts`.

The 3D airfield (`components/ui/airfield.ts`, three.js) shows the same rows as runways. It loads after the page. Without WebGL the rows stand alone and say the same.

## Key decisions

1. **One question for every app: who needs to connect?** Slack takes about an hour for yourself and up to 12 weeks for anyone.
2. **Your work and the provider's wait are never one number.** Work is our estimate. A wait is a figure the provider published, or our sum of several, marked as such. Where there is none, the bar has no end.
3. **Code gives the verdict, not the model.** In our tests one wrong word from a model turned Slack into "Self-serve". Now every fact about a review has to be accounted for.
4. **No quote, no fact.** Code must find the quote on the page, and a number must be in the quote.
5. **A second model argues against the first.** Most mistakes were true quotes under a sentence that said too much. Code cannot see that.
6. **Fixed steps instead of a free agent.** Easier to stop and to check, and no web page can give it orders.
7. **Failures are shown.** A refused search, an unread page and an open question stand on the guide.
8. **The mark says who checked.** "Library guide" means code and a second model. "Checked guide" needs a person's date.

What we turned down: [docs/decisions.md](docs/decisions.md).

## What we tested

`/checked` shows this and the next two parts in tables.

- We registered an app or a client at 4 providers: by script with the MCP servers of Notion and Linear (about a second), and through the forms of GitHub (at once) and Google (8 minutes, then the owner was locked out until they were added as a test user). We stopped at every consent screen. None of the four is exactly the route a guide recommends. [docs/setup-attempts.md](docs/setup-attempts.md)
- Code matched every quote to its page. A second model opened the page behind 435 of the 508 facts and tried to prove them wrong.
- Eight real runs with a free Gemini key on four apps nobody had written a guide for: 3 to 6.5 out of 10. The model that was changing the engine graded seven, a separate one the eighth.
- Before there was a key, another model graded guides that the agent made from files: 5 apps nobody prepared, with a prototype (4.5 to 8.5 out of 10), the nine recorded ones (4 to 7.5; of 27 answers 9 right, 17 mostly right, 1 wrong), and 8 under the real limit of 270 seconds, on a calculated clock (5.5 to 7.5; of 24 answers 12 right, 12 mostly right). [docs/trials.md](docs/trials.md)

## What we corrected

- 68 facts. Most had a true quote under a sentence that said too much, too little, or left out a condition. The last one: Google's security assessment is for every app whose data a server can reach, not only for apps that store it.
- 14 pieces of advice that are still around and no longer true. Slack wants 10 active workspaces, not 5. Spotify dropped its minimum of 250,000 users on 8 December 2026.
- 20 mistakes of our own. The last: a live guide said that Composio has no Strava toolkit, because its published list leaves Strava out.

All of them: [docs/corrections.md](docs/corrections.md)

## What we could not verify

- **Real runs are new and few.** Eight ran on 23 December 2026 with a free Gemini key. All ended with a guide, after 96 to 227 seconds, but five of the eight gave a wrong answer for one group of users. The last had all three answers right and two setup addresses wrong. The library was written earlier by Claude agents from files, not through an API.
- **No person has read the facts.** 73 were read by one model only: the second model added 59 itself and did not open 14. None of them decides an answer.
- **Nothing was tested past a consent screen.** No token, no administrator's approval, no review.
- 33 questions about the ten providers are open. Each guide lists its own, with an email that asks them.

More: [docs/limits.md](docs/limits.md)

## Limitations

- 10 library guides, not 100. A live run covers the rest, with less certainty. [Adding one](docs/add-a-guide.md) takes five steps.
- Code proves that a sentence is on a page, not that we understood it. It cannot tell an optional listing from a required one.
- The agent reads public pages in English and sees nothing behind a login.
- Facts carry the day they were read. Nothing re-reads them.

## Put it online

Any Node host that lets a request run for 300 seconds. The five steps, with the limits on live runs: [docs/put-it-online.md](docs/put-it-online.md). Nothing here deploys itself.
