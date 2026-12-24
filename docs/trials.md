# Trials of the live agent

What happens when a visitor types an app that nobody prepared? These are the trials we ran, with the grades and the faults. By world time (UTC), run 17 and one more ran on 24 December 2026, and all the others on 23 December.

## Read this first

- **Only the first part used a real model API**, and one run at the end that nobody graded. For all the other trials there were no keys. Helper agents answered the exact prompts from files instead: Claude Haiku 5.5 chose pages and pulled out facts, Claude Sonnet 5.6 challenged and wrote. That is close to an API call and not the same thing.
- **The search, the page reading and the checks were real.** They ran on live pages.
- **The graders were not neutral.** They were Claude Opus 5.6 and Claude Fable 5.2, the two models that designed this site. Each opened the provider's own pages, 1 to 32 of them, and compared the guide line by line. TikTok's site refused the grader, so that grade rests on search copies.
- **What a grade means.** 10: a developer could follow it and nothing important is wrong or missing. 8: the three answers are right, with small gaps. 6: the answers are right, but something that costs days is missing or misleading. 4: one of the three answers is wrong.

## The first runs with a real model

Runs 1 to 16 ran between 19:08 and 01:24 in India, run 17 at 12:32 the next day, with a free Gemini key and a free Tavily key. None of the eleven apps has a guide of ours. Strava and Twilio had been tried before, in the older trials below. Asana's pages were also used to choose the question for the reading model, so Asana is the easiest.

The first seven grades come from Claude Opus 5.6, which was changing the engine between these runs, so it was not neutral. It compared each guide with one to three of the provider's own pages. The last ten were graded by separate Opus 5.6 helpers that had not worked on the engine. They opened 14, 31, 27, 21, 27, 15, 8, 20, 32 and 18 pages.

**The number of each run opens the result as the agent wrote it, faults included**, so you can check the grade.

