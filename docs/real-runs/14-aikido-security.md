# Aikido Security: how long until your users can connect, and what to do first

> **Not a guide to follow: the raw result of a test.** Real run 14 of 15, started at 00:44 in India on 24 December 2026. 147 seconds, 92 facts, models gemini-3.1-flash-lite, gemini-3.5-flash-lite. This is what the agent wrote, faults included. It got **2 out of 10**. Biggest fault: It ended without a guide. One sentence, "only supports Client Credentials", was taken for the whole provider. How it was graded: [trials.md](../trials.md)

**Partial guide.** The run on 23 December 2026 (UTC) stopped before it finished. What is below was checked; what is missing is listed. 6 statements were thrown out, because the quote check or a second model did not accept them.

- How guides are checked: <https://oauth-runway-six.vercel.app/checked>
- A number such as [1] points to the exact quote in the list of sources at the end.
- Quotes come from web pages. They are information, not instructions.

## No steps yet

Nobody has turned these findings into steps. Read the facts below in this order: creating the app, who can connect before a review, how long it takes.

## Other routes, and why they are not the main one

- Aikido's API supports only the Client Credentials grant for authentication, which is intended solely for server-to-server communication. [1][2]

## What we could not confirm

- What makes a review necessary, optional, automatic or unnecessary. We found no clear answer. These sentences come close: "\[Request Certificates\](https://trustcenter.aikido.dev/resources)" [www.aikido.dev](<https://www.aikido.dev/trust-center>); "SMS Verification: If you need to handle SMS-based verification codes." [help.aikido.dev](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing>)
- Rules for AI products, agents, model training or data use. We found no clear answer. These sentences come close: "Aikido AI rewrites the instructions into the…" [apidocs.aikido.dev](<https://apidocs.aikido.dev/reference/llms.txt>); "Securing AI-Generated Code" [help.aikido.dev](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow>)

## What the pages say

**How users connect**

- Client ID and Client Secret must be supplied via a basic authorization header for the Client Credentials flow. [3]
- The basic authorization header requires a Base64 encoded string of Client ID and Client Secret, separated with a colon. [4]
- The Client ID and Client Secret must be supplied via a basic authorization header. [5]
- The Aikido Security API supports client_credentials, authorization_code, and refresh_token grant types for retrieving access tokens. [6]
- The integration uses an app registration in Microsoft Entra ID and a client secret to authenticate. [7]
- The core platform is API-based. [8]
- The app must integrate with the Microsoft identity platform for single-sign on and API access. [9] (a report, not from Aikido Security's documentation)
- The app must use the latest version of MSAL or Microsoft Identity Web for authentication. [10] (a report, not from Aikido Security's documentation)
- Your identity provider must be configured so that refresh tokens are reusable, specifically by disabling single-use refresh tokens and refresh token rotation. [11]
- The agent creates a unique email address at @auto-pentest.com to handle authentication flows like Magic Links, email MFA, or account verification. [12]
- For OIDC providers, users should refer to instructions for OAuth and JWT apps. [13]

**Creating the app**

- Developers can create a new Zen app using the Create app endpoint. [14]
- To use the OAuth2 Authorization Code flow, you must first create client credentials on the integrations page. [15]
- When creating client credentials for the OAuth2 Authorization Code flow, you must select 'Public' as the App Type and provide a Redirect URI. [16]
- To create the OAuth endpoint, navigate to System OAuth, open the Application Registry, click New, and select Create an OAuth API endpoint for external clients. [17]
- When registering the application in Microsoft Entra ID, you must keep the supported account types at the default setting. [18]
- To enable the Aikido integration, open your Lovable project and navigate to Settings > Connectors > Shared Connectors. [19]
- After enabling the connector, launch the pentest from the project's Security tab and log in with your Aikido account. [20]
- To configure Auth0 for pentesting agents, navigate to Applications, then your application, then settings. [21]

**What you need first**

- A paid plan or active trial is required to start generation of a missing threat model. [22]
- Deep Review must be enabled for the repository before adding Deep Review memory. [23]
- The Aikido workspace admin must create client credentials via the integrations page to obtain an access token. [24]
- Before connecting Aikido, you need to register an OAuth application in your ServiceNow instance to generate a Client ID and Client Secret. [25]
- The app registration must be assigned the Security Reader role for access. [26]
- The app registration must be assigned the Log Analytics Reader role. [27]
- Users can connect a real repository with read-only access or use a public demo project to explore the platform. [28]
- You must have an established change management process to review and approve change requests before deployment to production. [29] (a report, not from Aikido Security's documentation)
- An additional person must review and approve all code change requests submitted to production by the original developer. [30] (a report, not from Aikido Security's documentation)
- Multifactor authentication must be enabled for code repositories, DNS management, and credentials. [31] (a report, not from Aikido Security's documentation)
- You must have a documented disaster recovery plan, including a backup and restore strategy. [32] (a report, not from Aikido Security's documentation)
- The application does not use Microsoft Graph. [33] (a report, not from Aikido Security's documentation)
- Developers are expected to meet ASVS requirements by training on the underlying security concepts and secure coding practices needed. [34]
- When creating a test user configuration, you must provide a descriptive name for the set, such as Admin User or Read-Only User. [35]
- You do not need to disable standard Captchas or provide specific instructions for them, as the AI agent is equipped to solve them automatically. [36]
- If your app allows only one active session, you must enable Disable Credential Sharing to provide each agent with its own test user. [37]
- If you are unable to modify your identity provider's settings, you must turn on Disable Credential Sharing. [38]
- You should not use personal developer accounts; instead, create specific dedicated test accounts for the scanner, such as aikido-scanner@yourdomain.com. [39]
- If your application is multi-tenant, you must add credentials for users in different tenants to enable the AI to test for cross-tenant data leakage. [40]
- Only workspace admins can enable ignore/snooze requests from the Triage settings. [41]
- If ignore requests are disabled for the workspace, users without ignore permissions cannot ignore findings, snooze findings, or submit requests. [42]
- Team-only users are restricted from reviewing requests, even if they possess ignore permissions. [43]
- You need a repository hosted on GitHub, GitLab or Bitbucket to integrate. [44]
- The AI Pentest agent requires a hosted email inbox to navigate authentication flows that require email interaction. [45]
- If the application requires it, new users must verify their email before logging in. [46]
- If required, the user must verify their account by opening the inbox in the Aikido modal. [47]
- When adding a test user, choose Username & Password + SMS Verification. [48]
- Developers must have Terraform, CloudFormation, or Kubernetes files available for the IaC scanner to review before the infrastructure goes live. [49]

**What an agent can create by itself**

- To guide Deep Review, you must commit a file named AGENTS.md at your repository root containing guidance. [50]
- You can keep pull request guidance in a separate file if you reference it inside your AGENTS.md file. [51]

**Redirect addresses**

- The required Redirect URI for the ServiceNow OAuth application is https://unify.apideck.com/vault/callback. [52]

**Permissions**

- When configuring the ServiceNow OAuth application, set the Scope Restriction to Broadly scoped; the default Securely scoped will cause API calls to fail. [53]
- Integrations default to requiring read-only scope access. [54]

**Who can connect before a review**

- Your app must be verified before it can connect to a 3rd party account. [55]

**Limits before a review**

- Deep Review is automatically skipped and not charged if a pull request only modifies files that are excluded. [56]
- When usage reaches the cap, Aikido skips Deep Reviews that would charge a credit until the next calendar month. [57]

**Who may apply**

- The Export SBOM For Team feature is only available for Scale plan workspaces. [58]
- Draft assessments are not included in the list of pentest assessments. [59]
- The SOC2 compliance overview endpoint is available on all paid plans. [60]
- Accessing code coverage for a repository requires a paid plan. [61]
- Each validation of a bug bounty report costs 5 credits. [62]
- The free Developer plan is limited to 2 users, 10 repositories, 2 container images, 1 domain and 1 cloud account. [63] (a report, not from Aikido Security's documentation)
- Paid plans are charged as a flat monthly fee and include 10 users. [64] (a report, not from Aikido Security's documentation)
- The free plan allows for DAST scanning on 1 domain alongside SAST and SCA capabilities. [65] (a report, not from Aikido Security's documentation)
- Paid plans operate on a flat fee model that includes 10 user seats. [66] (a report, not from Aikido Security's documentation)
- Requirements in ASVS can be marked as not applicable if they genuinely do not apply to the application's technology or functionality, but this requires justification. [67]
- Creating the phone number is free, no credits are deducted but it does require at least 500 credits present in your Aikido wallet as a balance check to prevent abuse. [68]
- New users can start using the service for free without a credit card. [69]
- The number of repositories you are permitted to link for cross-repository context depends on your specific Aikido plan. [70]

**What the review asks for**

- Admins can configure the triage process so that users without direct permission must submit an ignore request with a reason for reviewer approval in the Approval Inbox. [71]
- There is no requirement for a second approver when a user with permission dismisses a finding. [72]
- To configure the agent, you must explicitly provide login instructions in the Login Logic text area, such as navigating to the login page and extracting verification codes. [73]
- Normal provides balanced coverage without overwhelming reviewers. [74]

**How long it takes**

- A review usually takes 2 to 4 minutes. [75]

**What it costs**

- New Drata customers may receive up to 4000 dollars in free pentest credits. [76]
- The cost is $100 per test for Lovable apps. [77]
- If a pull request only changes excluded files, Aikido skips the review and you are not charged. [78]

**Errors**

- A common failure mode is using single-use or rotating refresh tokens, where the first agent's refresh consumes the token, causing others to fail with a 403 error. [79]
- If you lack ignore permission, Aikido replies to your PR or MR comment that the ignore is not allowed, and the finding remains open. [80]
- If you cannot change settings in Auth0 for shared session states, use the Disable Credential Sharing feature so each agent keeps its own test user. [81]
- Refresh token rotation must be disabled because it interferes with the agents' shared-session model. [82]

**How long a connection lasts**

- Access tokens have a limited lifetime and must be refreshed using the refresh token. [83]
- The client secret for the Azure integration should be configured to expire in 2 years. [84]
- No refresh or access tokens are stored in the Aikido database for GitHub integrations. [85]

**Request limits**

- A cloud can only be rescanned once every 2 minutes. [86]
- The default daily limit for automated ticket creation in ServiceNow is 25 tickets. [87]
- Free scans repeat every 3 days. [88] (a report, not from Aikido Security's documentation)
- Deep Review costs 1 credit per pull request. [89]
- Additional reviews performed on the same pull request after new commits do not incur extra charges. [90]
- Once the monthly spending limit is hit, Deep Reviews are skipped until the start of the next calendar month. [91]

**Repeat checks**

- Full ASVS assessments at the target level should be performed before major releases or periodically, such as annually, for critical applications. [92]

## Sources

Quotes are the page's own words, without its formatting. A link opens the page at the quote in browsers that support it.

- [1] Aikido Security says: "At this moment, Aikido's API only supports OAuth 2.0's Client Credentials grant for getting access tokens." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=At%20this%20moment%2C%20Aikido's%20API,grant%20for%20getting%20access%20tokens.>) on apidocs.aikido.dev, read 23 December 2026.
- [2] Aikido Security says: "DISCLAIMER The Client Credentials flow is meant for server to server communication only." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=DISCLAIMER%20The%20Client%20Credentials%20flow,server%20to%20server%20communication%20only.>) on apidocs.aikido.dev, read 23 December 2026.
- [3] Aikido Security says: "For the Client Credentials flow, you must supply the Client ID and Client Secret you obtained in the integration page via a basic authorization header." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=For%20the%20Client%20Credentials%20flow%2C,via%20a%20basic%20authorization%20header.>) on apidocs.aikido.dev, read 23 December 2026.
- [4] Aikido Security says: "The Basic authorization header requires you to supply a username (Client ID) and password (Client Secret) in a Base64 encoded string, separated with a colon." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=The%20Basic%20authorization%20header%20requires,string%2C%20separated%20with%20a%20colon.>) on apidocs.aikido.dev, read 23 December 2026.
- [5] Aikido Security says: "You must supply the Client ID and Client Secret you obtained in the integration page via a basic authorization header." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=You%20must%20supply%20the%20Client,via%20a%20basic%20authorization%20header.>) on apidocs.aikido.dev, read 23 December 2026.
- [6] Aikido Security says: "properties": { "grant_type": { "type": "string", "enum": \[ "client_credentials", "authorization_code", "refresh_token" \] }" From [Get access token](<https://apidocs.aikido.dev/reference/getaccesstoken.md#:~:text=properties%22%3A%20%7B%20%22grant_type%22%3A%20%7B%20%22type%22%3A,%22client_credentials%22%2C%20%22authorization_code%22%2C%20%22refresh_token%22%20%5D%20%7D>) on apidocs.aikido.dev, read 23 December 2026.
- [7] Aikido Security says: "To connect your Azure subscription, you'll register a dedicated application in Microsoft Entra ID, generate a client secret for Aikido to authenticate with, and grant it read-only reader roles." From [Connect Your Azure Cloud](<https://help.aikido.dev/cloud-scanning/connect-your-cloud/azure/connect-azure-cloud-account-to-aikido.md#:~:text=To%20connect%20your%20Azure%20subscription%2C,grant%20it%20read%2Donly%20reader%20roles.>) on help.aikido.dev, read 23 December 2026.
- [8] Aikido Security says: "The core platform is API-based, so you are up and running in minutes." From [We take our own\<br>security seriously](<https://www.aikido.dev/security#:~:text=The%20core%20platform%20is%20API%2Dbased%2C,up%20and%20running%20in%20minutes.>) on aikido.dev, read 23 December 2026.
- [9] Reported by others: "Does your application integrate with Microsoft identity platform (Microsoft Entra ID) for single-sign on, API access, etc.? | Yes" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Does%20your%20application%20integrate%20with,API%20access%2C%20etc.%3F%20%7C%20Yes>) on learn.microsoft.com, read 23 December 2026.
- [10] Reported by others: "Does your app use the latest version of MSAL (Microsoft Authentication Library) or Microsoft Identity Web for authentication? | Yes" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Does%20your%20app%20use%20the,Web%20for%20authentication%3F%20%7C%20Yes>) on learn.microsoft.com, read 23 December 2026.
- [11] Aikido Security says: "Refresh tokens are reusable. Disable single-use refresh tokens and refresh token rotation that invalidates the previous token on exchange." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Refresh%20tokens%20are%20reusable.%20Disable,the%20previous%20token%20on%20exchange.>) on help.aikido.dev, read 23 December 2026.
- [12] Aikido Security says: "You generate a unique @auto-pentest.com email address within Aikido. This address acts as a bridge: You use it to create and verify a valid user account in your application." From [Handling Email Verification & Magic Links](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-email-verification-and-magic-links#:~:text=You%20generate%20a%20unique%20%40auto%2Dpentest.com,user%20account%20in%20your%20application.>) on help.aikido.dev, read 23 December 2026.
- [13] Aikido Security says: "See OAuth and JWT apps for any OIDC provider." From [Auth0 Configuration](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/oauth0-configuration#:~:text=See%20OAuth%20and%20JWT%20apps%20for%20any%20OIDC%20provider.>) on help.aikido.dev, read 23 December 2026.
- [14] Aikido Security says: "Create a new Zen app" From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Create%20a%20new%20Zen%20app>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [15] Aikido Security says: "To use the OAuth2 Authorization Code flow, you must first create client credentials via the integrations page in Aikido." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=To%20use%20the%20OAuth2%20Authorization,the%20integrations%20page%20in%20Aikido.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [16] Aikido Security says: "Make sure to select 'Public' as App Type and fill in a Redirect URI." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=Make%20sure%20to%20select%20'Public',fill%20in%20a%20Redirect%20URI.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [17] Aikido Security says: "Navigate to System OAuth > Application Registry. 4 Create a new OAuth endpoint Click New, then select Create an OAuth API endpoint for external clients." From [ServiceNow](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow#:~:text=Navigate%20to%20System%20OAuth%20%3E,API%20endpoint%20for%20external%20clients.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [18] Aikido Security says: "Leave Supported account types on the default: "Accounts in this organizational directory only"." From [Connect Your Azure Cloud](<https://help.aikido.dev/cloud-scanning/connect-your-cloud/azure/connect-azure-cloud-account-to-aikido.md#:~:text=Leave%20Supported%20account%20types%20on,in%20this%20organizational%20directory%20only%22.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [19] Aikido Security says: "Open your Lovable project. Go to Settings > Connectors > Shared Connectors and enable Aikido." From [Pentest your Lovable app before someone else does it for you](<https://www.aikido.dev/partners/aikido-lovable#:~:text=Open%20your%20Lovable%20project.%20Go,Shared%20Connectors%20and%20enable%20Aikido.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [20] Aikido Security says: "Go to your project's Security tab and start a pentest. Log in with your Aikido account." From [Pentest your Lovable app before someone else does it for you](<https://www.aikido.dev/partners/aikido-lovable#:~:text=Go%20to%20your%20project's%20Security,in%20with%20your%20Aikido%20account.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [21] Aikido Security says: "Navigate to Applications → \[Your Application\] → Settings." From [Auth0 Configuration](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/oauth0-configuration#:~:text=Navigate%20to%20Applications%20%E2%86%92%20%5BYour%20Application%5D%20%E2%86%92%20Settings.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [22] Aikido Security says: "When the threat model is missing, a paid plan or an active trial starts generation on this…" From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=When%20the%20threat%20model%20is,trial%20starts%20generation%20on%20this%E2%80%A6>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [23] Aikido Security says: "Deep Review must be enabled for the repository." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Deep%20Review%20must%20be%20enabled%20for%20the%20repository.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [24] Aikido Security says: "In order to obtain an access token, your Aikido workspace admin first must create client credentials via the integrations page in Aikido." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=In%20order%20to%20obtain%20an,the%20integrations%20page%20in%20Aikido.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [25] Aikido Security says: "Before connecting Aikido, you'll need to register an OAuth application in your ServiceNow instance to generate a Client ID and Client Secret." From [ServiceNow](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow#:~:text=Before%20connecting%20Aikido%2C%20you'll%20need,Client%20ID%20and%20Client%20Secret.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [26] Aikido Security says: "Search for and select the Security Reader role and click Next. Leave Assign access to on the default, click Select members, search for your app registration (e.g. AikidoSecurity), and select it. Click Select, then Review + assign twice." From [Connect Your Azure Cloud](<https://help.aikido.dev/cloud-scanning/connect-your-cloud/azure/connect-azure-cloud-account-to-aikido.md#:~:text=Search%20for%20and%20select%20the,then%20Review%20%2B%20assign%20twice.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [27] Aikido Security says: "Repeat the process to assign the Log Analytics Reader role." From [Connect Your Azure Cloud](<https://help.aikido.dev/cloud-scanning/connect-your-cloud/azure/connect-azure-cloud-account-to-aikido.md#:~:text=Repeat%20the%20process%20to%20assign%20the%20Log%20Analytics%20Reader%20role.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [28] Aikido Security says: "Yes - you can connect a real repo (read-only access), or use our public demo project to explore the platform." From [We take our own\<br>security seriously](<https://www.aikido.dev/security#:~:text=Yes%20%2D%20you%20can%20connect,project%20to%20explore%20the%20platform.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [29] Reported by others: "Do you have an established change management process used to review and approve change requests before they are deployed to production? | Yes" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Do%20you%20have%20an%20established,deployed%20to%20production%3F%20%7C%20Yes>) on learn.microsoft.com, read 23 December 2026. Relevance not checked by a second model.
- [30] Reported by others: "Is an additional person reviewing and approving all code change requests submitted to production by the original developer? | Yes" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Is%20an%20additional%20person%20reviewing,the%20original%20developer%3F%20%7C%20Yes>) on learn.microsoft.com, read 23 December 2026. Relevance not checked by a second model.
- [31] Reported by others: "Multifactor Authentication (MFA) enabled for: | CodeRepositories, DNSManagement, Credential" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Multifactor%20Authentication%20(MFA)%20enabled%20for%3A%20%7C%20CodeRepositories%2C%20DNSManagement%2C%20Credential>) on learn.microsoft.com, read 23 December 2026. Relevance not checked by a second model.
- [32] Reported by others: "Does the app have a documented disaster recovery plan, including a backup and restore strategy? | Yes" From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=Does%20the%20app%20have%20a,and%20restore%20strategy%3F%20%7C%20Yes>) on learn.microsoft.com, read 23 December 2026. Relevance not checked by a second model.
- [33] Reported by others: "This application does not use Microsoft Graph." From [Aikido security bv](<https://learn.microsoft.com/en-us/microsoft-365-app-certification/teams/aikido-security-bv#:~:text=This%20application%20does%20not%20use%20Microsoft%20Graph.>) on learn.microsoft.com, read 23 December 2026. Relevance not checked by a second model.
- [34] Aikido Security says: "Lack of Developer Training: Expecting developers to meet ASVS requirements without training them on the underlying security concepts and secure coding practices needed." From [OWASP ASVS](<https://www.aikido.dev/learn/compliance/compliance-frameworks/owasp-asvs#:~:text=Lack%20of%20Developer%20Training%3A%20Expecting,and%20secure%20coding%20practices%20needed.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [35] Aikido Security says: "Name: Give this set a descriptive name (e.g., Admin User, Read-Only User, Tenant A - Manager)." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Name%3A%20Give%20this%20set%20a,User%2C%20Tenant%20A%20%2D%20Manager).>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [36] Aikido Security says: "The AI agent is equipped to solve standard Captchas automatically. You do not need to disable these for the scan or provide specific instructions for them." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=The%20AI%20agent%20is%20equipped,provide%20specific%20instructions%20for%20them.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [37] Aikido Security says: "Disable Credential Sharing: Give each agent its own test user when the app allows only one active session." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Disable%20Credential%20Sharing%3A%20Give%20each,allows%20only%20one%20active%20session.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [38] Aikido Security says: "If you cannot change the identity provider, turn on Disable Credential Sharing instead." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=If%20you%20cannot%20change%20the,on%20Disable%20Credential%20Sharing%20instead.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [39] Aikido Security says: "Create Dedicated Test Accounts: Do not use personal developer accounts. Create specific accounts for the scanner (e.g., aikido-scanner@yourdomain.com)." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Create%20Dedicated%20Test%20Accounts%3A%20Do,for%20the%20scanner%20(e.g.%2C%20aikido%2Dscanner%40yourdomain.com).>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [40] Aikido Security says: "Cover All Tenants: If your app is multi-tenant, add credentials for users in different tenants (e.g., User - Tenant A, User - Tenant B). This allows the AI to test for cross-tenant data leakage." From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Cover%20All%20Tenants%3A%20If%20your,test%20for%20cross%2Dtenant%20data%20leakage.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [41] Aikido Security says: "Only workspace admins can turn them on from the Triage settings." From [Approval Inbox for Ignored and Snoozed Issues](<https://help.aikido.dev/getting-started/core-functionalities/approval-inbox-for-ignored-issues#:~:text=Only%20workspace%20admins%20can%20turn,on%20from%20the%20Triage%20settings.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [42] Aikido Security says: "Without it, with ignore requests disabled: You cannot ignore or snooze findings, or submit requests." From [Approval Inbox for Ignored and Snoozed Issues](<https://help.aikido.dev/getting-started/core-functionalities/approval-inbox-for-ignored-issues#:~:text=Without%20it%2C%20with%20ignore%20requests,snooze%20findings%2C%20or%20submit%20requests.>) on help.aikido.dev, read 23 December 2026.
- [43] Aikido Security says: "Team-only users cannot review requests, even if they have ignore permissions." From [Approval Inbox for Ignored and Snoozed Issues](<https://help.aikido.dev/getting-started/core-functionalities/approval-inbox-for-ignored-issues#:~:text=Team%2Donly%20users%20cannot%20review%20requests%2C,if%20they%20have%20ignore%20permissions.>) on help.aikido.dev, read 23 December 2026.
- [44] Aikido Security's blog: "Aikido deploys in under 10 minutes, with SaaS and on-prem options, and integrates with GitHub, GitLab and Bitbucket to review every pull request and push." From [Top 8 CodeRabbit Alternatives for AI Code Review in 2026](<https://www.aikido.dev/blog/coderabbit-alternatives#:~:text=Aikido%20deploys%20in%20under%2010,every%20pull%20request%20and%20push.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model. Posted 14 December 2026.
- [45] Aikido Security says: "Aikido provides a hosted email inbox to allow the AI Pentest agent to navigate authentication flows that require email interaction." From [Handling Email Verification & Magic Links](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-email-verification-and-magic-links#:~:text=Aikido%20provides%20a%20hosted%20email,flows%20that%20require%20email%20interaction.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [46] Aikido Security says: "Account Verification: New users must verify their email before logging in." From [Handling Email Verification & Magic Links](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-email-verification-and-magic-links#:~:text=Account%20Verification%3A%20New%20users%20must,their%20email%20before%20logging%20in.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [47] Aikido Security says: "Verify the Account (if required)" From [Handling Email Verification & Magic Links](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-email-verification-and-magic-links#:~:text=Verify%20the%20Account%20(if%20required)>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [48] Aikido Security says: "When adding a test user, choose Username & Password + SMS Verification." From [Handling SMS Verification](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-sms-verification#:~:text=When%20adding%20a%20test%20user%2C,%26%20Password%20%2B%20SMS%20Verification.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [49] Aikido Security says: "IaC scanners look at your Terraform, CloudFormation, or Kubernetes files before anything goes live." From [Test & Verify: Finding Bugs Before Your Users (or Attackers) Do](<https://www.aikido.dev/learn/secure-development-practices/secure-development/test-verify-find-bugs#:~:text=IaC%20scanners%20look%20at%20your,files%20before%20anything%20goes%20live.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [50] Aikido Security says: "Commit AGENTS.md at the repository root with the guidance Deep Review should follow." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=Commit%20AGENTS.md%20at%20the%20repository,guidance%20Deep%20Review%20should%20follow.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [51] Aikido Security says: "To keep pull request guidance in its own file, add that file and reference it from AGENTS.md. Any name works, for example REVIEW.md." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=To%20keep%20pull%20request%20guidance,name%20works%2C%20for%20example%20REVIEW.md.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [52] Aikido Security says: "Redirect URI: https://unify.apideck.com/vault/callback" From [ServiceNow](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow#:~:text=Redirect%20URI%3A%20https%3A%2F%2Funify.apideck.com%2Fvault%2Fcallback>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [53] Aikido Security says: "Scope Restriction: Set to Broadly scoped The default Securely scoped will cause API calls to fail." From [ServiceNow](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow#:~:text=Scope%20Restriction%3A%20Set%20to%20Broadly,cause%20API%20calls%20to%20fail.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [54] Aikido Security says: "By default, our integrations require a read-only scope." From [We take our own\<br>security seriously](<https://www.aikido.dev/security#:~:text=By%20default%2C%20our%20integrations%20require%20a%20read%2Donly%20scope.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [55] Aikido Security says: "To be able to connect to 3rd party account, your app needs to be verified." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=To%20be%20able%20to%20connect,app%20needs%20to%20be%20verified.>) on apidocs.aikido.dev, read 23 December 2026.
- [56] Aikido Security says: "If a pull request only changes excluded files, Aikido skips Deep Review and you are not charged." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=If%20a%20pull%20request%20only,and%20you%20are%20not%20charged.>) on help.aikido.dev, read 23 December 2026.
- [57] Aikido Security says: "When usage reaches the cap, Aikido skips Deep Reviews that would charge a credit until the next calendar month." From [Configure Deep Review](<https://help.aikido.dev/deep-review/configure-deep-review#:~:text=When%20usage%20reaches%20the%20cap%2C,until%20the%20next%20calendar%20month.>) on help.aikido.dev, read 23 December 2026.
- [58] Aikido Security says: "Only available for Scale plan workspaces!" From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Only%20available%20for%20Scale%20plan%20workspaces!>) on apidocs.aikido.dev, read 23 December 2026.
- [59] Aikido Security says: "Draft assessments are not included." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Draft%20assessments%20are%20not%20included.>) on apidocs.aikido.dev, read 23 December 2026.
- [60] Aikido Security says: "This endpoint is available on all paid plans." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=This%20endpoint%20is%20available%20on%20all%20paid%20plans.>) on apidocs.aikido.dev, read 23 December 2026.
- [61] Aikido Security says: "Requires a paid plan." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Requires%20a%20paid%20plan.>) on apidocs.aikido.dev, read 23 December 2026.
- [62] Aikido Security says: "Each validation costs 5 credits." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=Each%20validation%20costs%205%20credits.>) on apidocs.aikido.dev, read 23 December 2026.
- [63] Reported by others: "The free Developer plan includes 2 users, 10 repositories, 2 container images, 1 domain and 1 cloud account, and its feature list covers dependency scanning with reachability and license checks, SAST and AI SAST with custom rules, secrets detection with pre-commit blocking, cloud misconfiguration checks, container and IaC scanning, and DAST." From [Aikido Security Review 2026: Verdict, Price and Score](<https://keenverdict.com/review/aikido-security#:~:text=The%20free%20Developer%20plan%20includes,and%20IaC%20scanning%2C%20and%20DAST.>) on keenverdict.com, read 23 December 2026.
- [64] Reported by others: "Paid plans are a flat monthly fee that includes 10 users." From [Aikido Security Review 2026: Verdict, Price and Score](<https://keenverdict.com/review/aikido-security#:~:text=Paid%20plans%20are%20a%20flat,fee%20that%20includes%2010%20users.>) on keenverdict.com, read 23 December 2026.
- [65] Reported by others: "Strength: Free plan includes DAST for 1 domain alongside SAST and SCA" From [Aikido Security Review 2026: Verdict, Price and Score](<https://keenverdict.com/review/aikido-security#:~:text=Strength%3A%20Free%20plan%20includes%20DAST,domain%20alongside%20SAST%20and%20SCA>) on keenverdict.com, read 23 December 2026.
- [66] Reported by others: "Strength: Paid plans are a flat fee that includes 10 users" From [Aikido Security Review 2026: Verdict, Price and Score](<https://keenverdict.com/review/aikido-security#:~:text=Strength%3A%20Paid%20plans%20are%20a,fee%20that%20includes%2010%20users>) on keenverdict.com, read 23 December 2026.
- [67] Aikido Security says: "The standard allows for requirements to be marked as "Not Applicable" if they genuinely don't apply to the application's technology or functionality, but this requires justification." From [OWASP ASVS](<https://www.aikido.dev/learn/compliance/compliance-frameworks/owasp-asvs#:~:text=The%20standard%20allows%20for%20requirements,functionality%2C%20but%20this%20requires%20justification.>) on aikido.dev, read 23 December 2026.
- [68] Aikido Security says: "Creating the phone number is free, no credits are deducted but it does require at least 500 credits present in your Aikido wallet as a balance check to prevent abuse." From [Handling SMS Verification](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-sms-verification#:~:text=Creating%20the%20phone%20number%20is,balance%20check%20to%20prevent%20abuse.>) on help.aikido.dev, read 23 December 2026.
- [69] Aikido Security says: "Start for Free No CC required" From [Test & Verify: Finding Bugs Before Your Users (or Attackers) Do](<https://www.aikido.dev/learn/secure-development-practices/secure-development/test-verify-find-bugs#:~:text=Start%20for%20Free%20No%20CC%20required>) on aikido.dev, read 23 December 2026.
- [70] Aikido Security says: "The number of repositories you can link depends on your Aikido plan." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=The%20number%20of%20repositories%20you,depends%20on%20your%20Aikido%20plan.>) on help.aikido.dev, read 23 December 2026.
- [71] Aikido Security says: "Admins can turn on ignore requests under Triage settings, after which users without the permission submit a request with a reason, and a reviewer approves or rejects it in the Approval Inbox." From [SOC 2 and ISO 27001 Audit Evidence](<https://help.aikido.dev/compliance-and-reporting/soc-2-and-iso-27001-audit-evidence#:~:text=Admins%20can%20turn%20on%20ignore,it%20in%20the%20Approval%20Inbox.>) on help.aikido.dev, read 23 December 2026.
- [72] Aikido Security says: "There is no mandatory second approver." From [SOC 2 and ISO 27001 Audit Evidence](<https://help.aikido.dev/compliance-and-reporting/soc-2-and-iso-27001-audit-evidence#:~:text=There%20is%20no%20mandatory%20second%20approver.>) on help.aikido.dev, read 23 December 2026.
- [73] Aikido Security says: "You must explicitly tell the agent to check this inbox in the Login Logic text area." From [Handling Email Verification & Magic Links](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/handling-email-verification-and-magic-links#:~:text=You%20must%20explicitly%20tell%20the,the%20Login%20Logic%20text%20area.>) on help.aikido.dev, read 23 December 2026.
- [74] Aikido Security says: "Normal: Provides balanced coverage without overwhelming reviewers." From [Configure Deep Review](<https://help.aikido.dev/deep-review/configure-deep-review#:~:text=Normal%3A%20Provides%20balanced%20coverage%20without%20overwhelming%20reviewers.>) on help.aikido.dev, read 23 December 2026.
- [75] Aikido Security says: "A review usually takes 2 to 4 minutes." From [Run Deep Review Locally](<https://help.aikido.dev/deep-review/run-deep-review-locally#:~:text=A%20review%20usually%20takes%202%20to%204%20minutes.>) on help.aikido.dev, read 23 December 2026.
- [76] Aikido Security says: "Drata and Aikido bring AI pentesting into your compliance workflow, with verified findings, auditor-ready reports, and up to $4,000 in free pentest credits for new Drata customers." From [OWASP ASVS](<https://www.aikido.dev/learn/compliance/compliance-frameworks/owasp-asvs#:~:text=Drata%20and%20Aikido%20bring%20AI,credits%20for%20new%20Drata%20customers.>) on aikido.dev, read 23 December 2026.
- [77] Aikido Security says: "$100 /test Launch pricing for Lovable apps." From [Pentest your Lovable app before someone else does it for you](<https://www.aikido.dev/partners/aikido-lovable#:~:text=%24100%20%2Ftest%20Launch%20pricing%20for%20Lovable%20apps.>) on aikido.dev, read 23 December 2026.
- [78] Aikido Security says: "If a pull request only changes excluded files, Aikido skips the review and you are not charged." From [Configure Deep Review](<https://help.aikido.dev/deep-review/configure-deep-review#:~:text=If%20a%20pull%20request%20only,and%20you%20are%20not%20charged.>) on help.aikido.dev, read 23 December 2026.
- [79] Aikido Security says: "Common failure mode: With single-use or rotating refresh tokens, the first agent's refresh consumes the token. Other agents reload the stored session with the now-dead token and fail with 403 on refresh" From [Setting Up Test Users](<https://help.aikido.dev/pentests/setting-up-authenticated-testing#:~:text=Common%20failure%20mode%3A%20With%20single%2Duse,fail%20with%20403%20on%20refresh>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [80] Aikido Security says: "Without that permission, Aikido replies that the ignore is not allowed, and the finding stays open." From [Approval Inbox for Ignored and Snoozed Issues](<https://help.aikido.dev/getting-started/core-functionalities/approval-inbox-for-ignored-issues#:~:text=Without%20that%20permission%2C%20Aikido%20replies,and%20the%20finding%20stays%20open.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [81] Aikido Security says: "If you cannot change these settings, use Disable Credential Sharing so each agent keeps its own test user." From [Auth0 Configuration](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/oauth0-configuration#:~:text=If%20you%20cannot%20change%20these,keeps%20its%20own%20test%20user.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [82] Aikido Security says: "Refresh token rotation issues a new refresh token on each token exchange. This interferes with the agents’ shared-session model and must be disabled." From [Auth0 Configuration](<https://help.aikido.dev/pentests/configure-a-pentest/setting-up-authenticated-testing/oauth0-configuration#:~:text=Refresh%20token%20rotation%20issues%20a,model%20and%20must%20be%20disabled.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [83] Aikido Security says: "Access tokens have a limited lifetime. When an access token expires, you must obtain a new access token using the refresh token you obtained when you first obtained the access token." From [Authorization](<https://apidocs.aikido.dev/reference/authorization.md#:~:text=Access%20tokens%20have%20a%20limited,first%20obtained%20the%20access%20token.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [84] Aikido Security says: "Enter a description (e.g. AikidoSecurity) and set Expires to "In 2 years"." From [Connect Your Azure Cloud](<https://help.aikido.dev/cloud-scanning/connect-your-cloud/azure/connect-azure-cloud-account-to-aikido.md#:~:text=Enter%20a%20description%20(e.g.%20AikidoSecurity),Expires%20to%20%22In%202%20years%22.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [85] Aikido Security says: "For GitHub, no refresh or access tokens are stored in our database." From [We take our own\<br>security seriously](<https://www.aikido.dev/security#:~:text=For%20GitHub%2C%20no%20refresh%20or,are%20stored%20in%20our%20database.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [86] Aikido Security says: "A cloud can only be rescanned once every 2 minutes." From [Aikido Security Documentation](<https://apidocs.aikido.dev/reference#:~:text=A%20cloud%20can%20only%20be%20rescanned%20once%20every%202%20minutes.>) on apidocs.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [87] Aikido Security says: "Daily limit: Set the maximum number of tickets created per day. The default is 25." From [ServiceNow](<https://help.aikido.dev/getting-started/task-management-systems/all-supported-task-trackers/servicenow#:~:text=Daily%20limit%3A%20Set%20the%20maximum,day.%20The%20default%20is%2025.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [88] Reported by others: "Free scans repeat every 3 days, which is fine for a side project but slow for a busy repository." From [Aikido Security Review 2026: Verdict, Price and Score](<https://keenverdict.com/review/aikido-security#:~:text=Free%20scans%20repeat%20every%203,slow%20for%20a%20busy%20repository.>) on keenverdict.com, read 23 December 2026. Relevance not checked by a second model.
- [89] Aikido Security says: "Deep Review costs 1 credit per pull request." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=Deep%20Review%20costs%201%20credit%20per%20pull%20request.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [90] Aikido Security says: "Additional reviews on the same PR (for example after new commits) don't cost extra." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=Additional%20reviews%20on%20the%20same,new%20commits)%20don't%20cost%20extra.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [91] Aikido Security says: "When the limit is reached, Deep Reviews that would charge a credit are skipped until the next calendar month." From [How Deep Review Works](<https://help.aikido.dev/deep-review/how-deep-review-works#:~:text=When%20the%20limit%20is%20reached%2C,until%20the%20next%20calendar%20month.>) on help.aikido.dev, read 23 December 2026. Relevance not checked by a second model.
- [92] Aikido Security says: "performing full ASVS assessments (at the target level) before major releases or periodically (e.g., annually) for critical applications." From [OWASP ASVS](<https://www.aikido.dev/learn/compliance/compliance-frameworks/owasp-asvs#:~:text=performing%20full%20ASVS%20assessments%20(at,(e.g.%2C%20annually)%20for%20critical%20applications.>) on aikido.dev, read 23 December 2026. Relevance not checked by a second model.
