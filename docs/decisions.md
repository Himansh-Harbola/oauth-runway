# Decisions

The choices that shaped the site, what we turned down, and why.

## Why this question

Composio already publishes guides for setting up your own OAuth app, at composio.dev/auth. They show every click. On 23 December 2026 a script read all of them and counted what they cover.

| What a guide contains | Guides | Of |
|---|---|---|
| Can be read | 99 | 99 |
| Names a redirect address of Composio | 84 | 99 |
| Mentions a review, approval or verification | 53 | 99 |
| Mentions a user limit or test users | 28 | 99 |
| Helps when something goes wrong | 17 | 99 |
| Says how long the provider's review takes | 0 | 99 |

The part that decides a launch date is the part that is missing. So this site answers one question, "How long until my users can connect, and what do I do first?", and links to Composio's guides for the clicks.

## Why these ten apps

The assignment asks for a few varied apps. What varies most is the thing that stands between a finished app and its users, so each guide stands for one kind of it.

| What stands in the way | Apps |
|---|---|
| Nothing: anyone can connect without a review | GitHub, Notion |
| A review, which takes weeks or has no date | Slack, Google (Gmail), HubSpot, Shopify |
| The customer's administrator | Microsoft |
| Rules on who may apply at all | Spotify, LinkedIn, DocuSign |

For seven of the ten Composio runs a shared app. They are here because that app ends where a product begins that wants its own name, its own permissions or its own limits. For Shopify, Spotify and DocuSign there is no shared app, so nobody gets around the setup.
**Turned down:** ten apps of the easy kind. They would have been quicker to write and would have shown one answer ten times.

## The decisions

### 1. One fixed question for every app: who needs to connect?

Just me, First customers, Anyone. The answer changes more between these three than between most apps: Slack takes about an hour for yourself and up to 12 weeks for anyone.
**Turned down:** a path for each provider's own terms, such as "internal" or "unlisted". They cannot be compared between apps.

### 2. Difficulty always means your own app

Composio's shared app, a server that registers itself and an API key are shown as shortcuts.
**Turned down:** the verdict "no app needed". It would be true for one product of a provider and false for the next.

### 3. Your work and the provider's wait are two different things

Hours of work are our estimate and say so. A wait is a figure from the provider's own page, or our sum of several such figures, marked as a sum. Where there is none, the page says "wait not published" and the bar has no end.
**Turned down:** one number for both, and an estimated wait. A guess about somebody else's queue looks exactly like a fact.

### 4. Code works out the verdict, the model does not

The model fills in forms. Six words such as "Self-serve" and "Review first" come from typed rules over checked facts. "Self-serve" needs every fact about a review to be accounted for.
**Turned down:** asking the model how hard an app is. In our tests one wrong word turned Slack into "Self-serve".

### 5. No quote, no fact

Every fact carries a sentence from the page, and code looks for that sentence on the page. Numbers in the text must appear in the quote.
**Turned down:** links alone. A link shows where a claim might come from, not that the page says it.

### 6. A second model tries to prove the facts wrong

Most mistakes were true quotes under a statement that said too much. Code cannot see that. Another model can.
**Turned down:** a confidence score from the model that wrote the fact.

### 7. A fixed series of steps, no free-roaming agent

Find the company, find its pages, read them, pull out facts, check, look again, write. The model never gets tools and never invents an address: it picks from numbered lists.
**Turned down:** one agent with search and browsing. It is harder to stop, to check and to explain, and a page could tell it what to do.

### 8. Official means shown to be official

Only the provider's own pages can set a verdict, a wait or a limit. Whether a site is the provider's is worked out from links, redirects and metadata. Forum posts are shown as reports.
**Turned down:** "the address contains the brand's name". That accepted appsforstrava.com.

### 9. A failure is shown as a failure

A search that was refused, a page that did not load and a question without an answer are listed on the guide.
**Turned down:** leaving gaps out. "Nothing found" and "could not look" are different answers.

### 10. A product nobody can identify gets no guide

If the hints about which company is meant do not agree, the run stops and asks for the website.
**Turned down:** writing about the most likely company. An invented app would get a confident guide.

### 11. The catalog says how Composio connects, nothing more

The first answer comes from Composio's catalog in well under a second, and says whose statement it is.
**Turned down:** "this provider has no OAuth" when the catalog lists an API key. Coinbase shows that this can be false.

### 12. Live runs create nothing

The agent reads public pages. It registers no app, fills in no form and signs in nowhere. What we set up ourselves is a dated log.
**Turned down:** a button that registers a client at the provider. Anybody could press it all day, and the servers we tried offer no way to delete one.

### 13. The mark on a guide says who checked it

"Library guide" means code and a second model. "Checked guide" needs a person's date, which no script sets.
**Turned down:** "verified". A reader would assume a person.

### 14. The numbers about this project are counted, not typed

`scripts/counts.ts` counts facts, trials and corrections from the files in this folder. A test fails when the result is old. A typed count of facts had gone out of date twice in one night.