| Run | App | Seconds | Facts kept | The three answers | Grade | Biggest fault |
|---|---|---|---|---|---|---|
| [1](real-runs/1-asana.md) | Asana, 19:08 | 227 | 23 | Own account and everyone right. First customers wrong: "No review found" | 3 | Asana wants a review before anyone outside your organization connects, and the guide does not say so |
| [2](real-runs/2-asana.md) | Asana, 20:49 | 157 | 84 | Own account and everyone right. First customers wrong again: "No review found" | 4 | Its steps for first customers leave out the review that Asana wants before anyone outside your organization connects |
| [3](real-runs/3-pipedrive.md) | Pipedrive, 20:53 | 121 | 88 | Own account and first customers right. Everyone wrong: "Review first" | 4.5 | It never opened the page that says any company can install a private app from a link, and it took the waiting time from a forum post |
| [4](real-runs/4-eventbrite.md) | Eventbrite, 20:58 | 96 | 55 | "No review found" twice, which fits the pages. Everyone: "Unclear" | 5 | It took the optional listing in Eventbrite's marketplace for the way in |
| [5](real-runs/5-asana.md) | Asana, 21:02 | 149 | 85 | All three right | 6.5 | It does not name everything the submission form asks for, such as the icon, the pictures and the privacy policy |
| [6](real-runs/6-pipedrive.md) | Pipedrive, 21:10 | 213 | 115 | Own account and first customers "Unclear", though the facts were there. Everyone wrong: "Review first" | 3 | Flash Lite wrote the steps, because the better models were used up or overloaded. The list for customers began after the app existed |
| [7](real-runs/7-pipedrive.md) | Pipedrive, 21:21 | 146 | 109 | Own account and first customers right. Everyone wrong: "Review first" | 5 | It treats the public listing as the only way to sell to everyone, and has no step for copying the secret |
| [8](real-runs/8-strava.md) | Strava, 22:07 | 159 | 90 | All three right. First customers says "no review found", and Strava's own community site says that none is needed | 5.5 | It names the sign-in address for phones and the wrong page for making the app. It leaves out that Strava's API policy bans passing its API on through an integration platform or an MCP server |
| [9](real-runs/9-twilio.md) | Twilio, 23:01 | 195 | 122 | Own account mostly right. First customers and everyone "Not known", though Twilio's pages say how | 3 | It never found Twilio Connect, the way in for customers, and led them through an app that works only in the developer's own account |
| [10](real-runs/10-intercom.md) | Intercom, 23:44 | 116 | 100 | Own account and first customers right, everyone mostly right | 5 | For everyone it asks for the optional listing in Intercom's store and about 3 weeks. An approved app that is not listed already serves every customer, and it counted one review twice |
| [11](real-runs/11-twilio.md) | Twilio, 23:59 | 153 | 118 | Two ways in, so six answers: one right, five mostly right | 5.5 | It never says what an app of Twilio Connect cannot do, or how to call Twilio once a customer has agreed |
| [12](real-runs/12-aircall.md) | Aircall, 00:22 | 212 | 125 | Own account right, first customers and everyone mostly right | 5 | It has you wait for the OAuth keys right after the partner approval. Aircall gives them only after it approves your integration plan, which the guide puts at the very end |
| [13](real-runs/13-aikido-security.md) | Aikido Security, 00:31 | 174 | 88 | Own account mostly right. First customers and everyone "Not known", though Aikido's page says it | 3.5 | It says it found no page on how customers connect, while its own source says that Aikido must verify the app first |
| [14](real-runs/14-aikido-security.md) | Aikido Security, 00:44 | 147 | 92 | None, though Aikido's page has all three | 2 | It ended without a guide. One sentence, "only supports Client Credentials", was taken for the whole provider |
| [15](real-runs/15-acuity-scheduling.md) | Acuity Scheduling, 00:55 | 133 | 44 | "Not enough evidence" three times, though Acuity's pages support "no review found" | 3 | All three answers stayed open, and step 3 names the callback address of another integration platform |
| [16](real-runs/16-ticketmaster.md) | Ticketmaster, 01:24 | 180 | 99 | Own account wrong: "No review found". First customers and everyone mostly right | 3 | It calls the developer account self-serve. Ticketmaster has to approve it first, and turns away personal email addresses and hobby projects |
| [17](real-runs/17-zendesk.md) | Zendesk, 12:32 | 131 | 86 | Own account right, everyone mostly right. First customers "Not enough evidence", though Zendesk's pages answer it | 4 | It never says that customers can connect only after Zendesk, on request, turns your OAuth client into a global one |

