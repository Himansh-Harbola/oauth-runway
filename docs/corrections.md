# Corrections

What we had wrong, what the providers' own pages have wrong, and how each was found. Everything here dates from 22 and 23 December 2026.

## What the second model did

Two models worked on the ten library guides, Claude Opus 5.6 and Claude Fable 5.2, each on the other's facts. The first collected facts with an exact quote. The second opened the page behind a fact, read around the quote and tried to prove the fact wrong. Code compares every quote with the live page, whoever found it.

| Provider | Facts today | Opened by the other model | Of these, changed | Added by the checking model | Not opened by it |
|---|---|---|---|---|---|
| DocuSign | 47 | 40 | 10 | docusign-28, docusign-30 to docusign-32 | docusign-22, docusign-26, docusign-27 |
| GitHub | 39 | 32 | 2 | github-28 to github-33, github-t3 | none |
| Google | 80 | 54 | 8 | google-29 to google-30, google-33 to google-34, google-36 to google-38, google-a18 to google-a36 | none |
| HubSpot | 53 | 50 | 5 | hubspot-31, hubspot-33, hubspot-36 | none |
| LinkedIn | 49 | 41 | 4 | linkedin-29 to linkedin-36 | none |
| Microsoft | 58 | 42 | 8 | microsoft-29, microsoft-31 to microsoft-34, microsoft-a19 | microsoft-1, microsoft-9 to microsoft-11, microsoft-21 to microsoft-24, microsoft-26, microsoft-28 |
| Notion | 39 | 30 | 3 | notion-29, notion-31 to notion-32, notion-a1 to notion-a6 | none |
| Shopify | 72 | 52 | 11 | shopify-29 to shopify-33, shopify-35 to shopify-40, shopify-a19 to shopify-a23, shopify-p5, shopify-t3 to shopify-t4 | shopify-26 |
| Slack | 62 | 55 | 11 | slack-29 to slack-30, slack-a21 to slack-a24, slack-t2 | none |
| Spotify | 44 | 39 | 6 | spotify-28 to spotify-32 | none |

No fact had to be removed. 72 facts came last, nine for each provider whose answer involves a review. A review of the finished site had found requirements that four guides left out, so we searched again for all eight. The other model read every one of the 72 quotes where it stands and had 24 facts reworded. Another 29 came from the third review: nine for Slack, six for Google, four each for Shopify, HubSpot and Microsoft, two for DocuSign. The fourth review added 11: five for Microsoft, five for Shopify, one for GitHub. The fifth added four: two for Google, two for Slack. One model found each gap, the other read the page. The last audit, on the evening of 23 December, added 26: fourteen for Google, four each for Slack and Notion, three for Shopify, one for Microsoft. Then a separate agent tried to disprove those 26 on their pages. 19 held, six left something out, one said too much, and none was wrong. All seven were changed, and nine facts were added for what was missing: five for Google, two each for Shopify and Notion. All of these agents were Claude Opus 5.6, so no second model has read these 35.

Most of the changed facts had a true quote and a statement that said too much, too little, or left out a condition. In a few, only a date or a better source was missing.

The facts in the last two columns have been read by one model only. None of them decides an answer: every fact that does was opened by both models. For the last 19 of those this was done on 23 December, at the end. Both models opened each page, agreed on 15 facts without a change, and four were reworded.

No person has read the facts yet.

### The changes that mattered

- **Google:** "10 business days" and "6 weeks" were recorded as the longest a review can take. The page calls them expected times and says they are not guaranteed.
- **Google:** a paid security assessment was recorded for every app that reads mail. The page has a condition, and it took us two attempts to get it right. It is not "stores the data on a server" but "a server can reach the data", which is true for almost every hosted agent.
- **Notion:** a connection type limited to selected workspaces was offered for a customer pilot. It is meant for your own workspaces, and the choice is permanent, so this advice would have cost a customer a new connection.
- **DocuSign:** "may be eligible for automatic promotion" had become "no review".
- **GitHub:** a rule about enterprises came from a page that GitHub has not updated. A changelog entry of 23 October 2026 says the opposite.
- **Shopify:** a rule that starts in January 2027 was missing altogether. Without "Good" standing in Partner Health, an organisation cannot submit an app.
- **Spotify:** the owner's Premium subscription was recorded as necessary for every app. The pages say so for the Personal tier only.

