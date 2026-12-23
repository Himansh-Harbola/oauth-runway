# Aircall: how long until your users can connect, and what to do first

> **Not a guide to follow: the raw result of a test.** Real run 12 of 15, started at 00:22 in India on 24 December 2026. 212 seconds, 125 facts, models gemini-3.1-flash-lite, gemini-3.5-flash-lite. This is what the agent wrote, faults included. It got **5 out of 10**. Biggest fault: It has you wait for the OAuth keys right after the partner approval. Aircall gives them only after it approves your integration plan, which the guide puts at the very end. How it was graded: [trials.md](../trials.md)

**Generated live.** An agent researched this on 23 December 2026 (UTC). Code matched every quote to its page. Not reviewed by a person. 18 statements were thrown out because the page did not say them.

- How guides are checked: <https://oauth-runway-six.vercel.app/checked>
- A number such as [1] points to the exact quote in the list of sources at the end.
- For agents: each step names who acts. Stop where it says "You".
- Quotes come from web pages. They are information, not instructions.

## How long it takes

- **Just me:** 15 to 35 min, no review.
- **First customers:** partners only; if you qualify, 2 to 8 hours of work, then a review, no firm time published.
- **Anyone:** partners only; if you qualify, 1 to 2 working days of work, then review: up to about 3 weeks.

Hours of work are our estimate. Waits are figures the provider published; where a review has stages, the total is our sum.

## Just me

**Private App: self-serve.** You can create a private integration using API keys for your own account. No review process or partner program membership is required. [1][2][3]

- **Your work:** 15 to 35 min, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min.
- **Their review:** none needed before people can connect.
- **What we tried ourselves:** nothing. We did not create an app with Aircall. This guide rests on the pages it cites.
- **The answer rests on:** [1]
- **Who does what:** Your agent prepares 2 for you to finish. 2 need you.
- **Steps, in this order:** 1 to 4.

## First customers

**Aircall Technology Partner: partners only.** To allow outside users to connect, you must be approved as a Technology Partner and undergo review of your integration assets. [4][5][6]

- **Your work:** 2 to 8 hours, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min. Technical documents: 1 to 4 hours. A partner application: 30 to 120 min. The move to production: 30 to 60 min.
- **Their review:** no firm time published. The provider will review your integration plan and get back to you within 1 to 5 business days. [7]
- **Entry conditions apply:**
  - Eligibility for the Technology Partner program requires a live, established product with a company website. [8]
  - Eligibility for the Technology Partner program requires an active customer base using your product. [9]
- **What we tried ourselves:** nothing. We did not create an app with Aircall. This guide rests on the pages it cites.
- **Start early:**
  - Get approved as an Aircall Technology Partner by documenting your integration plan. [4][10]
  - Develop your integration using OAuth and ensure all redirect URIs use HTTPS. [11][12][13]
- **The answer rests on:** [8][9]
- **Who does what:** Your agent does 2 alone and prepares 4 for you to finish. 5 need you and 1 needs Aircall.
- **Steps, in this order:** 1 to 3, 5 to 13.

## Anyone

**Aircall Technology Partner: partners only.** A public integration listed on the marketplace requires partner approval and a formal review of your demo and help center documentation. [5][6][14]

- **Your work:** 1 to 2 working days, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min. Technical documents: 1 to 4 hours. A partner application: 30 to 120 min. The move to production: 30 to 60 min. The texts and pictures of a listing: 1 to 3 hours. A privacy policy: 30 to 120 min. The reviewer's questions: 1 to 4 hours.
- **Their review:**
  - 5 business days: "We'll review your application and get back to you within 5 business days." [15]
  - 1 to 5 business days: "| Demo & Assets reviewed by Aircall | 1 to 5 Business Days |" [16]
  - 3 to 5 business days: "| Publication | 3 to 5 Business Days |" [17]
- **In all:** up to about 3 weeks. This is our sum, if the stages run back to back. Aircall gives each stage, not the total.
- **What it costs:**
  - A $4.50 one-time fee applies for brand registration for Low Volume and Sole Proprietor brands. [18]
  - A $46 one-time fee applies for brand registration for Standard brands. [19]
  - A $15 fee applies for each vetting attempt. [20]
  - A recurring monthly fee of $2/month applies for Sole Proprietorship use case. [21]
- **Entry conditions apply:**
  - Eligibility for the Technology Partner program requires a live, established product with a company website. [8]
  - Eligibility for the Technology Partner program requires an active customer base using your product. [9]
- **What we tried ourselves:** nothing. We did not create an app with Aircall. This guide rests on the pages it cites.
- **Start early:**
  - Get approved as an Aircall Technology Partner by documenting your integration plan. [4][10]
  - Develop your integration using OAuth and ensure all redirect URIs use HTTPS. [11][12][13]
- **What stops or restarts the clock:**
  - The partner application review takes 5 business days, followed by separate review stages for demos and publication. [15][16][17]
- **The answer rests on:** [8][9]
- **Who does what:** Your agent does 2 alone and prepares 4 for you to finish. 5 need you and 1 needs Aircall.
- **Steps, in this order:** 1 to 3, 5 to 13.

## The steps

The app is made at `https://dashboard.aircall.io/numbers`

The address where people sign in and agree: `https://dashboard.aircall.io/oauth/authorize`

### 1. Create your Aircall account

Who acts: **You (sign-in)**.

Ensure you have an Aircall account with API access enabled and at least one active phone number. Only the person who creates the account can complete the verification process. ID: p4.1, p11.1, p24.1. [22][23][24]

Done when: you have a verified Aircall account with an active phone number.

### 2. Start building your private app

Who acts: **Your agent prepares, you finish**.

For internal tools or private integration, build a private app. Access is managed via API keys rather than OAuth flow. ID: p10.2, p12.1, p12.2, p12.5, p12.7. [1][2][3][25][26]

Done when: the private app is created in your dashboard.

### 3. Obtain API keys

Who acts: **You (a secret)**.

Retrieve your API keys from the Aircall dashboard to authenticate your private integration. ID: p12.5, p19.1. [2][27]

Done when: API keys are securely stored in your environment variables.

### 4. Test your private app

Who acts: **Your agent prepares, you finish**. Needed for: Just me.

Conduct tests using temporary users labeled as 'TEST USER' or 'TEST NUMBER'. Delete these test entities once testing is complete. ID: p7.2, p7.3, p7.4, p7.5. [28][29][30][31]

Done when: Test integration is verified and test entities are deleted.

### 5. Verify Technology Partner eligibility

Who acts: **You (identity or company check)**. Needed for: First customers; Anyone.