- **Run 1 used the engine as it was, with one model** (Gemini 3.5 Flash Lite). Two calls of the reading and one of the challenge got no answer, and it returned two to four facts for each pair of pages.
- **From run 2 on, several models share the work.** The two Flash Lite models read one page a call, with the passages pointed out that sound like a rule. Better models wrote the guides of runs 2 to 5, 7, 8, 10, 11, 13 and 17. In the others Flash Lite had to write, because the better ones were used up or overloaded.
- Between the runs the engine was changed, always in a general way and never for one app. Runs 2, 5, 6, 7, 11 and 14 are apps that had run before, so they are not first tries.
- From run 2 on, every run ended with a complete guide, except run 14.
- Pipedrive's answer for everyone errs on the careful side: the review is needed for the public listing, and a private app reaches any company through a link without one.
- **Runs 12, 13, 15, 16 and 17 show best what a visitor with an app of their own gets: 5, 3.5, 3, 3 and 4 out of 10.** A script drew these apps by chance from the OAuth apps in Composio's catalog that we had never tried, about 260 of them. Each time the first draw was taken.
- **Run 15 ran on the public site, started by hand in a browser.** The site was still on the version from 23:40, without the repairs of runs 10 to 14. Two things went wrong. The guide told the reader to enter the callback address of another integration platform, because the agent had read that platform's setup page. With that address a sign-in through Composio is refused, and the app trusts a stranger's address. And all three answers stayed open, because two sentences about other programs of Squarespace, Acuity's owner, counted as reviews that nobody had explained. Both are repaired in a general way. With today's rules the stored facts of this run give "no review found" three times.
- **Run 16 ran on the public site too, with all repairs up to run 15.** That an account needs an approval stands only on Ticketmaster's sign-up form. The first page that the agent read links to it, and the agent did not open it. This is not repaired. Three other faults are, for every app. The agent had found the rule that nobody may earn money with the API, and our own check threw it out: in a list of prohibitions the "not" stands only at the top. The steps wanted an OAuth app that no page shows. That came from Composio's list, and a guide now says so. And the most that Ticketmaster would ever pay for damages stood under the costs.
- **Run 11 shows what a change can be worth.** In run 9 no search asked how a customer lets another product into its own account. Now one does, for every app. An hour later the same app went from 3 to 5.5. A better model wrote the second guide, so not all of that comes from the change.
- **Runs 13 and 14 show how much luck is in a single run.** The fault of run 13 was repaired, and 13 minutes later the same app ended without any guide, because the small model named no way in. It is now asked a second time when that happens although the facts show an app. We tried this on the stored facts of run 14: both small models then gave all three ways.
- Five of the first eleven runs took the optional listing in the provider's store for the only way to everyone: Pipedrive three times, Eventbrite and Intercom. We tried a reminder at the end of the question with the stored facts of Pipedrive and Intercom, and the free models still chose the listing in 7 of 10 tries. So code now looks for a sentence of the provider that says otherwise, and shows it beside the answer: "you may not need the listing".
- **Run 17 ran on the public site with every repair up to then.** The agent had found how long Zendesk's review takes, "1-3 weeks for new app submissions", and our own check threw it out, because the sentence has no word like "review". The guide then said that no wait is published. This is repaired for every app, and so are three smaller faults: a page of the API reference shown as the place where the app is made, links to pages that no longer exist, and a usual value and its range shown as two sources that disagree. Not repaired: four pages that the agent read point to Zendesk's page on global clients, and it did not open that page.
- What changed after run 17 is covered by tests and was tried on the page of Zendesk that gives the wait. No graded run has had it.
- Gemini 3 Flash Preview wrote the guides of runs 7, 10, 11, 13 and 17. Newer models come first, and each time they were over their limit for the day or overloaded. In runs 1, 9, 12, 14, 15 and 16 there were only Flash Lite models.

## The guides on this site that the agent made

They are marked "Recorded run", with their grade. Six were graded twice: first in the early morning, then after the faults had been turned into general rules and the agent had run again. Each app kept its grader. QuickBooks, WHOOP and Discord were new to us when the agent ran on them.

| App | Facts kept | First grade | Grade now | Answers right | Mostly right | Wrong | Biggest fault left |
|---|---|---|---|---|---|---|---|
| Figma | 183 | 6.5 | 7.5 | 2 | 1 | 0 | It leaves out the request limits that depend on the customer's seat, and the duties in the Developer Terms |
| QuickBooks | 166 | new | 7 | 2 | 1 | 0 | It leaves out the form that has to be filled in before Intuit hands out live keys, and the limit of the free tier |
| Dropbox | 157 | 6 | 6.5 | 2 | 1 | 0 | No step for linking the 50 users that Dropbox wants before it normally starts a review |
| WHOOP | 127 | new | 6 | 0 | 3 | 0 | It does not warn that WHOOP's terms forbid competing products and medical advice |
| Discord | 123 | 4 | 6 | 1 | 2 | 0 | It never says which user permissions to ask for, or how to build the sign-in link |
| Instagram | 138 | 4.5 | 5.5 | 1 | 2 | 0 | It does not say that Meta now recommends another way to sign in for new apps |
| TikTok | 93 | 5.5 | 5.5 | 0 | 3 | 0 | It adds launch forms that belong to mini games, and leaves out how to add your own account to the sandbox |
| Zoom | 201 | 5.5 | 6 | 1 | 2 | 0 | It leaves out Zoom's rule against training AI models with customer content, and shows Zoom's own figure for a first answer only as a side note |
| Salesforce | 256 | 4 | 4 | 0 | 2 | 1 | It never says that the app has to be packaged and installed at the customer, or that more than one customer needs the partner program |

Of the 27 answers, 9 are right, 17 mostly right and 1 wrong. The full lists of what was missing are too long for this page. The pattern: the way in, the need for a review and its order were found almost every time. What gets lost is depth, such as the third form, the exact limit of a free tier or a rule in the terms.