## Advice you may still find that is no longer true

Forum answers, blog posts and older guides still say these things. So may a model that learned from them.

| Provider | What you may read | What is true now | Where it says so |
|---|---|---|---|
| Slack | You need 5 active workspaces before you can submit | You need 10, and must stay at 10 for the whole review | [Slack Marketplace review process](https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide) |
| Spotify | You need 250,000 monthly users before you can apply | That minimum went on 8 December 2026. Any registered business can apply | [Spotify's developer blog](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers) |
| HubSpot | Create a public app or a private app in your account | Neither can be created any more. New apps are developer projects | [Legacy apps](https://developers.hubspot.com/docs/apps/legacy-apps/overview) |
| Google | For your own account, stay in Testing and reconnect every week | Personal mode needs no verification and has no 7-day limit. You cannot change it later | [Manage app audience](https://support.google.com/cloud/answer/15549945) |
| Shopify | Offline tokens never expire | Apps created since 1 December 2026 must use offline tokens that expire | [Access tokens](https://shopify.dev/docs/apps/build/authentication-authorization/access-tokens) |
| DocuSign | Make 20 successful API calls before you go live | Removed in October 2025. A blog post that the help pages link to still repeats it | [DocuSign's community forum](https://community.docusign.com/developer-tools-175/no-more-20-api-calls-introducing-the-streamlined-integration-go-live-experience-in-apps-keys-25623) |
| GitHub | An OAuth app can have only one callback address | It can have up to 10 | [Creating an OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) |
| Google | Every app that reads Gmail pays for a security assessment | Only when a server can reach that data, stored or not. Google itself charges nothing | [Restricted scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) |
| LinkedIn | Development access allows 100 calls a day, 10 for each member | 500 a day, 100 for each member | [Increasing access](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access) |
| Microsoft | Reading mail never needs an administrator | In new tenants, normal users cannot approve Mail.Read | [Manage app consent policies](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies) |
| Notion | Access tokens never expire and cannot be renewed | There are refresh tokens now. Each renewal returns a new pair | [Authorization](https://developers.notion.com/guides/authorization/overview) |
| Shopify | Create a custom app in the Shopify admin | New custom apps are created in the Dev Dashboard | [Create apps using the Dev Dashboard](https://shopify.dev/docs/apps/build/dev-dashboard/create-apps-using-dev-dashboard) |
| Spotify | Connections last for ever | Every user signs in again 6 months after agreeing | [Refresh tokens](https://developer.spotify.com/personal/documentation/web-api/concepts/refresh-tokens.md) |
| Spotify | Use `http://localhost` while you develop | Spotify refuses localhost. Use a loopback address with a port | [Redirect addresses](https://developer.spotify.com/personal/documentation/web-api/concepts/redirect_uri) |

## Our own mistakes

The site was changed after each of these. The one about our rules is narrowed, not closed: [limits.md](limits.md) says how "Self-serve" can still be wrong.

| What we had | What is true | How it came out |
|---|---|---|
| Google's security assessment is for apps that store Gmail data on a server | It is for every app whose data a server can reach, stored or not. A hosted agent that only passes mail through needs it too | On the last morning both models opened the 19 facts that decide an answer and had been read by one of them. Both objected to this one |
| Listing a Slack app only lifts limits | Slack's API terms forbid commercial distribution without authorisation. For most apps, submitting to the Marketplace is how you get it | The other model checked our text against the terms |
| Our rules decide how hard an app is, so a careless model cannot | With one wrong word from the writing model, Slack, Google, HubSpot and LinkedIn became "Self-serve" against 6 to 12 facts about their reviews. Now every such fact has to be accounted for, or the answer is "Unclear" | We tried to break our own rule |
| "Multitenant apps are available to users in other tenants" proves that Microsoft asks for no review | It does not say so. Both models had read it that way. The fact is still shown and no longer decides anything | A third reading of all facts of that kind |
| "This provider has no OAuth", taken from Composio's catalog | The catalog says how Composio connects, no more. Coinbase is listed with an API key and does offer OAuth to approved partners. The site now says only what the catalog knows | A check against the provider's page |
| "0 pages found" for an app | The search service had refused the call because we had asked too often. A failed search is now shown as failed | A number that looked too clean |
| "A second model challenged every fact", in our own status line | It opened the pages behind most of them. The table above has the figures | Counting for this page |
| Composio's shared apps are approved | HubSpot's was still waiting for approval. The site says "usually" and names what a shared app means for you | Reading Composio's own page |
| The redirect address in most of Composio's guides | Its current documentation calls that one old and names another. We show the current one | Comparing the guides with the documentation |
| 86 of Composio's guides use the old address | That count had matched either address. 27 name only the old one, 14 only the new one, 43 both and 15 neither | Counting again before publishing |
| An address with the brand's name in it is official | That rule accepted appsforstrava.com. An address now needs a link from the provider or evidence of that kind | A trial on five apps |
| Our number check keeps out invented numbers | It also deleted a true sentence because "each one you need" was read as the number 1, and refused true facts whose error code stood beside the quote | The same trial |
| Sentences over a length limit are dropped | In a trial, 10 of 10 routes were over a limit and would have vanished. Long text is now shortened, never dropped | Counting what a rule would remove |
| A list of steps needs no more than 28 | Google's list for "Anyone" and Zoom's have 35. Both lost their last steps, among them the real connection at the end. The limit is gone, and a test looks at the end of every list | Grading the guides line by line |
| A guide with 40 facts covers what a review asks for | Slack also wants a landing page, a support page and a privacy policy. HubSpot has a policy to accept, Microsoft wants two roles on one person, Google wants a video. Shopify lists no app without a user interface. None of it was in our guides. 116 facts and 13 steps were added | Reviews of the finished site |
| The Markdown copy of a guide says the same as the page | For Spotify and for LinkedIn Pages it said that anyone can connect without a review. Both have one. The page was right, the copy had no line for a route that only businesses may use | Both models, in the fourth review |
| A Google app is set to In production at the end, when everything is approved | It has to come before the verification. While an app is in Testing, Google's own pages say that verification is not required. We moved the step | Opus 5.6, in the fifth review. Fable 5.2 read the page and agreed |
| "Use GitHub MCP: its server registers your client by itself, so there is no app to create" | GitHub's MCP server needs an OAuth app like the rest of its API, and so does Box's. The site had offered this for every app with an MCP server in Composio's catalog. It now does so only where the catalog says that clients register themselves | The sixth and last review |
| A run fits into 270 seconds, as the calculated clock had shown | That clock counted searches, pages and model answers, and not the time of our own code. In a live run without a model key, one search pattern kept the whole server busy for 45 seconds over a long text. The same run now takes 11 seconds, and a test watches the pattern | The last live run before handing over |
| "Composio's catalog has no Strava toolkit yet", in a step of the live guide for Strava | The list of toolkits that Composio publishes leaves Strava out, but a Strava page with a toolkit is still online. The step now says what the list says and links to it. The same guide gave the sign-in address for phones, and the page where people see their connected apps instead of the one where an app is made. Both rules are changed, for every app | A separate model compared the eighth real run with Strava's pages |
| The Google guide has the rules that Google sets for AI agents | It lacked the one that decides most: from February 1, 2027 external agents have to use Google's own MCP servers or gwscli, not the plain Gmail API | An agent compared 19 statements of the library with the providers' pages, on the last evening |
| The script for Composio is complete | It named no permissions. Composio then asks for its own default set, and for Gmail that is the whole mailbox | An agent followed the guides as a developer would |
| "List every address that will call Shopify for your product" is enough for the allowlist | With Composio the calls come from Composio's addresses, and the guide did not say so | The same sample |
| The scripts for Composio can run as they stand | TypeScript's strict setting refused every copy, because an environment value can be missing. And an app called 1Password would have got a variable that begins with a digit. The scripts now check their values first | We compiled all 19 copies against Composio's SDK 0.36.0 and ran them with the network replaced by a stand-in |

## A last sample of the guidance

On the evening of 23 December a separate Opus 5.6 agent took 19 statements from all ten library guides and compared each with the provider's pages of that evening. None was wrong. Seven left something out, and the guides say it now.

| Guide | What it said | What the pages say | What we added |
|---|---|---|---|
| Slack | 10 or more active workspaces before you submit, and 30 days until the next try after a refusal for low usage | True | |
| Slack | Up to 10 business days, then up to 10 weeks | True. The 12 weeks in all are our sum, and marked so | |
| Slack | An unlisted app reads history at one request a minute, 15 messages each | True | |
| Google | Just me: a Personal project needs no verification, has no user cap, and stays Personal | Incomplete | In a Google Workspace organization the administrator may still have to allow the scopes |
| Google | First customers: fewer than 100 users, over the life of the project | Incomplete | A customer's administrator can block unverified apps |
| Google | About 10 business days for a sensitive scope, 6 weeks for a restricted one, not guaranteed | True | |
| Google | The rules for AI products: no training, a client of their own for agents, protection against prompt injection | Incomplete | From February 1, 2027 external agents must use Google's MCP servers or gwscli. It is a step, a condition and an open question now |
| GitHub | Expiring tokens for apps made from January 5, 2027. No # in a redirect address from February 1, 2027 | True | |
| GitHub | A private app installs only on its owner's account, a public one on any | True | |
| Microsoft | Normal users cannot approve mail or calendar permissions | Incomplete | This is the default of new tenants, and another Microsoft page says the opposite. The guide shows both |
| Microsoft | Partner checks usually take 3 to 5 business days, and publisher verification is free | True | |
| Notion | A public connection works without a review, and its scope of installation is final | True | |
| Notion | Just me: an internal connection gives you a token at once | Incomplete | It opens no page until you grant access. A personal access token is quicker for your own scripts |
| Shopify | An app for one customer needs an IP allowlist first | Incomplete | When Composio makes the calls, its addresses belong on the list |
| Shopify | $19 USD once, and an app for several merchants has to be in the App Store | Incomplete | A processing fee of 2.9% on all billing |
| Spotify | Five other users on the Personal tier, and only registered businesses on the next one | True | |
| HubSpot | 10 installs, 25 before a listing, 3 active ones to be listed, a first review within 10 business days | True | |
| LinkedIn | Community Management is for registered organizations, and no review time is published | True | |
| DocuSign | The partner program comes first and takes weeks, and a manual review takes 24 to 48 hours | True | |

The same evening another agent followed three guides as a developer would, up to the point where an account is needed. Four gaps came out: the script for Composio named no permissions, no step said how to start a connection, Slack's guide did not say where the client ID and the secret are, and no step switched the Gmail API on. All four are closed.

## Where a provider contradicts itself

These are shown in the guides, under "What we could not confirm".

- **Google:** one page expects 10 business days for a sensitive permission, another says up to 10 days.
- **Google:** one page lets any app with fewer than 100 users skip verification. The policy counts that as personal use only when you know all of them personally.
- **HubSpot:** one page says that the kind of distribution cannot be changed after the first upload. The changelog says a private app can switch later.
