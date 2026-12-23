import { inCatalog } from '@/lib/catalog.ts'

/** Well-known apps for the wall on the home page. Each of them is in Composio's catalog, has a real logo there, and can be investigated live. */
const NAMES = ['Asana', 'Jira', 'Stripe', 'Airtable', 'Google Calendar', 'Zendesk', 'Trello', 'Calendly', 'Linear', 'Mailchimp', 'YouTube', 'Intercom', 'ClickUp', 'Canva', 'Outlook', 'Miro', 'Webflow', 'Reddit', 'Google Drive', 'Pipedrive', 'Box', 'GitLab', 'Microsoft Teams', 'Typeform', 'Todoist', 'Confluence', 'Xero', 'Twitch', 'Google Sheets', 'PayPal', 'Bitbucket', 'Square', 'Eventbrite', 'OneDrive', 'Supabase', 'Vercel', 'Sentry', 'Klaviyo', 'Facebook', 'Coda', 'Pinterest', 'WhatsApp', 'Twilio', 'Attio']
export const wallApps = () => NAMES.flatMap(name => { const app = inCatalog(name); return app ? [{ name: app.name, logo: app.page }] : [] })
