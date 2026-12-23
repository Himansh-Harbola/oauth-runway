# What we set up ourselves

On 23 December 2026 an agent tried to set up a connection at four real providers. The owner of the accounts gave permission for exactly these actions. Nobody pressed "Authorize" or "Continue" on a consent screen, no client secret was created for GitHub or looked at for Google, and everything that could be deleted was deleted afterwards.

## Summary

| Provider | What we made | Time | What happened | Where we stopped |
|---|---|---|---|---|
| Notion (MCP server) | A client, registered by a script | 1.3 seconds | No account and no person needed. The sign-in went on to Notion's own page | Before anybody signs in |
| Linear (MCP server) | A client, registered by a script | 0.8 seconds | No account and no person needed. The consent page showed our name and redirect address | Before anybody agrees |
| GitHub | An OAuth app, from the form | At once | No review and no waiting. The consent screen worked straight away | Before "Authorize" |
| Google | An OAuth app with a Gmail read permission, in testing mode | About 8 minutes | The owner was locked out of their own app until they were added as a test user | Before "Continue" |

None of the four is exactly the route that a library guide recommends:

- **Google:** we made an external app in testing mode. The guide sends you to Personal mode for your own account, and to an app in production for customers. The first steps are the same: the project, the consent screen, the user data policy, the client.
- **GitHub:** we made an OAuth app. The guide recommends a GitHub App, which is a different kind of app.
- **Notion:** we registered with the MCP server. The guide recommends a connection for Notion's API, which you create in Notion.
- **Linear:** also the MCP server. There is no library guide for Linear.

So for the routes they recommend, the guides rest on the providers' pages.

## What it changed in the guides

| What we saw | What the guides do now |
|---|---|
| Creating an app takes seconds or minutes. Every long wait is in the review | Your work and the provider's wait are shown as two separate things |
| Two providers needed no person at all, because their MCP servers register a client by themselves | Where Composio offers such a server, the guide names it as a shortcut and says what it does not cover |
| Google blocks the owner at sign-in until they add themselves as a test user. The setup form does not say so | It is in the Google guide under "What usually goes wrong", marked "We tested this" |
| Google's form has a separate checkbox: "Use this client for an AI-powered agent" | It is in the Google steps, because the readers of this site build agents |
| A logo is optional, but a published app with a logo needs verification | The Google steps say to leave the logo out until you are ready for it |

## What we did not test

- A person agreeing on a consent screen, or exchanging the code for a token, at any provider.
- An organisation's administrator approving an app.
- Publishing an app, submitting it for a review, or a security assessment.
- Any of the other seven providers in the library. Their guides rest on the pages they cite, and each guide says so.
- The recommended routes at Google, GitHub and Notion, as the list under the summary says.

## Notion and Linear: registration by script

| Step | Notion | Linear |
|---|---|---|
| Call the MCP server without a token | Refused with 401, and the answer points to a description of the server | The same |
| Read that description | It names a registration address and asks for PKCE | The same |
| Register a public client | Accepted. A client ID, no secret | Accepted. A client ID, no secret |
| Open the sign-in address with that client | Sent on to Notion's own sign-in page | The consent page shows our client's name and redirect address |
| Control: the same address with a made-up client ID | Refused with 400 | Refused with 400 |
| Clean up | The server offers no way to delete a client. Ours is anonymous, public and unused | The same |

This is the providers' MCP server. It is not an app for their API, and it covers what the server offers.

## GitHub: an OAuth app

| Step | What happened |
|---|---|
| Open the form | It was there straight away in a signed-in browser |
| Fill it in | A name, a homepage address and one redirect address were enough. `http://localhost:3000` was accepted for both addresses |
| Submit | The app existed at once. No review, no waiting, no password prompt |
| Open the sign-in address, asking for `read:user` | The consent screen shows the app's name and "Personal user data: Profile information (read-only)". It also tells users that the app was "Created less than a day ago" and has "Fewer than 10 GitHub users" |
| Control: a redirect address that was not registered | "Be careful! The redirect_uri is not associated with this application." |
| Clean up | Deleted. GitHub answered: "Job queued to delete application. It may take a few minutes to complete." |

## Google: an OAuth app with a Gmail read permission

An agent worked in a signed-in browser for about 8 minutes, from an empty account area to a working sign-in warning, detours included.

| Step | What happened |
|---|---|
| Open the page for a new client | "To view this page, select a project" |
| Create a project | Only a name is needed. Ready in about 10 seconds |
| Fill in the consent screen | App name, support address, audience, contact address, then "I agree to the Google API Services: User Data Policy". This is an agreement, so a person has to decide. The owner had said yes beforehand, and the agent then ticked the box |
| Choose the audience | Internal: "Only available to users within your organization. You will not need to submit your app for verification." External: "Your app will start in testing mode and will only be available to users you add to the list of test users." |
| Create a web client | `http://localhost:3000/callback` was accepted. The form warns: "It may take 5 minutes to a few hours for settings to take effect". It worked at once |
| A checkbox we had not read about | "Use this client for an AI-powered agent": "Designates this client for AI agents that take actions on behalf of users. Select this if your client uses Google MCP tools. If your application supports both AI agent workflows and standard user features, use separate OAuth clients for each." We left it empty |
| Sign in as the owner of the project | Blocked: "can only be accessed by developer-approved testers. Error 403: access_denied" |
| Add the owner as a test user and try again | "Google hasn't verified this app. You've been given access to an app that's currently being tested." with a Continue link. We stopped here |
| Look at the audience page | "Allowed user cap prior to app verification is 100, and is counted over the entire lifetime of the app." |
| Look at the branding page | "After you upload a logo, you will need to submit your app for verification unless the app is configured for internal use only or has a publishing status of 'Testing'." |
| Look at the verification page | "Verification is not required since your app is configured with a Testing publishing status." |
| Clean up | Project shut down. Google deletes it for good after 30 days |

## How far an agent gets at twelve consoles

We only looked. No form was sent and nothing was created.

| Provider | What an agent reaches | The first thing only a person can do |
|---|---|---|
| GitHub | The whole registration form, when signed in | Approve pressing "Register application" on their account |
| Google Cloud | The form for a new project, when signed in | Approve the project, then accept Google's user data policy |
| Slack | The "create an app" dialog, even when signed out | Sign in to a Slack workspace |
| LinkedIn | The whole form, when signed in | Choose a LinkedIn Page ("This action can't be undone once the app is saved") and accept the API Terms of Use |
| X | The form, when signed in | Describe every use and accept three legal documents |
| Spotify | The sign-in page | Sign in |
| Notion | The sign-in page | Sign in |
| Shopify | The sign-in page | Sign in |
| Dropbox | "Please sign in or register to access this page." | Sign in |
| Strava | The sign-in page | Sign in |
| Zoom | The marketplace page, signed out | Sign in |
| Linear | It hands over to the desktop app | Open it in the right workspace |

The wall is nearly always one of four things: signing in, accepting legal terms, choosing which company this is, or a submit that cannot be taken back. The steps in every guide are marked with who acts for that reason.
