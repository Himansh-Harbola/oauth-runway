# Limits

What this site does not know, cannot do, or has not proved.

## What nobody has done yet

- **The library was not written through a model API.** Claude agents answered the product's own prompts from files. The answers are saved in `recordings/library/`. Most of the trials used smaller Claude models in the same way.
- **Real runs are new and few.** All of them ran within one day, 23 to 24 December 2026, with a free Gemini key. [trials.md](trials.md) lists every one, with its grade and what the agent wrote. They show what goes wrong. They are too few to say how often. Nobody has tried a paid Gemini key or a Claude key.
- **The library is not a sample of what a live run gives.** Its facts were collected over hours by two large models and challenged. A live run has four and a half minutes at most and uses smaller models. [trials.md](trials.md) has the grades for unprepared apps.
- **No person has read the facts.** Until someone does and enters a date, every guide says so. Some facts have been read by one model only. [corrections.md](corrections.md) names them.
- **Nothing was tested past a consent screen.** No token, no administrator's approval, no publishing, no review. [setup-attempts.md](setup-attempts.md) has the list.

## What the checks cannot see

- Code proves that a sentence is on the page. It does not prove that the sentence means what the fact says. That is why a second model reads the facts that decide a verdict.
- Code cannot tell an optional listing from one that is required. If the writing model files a provider's review under "Other routes" and says that a route needs none, the guide says "Self-serve". For that reason the other routes always stand on the same page as the verdict.
- A requirement that was found and is in no step is shown on the step that hands in the app. A requirement that nobody took from the page is missing, and no check can see that.
- A provider's page can be wrong or old. Where two pages disagree the guide shows both.
- Rules change. Every fact carries the day it was read. Nothing checks them again by itself.

## What is an estimate

- Hours of work come from one table in `lib/schema.ts`, in minutes for each kind of task. Only Google's hours use a time that we measured. None of the figures includes finding a customer, an administrator or a tester.
- "In all" for a review with several stages is our sum. The provider gives the stages, not the total.
- Waiting for a customer's administrator is not in any figure.

## What the live agent cannot do

- It reads public pages only. Anything behind a login is out of reach, and that is where some providers show the current review time.
- It opens up to 17 pages, and up to 8 more for questions that are still open. It has no browser. A page that needs one is read from the search service's copy, or listed as unread.
- A page that refuses automated visitors is not visited another way.
- Without a search key there are two free services. Each refuses after about 100 calls an hour from one address, or sooner when several runs start together. A run then waits once, for up to 35 seconds, and asks again. If that does not help, it says so.
- It has to end within 270 seconds. [trials.md](trials.md) has the times of the real runs, and of the older ones with a calculated clock.
- It is only as good as the pages that its searches return. For Salesforce the pages with the answer never came up, and a longer reading did not help. Typing the address of such a page starts the agent on that site.
- The prompts and the word rules are in English. We have not tried a provider whose pages are in another language.

## What real runs still get wrong

