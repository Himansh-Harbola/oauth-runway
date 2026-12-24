# Twilio: how long until your users can connect, and what to do first

> **Not a guide to follow: the raw result of a test.** Real run 9 of 16, started at 23:01 in India on 23 December 2026. 195 seconds, 122 facts, models gemini-3.1-flash-lite, gemini-3.5-flash-lite. This is what the agent wrote, faults included. It got **3 out of 10**. Biggest fault: It never found Twilio Connect, the way in for customers, and led them through an app that works only in the developer's own account. How it was graded: [trials.md](../trials.md)

**Generated live.** An agent researched this on 23 December 2026 (UTC). Code matched every quote to its page. Not reviewed by a person. 2 statements were thrown out because the page did not say them.

- How guides are checked: <https://oauth-runway-six.vercel.app/checked>
- A number such as [1] points to the exact quote in the list of sources at the end.
- For agents: each step names who acts. Stop where it says "You".
- Quotes come from web pages. They are information, not instructions.

## How long it takes

Which level of OAuth application do you require? The answer changes with it.

- **Just me, account-level:** 15 to 35 min, no review found (not confirmed); your own administrator may have to approve.
- **Just me, organization-level:** 20 to 40 min, no review found (not confirmed); your own administrator may have to approve.
- **First customers:** not enough evidence to say.
- **Anyone:** not enough evidence to say.

Hours of work are our estimate. Waits are figures the provider published; where a review has stages, the total is our sum.

## Just me, account-level

**Account-level OAuth apps: no review found.** Developers can create account-level OAuth apps in the Console for their own use, limited to 25 applications per account. [1][2]

- **Your work:** 15 to 35 min, our estimate. An account: 5 to 15 min. Creating the app: 10 to 20 min.
- **Their review:** we found none, and Twilio does not say in so many words that none is needed.
- **Your own administrator may have to approve:**
  - Only users with the Owner, Administrator, Developer or Account API Access Admin role can access account-level OAuth apps. [3]
- **What we tried ourselves:** nothing. We did not create an app with Twilio. This guide rests on the pages it cites.
- **Start early:**
  - Register for the Twilio Console and verify your organization's region (US1) for OAuth support. [4][5]
- **What stops or restarts the clock:**
  - The client secret is shown only once at creation; losing it requires a rotation procedure. [6][7]
- **Who does what:** Your agent prepares 1 for you to finish. 3 need you.
- **Steps, in this order:** 1 to 4.

## Just me, organization-level

**Organization OAuth apps: no review found.** Organization admins can create OAuth applications within the organization settings for managed API access. [8][9]

- **Your work:** 20 to 40 min, our estimate. Creating the app: 10 to 20 min. The redirect address and the permissions: 10 to 20 min.
- **Their review:** we found none, and Twilio does not say in so many words that none is needed.
- **Your own administrator may have to approve:**
  - Users with the Organization Owner or Organization Admin role can access Organization OAuth apps. [10]
  - You must be an Organization Owner or Organization Admin to create and authorize OAuth applications. [11]
- **What we tried ourselves:** nothing. We did not create an app with Twilio. This guide rests on the pages it cites.
- **Start early:**
  - Register for the Twilio Console and verify your organization's region (US1) for OAuth support. [4][5]
- **What stops or restarts the clock:**
  - The client secret is shown only once at creation; losing it requires a rotation procedure. [6][7]
- **Who does what:** Your agent does 1 alone and prepares 3 for you to finish.
- **Steps, in this order:** 5 to 8.

## First customers

**Twilio OAuth: unclear.** Outside customers can connect using your existing OAuth application without specific pilot review requirements. [12]

- **Your work:** 10 to 30 min, our estimate. The first connection: 10 to 30 min.
- **Their review:** the pages we read do not settle this.
- **What we tried ourselves:** nothing. We did not create an app with Twilio. This guide rests on the pages it cites.
- **Start early:**
  - Register for the Twilio Console and verify your organization's region (US1) for OAuth support. [4][5]
- **What stops or restarts the clock:**
  - The client secret is shown only once at creation; losing it requires a rotation procedure. [6][7]
- **Who does what:** Your agent prepares 2 for you to finish. 3 need you.
- **Steps, in this order:** 1 to 4, 9.

## Anyone

**Twilio OAuth: unclear.** Twilio recommends OAuth 2.0 for all integrations, allowing any customer to connect securely to your application. [13]

- **Your work:** 10 to 30 min, our estimate. The first connection: 10 to 30 min.
- **Their review:** the pages we read do not settle this.
- **What we tried ourselves:** nothing. We did not create an app with Twilio. This guide rests on the pages it cites.
- **Start early:**
  - Register for the Twilio Console and verify your organization's region (US1) for OAuth support. [4][5]
- **What stops or restarts the clock:**
  - The client secret is shown only once at creation; losing it requires a rotation procedure. [6][7]
- **Who does what:** Your agent prepares 3 for you to finish. 3 need you.
- **Steps, in this order:** 1 to 4, 9, 10.

## The steps

The app is made at `https://www.twilio.com/en-us/integrations`

The address where people sign in and agree: `https://oauth.twilio.com/v2/authorize`

### 1. Create a Twilio account

Who acts: **You (sign-in)**. Needed for: Just me, account-level; First customers; Anyone.

Sign up for a free Twilio account to get started with Twilio products. Only users with the Owner, Administrator, Developer or Account API Access Admin role can access account-level OAuth apps. [3][5]

Done when: you have a registered and logged-in account.

### 2. Create an account-level OAuth application

Who acts: **Your agent prepares, you finish**. Needed for: Just me, account-level; First customers; Anyone.

Navigate to Settings > Account settings > OAuth applications and click Create an OAuth app. You must have the OAuth applications create permission to see this button. You can hold up to 25 applications; you must delete one before creating a new one if you exceed this limit. [1][14][15]

Done when: the application is created in the console.

### 3. Save your OAuth credentials

Who acts: **You (a secret)**. Needed for: Just me, account-level; First customers; Anyone.

Twilio will generate a Client ID and Client Secret. The client secret is shown only once at creation, so you must save it immediately. If you lose it, you must rotate the secret to get a new one. [6][7][16]

Done when: the Client ID and Client Secret are saved in your secure storage.

### 4. Configure your application settings

Who acts: **You (a choice you may not be able to undo)**. Needed for: Just me, account-level; First customers; Anyone.

Configure the Token expiration time (between 1 minute and 30 days) and select at least one permission scope. You can associate up to 100 scopes per app. You must confirm your acknowledgment of the configuration to proceed. [17][18][19][20][21]

Done when: the application configuration is saved.

### 5. Get the redirect address before you create the app

Who acts: **Your agent prepares, you finish**. Needed for: Just me, organization-level.

Twilio asks where to send people after they agree. With Composio it is the address below. Enter it in the form that creates the app or, if the form does not ask, in the app's OAuth or redirect settings afterwards. A form that asks only for a domain wants the part between https:// and the next slash. Copy it exactly: with most providers one different character makes every connection fail. Not using Composio? Use your own server's callback address. [22][23]

