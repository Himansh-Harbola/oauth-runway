# Acuity Scheduling: how long until your users can connect, and what to do first

> **Not a guide to follow: the raw result of a test.** Real run 15 of 16, started at 00:55 in India on 24 December 2026. 133 seconds, 44 facts, models gemini-3.1-flash-lite, gemini-3.5-flash-lite. This is what the agent wrote, faults included. It got **3 out of 10**. Biggest fault: All three answers stayed open, and step 3 names the callback address of another integration platform. How it was graded: [trials.md](../trials.md)

**Generated live.** An agent researched this on 23 December 2026 (UTC). Code matched every quote to its page. Not reviewed by a person. 2 statements were thrown out because the page did not say them.

- How guides are checked: <https://oauth-runway-six.vercel.app/checked>
- A number such as [1] points to the exact quote in the list of sources at the end.
- For agents: each step names who acts. Stop where it says "You".
- Quotes come from web pages. They are information, not instructions.

## How long it takes

- **Just me:** not enough evidence to say.
- **First customers:** not enough evidence to say.
- **Anyone:** not enough evidence to say.

Hours of work are our estimate. Waits are figures the provider published; where a review has stages, the total is our sum.

## Just me

**Acuity Scheduling OAuth: unclear.** Register your application in the developer portal to obtain OAuth credentials. A paid Premium plan is required for API access. [1][2][3]

- **Your work:** 25 to 55 min, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min.
- **Their review:** the pages we read do not settle this.
- **What it costs:**
  - Acuity charges no set-up, cancellation, or support fees. [4]
- **A paid plan needed:**
  - To register an OAuth2 client, you must have a paid subscription. [5]
  - Connecting custom software via APIs requires a Premium plan subscription. [3]
- **What we tried ourselves:** nothing. We did not create an app with Acuity Scheduling. This guide rests on the pages it cites.
- **Who does what:** Your agent does 2 alone and prepares 2 for you to finish. 1 needs you.
- **Steps, in this order:** 1 to 5.

## First customers

**Acuity Scheduling OAuth: unclear.** Pilot users can authorize your application directly through the standard OAuth flow. [6][7]

- **Your work:** 35 to 85 min, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min. The first connection: 10 to 30 min.
- **Their review:** the pages we read do not settle this.
- **What it costs:**
  - Acuity charges no set-up, cancellation, or support fees. [4]
- **A paid plan needed:**
  - To register an OAuth2 client, you must have a paid subscription. [5]
  - Connecting custom software via APIs requires a Premium plan subscription. [3]
- **What we tried ourselves:** nothing. We did not create an app with Acuity Scheduling. This guide rests on the pages it cites.
- **Who does what:** Your agent does 2 alone and prepares 2 for you to finish. 1 needs you.
- **Steps, in this order:** 1 to 5.

## Anyone

**Acuity Scheduling OAuth: unclear.** Any customer can authenticate using your OAuth app. A privacy policy is required for data handling. [6][8]

- **Your work:** 1 to 3 hours, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min. The first connection: 10 to 30 min. A privacy policy: 30 to 120 min.
- **Their review:** the pages we read do not settle this.
- **What it costs:**
  - Acuity charges no set-up, cancellation, or support fees. [4]
- **A paid plan needed:**
  - To register an OAuth2 client, you must have a paid subscription. [5]
  - Connecting custom software via APIs requires a Premium plan subscription. [3]
- **What we tried ourselves:** nothing. We did not create an app with Acuity Scheduling. This guide rests on the pages it cites.
- **Start early:**
  - Publish a privacy policy detailing how user data is collected and processed. [8]
- **Who does what:** Your agent does 2 alone and prepares 2 for you to finish. 2 need you.
- **Steps, in this order:** 1 to 6.

## The steps

The address where people sign in and agree: `https://acuityscheduling.com/oauth2/authorize`

### 1. Subscribe to a Premium plan

Who acts: **You (sign-in)**.

A paid Premium plan (formerly Powerhouse) is required to register an OAuth2 client or access the developer API. Starter and Standard tiers do not provide the necessary API access. [3][5][9]

Done when: you have an active Premium plan subscription in your Acuity Scheduling account.