The same kinds of faults came up again and again in [the real runs](trials.md#the-first-runs-with-a-real-model). Many are caught by code now. These are left:

- **What a kind of app cannot do.** Many providers have several kinds of apps. The guide names the right kind and often leaves out its limits.
- **Whether the account itself needs an approval.** Some providers approve every developer account and say so only on the sign-up form. The agent reads documentation and does not open that form.
- **Which comes first, the approval or the keys.** Some providers give out keys only after a review, and the guide can put them earlier. The question for small models now asks for this order. Run 16 had this change, but the agent never found the approval that Ticketmaster asks for, so the order is still unproven.
- **Two ways to sign in.** Some providers have a second way for the developer's own account, such as client credentials. Its steps can end up in the list for customers.
- **Which plan includes the API.** Prices stand in tables, and the agent sees a table as plain text. It can miss that the free plan has no API.
- **Facts about other products.** When a provider makes many things, facts about them fill the list. "A review takes 2 to 4 minutes" was about a tool that reviews code.
- **Open answers.** When the page with the rule does not come up, or the small model passes over it, the guide says "Not known". The provider's pages may still have the answer.

## What a free Gemini key allows

Google showed these limits for our key in AI Studio on 23 December 2026. Every model has its own.

| Models | Calls a minute, each | Calls a day, each | Their work here |
|---|---|---|---|
| Gemini 3.1 Flash Lite and 3.5 Flash Lite | 15 | 500 | Choosing pages, copying facts, planning the second look, challenging facts |
| Helium, 3.6 Flash, 4 Hydrogen, 3.8 Flash and 3 Flash Preview | 5 | 20 | Writing the guide, in two calls |

- A run asks the models 22 to 31 questions (five runs measured), and more when one is overloaded and the next has to be asked. The two Flash Lite models allow 1,000 calls a day together, so the free key carries about 20 runs a day.
- The better models allow 100 calls a day together, two for each run. On the first evening Helium and 3.6 Flash were used up after six runs and our tests, and the others were often overloaded.
- When the better models are used up or overloaded, Flash Lite writes the guide too. It is simpler then.
- The two Flash Lite models return fewer facts than Claude Haiku 5.5 did in our trials. So they get one page at a time, with the passages pointed out that sound like a rule. They still file some facts under the wrong question or the wrong people. Code corrects the cases that we saw.
- The two share the reading, and each fact goes for its second look to the one that did not write it. Only when that one is over its limit does the same model look again.
- Any of these models can be overloaded for a few seconds or for minutes. The next one then gets the question at once. If none answers in time, the guide is partial and says so.
- Two runs at the same time share the calls of a minute, so both are slower. We have not measured by how much.

## What we left out

- A hundred library guides. There are ten, and a live run for the rest.
- Checking every guide again on a schedule.
- Sign-in on this site, saved projects, and progress kept anywhere but in your browser.

## What we could not find out for the ten library guides

| Provider | Still open |
|---|---|
| DocuSign | Whether a small company can join the partner program. The page with the entry rules did not load for us. One small company reported a rejection for having fewer than 20 employees. |
| DocuSign | Which paid plans are enough to go live. A developer was refused with Business Pro, and Docusign staff did not say which plan works. |
| DocuSign | Which integrations are promoted automatically. Docusign only says that some may qualify. |
| DocuSign | What the partner program costs, and how long the partner application takes. |
| DocuSign | Whether a first customer could use your app as a private custom integration, without the partner program. Docusign's older go-live section puts integrations that your customers' employees use internally in that group, but calls an app that many customers connect a public integration. |
| GitHub | Whether GitHub reviews OAuth apps. We found no page that asks for a review, and none that says there is no review. |
| GitHub | How long a GitHub Marketplace listing takes to be reviewed. You need a listing only to be found or sold there. |
| GitHub | Rules written for AI products. We checked sections H and J of the Terms of Service and found none. |
| Google | What the security assessment costs for Gmail. The only prices Google publishes are on its Health API page. |
| Google | Who gets the free assessment tier that Google's FAQ mentions. |
| Google | Whether adding a permission during a review starts the review again. |
| Google | Whether Composio's Gmail toolkit will go through Google's MCP servers by February 1, 2027. Composio's Gmail page did not mention the rule on December 23, 2026. |
| HubSpot | What a customer sees when your app already has 25 installs and they try to connect. |
| HubSpot | How long reviews take in practice. HubSpot's forum thread about it did not load for us. |
| HubSpot | How long a refresh token lasts, and what makes a customer connect again. |
| LinkedIn | How long the Community Management review takes. LinkedIn publishes no time. The 30 business days you may read about are for its Advertising API. |
| LinkedIn | What a "default page" is. LinkedIn says an individual developer selects one when creating an app, and does not explain it. |
| LinkedIn | Whether an app can be created without the website. We found no API or command-line way. |
| Microsoft | Whether one person without a registered company can become a verified publisher. A developer asked on Microsoft's forum in October 2026, and we found no answer from Microsoft. |
| Microsoft | How long a customer's administrator takes to approve your app. That wait depends on the customer, not on Microsoft. |
| Microsoft | Whether reading Teams messages needs a separate approval from Microsoft. The page that described one is gone. |
| Notion | How long an access token for the Notion API lasts. Notion gives times only for its MCP server. |
| Notion | The rules for redirect addresses, such as whether localhost is allowed. |
| Notion | Whether Notion's developer terms limit AI training. That page did not load for us, so read it before you launch. |
| Shopify | How long an App Store review takes. Shopify gives no figure. Developers reported waits from 10 business days to a month. |
| Shopify | Whether a store can install a public app while it is still a draft. |
| Shopify | Whether an app for one store needs any approval. We found only a table cell that says it does not. |
| Slack | Whether an unlisted app has a limit on installs. We checked the pages on distribution, rate limits and terms, and found none. |
| Slack | How long reviews take in practice. Slack shows a current estimate on the submission page, which needs a login. |
| Slack | Which rule covers a commercial app before it can be submitted. For most apps, submitting is what gives the authorization the terms ask for, and that needs 10 active workspaces first. |
| Spotify | How long approval for the Business tier takes. Spotify publishes no time. |
| Spotify | What the Business tier costs. The application form is behind a login. |
| Spotify | Whether a business can apply before its product is public. Developers asked on Spotify's forum, and staff had not answered by December 22, 2026. |
| Spotify | Whether Spotify bars every AI agent, or only one that is controlled by voice, eyes or gestures. Its sentence can be read both ways. |