To build a public app, you must be an approved Aircall Technology Partner. Eligibility requires a live product with a company website and an active customer base. ID: p1.1, p1.2, p1.3, p1.7, p5.1, p12.3. [4][5][8][9][32][33]

Done when: you meet the requirements to apply as a Technology Partner.

### 6. Apply to the Technology Partner program

Who acts: **You (a conversation with the provider)**. Needed for: First customers; Anyone.

Contact marketplace@aircall.io to start your application and receive the necessary program materials. ID: p6.2. [34]

Done when: your application has been submitted to the Aircall team.

### 7. Await partner approval

Who acts: **Aircall**. Needed for: First customers; Anyone.

Aircall reviews applications within 5 business days. Once approved, you will receive instructions for the Build & Launch phase including your OAuth credentials. ID: p1.5, p1.6, p23.1, p23.5. [15][35][36][37]

Done when: you have received your OAuth credentials and access to the Build & Launch portal.

### 8. Get the redirect address before you create the app

Who acts: **Your agent prepares, you finish**. Needed for: First customers; Anyone.

Aircall asks where to send people after they agree. With Composio it is the address below. Enter it in the form that creates the app or, if the form does not ask, in the app's OAuth or redirect settings afterwards. A form that asks only for a domain wants the part between https:// and the next slash. Copy it exactly: with most providers one different character makes every connection fail. Not using Composio? Use your own server's callback address. [12][13][38][39]

Redirect address: `https://backend.composio.dev/api/v3/toolkits/auth/callback`