Salesforce ran a third time, with longer questions for the reading model. It kept 256 facts instead of 180, and the grade stayed at 4. The pages that hold the answer never came up in the search, so better reading could not help. If you know such a page, its address in the search box starts the agent there.

### What these grades changed

General rules again. None names an app.

| Fault | What the product does now |
|---|---|
| Our own limit of 28 steps cut the end off two lists of 35: Zoom, and Google in the library | The limit is gone, and a test checks that every list ends with a real connection |
| "Required past 100 servers" was read as a review for everyone | Up to that number the answer is "no review" |
| "Not required" in a table was filed as a requirement | Code turns it round when the quote and the fact both say it |
| "Typically within five minutes" became "up to 5 minutes" | The guide says "usually" |
| A review of five minutes was the headline over a day of work | The longer part is the headline |
| "Each customer's administrator must approve", where the provider says "may" | "A customer's administrator may have to approve" |
| The guide knew that the API is free and did not say so | Every guide has a line on what it costs, also when that is nothing |
| The keys were handed over after the review | They are handed over once the app is set up, and again when the provider gives out live keys |
| Rules about data stood under "Rules for AI products" | Two lists |
| Zoom wants "any three of the following five" documents. The guide knew the sentence, used it as a reason and told nobody | Fixed after the grade: what a review asks for and no step says now stands on the step that hands in the app. Where the page wrote a list, its items are shown with it |
| The second look thought that "who can connect" was answered, because it knew the developer's own case | Only an answer about other people counts |

## Runs under the real time limit

A visitor's run stops after 270 seconds. Of the nine recorded guides above, Salesforce took 456 seconds and Instagram 1,095. So 8 more apps, none of them prepared, ran under the real limit. A script drew two of them, Threads and Box, from the OAuth apps in Composio's catalog that we had not tried.

| App | Seconds | Facts kept | Earlier grade | Grade | Answers right | Mostly right | Wrong | Biggest fault left |
|---|---|---|---|---|---|---|---|---|
| Typeform | 171 | 113 | none | 7.5 | 2 | 1 | 0 | Customers in the EU are only half covered: how to tell where an account lives, and the sign-in address of the new EU data center, are missing |
| Miro | 123 | 110 | none | 7 | 1 | 2 | 0 | It never warns that a customer's own Miro administrator may have to approve the app first |
| Airtable | 132 | 154 | none | 6.5 | 2 | 1 | 0 | It never warns that administrators of Airtable's largest plan can block an app until they allow its client ID |
| Oura | 135 | 120 | none | 6.5 | 2 | 1 | 0 | It speaks of an "Aggregator" and never says who that is: anyone who passes Oura data on to business customers |
| Box | 163 | 206 | none | 6 | 2 | 1 | 0 | It says that no review was found and never mentions the optional review for Box's own app directory |
| Threads | 160 | 210 | 5.5 | 6 | 2 | 1 | 0 | Its list of choices that cannot be undone held rules of Meta's store for VR headsets, as if they were about Threads (changed since) |
| Webflow | 179 | 216 | 5.5 | 6 | 1 | 2 | 0 | It tells every developer to get a receipt from Webflow's Preflight check. This kind of app needs one only if it asks for the "Custom code" scope |
| Reddit | 149 | 189 | 3 | 5.5 | 0 | 3 | 0 | It warned at the top that new requests are not taken, but its steps still went through that request (changed since) |

Of the 24 answers, 12 are right, 12 mostly right and 0 wrong. Every run in the table ended with a complete guide.

How this was done, and what it does not show:

- The searches, the pages and the checks were real. Helper agents gave the answers, as above.
- **The clock was calculated.** Each answer was charged the time that its model needs through an API, by the speeds that Artificial Analysis published: Haiku 5.5 starts to answer after 5 to 10 seconds and then writes 229 tokens a second, Sonnet 5.6 after 6 to 9 seconds with 156 tokens a second. This shows that the plan fits into the time. It does not show how fast an API is on the day. It also left out the time of our own code: a real run without a model key later showed a pattern that took up to 45 seconds. That is fixed, and with it a whole run spends less than three seconds on its own work.
- With models at half that speed, Reddit, Typeform and Webflow took 194 to 219 seconds and kept 70 to 133 facts. With a free Gemini key, for which we assumed five calls a minute, Airtable, Miro and Oura took 177 to 183 seconds and kept 66 to 84 facts. All six guides were complete, but thinner: Miro's first two answers became "Not known".
- Threads and Box had to start again. Four runs at the same time had used up both free search services, and these two ended after 16 seconds without a guide. A run now waits once, for up to 35 seconds, and asks again.
- Reddit and Webflow ran twice and Threads four times (5.5, 5.5, 5.5, then 6), each time after its faults had been turned into general rules. Each kept its grader. The other rows are first tries, graded before the later rules below existed.
- Nobody chose the best of several tries: the table shows the last one.

### What these runs changed

| Fault | What the product does now |
|---|---|
| Reddit stopped taking new requests for its public API on 31 October 2026, and the guide told the reader to send one | One search asks whether the provider still takes new apps. If its own pages say no, that stands above everything else on the page, and the answer is "May be closed" |
| Webflow lets five outside test users in before approval, and the guide gave no number | When testers can be invited and no number is known, the second look asks for it |
| Miro's and Airtable's customers may have to ask their own administrator first, and the guides did not say so | One search asks for exactly that, and the reading model looks for how an administrator allows an app |
| Even with that warning, Reddit's first step still led into the closed form | The first step is now to ask the provider which way in is still open |
| Threads: posts by ordinary users counted as Meta's own words, while Meta's documentation did not, because the word "threads" in its address looked like a forum | Posts by users never count as the provider. Documentation about threads, topics or issues is no forum, and the product knows the addresses of more parent companies |
| Threads: Meta keeps its documentation on another site than threads.com, and the search for the provider's own pages did not look there | That search goes to the site where the documentation is |
| Threads: true sentences about inviting testers were thrown out, because the second model doubted only whether testers can connect today | The second model judges the sentence and that point separately |
| Threads and Reddit: rules for other products, such as Meta's store for VR headsets or Reddit's Devvit, stood among what the developer has to do | They are left out there, and the guide says how many and about which products. An AI rule for another product stays, with that product's name |
| Threads: Meta says that a decision should come "within a week", and without a digit the guide had no figure | Code reads it, and the answer says "usually within 1 week". No further run has tested this one |
| Webflow's support has to add the testers by hand, and the guide said only "works for up to 5 users" | It adds that Webflow has to let the testers in, with no time published |
| Box says that an app from a free developer account "is automatically authorized", and this counted as a review | It counts as no review |
| Box: users complained about a slow review, and the guide could not say which one. It is the review for Box's own app directory | The second look now asks for the provider's own directory or marketplace. No further run has tested this one |
| Two limits for different things were shown as a disagreement | Only different figures for the same thing are |
| The first step did not say where the app is made | The guide shows the address, taken from the links on the provider's own pages, or nothing when two places look alike |
| "We aim to review within 10 days" was shown as a fixed time | The guide says "usually" |
| "Costs weeks" stood beside faults for which no time is published | It now says "Can cost weeks, our estimate" |

## Five apps nobody prepared

These trials came first, on a prototype. The faults were fixed in the product afterwards. Of the five, only Figma was run and graded again.

A fact counts as kept when its quote was found on the page by code and a second model did not throw it out.

| App | Pages read | Facts found | Facts kept | Thrown out by code | Thrown out by the second model | Narrowed | Grade out of 10 | Biggest fault |
|---|---|---|---|---|---|---|---|---|
| Strava | 12 | 59 | 56 | 2 | 1 | 8 | 8.5 | Waits reported on a forum stood next to the official figure as if they were equal |
| Figma | 14 | 41 | 39 | 1 | 1 | 1 | 7.5 | It missed the request limits that depend on the customer's seat, and that a connection expires after 90 days |
| OpenWeather | 10 | 22 | 19 | 3 | 0 | 0 | 7 | It mixed in facts about a different product of a sister company |
| Etsy | 10 | 55 | 50 | 4 | 1 | 9 | 5.5 | It never read Etsy's own developer site, and called an official closure "recent reports" |
| Canva | 12 | 85 | 80 | 1 | 4 | 6 | 4.5 | It could not say whether you can connect your own account today, and it mixed two products |