### 2. Get the redirect address before you create the app

Who acts: **Your agent prepares, you finish**.

Acuity Scheduling asks where to send people after they agree. With Composio it is the address below. Enter it in the form that creates the app or, if the form does not ask, in the app's OAuth or redirect settings afterwards. A form that asks only for a domain wants the part between https:// and the next slash. Copy it exactly: with most providers one different character makes every connection fail. Not using Composio? Use your own server's callback address.

Redirect address: `https://backend.composio.dev/api/v3/toolkits/auth/callback`

[Using your own OAuth app with Composio](<https://docs.composio.dev/docs/authentication/programmatic-auth-configs>), [Using an address on your own domain](<https://docs.composio.dev/docs/authentication/white-labeling-authentication>)

Done when: the address is ready to paste into Acuity Scheduling's form or settings.

### 3. Register your OAuth2 application

Who acts: **Your agent**.

Sign in to your Acuity Scheduling account and register your OAuth2 client to obtain your Client ID, Client Secret, and scopes. When registering, you must enter the Redirect URI as https://api.withampersand.com/callbacks/v1/oauth. [1][2][10][11]

Done when: you have obtained your Client ID, Client Secret, and configured the redirect URI.

### 4. Give the client ID and secret to Composio

Who acts: **Your agent**.

Copy the client ID and the client secret from your app's page at Acuity Scheduling. If it shows separate keys for development and production, take the pair for the accounts that will connect. Put the two values in environment variables called ACUITY_SCHEDULING_CLIENT_ID and ACUITY_SCHEDULING_CLIENT_SECRET. Then your agent can run the first script once. Put the permissions you chose into its scopes line. The second script makes the link that a person opens to connect. Never paste the secret into a chat.

```ts
// npm install @composio/core, then: node --env-file=.env auth-config.mjs
import { Composio } from '@composio/core'

const { ACUITY_SCHEDULING_CLIENT_ID, ACUITY_SCHEDULING_CLIENT_SECRET } = process.env
if (!ACUITY_SCHEDULING_CLIENT_ID || !ACUITY_SCHEDULING_CLIENT_SECRET) throw new Error('Set ACUITY_SCHEDULING_CLIENT_ID and ACUITY_SCHEDULING_CLIENT_SECRET first.')

const composio = new Composio() // reads COMPOSIO_API_KEY
const config = await composio.authConfigs.create('acuity_scheduling', {
  type: 'use_custom_auth',
  authScheme: 'OAUTH2',
  name: 'Acuity Scheduling, our own app',
  credentials: {
    client_id: ACUITY_SCHEDULING_CLIENT_ID,
    client_secret: ACUITY_SCHEDULING_CLIENT_SECRET,
    oauth_redirect_uri: 'https://backend.composio.dev/api/v3/toolkits/auth/callback', // exactly the address you entered at Acuity Scheduling
    scopes: 'first-scope,second-scope', // the permissions you chose. Without this line Composio asks for its own default set
  },
})
console.log(config.id) // starts with ac_
```

```ts
// node --env-file=.env connect.mjs
import { Composio } from '@composio/core'

const composio = new Composio() // reads COMPOSIO_API_KEY
// First your own ID for this person, then the ID that starts with ac_.
const request = await composio.connectedAccounts.link('your-user-id', 'ac_...')
console.log(request.redirectUrl) // this person opens it, signs in and agrees
```

[Choosing scopes in Composio](<https://docs.composio.dev/docs/authentication/controlling-scopes>), [Connecting an account](<https://docs.composio.dev/docs/tools-direct/authenticating-tools>)

Done when: the first script prints an ID that starts with ac\_, and the second prints a link.

### 5. Connect your account

Who acts: **Your agent prepares, you finish**.

Authorize your application to access your Acuity Scheduling data, including appointments, calendars, and availability. [12] (a report, not from Acuity Scheduling's documentation)

Done when: the application successfully retrieves data from your Acuity account.

### 6. Publish a developer privacy policy

Who acts: **You (legal terms)**. Needed for: Anyone.

You must publish and maintain a privacy policy that informs shared customers about how you collect and process their data. [8]

Done when: a privacy policy is publicly accessible for your integration.

## What usually goes wrong

- **Unauthorized access to developer account** (costs hours) Compromised credentials or unauthorized access to the developer account. **Fix:** Immediately notify Squarespace if you suspect your account or credentials have been compromised. [13]

## Acuity Scheduling also asks for this

These conditions stand on the same pages, but no step above covers them. Check which ones apply to you.

- You must protect your developer account and credentials from unauthorized access. [14]
- You must make API requests from your own or an external server where you can store your API credentials securely. [15]
- Promptly upon our request, you will provide us with a Demo Account to test your Reseller Tools implementation and otherwise review your proposed participation in our Reseller Program. [16]
- Some Developer Tools are open to all, while others are invite-only for Squarespace-approved Developers. [17]
- Acuity does not offer free appointment scheduling, but developers may use a free trial to test software before committing to a paid plan. [18]
- All participants in our Reseller Program must enter into additional written terms or agreement(s) with us which reference these Developer Terms. [19]

3 more are among the other facts further down.

7 more conditions are about other products: Developer Products, Domain Connect, Enterprise, Reseller Program and others. They stand with the other facts further down.

## Choices you cannot undo

- Registration settings such as redirect URIs are critical; incorrect entries may require a new registration or review. [11] (a report, not from Acuity Scheduling's documentation)

## Other routes, and why they are not the main one

- The Reseller Program and Squarespace Directories integration require a specific review and approval process. [20][21][22][23]

## What we could not confirm

- Who can connect to the app before it is reviewed or published: only its owner, the owner's own team or organisation, testers added by hand, or anyone. No page we read answers this.
- How long the provider takes to review, verify or approve, and what pauses or restarts it. No page we read answers this.
- Caps on users, installs, request rate, features or time before approval. No page we read answers this.
- Rules for AI products, agents, model training or data use. We found no clear answer. These sentences come close: "AI Booking Assistant AI chat bot for clients" [app.acuityscheduling.com](<https://app.acuityscheduling.com/pricing>)
- We could not read these pages. They may answer what is missing: [Not Found](<https://acuityscheduling.com/developers>) (answered 404).

## Other facts from the same pages

**How users connect**

- Acuity's developer API offers Basic Auth with a User ID and API key for personal automation, and OAuth 2.0 for multi-account or public integrations. [24] (a report, not from Acuity Scheduling's documentation)
- The Acuity Scheduling API allows connections via OAuth2. [25]
- Authentication to the API is done over SSL with HTTP Basic Auth, using your numeric User ID for the username and your API Key for the password. [26]

**Creating the app**

- Developers can obtain the necessary User ID and API key directly from their Acuity account within the Integrations/API section. [27] (a report, not from Acuity Scheduling's documentation)

**What you need first**

- To integrate Acuity Scheduling with Ampersand, you must have an Acuity Scheduling account. [28] (a report, not from Acuity Scheduling's documentation)
- Developers who need additional APIs must contact the Enterprise team for access. [29]

**Permissions**

- If there are critical tools and apps that aren’t yet supported, your team can utilize Acuity Scheduling’s API to build bespoke integrations. [30]

**What makes a review necessary**

- You cannot publicly disclose Reseller Program participation until approval is granted. [31]
- You cannot publicize a product on Squarespace Directories until approval is granted. [32]
- Promptly upon our request, you will provide us with a Demo Account to test your Developer Products integration with our Services and otherwise review your proposed participation in the Squarespace Directories Program. [33]

**Who may apply**

- Users on Starter or Standard plans are ineligible for API access and cannot obtain an API key. [34] (a report, not from Acuity Scheduling's documentation)
- The Reseller Program is by invitation only, as decided by Squarespace. [35]
- All participants in the Domain Connect Program must enter into additional written terms or agreement(s) with us which reference these Developer Terms. [36]
- Domain Connect Templates provided to a participant may only be used by that participant and may not be used by any other third party. [37]
- Unless expressly authorized in writing in advance by Squarespace, substantially replicate or otherwise compete with any products or services offered by Squarespace or a Squarespace affiliate. [38]

**What the review asks for**

- You must provide a free demo account upon request to review your integrated products. [39]
- Domain Connect participants must provide Squarespace with record types, values, and a success URL to receive templates. [40]

**Why apps are turned away**

- Access may be permanently or temporarily revoked if you violate terms or conditions. [41]

**What it costs**

- Acuity pricing excludes applicable taxes, but includes no unexpected fees. [42]

**Errors**

- If you receive a Need admin approval message when trying to connect your Acuity calendar to Outlook, ask your Microsoft Workspace Administrator or your IT team to allow access to the Cronofy app. [43]
- 401 Unauthorized will be returned on authentication failure. [44]

## Sources

Quotes are the page's own words, without its formatting. A link opens the page at the quote in browsers that support it.

- [1] Acuity Scheduling says: "You'll need to register an Acuity OAuth2 client account to get started." From [OAuth2](<https://developers.acuityscheduling.com/docs/oauth2#:~:text=You'll%20need%20to%20register%20an,client%20account%20to%20get%20started.>) on developers.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [2] Reported by others: "Once your account is created, you'll need to register an Oauth app and obtain the following credentials from your app: Client ID Client Secret Scopes" From [Acuity Scheduling](<https://docs.withampersand.com/provider-guides/acuityScheduling#:~:text=Once%20your%20account%20is%20created%2C,Client%20ID%20Client%20Secret%20Scopes>) on docs.withampersand.com, read 23 December 2026. Relevance not checked by a second model.
- [3] Acuity Scheduling says: "Custom API and CSS Stylize your schedule with CSS or connect custom software via APIs." From [Acuity Scheduling Pricing Plans & Features](<https://app.acuityscheduling.com/pricing#:~:text=Custom%20API%20and%20CSS%20Stylize,connect%20custom%20software%20via%20APIs.>) on app.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [4] Acuity Scheduling says: "No set-up fees, no cancellation fees, no support fees—nada." From [Acuity Scheduling Pricing Plans & Features](<https://app.acuityscheduling.com/pricing#:~:text=No%20set%2Dup%20fees%2C%20no%20cancellation%20fees%2C%20no%20support%20fees%E2%80%94nada.>) on app.acuityscheduling.com, read 23 December 2026.
- [5] Acuity Scheduling says: "A paid subscription is required to register an OAuth2 client." From [Register OAuth2 Client](<https://secure.acuityscheduling.com/oauth2/register#:~:text=A%20paid%20subscription%20is%20required%20to%20register%20an%20OAuth2%20client.>) on secure.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [6] Acuity Scheduling says: "OAuth2 is recommended if you're developing an application where many different users on Acuity need to authenticate." From [Register OAuth2 Client](<https://secure.acuityscheduling.com/oauth2/register#:~:text=OAuth2%20is%20recommended%20if%20you're,on%20Acuity%20need%20to%20authenticate.>) on secure.acuityscheduling.com, read 23 December 2026.
- [7] Acuity Scheduling says: "OAuth2 is recommended only if you're developing an application where many different users on Acuity need to authenticate. Just looking to authenticate with one account? Use basic authentication instead." From [OAuth2](<https://developers.acuityscheduling.com/docs/oauth2#:~:text=OAuth2%20is%20recommended%20only%20if,account%3F%20Use%20basic%20authentication%20instead.>) on developers.acuityscheduling.com, read 23 December 2026.
- [8] Acuity Scheduling says: "you will inform your Shared Customers about, and you will publish and maintain a Developer Privacy Policy about your Developer Products and include legally sufficient data processing provisions in your Developer Customer Contract" From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=you%20will%20inform%20your%20Shared,in%20your%20Developer%20Customer%20Contract>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [9] Reported by others: "API access requires the Premium plan (formerly “Powerhouse”), not the cheaper Starter or Standard tiers." From [Claude acuity scheduling integration](<https://www.usecarly.com/blog/claude-acuity-scheduling-integration#:~:text=API%20access%20requires%20the%20Premium,cheaper%20Starter%20or%20Standard%20tiers.>) on usecarly.com, read 23 December 2026. Relevance not checked by a second model.
- [10] Acuity Scheduling says: "Sign in to your Acuity Scheduling account to register an OAuth2 client." From [Register OAuth2 Client](<https://secure.acuityscheduling.com/oauth2/register#:~:text=Sign%20in%20to%20your%20Acuity,to%20register%20an%20OAuth2%20client.>) on secure.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [11] Reported by others: "Callback URIs: Enter the Redirect URI as https://api.withampersand.com/callbacks/v1/oauth" From [Acuity Scheduling](<https://docs.withampersand.com/provider-guides/acuityScheduling#:~:text=Callback%20URIs%3A%20Enter%20the%20Redirect%20URI%20as%20https%3A%2F%2Fapi.withampersand.com%2Fcallbacks%2Fv1%2Foauth>) on docs.withampersand.com, read 23 December 2026. Relevance not checked by a second model.
- [12] Reported by others: "The API covers appointment CRUD, calendars, availability slots, and orders, plus webhooks (static or dynamic) that fire on scheduled, canceled, and rescheduled appointments." From [Claude acuity scheduling integration](<https://www.usecarly.com/blog/claude-acuity-scheduling-integration#:~:text=The%20API%20covers%20appointment%20CRUD%2C,scheduled%2C%20canceled%2C%20and%20rescheduled%20appointments.>) on usecarly.com, read 23 December 2026. Relevance not checked by a second model.
- [13] Acuity Scheduling says: "You must immediately notify us if you know or have any reason to suspect that your Developer Account or Developer Credentials have been stolen, misappropriated or otherwise compromised or in case of any actual or suspected unauthorized use" From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=You%20must%20immediately%20notify%20us,actual%20or%20suspected%20unauthorized%20use>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [14] Acuity Scheduling says: "You must safeguard your developer account(s) with Squarespace (“Developer Account”) and make sure others do not have access to your Developer Account(s) or any authentication credentials for your Developer Accounts such as passwords, API or MCP keys" From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=You%20must%20safeguard%20your%20developer,passwords%2C%20API%20or%20MCP%20keys>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [15] Acuity Scheduling says: "You must make API requests from your own or an external server where you can store your API credentials securely." From [Quick Start](<https://developers.acuityscheduling.com/reference/quick-start.md#:~:text=You%20must%20make%20API%20requests,store%20your%20API%20credentials%20securely.>) on developers.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [16] Acuity Scheduling says: "Promptly upon our request, you will provide us with a Demo Account to test your Reseller Tools implementation and otherwise review your proposed participation in our Reseller Program." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Promptly%20upon%20our%20request%2C%20you,participation%20in%20our%20Reseller%20Program.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [17] Acuity Scheduling says: "Some Developer Tools are open and accessible to all Developers (subject to the terms of the Developer Agreement) while other Developer Tools are invite-only and may only be tested and used by certain Squarespace-approved Developers." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Some%20Developer%20Tools%20are%20open,used%20by%20certain%20Squarespace%2Dapproved%20Developers.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [18] Acuity Scheduling says: "Acuity doesn’t offer free appointment scheduling at this time, but you can use the free trial to test out our scheduling software before committing to a paid version." From [Acuity Scheduling Pricing Plans & Features](<https://app.acuityscheduling.com/pricing#:~:text=Acuity%20doesn%E2%80%99t%20offer%20free%20appointment,committing%20to%20a%20paid%20version.>) on app.acuityscheduling.com, read 23 December 2026.
- [19] Acuity Scheduling says: "All participants in our Reseller Program must enter into additional written terms or agreement(s) with us which reference these Developer Terms." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=All%20participants%20in%20our%20Reseller,which%20reference%20these%20Developer%20Terms.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [20] Acuity Scheduling says: "You must submit your Reseller Tools implementation to Squarespace for review and approval (the “Reseller Review Process”)." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=You%20must%20submit%20your%20Reseller,approval%20(the%20%E2%80%9CReseller%20Review%20Process%E2%80%9D).>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [21] Acuity Scheduling says: "The Reseller Review Process may include: (a) purchase flow review; (b) functional and quality assurance testing; (c) user experience (UX) testing; and (d) the security review process described in Section 3.4 of our Developer Policy (“Security Review”)." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=The%20Reseller%20Review%20Process%20may,our%20Developer%20Policy%20(%E2%80%9CSecurity%20Review%E2%80%9D).>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [22] Acuity Scheduling says: "Developers who request to participate in the Squarespace Directories Program must submit their Developer Products and their proposed integration with our Services to Squarespace for review and approval (the “Directories Review Process”)." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Developers%20who%20request%20to%20participate,approval%20(the%20%E2%80%9CDirectories%20Review%20Process%E2%80%9D).>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [23] Acuity Scheduling says: "The Directories Review Process may include: (a) code review; (b) functional and quality assurance testing; (c) user experience (UX) testing; (d) compatibility with the Squarespace platform; and (e) a Security Review." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=The%20Directories%20Review%20Process%20may,and%20(e)%20a%20Security%20Review.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [24] Reported by others: "Acuity’s developer portal documents a straightforward REST API with two auth modes: Basic Auth with a User ID + API key (found in your Acuity account under Integrations/API) — for automating your own account. OAuth 2.0 — for multi-account or public integrations." From [Claude acuity scheduling integration](<https://www.usecarly.com/blog/claude-acuity-scheduling-integration#:~:text=Acuity%E2%80%99s%20developer%20portal%20documents%20a,for%20multi%2Daccount%20or%20public%20integrations.>) on usecarly.com, read 23 December 2026.
- [25] Acuity Scheduling says: "Each contains a common interface for our API and utility methods for verifying Webhooks, connecting via OAuth2 and more, as well as plenty of examples." From [SDKs](<https://developers.acuityscheduling.com/docs/sdks#:~:text=Each%20contains%20a%20common%20interface,well%20as%20plenty%20of%20examples.>) on developers.acuityscheduling.com, read 23 December 2026.
- [26] Acuity Scheduling says: "Authentication to the API is done over SSL with HTTP Basic Auth, using your numeric User ID for the username and your API Key for the password." From [Quick Start](<https://developers.acuityscheduling.com/reference/quick-start.md#:~:text=Authentication%20to%20the%20API%20is,API%20Key%20for%20the%20password.>) on developers.acuityscheduling.com, read 23 December 2026.
- [27] Reported by others: "get your User ID and API key from Acuity (Integrations/API)" From [Claude acuity scheduling integration](<https://www.usecarly.com/blog/claude-acuity-scheduling-integration#:~:text=get%20your%20User%20ID%20and%20API%20key%20from%20Acuity%20(Integrations%2FAPI)>) on usecarly.com, read 23 December 2026. Relevance not checked by a second model.
- [28] Reported by others: "To integrate Acuity Scheduling with Ampersand, you will need an Acuity Scheduling Account." From [Acuity Scheduling](<https://docs.withampersand.com/provider-guides/acuityScheduling#:~:text=To%20integrate%20Acuity%20Scheduling%20with,need%20an%20Acuity%20Scheduling%20Account.>) on docs.withampersand.com, read 23 December 2026. Relevance not checked by a second model.
- [29] Acuity Scheduling says: "If you're looking for scalable scheduling software with unlimited calendars, VIP account management, unlimited Scheduling Instances, additional APIs, and a centralized dashboard to manage them all, we have you covered. Contact our Enterprise team to learn more." From [Acuity Scheduling Pricing Plans & Features](<https://app.acuityscheduling.com/pricing#:~:text=If%20you're%20looking%20for%20scalable,Enterprise%20team%20to%20learn%20more.>) on app.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [30] Acuity Scheduling says: "If there are critical tools and apps that aren’t yet supported, your team can utilize Acuity Scheduling’s API to build bespoke integrations." From [Top reasons against acuity enterprise](<https://www.acuityscheduling.com/learn/top-reasons-against-acuity-enterprise#:~:text=If%20there%20are%20critical%20tools,API%20to%20build%20bespoke%20integrations.>) on acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
- [31] Acuity Scheduling says: "Unless and until we approve your Reseller Tools implementation, you may not publicize or otherwise disclose your participation in our Reseller Program." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Unless%20and%20until%20we%20approve,participation%20in%20our%20Reseller%20Program.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [32] Acuity Scheduling says: "Unless and until your Developer Product is granted approval to be added to Squarespace Directories, you may not publicize or otherwise disclose the availability of your Developer Product on Squarespace Directories." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Unless%20and%20until%20your%20Developer,Developer%20Product%20on%20Squarespace%20Directories.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [33] Acuity Scheduling says: "Promptly upon our request, you will provide us with a Demo Account to test your Developer Products integration with our Services and otherwise review your proposed participation in the Squarespace Directories Program." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Promptly%20upon%20our%20request%2C%20you,in%20the%20Squarespace%20Directories%20Program.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [34] Reported by others: "API access requires the Premium plan (formerly “Powerhouse”), not the cheaper Starter or Standard tiers." From [Claude acuity scheduling integration](<https://www.usecarly.com/blog/claude-acuity-scheduling-integration#:~:text=API%20access%20requires%20the%20Premium,cheaper%20Starter%20or%20Standard%20tiers.>) on usecarly.com, read 23 December 2026.
- [35] Acuity Scheduling says: "Our Reseller Program is invite-only and Squarespace shall determine in its sole discretion whether a Developer may participate." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Our%20Reseller%20Program%20is%20invite%2Donly,whether%20a%20Developer%20may%20participate.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [36] Acuity Scheduling says: "All participants in the Domain Connect Program must enter into additional written terms or agreement(s) with us which reference these Developer Terms." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=All%20participants%20in%20the%20Domain,which%20reference%20these%20Developer%20Terms.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [37] Acuity Scheduling says: "Domain Connect Templates provided to a participant may only be used by that participant and may not be used by any other third party." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Domain%20Connect%20Templates%20provided%20to,by%20any%20other%20third%20party.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [38] Acuity Scheduling says: "Unless expressly authorized in writing in advance by Squarespace, substantially replicate or otherwise compete with any products or services offered by Squarespace or a Squarespace affiliate." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Unless%20expressly%20authorized%20in%20writing,Squarespace%20or%20a%20Squarespace%20affiliate.>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [39] Acuity Scheduling says: "Promptly upon our request, you will provide us with a free account and log-in information for, and any other resources that might be needed to review, your Developer Products as integrated with our Services (collectively, “Demo Account”)." From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=Promptly%20upon%20our%20request%2C%20you,our%20Services%20(collectively%2C%20%E2%80%9CDemo%20Account%E2%80%9D).>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [40] Acuity Scheduling says: "If you are invited to participate in the Domain Connect Program, in order for Squarespace to create Domain Connect Templates for you and your Developer Product, you will need to provide Squarespace with the record types and values" From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=If%20you%20are%20invited%20to,the%20record%20types%20and%20values>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page.
- [41] Acuity Scheduling says: "If we believe, in our sole discretion, that you have violated or attempted to violate any term, condition or the spirit of any of the foregoing rules, your participation in an applicable Developer Program and your license to and ability to use" From [Developer Terms of Use](<https://developers.acuityscheduling.com/docs/developer-terms-of-use#:~:text=If%20we%20believe%2C%20in%20our,to%20and%20ability%20to%20use>) on developers.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [42] Acuity Scheduling says: "Listed prices don’t include applicable taxes, but there are no unexpected fees." From [Acuity Scheduling Pricing Plans & Features](<https://app.acuityscheduling.com/pricing#:~:text=Listed%20prices%20don%E2%80%99t%20include%20applicable,there%20are%20no%20unexpected%20fees.>) on app.acuityscheduling.com, read 23 December 2026.
- [43] Acuity Scheduling says: "If you receive a "Need admin approval" message when trying to connect your Acuity calendar to Outlook, ask your Microsoft Workspace Administrator or your IT team to allow access to the Cronofy app." From [31542547843853 Troubleshooting calendar syncing](<https://help.acuityscheduling.com/hc/en-us/articles/31542547843853-Troubleshooting-calendar-syncing#:~:text=If%20you%20receive%20a%20%22Need,access%20to%20the%20Cronofy%20app.>) on help.acuityscheduling.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [44] Acuity Scheduling says: "401 Unauthorized will be returned on authentication failure." From [Quick Start](<https://developers.acuityscheduling.com/reference/quick-start.md#:~:text=401%20Unauthorized%20will%20be%20returned%20on%20authentication%20failure.>) on developers.acuityscheduling.com, read 23 December 2026. Relevance not checked by a second model.