[Using your own OAuth app with Composio](<https://docs.composio.dev/docs/authentication/programmatic-auth-configs>), [Using an address on your own domain](<https://docs.composio.dev/docs/authentication/white-labeling-authentication>)

Done when: the address is ready to paste into Aircall's form or settings.

### 9. Configure OAuth redirect URIs

Who acts: **Your agent**. Needed for: First customers; Anyone.

Define your /oauth/install and /oauth/callback routes using HTTPS. You may register up to 5 redirect URIs for multi-tenant applications. ID: p2.2, p4.3, p4.6, p14.1, p14.3. [11][12][38][39][40]

Done when: your redirect URIs are registered and configured for HTTPS.

### 10. Give the client ID and secret to Composio

Who acts: **Your agent**. Needed for: First customers; Anyone.

Put the two values in environment variables called AIRCALL_CLIENT_ID and AIRCALL_CLIENT_SECRET. Then your agent can run the first script once. Put the permissions you chose into its scopes line. The second script makes the link that a person opens to connect. Never paste the secret into a chat.

```ts
// npm install @composio/core, then: node --env-file=.env auth-config.mjs
import { Composio } from '@composio/core'

const { AIRCALL_CLIENT_ID, AIRCALL_CLIENT_SECRET } = process.env
if (!AIRCALL_CLIENT_ID || !AIRCALL_CLIENT_SECRET) throw new Error('Set AIRCALL_CLIENT_ID and AIRCALL_CLIENT_SECRET first.')

const composio = new Composio() // reads COMPOSIO_API_KEY
const config = await composio.authConfigs.create('aircall', {
  type: 'use_custom_auth',
  authScheme: 'OAUTH2',
  name: 'Aircall, our own app',
  credentials: {
    client_id: AIRCALL_CLIENT_ID,
    client_secret: AIRCALL_CLIENT_SECRET,
    oauth_redirect_uri: 'https://backend.composio.dev/api/v3/toolkits/auth/callback', // exactly the address you entered at Aircall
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

### 11. Prepare integration assets

Who acts: **Your agent prepares, you finish**. Needed for: First customers; Anyone.

Prepare a 5-10 minute end-to-end demo recording, two help center articles (installation and features), an SVG logo, and 3-5 screenshots. ID: p2.7, p2.8, p23.7, p23.8, p23.9, p23.10. [41][42][43][44][45][46]

Done when: all documentation, media assets, and the demo video are ready for submission.

### 12. Submit for integration review

Who acts: **You (a submit that starts the review)**. Needed for: First customers; Anyone.

Submit your integration plan and demo assets via the official form. The review process covers Demo & Assets (1-5 business days) and final publication (3-5 business days). ID: p2.6, p2.10, p3.3, p23.6. [10][16][17][47]

Aircall also asks for this, and no step covers it:

- Before developing, you must identify Aircall API and AI capabilities relevant to your product and users. [48]
- Aircall does not offer a dedicated sandbox environment for testing. [49]

Done when: your submission is received by the Aircall team.

### 13. Connect a customer account

Who acts: **Your agent prepares, you finish**. Needed for: First customers; Anyone.

Perform a final end-to-end test where an Admin approves the OAuth flow, granting your app an access_token. ID: p4.4, p4.9, p9.4, p12.6, p14.6. [50][51][52][53][54]

Done when: a customer can successfully install and authorize your application.

## Need it sooner?

- **Launch on Composio's app, submit yours in parallel.** Composio already runs a shared Aircall app, so users can usually connect today. They see Composio's name on the consent screen and share its limits. When your own app is ready you switch, and each connected user reconnects once. [How the switch works](<https://docs.composio.dev/docs/migration-guide/managed-to-own-app>)

## What usually goes wrong

- **Account creation failed** (dead end) Attempted to verify an account more than twice. **Fix:** Ensure verification details are accurate as only two attempts are allowed before account creation is blocked. [55][56]
- **OAuth authorization window not appearing** (costs hours) User is not an Aircall Admin. **Fix:** Ensure only Aircall Admins initiate the installation process. [57][58][59]
- **OAuth redirect error** (costs hours) Using HTTP instead of HTTPS for callback URLs. **Fix:** Update all redirect_uri and install_uri endpoints to use HTTPS. [12][39][60]

## Aircall also asks for this

These conditions stand on the same pages, but no step above covers them. Check which ones apply to you.

- Please record a real walkthrough of your integration rather than submit an AI-generated video. [61]
- Before filling in the submission form, make sure you have a demo recording ready. [62]
- The API License Agreement applies to customers and developers who build integrations using the Aircall API. [63]
- The redirect uri is the /oauth/callback URL built earlier. [64]
- We recommend using ngrok to generate a public URL that you'll be able to submit to Aircall. [65][66]
- Meeting eligibility requirements does not guarantee approval. [67]

3 more are among the other facts further down.

12 more conditions are about other products: A2P 10DLC, A2P Campaigns, Weather app, OAuth. They stand with the other facts further down.

## Choices you cannot undo

- Rejecting a second account verification attempt permanently blocks account creation. [56]

## Rules for AI products

- The Conversation Intelligence object and APIs are available only for companies with the Aircall AI Package (AI Assist or AI Assist Pro). [68]
- Each additional required field in an MCP server tool increases the probability of AI failure. [69]

## What we could not confirm

- Who can connect to the app before it is reviewed or published: only its owner, the owner's own team or organisation, testers added by hand, or anyone. No page we read answers this.

## Other facts from the same pages

**How users connect**

- Using OAuth is mandatory for public apps unless there is a valid reason to use API keys. [70]
- OAuth is required for public apps. [71]
- When an admin installs the integration, you receive a single access_token for the whole Aircall account. [72]
- Your app uses OAuth as an authentication method. [73]
- OAuth is the standard approach for integrations that serve multiple customers. [74]
- The integration uses an OAuth flow where the partner web server redirects to Aircall to authorize access. [75]
- The app uses the Aircall OAuth flow. [76]

**Creating the app**

- You must obtain your OAuth client_id and client_secret from Aircall before building the flow by filling out the form after clicking the start building button. [77]
- A client_id and a client_secret are needed to use the OAuth flow. [78]
- Developers must reach out to marketplace@aircall.io to obtain AIRCALL_OAUTH_ID and AIRCALL_OAUTH_SECRET credentials. [79]

**What you need first**

- Non-U.S. customers without an EIN should reference the submission guide to determine which business registration number to provide. [80]
- You can send SMS messages only when the number status is Verified and the campaign status is Active. [81]
- Developers must install Docker CE to run the app in local development or production. [82]
- The project requires DynamoDB to be installed locally. [83]
- A2P 10DLC requires companies using long code numbers to send SMS to US consumers to complete a registration process. [84]

**What an agent can create by itself**

- Supported integration methods for the Aircall platform include REST API, MCP, WEBHOOKS, and the EMBED SDK. [85]
- Developers can use ngrok to generate a public URL for local testing. [86]
- In production, the DEBUG environment variable must be set to false. [87]

**Redirect addresses**

- The install_uri endpoint must redirect the user to the Aircall authorization URL. [88]
- The application must expose a public callback endpoint for Aircall to request. [89]
- You also receive two OAuth applications, one for development and one for production, with support for up to five redirect URIs each. [90]

**Permissions**

- Apps must request the public_api scope in the Aircall authorization URL. [91]

**Limits before a review**

- Your application is automatically discarded after 1 month if there is no reply after your plan is submitted. [92]

**What makes a review necessary**

- Campaign registration forms must be completed and submitted to start the review process. [93]

**Who may apply**

- Make sure you've been approved as an Aircall Technology Partner before moving forward. [94]
- You should be an approved tech partner to build a public integration using OAuth. [95]
- All new Aircall accounts must be verified upon creation. [96]
- Even if your business is based outside the US, you will still need to register A2P 10DLC details to send outbound SMS to US numbers. [97]
- You get a developer account, valid as a trial for four months (and extendable), which becomes permanent once your app reaches its first customers. [98]
- To be eligible to publish a public app, you need a finished, live product with a company website, and an existing customer base using it. [99]

**What the review asks for**

- Fill in the registration form with the required business and campaign information. [100]
- Select Check with AI. [101]
- Submit the form to begin the review process. [102]

**How long it takes**

- Approval for campaigns can take between 5 and 30 business days depending on carrier queues. [103]
- This process typically takes 48 to 72 business hours. [104]

**Why apps are turned away**

- If a campaign is marked Declined, the developer must update the ticket with the required information to resubmit. [105]
- Avoid vague phrases like This is to text my clients for commercial purposes, as such descriptions will cause your campaign to be rejected by TCR. [106]

**What it costs**

- Creating and using test numbers or users may affect your invoice. [107]
- A recurring monthly fee of $10/month applies for a single declared use case. [108]
- A recurring monthly fee of $1.50/month applies for low-volume use case. [109]
- Both the 4.50 USD fee charged if a brand registration is rejected by the carrier and the 15 USD one-time registration fee are non-refundable. [110]

**Errors**

- Localhost URIs are not supported for OAuth credentials; use a tunneling service like ngrok or serveo.net instead. [111]
- Authorization codes are valid for 10 minutes only; if the exchange fails or times out, the install flow must be restarted. [112]
- If a redirect URL is not registered with the app in Aircall, an error occurs during the OAuth process. [113]
- State must be stored server-side before the installation step and verified afterwards to avoid CSRF errors. [114]
- Incorrect number formatting, insufficient CTA details, vague information, and wrong use case selection are common mistakes that can delay or reject registrations. [115]
- Developers must perform research to get a project into production. [116]
- It is a best practice to test apps locally before going live. [117]
- Aircall automatically disables the webhook after 50 consecutive failures. [118]
- If the callback request is missing query parameters, the server returns an error page. [119]

**How long a connection lasts**

- The API access token received is permanent and does not expire. [120]
- The OAuth code provided by Aircall expires 10 minutes after being generated. [121]

**Request limits**

- Assets will be decommissioned 1 month after a lack of response during the building phase. [122]
- Public API requests are limited to 120 requests per minute for each company. [123]
- Aircall's Public API is rate-limited to 120 requests per minute per API key or OAuth token. [124]
- The API caps results at 10,000 calls without the from parameter. [125]

## Sources

Quotes are the page's own words, without its formatting. A link opens the page at the quote in browsers that support it.

- [1] Aircall says: "It's the fastest way to get started — no review process, no marketplace listing, and no OAuth flow required." From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=It's%20the%20fastest%20way%20to,and%20no%20OAuth%20flow%20required.>) on developer.aircall.io, read 23 December 2026.
- [2] Aircall says: "The app is authenticated using API keys scoped to your specific Aircall account." From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=The%20app%20is%20authenticated%20using,to%20your%20specific%20Aircall%20account.>) on developer.aircall.io, read 23 December 2026.
- [3] Aircall says: "A Private App is built for a single Aircall account." From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=A%20Private%20App%20is%20built%20for%20a%20single%20Aircall%20account.>) on developer.aircall.io, read 23 December 2026.
- [4] Aircall says: "Before you start building a public app, you need to be approved as an Aircall Technology Partner." From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=Before%20you%20start%20building%20a,as%20an%20Aircall%20Technology%20Partner.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [5] Aircall says: "| Tech partner program | Required |" From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=%7C%20Tech%20partner%20program%20%7C%20Required%20%7C>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [6] Aircall says: "| Review process | Required |" From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=%7C%20Review%20process%20%7C%20Required%20%7C>) on developer.aircall.io, read 23 December 2026.
- [7] Aircall says: "We'll review it and get back to you within 1 to 5 business days." From [Plan your integration](<https://developer.aircall.io/docs/plan-your-integration#:~:text=We'll%20review%20it%20and%20get,1%20to%205%20business%20days.>) on developer.aircall.io, read 23 December 2026.
- [8] Aircall says: "Finished product — you must have a live, established product with a company website we can visit" From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=Finished%20product%20%E2%80%94%20you%20must,company%20website%20we%20can%20visit>) on developer.aircall.io, read 23 December 2026.
- [9] Aircall says: "Existing customers — you must have an active customer base using your product" From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=Existing%20customers%20%E2%80%94%20you%20must,customer%20base%20using%20your%20product>) on developer.aircall.io, read 23 December 2026.
- [10] Aircall says: "Document the use cases you want to support, the features you'll use, and how the integration will work. Use our integration plan template as a starting point" From [Plan your integration](<https://developer.aircall.io/docs/plan-your-integration#:~:text=Document%20the%20use%20cases%20you,template%20as%20a%20starting%20point>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [11] Aircall says: "In your routes/aircall.js file, define the /oauth/install route. At minimum it must redirect to https://dashboard.aircall.io/oauth/authorize with the required query parameters" From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=In%20your%20routes%2Faircall.js%20file%2C%20define,with%20the%20required%20query%20parameters>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [12] Aircall says: "Both URIs must use HTTPS — update your server and re-register the URIs with Aircall" From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=Both%20URIs%20must%20use%20HTTPS,re%2Dregister%20the%20URIs%20with%20Aircall>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [13] Aircall says: "When signing up, an install_uri and a redirect_uri will be asked, make sure you have them ready. Read the OAuth flow first to understand what they are!" From [API References](<https://developer.aircall.io/api-references#:~:text=When%20signing%20up%2C%20an%20install_uri,to%20understand%20what%20they%20are!>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [14] Aircall says: "If you want to build an App for companies using Aircall - this is mainly the case for Technology Partners - please use the OAuth flow. It is a requirement to be listed on the Aircall App Marketplace." From [API References](<https://developer.aircall.io/api-references#:~:text=If%20you%20want%20to%20build,on%20the%20Aircall%20App%20Marketplace.>) on developer.aircall.io, read 23 December 2026.
- [15] Aircall says: "We'll review your application and get back to you within 5 business days." From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=We'll%20review%20your%20application%20and,you%20within%205%20business%20days.>) on developer.aircall.io, read 23 December 2026.
- [16] Aircall says: "| Demo & Assets reviewed by Aircall | 1 to 5 Business Days |" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=%7C%20Demo%20%26%20Assets%20reviewed,to%205%20Business%20Days%20%7C>) on developer.aircall.io, read 23 December 2026.
- [17] Aircall says: "| Publication | 3 to 5 Business Days |" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=%7C%20Publication%20%7C%203%20to%205%20Business%20Days%20%7C>) on developer.aircall.io, read 23 December 2026.
- [18] Aircall says: "$4.50 one-time fee for brand registration for Low Volume and Sole Proprietor brands" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%244.50%20one%2Dtime%20fee%20for%20brand,Volume%20and%20Sole%20Proprietor%20brands>) on support.aircall.io, read 23 December 2026.
- [19] Aircall says: "$46 one-time fee for brand registration for Standard brands" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%2446%20one%2Dtime%20fee%20for%20brand%20registration%20for%20Standard%20brands>) on support.aircall.io, read 23 December 2026.
- [20] Aircall says: "$15 fee for each vetting attempt" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%2415%20fee%20for%20each%20vetting%20attempt>) on support.aircall.io, read 23 December 2026.
- [21] Aircall says: "$2/month for Sole Proprietorship use case" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%242%2Fmonth%20for%20Sole%20Proprietorship%20use%20case>) on support.aircall.io, read 23 December 2026.
- [22] Aircall says: "You must have an Aircall account." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=You%20must%20have%20an%20Aircall%20account.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [23] Aircall says: "Only the person who creates the Aircall account can complete the verification process." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/26743710100893-Aircall-account-verification#:~:text=Only%20the%20person%20who%20creates,can%20complete%20the%20verification%20process.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [24] Aircall says: "An Aircall account with API access enabled and at least one active phone number" From [Build an agent activity dashboard](<https://developer.aircall.io/advanced-tutorials/activity-tracker#:~:text=An%20Aircall%20account%20with%20API,least%20one%20active%20phone%20number>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [25] Aircall says: "Use Basic Authentication when you are connecting your own internal tools or private integration to Aircall." From [Overview](<https://developer.aircall.io/docs/authentication#:~:text=Use%20Basic%20Authentication%20when%20you,or%20private%20integration%20to%20Aircall.>) on developer.aircall.io, read 23 December 2026.
- [26] Aircall says: "| Tech partner program | ❌ Not required |" From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=%7C%20Tech%20partner%20program%20%7C%20%E2%9D%8C%20Not%20required%20%7C>) on developer.aircall.io, read 23 December 2026.
- [27] Aircall says: "Authentication Overview Authenticate with API Keys OAuth implementation guide" From [Aircall for Developers Documentation](<https://developer.aircall.io/docs/llms.txt#:~:text=Authentication%20Overview%20Authenticate%20with%20API%20Keys%20OAuth%20implementation%20guide>) on developer.aircall.io, read 23 December 2026.
- [28] Aircall says: "However, if you need to conduct tests, you can do so by creating temporary test users and numbers within your existing account." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=However%2C%20if%20you%20need%20to,numbers%20within%20your%20existing%20account.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [29] Aircall says: "Create test users and numbers: During the test period, create new users and numbers within your account." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=Create%20test%20users%20and%20numbers%3A,and%20numbers%20within%20your%20account.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [30] Aircall says: "Label as "TEST USER" or "TEST NUMBER": Name these users and numbers as TEST USER or TEST NUMBER to clearly identify them as test entities." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=Label%20as%20%22TEST%20USER%22%20or,identify%20them%20as%20test%20entities.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [31] Aircall says: "Delete after testing: Once your tests are complete, delete the test users and numbers." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=Delete%20after%20testing%3A%20Once%20your,the%20test%20users%20and%20numbers.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [32] Aircall says: "To be eligible for the Technology Partner program, your product must meet the following criteria" From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=To%20be%20eligible%20for%20the,must%20meet%20the%20following%20criteria>) on developer.aircall.io, read 23 December 2026.
- [33] Aircall says: "Become an Aircall Technology Partner and help shape how AI-driven teams connect their tools." From [Technology](<https://aircall.io/partners/technology#:~:text=Become%20an%20Aircall%20Technology%20Partner,AI%2Ddriven%20teams%20connect%20their%20tools.>) on aircall.io, read 23 December 2026.
- [34] Aircall says: "Program Eligibility & Getting Started marketplace@aircall.io Here’s what you need to do to get started." From [https://aircall.io/Partner-Program-EN.pdf](<https://aircall.io/Partner-Program-EN.pdf#:~:text=Program%20Eligibility%20%26%20Getting%20Started,to%20do%20to%20get%20started.>) on aircall.io, read 23 December 2026. Read from a search service's copy of the page.
- [35] Aircall says: "If you are approved, you'll receive instructions to move on to the Build & Launch phase, where we'll set up your developer account, OAuth credentials, and everything else you need to start building." From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=If%20you%20are%20approved%2C%20you'll,you%20need%20to%20start%20building.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [36] Aircall's blog: "Expect review feedback within one to five business days, after which you receive developer and OAuth credentials." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=Expect%20review%20feedback%20within%20one,receive%20developer%20and%20OAuth%20credentials.>) on aircall.io, read 23 December 2026.
- [37] Aircall's blog: "You apply through the technology partner form, and applications are reviewed within about five business days." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=You%20apply%20through%20the%20technology,within%20about%20five%20business%20days.>) on aircall.io, read 23 December 2026.
- [38] Aircall says: "| Redirect URI Multiple redirect URLs are intended for multi-tenant apps e.g.: www.apac.myapp.com, www.us.myapp.com... | Up to 5 | Up to 5 |" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=%7C%20Redirect%20URI%20Multiple%20redirect,%7C%20Up%20to%205%20%7C>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [39] Aircall says: "Redirect URIs must use HTTPS as they will communicate over SSL connection." From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=Redirect%20URIs%20must%20use%20HTTPS,will%20communicate%20over%20SSL%20connection.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [40] Aircall says: "To create your OAuth application on Aircall, you will need to provide both an install_uri and a redirect_uri." From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=To%20create%20your%20OAuth%20application,an%20install_uri%20and%20a%20redirect_uri.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [41] Aircall says: "A 5–10 min walkthrough of your integration end-to-end — how it installs, what it does, and how it delivers value to mutual customers." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=A%205%E2%80%9310%20min%20walkthrough%20of,delivers%20value%20to%20mutual%20customers.>) on developer.aircall.io, read 23 December 2026.
- [42] Aircall says: "At least two articles on your help center: one explaining how to install the integration, and one covering the main features and how to use them." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=At%20least%20two%20articles%20on,and%20how%20to%20use%20them.>) on developer.aircall.io, read 23 December 2026.
- [43] Aircall's blog: "When you’re ready to list, prepare four assets: a 5-10 minute demo that walks through the integration" From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=When%20you%E2%80%99re%20ready%20to%20list%2C,that%20walks%20through%20the%20integration>) on aircall.io, read 23 December 2026.
- [44] Aircall's blog: "at least two help centre articles covering installation and your main features" From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=at%20least%20two%20help%20centre,installation%20and%20your%20main%20features>) on aircall.io, read 23 December 2026.
- [45] Aircall's blog: "a logo in SVG format using Aircall's template" From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=a%20logo%20in%20SVG%20format%20using%20Aircall's%20template>) on aircall.io, read 23 December 2026.
- [46] Aircall's blog: "3-5 screenshots that show the value of the integration" From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=3%2D5%20screenshots%20that%20show%20the%20value%20of%20the%20integration>) on aircall.io, read 23 December 2026.
- [47] Aircall's blog: "You submit these through the official form, then demo and asset review takes one to five business days, and publication follows in three to five." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=You%20submit%20these%20through%20the,follows%20in%20three%20to%20five.>) on aircall.io, read 23 December 2026.
- [48] Aircall says: "Familiarise yourself with what Aircall's API and AI capabilities can do, and identify which ones are relevant to your product and users" From [Plan your integration](<https://developer.aircall.io/docs/plan-your-integration#:~:text=Familiarise%20yourself%20with%20what%20Aircall's,to%20your%20product%20and%20users>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [49] Aircall says: "Aircall does not offer a dedicated sandbox environment for testing." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=Aircall%20does%20not%20offer%20a%20dedicated%20sandbox%20environment%20for%20testing.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [50] Aircall says: "Only Admin users can approve — if a non-admin clicks the install link, they'll be redirected away." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=Only%20Admin%20users%20can%20approve,link%2C%20they'll%20be%20redirected%20away.>) on developer.aircall.io, read 23 December 2026.
- [51] Aircall says: "You'll receive a permanent access_token in response — this token does not expire." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=You'll%20receive%20a%20permanent%20access_token,this%20token%20does%20not%20expire.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [52] Aircall says: "Once the Admin consented to the permissions the app is requesting (scope=public_api), Aircall loads the redirect_uri URL with a code parameter." From [API References](<https://developer.aircall.io/api-references#:~:text=Once%20the%20Admin%20consented%20to,URL%20with%20a%20code%20parameter.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [53] Aircall says: "Public Apps use OAuth 2.0 so each customer can securely connect their own Aircall account to your integration." From [Public vs Private app](<https://developer.aircall.io/docs/public-vs-private-app#:~:text=Public%20Apps%20use%20OAuth%202.0,Aircall%20account%20to%20your%20integration.>) on developer.aircall.io, read 23 December 2026.
- [54] Aircall says: "This OAuth code needs to be exchanged for a permanent access_token via the Public API (see following step)." From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=This%20OAuth%20code%20needs%20to,Public%20API%20(see%20following%20step).>) on developers.aircall.io, read 23 December 2026.
- [55] Aircall says: "You have two attempts to complete the verification process." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/26743710100893-Aircall-account-verification#:~:text=You%20have%20two%20attempts%20to%20complete%20the%20verification%20process.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [56] Aircall says: "Important: If your second attempt is also rejected, you will not be able to create an Aircall account." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/26743710100893-Aircall-account-verification#:~:text=Important%3A%20If%20your%20second%20attempt,to%20create%20an%20Aircall%20account.>) on support.aircall.io, read 23 December 2026.
- [57] Aircall says: "| Authorization screen not showing | The user trying to install is not an Aircall Admin | Make sure you communicate that only Admins can complete the install |" From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=%7C%20Authorization%20screen%20not%20showing,can%20complete%20the%20install%20%7C>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [58] Aircall says: "Aircall then displays the authorization window. Only users who are Admins will be able to see this window, others will be redirected to the Download page." From [API References](<https://developer.aircall.io/api-references#:~:text=Aircall%20then%20displays%20the%20authorization,redirected%20to%20the%20Download%20page.>) on developer.aircall.io, read 23 December 2026.
- [59] Aircall says: "Only users who are Admins will be able to see this window, others will be redirected to the Download page." From [API References](<https://developer.aircall.io/api-references#:~:text=Only%20users%20who%20are%20Admins,redirected%20to%20the%20Download%20page.>) on developer.aircall.io, read 23 December 2026.
- [60] Aircall says: "| Redirect not working in Aircall | Your install_uri or redirect_uri uses HTTP instead of HTTPS | Both URIs must use HTTPS — update your server and re-register the URIs with Aircall |" From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=%7C%20Redirect%20not%20working%20in,the%20URIs%20with%20Aircall%20%7C>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [61] Aircall says: "Please record a real walkthrough of your integration rather than submit an AI-generated video." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Please%20record%20a%20real%20walkthrough,than%20submit%20an%20AI%2Dgenerated%20video.>) on developer.aircall.io, read 23 December 2026.
- [62] Aircall says: "Before filling in the submission form, make sure you have the following ready: Demo recording" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Before%20filling%20in%20the%20submission,the%20following%20ready%3A%20Demo%20recording>) on developer.aircall.io, read 23 December 2026.
- [63] Aircall says: "API License Agreement | to customers and developers who build integrations using the Aircall API" From [Aircall Legal Center](<https://legal.aircall.io#:~:text=API%20License%20Agreement%20%7C%20to,integrations%20using%20the%20Aircall%20API>) on legal.aircall.io, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [64] Aircall says: "redirect_uri — the /oauth/callback URL built earlier" From [Weather by Aircall](<https://developer.aircall.io/docs/weather-by-aircall#:~:text=redirect_uri%20%E2%80%94%20the%20%2Foauth%2Fcallback%20URL%20built%20earlier>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [65] Aircall says: "We recommend using ngrok to generate a public URL that you'll be able to submit to Aircall!" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=We%20recommend%20using%20ngrok%20to,able%20to%20submit%20to%20Aircall!>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [66] Aircall says: "We recommend using ngrok to generate a public URL that you'll be able to submit to Aircall." From [Weather by Aircall](<https://developer.aircall.io/docs/weather-by-aircall#:~:text=We%20recommend%20using%20ngrok%20to,able%20to%20submit%20to%20Aircall.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [67] Aircall says: "Meeting these requirements doesn't guarantee approval." From [How to publish an App](<https://developer.aircall.io/docs/how-to-publish-an-app#:~:text=Meeting%20these%20requirements%20doesn't%20guarantee%20approval.>) on developer.aircall.io, read 23 December 2026.
- [68] Aircall says: "The Conversation Intelligence object and APIs can only be retrieved if a company has signed up for Aircall AI Package with AI Assist or AI Assist Pro." From [API References](<https://developer.aircall.io/api-references#:~:text=The%20Conversation%20Intelligence%20object%20and,Assist%20or%20AI%20Assist%20Pro.>) on developer.aircall.io, read 23 December 2026.
- [69] Aircall says: "Each additional required field is a chance for the AI to fail." From [Best practices](<https://developer.aircall.io/docs/best-practices.md#:~:text=Each%20additional%20required%20field%20is,for%20the%20AI%20to%20fail.>) on developer.aircall.io, read 23 December 2026.
- [70] Aircall says: "Using OAuth is mandatory for public apps unless there's a valid reason to use API keys." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Using%20OAuth%20is%20mandatory%20for,reason%20to%20use%20API%20keys.>) on developer.aircall.io, read 23 December 2026.
- [71] Aircall says: "OAuth is required for public apps." From [Plan your integration](<https://developer.aircall.io/docs/plan-your-integration#:~:text=OAuth%20is%20required%20for%20public%20apps.>) on developer.aircall.io, read 23 December 2026.
- [72] Aircall says: "Account-level access — when an admin installs your integration, you receive a single access_token for the whole Aircall account." From [Plan your integration](<https://developer.aircall.io/docs/plan-your-integration#:~:text=Account%2Dlevel%20access%20%E2%80%94%20when%20an,for%20the%20whole%20Aircall%20account.>) on developer.aircall.io, read 23 December 2026.
- [73] Aircall says: "your app uses OAuth as an authentication method." From [https://aircall.io/Partner-Program-EN.pdf](<https://aircall.io/Partner-Program-EN.pdf#:~:text=your%20app%20uses%20OAuth%20as%20an%20authentication%20method.>) on aircall.io, read 23 December 2026. Read from a search service's copy of the page.
- [74] Aircall says: "OAuth lets your application access Aircall data on behalf of a user after they grant permission. It's more complex to implement than Basic Authentication, but it's the standard approach for integrations that serve multiple customers." From [Overview](<https://developer.aircall.io/docs/authentication#:~:text=OAuth%20lets%20your%20application%20access,integrations%20that%20serve%20multiple%20customers.>) on developer.aircall.io, read 23 December 2026.
- [75] Aircall says: "Partner ﹣ Once Step 2 is done, Web server redirects/forwards the request to the following Aircall URL: https://dashboard.aircall.io/oauth/authorize?client_id=XX&redirect_uri=YY&response_type=code&scope=public_api&state=ZZ" From [API References](<https://developer.aircall.io/api-references#:~:text=Partner%20%EF%B9%A3%20Once%20Step%202,the%20following%20Aircall%20URL%3A%20https%3A%2F%2Fdashboard.aircall.io%2Foauth%2Fauthorize%3Fclient_id%3DXX%26redirect_uri%3DYY%26response_type%3Dcode%26scope%3Dpublic_api%26state%3DZZ>) on developer.aircall.io, read 23 December 2026.
- [76] Aircall says: "Building an app for Aircall users? Learn how the Aircall OAuth flow works!" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=Building%20an%20app%20for%20Aircall,the%20Aircall%20OAuth%20flow%20works!>) on developers.aircall.io, read 23 December 2026.
- [77] Aircall says: "Before starting building the OAuth flow for your app, you will need to get OAuth client_id and client_secret from Aircall. Click the start building button on top of the page and fill in the form." From [API References](<https://developer.aircall.io/api-references#:~:text=Before%20starting%20building%20the%20OAuth,and%20fill%20in%20the%20form.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [78] Aircall says: "A client_id and a client_secret are needed to use the OAuth flow." From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=A%20client_id%20and%20a%20client_secret,to%20use%20the%20OAuth%20flow.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [79] Aircall says: "You will need: - OAuth credentials AIRCALL_OAUTH_ID and AIRCALL_OAUTH_SECRET. Please reach out to marketplace@aircall.io and we'll give you some!" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=You%20will%20need%3A%20%2D%20OAuth,and%20we'll%20give%20you%20some!>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [80] Aircall says: "Non-U.S. customers without an EIN: Submit the form anyway. You can reference A2P 10DLC: Submitting your registration to help you confirm what business registration number you should provide." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=Non%2DU.S.%20customers%20without%20an%20EIN%3A,registration%20number%20you%20should%20provide.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [81] Aircall says: "You can send SMS messages only once the number status is Verified and the campaign status is Active." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=You%20can%20send%20SMS%20messages,the%20campaign%20status%20is%20Active.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [82] Aircall says: "Install the latest version of Docker CE for your OS: - macOS - Windows - Linux Ubuntu" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=Install%20the%20latest%20version%20of,%2D%20Windows%20%2D%20Linux%20Ubuntu>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [83] Aircall says: "This project requires you to have DynamoDB installed locally." From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=This%20project%20requires%20you%20to%20have%20DynamoDB%20installed%20locally.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [84] Aircall says: "A2P 10DLC (Application-to-Person 10 Digit Long Code) is a regulatory framework that requires companies using long code numbers to send SMS to US consumers to complete a registration process." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=A2P%2010DLC%20(Application%2Dto%2DPerson%2010%20Digit,to%20complete%20a%20registration%20process.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [85] Aircall says: "REST API MCP WEBHOOKS EMBED SDK" From [Technology](<https://aircall.io/partners/technology#:~:text=REST%20API%20MCP%20WEBHOOKS%20EMBED%20SDK>) on aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [86] Aircall's blog: "The easy way to do this is using ngrok to generate a public URL." From [Aircall weather app](<https://aircall.io/blog/partnerships/aircall-weather-app#:~:text=The%20easy%20way%20to%20do,to%20generate%20a%20public%20URL.>) on aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [87] Aircall says: "In production, the DEBUG environment variable must be set to false." From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=In%20production%2C%20the%20DEBUG%20environment,must%20be%20set%20to%20false.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [88] Aircall says: "The install_uri endpoint will have to redirect your user to the following URL: https://dashboard.aircall.io/oauth/authorize?client_id=XXXX&redirect_uri=XXXX&response_type=code&scope=public_api" From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=The%20install_uri%20endpoint%20will%20have,to%20the%20following%20URL%3A%20https%3A%2F%2Fdashboard.aircall.io%2Foauth%2Fauthorize%3Fclient_id%3DXXXX%26redirect_uri%3DXXXX%26response_type%3Dcode%26scope%3Dpublic_api>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [89] Aircall says: "The following endpoint is then available publicly: \[GET\] https://my-weather-app-custom-url.ngrok.io/oauth/callback" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=The%20following%20endpoint%20is%20then%20available%20publicly%3A%20%5BGET%5D%20https%3A%2F%2Fmy%2Dweather%2Dapp%2Dcustom%2Durl.ngrok.io%2Foauth%2Fcallback>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [90] Aircall's blog: "You also receive two OAuth applications, one for development and one for production, with support for up to five redirect URIs each." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=You%20also%20receive%20two%20OAuth,to%20five%20redirect%20URIs%20each.>) on aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [91] Aircall says: "https://dashboard.aircall.io/oauth/authorize?client_id=YOUR_OAUTH_ID&redirect_uri=YOUR_PUBLIC_ENDPOINT/oauth/callback&response_type=code&scope=public_api" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=https%3A%2F%2Fdashboard.aircall.io%2Foauth%2Fauthorize%3Fclient_id%3DYOUR_OAUTH_ID%26redirect_uri%3DYOUR_PUBLIC_ENDPOINT%2Foauth%2Fcallback%26response_type%3Dcode%26scope%3Dpublic_api>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [92] Aircall says: "Before building | No reply after plan is submitted | Application is automatically discarded after 1 month |" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Before%20building%20%7C%20No%20reply,discarded%20after%201%20month%20%7C>) on developer.aircall.io, read 23 December 2026.
- [93] Aircall says: "Note: If your status is Draft, your information has not been submitted. You must complete the form to start the review process." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=Note%3A%20If%20your%20status%20is,to%20start%20the%20review%20process.>) on support.aircall.io, read 23 December 2026.
- [94] Aircall says: "Make sure you've been approved as an Aircall Technology Partner before moving forward." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Make%20sure%20you've%20been%20approved,Technology%20Partner%20before%20moving%20forward.>) on developer.aircall.io, read 23 December 2026.
- [95] Aircall says: "You’re building a public integration and are an approved tech partner" From [Overview](<https://developer.aircall.io/docs/authentication#:~:text=You%E2%80%99re%20building%20a%20public%20integration,are%20an%20approved%20tech%20partner>) on developer.aircall.io, read 23 December 2026.
- [96] Aircall says: "All new Aircall accounts must be verified upon creation." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/26743710100893-Aircall-account-verification#:~:text=All%20new%20Aircall%20accounts%20must%20be%20verified%20upon%20creation.>) on support.aircall.io, read 23 December 2026.
- [97] Aircall says: "Even if your business is based outside the US, you will still need to register A2P 10DLC details to send outbound SMS to US numbers." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Even%20if%20your%20business%20is,outbound%20SMS%20to%20US%20numbers.>) on support.aircall.io, read 23 December 2026.
- [98] Aircall's blog: "You get a developer account, valid as a trial for four months (and extendable), which becomes permanent once your app reaches its first customers." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=You%20get%20a%20developer%20account%2C,app%20reaches%20its%20first%20customers.>) on aircall.io, read 23 December 2026.
- [99] Aircall's blog: "To be eligible to publish a public app, you need a finished, live product with a company website, and an existing customer base using it." From [How to build on Aircall's AI ecosystem: A developer's guide](<https://aircall.io/en-au/blog/tech/ai-ecosystem-developer-guide#:~:text=To%20be%20eligible%20to%20publish,existing%20customer%20base%20using%20it.>) on aircall.io, read 23 December 2026.
- [100] Aircall says: "Fill in the registration form with the required business and campaign information." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Fill%20in%20the%20registration%20form,required%20business%20and%20campaign%20information.>) on support.aircall.io, read 23 December 2026.
- [101] Aircall says: "Select Check with AI (also shown as Check with AI before continuing)." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Select%20Check%20with%20AI%20(also,Check%20with%20AI%20before%20continuing).>) on support.aircall.io, read 23 December 2026.
- [102] Aircall says: "Submit the form to begin the review process." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Submit%20the%20form%20to%20begin%20the%20review%20process.>) on support.aircall.io, read 23 December 2026.
- [103] Aircall says: "Timelines vary depending on carrier queues, so approval can take between 5 and 30 business days." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=Timelines%20vary%20depending%20on%20carrier,5%20and%2030%20business%20days.>) on support.aircall.io, read 23 December 2026.
- [104] Aircall says: "This process typically takes 48 to 72 business hours." From [Aircall Help Center](<https://support.aircall.io/hc/en-gb/articles/10375354755101-How-to-verify-your-number-using-the-Aircall-Dashboard#:~:text=This%20process%20typically%20takes%2048%20to%2072%20business%20hours.>) on support.aircall.io, read 23 December 2026.
- [105] Aircall says: "Declined: The campaign did not pass vetting and requires more information. Please, update the ticket with the required information. To do so, just click on the “Update ticket” button." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=Declined%3A%20The%20campaign%20did%20not,on%20the%20%E2%80%9CUpdate%20ticket%E2%80%9D%20button.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [106] Aircall says: "Avoid vague phrases like "This is to text my clients for commercial purposes," as such descriptions will cause your campaign to be rejected by TCR." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Avoid%20vague%20phrases%20like%20%22This,to%20be%20rejected%20by%20TCR.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [107] Aircall says: "Creating and using test numbers or users may affect your invoice." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/23108614387485#:~:text=Creating%20and%20using%20test%20numbers,users%20may%20affect%20your%20invoice.>) on support.aircall.io, read 23 December 2026.
- [108] Aircall says: "$10/month for a single declared use case" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%2410%2Fmonth%20for%20a%20single%20declared%20use%20case>) on support.aircall.io, read 23 December 2026.
- [109] Aircall says: "$1.50/month for low-volume use case" From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=%241.50%2Fmonth%20for%20low%2Dvolume%20use%20case>) on support.aircall.io, read 23 December 2026.
- [110] Aircall says: "Both the 4.50 USD fee (charged if a brand registration is rejected by the carrier) and the 15 USD one-time registration fee are non-refundable." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/11779448156317#:~:text=Both%20the%204.50%20USD%20fee,one%2Dtime%20registration%20fee%20are%20non%2Drefundable.>) on support.aircall.io, read 23 December 2026.
- [111] Aircall says: "Localhost URIs are not supported. If you don't have a live server yet, use a tunneling service like ngrok or serveo.net to get a fixed public URL during development." From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=Localhost%20URIs%20are%20not%20supported.,fixed%20public%20URL%20during%20development.>) on developer.aircall.io, read 23 December 2026.
- [112] Aircall says: "The code is valid for 10 minutes only. If the exchange fails or times out, the Admin will need to go through the install flow again." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=The%20code%20is%20valid%20for,through%20the%20install%20flow%20again.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [113] Aircall says: "The redirect URL is not registered with your App in Aircall. You’ll see an error in the network panel during the OAuth process." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=The%20redirect%20URL%20is%20not,panel%20during%20the%20OAuth%20process.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [114] Aircall says: "Verify state is stored server-side before step 2 and compared in step 4" From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=Verify%20state%20is%20stored%20server%2Dside,and%20compared%20in%20step%204>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [115] Aircall says: "Incorrect number format: Enter numbers using the country code, followed by the number, then a comma, space, and the next number." From [Aircall Help Center](<https://support.aircall.io/en-gb/articles/17796310271901#:~:text=Incorrect%20number%20format%3A%20Enter%20numbers,space%2C%20and%20the%20next%20number.>) on support.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [116] Aircall's blog: "That said, we needed to do a bit more research to get this project into production." From [Aircall weather app](<https://aircall.io/blog/partnerships/aircall-weather-app#:~:text=That%20said%2C%20we%20needed%20to,get%20this%20project%20into%20production.>) on aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [117] Aircall's blog: "In terms of production and quality-assurance, it’s a best practice to test any apps locally before going live." From [Aircall weather app](<https://aircall.io/blog/partnerships/aircall-weather-app#:~:text=In%20terms%20of%20production%20and,apps%20locally%20before%20going%20live.>) on aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [118] Aircall says: "Aircall automatically disables the webhook after 50 consecutive failures." From [Best practices](<https://developer.aircall.io/docs/best-practices.md#:~:text=Aircall%20automatically%20disables%20the%20webhook%20after%2050%20consecutive%20failures.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [119] Aircall says: "if (!req.query) { Logger.error('\[OauthCtrl\]\[\_callback\] No query params provided'); res.sendFile(errorPath); return; }" From [Weather by Aircall](<https://developers.aircall.io/labs/weather#:~:text=if%20(!req.query)%20%7B%20Logger.error('%5BOauthCtrl%5D%5B_callback%5D%20No,params%20provided')%3B%20res.sendFile(errorPath)%3B%20return%3B%20%7D>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [120] Aircall says: "The goal is to obtain a permanent access_token that your app can use to make API calls on behalf of an Aircall customer." From [OAuth implementation guide](<https://developer.aircall.io/docs/oauth#:~:text=The%20goal%20is%20to%20obtain,behalf%20of%20an%20Aircall%20customer.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [121] Aircall says: "Aircall will provide an OAuth code in the query param that will expire 10min after being generated." From [Get started with Aircall OAuth](<https://developers.aircall.io/tutorials/how-aircall-oauth-flow-works#:~:text=Aircall%20will%20provide%20an%20OAuth,expire%2010min%20after%20being%20generated.>) on developers.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [122] Aircall says: "If there's still no response, assets will be decommissioned 1 month later and you'll be notified" From [Build & Launch](<https://developer.aircall.io/docs/launch-process.md#:~:text=If%20there's%20still%20no%20response%2C,later%20and%20you'll%20be%20notified>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [123] Aircall says: "Aircall limits the number of requests to its Public API to 120 requests per minute per company." From [API References](<https://developer.aircall.io/api-references#:~:text=Aircall%20limits%20the%20number%20of,requests%20per%20minute%20per%20company.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [124] Aircall says: "Aircall's Public API is rate-limited to 120 requests per minute per API key or OAuth token." From [Best practices](<https://developer.aircall.io/docs/best-practices.md#:~:text=Aircall's%20Public%20API%20is%20rate%2Dlimited,API%20key%20or%20OAuth%20token.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
- [125] Aircall says: "The API caps results at 10,000 calls without the from parameter." From [Best practices](<https://developer.aircall.io/docs/best-practices.md#:~:text=The%20API%20caps%20results%20at,calls%20without%20the%20from%20parameter.>) on developer.aircall.io, read 23 December 2026. Relevance not checked by a second model.