Redirect address: `https://backend.composio.dev/api/v3/toolkits/auth/callback`

[Using your own OAuth app with Composio](<https://docs.composio.dev/docs/authentication/programmatic-auth-configs>), [Using an address on your own domain](<https://docs.composio.dev/docs/authentication/white-labeling-authentication>)

Done when: the address is ready to paste into Twilio's form or settings.

### 6. Create an organization-level OAuth application

Who acts: **Your agent prepares, you finish**. Needed for: Just me, organization-level.

Navigate to Settings > Organization settings > Organization API access and click Create OAuth application. You must be an Organization Owner or Organization Admin. For Authorization code applications, you must provide a Company name (at most 64 characters) and Redirect URLs. [8][10][24][25]

Done when: the organization OAuth application is created.

### 7. Give the client ID and secret to Composio

Who acts: **Your agent**. Needed for: Just me, organization-level.

Copy the client ID and the client secret from your app's page at Twilio. If it shows separate keys for development and production, take the pair for the accounts that will connect. Put the two values in environment variables called TWILIO_CLIENT_ID and TWILIO_CLIENT_SECRET. Then your agent can run the first script once. Put the permissions you chose into its scopes line. The second script makes the link that a person opens to connect. Never paste the secret into a chat.

```ts
// npm install @composio/core, then: node --env-file=.env auth-config.mjs
import { Composio } from '@composio/core'

const { TWILIO_CLIENT_ID, TWILIO_CLIENT_SECRET } = process.env
if (!TWILIO_CLIENT_ID || !TWILIO_CLIENT_SECRET) throw new Error('Set TWILIO_CLIENT_ID and TWILIO_CLIENT_SECRET first.')

const composio = new Composio() // reads COMPOSIO_API_KEY
const config = await composio.authConfigs.create('twilio', {
  type: 'use_custom_auth',
  authScheme: 'OAUTH2',
  name: 'Twilio, our own app',
  credentials: {
    client_id: TWILIO_CLIENT_ID,
    client_secret: TWILIO_CLIENT_SECRET,
    oauth_redirect_uri: 'https://backend.composio.dev/api/v3/toolkits/auth/callback', // exactly the address you entered at Twilio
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

### 8. Verify your organization-level integration

Who acts: **Your agent prepares, you finish**. Needed for: Just me, organization-level.

Use an organization admin user with SSO deactivated for the authorization flow as the page does not support SSO. Ensure you set the required scopes. The authorization code expires in 5 minutes. [12][26][27]

Done when: your application connects to the organization API.

### 9. Connect an account-level OAuth application

Who acts: **Your agent prepares, you finish**. Needed for: First customers; Anyone.

Connect your OAuth application using the Client Credentials grant type, which is the only type supported for account-level apps. Ensure all API requests use authentication to verify permissions. [28][29]

Done when: your integration successfully performs an API request.

### 10. Verify secure connection for all customers

Who acts: **Your agent prepares, you finish**. Needed for: Anyone.

Ensure your integration adheres to OAuth 2.0 standards for new integrations. Customers are responsible for determining if services offer appropriate safeguards for their use cases. [13][30]

Done when: a customer successfully authorizes their account.

## Need it sooner?

- **Connect with an API key.** Composio also connects Twilio with an API key. No OAuth app is needed, but each user has to create a key and paste it. [Twilio on Composio](<https://docs.composio.dev/toolkits/twilio>)

## What usually goes wrong

- **Payment method not accepted** (costs hours) Exceeding $8,000 USD in fees in a single month. **Fix:** Use an alternative payment method if you exceed $8,000 USD in monthly fees. [31]
- **Cannot create OAuth application** (costs hours) `Create OAuth application button is not shown` Missing the required 'OAuth applications create' permission. **Fix:** Request the 'OAuth applications create' permission from your organization or account owner. [14]

## Twilio also asks for this

These conditions stand on the same pages, but no step above covers them. Check which ones apply to you.

- You must have the Delete permission for organization authorized apps to revoke access to third-party applications. [32]
- Customers using specific services or third-party products must check the legal terms page for additional country-specific or service-specific requirements. [33]
- For Redirect URL enter an identity provider URL where Twilio should redirect the user after they authorize your app. [23]
- When rotating a secret, you can set a grace period between 0 and 30 days during which the old secret remains valid. [34]

26 more conditions are about other products: Segment, Segment SDK plugin, Twilio Verify API, Verify and others. They stand with the other facts further down.

## Choices you cannot undo

- Deleting an Authorization Code OAuth app immediately revokes its access and invalidates all active access tokens. [35][36]
- The client secret is shown only once, on the Credentials step. [7]

## Rules for AI products

- Do not use AI/ML features for automated decisions that carry significant or legal consequences for individuals. [37]
- Do not input personal, confidential, or sensitive data into AI/ML features where prohibited by documentation. [38]
- Your AI/ML content will not be used for other Twilio AI/ML features or models you do not use, without your separate written agreement. (Written about another product: AI/ML features.) [39]
- Third-party providers will not use your AI/ML content to train their underlying base models, without your separate written agreement. (Written about another product: AI/ML features.) [40]
- Your server-side app can join a Video Group Room as a participant and work with decoded audio and video frames, so you can run AI and media processing such as transcription, computer vision, or compliance monitoring on your own infrastructure. (Written about another product: Twilio Video Media SDK for Node.js.) [41]
- You acknowledge the third-party providers that Twilio uses to power AI/ML features and agree to their acceptable use terms. (Written about another product: AI/ML features.) [42]

## Rules for the data you read

- You should independently verify information from the product recommendation tool before use. (Written about another product: product recommendation tool.) [43]

## Other routes, and why they are not the main one

- US Short code requires a separate, lengthy carrier review process before being live. [44][45][46]
- Segment Developer Center requires a waitlist and partner verification to publish integrations. [47][48][49]

## What we could not confirm

- **Sources disagree.** OAuth creation wizard limits. Application names are required and must be at most 32 characters long. [25] Application descriptions are optional and limited to 140 characters. [50]
- Who can connect to the app before it is reviewed or published: only its owner, the owner's own team or organisation, testers added by hand, or anyone. We found no clear answer. These sentences come close: "When provided, Verify requests a device risk evaluation before sending the verification and returns its outcome in \`risk_response\`." [www.twilio.com](<https://www.twilio.com/docs/verify/api/programmable-rate-limits.md>); "This helps prevent typos or other unverified information from being connected to a user account." [www.twilio.com](<https://www.twilio.com/docs/verify/developer-best-practices.md>)

## Other facts from the same pages

**How users connect**

- Organization-level APIs only support OAuth 2.0; API keys and Auth Tokens are not supported. [51]
- Twilio supports both Client Credentials and Authorization Code OAuth 2.0 grant types. [52]
- Applications using the Client Credentials grant type authenticate using only their Client ID and Client Secret. [53]
- The OAuth App resource only supports account OAuth apps that use the Client Credentials grant type. [54]
- Segment recommends building a 1-click enablement for your tool using OAuth and the Segment Public API. [55]
- Accessing the Service Rate Limits API uses HTTP Basic authentication with a Twilio API Key and API Secret. [56]

**Creating the app**

- You can create OAuth apps at either the account level or the organization level in Twilio. [57]
- Create an Authorization Code OAuth app to generate a Client ID, Client Secret, and Authorization URL. [58]
- You can create an OAuth app by sending a POST request to https://iam.twilio.com/v1/Account/OAuthApps. [59]
- An application image must be a raster image no larger than 3 MB. [60]
- Sign in to the Twilio Console, click Admin in the top-right corner to open the Admin Center, go to Applications > OAuth apps, and click Create OAuth app. [61]
- You must submit your app for review. [62]
- You can create a service with the API or in the Console. [63]

**What you need first**

- You must have the OAuth applications update permission to edit scopes. [64]
- An account role that allows you to update OAuth applications is required to edit the application settings. [65]
- You must use a company email address and answer all survey questions to expedite your approval. [66]
- You must provide the Segment Dev Center team with a test account to test your integration. [67]
- You must complete the application for pre-registration of sender IDs if sending OTPs to countries that require it. [68]
- You must wait until information is verified to store it in your database, or use a "verified" flag. [69]
- You must store phone numbers in E.164 format and separate country code and phone number fields. [70]
- Developers should check the guide on Using Verify Service Rate Limits to Protect Your Application before using the API. [71]
- Developers using a trial account must register specific phone numbers in the Console to send test messages during trial mode. [72]
- You must request access via the Developer Center Partner page during sign-up. [73]
- If you already have an account, you can log in and navigate to the request access to developer center page. [74]
- You must create a Segment account and request access for the Dev Center. [75]
- Destination Partners with access to the Developer Center are required to implement and document support for this federated user deletion. [76]
- Using Verify with Twilio SendGrid requires the following configurations. [77]
- To include the Verify code in your email template, use at least one of the following three variables. [78]
- Creating a Verify email integration requires a template ID. [79]
- address must be verified in Twilio SendGrid. [80]

**Permissions**

- You can review and adjust the OAuth scopes granted to your application so it has only the API access it needs. [81]
- An account OAuth app can have up to 100 permissions in policy.allow. [82]
- For Scopes and Permissions, select all managed-users scopes. [83]

**Who can connect before a review**

- Your Segment account acts as a sandbox account to test your destination before full approval. [84]

**Limits before a review**

- During trial mode, Verify is restricted to sending messages only to phone numbers that are registered in the Console as verified recipients. [85]

**What makes a review necessary**

- Verify Automatic SMS Fallback is currently in the Pilot maturity stage, please contact sales to request access to this feature. [86]

**Who may apply**

- Twilio Conversations, Redaction Configuration, Video Media SDK, and Salesforce Service Cloud Voice are now HIPAA Eligible for use in applications handling protected health information under HIPAA. [87]
- Twilio will use good faith efforts to get your short code approved provided the campaign does not violate Twilio’s Acceptable Use Policy. [88]
- The following Twilio products are now eligible for use in applications that handle protected health information (PHI) under the Health Insurance Portability and Accountability Act (HIPAA). [89]
- To send messages to any recipient, you must upgrade your account and add an approved Primary Compliance Profile. [90]
- RCS only works on compatible devices and a limited set of countries. [91]

**What the review asks for**

- Twilio reviews and helps refine your application for 1-2 weeks before it is submitted to carriers. [92]
- You may submit your app for approval once components are built, docs are written, and metadata is filled. [93]
- Metadata regarding your company, service, and integration is required before Segment can publish your app. [94]
- You must click "Submit for Review" to submit your application. [95]
- As with all partner contributions, only those which follow the Segment Spec will be approved. [96]
- Before reviewing, Segment needs to see a full suite of cross-device tests. [97]

**How long it takes**

- Approval for access to the Developer Center takes approximately 1 business day. [98]

**Why apps are turned away**

- Carriers may reject or delay approval for campaigns deemed to be competitive, such as offering competitive communications services. [99]

**What it costs**

- OAuth apps are available to all accounts at no additional cost. [100]
- Carriers require payment as soon as they begin the review process, within 1-2 weeks before the short code is live. [101]

**Errors**

- Saving an application with no scopes selected will result in the error message 'Please enter at least one permission.' and the change will not occur. [102]
- If an update fails, the system displays 'Failed to update OAuth scopes. Please try again.' and the stored permissions remain unchanged. [103]
- If the page cannot be loaded, it displays 'Unable to load Access settings'. [104]
- Values outside the 1 minute to 30 days range for token expiration are rejected with the error 'Token expiration time must be between 1 minute and 30 days'. [105]
- Saving with no permissions selected results in the error 'You must select at least one permission'. [106]
- Values outside that range are rejected with Token expiration time must be between 1 minute and 30 days. [107]
- If your credentials are compromised, Twilio recommends deleting the OAuth app immediately. [108]
- If the number of verification requests for a given key exceeds the Max value within the configured Interval, the API returns HTTP 429 Too Many Requests and error code 60203. [109]
- Twilio shows the Client Secret only once. [110]
- You can throw an InvalidEventPayload error if company is required. [111]

**How long a connection lasts**

- Access tokens are valid for the configured Token expiration time, which ranges from 1 minute to 30 days. [112]
- Token expiration must be set between 1 minute and 30 days. [113]
- If the application has no stored expiration, the token expiration defaults to 1 hour. [114]
- Standard API Key has a long-lived token lifetime that lasts until revoked. [115]
- OAuth 2.0 features short-lived access tokens, as brief as one minute. [116]
- Changes will reduce maximum certificate lifespans to 47 days by 2029. [117]
- Generated tokens are valid for 10 minutes, and the timeout cannot be changed for your application. [118]
- The authorization code expires after five minutes. [119]
- The access token is a JSON Web Token (JWT) that expires after one hour. [120]

**Request limits**

- The provider suggests limiting verifications to 1 request every 30 seconds per phone number. [121]
- The Verify API supports token lengths between 4 and 10 digits. [122]

## Sources

Quotes are the page's own words, without its formatting. A link opens the page at the quote in browsers that support it.

- [1] Twilio says: "1\. Log in to Twilio Console and go to Settings > Account settings > OAuth applications. 2. Click Create an OAuth app." From [Account-level OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps#:~:text=1.%20Log%20in%20to%20Twilio,Click%20Create%20an%20OAuth%20app.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [2] Twilio says: "An account can hold up to 25 OAuth applications." From [How do I view the OAuth applications on my account? - Twilio Support](<https://support.twilio.com/hc/en-us/articles/55716330405531-How-do-I-view-the-OAuth-applications-on-my-account#:~:text=An%20account%20can%20hold%20up%20to%2025%20OAuth%20applications.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [3] Twilio says: "Users with the Owner, Administrator, Developer or Account API Access Admin role can access account-level OAuth apps." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=Users%20with%20the%20Owner%2C%20Administrator%2C,can%20access%20account%2Dlevel%20OAuth%20apps.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [4] Twilio says: "This feature is supported only in the US1 region." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=This%20feature%20is%20supported%20only%20in%20the%20US1%20region.>) on twilio.com, read 23 December 2026.
- [5] Twilio says: "Start for free" From [Ahoy! Welcome to the Developer Hub](<https://www.twilio.com/en-us/developers/user-authentication-verification.md#:~:text=Start%20for%20free>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [6] Twilio says: "The client secret is shown only once, at creation. If you lose it you must rotate the secret to get a new one." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=The%20client%20secret%20is%20shown,to%20get%20a%20new%20one.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [7] Twilio says: "The client secret is shown only once, on the Credentials step." From [55716315089179 How do I create an OAuth application for machine to machine access](<https://support.twilio.com/hc/en-us/articles/55716315089179-How-do-I-create-an-OAuth-application-for-machine-to-machine-access#:~:text=The%20client%20secret%20is%20shown,once%2C%20on%20the%20Credentials%20step.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page.
- [8] Twilio says: "Log in to Twilio Console and navigate to Settings > Organization settings > Organization API access. 2. Click Create OAuth application." From [Organization OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/org-oauth-apps.md#:~:text=Log%20in%20to%20Twilio%20Console,2.%20Click%20Create%20OAuth%20application.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [9] Twilio says: "The OAuth applications tab covers the applications you create yourself for organization API access." From [55716067705371 How do I review and revoke apps authorized to access my organization](<https://support.twilio.com/hc/en-us/articles/55716067705371-How-do-I-review-and-revoke-apps-authorized-to-access-my-organization#:~:text=The%20OAuth%20applications%20tab%20covers,yourself%20for%20organization%20API%20access.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [10] Twilio says: "Users with the Organization Owner or Organization Admin role will be able to access Organization OAuth apps." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=Users%20with%20the%20Organization%20Owner,to%20access%20Organization%20OAuth%20apps.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [11] Twilio says: "You must be an Organization Owner or Organization Admin to create and authorize OAuth applications." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=You%20must%20be%20an%20Organization,create%20and%20authorize%20OAuth%20applications.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [12] Twilio says: "Because the user must authenticate and consent, this grant offers stronger security than Client Credentials." From [OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/overview.md#:~:text=Because%20the%20user%20must%20authenticate,stronger%20security%20than%20Client%20Credentials.>) on twilio.com, read 23 December 2026.
- [13] Twilio says: "OAuth 2.0 — Recommended for new integrations" From [Secure authentication](<https://www.twilio.com/docs/usage/api-security-reference-guide/secure-auth#:~:text=OAuth%202.0%20%E2%80%94%20Recommended%20for%20new%20integrations>) on twilio.com, read 23 December 2026.
- [14] Twilio says: "OAuth applications create permission. Without it, the Create OAuth application button is not shown." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=OAuth%20applications%20create%20permission.%20Without,application%20button%20is%20not%20shown.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [15] Twilio says: "You can have up to 25 OAuth applications at once. Beyond that you must delete an application before creating a new one." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=You%20can%20have%20up%20to,before%20creating%20a%20new%20one.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [16] Twilio says: "Create an OAuth app in the Twilio Console. Twilio generates a Client ID and Client Secret." From [OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/overview.md#:~:text=Create%20an%20OAuth%20app%20in,Client%20ID%20and%20Client%20Secret.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [17] Twilio says: "Enter the Token expiration time which can be between 1 min and 30 days. It is defaulted to 1 hr." From [Account-level OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps#:~:text=Enter%20the%20Token%20expiration%20time,is%20defaulted%20to%201%20hr.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [18] Twilio says: "An OAuth app has a limit of 100 scopes/permissions that can be associated with it." From [Account-level OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps#:~:text=An%20OAuth%20app%20has%20a,can%20be%20associated%20with%20it.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [19] Twilio says: "Finish stays blocked until you confirm you have saved it, the form reports "Acknowledgement is required to continue"." From [55716315089179 How do I create an OAuth application for machine to machine access](<https://support.twilio.com/hc/en-us/articles/55716315089179-How-do-I-create-an-OAuth-application-for-machine-to-machine-access#:~:text=Finish%20stays%20blocked%20until%20you,%22Acknowledgement%20is%20required%20to%20continue%22.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [20] Twilio says: "Token expiration must be between 1 minute and 30 days." From [55716315089179 How do I create an OAuth application for machine to machine access](<https://support.twilio.com/hc/en-us/articles/55716315089179-How-do-I-create-an-OAuth-application-for-machine-to-machine-access#:~:text=Token%20expiration%20must%20be%20between%201%20minute%20and%2030%20days.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [21] Twilio says: "You must select at least one permission. Otherwise the wizard shows "Please select at least one permission"." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=You%20must%20select%20at%20least,select%20at%20least%20one%20permission%22.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [22] Twilio says: "Every Redirect URL must be a valid URL. If one is not, the wizard shows "One or more Redirect URLs are not valid. Please check and try again."" From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=Every%20Redirect%20URL%20must%20be,Please%20check%20and%20try%20again.%22>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [23] Twilio says: "For Redirect URL enter an identity provider URL where Twilio should redirect the user after they authorize your app." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=For%20Redirect%20URL%20enter%20an,after%20they%20authorize%20your%20app.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [24] Twilio says: "For Authorization code also complete Company name (required, at most 64 characters), optionally Image for the application, Homepage URL, Terms of service URL, and Redirect URLs (required, separate multiple entries with commas)." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=For%20Authorization%20code%20also%20complete,separate%20multiple%20entries%20with%20commas).>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [25] Twilio says: "Application name, required, at most 32 characters." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=Application%20name%2C%20required%2C%20at%20most%2032%20characters.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [26] Twilio says: "The authorization page doesn't support SSO login. Use an organization admin user whose SSO is deactivated." From [Organization OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/org-oauth-apps.md#:~:text=The%20authorization%20page%20doesn't%20support,user%20whose%20SSO%20is%20deactivated.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [27] Twilio says: "The authorization code expires after five minutes." From [Organization OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/org-oauth-apps.md#:~:text=The%20authorization%20code%20expires%20after%20five%20minutes.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [28] Twilio says: "Account-level OAuth apps only support the Client Credentials grant type." From [Account-level OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps#:~:text=Account%2Dlevel%20OAuth%20apps%20only%20support%20the%20Client%20Credentials%20grant%20type.>) on twilio.com, read 23 December 2026.
- [29] Twilio says: "To verify that you granted the requester permission to your account resources, Twilio requires authentication on every API request." From [Secure authentication](<https://www.twilio.com/docs/usage/api-security-reference-guide/secure-auth#:~:text=To%20verify%20that%20you%20granted,authentication%20on%20every%20API%20request.>) on twilio.com, read 23 December 2026.
- [30] Twilio says: "Customer is responsible for determining whether the Services offer appropriate safeguards for Customer’s use of the Services, including, but not limited to, any safeguards required by applicable law or regulation, prior to transmitting or processing, or prior to permitting End Users to transmit or process, any data or communications via the Services." From [Twilio Acceptable Use Policy](<https://www.twilio.com/en-us/legal/aup#:~:text=Customer%20is%20responsible%20for%20determining,or%20communications%20via%20the%20Services.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [31] Twilio says: "We added that payment by credit card is not an accepted form of payment once you exceed $8,000 USD in fees (or the local currency equivalent, as applicable) in a single month." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=We%20added%20that%20payment%20by,applicable)%20in%20a%20single%20month.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [32] Twilio says: "Delete permission for organization authorized apps to revoke access. Without it, the Revoke action appears as plain text rather than a link." From [55716067705371 How do I review and revoke apps authorized to access my organization](<https://support.twilio.com/hc/en-us/articles/55716067705371-How-do-I-review-and-revoke-apps-authorized-to-access-my-organization#:~:text=Delete%20permission%20for%20organization%20authorized,text%20rather%20than%20a%20link.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [33] Twilio says: "Additional requirements for specific (a) Services, including any country specific requirements, and (b) products and services that are purchased from Twilio, but provided, or otherwise made available, by a third party are, in either case, set forth at https://www.twilio.com/legal/service-country-specific-terms" From [Twilio Acceptable Use Policy](<https://www.twilio.com/en-us/legal/aup#:~:text=Additional%20requirements%20for%20specific%20(a),case%2C%20set%20forth%20at%20https%3A%2F%2Fwww.twilio.com%2Flegal%2Fservice%2Dcountry%2Dspecific%2Dterms>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [34] Twilio says: "enter the Grace period (the time the old secret remains valid, between 0 and 30 days) and click Yes, rotate secret. If set to 0, the old secret becomes invalid immediately." From [Account-level OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps#:~:text=enter%20the%20Grace%20period%20(the,old%20secret%20becomes%20invalid%20immediately.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [35] Twilio says: "When you delete an Authorization Code OAuth app, its access is revoked immediately and any active access tokens become invalid." From [Organization OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/org-oauth-apps.md#:~:text=When%20you%20delete%20an%20Authorization,active%20access%20tokens%20become%20invalid.>) on twilio.com, read 23 December 2026.
- [36] Twilio says: "After deletion, you can't generate access tokens with the OAuth app's credentials." From [REST API: OAuth App resource](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps-resource.md#:~:text=After%20deletion%2C%20you%20can't%20generate,with%20the%20OAuth%20app's%20credentials.>) on twilio.com, read 23 December 2026.
- [37] Twilio says: "You may not use any AI/ML features for automated decisions that could have significant or legal consequences for individuals, or for activities classified as high-risk or prohibited under applicable law or regulation." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=You%20may%20not%20use%20any,under%20applicable%20law%20or%20regulation.>) on twilio.com, read 23 December 2026.
- [38] Twilio says: "You will not input personal, confidential, or sensitive data into AI/ML features where prohibited by our product documentation or by a notice in your Twilio account." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=You%20will%20not%20input%20personal%2C,notice%20in%20your%20Twilio%20account.>) on twilio.com, read 23 December 2026.
- [39] Twilio says: "Your AI/ML content will not be used for other Twilio AI/ML features or models you do not use, without your separate written agreement." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=Your%20AI%2FML%20content%20will%20not,without%20your%20separate%20written%20agreement.>) on twilio.com, read 23 December 2026.
- [40] Twilio says: "These third-party providers will not use your AI/ML content to train their underlying base models, without your separate written agreement." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=These%20third%2Dparty%20providers%20will%20not,without%20your%20separate%20written%20agreement.>) on twilio.com, read 23 December 2026.
- [41] Twilio says: "Your server-side app can join a Video Group Room as a participant and work with decoded audio and video frames, so you can run AI and media processing such as transcription, computer vision, or compliance monitoring on your own infrastructure, without the overhead of a headless browser." From [Twilio Product Changelog and Announcements](<https://www.twilio.com/en-us/changelog#:~:text=Your%20server%2Dside%20app%20can%20join,overhead%20of%20a%20headless%20browser.>) on twilio.com, read 23 December 2026.
- [42] Twilio says: "You acknowledge the third-party providers (such as OpenAI or Anthropic) that Twilio uses to power AI/ML features (see Exhibit A) and agree to their acceptable use terms." From [Updates to Twilio's Legal Terms & Conditions](<https://www.twilio.com/legal/online-terms-updates#:~:text=You%20acknowledge%20the%20third%2Dparty%20providers,to%20their%20acceptable%20use%20terms.>) on twilio.com, read 23 December 2026.
- [43] Twilio says: "You should independently verify this information before use." From [Ahoy! Welcome to the Developer Hub](<https://www.twilio.com/en-us/developers/user-authentication-verification.md#:~:text=You%20should%20independently%20verify%20this%20information%20before%20use.>) on twilio.com, read 23 December 2026.
- [44] Twilio says: "A short code must be reviewed by all supported wireless carriers before it can send and receive SMS and MMS messages." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=A%20short%20code%20must%20be,receive%20SMS%20and%20MMS%20messages.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [45] Twilio says: "The standard timeline for the short code carrier approval process is between 6 – 10 weeks from the time that you make your initial payment to when the short code is live on major carriers, but in some cases can take longer." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=The%20standard%20timeline%20for%20the,some%20cases%20can%20take%20longer.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [46] Twilio says: "Mobile Carriers review process (6-10 weeks on average):" From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=Mobile%20Carriers%20review%20process%20(6%2D10%20weeks%20on%20average)%3A>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [47] Twilio says: "The Developer Center is not accepting new components." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=The%20Developer%20Center%20is%20not%20accepting%20new%20components.>) on twilio.com, read 23 December 2026.
- [48] Twilio says: "To join the waitlist, submit your information." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=To%20join%20the%20waitlist%2C%20submit%20your%20information.>) on twilio.com, read 23 December 2026.
- [49] Twilio says: "Segment reviews partner companies before gaining access. We will verify that you: Represent a legitimate company Have use cases that align with the Segment platform Have a service that can integrate with Segment Are not a Segment customer or security researcher" From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Segment%20reviews%20partner%20companies%20before,Segment%20customer%20or%20security%20researcher>) on twilio.com, read 23 December 2026.
- [50] Twilio says: "Application description, optional, at most 140 characters." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=Application%20description%2C%20optional%2C%20at%20most%20140%20characters.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [51] Twilio says: "Twilio's organization-level APIs only support OAuth 2.0. API keys and Auth Tokens are not supported." From [Organization OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/org-oauth-apps.md#:~:text=Twilio's%20organization%2Dlevel%20APIs%20only%20support,Auth%20Tokens%20are%20not%20supported.>) on twilio.com, read 23 December 2026.
- [52] Twilio says: "Twilio supports two OAuth 2.0 grant types: Client Credentials and Authorization Code. Choose the one that fits how your application accesses Twilio APIs." From [OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/overview.md#:~:text=Twilio%20supports%20two%20OAuth%202.0,your%20application%20accesses%20Twilio%20APIs.>) on twilio.com, read 23 December 2026.
- [53] Twilio says: "The application authenticates using only its Client ID and Client Secret." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=The%20application%20authenticates%20using%20only,Client%20ID%20and%20Client%20Secret.>) on twilio.com, read 23 December 2026.
- [54] Twilio says: "The OAuth App resource only supports account OAuth apps that use the Client Credentials grant type." From [REST API: OAuth App resource](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps-resource.md#:~:text=The%20OAuth%20App%20resource%20only,the%20Client%20Credentials%20grant%20type.>) on twilio.com, read 23 December 2026.
- [55] Twilio says: "Segment recommends you to build a 1-click enablement of your tool with OAuth and the Segment Public API." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Segment%20recommends%20you%20to%20build,and%20the%20Segment%20Public%20API.>) on twilio.com, read 23 December 2026.
- [56] Twilio says: "curl -X POST "https://verify.twilio.com/v2/Services/VAaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/RateLimits" \\ data-urlencode "UniqueName=end_user_ip_address" \\ data-urlencode "Description=Limit on end user IP Address" \\ u $TWILIO_API_KEY:$TWILIO_API_SECRET" From [Service Rate Limits](<https://www.twilio.com/docs/verify/api/service-rate-limits#:~:text=curl%20%2DX%20POST%20%22https%3A%2F%2Fverify.twilio.com%2Fv2%2FServices%2FVAaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa%2FRateLimits%22%20%5C,IP%20Address%22%20%5C%20u%20%24TWILIO_API_KEY%3A%24TWILIO_API_SECRET>) on twilio.com, read 23 December 2026.
- [57] Twilio says: "OAuth apps can be created at both the account level and the organization level. See the links below to learn more about each" From [OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/overview.md#:~:text=OAuth%20apps%20can%20be%20created,to%20learn%20more%20about%20each>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [58] Twilio says: "Create an OAuth app with type Authorization Code to generate a Client ID, Client Secret, and Authorization URL." From [OAuth apps](<https://www.twilio.com/docs/iam/oauth-apps/overview.md#:~:text=Create%20an%20OAuth%20app%20with,Client%20Secret%2C%20and%20Authorization%20URL.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [59] Twilio says: "POST https://iam.twilio.com/v1/Account/OAuthApps" From [REST API: OAuth App resource](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps-resource.md#:~:text=POST%20https%3A%2F%2Fiam.twilio.com%2Fv1%2FAccount%2FOAuthApps>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [60] Twilio says: "An application image must be a raster image no larger than 3 MB." From [55716058994971 How do I create an OAuth application for organization API access](<https://support.twilio.com/hc/en-us/articles/55716058994971-How-do-I-create-an-OAuth-application-for-organization-API-access#:~:text=An%20application%20image%20must%20be,no%20larger%20than%203%20MB.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [61] Twilio says: "1\. Sign in to the Twilio Console. 2. Click Admin in the top-right corner to open the Admin Center. 3. Go to Applications > OAuth apps. 4. Click Create OAuth app." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=1.%20Sign%20in%20to%20the,4.%20Click%20Create%20OAuth%20app.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [62] Twilio says: "Submit your App for review." From [Building a Subscription Function](<https://www.twilio.com/docs/segment/partners/subscriptions/build-functions#:~:text=Submit%20your%20App%20for%20review.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [63] Twilio says: "You can create a service with the API or in the Console." From [Services](<https://www.twilio.com/docs/verify/api/service#:~:text=You%20can%20create%20a%20service,API%20or%20in%20the%20Console.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [64] Twilio says: "OAuth applications update permission. Without it, the permissions are shown read-only and the Edit action is not available." From [55716127755291 How do I change the permissions of an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716127755291-How-do-I-change-the-permissions-of-an-OAuth-application#:~:text=OAuth%20applications%20update%20permission.%20Without,Edit%20action%20is%20not%20available.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [65] Twilio says: "An account role that allows you to update OAuth applications. Without it, the fields stay read-only and no Edit action is shown." From [55716309415195 How do I change the permissions and token expiration for an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716309415195-How-do-I-change-the-permissions-and-token-expiration-for-an-OAuth-application#:~:text=An%20account%20role%20that%20allows,no%20Edit%20action%20is%20shown.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [66] Twilio says: "Make sure to sign up with your company email address and to answer all the survey questions to expedite approval." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Make%20sure%20to%20sign%20up,survey%20questions%20to%20expedite%20approval.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [67] Twilio says: "The Segment Dev Center team also needs an account to easily test your integration." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=The%20Segment%20Dev%20Center%20team,to%20easily%20test%20your%20integration.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [68] Twilio says: "If you're sending OTPs to countries that require pre-registration of sender IDs, you'll need to complete this application." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=If%20you're%20sending%20OTPs%20to,need%20to%20complete%20this%20application.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [69] Twilio says: "Wait until the information has been verified to store it in your database. Alternatively, add a "verified" flag." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=Wait%20until%20the%20information%20has,Alternatively%2C%20add%20a%20%22verified%22%20flag.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [70] Twilio says: "Building international support for telephone numbers includes separating country code and phone number input fields in your form fields and storing phone numbers in the standard E.164 format." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=Building%20international%20support%20for%20telephone,in%20the%20standard%20E.164%20format.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [71] Twilio says: "If you are just getting started with Rate Limits in Verify we recommend checking out our guide on Using Verify Service Rate Limits to Protect Your Application before diving into the API." From [Service Rate Limits](<https://www.twilio.com/docs/verify/api/service-rate-limits#:~:text=If%20you%20are%20just%20getting,before%20diving%20into%20the%20API.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [72] Twilio says: "During trial mode, you can send test messages only to verified recipients — phone numbers that you register in the Console." From [Verify Quickstarts](<https://www.twilio.com/docs/verify/quickstarts#:~:text=During%20trial%20mode%2C%20you%20can,you%20register%20in%20the%20Console.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [73] Twilio says: "Start on the Developer Center Partner page to request access during sign-up." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Start%20on%20the%20Developer%20Center,to%20request%20access%20during%20sign%2Dup.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [74] Twilio says: "If you already have an account you can log in and go to the request access to developer center page." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=If%20you%20already%20have%20an,access%20to%20developer%20center%20page.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [75] Twilio says: "Create Segment account and request access for Dev Center (link)" From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Create%20Segment%20account%20and%20request%20access%20for%20Dev%20Center%20(link)>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [76] Twilio says: "Destination Partners with access to the Developer Center are required to implement and document support for this federated user deletion." From [Building a Subscription Function](<https://www.twilio.com/docs/segment/partners/subscriptions/build-functions#:~:text=Destination%20Partners%20with%20access%20to,for%20this%20federated%20user%20deletion.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [77] Twilio says: "Using Verify with Twilio SendGrid requires the following configurations." From [Send Email Verifications with Verify and Twilio SendGrid](<https://www.twilio.com/docs/verify/email#:~:text=Using%20Verify%20with%20Twilio%20SendGrid%20requires%20the%20following%20configurations.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [78] Twilio says: "To include the Verify code in your email template, use at least one of the following three variables." From [Send Email Verifications with Verify and Twilio SendGrid](<https://www.twilio.com/docs/verify/email#:~:text=To%20include%20the%20Verify%20code,of%20the%20following%20three%20variables.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [79] Twilio says: "Creating a Verify email integration requires a template ID." From [Send Email Verifications with Verify and Twilio SendGrid](<https://www.twilio.com/docs/verify/email#:~:text=Creating%20a%20Verify%20email%20integration%20requires%20a%20template%20ID.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [80] Twilio says: "address must be verified in Twilio SendGrid." From [Send Email Verifications with Verify and Twilio SendGrid](<https://www.twilio.com/docs/verify/email#:~:text=address%20must%20be%20verified%20in%20Twilio%20SendGrid.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [81] Twilio says: "This article explains how to review and adjust the OAuth scopes granted to one of your organization's OAuth applications, so it has only the API access it actually needs." From [55716127755291 How do I change the permissions of an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716127755291-How-do-I-change-the-permissions-of-an-OAuth-application#:~:text=This%20article%20explains%20how%20to,API%20access%20it%20actually%20needs.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [82] Twilio says: "An account OAuth app can have up to 100 permissions in policy.allow." From [REST API: OAuth App resource](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps-resource.md#:~:text=An%20account%20OAuth%20app%20can,to%20100%20permissions%20in%20policy.allow.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [83] Twilio says: "For Scopes and Permissions, select all managed-users scopes." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=For%20Scopes%20and%20Permissions%2C%20select%20all%20managed%2Dusers%20scopes.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [84] Twilio says: "Your Segment account doubles as a sandbox account to test your destination while you are still in a private "building" state." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Your%20Segment%20account%20doubles%20as,in%20a%20private%20%22building%22%20state.>) on twilio.com, read 23 December 2026.
- [85] Twilio says: "During trial mode, you can send test messages only to verified recipients — phone numbers that you register in the Console." From [Verify Quickstarts](<https://www.twilio.com/docs/verify/quickstarts#:~:text=During%20trial%20mode%2C%20you%20can,you%20register%20in%20the%20Console.>) on twilio.com, read 23 December 2026.
- [86] Twilio says: "Verify Automatic SMS Fallback is currently in the Pilot maturity stage, please contact sales to request access to this feature." From [Verification Channels](<https://www.twilio.com/docs/verify/authentication-channels#:~:text=Verify%20Automatic%20SMS%20Fallback%20is,request%20access%20to%20this%20feature.>) on twilio.com, read 23 December 2026.
- [87] Twilio says: "Twilio Conversations, Redaction Configuration, Video Media SDK, and Salesforce Service Cloud Voice are now HIPAA Eligible" From [Twilio Product Changelog and Announcements](<https://www.twilio.com/en-us/changelog#:~:text=Twilio%20Conversations%2C%20Redaction%20Configuration%2C%20Video,Voice%20are%20now%20HIPAA%20Eligible>) on twilio.com, read 23 December 2026.
- [88] Twilio says: "Unless your campaign violates Twilio’s Acceptable Use Policy, Twilio will use good faith efforts to get your short code approved by the relevant carriers." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=Unless%20your%20campaign%20violates%20Twilio%E2%80%99s,approved%20by%20the%20relevant%20carriers.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [89] Twilio says: "The following Twilio products are now eligible for use in applications that handle protected health information (PHI) under the Health Insurance Portability and Accountability Act (HIPAA)." From [Twilio Product Changelog and Announcements](<https://www.twilio.com/en-us/changelog#:~:text=The%20following%20Twilio%20products%20are,Portability%20and%20Accountability%20Act%20(HIPAA).>) on twilio.com, read 23 December 2026.
- [90] Twilio says: "To send messages to any recipient, upgrade your account and add an approved Primary Compliance Profile." From [Verify Quickstarts](<https://www.twilio.com/docs/verify/quickstarts#:~:text=To%20send%20messages%20to%20any,an%20approved%20Primary%20Compliance%20Profile.>) on twilio.com, read 23 December 2026.
- [91] Twilio says: "RCS only works on compatible devices and a limited set of countries." From [Verification Channels](<https://www.twilio.com/docs/verify/authentication-channels#:~:text=RCS%20only%20works%20on%20compatible,a%20limited%20set%20of%20countries.>) on twilio.com, read 23 December 2026.
- [92] Twilio says: "Twilio Review Process (1-2 Weeks): Twilio reviews your application and helps you refine it before it can be submitted to carriers." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=Twilio%20Review%20Process%20(1%2D2%20Weeks)%3A,can%20be%20submitted%20to%20carriers.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [93] Twilio says: "Once you have built your components, written docs, and filled in all the required metadata, you can submit your app for approval." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Once%20you%20have%20built%20your,submit%20your%20app%20for%20approval.>) on twilio.com, read 23 December 2026.
- [94] Twilio says: "Before Segment can publish your app in the public catalog for all users to see (aka public beta), we need more metadata about your company, service and integration." From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Before%20Segment%20can%20publish%20your,your%20company%2C%20service%20and%20integration.>) on twilio.com, read 23 December 2026.
- [95] Twilio says: "Click "Submit for Review"" From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=Click%20%22Submit%20for%20Review%22>) on twilio.com, read 23 December 2026.
- [96] Twilio says: "As with all partner contributions, only those which follow the Segment Spec will be approved." From [Building a Plugin](<https://www.twilio.com/docs/segment/partners/plugins#:~:text=As%20with%20all%20partner%20contributions%2C,Segment%20Spec%20will%20be%20approved.>) on twilio.com, read 23 December 2026.
- [97] Twilio says: "Before reviewing, Segment needs to see a full suite of cross-device tests." From [Building a Plugin](<https://www.twilio.com/docs/segment/partners/plugins#:~:text=Before%20reviewing%2C%20Segment%20needs%20to,full%20suite%20of%20cross%2Ddevice%20tests.>) on twilio.com, read 23 December 2026.
- [98] Twilio says: "While waiting for approval (~1 business day), we encourage you to:" From [Public Beta Checklist](<https://www.twilio.com/docs/segment/partners/checklist#:~:text=While%20waiting%20for%20approval%20(~1,day)%2C%20we%20encourage%20you%20to%3A>) on twilio.com, read 23 December 2026.
- [99] Twilio says: "carriers may reject -- or significantly delay approval -- of short code campaigns that they deem to be competitive, such as offering or advertising competitive communications services." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=carriers%20may%20reject%20%2D%2D%20or,or%20advertising%20competitive%20communications%20services.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [100] Twilio says: "OAuth apps are available to all accounts at no additional cost." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=OAuth%20apps%20are%20available%20to,accounts%20at%20no%20additional%20cost.>) on twilio.com, read 23 December 2026.
- [101] Twilio says: "Carriers require payment as soon as they begin the review process. Therefore, you should expect your bill date to come within the next 1-2 weeks, before your short code is live." From [US Short code carrier approval process timeline - Twilio Support](<https://support.twilio.com/hc/en-us/articles/223134647-US-Short-code-carrier-approval-process-timeline#:~:text=Carriers%20require%20payment%20as%20soon,your%20short%20code%20is%20live.>) on support.twilio.com, read 23 December 2026. The copyright line on this page ends in 2021, so it may be out of date.
- [102] Twilio says: "Saving with none shows "Please enter at least one permission." and nothing is changed." From [55716127755291 How do I change the permissions of an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716127755291-How-do-I-change-the-permissions-of-an-OAuth-application#:~:text=Saving%20with%20none%20shows%20%22Please,permission.%22%20and%20nothing%20is%20changed.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [103] Twilio says: "If the update fails, "Failed to update OAuth scopes. Please try again." appears and the stored permissions are unchanged." From [55716127755291 How do I change the permissions of an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716127755291-How-do-I-change-the-permissions-of-an-OAuth-application#:~:text=If%20the%20update%20fails%2C%20%22Failed,the%20stored%20permissions%20are%20unchanged.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [104] Twilio says: "If the page cannot be loaded, it shows "Unable to load Access settings" and suggests reloading." From [55716127755291 How do I change the permissions of an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716127755291-How-do-I-change-the-permissions-of-an-OAuth-application#:~:text=If%20the%20page%20cannot%20be,Access%20settings%22%20and%20suggests%20reloading.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [105] Twilio says: "other values are rejected with "Token expiration time must be between 1 minute and 30 days"." From [55716309415195 How do I change the permissions and token expiration for an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716309415195-How-do-I-change-the-permissions-and-token-expiration-for-an-OAuth-application#:~:text=other%20values%20are%20rejected%20with,1%20minute%20and%2030%20days%22.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [106] Twilio says: "Saving with none reports "You must select at least one permission"." From [55716309415195 How do I change the permissions and token expiration for an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716309415195-How-do-I-change-the-permissions-and-token-expiration-for-an-OAuth-application#:~:text=Saving%20with%20none%20reports%20%22You,select%20at%20least%20one%20permission%22.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [107] Twilio says: "Values outside that range are rejected with "Token expiration time must be between 1 minute and 30 days"." From [55716315089179 How do I create an OAuth application for machine to machine access](<https://support.twilio.com/hc/en-us/articles/55716315089179-How-do-I-create-an-OAuth-application-for-machine-to-machine-access#:~:text=Values%20outside%20that%20range%20are,1%20minute%20and%2030%20days%22.>) on support.twilio.com, read 23 December 2026. Read from a search service's copy of the page. Relevance not checked by a second model.
- [108] Twilio says: "If your credentials are compromised, Twilio recommends deleting the OAuth app immediately." From [REST API: OAuth App resource](<https://www.twilio.com/docs/iam/oauth-apps/account-oauth-apps-resource.md#:~:text=If%20your%20credentials%20are%20compromised%2C,deleting%20the%20OAuth%20app%20immediately.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [109] Twilio says: "If the number of verification requests for a given key exceeds the Max value within the configured Interval, the API returns HTTP 429 (Too Many Requests) and error code 60203." From [Protect Your Verify Application with Service Rate Limits](<https://www.twilio.com/docs/verify/api/programmable-rate-limits.md#:~:text=If%20the%20number%20of%20verification,Requests)%20and%20error%20code%2060203.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [110] Twilio says: "Twilio shows the Client Secret only once." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=Twilio%20shows%20the%20Client%20Secret%20only%20once.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [111] Twilio says: "throw new InvalidEventPayload("company is required")" From [Building a Subscription Function](<https://www.twilio.com/docs/segment/partners/subscriptions/build-functions#:~:text=throw%20new%20InvalidEventPayload(%22company%20is%20required%22)>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [112] Twilio says: "Access tokens are valid for the Token expiration time configured on your OAuth app (between 1 minute and 30 days, defaulting to 1 hour)." From [OAuth apps FAQs](<https://www.twilio.com/docs/iam/oauth-apps/faqs.md#:~:text=Access%20tokens%20are%20valid%20for,days%2C%20defaulting%20to%201%20hour).>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [113] Twilio says: "Token expiration must be between 1 minute and 30 days; other values are rejected with "Token expiration time must be between 1 minute and 30 days"." From [55716309415195 How do I change the permissions and token expiration for an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716309415195-How-do-I-change-the-permissions-and-token-expiration-for-an-OAuth-application#:~:text=Token%20expiration%20must%20be%20between,1%20minute%20and%2030%20days%22.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [114] Twilio says: "If the application has no stored expiration, the fields fall back to the default of 1 hour." From [55716309415195 How do I change the permissions and token expiration for an OAuth application](<https://support.twilio.com/hc/en-us/articles/55716309415195-How-do-I-change-the-permissions-and-token-expiration-for-an-OAuth-application#:~:text=If%20the%20application%20has%20no,the%20default%20of%201%20hour.>) on support.twilio.com, read 23 December 2026. Relevance not checked by a second model. The copyright line on this page ends in 2021, so it may be out of date.
- [115] Twilio says: "| Standard API Key | Account-level access | Long-lived (until revoked) | Admin access, account management | Medium |" From [Secure authentication](<https://www.twilio.com/docs/usage/api-security-reference-guide/secure-auth#:~:text=%7C%20Standard%20API%20Key%20%7C,account%20management%20%7C%20Medium%20%7C>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [116] Twilio says: "Short-lived access tokens, as brief as one minute" From [Secure authentication](<https://www.twilio.com/docs/usage/api-security-reference-guide/secure-auth#:~:text=Short%2Dlived%20access%20tokens%2C%20as%20brief%20as%20one%20minute>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [117] Twilio says: "This change prepares Twilio for industry-wide changes that will reduce maximum certificate lifespans to 47 days by 2029." From [Twilio Product Changelog and Announcements](<https://www.twilio.com/en-us/changelog#:~:text=This%20change%20prepares%20Twilio%20for,to%2047%20days%20by%202029.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [118] Twilio says: "Once generated, tokens are valid for 10 minutes. We are unable to change the timeout for token validity for your application." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=Once%20generated%2C%20tokens%20are%20valid,token%20validity%20for%20your%20application.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [119] Twilio says: "The authorization code expires after five minutes." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=The%20authorization%20code%20expires%20after%20five%20minutes.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [120] Twilio says: "The access token is a JSON Web Token (JWT) that expires after one hour." From [Set up OAuth for SCIM](<https://www.twilio.com/docs/iam/scim/oauth-setup.md#:~:text=The%20access%20token%20is%20a,that%20expires%20after%20one%20hour.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [121] Twilio says: "We suggest limiting verifications to 1 request / 30 seconds per phone number with exponential backoff." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=We%20suggest%20limiting%20verifications%20to,phone%20number%20with%20exponential%20backoff.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
- [122] Twilio says: "The API supports token lengths between 4 and 10 digits with a default of 6 digits." From [Verification and two-factor authentication best practices](<https://www.twilio.com/docs/verify/developer-best-practices.md#:~:text=The%20API%20supports%20token%20lengths,a%20default%20of%206%20digits.>) on twilio.com, read 23 December 2026. Relevance not checked by a second model.