The main answer was right for Strava, Figma and OpenWeather, mostly right for Etsy and partly right for Canva. An invented app, "Zorblax CRM", was stopped before any page was read, as it should be.

### What each fault changed

These are general rules. None is a patch for one app.

| Fault | What the product does now |
|---|---|
| Etsy's developer site was never opened | The usual developer addresses of a provider are always on the list of pages to choose from, whatever the search returned |
| Forum waits looked official | Every page gets a kind and every forum post a speaker. A forum report is marked as one, and never becomes a wait |
| Token lifetimes and request limits were missing | Both are now questions we ask of every provider |
| Nobody asked who can connect before a review | That is now a question of its own, and it decides the answer for "Just me" |
| Two products were mixed | Every fact names the product it is about. Other products go under "Other routes" |
| "Not found" was wrong for things that were on the page | Before we say so, code looks for the usual words on the pages we read, and shows the nearest sentences |
| True facts were thrown out because an error number stood beside the quote and not in it | A status code or a year may stand in the text right around the quote |
| An address was taken for official because it contained the brand's name | An address counts as official only when the provider's own pages link to it, or on other evidence of that kind |

## The writing step alone

The prompts that write the guide, tried once on three apps, with no second attempt. Every sentence had a source. The step found eight faults in our own rules.

| App | Just me | First customers | Anyone |
|---|---|---|---|
| Slack | Self-serve, once a fact was filed under the right question | Works with limits | Review first, up to about 12 weeks |
| Strava | Self-serve | Works for up to 10 users | Review first, 7 to 10 business days |
| Canva | Unclear: no page we read says it | Review first, wait not published | Review first, wait not published |

| Fault in our rules | Fixed by |
|---|---|
| The rule for difficulty could not see who can connect before a review | Asking for it, and counting it |
| True evidence was lost when it was written for a wider group than the one asked about | Access for everyone also covers you. A review that you need is also needed by everyone |
| "Anyone: works for up to 9,999 users", where a review comes first above 10 | For "Anyone", a cap on users means a review comes first |
| A true sentence was deleted because its year stood in the page's date and not in the quote | The date of a page now supports its year |
| A wait was shown to people who never wait | A wait is shown only on a route that has one |
| The wrong cap was shown | The smallest cap that the provider gives for outsiders is shown |
| Summaries ran to 500 characters | The limit now stands in the prompt as well |
| Two ways of creating the same app were both counted as work | The writer has to pick one |

## Smaller checks

| Check | Tried | Right | Note |
|---|---|---|---|
| Known facts from 19 providers, looked for by our code on the live pages | 35 | 35 | 33 by a plain request, 2 through a page-reading service (Discord and Reddit) |
| Things a visitor might type, and the right first answer | 27 | 25 | Both faults are fixed, and the test suite covers them |

## Runs that nobody graded

An older run for Twilio, with answers from files, ended with a guide (12 pages, 47 facts kept, 154 seconds) and was not compared with Twilio's pages. Ticketmaster ran once more on our own computer, after run 16 and with part of its repairs, and ended with a complete guide (67 facts kept, 121 seconds). Contentful, drawn by chance, ran on the public site on 24 December at 13:31, after the last changes to the agent, and ended with [a complete guide](https://oauth-runway-six.vercel.app/g/contentful-f54d267e) (54 facts kept, 142 seconds). Snowflake stopped at once because both free search services refused the calls. It said so and asked for a website, instead of claiming that nothing was found. Ten more runs had no model at all and took 5 to 12 seconds each. They show sentences found by fixed rules, and the site calls them raw findings, not guides.

## What these trials cannot tell you

- How well a real run does on most apps. Seventeen are graded so far, on eleven apps and within a day. Nobody has tried a paid key.
- How often a kept fact is misread. Code proves that a quote is on the page. It does not prove that the sentence means what the fact says. Twenty facts should be read by a person against the pages, and the count published whatever it is.
